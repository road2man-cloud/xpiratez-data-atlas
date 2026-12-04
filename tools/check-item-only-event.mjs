import assert from 'node:assert/strict';
import {itemOnlyEventIndex,itemOnlyEventScript,applyItemOnlyEvent} from '../public/soldiers/modern/item-only-event.js';
const data={"itemSupply":{"A":{"exists":true,"eventGrants":[{"event":"E","scriptIds":["S"],"scriptRoutes":[{"script":"S","executionOdds":100,"researchPositive":["R"]}],"directResearchAwards":[],"grants":[{"mode":"every","count":2}]}]},"B":{"exists":true,"eventGrants":[{"event":"E","scriptIds":["S"],"scriptRoutes":[{"script":"S","executionOdds":100,"researchPositive":["R"]}],"directResearchAwards":[],"grants":[{"mode":"everyMulti","count":3}]}]},"C":{"exists":true,"eventGrants":[{"event":"MISSING","scriptIds":["S"],"scriptRoutes":[{"script":"S"}],"grants":[{"mode":"every","count":4}]}]},"D":{"exists":true,"eventGrants":[{"event":"RESEARCH","scriptIds":["S"],"scriptRoutes":[{"script":"S"}],"directResearchAwards":[],"grants":[{"mode":"every","count":1}]}]}},"eventResearchSources":{"R":[{"event":"RESEARCH","scripts":[{"script":"S"}]}]}};
const w={generatedEvents:{},items:{},otherItems:{},researched:new Set(['R']),disabled:new Set(),month:0};
const a={type:'eventItem',event:'E',script:'S',assumeOutcome:true};
const rows=itemOnlyEventIndex(data);
assert.equal(rows.length,1);assert.deepEqual(rows[0].items,{A:2,B:3});
assert.equal(itemOnlyEventScript(data,'MISSING','S'),null);
assert.equal(itemOnlyEventScript(data,'RESEARCH','S'),null);
assert(!applyItemOnlyEvent({...w,pendingFree:{}},a,data).ok);
assert(!applyItemOnlyEvent({...w,researched:new Set()},a,data).ok);
const r=applyItemOnlyEvent(w,a,data);assert(r.ok,r.reason);assert.equal(r.world.generatedEvents.E,1);assert.deepEqual(r.world.items,{});assert.deepEqual(w.generatedEvents,{});
assert(!applyItemOnlyEvent(r.world,a,data).ok);assert(!applyItemOnlyEvent(w,{...a,assumeOutcome:false},data).ok);
console.log('PASS explicit item-only event evidence and occurrence replay');

import {availableItemRewards,applyItemReward} from '../public/research-v2/forward/item-reward-replay.mjs';
import {fixedSpecimenEventRoutes} from '../public/soldiers/modern/specimen-event-route.js';
const draw={event:'DRAW',scriptIds:['DS'],scriptRoutes:[{script:'DS',executionOdds:100}],directResearchAwards:[],grants:[{mode:'randomOneOf',choices:2}]};
const randomData={researchRules:{R:{}},itemSupply:{X:{exists:true,eventGrants:[draw]},Y:{exists:true,eventGrants:[draw]},F:{exists:true,eventGrants:[{...draw,grants:[{mode:'every',count:2}]}]},Z:{exists:true,eventGrants:[{...draw,event:'OTHER',scriptIds:['OS'],scriptRoutes:[{script:'OS'}]}]}}};
const occurrence={type:'eventItem',event:'DRAW',script:'DS',assumeOutcome:true};
const eventResult=applyItemOnlyEvent(w,occurrence,randomData);
assert(eventResult.ok,eventResult.reason);
const history=[{step:occurrence,chronology:[]}];
const fixed=availableItemRewards(randomData,history,eventResult.world);
assert.deepEqual(fixed[0].items,{F:2});
const picked=availableItemRewards(randomData,history,eventResult.world,'X');
assert.deepEqual(picked[0].items,{F:2,X:1});
assert(!applyItemReward(randomData,history,eventResult.world,{...picked[0].step,assumeOutcome:false},structuredClone).ok);
assert(!applyItemReward(randomData,history,eventResult.world,{...picked[0].step,randomItem:'Z'},structuredClone).ok);
const received=applyItemReward(randomData,history,eventResult.world,picked[0].step,structuredClone);
assert(received.ok,received.reason);assert.deepEqual(received.world.items,{F:2,X:1});
assert(!availableItemRewards(randomData,[...history,{step:picked[0].step}],received.world,'Y').length);
assert(!applyItemReward(randomData,[...history,{step:fixed[0].step}],eventResult.world,picked[0].step,structuredClone).ok);
const researchDraw={...randomData,eventResearchSources:{R:[{event:'DRAW',scripts:[{script:'DS',executionOdds:100}]}]}};
assert.equal(fixedSpecimenEventRoutes(researchDraw,'X').length,0);
assert.equal(fixedSpecimenEventRoutes(researchDraw,'X',{allowRandomOneOf:true})[0].quantity,1);
console.log('PASS source-indexed single random item outcome and shared occurrence receipt');

