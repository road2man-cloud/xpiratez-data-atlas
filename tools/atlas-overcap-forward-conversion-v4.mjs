// V4.32: bounded living body transitions and training on the destination body.
// Future-gate scenarios are not campaign worlds. Their missing prerequisites
// are attached to results; only current mode can claim checkpoint eligibility.
import assert from "node:assert/strict";
import {eligibleTransformation,applyTransformation,STAT_KEYS} from "../public/soldiers/modern/eligibility.js";
import {careerStats} from "./atlas-overcap-forward-clock-v4-career.mjs";
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const score=s=>STAT_KEYS.filter(k=>k!=="mana").reduce((n,k)=>n+s.effective[k],0);
const valid=s=>STAT_KEYS.every(k=>Number.isSafeInteger(s.currentStats[k])&&s.currentStats[k]>=(k==="health"?1:0));
export function searchConversionOrders(data,world,member,ids,{conditionalRule=null,maxNodes=12000}={}){
 assert(member.state.exactStats&&member.state.status==="healthy"&&valid(member.state));
 assert(new Set(ids).size===ids.length&&ids.length<=8&&Number.isSafeInteger(maxNodes)&&maxNodes>0);
 const rules=ids.map(id=>{
  const r=data.transformations.find(t=>t.id===id);
  assert(r&&r.allowsLiveSoldiers&&!r.createsClone&&!r.producedItem&&!r.rerollStats&&
   ["flat","percent","percentGained"].every(k=>STAT_KEYS.every(s=>(r[k+"Min"]?.[s]||0)===(r[k+"Max"]?.[s]||0))),"UNSUPPORTED_RULE:"+id);
  assert(Number.isSafeInteger(r.cost)&&r.cost>=0&&Number.isSafeInteger(r.recoveryTime)&&r.recoveryTime>=0&&Number.isSafeInteger(r.transferTime)&&r.transferTime>=0);
  return r;
 });
 const conversion=conditionalRule&&rules.find(r=>r.id===conditionalRule);
 assert(!conditionalRule||conversion?.producedSoldierType,"CONDITIONAL_RULE_MUST_CONVERT");
 const rows=[],blocked={};let nodes=0,truncated=false;
 const stock={...world.items};
 function visit(s,items,used,steps,cost,days,transferHours,assumptions){
  if(nodes>=maxNodes){truncated=true;return;}nodes++;
  const stats=careerStats({...member,state:s},data);
  const cap=stats.rawStatCaps,rawExcess=Object.fromEntries(STAT_KEYS.filter(k=>stats.raw[k]>cap[k]).map(k=>[k,stats.raw[k]-cap[k]])),effectiveExcess=Object.fromEntries(STAT_KEYS.filter(k=>stats.effective[k]>cap[k]).map(k=>[k,stats.effective[k]-cap[k]]));
  rows.push({body:s.soldierType,score:score(stats),stats,rawExcess,effectiveExcess,path:steps.map(x=>x.id),steps,cost,days,transferHours,assumptions,scope:assumptions.length?"CONDITIONAL_TRANSFORMATION_NUMERIC_ONLY":"CURRENT_CHECKPOINT_MODEL"});
  for(const r of rules){
   if(used.has(r.id)||s.history.has(r.id)||!arr(r.allowedSoldierTypes).includes(s.soldierType))continue;
   if(cost+r.cost>world.funds)continue;
   if(arr(r.requires).some(k=>world.disabled.has(k)||!data.researchRules[k]))continue;
   const future=r.id===conditionalRule,missingResearch=arr(r.requires).filter(k=>!active(world,k)),missingFunctions=arr(r.requiresBaseFunc).filter(k=>!world.baseFunctions.has(k)),missingItems=Object.fromEntries(Object.entries(r.requiredItems||{}).filter(([k,n])=>(items[k]||0)<n).map(([k,n])=>[k,n-(items[k]||0)]));
   const nextItems={...items};
   if(future)for(const [k,n] of Object.entries(missingItems))nextItems[k]=(nextItems[k]||0)+n;
   const options={mode:"current",researched:[...world.researched,...(future?missingResearch:[])],disabled:[...world.disabled],baseFunctions:[...world.baseFunctions,...(future?missingFunctions:[])],items:nextItems,funds:world.funds-cost,commendations:member.commendations||{}};
   const verdict=eligibleTransformation(r,s,data,options);
   if(verdict.kind!=="eligible"){blocked[r.id]??={};for(const k of [...verdict.blockers,...verdict.conditions])blocked[r.id][k]=(blocked[r.id][k]||0)+1;continue;}
   const next=applyTransformation(r,s,data,options).state;
   assert(next.exactStats&&next.status==="healthy"&&valid(next),"NONDETERMINISTIC_OR_INVALID_TRANSITION:"+r.id);
   assert(next.soldierType===(r.producedSoldierType||s.soldierType),"WRONG_DESTINATION");
   for(const [k,n] of Object.entries(r.requiredItems||{})){assert(nextItems[k]>=n);nextItems[k]-=n;}
   const assumed=future&&(missingResearch.length||missingFunctions.length||Object.keys(missingItems).length)?[{rule:r.id,research:missingResearch,functions:missingFunctions,items:missingItems,chronologyVerified:false}]:[];
   const step={id:r.id,from:s.soldierType,to:next.soldierType,reset:r.reset,rankBefore:s.rank,rankAfter:next.rank,removedBonuses:[...s.bonusCounts.keys()].filter(k=>!next.bonusCounts.has(k)),addedBonuses:[...next.bonusCounts.keys()].filter(k=>!s.bonusCounts.has(k)),rawBefore:{...s.currentStats},rawAfter:{...next.currentStats}};
   visit(next,nextItems,new Set([...used,r.id]),[...steps,step],cost+r.cost,days+r.recoveryTime,transferHours+r.transferTime,[...assumptions,...assumed]);
  }
 }
 visit(member.state,stock,new Set(),[],0,0,0,[]);
 const byBody={};
 const compare=(a,b)=>b.score-a.score||a.days-b.days||a.cost-b.cost||a.path.join("|").localeCompare(b.path.join("|"));
 for(const r of rows)(byBody[r.body]??=[]).push(r);
 const result=Object.fromEntries(Object.entries(byBody).map(([body,xs])=>{
  xs.sort(compare);
  const frontier=xs.filter((r,i)=>!xs.some((q,j)=>j!==i&&q.score>=r.score&&q.cost<=r.cost&&q.days<=r.days&&q.transferHours<=r.transferHours&&(q.score>r.score||q.cost<r.cost||q.days<r.days||q.transferHours<r.transferHours)));
  return [body,{count:xs.length,best:xs[0],pareto:frontier}];
 }));
 return {nodes,exhaustive:!truncated,byBody:result,blocked,convertedRows:rows.filter(r=>r.body!==member.state.soldierType).length};
}
