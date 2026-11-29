// V162: source-bound no-cash events and scavenging extraction.
// Previous action namespaces are delegated unchanged for replay compatibility.
import assert from 'node:assert/strict';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const count=(w,k)=>w.items[k]||0;
const weighted=(t,m)=>t?.[Object.keys(t||{}).map(Number).filter(k=>k<=m).sort((a,b)=>b-a)[0]]||{};
const only=(o,keys)=>Object.keys(o||{}).every(k=>keys.includes(k));
const AIR='STR_AIR_BANDITS_EVENT',RUST='STR_VESSEL_RUSTFIGHTER3',EVENT='STR_SCAVENGING_OPERATIONS',BOX='STR_LOOTBOX_SCAVENGING_EUROPE',PART='STR_NECROPLANE_PARTS';
export function createLogisticsSupply(data,snapshot,raw,base){
 const {events,eventScripts,manufacture,items,files}=raw;
 const eventFields=['name','description','background','music','researchList','randomItemList','timer','timerRandom'];
 const scriptFields=['type','name','eventWeights','oneTimeRandomEvents','firstMonth','lastMonth','researchTriggers','executionOdds'];
 function eligible(w,s,event){
  return !!s&&only(s,scriptFields)&&Number.isInteger(w.month)&&w.month>=(s.firstMonth??0)&&(!(s.lastMonth>=0)||w.month<=s.lastMonth)&&(s.executionOdds??100)>0&&Object.entries(s.researchTriggers||{}).every(([k,b])=>typeof b==='boolean'&&active(w,k)===b)&&((weighted(s.eventWeights,w.month)[event]||0)>0||(s.oneTimeRandomEvents?.[event]||0)>0);
 }
 function air(w){
  const e=events[AIR],s=eventScripts[AIR];
  if(w.pendingFree||w.generatedEvents?.[AIR]||w.researched.has(RUST)||w.disabled.has(RUST)||!e||!only(e,eventFields)||JSON.stringify(e.researchList)!==JSON.stringify([RUST])||e.randomItemList||!eligible(w,s,AIR)||s.oneTimeRandomEvents?.[AIR]!==100)return null;
  const ix=A(data.eventResearchSources?.[RUST]).find(x=>x.event===AIR)?.scripts?.find(x=>x.script===AIR);
  if(!ix)return null;
  const v=eventScriptVerdict({...ix,eventId:AIR},w,{mode:'current'});
  if(v.blocked.length||v.unknown.length)return null;
  return {type:'logisticsAirEventV162',event:AIR,script:AIR,research:RUST,month:w.month,sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez_Events.rul'],assumeOutcome:true,researchOnly:true,monetaryDelta:0};
 }
 function scavenging(w){
  const sources=[{event:'STR_GOLD_MYSTERIOUS_CAVE_STORAGE',script:'STR_CAPTAIN_GOLD_EVENTS_1',research:'STR_LOOTBOX_SCAVENGING'},{event:EVENT,script:'STR_SCAVENGING_OPERATIONS_1',research:null}];
  for(const {event,script,research} of sources){
   const e=events[event],s=eventScripts[script];
   if(w.pendingFree||w.generatedEvents?.[event]||!e||!only(e,eventFields)||!eligible(w,s,event)||!items[BOX]||!A(e.randomItemList).includes(BOX))continue;
   if(research){
    if(w.disabled.has(research)||active(w,research)||JSON.stringify(e.researchList)!==JSON.stringify([research]))continue;
    const ix=A(data.eventResearchSources?.[research]).find(x=>x.event===event)?.scripts?.find(x=>x.script===script);
    if(!ix)continue;
    const v=eventScriptVerdict({...ix,eventId:event},w,{mode:'current'});if(v.blocked.length||v.unknown.length)continue;
   }else if(e.researchList)continue;
   const pool=e.randomItemList,weights=weighted(s.eventWeights,w.month);
   return {type:'logisticsScavengingV162',event,script,research,item:BOX,count:1,month:w.month,choiceOccurrences:pool.filter(k=>k===BOX).length,poolSize:pool.length,eventWeight:weights[event],eventTotalWeight:Object.values(weights).reduce((n,x)=>n+x,0),executionOdds:s.executionOdds??100,sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez_Events.rul'],assumeEventDelivery:true,assumeRandomItem:true,researchOnly:true};
  }return null;
 }
 function extraction(w){
  const m=manufacture[BOX],pool=A(m?.randomProducedItems),index=pool.findIndex(x=>x[0]>0&&x[1]?.[PART]===100&&Object.keys(x[1]).length===1);
  if(w.pendingFree||!m||m.cost!==0||m.spawnedPersonType||!A(m.requires).every(k=>active(w,k))||!A(m.requiresBaseFunc).every(k=>w.baseFunctions.has(k))||JSON.stringify(m.requiredItems)!==JSON.stringify({[BOX]:1})||!count(w,BOX)||index<0)return null;
  const fixed=m.producedItems||{},random=pool[index][1];
  if(!Object.entries({...fixed,...random}).every(([k,n])=>items[k]&&Number.isSafeInteger(n)&&n>0))return null;
  return {type:'logisticsScavengingExtractionV162',recipe:BOX,input:{[BOX]:1},fixed,random,choiceIndex:index,weight:pool[index][0],totalWeight:pool.reduce((n,x)=>n+x[0],0),sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez.rul'],assumeRandomOutcome:true,assumeManufacturingCompletion:true,researchOnly:true};
 }
 function apply(w,a){
  if(!['logisticsAirEventV162','logisticsScavengingV162','logisticsScavengingExtractionV162'].includes(a.type))return base.apply(w,a);
  try{
   assert(w.researchOnly&&w.sourceFingerprint===snapshot.sourceFingerprint&&!w.pendingFree);
   if(a.type==='logisticsAirEventV162'){
    assert.deepEqual(a,air(w));
    // No economic side effect: preserve even an existing negative model balance.
    // Do not treat missing/negative balance as a grant or as proof of solvency.
    const r=applyCampaignStartStep(w,{type:'eventResearch',event:AIR,script:AIR,research:RUST,assumeOutcome:true},data);
    assert(r.ok,r.reason);assert(active(r.world,RUST)&&r.world.generatedEvents[AIR]);
    assert(Object.is(r.world.funds,w.funds),'no-cash-event-mutated-funds');
    return {...r,assumed:true,notes:[...(r.notes||[]),'raw-single-research-event','no-cash-delta','economic-solvency-not-certified']};
   }
   const z=structuredClone(w);
   if(a.type==='logisticsScavengingV162'){
    assert.deepEqual(a,scavenging(w));
    let world=z,notes=[];
    if(a.research){
     const r=applyCampaignStartStep(w,{type:'eventResearch',event:a.event,script:a.script,research:a.research,assumeOutcome:true},data);
     assert(r.ok,r.reason);assert(active(r.world,a.research)&&r.world.generatedEvents[a.event]);assert(Object.is(r.world.funds,w.funds));
     world=r.world;notes=r.notes||[];
    }else world.generatedEvents[a.event]=(world.generatedEvents[a.event]||0)+1;
    world.items[BOX]=count(world,BOX)+1;
    return {ok:true,world,assumed:true,notes:[...notes,'one-conditional-event-delivery','one-weighted-list-item-not-stock-refill','raw-research-award-if-present']};
   }
   assert.deepEqual(a,extraction(w));
   z.items[BOX]-=1;
   for(const bundle of [a.fixed,a.random])for(const [k,n] of Object.entries(bundle))z.items[k]=count(z,k)+n;
   return {ok:true,world:z,assumed:true,notes:['one-actual-input-debit','one-fixed-and-one-weighted-output-bundle','conditional-manufacturing-completion']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,air,scavenging,extraction,award:(w,id)=>id===RUST?air(w)||base.award(w,id):base.award(w,id)};
}