const fixedReceived=applyItemReward(randomData,history,eventResult.world,fixed[0].step,structuredClone);
assert(fixedReceived.ok,fixedReceived.reason);
const fixedHistory=[...history,{step:fixed[0].step}];
const delayed=availableItemRewards(randomData,fixedHistory,fixedReceived.world,'X');
assert.equal(delayed.length,1);
assert.equal(delayed[0].receiptKey,'event:DRAW:randomOneOf');
assert.deepEqual(delayed[0].items,{X:1});
assert(!applyItemReward(randomData,fixedHistory,fixedReceived.world,{...delayed[0].step,assumeOutcome:false},structuredClone).ok);
const delayedReceived=applyItemReward(randomData,fixedHistory,fixedReceived.world,delayed[0].step,structuredClone);
assert(delayedReceived.ok,delayedReceived.reason);
assert.deepEqual(delayedReceived.world.items,{F:2,X:1});
const settled=[...fixedHistory,{step:delayed[0].step}];
assert.equal(availableItemRewards(randomData,settled,delayedReceived.world,'Y').length,0);
assert.equal(availableItemRewards(randomData,settled,delayedReceived.world).length,0);
assert(!applyItemReward(randomData,settled,delayedReceived.world,delayed[0].step,structuredClone).ok);
assert(!applyItemReward(randomData,[...history,{step:picked[0].step}],received.world,delayed[0].step,structuredClone).ok);
console.log('PASS separate conditional draw after fixed receipt without duplicate grants');

// Partial map candidates never alter the strict replay validator or inflate a placement.
import {mapSpecimenRoutes,checkMapSpecimenAssumption} from '../public/soldiers/modern/specimen-supply.js';
const mapPath={deployment:'DEPLOY',mission:'MISSION',script:'SCRIPT',executionOdds:100,monthWeights:[{month:0,weight:1},{month:1,weight:1}],researchPositive:['R']};
const mapData={itemSupply:{SAMPLE:{exists:true,mapLoot:{sources:[{placement:'fixedOnBlock',terrain:'TERRAIN',block:'FIXED',count:2,missionPaths:[mapPath]},{placement:'randomOnBlock',terrain:'TERRAIN',block:'DRAW',draws:[{itemDraws:1,occurrences:1,poolLength:2}],missionPaths:[mapPath]}]}}}};
assert.equal(mapSpecimenRoutes(mapData,'SAMPLE',3,0).length,0);
const partialMaps=mapSpecimenRoutes(mapData,'SAMPLE',3,0,{allowPartial:true});
assert.deepEqual(partialMaps.map(x=>x.quantity).sort(),[1,2]);
for(const route of partialMaps){
 const step={type:'externalInputs',items:{SAMPLE:route.quantity},assumption:true,mapLootEvidence:route.evidence};
 assert(checkMapSpecimenAssumption(w,step,mapData).ok);
 assert(!checkMapSpecimenAssumption(w,{...step,items:{SAMPLE:route.quantity+1}},mapData).ok);
 assert(!checkMapSpecimenAssumption({...w,researched:new Set()},step,mapData).ok);
 const later=mapSpecimenRoutes(mapData,'SAMPLE',3,0,{allowPartial:true,excludeEvidence:e=>e.block===route.evidence.block&&e.month===0});
 assert.equal(later.find(x=>x.evidence.block===route.evidence.block).evidence.month,1);
}
console.log('PASS partial indexed map supply without over-credit or gate bypass');

