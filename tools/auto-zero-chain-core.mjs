// V21: complete AND dependency sets before expecting OXCE's zero-cost
// auto queue. Never invent a standalone "research zero topic" action.
import {planTargetContinuation} from '../public/research-v2/forward/target-extension-core.js';
import {tryExtensionTransaction} from '../public/research-v2/forward/extension-core.js';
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
 maxPlanDepth=7,maxPlanAttempts=70,resourceDepth=3,resourceActions=10,deadline=Infinity}={}){
 const target=row.id,data=planner.data,rules=data.researchRules,index=makeForwardIndex(data);
 if(Number(rules[target]?.cost)!==0||active(initialWorld,target)||
  initialWorld.disabled.has(target)||initialWorld.pendingFree)return null;
 const protectedIds=activeIds(initialWorld),limits={resourceDepth,resourceActions};
 let attempts=0;
 const available=()=>Date.now()<deadline&&attempts<maxAttempts;
 const start={world:initialWorld,suffix:[],protected:protectedIds,gatePath:[]};
 function appendPlan(state,plan,id){
  if(!plan||!active(plan.world,id)||plan.world.pendingFree||!preserve(plan.world,protectedIds))return null;
  if(prefix.length+state.suffix.length+plan.suffix.length>1200)return null;
  return {...state,world:plan.world,suffix:[...state.suffix,...plan.suffix],gatePath:[...state.gatePath,id]};
 }
 function executeReady(state,candidate,preferred){
  if(!available())return null;attempts++;
  const history=[...prefix,...state.suffix],need=Object.keys(candidate.missing?.items||{}).length||candidate.missing?.functions?.length;
  const prep=need?planResourceInputs(data,state.world,candidate,{history,usedPurchases:new Set(history.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item)),maxDepth:resourceDepth,maxActions:resourceActions}):{world:state.world,steps:[]};
  if(!prep||!preserve(prep.world,protectedIds))return null;
  const tx=tryExtensionTransaction(data,index,prep.world,[...history,...prep.steps],{...candidate,missing:{items:{},functions:[]}},covered,new Set(protectedIds),{preferredFree:preferred});
  if(!tx)return null;
  return appendPlan(state,{world:tx.world,suffix:[...prep.steps,...tx.steps]},candidate.id);
 }
 function triggerAny(state,id,onlySource=null){
  const choices=forwardCandidates(index,state.world).filter(c=>['lab','repeat','event','mission'].includes(c.kind)&&(!onlySource||c.id===onlySource));
  const missing=c=>Object.keys(c.missing?.items||{}).length+(c.missing?.functions?.length||0);
  choices.sort((a,b)=>Number(!arr(rules[a.id]?.unlocks).includes(id))-Number(!arr(rules[b.id]?.unlocks).includes(id))||
   missing(a)-missing(b)||Number(covered.has(a.id))-Number(covered.has(b.id))||ordinal(a.id,b.id));
  for(const candidate of choices.slice(0,8)){
   const next=executeReady(state,candidate,id);
   if(next&&active(next.world,id))return next;
   if(!available())break;
  }
  return active(state.world,id)?state:null;
 }
 function ensureGate(state,id,stack,depth){
  if(active(state.world,id))return state;
  if(state.world.disabled.has(id)||depth>maxDepth||stack.has(id)||!available())return null;
  attempts++;
  const rule=rules[id];if(!rule)return null;
  if(Number(rule.cost)>0){
   const ready=forwardCandidates(index,state.world).filter(c=>c.id===id&&['lab','event','mission'].includes(c.kind));
   for(const c of ready.slice(0,3)){const p=executeReady(state,c,id);if(p&&active(p.world,id))return p;}
   if(!available())return null;
   const plan=planTargetContinuation(planner,state.world,[...prefix,...state.suffix],
    {id,item:rule.needItem?(rule.neededItem||id):null},covered,
    {maxDepth:maxPlanDepth,maxAttempts:maxPlanAttempts,followRounds:0});
   return appendPlan(state,plan,id);
  }
  if(Number(rule.cost)!==0)return null;
  const zero=ensureZero(state,id,stack,depth);
  if(zero||!available())return zero;
  // A zero prerequisite may itself be a real free/lookup/event reward.
  // The existing target planner may prove that mechanism independently.
  const plan=planTargetContinuation(planner,state.world,[...prefix,...state.suffix],
   {id,item:rule.needItem?(rule.neededItem||id):null},covered,
   {maxDepth:maxPlanDepth,maxAttempts:maxPlanAttempts,followRounds:0});
  return appendPlan(state,plan,id);
 }
 function ensureZero(state,id,stack,depth){
  if(active(state.world,id))return state;
  const rule=rules[id];if(!rule||state.world.disabled.has(id)||depth>maxDepth||stack.has(id)||!available())return null;
  const prepared=prepareZeroResources(planner,state,id,prefix,covered,limits);if(!prepared)return null;
  const unlockers=index.unlockers.get(id)||[],options=autoZeroGateOptions(rule,unlockers);
  const missingCost=o=>[...o.prerequisites,o.trigger].filter(g=>g&&!active(prepared.world,g)).length;
  options.sort((a,b)=>missingCost(a)-missingCost(b));
  const nextStack=new Set([...stack,id]);
  for(const option of options){
   if(!available())break;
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
    const kicked=triggerAny(trial,id,option.kind==='PROTECTED_DIRECT_UNLOCK'?option.trigger:null);if(kicked&&active(kicked.world,id))return kicked;
   }
  }
  return active(prepared.world,id)?prepared:null;
 }
 const result=ensureZero(start,target,new Set(),0);
 if(!result||!active(result.world,target)||!result.suffix.length||result.world.pendingFree||
  !preserve(result.world,protectedIds))return null;
 return {world:result.world,suffix:result.suffix,newIds:[...result.world.researched].filter(id=>!covered.has(id)&&!initialWorld.researched.has(id)).sort(ordinal),
  gatePath:result.gatePath,attempts,targetReachedAfter:result.suffix.length,lane:'AUTO_ZERO_DEPENDENCY_CHAIN'};
}
