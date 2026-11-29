// V4.26: exhaustive bounded training-order production, without speculative unlocks.
// Scope: explicitly supplied, deterministic, one-shot living same-body trainings.
import assert from "node:assert/strict";
import {initialState,eligibleTransformation,applyTransformation,STAT_KEYS} from "../public/soldiers/modern/eligibility.js";
import {careerStats} from "./atlas-overcap-forward-clock-v4-career.mjs";
const sumKeys=STAT_KEYS.filter(k=>k!=="mana");
const lexical=(a,b)=>a.join("|").localeCompare(b.join("|"));
export function selectedBirth(data,profileId,overrides={}){
 const p=data.profiles.find(p=>p.id===profileId),b=data.soldiers.find(b=>b.id===p?.soldierType);
 assert(p?.sourceType==="direct"&&b&&!p.traits?.length&&!p.initialStatsOverride&&!p.currentStatsOverride);
 const state=initialState(data,p,{band:"min"});
 for(const k of Object.keys(overrides))assert(STAT_KEYS.includes(k),"UNKNOWN_BIRTH_STAT:"+k);
 for(const k of STAT_KEYS){
  const lo=p.initialStatsBeforeTraits.min[k],hi=p.initialStatsBeforeTraits.max[k],v=overrides[k]??lo;
  assert(Number.isSafeInteger(v)&&v>=lo&&v<=hi&&lo===b.minStats[k]&&hi===b.maxStats[k],"BIRTH_RANGE:"+k);
  assert(k!=="bravery"||v%10===0,"BIRTH_BRAVERY_STEP");assert(k!=="psiSkill"||v===lo,"BIRTH_PSI_SKILL_FIXED");
  state.initialStats[k]=state.currentStats[k]=v;
 }
 state.exactStats=true;return {id:"candidate",state,commendations:{}};
}
export function optimizeTrainingOrders(data,world,member,candidateIds,{maxDays=Infinity,maxSpend=world.funds,maxNodes=100000,allowExplicitSameBody=false}={}){
 assert(member.state.exactStats&&member.state.status==="healthy");
 assert(new Set(candidateIds).size===candidateIds.length&&candidateIds.length<=8);
 assert(Number.isSafeInteger(maxNodes)&&maxNodes>0&&maxSpend>=0&&maxDays>=0);
 const rules=candidateIds.map(id=>{
  const r=data.transformations.find(t=>t.id===id);
  assert(r&&!r.createsClone&&!r.producedItem&&(!r.producedSoldierType||(allowExplicitSameBody&&r.producedSoldierType===member.state.soldierType&&r.allowedSoldierTypes.length===1&&r.allowedSoldierTypes[0]===r.producedSoldierType))&&!r.reset&&!r.resetRank&&!r.removeTransformations?.length&&r.transferTime===0&&Number.isSafeInteger(r.recoveryTime)&&r.recoveryTime>=0&&Number.isSafeInteger(r.cost)&&r.cost>=0&&r.forbiddenPreviousTransformations.includes(id),"UNSUPPORTED_OR_REPEATABLE:"+id);
  assert(!r.rerollStats&&["flatMin","flatMax","percentMin","percentMax","percentGainedMin","percentGainedMax"].every(k=>Object.values(r[k]||{}).every(v=>v===0)),"RNG_UNSUPPORTED:"+id);
  return r;
 });
 const opts={mode:"current",researched:[...world.researched],disabled:[...world.disabled],baseFunctions:[...world.baseFunctions],commendations:member.commendations||{}};
 const cap=careerStats(member,data).rawStatCaps,rows=[],blocked={},budget=Math.min(world.funds,maxSpend);
 let nodes=0,truncated=false;
 function visit(state,items,cost,days,path){
  if(nodes>=maxNodes){truncated=true;return;}nodes++;
  const stats=careerStats({...member,state},data),score=sumKeys.reduce((n,k)=>n+stats.effective[k],0);
  const excess=Object.fromEntries(sumKeys.filter(k=>stats.raw[k]>cap[k]).map(k=>[k,stats.raw[k]-cap[k]])),effectiveExcess=Object.fromEntries(sumKeys.filter(k=>stats.effective[k]>cap[k]).map(k=>[k,stats.effective[k]-cap[k]]));
  rows.push({path,cost,days,score,stats,rawExcess:excess,effectiveExcess});
  for(const r of rules){
   if(state.history.has(r.id))continue;
   if(cost+r.cost>budget||days+r.recoveryTime>maxDays){blocked[r.id]??={};blocked[r.id].budgetOrDays=(blocked[r.id].budgetOrDays||0)+1;continue;}
   const options={...opts,items,funds:budget-cost};
   const v=eligibleTransformation(r,state,data,options);
   if(v.kind!=="eligible"){
    blocked[r.id]??={};for(const k of [...v.blockers,...v.conditions])blocked[r.id][k]=(blocked[r.id][k]||0)+1;continue;
   }
   const next=applyTransformation(r,state,data,options).state;
   assert(next.exactStats&&next.soldierType===state.soldierType&&next.history.has(r.id),"NONDETERMINISTIC_RESULT");
   const stock={...items};for(const [id,n] of Object.entries(r.requiredItems||{})){assert(stock[id]>=n);stock[id]-=n;}
   visit(next,stock,cost+r.cost,days+r.recoveryTime,[...path,r.id]);
  }
 }
 visit(member.state,{...world.items},0,0,[]);
 const rank=(a,b)=>b.score-a.score||a.days-b.days||a.cost-b.cost||lexical(a.path,b.path);
 rows.sort(rank);
 // Preserve different stat distributions at identical objective coordinates.
 const unique=new Map();for(const r of rows){
  const key=JSON.stringify([r.score,r.days,r.cost,STAT_KEYS.map(k=>r.stats.raw[k]),STAT_KEYS.map(k=>r.stats.effective[k]),Object.entries(r.stats.history).sort()]);
  if(!unique.has(key))unique.set(key,r);
 }
 const pool=[...unique.values()],objectives=[...new Map(pool.map(r=>[[r.score,r.days,r.cost].join("|"),r])).values()];
 const frontierKeys=new Set(objectives.filter(r=>!objectives.some(q=>q.score>=r.score&&q.days<=r.days&&q.cost<=r.cost&&(q.score>r.score||q.days<r.days||q.cost<r.cost))).map(r=>[r.score,r.days,r.cost].join("|")));
 const pareto=pool.filter(r=>frontierKeys.has([r.score,r.days,r.cost].join("|"))).sort(rank);
 const byLength={};for(const r of rows)byLength[r.path.length]??=r;
 return {schema:"ATLAS_BOUNDED_TRAINING_ORDER_SEARCH_V4_26",scope:{candidateIds,maxDays:Number.isFinite(maxDays)?maxDays:null,maxSpend:budget,maxNodes,...(allowExplicitSameBody?{allowExplicitSameBody:true}:{}),objective:"MAX_EFFECTIVE_NON_MANA_SUM_THEN_MIN_RECOVERY_DAYS_THEN_MIN_COST_THEN_LEXICAL"},nodes,exhaustive:!truncated,best:rows[0],baseline:rows.find(r=>r.path.length===0),pareto,byLength,blocked,distinctScores: new Set(rows.map(r=>r.score)).size,allOrders:rows.map(({path,score,cost,days,rawExcess,effectiveExcess})=>({path,score,cost,days,rawExcess,effectiveExcess}))};
}