import {specimenGatePlans} from '../public/soldiers/modern/specimen-event-route.js';
const gateOrder=['R1','R2','R3'];
const gatePlans=specimenGatePlans([gateOrder],true);
assert(gatePlans.some(p=>p.at===0));
assert(gatePlans.some(p=>p.at===1));
assert(gatePlans.some(p=>p.at===2));
assert(gatePlans.some(p=>p.at===3));
assert.equal(new Set(gatePlans.map(p=>JSON.stringify(p))).size,gatePlans.length);
assert.deepEqual(specimenGatePlans([gateOrder],false),[{deps:gateOrder,at:3}]);
assert.deepEqual(specimenGatePlans([[]],true),[{deps:[],at:0}]);
console.log('PASS bounded event gate-item interleavings');

// Regression: a source-indexed positive recycling outcome is not a free
// specimen. The current inventory limits each batch and net yield sizes it.
import {specimenManufactureBatch} from '../public/soldiers/modern/logical-research-route.js';
const recycling={id:'STR_NECROPLANE_PARTS_RECYCLING',quantity:3,weight:23,requiredItems:{STR_NECROPLANE_PARTS:1}};
assert.equal(specimenManufactureBatch(recycling,'STR_NECROPLANE_PARTS',0,3),null);
assert.deepEqual(specimenManufactureBatch(recycling,'STR_NECROPLANE_PARTS',1,10),{net:2,remaining:5,needed:1});
assert.deepEqual(specimenManufactureBatch(recycling,'STR_NECROPLANE_PARTS',3,10),{net:2,remaining:4,needed:1});
assert.deepEqual(specimenManufactureBatch({...recycling,weight:undefined},'STR_NECROPLANE_PARTS',3,10),{net:2,remaining:4,needed:3});
assert.equal(specimenManufactureBatch({...recycling,quantity:1},'STR_NECROPLANE_PARTS',1,3),null);
assert.equal(specimenManufactureBatch({...recycling,quantity:0},'STR_NECROPLANE_PARTS',1,3),null);
assert.deepEqual(specimenManufactureBatch({quantity:5},'A',0,601),{net:5,remaining:121,needed:100});
console.log('PASS seeded net-positive specimen manufacturing');

const weightedGrant={event:'REPEAT',scriptIds:['WS'],scriptRoutes:[{script:'WS',mode:'weighted',executionOdds:23,monthWeights:[{month:0,weight:100,totalWeight:100}],researchPositive:['R']}],directResearchAwards:[],grants:[{mode:'randomOneOf',choices:2}]};
const weightedData={itemSupply:{X:{exists:true,eventGrants:[weightedGrant]},Y:{exists:true,eventGrants:[weightedGrant]}}};
const repeatStep={type:'eventItem',event:'REPEAT',script:'WS',assumeOutcome:true};
const firstEvent=applyItemOnlyEvent(w,repeatStep,weightedData);assert(firstEvent.ok,firstEvent.reason);
const firstHistory=[{step:repeatStep}];
const firstReceipt=availableItemRewards(weightedData,firstHistory,firstEvent.world,'X')[0];
assert.equal(firstReceipt.receiptKey,'event:REPEAT');
const firstStock=applyItemReward(weightedData,firstHistory,firstEvent.world,firstReceipt.step,structuredClone);assert(firstStock.ok,firstStock.reason);
const secondEvent=applyItemOnlyEvent(firstStock.world,repeatStep,weightedData);assert(secondEvent.ok,secondEvent.reason);
assert.equal(secondEvent.world.generatedEvents.REPEAT,2);
assert(!applyItemOnlyEvent({...firstStock.world,researched:new Set()},repeatStep,weightedData).ok);
const secondHistory=[...firstHistory,{step:firstReceipt.step},{step:repeatStep}];
const secondReceipt=availableItemRewards(weightedData,secondHistory,secondEvent.world,'Y')[0];
assert.equal(secondReceipt.receiptKey,'event:REPEAT:run:2');
assert.equal(availableItemRewards(weightedData,secondHistory,firstStock.world,'Y').length,0);
const secondStock=applyItemReward(weightedData,secondHistory,secondEvent.world,secondReceipt.step,structuredClone);assert(secondStock.ok,secondStock.reason);
assert.deepEqual(secondStock.world.items,{X:1,Y:1});
assert.equal(availableItemRewards(weightedData,[...secondHistory,{step:secondReceipt.step}],secondStock.world,'X').length,0);
console.log('PASS weighted item-only event repeat with distinct conditional receipts');

