// V21: complete AND dependency sets before expecting OXCE's zero-cost
// auto queue. Never invent a standalone "research zero topic" action.
import {planTargetContinuation} from '../public/research-v2/forward/target-extension-core.js';
import {planResourceInputs} from '../public/research-v2/forward/resource-core.js';
import {makeForwardIndex,forwardCandidates} from '../public/research-v2/forward/forward-core.js';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const own=(w,id)=>Number(w.items?.[id]||0);
const activeIds=w=>[...w.researched].filter(id=>active(w,id)).sort();
const preserve=(w,ids)=>ids.every(id=>active(w,id));
const ordinal=(a,b)=>a<b?-1:a>b?1:0;
export function autoZeroGateOptions(rule,unlockers=[]){
 const deps=[...new Set(arr(rule?.dependencies))],requires=[...new Set(arr(rule?.requires))];
 const sources=[...new Set(arr(unlockers))].sort(ordinal),options=[];
 if(requires.length){
  // A protected zero-cost topic is only queued when the current source
  // directly unlocks it; its requires must already be active.
  for(const source of sources)options.push({kind:'PROTECTED_DIRECT_UNLOCK',
   prerequisites:requires.filter(id=>id!==source),trigger:source});
 }else{
  // OXCE accepts all dependencies OR any one direct unlocker.
  if(deps.length)options.push({kind:'ALL_DEPENDENCIES',
   prerequisites:deps.slice(0,-1),trigger:deps.at(-1)});
  for(const source of sources)options.push({kind:'DIRECT_UNLOCK',prerequisites:[],trigger:source});
  if(!deps.length&&!sources.length)options.push({kind:'ANY_COMPLETION',prerequisites:[],trigger:null});
 }
 const seen=new Set();
 return options.filter(x=>{const k=JSON.stringify(x);if(seen.has(k))return false;seen.add(k);return true;});
}
function prepareZeroResources(planner,state,id,prefix,covered,limits){
 const rule=planner.data.researchRules[id],missing={items:{},functions:[]};
 if(rule?.needItem){const item=rule.neededItem||id;if(own(state.world,item)<1)missing.items[item]=1;}
 missing.functions=arr(rule?.requiresBaseFunc).filter(fn=>!state.world.baseFunctions.has(fn));
 if(!Object.keys(missing.items).length&&!missing.functions.length)return state;
 const history=[...prefix,...state.suffix];
 const usedPurchases=new Set(history.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item));
 const prep=planResourceInputs(planner.data,state.world,{id,kind:'lab',missing},{history,usedPurchases,
  maxDepth:limits.resourceDepth,maxActions:limits.resourceActions});
 if(!prep)return null;
 if(!preserve(prep.world,state.protected))return null;
 return {...state,world:prep.world,suffix:[...state.suffix,...prep.steps]};
}
export function planAutoZeroTarget(planner,initialWorld,prefix,row,covered,{maxDepth=8,maxAttempts=90,
 maxPlanDepth=7,maxPlanAttempts=70,resourceDepth=3,resourceActions=10}={}){
 const target=row.id,data=planner.data,rules=data.researchRules,index=makeForwardIndex(data);
 if(Number(rules[target]?.cost)!==0||arr(rules[target]?.requires).length||active(initialWorld,target)||
  initialWorld.disabled.has(target)||initialWorld.pendingFree)return null;
 const protectedIds=activeIds(initialWorld),limits={resourceDepth,resourceActions};
 let attempts=0;
 const start={world:initialWorld,suffix:[],protected:protectedIds,gatePath:[]};
 function appendPlan(state,plan,id){
  if(!plan||!active(plan.world,id)||plan.world.pendingFree||!preserve(plan.world,protectedIds))return null;
  if(prefix.length+state.suffix.length+plan.suffix.length>1200)return null;
  return {...state,world:plan.world,suffix:[...state.suffix,...plan.suffix],gatePath:[...state.gatePath,id]};
 }
 function triggerAny(state,id){
  const choices=forwardCandidates(index,state.world).filter(c=>['lab','repeat','event','mission'].includes(c.kind));
  choices.sort((a,b)=>Number(!arr(rules[a.id]?.unlocks).includes(id))-Number(!arr(rules[b.id]?.unlocks).includes(id))||
   Number(rules[a.id]?.cost||0)-Number(rules[b.id]?.cost||0)||ordinal(a.id,b.id));
  for(const candidate of choices.slice(0,5)){
   if(++attempts>maxAttempts)break;
   const rule=rules[candidate.id],plan=planTargetContinuation(planner,state.world,[...prefix,...state.suffix],
    {id:candidate.id,item:rule?.needItem?(rule.neededItem||candidate.id):null},covered,
    {maxDepth:maxPlanDepth,maxAttempts:maxPlanAttempts,followRounds:0});
   const next=appendPlan(state,plan,candidate.id);
   if(next&&active(next.world,id))return next;
  }
  return active(state.world,id)?state:null;
 }
 function ensureGate(state,id,stack,depth){
  if(active(state.world,id))return state;
  if(state.world.disabled.has(id)||depth>maxDepth||stack.has(id)||++attempts>maxAttempts)return null;
  const rule=rules[id];if(!rule)return null;
  if(Number(rule.cost)>0){
   const plan=planTargetContinuation(planner,state.world,[...prefix,...state.suffix],
    {id,item:rule.needItem?(rule.neededItem||id):null},covered,
    {maxDepth:maxPlanDepth,maxAttempts:maxPlanAttempts,followRounds:0});
   return appendPlan(state,plan,id);
  }
  if(Number(rule.cost)!==0)return null;
  return ensureZero(state,id,stack,depth);
 }
 function ensureZero(state,id,stack,depth){
  if(active(state.world,id))return state;
  const rule=rules[id];if(!rule||state.world.disabled.has(id)||depth>maxDepth||stack.has(id))return null;
  const prepared=prepareZeroResources(planner,state,id,prefix,covered,limits);if(!prepared)return null;
  const unlockers=index.unlockers.get(id)||[],options=autoZeroGateOptions(rule,unlockers);
  const nextStack=new Set([...stack,id]);
  for(const option of options){
   let trial={...prepared,gatePath:[...prepared.gatePath]};
   let failed=false;
   for(const gate of option.prerequisites){
    trial=ensureGate(trial,gate,nextStack,depth+1);
    if(!trial){failed=true;break;}
    if(active(trial.world,id))return trial;
   }
   if(failed)continue;
   if(option.trigger){
    trial=ensureGate(trial,option.trigger,nextStack,depth+1);
    if(!trial)continue;
    if(active(trial.world,id))return trial;
   }
   // If every gate was already active before a source completion, the
   // previous campaign snapshot may predate resource availability. Trigger
   // one real, currently available positive-cost action to re-evaluate queue.
   if(!active(trial.world,id)){
    const kicked=triggerAny(trial,id);if(kicked&&active(kicked.world,id))return kicked;
   }
  }
  return active(prepared.world,id)?prepared:null;
 }
 const result=ensureZero(start,target,new Set(),0);
 if(!result||!active(result.world,target)||!result.suffix.length||result.world.pendingFree||
  !preserve(result.world,protectedIds))return null;
 return {world:result.world,suffix:result.suffix,newIds:[...new Set(result.suffix.flatMap(()=>[]))],
  gatePath:result.gatePath,attempts,targetReachedAfter:result.suffix.length,lane:'AUTO_ZERO_DEPENDENCY_CHAIN'};
}
