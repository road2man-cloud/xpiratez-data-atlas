// V157: source-bound GDX orders, including interruptResearch.
// Only the two audited events are supported. Never cancel an active project
// in the abstract model: fail closed if the research is currently active.
import assert from 'node:assert/strict';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const specs={STR_GDX_001:'STR_GDX_EVENT_ORDERS_1',STR_GDX_002:'STR_GDX_EVENT_ORDERS_2'};
const keys=(v,allowed)=>Object.keys(v).every(k=>allowed.includes(k));
export function createGdxOrdersSupply(data,snapshot,raw,base){
 const {events,eventScripts,files}=raw;
 function action(w,id){
  const event=specs[id],e=events[event],s=eventScripts[event];
  if(!event||!e||!s||w.pendingFree||w.researched.has(id)||w.disabled.has(id)||w.generatedEvents?.[event]||!(w.activeResearch instanceof Set)||w.activeResearch.has(id))return null;
  if(!keys(e,['name','type','description','background','music','researchList','interruptResearch','points','timer','timerRandom'])||!keys(s,['type','name','eventWeights','firstMonth','lastMonth','researchTriggers','executionOdds']))return null;
  if(e.interruptResearch!==id||JSON.stringify(e.researchList)!==JSON.stringify([id])||!Number.isSafeInteger(e.points??0)||!Number.isInteger(w.month)||w.month<(s.firstMonth??0)||(s.lastMonth>=0&&w.month>s.lastMonth)||!(s.executionOdds>0))return null;
  const table=s.eventWeights?.[Object.keys(s.eventWeights||{}).map(Number).filter(m=>m<=w.month).sort((a,b)=>b-a)[0]];
  if(!(table?.[event]>0)||!Object.entries(s.researchTriggers||{}).every(([k,v])=>typeof v==='boolean'&&active(w,k)===v))return null;
  const ix=A(data.eventResearchSources?.[id]).find(r=>r.event===event),spec=A(ix?.scripts).find(r=>r.script===event);
  if(!spec||spec.firstMonth!==(s.firstMonth??0)||spec.executionOdds!==s.executionOdds)return null;
  const judgment=eventScriptVerdict({...spec,eventId:event},w,{mode:'current'});
  if(judgment.blocked.length||judgment.unknown.length)return null;
  return {type:'gdxOrdersEventV157',event,script:event,research:id,interruptResearch:id,points:e.points??0,sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez_Events.rul'],assumeOutcome:true,researchOnly:true};
 }
 function apply(w,a){
  if(a.type!=='gdxOrdersEventV157')return base.apply(w,a);
  try{
   assert(w.researchOnly&&w.sourceFingerprint===snapshot.sourceFingerprint);
   assert.deepEqual(a,action(w,a.research));
   const r=applyCampaignStartStep(w,{type:'eventResearch',event:a.event,script:a.script,research:a.research,assumeOutcome:true},data);
   assert(r.ok,r.reason);assert(active(r.world,a.research));assert(r.world.generatedEvents[a.event]);
   if(Number.isFinite(r.world.score))r.world.score+=a.points;
   return {...r,assumed:true,notes:[...(r.notes||[]),'raw-interrupt-research-target-not-active','conditional-event-delivery','raw-event-score-applied']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,award:(w,id)=>action(w,id)||base.award(w,id),counts:{...base.counts,gdxOrders:2}};
}
