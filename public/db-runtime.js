// Compressed static assets work on hosts without Content-Encoding configuration.
// Older browsers fetch the equivalent JSON. Failed requests are retryable.
const requests=new Map();
const fallbacks={
  "crafts-runtime":"progression","soldiers-runtime":"soldiers-index","soldiers-builds":"soldiers-index",
  "trainings-runtime":"trainings-index","training-raw-rules":"trainings-index",
  "manufacture-search":"manufacture-index","manufacture-runtime":"manufacture-index","soldier-research-labels":"progression-research"
};
// The career index covers a narrower subset than the full manufacture index.
// Admit only independently resolved, source-matched trophy item recipes.
// These are ordinary paid/consuming manufactures, not external item grants.
async function completeModernSpecimenIndex(url,data){
  const recipes=[
    ['STR_BOUNTY_HUNTING_PRIZE_SAYA','STR_TROPHY_CREDIT_MUTANT_ALLIANCE',3750],
    ['STR_BOUNTY_HUNTING_PRIZE_ALLIANCE_FAVORS','STR_TROPHY_CREDIT_MUTANT_ALLIANCE',600],
    ['STR_BOUNTY_HUNTING_C_PASS','STR_GLAMOUR',200]
  ];
  if(!/(?:^|\/)soldiers-modern-index\.json(?:\?|$)/.test(url)||data?.meta?.mod?.version!=='v.o2'||!data.itemSupply)return data;
  const missing=recipes.filter(([id,material])=>!data.itemSupply[id]?.exists&&data.researchRules?.[id]?.needItem===true&&data.researchRules[id].neededItem===id&&data.itemSupply[material]?.exists);
  if(!missing.length)return data;
  const hash=data.meta.source?.metadataSha256;
  if(typeof hash!=='string'||!hash)return data;
  try{
    const response=await fetch(url.replace(/soldiers-modern-index\.json(?:\?.*)?$/,'manufacture-v2-index.json'));
    if(!response.ok)return data;
    const index=await response.json();
    if(index.meta?.sourceVersion!=='v.o2'||!index.meta.sourceFiles?.some(x=>x.path==='metadata.yml'&&x.sha256===hash))return data;
    for(const [id,material,quantity] of missing){
      const row=index.entries?.find(x=>x.id===id),f=row?.fields,links=row?.links;
      // OXCE's implicit product is the recipe ID. Require a resolved item
      // link, exact material and research evidence and a non-person output.
      if(!f||f.category!=='STR_TROPHIES'||f.producedItems!=null||f.randomProducedItems!=null||f.spawnedPersonType!=null||f.spawnedPerson!=null||
         !Array.isArray(links?.producedItems)||links.producedItems.length!==1||links.producedItems[0]!==id||
         !Array.isArray(links.unresolvedItemRefs)||links.unresolvedItemRefs.length||
         !Array.isArray(f.requires)||f.requires.length!==1||f.requires[0]!==id+'_PREQ'||
         Object.keys(f.requiredItems||{}).length!==1||f.requiredItems[material]!==quantity||f.cost!==0)continue;
      data.itemSupply[id]={...data.itemSupply[id],exists:true,manufacture:[{id,quantity:1,implicit:true,requires:f.requires,
        requiredItems:f.requiredItems,requiresBaseFunc:f.requiresBaseFunc||[],cost:f.cost}]};
    }
  }catch{/* No source-backed repair if the independent index is unavailable. */}
  return data;
}
export function loadRuntime(url){
  if(!requests.has(url))requests.set(url,(async()=>{
    if(typeof DecompressionStream!=='undefined'){
      const gzUrl=url.replace(/\.json(?=\?|$)/,'.json.gz');
      try{
        const compressed=await fetch(gzUrl);
        if(compressed.ok)return await completeModernSpecimenIndex(url,await new Response(compressed.body.pipeThrough(new DecompressionStream('gzip'))).json());
      }catch{ /* Use canonical source if gzip is unavailable or damaged. */ }
    }
    const rawUrl=url.replace(/([^/]+)\.json(?=\?|$)/,(match,name)=>(fallbacks[name]||name)+'.json');
    const response=await fetch(rawUrl);
    if(!response.ok)throw new Error(rawUrl+' HTTP '+response.status);
    const body=await response.json();
    if(url.includes('/manufacture-search.json'))return {search:Object.fromEntries(body.index.map(row=>[row.id,row.searchText]))};
    if(url.includes('/training-raw-rules.json'))return {rawRules:Object.fromEntries(body.transformations.map(t=>[t.id,t.rawRule]))};
    return completeModernSpecimenIndex(url,body);
  })().catch(error=>{requests.delete(url);throw error;}));
  return requests.get(url);
}
export function debounce(callback,ms=100){let timer;return (...args)=>{clearTimeout(timer);timer=setTimeout(()=>callback(...args),ms);};}
export async function yieldToBrowser(){
  if(globalThis.scheduler?.yield)return scheduler.yield();
  await new Promise(resolve=>setTimeout(resolve,0));
}
