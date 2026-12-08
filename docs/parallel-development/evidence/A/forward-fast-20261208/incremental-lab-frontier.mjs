// Prototype: incremental lab candidate enumeration; original gate remains authoritative.
const arr=x=>Array.isArray(x)?x:[];
const pos=(x,id)=>x instanceof Set?x.has(id):x instanceof Map?Number(x.get(id)||0)>0:Array.isArray(x)?x.includes(id):typeof x?.[id]==='boolean'?x[id]:Number(x?.[id]||0)>0;
const members=x=>new Set(x instanceof Set?x:x instanceof Map?[...x.keys()].filter(k=>pos(x,k)):Array.isArray(x)?x:Object.keys(x||{}).filter(k=>pos(x,k)));
const diff=(a,b)=>[...a].filter(x=>!b.has(x)).concat([...b].filter(x=>!a.has(x)));
export function createIncrementalLabFrontier(index,researchAvailability){
 const {rules,unlockers}=index, entries=Object.entries(rules).filter(([id,r])=>id!=='STR_UNAVAILABLE'&&r.cost>0);
 const order=entries.map(([id])=>id), ranks=new Map(order.map((id,i)=>[id,i])),watch={research:new Map(),stock:new Map(),functions:new Map(),ongoing:new Map()};
 const add=(map,key,id)=>{if(!key)return;if(!map.has(key))map.set(key,new Set());map.get(key).add(id)};
 for(const [id,r] of entries){
   for(const key of [id,...arr(r.dependencies),...(unlockers.get(id)||[]),...arr(r.getOneFree),...arr(r.unlocks),...Object.keys(r.getOneFreeProtected||{}),...Object.values(r.getOneFreeProtected||{}).flatMap(arr)])add(watch.research,key,id);
   if(r.needItem)add(watch.stock,r.neededItem||id,id);
   for(const key of arr(r.requiresBaseFunc))add(watch.functions,key,id);
   add(watch.ongoing,id,id);
 }
 let previous=null,cache=new Map(),total=0,last=0;
 function evaluate(id,w){
   last++;total++;
   const r=rules[id],gate=researchAvailability(w,id,rules,{mode:'lab',unlockSources:unlockers.get(id)||[]});
   if(gate.reasons.length){cache.delete(id);return;}
   const {repeated,sources,items,functions,protectedUnlocks}=gate,missing={items,functions};
   cache.set(id,{id,kind:repeated?'repeat':'lab',sources,dependencies:arr(r.dependencies),missing,eligibility:gate.eligibility,conditional:!!(Object.keys(items).length||functions.length||repeated),...(protectedUnlocks.length?{conditions:['재연구 시 미완료 보호 해금 재검색: '+protectedUnlocks.join(', ')]}:{}),step:repeated?{type:'repeatResearch',id,assumeAvailability:true}:{type:'research',id}});
 }
 return {update(w){
   // A pending award blocks the lab; retain the prior snapshot until resolved.
   last=0;if(w.pendingFree)return [];
   const now={researched:members(w.researched),disabled:members(w.disabled),stock:members(w.items),functions:members(w.baseFunctions),ongoing:members(w.activeResearch)};
   let dirty;
   // Production worlds use sets for research and disabled. For any other
   // representation defer to complete exact gate evaluation.
   if(!previous||!(w.researched instanceof Set)||!(w.disabled instanceof Set)){dirty=order;}
   else{dirty=new Set();for(const [field,map] of [['researched',watch.research],['disabled',watch.research],['stock',watch.stock],['functions',watch.functions],['ongoing',watch.ongoing]])for(const key of diff(previous[field],now[field]))for(const id of map.get(key)||[])dirty.add(id);}
   for(const id of dirty)evaluate(id,w);
   previous=now;
   return [...cache.values()].sort((a,b)=>ranks.get(a.id)-ranks.get(b.id));
 },stats:()=>({eligibleRules:order.length,lastGateChecks:last,totalGateChecks:total})};
}
