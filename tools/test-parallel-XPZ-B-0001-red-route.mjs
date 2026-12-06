// Read-only regression of the installed v.o2 runtime projection repair.
// Run from repository checkout: node tools/test-parallel-XPZ-B-0001-red-route.mjs
import fs from 'node:fs';
import {restoreRedWanderingItemEventRoutes} from '../public/db-runtime.js';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
import {itemOnlyEventIndex,applyItemOnlyEvent} from '../public/soldiers/modern/item-only-event.js';
import {availableItemRewards,applyItemReward} from '../public/research-v2/forward/item-reward-replay.mjs';
import {verifyCampaignSequence} from '../public/soldiers/modern/campaign-proof.js';
function exactBlob(path,sha){const b=fs.readFileSync(new URL(path,import.meta.url));const actual=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(actual!==sha)throw Error('source blob changed: '+path+' '+actual);return b;}
const data=JSON.parse(exactBlob('../public/data/soldiers-modern-index.json','270fd95ec03e1c8b64d6d538173afec6f86fb1ed'));
const row=JSON.parse(gunzipSync(exactBlob('../public/data/event-chunks/7.json.gz','b658f81696fba71f6b675a9260ef33dcaf8c2b18')))).details.STR_RED_WANDERING_MONSTERS;
function verifyRedSupply(data,row,api,clone){
 const {itemOnlyEventIndex,applyItemOnlyEvent,availableItemRewards,applyItemReward,eventScriptVerdict,verifyCampaignSequence}=api;
 const eq=(a,b,msg)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg+': '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const ok=(b,msg)=>{if(!b)throw Error(msg)};
 const event='STR_RED_WANDERING_MONSTERS',gate='STR_CAPTAIN_RED',blessing='STR_MUTANT_BLESSINGS',complaint='STR_MUTANT_COMPLAINT';
 const ids=[1,2,3].map(n=>'STR_CAPTAIN_RED_EVENTS_'+n);
 eq(data.meta.mod.version,'v.o2','version');
 eq(data.meta.source.metadataSha256,'a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e','source metadata');
 eq(row.raw.name,event,'event ID');
 eq(row.raw.everyMultiItemList,{STR_MUTANT_BLESSINGS:5,STR_MUTANT_COMPLAINT:3},'complete original fixed rewards');
 ok(!row.raw.researchList?.length&&!row.raw.everyItemList?.length&&!row.raw.randomItemList?.length&&!row.raw.randomMultiItemList?.length,'unexpected reward type');
 eq(row.raw.points,200,'unmodeled score effect');
 eq(row.scripts.map(s=>s.id),ids,'complete script IDs');
 const routes=row.scripts.map(s=>{
  eq(s.conditions,{executionOdds:15},'script conditions');
  eq(Object.keys(s.triggerMaps),['researchTriggers'],'trigger family');
  eq(s.triggerMaps.researchTriggers.map(x=>[x.id,x.value]),[[gate,true]],'research trigger');
  eq(s.paths,['eventWeights.0.'+event+'{key}'],'event path');
  eq(s.eventWeights.map(x=>[x.bucket,x.totalWeight,x.entries.filter(e=>e.eventId===event).map(e=>e.weight)]),[['0',800,[100]]],'weight buckets');
  ok(!s.oneTimeRandomEvents?.entries?.length&&!s.oneTimeSequentialEvents?.length,'not weighted-only');
  return {script:s.id,mode:'weighted',monthWeights:[{month:0,weight:100,totalWeight:800}],oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,firstMonth:0,lastMonth:null,executionOdds:15,researchPositive:[gate],researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],pactPositive:[],pactNegative:[],otherConditions:{}};
 });
 ok(data.researchRules[gate],'missing captain rule');
 ok(!Object.values(data.eventResearchSources||data.researchEventSources||{}).some(xs=>Array.isArray(xs)&&xs.some(x=>x.event===event)),'research award conflict');
 const matches=[];
 for(const [id,s] of Object.entries(data.itemSupply))for(const g of s.eventGrants||[])if(g.event===event)matches.push([id,s,g]);
 eq(matches.map(x=>x[0]).sort(),[blessing,complaint].sort(),'exact co-products present');
 const initial={month:30,difficulty:0,researched:new Set([gate,blessing]),disabled:new Set(),baseFunctions:new Set(['CULT']),facilities:new Set(),items:{[blessing]:1},otherItems:null,generatedEvents:{},pendingFree:null,funds:0,soldiers:[]};
 const step={type:'eventItem',event,script:ids[0],assumeOutcome:true};
 eq(itemOnlyEventIndex(data).filter(r=>r.event===event).length,0,'baseline route count');
 ok(!applyItemOnlyEvent(initial,step,data,eventScriptVerdict,clone).ok,'baseline rejected');
 // Exercise the installed runtime repair, not a parallel hand-built projection.
 const patched=clone(data);
 for(const [id,s,g] of matches){
  ok(s.exists,'item must exist');
  eq(g.grants,[{mode:'everyMulti',count:row.raw.everyMultiItemList[id]}],'matching grant');
  eq(g.scriptIds,ids,'matching indexed IDs');
  ok(!g.directResearchAwards?.length&&!g.scriptRoutes?.length,'unexpected competing projection');
 }
 eq(restoreRedWanderingItemEventRoutes(patched),6,'installed route records');
 for(const id of [blessing,complaint]){
  const g=patched.itemSupply[id].eventGrants.find(g=>g.event===event);
  eq(g.scriptRoutes,routes,'exact original projected routes');
  eq(g.directResearchAwards,[],'no research awards');
 }
 eq(restoreRedWanderingItemEventRoutes(patched),0,'idempotence');
 const guards=[
  d=>d.meta.mod.version='wrong',d=>d.meta.source.metadataSha256='wrong',
  d=>delete d.researchRules[gate],d=>d.itemSupply[complaint].exists=false,
  d=>d.itemSupply[complaint].eventGrants=d.itemSupply[complaint].eventGrants.filter(g=>g.event!==event),
  d=>d.itemSupply[complaint].eventGrants.find(g=>g.event===event).grants[0].count=4,
  d=>d.itemSupply[blessing].eventGrants.find(g=>g.event===event).scriptIds.pop(),
  d=>d.itemSupply[complaint].eventGrants.find(g=>g.event===event).directResearchAwards=['STR_GDX_190'],
  d=>d.itemSupply[blessing].eventGrants.find(g=>g.event===event).scriptRoutes=[{script:ids[0],executionOdds:99}],
  d=>d.eventResearchSources.TEST=[{event}],
  d=>d.itemSupply[blessing].eventGrants.push(clone(d.itemSupply[blessing].eventGrants.find(g=>g.event===event))),
  d=>d.itemSupply[complaint].eventGrants.find(g=>g.event===event).scriptRoutes=[{script:'WRONG'}]
 ];
 for(const mutate of guards){const d=clone(data);mutate(d);const before=JSON.stringify(d);
  eq(restoreRedWanderingItemEventRoutes(d),0,'negative source guard');
  eq(JSON.stringify(d),before,'atomic refusal');
 }
 const partial=clone(data);
 partial.itemSupply[blessing].eventGrants.find(g=>g.event===event).scriptRoutes=[clone(routes[0])];
 eq(restoreRedWanderingItemEventRoutes(partial),5,'partial route completion');
 eq(partial.itemSupply[blessing].eventGrants.find(g=>g.event===event).scriptRoutes,routes,'partial route preserved');
 eq(itemOnlyEventIndex(patched).filter(r=>r.event===event).length,3,'repaired route count');
 const neg=[
  {...initial,researched:new Set([blessing])},
  {...initial,disabled:new Set([gate])},
  {...initial,pendingFree:{source:'test',choices:[]}},
  {...initial,generatedEvents:null}
 ];
 for(const w of neg)ok(!applyItemOnlyEvent(w,step,patched,eventScriptVerdict,clone).ok,'negative state accepted');
 ok(!applyItemOnlyEvent(initial,{...step,script:'STR_CAPTAIN_GRAY_EVENTS_1'},patched,eventScriptVerdict,clone).ok,'wrong script accepted');
 ok(!applyItemOnlyEvent(initial,{...step,assumeOutcome:false},patched,eventScriptVerdict,clone).ok,'missing assumption accepted');
 let w=clone(initial),history=[],duplicates=0,occurrences=0,sourceKeys=[];
 for(let i=0;i<14;i++){
  const advance={type:'advanceMonth',month:31+i};
  const a=verifyCampaignSequence(w,[advance],patched);eq(a.trace[0].kind,'applied','month advance');w=a.world;
  history.push({step:advance,trace:{added:[]},chronology:[]});
  const s={...step,script:ids[i%3]},sourceIndex=history.length,old=w.items[blessing];
  const r=applyItemOnlyEvent(w,s,patched,eventScriptVerdict,clone);ok(r.ok,'event rejected: '+r.reason);w=r.world;
  eq(w.items[blessing],old,'occurrence must not grant items');history.push({step:s,trace:{added:[]},chronology:[]});
  const receipt=availableItemRewards(patched,history,w).find(x=>x.source===event&&x.sourceIndex===sourceIndex);
  ok(receipt,'no distinct receipt');eq(receipt.items[blessing],5,'blessing per occurrence');eq(receipt.items[complaint],3,'complaint per occurrence');
  const y=applyItemReward(patched,history,w,receipt.step,clone);ok(y.ok,'receipt rejected: '+y.reason);w=y.world;history.push({step:receipt.step,trace:{added:[]},chronology:[]});
  ok(!applyItemReward(patched,history,w,receipt.step,clone).ok,'duplicate accepted');duplicates++;occurrences++;sourceKeys.push(receipt.receiptKey);
  eq(w.items[blessing],1+5*(i+1),'inventory');
  eq(w.items[complaint],3*(i+1),'co-product inventory');
  if(i===12)eq(w.items[blessing],66,'13 occurrences insufficient');
 }
 eq(new Set(sourceKeys).size,14,'unique receipts');
 eq(w.generatedEvents[event],14,'occurrences');
 eq(w.items[blessing],71,'stock before manufacturing');
 const manufacture={type:'manufacture',item:'STR_OFFERING_TO_PURPLE_BLOOM',recipe:'STR_OFFERING_TO_PURPLE_BLOOM',count:1};
 const short=verifyCampaignSequence({...w,items:{...w.items,[blessing]:66}},[manufacture],patched);eq(short.trace[0].kind,'blocked','insufficient materials');
 const noCult=verifyCampaignSequence({...w,baseFunctions:new Set()},[manufacture],patched);ok(noCult.trace[0].kind!=='applied','missing CULT accepted');
 const result=verifyCampaignSequence(w,[manufacture],patched);eq(result.trace[0].kind,'applied','manufacture');eq(result.world.items[blessing],2,'remaining blessings');eq(result.world.items.STR_OFFERING_TO_PURPLE_BLOOM,1,'offering');eq(result.world.items.STR_TROPHY_CREDIT_MUTANT_ALLIANCE,300,'credit');eq(result.world.items[complaint],42,'co-products preserved');eq(result.world.funds,0,'funds');
 return {baselineRoutes:0,candidateRoutes:3,occurrences,duplicatesRejected:duplicates,negativeEventCases:6,negativeSourceCases:guards.length,uniqueReceipts:sourceKeys.length,diagnosticActions:history.length+1,stockBefore:1,stockAfter13:66,stockAfter14:71,stockAfterManufacture:2,complaints:42,offering:1,credits:300,finalMonth:w.month,scoreNotModeled:200,fullCheckpointReplayed:false,actualGameCertified:false,productionDataChanged:false};
}
console.log(JSON.stringify(verifyRedSupply(data,row,{eventScriptVerdict,itemOnlyEventIndex,applyItemOnlyEvent,availableItemRewards,applyItemReward,verifyCampaignSequence},structuredClone)));
