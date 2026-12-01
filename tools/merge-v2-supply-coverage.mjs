// Expand the existing v.o2 supply dataset using hash-matched published declarations.
// This is a conservative recovery path when the complete local ruleset is absent.
// Full raw-ruleset regeneration remains authoritative.
export function mergeV2SupplyCoverage(data,catalog,items,manufacture,research){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const dict=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const pos=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
 const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000;
 const validIds=x=>Array.isArray(x)&&x.every(id=>typeof id==='string'&&id.length>0);
 const validMap=x=>dict(x)&&Object.entries(x).every(([id,n])=>id.length>0&&pos(n));
 const canon=x=>JSON.stringify(Object.entries(x).sort(([a],[b])=>a.localeCompare(b,'en')));
 const sortedIds=x=>JSON.stringify([...new Set(x)].sort());
 const source=data?.meta?.source,version=data?.meta?.mod?.version;
 assert(version==='v.o2'&&catalog?.sourceVersion===version&&Array.isArray(source?.rules)&&Array.isArray(catalog.sourceHashes)&&Array.isArray(catalog.itemIds),'modern data/catalog version or shape');
 const hashSet=rows=>canon(Object.fromEntries(rows.map(r=>[r.file,r.sha256])));
 assert(hashSet(source.rules)===hashSet(catalog.sourceHashes),'modern catalog rule hashes differ');
 assert(items?.meta?.schema==='xpiratez-v2-mod-items/v1'&&manufacture?.meta?.schema==='xpiratez-v2-mod-manufacture/v1'&&research?.meta?.schema==='xpiratez-v2-mod-research/v1','declaration schema mismatch');
 for(const table of [items,manufacture,research]){
  const m=table.meta;
  assert(m.sourceVersion===version&&m.sourceManifestSha256===items.meta.sourceManifestSha256&&Array.isArray(m.sourceFiles),'declaration version or manifest mismatch');
  const rules=m.sourceFiles.filter(r=>r.path.startsWith('Ruleset/')).map(r=>({file:r.path.slice(8),sha256:r.sha256}));
  assert(rules.length===source.rules.length&&hashSet(rules)===hashSet(source.rules)&&m.sourceFiles.find(r=>r.path==='metadata.yml')?.sha256===source.metadataSha256,'declaration source hashes mismatch');
 }
 assert(Array.isArray(items.items)&&Array.isArray(manufacture.entries)&&Array.isArray(research.entries)&&dict(data.itemSupply)&&dict(data.researchRules)&&Array.isArray(data.profiles),'missing input data');
 const declared=new Map(items.items.filter(r=>typeof r.id==='string'&&dict(r.fields)).map(r=>[r.id,r]));
 const itemIds=new Set(catalog.itemIds),known=id=>declared.has(id)&&itemIds.has(id);
 const need=new Set(Object.values(data.researchRules).filter(r=>r.needItem===true).map(r=>r.neededItem).filter(known));
 const supply={...data.itemSupply},newIds=new Set(),touched=new Set();
 const report={missingSpecimensBefore:[...need].filter(id=>!Object.hasOwn(supply,id)).length,addedItems:0,addedRecipeOutputs:0,recipesExpanded:0,conflictingRecipes:0,unsupportedRecipes:0};
 const add=id=>{
  if(!Object.hasOwn(supply,id)){
   const f=declared.get(id).fields;
   supply[id]={exists:true,supplyCoverage:'published-declarations-partial',
    // Do not enable purchase with a partial item index: it omits some shop gates.
    declaredPurchase:Object.fromEntries(['costBuy','requiresBuy','requires'].filter(k=>Object.hasOwn(f,k)).map(k=>[k,f[k]])),
    generalRequires:validIds(f.requires)?f.requires:[],
    manufacture:[],randomManufacture:[],researchGrants:[],eventGrants:[],
    mapLoot:{sources:[],possiblyTruncated:true,sourceIncomplete:true}};
   newIds.add(id);report.addedItems++;
  }
  return supply[id];
 };
 for(const id of need)add(id);
 const births=new Set(data.profiles.filter(p=>p.sourceType==='manufacture').map(p=>p.sourceId));
 const existing=new Map();
 for(const [id,row] of Object.entries(data.itemSupply))for(const r of row.manufacture||[]){
  const group=existing.get(r.id)||[];
  group.push({id,r});existing.set(r.id,group);
 }
 const recipeIds=new Set();
 for(const row of manufacture.entries){
  const id=row.id,f=row.fields;
  if(typeof id!=='string'||recipeIds.has(id)||!dict(f))throw Error('invalid or duplicate manufacture declaration');
  recipeIds.add(id);
  const outputs=f.producedItems,inputs=f.requiredItems??{},requires=f.requires??[],functions=f.requiresBaseFunc??[];
  if(!validMap(outputs)||!Object.keys(outputs).length||!validMap(inputs)||!validIds(requires)||!validIds(functions)||!money(f.cost)||
    births.has(id)||['randomProducedItems','multipleRandomProducts','spawnedItem','producedItem','craft','craftProduced','specialType','refund','item'].some(k=>Object.hasOwn(f,k))||
    ![...Object.keys(outputs),...Object.keys(inputs)].every(known)||requires.some(r=>!Object.hasOwn(data.researchRules,r))){
   report.unsupportedRecipes++;continue;
  }
  const prior=existing.get(id)||[];
  const seen=new Set();
  const conflict=prior.some(({id:item,r})=>{
   const dupe=seen.has(item);seen.add(item);
   return dupe||!Object.hasOwn(outputs,item)||r.quantity!==outputs[item]||r.implicit===true||!money(r.cost)||r.cost!==f.cost||
    !validMap(r.requiredItems??{})||canon(r.requiredItems??{})!==canon(inputs)||
    !validIds(r.requires??[])||sortedIds(r.requires??[])!==sortedIds(requires)||
    !validIds(r.requiresBaseFunc??[])||sortedIds(r.requiresBaseFunc??[])!==sortedIds(functions);
  });
  if(conflict){report.conflictingRecipes++;continue;}
  if([...Object.keys(outputs),...Object.keys(inputs)].some(item=>supply[item]?.exists===false)){report.conflictingRecipes++;continue;}
  let changed=false;
  for(const item of [...Object.keys(inputs),...Object.keys(outputs)])add(item);
  for(const [item,quantity] of Object.entries(outputs)){
   if(seen.has(item))continue;
   if(!touched.has(item)){supply[item]={...supply[item],manufacture:[...(supply[item].manufacture||[])]};touched.add(item);}
   supply[item].manufacture.push({id,quantity,implicit:false,requires,requiresBaseFunc:functions,requiredItems:inputs,cost:f.cost});
   report.addedRecipeOutputs++;changed=true;
  }
  if(changed)report.recipesExpanded++;
 }
 report.missingSpecimensAfter=[...need].filter(id=>!Object.hasOwn(supply,id)).length;
 report.partialItems=Object.values(supply).filter(s=>s.supplyCoverage==='published-declarations-partial').length;
 // The existing full source records, saved ledgers and rules are untouched.
 // No inferred event, map, research award or purchase route is added here.
 return {data:{...data,meta:{...data.meta,supplyCoverage:{schema:'XPZ_VO2_SUPPLY_DECLARATION_MERGE_V1',sourceManifestSha256:items.meta.sourceManifestSha256,scope:'explicit fixed production and declared item existence only; incomplete purchases/events/maps/research grants stay unresolved',...report}},itemSupply:supply},report};
}
