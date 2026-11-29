// V4.28: research-only execution. No hourly clock, payroll or base footprint.
import assert from "node:assert/strict";
import {createForwardResearch} from "./atlas-overcap-forward-research-v3.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
import {optimizeTrainingOrders} from "./atlas-overcap-forward-training-optimizer-v4.mjs";
export const LIGHT_FUNDS=1000000000;
export function createLightResearch(data,{maxMonth=120,ordinaryItems=[],repeatSampleSources=[]}={}){
 const engine=createForwardResearch(data,{maxMonth,repeatSampleSources});
 const ordinary=new Set(ordinaryItems);
 // Research specimens and event/manufacture rewards must not be assumed.
 const protectedItems=new Set(Object.entries(data.researchRules).filter(([,r])=>r.needItem).map(([id,r])=>r.neededItem||id));
 for(const [id,s] of Object.entries(data.itemSupply||{})){
  if(s.researchGrants?.length||s.eventGrants?.length||s.manufacture?.length)protectedItems.add(id);
 }
 for(const id of ordinary)assert(data.itemSupply?.[id]?.exists&&!protectedItems.has(id),"UNSAFE_ORDINARY_ITEM:"+id);
 function normalize(world){
  const w=structuredClone(world);w.funds=LIGHT_FUNDS;
  for(const id of ordinary)w.items[id]=Math.max(w.items[id]||0,1000);
  return w;
 }
 function resume(world,firstRoot=null){
  assert(world.researched instanceof Set&&world.disabled instanceof Set);
  assert(!world.activeResearch?.size,"ACTIVE_LAB_NOT_SETTLED");
  return {world:normalize(world),firstRoot,steps:[]};
 }
 const start=()=>resume(engine.start());
 const options=s=>engine.options(s.world,s.firstRoot);
 function applyOption(s,option){
  const action=option.action;
  const before=s.world,r=engine.apply(before,option.action,s.firstRoot),world=normalize(r.world);
  return {world,firstRoot:s.firstRoot||action.id,steps:[...s.steps,{action:option.action,evidence:option.evidence,added:[...world.researched].filter(id=>!before.researched.has(id)),conditional:!!r.conditional}]};
 }
 function advance(s,action){
  const option=options(s).choices.find(o=>JSON.stringify(o.action)===JSON.stringify(action));
  assert(option,"ACTION_NOT_AVAILABLE");return applyOption(s,option);
 }
 function explore(initial,{targets=[],maxNodes=500,maxExpanded=50}={}){
  assert(Number.isSafeInteger(maxNodes)&&maxNodes>0&&Number.isSafeInteger(maxExpanded)&&maxExpanded>0);
  const nodes=[initial],seen=new Set([exactStateHash([initial.firstRoot,initial.world])]),open=[0],hits={},errors=[],gaps={};
  let expanded=0;
  while(open.length&&expanded<maxExpanded&&nodes.length<maxNodes){
   // Prefer progress toward requested topics, then research depth.
   const score=i=>targets.filter(id=>nodes[i].world.researched.has(id)&&!nodes[i].world.disabled.has(id)).length*10000+nodes[i].world.researched.size;
   open.sort((a,b)=>score(b)-score(a)||a-b);
   const i=open.shift(),s=nodes[i];expanded++;
   const result=options(s);
   for(const g of result.unresolved)gaps[g.kind]=(gaps[g.kind]||0)+1;
   const priority=o=>targets.includes(o.action.id||o.action.research)?0:o.action.type==="freeResearch"||o.action.type==="sourceResearchDelivery"?1:2;
   const ordered=[...result.choices].sort((a,b)=>priority(a)-priority(b));
   // Reserve node capacity for later expansions rather than exhausting it on the first fan-out.
   const edgeLimit=Math.max(1,Math.floor((maxNodes-1)/maxExpanded));
   for(const option of ordered.slice(0,edgeLimit)){
    const {action}=option;
    if(nodes.length>=maxNodes)break;
    try{
     const next=applyOption(s,option),key=exactStateHash([next.firstRoot,next.world]);
     if(seen.has(key))continue;
     seen.add(key);open.push(nodes.length);nodes.push(next);
    }catch(e){errors.push({node:i,action,reason:e.message});}
   }
  }
  for(const id of targets){const found=nodes.find(s=>s.world.researched.has(id)&&!s.world.disabled.has(id));if(found)hits[id]=found.steps;}
  return {nodes,expanded,open:open.length,hits,errors,gaps,normalizationComplete:false,actualGameCertified:false};
 }
 function train(s,member,candidateIds,opts={}){
  return optimizeTrainingOrders(data,normalize(s.world),member,candidateIds,{...opts,maxSpend:LIGHT_FUNDS,maxDays:Infinity});
 }
 return {start,resume,options,advance,explore,train};
}
