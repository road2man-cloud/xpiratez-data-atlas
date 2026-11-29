// V4.39: bounded deterministic repeated mana training.
// Duplicate bonus IDs are tracked as history counts but applied once.
// Native soldier-only stats suppress positive psiSkill bonuses when raw psiSkill <= 0.
import assert from "node:assert/strict";
import {eligibleTransformation,applyTransformation,STAT_KEYS} from "../public/soldiers/modern/eligibility.js";
import {careerStats} from "./atlas-overcap-forward-clock-v4-career.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
export function soldierOnlyCareerStats(member,data){
 const stats=careerStats(member,data);
 if(stats.raw.psiSkill<=0&&stats.effective.psiSkill>0)stats.effective.psiSkill=stats.raw.psiSkill;
 return {...stats,statSemantics:"SOLDIER_ONLY_PSI_UNLOCK_GUARD_V4_39"};
}
export function summarizeCareer(member,data){
 const stats=soldierOnlyCareerStats(member,data),keys=STAT_KEYS.filter(k=>k!=="mana");
 const score=keys.reduce((n,k)=>n+stats.effective[k],0);
 const rawExcess=Object.fromEntries(STAT_KEYS.filter(k=>stats.raw[k]>stats.rawStatCaps[k]).map(k=>[k,stats.raw[k]-stats.rawStatCaps[k]]));
 const effectiveExcess=Object.fromEntries(STAT_KEYS.filter(k=>stats.effective[k]>stats.rawStatCaps[k]).map(k=>[k,stats.effective[k]-stats.rawStatCaps[k]]));
 return {score,mana:stats.effective.mana,stats,rawExcess,effectiveExcess};
}
export function repeatManaTraining(data,source,memberId,id,{maxRepeats=100}={}){
 const rule=data.transformations.find(r=>r.id===id),initial=source.soldiers.find(m=>m.id===memberId);
 assert(initial?.state.exactStats&&initial.state.status==="healthy");
 assert(Number.isSafeInteger(maxRepeats)&&maxRepeats>=1&&maxRepeats<=1000);
 // Deliberately narrow: repeatable, deterministic living same-body, no item
 // or rank changes, no reset, and exactly +1 raw mana. No blanket support
 // for other repeatable transformations or arbitrary caps.
 assert(rule&&rule.allowsLiveSoldiers&&!rule.createsClone&&!rule.producedSoldierType&&!rule.producedItem&&!rule.reset&&!rule.resetRank&&!rule.removeTransformations?.length&&!rule.rerollStats);
 assert(!rule.forbiddenPreviousTransformations.includes(id)&&rule.upperBoundAtStatCaps&&!rule.upperBoundAtMaxStats);
 assert(rule.transferTime===0&&rule.recoveryTime===0&&Number.isSafeInteger(rule.cost)&&rule.cost>0);
 assert(!Object.keys(rule.requiredItems||{}).length&&rule.flatOverallStatChange.mana===1);
 assert(STAT_KEYS.filter(k=>k!=="mana").every(k=>!rule.flatOverallStatChange[k]));
 for(const field of ["flatMin","flatMax","percentMin","percentMax","percentGainedMin","percentGainedMax","percentOverallStatChange","percentGainedStatChange"])
  assert(Object.values(rule[field]||{}).every(n=>n===0),"NONDETERMINISTIC_OR_NONFLAT:"+field);
 const bonus=data.bonuses.find(x=>x.id===rule.soldierBonusType);
 assert(bonus&&bonus.stats.mana>0&&STAT_KEYS.filter(k=>k!=="mana").every(k=>!bonus.stats[k]));
 const w=structuredClone(source),member=w.soldiers.find(x=>x.id===memberId),sourceHash=exactStateHash(source);
 const rows=[{repeat:0,cost:0,...summarizeCareer(member,data)}],steps=[];
 let stop=null,probe=null;
 for(let i=1;i<=maxRepeats+1;i++){
  const opts={mode:"current",researched:[...w.researched],disabled:[...w.disabled],baseFunctions:[...w.baseFunctions],items:w.items,funds:w.funds,commendations:member.commendations||{}};
  const verdict=eligibleTransformation(rule,member.state,data,opts);
  if(verdict.kind!=="eligible"){stop={kind:"BLOCKED",repeat:i,verdict};break;}
  const next=applyTransformation(rule,member.state,data,opts).state;
  assert(next.exactStats&&next.rank===member.state.rank&&next.soldierType===member.state.soldierType&&next.status==="healthy");
  assert.equal(next.history.get(id),(member.state.history.get(id)||0)+1);
  assert.equal(next.bonusCounts.get(rule.soldierBonusType),(member.state.bonusCounts.get(rule.soldierBonusType)||0)+1);
  const before=rows.at(-1),after=summarizeCareer({...member,state:next},data);
  const saturated=STAT_KEYS.every(k=>after.stats.raw[k]===before.stats.raw[k]&&after.stats.effective[k]===before.stats.effective[k]);
  if(saturated){
   assert.equal(after.stats.raw.mana,after.stats.rawStatCaps.mana);
   probe={attempt:i,rawMana:after.stats.raw.mana,effectiveMana:after.mana,historyWouldIncrease:true,applied:false};
   stop={kind:"STAT_FIXED_POINT",repeat:i-1};break;
  }
  if(i>maxRepeats){stop={kind:"SEARCH_LIMIT",repeat:i-1};break;}
  assert(after.mana>=before.mana);
  assert.equal(after.stats.permanentBonus.mana,before.stats.permanentBonus.mana+(member.state.bonusIds.has(rule.soldierBonusType)?0:bonus.stats.mana));
  const beforeHash=exactStateHash(w);
  member.state=next;w.funds-=rule.cost;
  const row={repeat:i,cost:i*rule.cost,...after};rows.push(row);
  steps.push({id,repeat:i,beforeHash,afterHash:exactStateHash(w),rawMana:after.stats.raw.mana,effectiveMana:after.mana,bonusCount:next.bonusCounts.get(rule.soldierBonusType),charged:rule.cost});
 }
 assert.equal(exactStateHash(source),sourceHash,"SOURCE_MUTATED");
 const last=rows.at(-1);
 const bestNonMana=[...rows].sort((a,b)=>b.score-a.score||a.cost-b.cost)[0];
 const bestMana=[...rows].sort((a,b)=>b.mana-a.mana||b.score-a.score||a.cost-b.cost)[0];
 // Keep full cost/mana tradeoff, not every history-only repeat.
 const frontier=rows.filter(r=>!rows.some(q=>q.cost<=r.cost&&q.mana>=r.mana&&q.score>=r.score&&(q.cost<r.cost||q.mana>r.mana||q.score>r.score)));
 assert(last.repeat===steps.length);
 return {sourceHash,world:w,rows,steps,stop,probe,bestNonMana,bestMana,frontier,exhaustiveToNumericFixedPoint:stop?.kind==="STAT_FIXED_POINT",scope:"ONE_RULE_NUMERIC_FRONTIER_ONLY"};
}
