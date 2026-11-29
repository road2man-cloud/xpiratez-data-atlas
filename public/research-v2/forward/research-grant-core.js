// Fixed laboratory research output evidence, cross-checked against two
// published v.o2 indexes from the same Ruleset file fingerprints.
// The older itemSupply projection also includes spawnedItemList: do not
// interpret that ambiguous projection as a fixed award by itself.
const arr=x=>Array.isArray(x)?x:[];
const positive=x=>Number.isSafeInteger(x)&&x>0;
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
export function bindResearchGrantIndex(data,tech){
  const source=data.meta?.source,meta=tech?.meta;
  if(meta?.sourceVersion!=='v.o2'||meta.schema!=='xpiratez-v2-mod-research/v1'||
    !Array.isArray(source?.rules)||!source.rules.length||!Array.isArray(meta.sourceFiles)||
    !Array.isArray(tech.entries)||tech.entries.length!==meta.count||
    new Set(tech.entries.map(r=>r.id)).size!==tech.entries.length)
    throw Error('Fixed research output index format/version mismatch');
  const rules=meta.sourceFiles.filter(f=>f.path.startsWith('Ruleset/'));
  if(rules.length!==source.rules.length||new Set(rules.map(f=>f.path)).size!==rules.length||
    source.rules.some(f=>rules.find(x=>x.path==='Ruleset/'+f.file)?.sha256!==f.sha256))
    throw Error('Fixed research output source hashes mismatch');
  if(source.metadataSha256&&meta.sourceFiles.find(f=>f.path==='metadata.yml')?.sha256!==source.metadataSha256)
    throw Error('Fixed research output metadata hash mismatch');
  const grants={};
  for(const row of tech.entries.slice().sort((a,b)=>a.id.localeCompare(b.id,'en'))){
    const item=row.fields?.spawnedItem,r=data.researchRules[row.id],s=data.itemSupply?.[item];
    // Restrict to unambiguous ordinary lab completions, not automatic
    // discoveries, event/free awards or pending pre-source free chains.
    if(typeof item!=='string'||!s?.exists||!data.sourceItemIds?.has(item)||!(r?.cost>0)||
      arr(r.requires).length||arr(r.getOneFree).length||Object.keys(r.getOneFreeProtected||{}).length||
      !Array.isArray(row.sourceFiles)||!row.sourceFiles.length||
      row.sourceFiles.some(f=>!rules.some(x=>x.path==='Ruleset/'+f)))continue;
    const records=arr(s.researchGrants).filter(g=>g.research===row.id);
    if(records.length!==1||!positive(records[0].count))continue;
    (grants[item]??=[]).push({research:row.id,item,cap:records[0].count,sourceFiles:row.sourceFiles});
  }
  return {...data,researchSpawnGrants:grants};
}
function priorInput(data,history,item){
  let used=0;
  for(const step of history){
    if(step.type==='externalInputs'&&positive(step.items?.[item]))used+=step.items[item];
    if(step.type==='manufacture'&&step.item===item){
      const recipe=[...arr(data.itemSupply?.[item]?.manufacture),...arr(data.itemSupply?.[item]?.randomManufacture)].find(r=>r.id===step.recipe);
      const q=Number(recipe?.quantity??recipe?.count??0),n=Number(step.count??1);
      if(positive(q)&&positive(n))used+=q*n;
    }
  }
  return used;
}
export function fixedResearchAllowance(data,w,history,item){
  if(!Array.isArray(history)||w.pendingFree)return [];
  const used=Math.max(priorInput(data,history,item),Number(w.items?.[item]||0));
  return arr(data.researchSpawnGrants?.[item]).flatMap(grant=>{
    if(!active(w,grant.research)||grant.cap<=used)return [];
    // Only previously replayed ordinary laboratory actions count.
    // Each source is allowed once; previous generic stock grants are
    // charged conservatively against the entire allowance, not per source.
    const sourceStep=history.findIndex(s=>s.type==='research'&&s.id===grant.research);
    return sourceStep<0?[]:[{...grant,kind:'researchGrant',sourceStep,remaining:grant.cap-used}];
  }).sort((a,b)=>b.remaining-a.remaining||a.sourceStep-b.sourceStep||a.research.localeCompare(b.research,'en'));
}
export function planResearchGrant(data,w,history,item,qty){
  if(!positive(qty))return null;
  const g=fixedResearchAllowance(data,w,history,item).find(x=>x.remaining>=qty);
  if(!g)return null;
  const {remaining,...e}=g;
  return {type:'externalInputs',items:{[item]:qty},functions:[],assumption:true,
    reason:'조건부 연구실 고정 생성물 수령: '+e.research+' / '+item+' × '+qty,
    resourceEvidence:{...e,quantity:qty}};
}
export function validateResearchGrant(data,w,step,history){
  const e=step.resourceEvidence,q=step.items?.[e?.item];
  return e?.kind==='researchGrant'&&positive(q)&&e.quantity===q&&Object.keys(step.items||{}).length===1&&
    step.functions?.length===0&&fixedResearchAllowance(data,w,history,e.item).some(g=>
      g.research===e.research&&g.sourceStep===e.sourceStep&&g.cap===e.cap&&q<=g.remaining&&
      JSON.stringify(g.sourceFiles)===JSON.stringify(e.sourceFiles));
}