// Regression for source-backed v.o2 gold cave: its sole research reward
// may already be exhausted without suppressing independent item delivery.
{
 const cave='STR_GOLD_MYSTERIOUS_CAVE_STORAGE',topic='STR_LOOTBOX_SCAVENGING',gold='STR_CAPTAIN_GOLD',script='STR_CAPTAIN_GOLD_EVENTS_1',box='STR_LOOTBOX_SCAVENGING_EUROPE';
 const rule={repeatable:false,getOneFree:[],getOneFreeProtected:{}};
 const source={event:cave,resultMode:'oneRandomResearch',choiceCount:1,scripts:[{script,mode:'weighted',monthWeights:[{month:0,weight:100,totalWeight:995}],executionOdds:15,researchPositive:[gold]}]};
 const data={researchRules:{[topic]:rule},eventResearchSources:{[topic]:[source]},itemSupply:{[box]:{exists:true,eventGrants:[{event:cave,scriptIds:[script],grants:[{mode:'randomOneOf',choices:49}]}]}}};
 const step={type:'eventItem',event:cave,script,assumeOutcome:true};
 const world={...w,researched:new Set([gold,topic]),disabled:new Set()};
 assert(!applyItemOnlyEvent({...world,researched:new Set([gold])},step,data).ok);
 assert(!applyItemOnlyEvent({...world,researched:new Set([topic])},step,data).ok);
 assert(!applyItemOnlyEvent({...world,disabled:new Set([topic])},step,data).ok);
 assert(!applyItemOnlyEvent(world,step,{...data,researchRules:{[topic]:{...rule,getOneFree:['NEW']}}}).ok);
 assert(!applyItemOnlyEvent(world,step,{...data,eventResearchSources:{...data.eventResearchSources,NEW:[source]}}).ok);
 const occurrence=applyItemOnlyEvent(world,step,data);assert(occurrence.ok,occurrence.reason);
 assert.deepEqual(occurrence.world.items,world.items);
 assert.deepEqual([...occurrence.world.researched],[gold,topic]);
 const history=[{step}];
 const receipt=availableItemRewards(data,history,occurrence.world,box)[0];
 assert.deepEqual(receipt.items,{[box]:1});
 const received=applyItemReward(data,history,occurrence.world,receipt.step,structuredClone);
 assert(received.ok,received.reason);
 assert.equal(received.world.items[box],1);
 assert.equal(availableItemRewards(data,[...history,{step:receipt.step}],received.world,box).length,0);
}
console.log('PASS settled gold-cave research and independent conditional item draw');

 
// v.o2 gold cave: the original 49-entry randomItemList is independent of
// its single researchList topic. After that topic is settled, the existing
// stock loop must transition from a research event to a replayed item event.
import {specimenEventContinuationStep} from '../public/soldiers/modern/logical-research-route.js';
const cave='STR_GOLD_MYSTERIOUS_CAVE_STORAGE',caveTopic='STR_LOOTBOX_SCAVENGING',gold='STR_CAPTAIN_GOLD';
const caveScript={script:'STR_CAPTAIN_GOLD_EVENTS_1',mode:'weighted',executionOdds:15,monthWeights:[{month:0,weight:100,totalWeight:995}],researchPositive:[gold]};
const caveSource={event:cave,resultMode:'oneRandomResearch',choiceCount:1,scripts:[caveScript]};
const caveGrant={event:cave,scriptIds:[caveScript.script],grants:[{mode:'randomOneOf',choices:49}]};
const caveData={researchRules:{[caveTopic]:{repeatable:false,getOneFree:[],getOneFreeProtected:{}}},eventResearchSources:{[caveTopic]:[caveSource]},itemSupply:{BOX:{exists:true,eventGrants:[caveGrant]}}};
const caveRoute={research:caveTopic,event:cave,script:caveScript};
const caveWorld={...w,researched:new Set([gold]),generatedEvents:{},items:{}};
const initialGrant={step:{type:'eventResearch',event:cave,research:caveTopic,script:caveScript.script,assumeOutcome:true}};
assert.deepEqual(specimenEventContinuationStep(caveData,caveWorld,caveRoute,initialGrant),initialGrant.step);
assert.equal(specimenEventContinuationStep(caveData,caveWorld,caveRoute,null),null);
const settledCaveWorld={...caveWorld,researched:new Set([gold,caveTopic]),generatedEvents:{[cave]:1}};
const continuation=specimenEventContinuationStep(caveData,settledCaveWorld,caveRoute,null);
assert.equal(continuation.type,'eventItem');
assert(!applyItemOnlyEvent(caveWorld,continuation,caveData).ok);
assert(!applyItemOnlyEvent({...settledCaveWorld,researched:new Set([caveTopic])},continuation,caveData).ok);
assert.equal(specimenEventContinuationStep(caveData,{...settledCaveWorld,disabled:new Set([caveTopic])},caveRoute,null),null);
const unknownCave={...caveData,eventResearchSources:{[caveTopic]:[{...caveSource,choiceCount:2}]}};
assert.equal(specimenEventContinuationStep(unknownCave,settledCaveWorld,caveRoute,null),null);
const secondCave=applyItemOnlyEvent(settledCaveWorld,continuation,caveData);
assert(secondCave.ok,secondCave.reason);
assert.equal(secondCave.world.generatedEvents[cave],2);
assert.deepEqual(secondCave.world.items,{});
const firstCaveHistory=[{step:initialGrant.step,chronology:[{kind:'complete',method:'event',id:caveTopic}]}];
const firstCaveReceipt=availableItemRewards(caveData,firstCaveHistory,settledCaveWorld,'BOX')[0];
const twoCaveHistory=[...firstCaveHistory,{step:firstCaveReceipt.step},{step:continuation}];
const secondCaveReceipt=availableItemRewards(caveData,twoCaveHistory,secondCave.world,'BOX')[0];
assert.equal(secondCaveReceipt.receiptKey,'event:'+cave+':run:2');
assert(applyItemReward(caveData,twoCaveHistory,secondCave.world,secondCaveReceipt.step,structuredClone).ok);
console.log('PASS mixed event continuation after settled research award with distinct receipt');


