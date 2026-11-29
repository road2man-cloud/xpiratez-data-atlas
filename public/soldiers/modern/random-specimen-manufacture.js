// Source-bound conditional manufacture. Separate from legacy randomManufacture
// rows (some lack costs). One explicit draw, one single-item outcome, no
// implicit outputs, no reroll guarantee or expected-cost claim.
const arr=x=>Array.isArray(x)?x:[];
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const pos=n=>Number.isSafeInteger(n)&&n>0;
const strings=x=>Array.isArray(x)&&x.every(v=>typeof v==='string'&&v.length);
const key=x=>JSON.stringify(x);
export function bindRandomSpecimenRecipes(data,index){
 const m=index?.meta,files=m?.sourceFiles,rules=data.meta?.source?.rules;
 if(!data.specimenSupplement||data.randomSpecimenRecipes||m?.schema!=='xpiratez-v2-mod-manufacture/v1'||
   m.sourceVersion!=='v.o2'||m.sourceManifestSha256!==data.specimenSupplement.sourceManifestSha256||
   !Array.isArray(files)||!Array.isArray(rules)||!rules.length||!Array.isArray(index.entries)||
   index.entries.length!==m.count||new Set(index.entries.map(r=>r.id)).size!==m.count)
   throw Error('확률 제조 원본 버전/색인 불일치');
 const rf=files.filter(f=>f.path.startsWith('Ruleset/'));
 if(rf.length!==rules.length||new Set(rf.map(f=>f.path)).size!==rf.length||
   rules.some(f=>rf.find(x=>x.path==='Ruleset/'+f.file)?.sha256!==f.sha256)||
   data.meta.source.metadataSha256&&files.find(f=>f.path==='metadata.yml')?.sha256!==data.meta.source.metadataSha256)
   throw Error('확률 제조 원본 SHA-256 불일치');
 const known=id=>data.sourceItemIds?.has(id)&&data.itemSupply?.[id]?.exists===true;
 const result={},excluded={};
 const skip=reason=>{excluded[reason]=(excluded[reason]||0)+1;};
 for(const row of index.entries.slice().sort((a,b)=>a.id.localeCompare(b.id,'en'))){
  const f=row.fields,draws=f?.randomProducedItems;
  if(!Array.isArray(draws)||!draws.length)continue;
  const inputs=f.requiredItems??{},requires=f.requires??[],functions=f.requiresBaseFunc??[];
  if(!arr(row.sourceFiles).length||row.sourceFiles.some(file=>!rf.some(x=>x.path==='Ruleset/'+file))||
     f.multipleRandomProducts!=null&&f.multipleRandomProducts!==false||
     Object.keys(f.producedItems||{}).length||
     ['spawnedItem','craft','craftProduced','specialType','refund','producedItem','item'].some(k=>Object.hasOwn(f,k))||
     !object(inputs)||!Object.entries(inputs).every(([id,n])=>known(id)&&pos(n))||
     !strings(requires)||!requires.every(id=>data.researchRules[id])||!strings(functions)||
     !Number.isSafeInteger(f.cost??0)||(f.cost??0)<0){skip('UNSUPPORTED_RECIPE');continue;}
  if(draws.some(d=>!Array.isArray(d)||d.length!==2||!pos(d[0])||!object(d[1])||
    !Object.entries(d[1]).every(([id,n])=>known(id)&&pos(n)))){skip('UNSUPPORTED_DRAW_TABLE');continue;}
  const total=draws.reduce((n,d)=>n+d[0],0);if(!pos(total)){skip('INVALID_WEIGHT_TOTAL');continue;}
  for(const [outcomeIndex,[weight,outputs]] of draws.entries()){
   const entries=Object.entries(outputs);if(entries.length!==1){skip('MULTI_OR_EMPTY_OUTPUT');continue;}
   const [item,quantity]=entries[0];
   // Preserve individual table rows and exact selected weight, even when
   // another outcome yields the same item at a different quantity.
   const evidence={schema:'XPZ_VO2_RANDOM_SPECIMEN_V1',outcomeIndex,weight,weightTotal:total,quantity,sourceFiles:row.sourceFiles};
   (result[item]??=[]).push({id:row.id,quantity,cost:f.cost??0,requires,requiresBaseFunc:functions,requiredItems:inputs,randomEvidence:evidence});
  }
 }
 return {...data,randomSpecimenRecipes:result,randomSpecimenExcluded:excluded};
}
export function randomRecipeForStep(data,step){
 if(step?.type!=='manufacture'||step.assumeOutcome!==true||step.count!==1||!step.randomEvidence)return null;
 const rows=arr(data.randomSpecimenRecipes?.[step.item]).filter(r=>r.id===step.recipe&&key(r.randomEvidence)===key(step.randomEvidence));
 return rows.length===1?rows[0]:null;
}
export function randomRecipeUnused(w,step,history=[]){
 return !arr(w.randomSpecimenUsed).includes(step.recipe)&&!history.some(s=>s.type==='manufacture'&&s.recipe===step.recipe);
}
export function randomStep(item,r){
 return {type:'manufacture',item,recipe:r.id,count:1,assumeOutcome:true,randomEvidence:r.randomEvidence};
}
