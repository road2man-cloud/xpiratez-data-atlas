// Incremental lab candidate cache. The caller supplies the existing rule evaluator.
// A cache belongs to a single immutable forward index, not to a campaign global.
const arr=x=>Array.isArray(x)?x:[];
const present=(x,id)=>x instanceof Set?x.has(id):x instanceof Map?Number(x.get(id)||0)>0:Array.isArray(x)?x.includes(id):typeof x?.[id]==='boolean'?x[id]:Number(x?.[id]||0)>0;
const members=x=>new Set(x instanceof Set?x:x instanceof Map?[...x.keys()].filter(k=>present(x,k)):Array.isArray(x)?x:Object.keys(x||{}).filter(k=>present(x,k)));
const diff=(a,b)=>[...a].filter(x=>!b.has(x)).concat([...b].filter(x=>!a.has(x)));
export function createLabFrontier(index,evaluate,copyCandidate=structuredClone){
 const {rules,unlockers}=index;
 const order=Object.keys(rules).filter(id=>id!=='STR_UNAVAILABLE'&&rules[id].cost>0);
 const ranks=new Map(order.map((id,i)=>[id,i]));
 const watch={researched:new Map(),disabled:new Map(),items:new Map(),baseFunctions:new Map(),activeResearch:new Map()};
 function add(map,key,id){if(!key)return;if(!map.has(key))map.set(key,new Set());map.get(key).add(id);}
 for(const id of order){
   const r=rules[id];
   for(const key of [id,...arr(r.dependencies),...(unlockers.get(id)||[]),...arr(r.getOneFree),...arr(r.unlocks),...Object.keys(r.getOneFreeProtected||{}),...Object.values(r.getOneFreeProtected||{}).flatMap(arr)]){
     add(watch.researched,key,id);add(watch.disabled,key,id);
   }
   if(r.needItem)add(watch.items,r.neededItem||id,id);
   for(const key of arr(r.requiresBaseFunc))add(watch.baseFunctions,key,id);
   add(watch.activeResearch,id,id);
 }
 const fields=Object.keys(watch),cache=new Map();
 let prior=null,total=0,last=0,sorted=null;
 function invalidate(){prior=null;sorted=null;cache.clear();}
 function update(w){
   last=0;if(w.pendingFree)return [];
   // Sets are the native representation of these two fields. The original
   // gate treats Map/object representations differently: never cache them.
   const cacheable=w.researched instanceof Set&&w.disabled instanceof Set;
   if(!cacheable)invalidate();
   const now=cacheable?Object.fromEntries(fields.map(f=>[f,members(w[f])])):null;
   let dirty=order;
   if(prior&&now){
     dirty=new Set();
     for(const f of fields)for(const key of diff(prior[f],now[f]))for(const id of watch[f].get(key)||[])dirty.add(id);
   }
   for(const id of dirty){last++;total++;const c=evaluate(index,w,id);if(c)cache.set(id,c);else cache.delete(id);}
   if(last||sorted===null)sorted=[...cache.values()].sort((a,b)=>ranks.get(a.id)-ranks.get(b.id));
   // Cache owns the objects. A consumer may mutate its returned candidates,
   // including dependencies and eligibility; never expose cache references.
   const result=sorted.map(copyCandidate);
   prior=now;if(!cacheable)invalidate();
   return result;
 }
 return {update,invalidate,stats:()=>({eligibleRules:order.length,lastGateChecks:last,totalGateChecks:total})};
}
