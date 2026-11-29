// V4.35: finite source-backed actions for a research-only campaign.
// Score thresholds, expedition completion and tactical recovery are explicit
// assumptions, never measurements. No hourly clock or economic simulation.
import assert from "node:assert/strict";
import {purchaseGateVerdict} from "./atlas-overcap-forward-purchase-gate-v3.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const qty=(w,id)=>Number(w.items[id]||0);
const settled=w=>!w.pendingFree&&!w.forwardDeliveries?.length;
export function createGdxLight(data,engine,persuasion,prison,manufactureFields){
 assert.equal(persuasion.sourceMetadataSha256,data.meta.source.metadataSha256);
 const recipes=new Map(persuasion.recipes.map(r=>[r.id,r]));
 for(const r of recipes.values()){
  const raw=manufactureFields[r.id];assert(raw&&raw.time===r.time&&raw.cost===r.cost&&raw.space===r.space,"RECIPE_SOURCE_MISMATCH");
  assert.deepEqual(raw.requiredItems,r.inputs);assert.deepEqual(raw.producedItems,r.fixed);
  assert.deepEqual(raw.randomProducedItems,r.outcomes.map(o=>[o.weight,o.items]));
  assert(!raw.transferTimes&&!raw.requiredCrafts&&!raw.spawnedPersonType&&!raw.producedCraft);
 }
 const loot=data.itemSupply[prison.sample].mapLoot.sources;
 assert(loot.length===1&&loot[0].count===prison.count&&loot[0].block===prison.block&&loot[0].mapScript===prison.mapScript);
 assert(loot[0].selectors.some(x=>x.soleCandidate&&x.candidateCount===1));
 assert(data.forwardStartingBase.crafts.some(c=>prison.allowedCraft.includes(c.type)),"NO_ALLOWED_START_CRAFT");
 function record(s,w,action,evidence){
  assert(settled(s.world));
  return {world:w,firstRoot:s.firstRoot,steps:[...s.steps,{action,evidence,conditional:true,added:[...w.researched].filter(k=>!s.world.researched.has(k)),beforeHash:exactStateHash(s.world),afterHash:exactStateHash(w)}]};
 }
 function advance(s,a){
  const w=s.world;assert(s.firstRoot&&settled(w),"UNSETTLED_WORLD");
  if(a.type==="conditionalCaptainScore"){
   const id=a.id;assert(["STR_CAPTAINS_RANK_01","STR_CAPTAINS_RANK_02"].includes(id));
   const source=data.eventResearchSources[id].find(e=>e.event===id),script=source.scripts.find(x=>x.script===id);
   const min=script.otherConditions.minScore;
   assert(Number.isSafeInteger(min)&&min>0&&Object.keys(script.otherConditions).length===1);
   assert(a.assumedScore===min&&!active(w,id)&&!w.disabled.has(id)&&w.month>=script.firstMonth&&script.researchPositive.every(k=>active(w,k)));
   assert(!Object.hasOwn(w,"score"),"UNEXPECTED_OBSERVED_SCORE");
   const temporary={...s,world:{...w,score:min}};
   const step={type:"eventResearch",research:id,event:id,script:id,assumeOutcome:true};
   const r=engine.advance(temporary,step);
   delete r.world.score;
   return record(s,r.world,a,{kind:"CONDITIONAL_MONTHLY_SCORE_GATE",source:step,threshold:min,assumedScore:min,actualScore:null,requires:script.researchPositive,firstMonth:script.firstMonth,scope:"Sufficient successful campaign activity assumed; score not simulated or retained."});
  }
  if(a.type==="conditionalExpeditionPurchase"){
   const p=persuasion.purchase,v=purchaseGateVerdict(w,p.id,data.itemSupply[p.id]);
   assert(a.id===p.id&&a.count===1&&v.ok&&v.cost===p.cost&&active(w,"STR_EXPEDITIONS"),"EXPEDITION_PURCHASE_GATE");
   assert.deepEqual(v.research,[...p.requires].sort());
   const next=structuredClone(w);next.items[p.id]=qty(next,p.id)+1;
   return record(s,next,a,{kind:"SOURCE_PURCHASE_AND_TRANSFER",requires:v.research,cost:p.cost,transferHours:p.transferHours,assumption:"Funds, expedition completion and free storage assumed."});
  }
  if(a.type==="conditionalExpeditionManufacture"){
   const r=recipes.get(a.id),o=r?.outcomes[a.outcome];assert(r&&o&&o.weight>0&&r.requires.every(k=>active(w,k))&&r.functions.every(k=>w.baseFunctions.has(k)),"EXPEDITION_RECIPE_GATE");
   assert(Object.entries(r.inputs).every(([k,n])=>qty(w,k)>=n),"EXPEDITION_INPUT_MISSING");
   const next=structuredClone(w),outputs={...r.fixed};
   for(const [k,n] of Object.entries(r.inputs))next.items[k]=qty(next,k)-n;
   for(const [k,n] of Object.entries(o.items))outputs[k]=(outputs[k]||0)+n;
   for(const [k,n] of Object.entries(outputs))next.items[k]=qty(next,k)+n;
   return record(s,next,a,{kind:"SOURCE_WEIGHTED_MANUFACTURE",inputs:r.inputs,outputs,requires:r.requires,weight:o.weight,totalWeight:r.totalWeight,source:r.anchor});
  }
  if(a.type==="conditionalPrisonRecovery"){
   assert(a.id===prison.id&&a.recover===true&&prison.positive.every(k=>active(w,k))&&prison.negative.every(k=>!w.researched.has(k))&&!w.completedMissions.has(prison.id),"PRISON_GATE");
   const step={type:"missionResearch",research:prison.successResearch,deployment:prison.id,script:prison.script,assumeOutcome:true};
   const r=engine.advance(s,step);
   assert(r.world.researched.has(prison.successResearch)&&r.world.completedMissions.has(prison.id),"MISSION_REWARD_NOT_APPLIED");
   r.world.items[prison.sample]=qty(r.world,prison.sample)+prison.count;
   return record(s,r.world,a,{kind:"SOURCE_MISSION_VICTORY_AND_DOCUMENT_RECOVERY",source:step,document:prison.sample,count:prison.count,block:prison.block,mapScript:prison.mapScript,allowedCraft:prison.allowedCraft,actualDebrief:false,assumptions:["Eligible site and allowed starting craft retained","Victory and recovery before site expiry assumed"]});
  }
  throw Error("UNKNOWN_GDX_LIGHT_ACTION");
 }
 function rank(s,id){
  if(active(s.world,id))return s;
  const source=data.eventResearchSources[id]?.find(e=>e.event===id)?.scripts.find(x=>x.script===id);
  assert(source,"MISSING_RANK_SOURCE");
  return advance(s,{type:"conditionalCaptainScore",id,assumedScore:source.otherConditions.minScore});
 }
 function expedition(s,item){
  const box="STR_LOOTBOX_EXPEDITION",debrief="STR_EXPEDITION_DEBRIEF",open="STR_LOOTBOX_EXPEDITION_EX";
  if(qty(s.world,item)>0)return s;
  const outcome=recipes.get(open).outcomes.findIndex(x=>qty({items:x.items},item)>0);
  assert(outcome>=0,"NO_EXPEDITION_OUTCOME:"+item);
  if(!qty(s.world,box)){
   if(!qty(s.world,persuasion.purchase.id))s=advance(s,{type:"conditionalExpeditionPurchase",id:persuasion.purchase.id,count:1});
   s=advance(s,{type:"conditionalExpeditionManufacture",id:debrief,outcome:2});
  }
  return advance(s,{type:"conditionalExpeditionManufacture",id:open,outcome});
 }
 return {advance,rank,expedition};
}