// Newspaper: actual v.o2 bandit raid equipment, not a fabricated map
// placement. Positive race selection begins in month 3 and the complete
// source bucket at month 8 persists thereafter.
import {restoreNewspaperDeploymentRoute} from '../public/db-runtime.js';
{
 const item='STR_NEWSPAPER',data={meta:{mod:{version:'v.o2'},source:{metadataSha256:'a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'}},
  researchRules:{[item]:{needItem:true,neededItem:item}},itemSupply:{}};
 const itemIndex=new Map([[item,{sourceFiles:['Piratez.rul'],fields:{}}]]);
 assert(!restoreNewspaperDeploymentRoute(data,new Map()));
 assert(restoreNewspaperDeploymentRoute(data,itemIndex));
 assert(!restoreNewspaperDeploymentRoute(data,itemIndex));
 assert.equal(data.itemSupply[item].mapLoot.sourceCount,1);
 const first=mapSpecimenRoutes(data,item,1,0)[0];
 assert.equal(first.evidence.month,3);
 assert.equal(first.evidence.placement,'deploymentItemSet');
 assert.equal(first.evidence.deploymentRow,4);
 assert.equal(first.evidence.race,'STR_BANDIT');
 assert.equal(first.evidence.terrain,undefined);
 const late=mapSpecimenRoutes(data,item,1,20)[0];
 assert.equal(late.evidence.month,20);
 assert.equal(mapSpecimenRoutes(data,item,1,20,{excludeEvidence:e=>e.month===20})[0].evidence.month,21);
 assert.equal(mapSpecimenRoutes(data,item,2,20).length,0);
 assert.equal(mapSpecimenRoutes(data,item,2,20,{allowPartial:true})[0].quantity,1);
 const world={...w,month:20};
 const step={type:'externalInputs',items:{[item]:1},assumption:true,mapLootEvidence:late.evidence};
 assert(checkMapSpecimenAssumption(world,step,data).ok);
 assert(!checkMapSpecimenAssumption(world,{...step,items:{[item]:2}},data).ok);
 assert(!checkMapSpecimenAssumption(world,{...step,mapLootEvidence:{...late.evidence,race:'STR_NAZIS'}},data).ok);
 assert(!checkMapSpecimenAssumption(world,{...step,mapLootEvidence:{...late.evidence,deploymentRow:5}},data).ok);
 assert(!checkMapSpecimenAssumption({...world,month:2},{...step,mapLootEvidence:{...late.evidence,month:2}},data).ok);
 console.log('PASS source-backed newspaper deployment equipment recovery and exact race/month gates');
}
