// V23 scheduling and evidence-bound resource bridge lane.
import {chooseAdaptiveParents,planAdaptiveTarget} from '../public/research-v2/forward/adaptive-extension-core.js';
import {rankTargetParents} from '../public/research-v2/forward/target-extension-core.js';
import {planManufactureContinuation} from '../public/research-v2/forward/manufacture-extension-core.js';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const own=(w,id)=>Number(w.items?.[id]||0);
const ord=(a,b)=>a<b?-1:a>b?1:0;
export function resourceParentScore(planner,row,world){
 if(world.pendingFree||world.disabled.has(row.id))return Infinity;
 const functions=arr(row.functions).filter(fn=>!world.baseFunctions.has(fn)).length;
 if(!row.item)return functions*2;
 if(own(world,row.item)>0)return functions*2-12;
 const recipes=planner.lab.recipes.get(row.item)||[],supply=planner.data.itemSupply?.[row.item];
 const options=recipes.map(r=>arr(r.requires).filter(id=>!active(world,id)).length*2+
  arr(r.requiresBaseFunc).filter(fn=>!world.baseFunctions.has(fn)).length*2+
  Object.entries(r.requiredItems||{}).reduce((n,[id,q])=>n+Math.min(5,Math.max(0,q-own(world,id))),0)+
  Number(!!r.randomEvidence)*2);
 if(supply?.exists&&row.supply.includes('PURCHASE'))options.push(arr(supply.buyRequires).filter(id=>!active(world,id)).length*2+
  arr(supply.buyRequiresBaseFunc).filter(fn=>!world.baseFunctions.has(fn)).length*2+1);
 for(const g of arr(planner.data.researchSpawnGrants?.[row.item]))options.push(active(world,g.research)?0:4);
 if(row.supply.some(s=>s==='EVENT_GRANT'||s==='MAP_RECOVERY_AFTER_WITNESSED_MISSION'))options.push(6);
 return functions*2+(options.length?Math.min(...options):18);
}
export function selectResourceParents(planner,row,parents,history,worldFor,freshIds,{limit=5,shortlist=12}={}){
 const byId=new Map(parents.map(p=>[p.route.candidateId,p.route])),hits=new Map();
 const fresh=parents.filter(p=>freshIds.has(p.route.candidateId));
 function add(xs){for(const x of xs)if(!hits.has(x.candidateId))hits.set(x.candidateId,x);}
 add(chooseAdaptiveParents(planner,row,parents,history,{limit:shortlist}));
 add(chooseAdaptiveParents(planner,row,fresh,history,{limit:Math.min(5,shortlist)}));
 add(rankTargetParents(planner,row,parents,{limit:4}));
 const ranked=[];
 for(const hit of hits.values()){
  const parent=byId.get(hit.candidateId);if(!parent)continue;
  // A broken parent is never used as a resource heuristic.
  let w;try{w=worldFor(parent);}catch{continue;}
  const resourceScore=resourceParentScore(planner,row,w);if(!Number.isFinite(resourceScore))continue;
  ranked.push({...hit,resourceScore,fresh:freshIds.has(hit.candidateId)});
 }
 ranked.sort((a,b)=>(a.score+a.resourceScore)-(b.score+b.resourceScore) || Number(b.fresh)-Number(a.fresh)||a.steps-b.steps||ord(a.candidateId,b.candidateId));
 // Keep the best scored state, plus at least one competitive recent state.
 const out=ranked.slice(0,limit),recent=ranked.find(x=>x.fresh&&!out.some(p=>p.candidateId===x.candidateId));
 if(limit>1&&recent&&out.length===limit&&!out.some(x=>x.fresh))out[out.length-1]=recent;
 return out;
}
export function planResourceBridgeV23(planner,world,prefix,row,covered,{deadline=Infinity,followRounds=1,resourceFirst=false}={}){
 const attempt=(options)=>{
  if(Date.now()>=deadline)return null;
  const result=planManufactureContinuation(planner.lab,world,prefix,{id:row.id,item:row.item},covered,{
   forceManufacture:false,maxDepth:11,maxAttempts:180,maxBridgeSteps:64,partialGrants:true,restockPasses:2,deadline,...options});
  if(!result||!active(result.world,row.id))return null;
  const newIds=[...new Set([...result.added,...[...result.world.researched].filter(id=>!world.researched.has(id))])].filter(id=>!covered.has(id)).sort();
  if(!newIds.includes(row.id))return null;
  return {world:result.world,suffix:result.steps,newIds,lane:'LAB_CHAIN',targetReachedAfter:result.steps.length,
   followActions:0,bridgeMode:options.reverseInputs?'REVERSED_RESOURCE_CHAIN':'RESTOCK_RESOURCE_CHAIN'};
 };
 const standard=()=>Date.now()<deadline?planAdaptiveTarget(planner,world,prefix,row,covered,{followRounds}):null;
 if(!resourceFirst){const p=standard();if(p)return {...p,bridgeMode:'STANDARD'};}
 const first=attempt({reverseInputs:false,preferRandom:false});
 if(first)return first;
 if(row.item||row.supply.length){const second=attempt({reverseInputs:true,preferRandom:row.supply.includes('CONDITIONAL_RANDOM_MANUFACTURE')});if(second)return second;}
 if(resourceFirst){const p=standard();if(p)return {...p,bridgeMode:'STANDARD'};}
 return null;
}
