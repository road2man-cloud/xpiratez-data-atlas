// V168: raw-bound alternate events. No fabricated replacement schoolbus stock.
import assert from 'node:assert/strict';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const at=(t,m)=>t?.[Object.keys(t||{}).map(Number).filter(k=>k<=m).sort((a,b)=>b-a)[0]]||{};
const GNOME='STR_DUMBLAZY_AT_SEANS_RABID_FANS',GS='STR_CAPTAIN_DUMBLAZY_EVENTS_1';
const FACES='STR_GOLD_AT_SEANS_NEW_FACES',FS='STR_CAPTAIN_GOLD_EVENTS_1';
const AWAKEN='STR_CODEX_GOLD_AWAKENS';
export function createGoldBranchEventsV168(data,snapshot,raw,base){
 const {events,eventScripts,items,files}=raw;
 function candidate(w,event,script,research=null){
  if(w.pendingFree||!w.researchOnly||w.sourceFingerprint!==snapshot.sourceFingerprint)return null;
  const e=events[event],s=eventScripts[script];
  if(!e||!s||!Number.isInteger(w.month)||w.month<(s.firstMonth??0)||(s.lastMonth>=0&&w.month>s.lastMonth))return null;
  if(!Object.keys(s).every(k=>['type','eventWeights','researchTriggers','itemTriggers','executionOdds','firstMonth','lastMonth'].includes(k)))return null;
  if(!Object.entries(s.researchTriggers||{}).every(([k,v])=>typeof v==='boolean'&&active(w,k)===v))return null;
  if(!Object.entries(s.itemTriggers||{}).every(([k,v])=>typeof v==='boolean'&&(((w.items[k]||0)+(w.otherItems?.[k]||0))>0)===v))return null;
  const weights=at(s.eventWeights,w.month),weight=weights[event]||0,total=Object.values(weights).reduce((a,b)=>a+b,0),odds=s.executionOdds??100;
  if(weight<=0||odds<=0)return null;
  let rewards={},choiceCount=0;
  if(event===GNOME&&script===GS&&research===null){
   if(w.generatedEvents?.[event]||!Object.keys(e).every(k=>['name','description','background','music','randomItemList','timer','timerRandom'].includes(k)))return null;
   if(A(e.randomItemList).length!==21||e.randomItemList.filter(k=>k==='STR_GNOME').length!==1)return null;
   rewards={STR_GNOME:1};choiceCount=e.randomItemList.length;
  }else if(event===FACES&&script===FS&&['STR_HUMAN_MASTER','STR_HUMAN_NOBLEWOMAN','STR_HUMANS','STR_HUMAN_HOE','STR_LINGERIE','STR_CRACK','STR_GOVT_AGENT','STR_ARISTOCRACY'].includes(research)){
   if(active(w,research)||w.disabled.has(research)||!A(e.researchList).includes(research)||!Object.keys(e).every(k=>['name','description','background','music','researchList','everyMultiItemList','timer','timerRandom'].includes(k)))return null;
   rewards=e.everyMultiItemList||{};choiceCount=e.researchList.length;
   if(JSON.stringify(rewards)!==JSON.stringify({STR_GLAMOUR:5}))return null;
  }else if(event===AWAKEN&&script===AWAKEN&&research==='STR_CODEX_GOLD_AWAKENED'){
   if(w.generatedEvents?.[event]||active(w,research)||w.disabled.has(research)||w.activeResearch?.has(e.interruptResearch)||e.interruptResearch!==research||
      JSON.stringify(e.researchList)!==JSON.stringify([research])||
      !Object.keys(e).every(k=>['name','description','background','music','researchList','everyMultiItemList','interruptResearch','timer','timerRandom'].includes(k)))return null;
   rewards=e.everyMultiItemList||{};choiceCount=1;
   if(JSON.stringify(rewards)!==JSON.stringify({STR_PORN:36}))return null;
  }else return null;
  if(!Object.entries(rewards).every(([k,n])=>items[k]&&Number.isSafeInteger(n)&&n>0))return null;
  if(research){
   const ix=A(data.eventResearchSources[research]).find(x=>x.event===event)?.scripts?.find(x=>x.script===script);
   if(!ix)return null;
   const triggerItems={...w.otherItems};for(const [k,n] of Object.entries(w.items))triggerItems[k]=(triggerItems[k]||0)+n;
   const v=eventScriptVerdict({...ix,eventId:event},{...w,triggerItems,triggerFacilities:w.globalFacilities},{mode:'current'});
   if(v.blocked.length||v.unknown.length)return null;
  }
  return {type:'goldBranchEventV168',event,script,research,month:w.month,priorDeliveries:w.generatedEvents?.[event]||0,choiceCount,weight,totalWeight:total,executionOdds:odds,rewards,
   sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez_Events.rul'],
   assumeSchedulerDelivery:true,assumeSelectedOutcome:true,researchOnly:true};
 }
 function apply(w,a){
  if(a.type!=='goldBranchEventV168')return base.apply(w,a,data);
  try{
   assert.deepEqual(a,candidate(w,a.event,a.script,a.research));
   const r=a.research?applyCampaignStartStep(w,{type:'eventResearch',event:a.event,script:a.script,research:a.research,assumeOutcome:true},data):{ok:true,world:structuredClone(w),notes:[]};
   assert(r.ok,r.reason);
   const z=r.world;
   if(a.research)assert(z.researched.has(a.research));
   if(!a.research)z.generatedEvents[a.event]=a.priorDeliveries+1;
   else assert.equal(z.generatedEvents[a.event],a.priorDeliveries+1);
   for(const [k,n] of Object.entries(a.rewards))z.items[k]=(z.items[k]||0)+n;
   assert.equal(z.funds,w.funds);
   return {...r,assumed:true,notes:[...(r.notes||[]),'one actual raw event occurrence; exact fixed reward plus declared random selection','scheduler timing and random result conditional']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,gnome:w=>candidate(w,GNOME,GS),faces:(w,id)=>candidate(w,FACES,FS,id),awaken:w=>candidate(w,AWAKEN,AWAKEN,'STR_CODEX_GOLD_AWAKENED')};
}
