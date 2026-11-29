// V4.41: deterministic one-shot training application for research careers.
// Only explicit ordinary-stock assumptions may be filled; research, rank,
// body, function, status and transformation history remain source-gated.
import assert from "node:assert/strict";
import {eligibleTransformation,applyTransformation,STAT_KEYS} from "../public/soldiers/modern/eligibility.js";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
export function applyOneShotTraining(data,source,memberId,id,{ordinaryItems=[]}={}){
 const rule=data.transformations.find(t=>t.id===id),member=source.soldiers.find(m=>m.id===memberId);
 assert(rule&&member?.state.exactStats&&member.state.status==="healthy");
 assert(rule.forbiddenPreviousTransformations.includes(id),"REPEATABLE_RULE_USE_REPEAT_ENGINE:"+id);
 assert(rule.allowsLiveSoldiers&&!rule.createsClone&&!rule.producedItem&&!rule.producedSoldierType&&!rule.reset&&!rule.resetRank&&!rule.removeTransformations?.length);
 assert(Number.isSafeInteger(rule.transferTime)&&rule.transferTime>=0&&Number.isSafeInteger(rule.recoveryTime)&&rule.recoveryTime>=0&&Number.isSafeInteger(rule.cost)&&rule.cost>=0);
 assert(!rule.rerollStats);
 for(const field of ["flatMin","flatMax","percentMin","percentMax","percentGainedMin","percentGainedMax"])
  assert(Object.values(rule[field]||{}).every(v=>v===0),"RNG_TRAINING:"+id);
 const allowed=new Set(ordinaryItems),w=structuredClone(source),m=w.soldiers.find(x=>x.id===memberId),before=exactStateHash(source),assumptions=[];
 for(const [item,count] of Object.entries(rule.requiredItems||{})){
  const have=Number(w.items[item]||0);
  if(have<count){
   assert(allowed.has(item),"UNAPPROVED_ORDINARY_ITEM:"+item);
   const add=count-have;w.items[item]=have+add;
   assumptions.push({kind:"ORDINARY_STOCK_ASSUMED",item,count:add});
  }
 }
 const opts={mode:"current",researched:[...w.researched],disabled:[...w.disabled],baseFunctions:[...w.baseFunctions],items:w.items,funds:w.funds,commendations:m.commendations||{}};
 const verdict=eligibleTransformation(rule,m.state,data,opts);
 assert.equal(verdict.kind,"eligible",JSON.stringify({id,verdict}));
 const next=applyTransformation(rule,m.state,data,opts).state;
 assert(next.exactStats&&next.status==="healthy"&&next.soldierType===m.state.soldierType&&next.history.has(id));
 for(const [item,count] of Object.entries(rule.requiredItems||{})){assert(w.items[item]>=count);w.items[item]-=count;}
 assert(w.funds>=rule.cost,"TRAINING_FUNDS:"+id);w.funds-=rule.cost;m.state=next;
 assert.equal(exactStateHash(source),before,"SOURCE_MUTATED");
 return {world:w,step:{id,cost:rule.cost,recoveryDays:rule.recoveryTime,transferHours:rule.transferTime,timingOmitted:true,consumed:rule.requiredItems||{},beforeHash:before,afterHash:exactStateHash(w),assumptions,stats:Object.fromEntries(STAT_KEYS.map(k=>[k,next.currentStats[k]]))},verdict};
}
