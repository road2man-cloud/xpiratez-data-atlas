// V163: conditional captain rank receipts. No cumulative score credit.
// A rank may use only the previous model month, once per month boundary.
// Native regional activity and research calendar are not simulated.
import assert from 'node:assert/strict';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const ids=[5,6,7,8].map(n=>'STR_CAPTAINS_RANK_0'+n);
export function createCaptainRankGate(data,snapshot,raw,base,ledger){
 const {events,eventScripts,files}=raw;
 function candidate(w,id){
  if(!ids.includes(id)||w.pendingFree||active(w,id)||w.disabled.has(id)||w.generatedEvents?.[id]||!Number.isInteger(w.month))return null;
  const e=events[id],s=eventScripts[id];
  if(!e||!s||JSON.stringify(e.researchList)!==JSON.stringify([id])||Object.keys(e).some(k=>!['name','description','background','music','researchList','timer','timerRandom'].includes(k))||Object.keys(s).some(k=>!['type','name','eventWeights','firstMonth','lastMonth','minScore','researchTriggers','executionOdds'].includes(k)))return null;
  if(s.executionOdds!==100||JSON.stringify(s.eventWeights)!==JSON.stringify({'0':{[id]:100}})||!Number.isSafeInteger(s.minScore)||w.month<(s.firstMonth??0)||((s.lastMonth??-1)>=0&&w.month>s.lastMonth))return null;
  if(Object.entries(s.researchTriggers||{}).some(([k,v])=>typeof v!=='boolean'||active(w,k)!==v))return null;
  const l=ledger.report(w),transition=l.monthTransitions.at(-1),prev=l.months.find(x=>x.month===w.month-1);
  if(!transition||transition.type!=='advanceMonth'||transition.from!==w.month-1||transition.to!==w.month||transition.actionIndex!==l.recordedActions-1||!prev||l.ambiguous.some(x=>x.from===prev.month||x.to===prev.month)||l.unknownPoints.length||prev.unscored.length)return null;
  if(w.v163CaptainRanks?.some(x=>x.month===w.month))return null;
  const nativeBonus=w.month>1?400:0,score=prev.researchSubtotal+nativeBonus;
  if(score<s.minScore)return null;
  const ix=A(data.eventResearchSources?.[id]).find(x=>x.event===id)?.scripts?.find(x=>x.script===id);
  if(!ix||ix.otherConditions?.minScore!==s.minScore)return null;
  const v=eventScriptVerdict({...ix,eventId:id},{...w,score},{mode:'current'});
  if(v.blocked.length||v.unknown.length)return null;
  return {type:'conditionalCaptainRankV163',id,event:id,script:id,month:w.month,previousMonth:prev.month,previousResearchSubtotal:prev.researchSubtotal,receiptCount:prev.receipts.length,firstReceiptIndex:prev.receipts[0]?.actionIndex??null,lastReceiptIndex:prev.receipts.at(-1)?.actionIndex??null,nativeBonus,assumedNetRegionalActivity:0,minimumNetRegionalActivity:s.minScore-score,conditionalScore:score,minimumScore:s.minScore,sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez_Events.rul'],nativeArchiveSha256:l.nativeArchiveSha256,assumeModelResearchCalendar:true,assumeRegionalNetActivityZero:true,assumeMonthlyEventDelivery:true,researchOnly:true};
 }
 function apply(w,a){
  if(a.type!=='conditionalCaptainRankV163')return base.apply(w,a);
  try{
   assert(w.researchOnly&&w.sourceFingerprint===snapshot.sourceFingerprint);
   assert.deepEqual(a,candidate(w,a.id));
   // Scope the scenario value to the actual native event predicates only.
   const r=applyCampaignStartStep({...w,score:a.conditionalScore},{type:'eventResearch',event:a.event,script:a.script,research:a.id,assumeOutcome:true},data);
   assert(r.ok,r.reason);assert(active(r.world,a.id)&&r.world.generatedEvents[a.event]);
   if(Object.hasOwn(w,'score'))r.world.score=w.score;else delete r.world.score;
   assert(Object.is(r.world.funds,w.funds),'captain rank event must not alter cash');
   r.world.v163CaptainRanks=[...(w.v163CaptainRanks||[]),a];
   return {...r,assumed:true,notes:[...(r.notes||[]),'separate-previous-month-research-receipts','zero-net-regional-activity-scenario-not-native-proof','research-calendar-abstracted']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,captainRank:candidate};
}
