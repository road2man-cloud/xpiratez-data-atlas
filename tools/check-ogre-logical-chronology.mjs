import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {indexedOccurrenceRoutes,milestoneEventSequence,prepareForwardData,produceLogicalResearchRoute,continueLogicalResearchRoute,produceLogicalResearchGroups,replayLogicalResearchRoute,repairLogicalResearchRoute,researchTimelineRows,researchOrderVariants} from '../public/soldiers/modern/logical-research-route.js';
const modern=JSON.parse(gunzipSync(readFileSync(new URL('../public/data/soldiers-modern-index.json.gz',import.meta.url))));
const catalog=JSON.parse(readFileSync(new URL('../public/data/soldier-source-catalog.json',import.meta.url),'utf8'));
const data=prepareForwardData(modern,catalog);
const goal='STR_OGRE_RECRUITMENT',source='STR_REBEL_BRUTE';
const route=produceLogicalResearchRoute(goal,data);
assert.equal(route.kind,'conditional-replayed',route.reason);
assert(route.history.some(({trace})=>trace.added.includes(goal)));
assert.equal(route.finalAdmission,false);
assert.equal(route.actualGameCertified,false);
const replay=replayLogicalResearchRoute(route.history.map(({step})=>step),data);
assert.equal(replay.kind,'conditional-replayed',replay.reason);
assert.deepEqual(replay.history,route.history);
assert(data.researchRules[source].unlocks.includes(goal));
const explicit=replayLogicalResearchRoute([
 {type:'externalInputs',items:{[source]:1},functions:[],funds:0,assumption:true,reason:'Ogre regression fixture: specimen availability assumed'},
 {type:'research',id:source},
 {type:'freeResearch',source,research:'STR_SHADOWS',assumeOutcome:true},
 {type:'research',id:goal}
],data);
assert.equal(explicit.kind,'conditional-replayed',explicit.reason);
assert(!explicit.history[1].trace.added.includes(source));
assert(explicit.history[2].trace.added.includes(source));
assert(explicit.history[3].trace.added.includes(goal));
assert(researchTimelineRows(explicit.history,data.researchRules)[2].preSource);
const broken=replayLogicalResearchRoute([{type:'research',id:goal}],data);
assert.equal(broken.kind,'unresolved');
assert.equal(broken.history.length,0);
console.log('Ogre logical chronology regression passed; production path actions:',route.history.length);


import {applyConditionalCareerStep} from '../public/soldiers/modern/career-context-step.js';
import {STAT_KEYS} from '../public/soldiers/modern/eligibility.js';
const fixtureBody={id:'TEST_BODY',allowPromotion:true,raw:{rankStrings:['r0','r1']},statCaps:Object.fromEntries(STAT_KEYS.map(k=>[k,85]))};
const fixtureData={soldiers:[fixtureBody],growthRules:{manaPrimary:false,manaSecondary:false},commendationIndex:{TEST_MEDAL:{bonusLevels:['b0','b1']}}};
const original={researched:new Set(['TEST_RESEARCH']),disabled:new Set(),soldiers:[{id:'origin',state:{soldierType:'TEST_BODY',exactStats:true,status:'healthy',rank:0,currentStats:Object.fromEntries(STAT_KEYS.map(k=>[k,k==='tu'?90:k==='bravery'?50:40]))},commendations:{}}]};
const grown=applyConditionalCareerStep(original,{type:'conditionalCapGrowth',soldier:'origin',assumption:true},fixtureData);
assert(grown.ok,grown.reason);assert.equal(grown.world.soldiers[0].state.currentStats.bravery,80);
assert.equal(grown.world.soldiers[0].state.currentStats.tu,90);
assert.equal(grown.world.soldiers[0].state.currentStats.mana,40);
assert.equal(original.soldiers[0].state.currentStats.bravery,50);
const promoted=applyConditionalCareerStep(grown.world,{type:'conditionalPromotion',soldier:'origin',rank:1,assumption:true},fixtureData);
assert(promoted.ok,promoted.reason);
const decorated=applyConditionalCareerStep(promoted.world,{type:'conditionalMedal',soldier:'origin',medal:'TEST_MEDAL',level:0,assumption:true},fixtureData);
assert(decorated.ok,decorated.reason);assert.deepEqual(decorated.world.researched,original.researched);
assert(!applyConditionalCareerStep({...original,pendingFree:{source:'TEST_RESEARCH'}},{type:'conditionalCapGrowth',soldier:'origin',assumption:true},fixtureData).ok);
assert(!applyConditionalCareerStep(original,{type:'conditionalPromotion',soldier:'origin',rank:2,assumption:true},fixtureData).ok);

// A staged path must reuse the same state; it may never silently proceed past a blocked gate.
const staged=produceLogicalResearchGroups([{label:'Ogre hiring',ids:[goal]},{label:'same requirement',ids:[goal]}],data);
assert.equal(staged.kind,'conditional-replayed',staged.reason);
assert.deepEqual(staged.stages.map(g=>g.status),['ready','ready']);
assert.equal(staged.stages[1].from,staged.stages[1].to,'Do not acquire the same active research again');
assert.deepEqual(replayLogicalResearchRoute(staged.history.map(x=>x.step),data).history,staged.history);
const stopped=produceLogicalResearchGroups([{label:'impossible',ids:['STR_UNAVAILABLE']},{label:'later',ids:[goal]}],data);
assert.equal(stopped.kind,'unresolved');assert.equal(stopped.stages[1].status,'unprocessed');assert.equal(stopped.history.length,0);
const bounded=produceLogicalResearchGroups([{label:'bound',ids:[goal]}],data,{maxTotalAttempts:0});
assert.equal(bounded.kind,'unresolved');assert.equal(bounded.history.length,0);

// Missing prerequisites must never promote an unresolved ledger into a certified career.
const repairedOgre=repairLogicalResearchRoute([{type:'research',id:goal}],data);
assert.equal(repairedOgre.finalAdmission,false);
assert.equal(repairedOgre.actualGameCertified,false);
assert.deepEqual(repairLogicalResearchRoute(explicit.history.map(x=>x.step),data),explicit);


// A later sequential award requires real intervening payouts, not a direct
// selection of the requested reward or an abandoned single lab completion.
const sequentialData={...data,researchRules:{
 TEST_SEQ_SOURCE:{cost:1,dependencies:[],getOneFree:['TEST_SEQ_FIRST','TEST_SEQ_SECOND','TEST_SEQ_LAST'],sequentialGetOneFree:true},
 TEST_SEQ_FIRST:{cost:1,requires:['TEST_SEQ_GATE']},
 TEST_SEQ_SECOND:{cost:1,requires:['TEST_SEQ_GATE']},
 TEST_SEQ_LAST:{cost:1,requires:['TEST_SEQ_GATE']}
},eventResearchSources:{},missionResearchSources:{}};
const sequential=produceLogicalResearchRoute('TEST_SEQ_LAST',sequentialData);
assert.equal(sequential.kind,'conditional-replayed',sequential.reason);
assert.deepEqual(sequential.history.map(x=>[x.step.type,x.step.research||x.step.id]),[
 ['research','TEST_SEQ_SOURCE'],['freeResearch','TEST_SEQ_FIRST'],
 ['repeatResearch','TEST_SEQ_SOURCE'],['freeResearch','TEST_SEQ_SECOND'],
 ['repeatResearch','TEST_SEQ_SOURCE'],['freeResearch','TEST_SEQ_LAST']
]);
assert.deepEqual(replayLogicalResearchRoute(sequential.history.map(x=>x.step),sequentialData).history,sequential.history);
const sequentialBound=produceLogicalResearchRoute('TEST_SEQ_LAST',sequentialData,{maxAttempts:3});
assert.equal(sequentialBound.kind,'unresolved');
assert(!sequentialBound.history.some(x=>x.trace.added.includes('TEST_SEQ_LAST')));


// Original and reverse orders both fail: C must precede B, which must
// precede A, because the lab inputs Y and X are permanently closed.
const orderData={...data,researchRules:{
 TEST_ORDER_X:{cost:1},TEST_ORDER_Y:{cost:1},
 TEST_ORDER_A:{cost:1,disables:['TEST_ORDER_X']},
 TEST_ORDER_B:{cost:1,dependencies:['TEST_ORDER_X'],disables:['TEST_ORDER_Y']},
 TEST_ORDER_C:{cost:1,dependencies:['TEST_ORDER_Y']},
 TEST_ORDER_GOAL:{cost:1,dependencies:['TEST_ORDER_A','TEST_ORDER_C','TEST_ORDER_B']}
},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const orderIds=['TEST_ORDER_A','TEST_ORDER_C','TEST_ORDER_B'];
const orderGroup=produceLogicalResearchGroups([{label:'compatible orders',ids:orderIds}],orderData);
assert.equal(orderGroup.kind,'conditional-replayed',orderGroup.reason);
assert.equal(orderGroup.stages[0].status,'ready');
const orderGoal=produceLogicalResearchRoute('TEST_ORDER_GOAL',orderData);
assert.equal(orderGoal.kind,'conditional-replayed',orderGoal.reason);
assert.deepEqual(replayLogicalResearchRoute(orderGoal.history.map(x=>x.step),orderData).history,orderGoal.history);
assert.equal(produceLogicalResearchGroups([{ids:orderIds}],orderData,{maxGoalOrders:2}).kind,'unresolved');
assert.equal(produceLogicalResearchRoute('TEST_ORDER_GOAL',orderData,{maxDependencyOrders:2}).kind,'unresolved');

// Rejected random outcomes must not mask a different replayable draw.
const drawData={...data,researchRules:{
 TEST_DRAW_SOURCE:{cost:1,getOneFree:['TEST_DRAW_UNINDEXED','TEST_DRAW_GOOD']},
 TEST_DRAW_GOOD:{cost:1,requires:['TEST_DRAW_GATE']},
 TEST_DRAW_GOAL:{cost:1,dependencies:['TEST_DRAW_SOURCE']}
},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const draw=produceLogicalResearchRoute('TEST_DRAW_GOAL',drawData);
assert.equal(draw.kind,'conditional-replayed',draw.reason);
assert(draw.history.some(x=>x.step.type==='freeResearch'&&x.step.research==='TEST_DRAW_GOOD'));
assert(!draw.history.some(x=>x.step.research==='TEST_DRAW_UNINDEXED'));
assert.deepEqual(replayLogicalResearchRoute(draw.history.map(x=>x.step),drawData).history,draw.history);

// The automatic research specimen must exist before the triggering completion.
const autoGateData={...data,researchRules:{TEST_LAB:{cost:1},TEST_SAMPLE:{cost:0,dependencies:['TEST_LAB'],needItem:true,neededItem:'TEST_ITEM'},TEST_GOAL:{cost:1,dependencies:['TEST_SAMPLE']},TEST_OTHER:{cost:1},TEST_ZERO:{cost:0,needItem:true,neededItem:'TEST_SECOND_ITEM'}},itemSupply:{},sourceItemIds:new Set(['TEST_ITEM','TEST_SECOND_ITEM']),eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const autoGate=produceLogicalResearchRoute('TEST_GOAL',autoGateData);assert.equal(autoGate.kind,'conditional-replayed',autoGate.reason);
assert(autoGate.history.findIndex(x=>x.step.type==='externalInputs'&&x.step.items.TEST_ITEM)>=0);
assert(autoGate.history.findIndex(x=>x.step.type==='externalInputs'&&x.step.items.TEST_ITEM)<autoGate.history.findIndex(x=>x.step.id==='TEST_LAB'));
const zeroGate=produceLogicalResearchRoute('TEST_ZERO',autoGateData);assert.equal(zeroGate.kind,'conditional-replayed',zeroGate.reason);assert(!zeroGate.history.some(x=>x.step.type==='research'&&x.step.id==='TEST_ZERO'));
const resumed=repairLogicalResearchRoute([{type:'research',id:'TEST_GOAL'},{type:'research',id:'TEST_OTHER'}],autoGateData);assert.equal(resumed.kind,'conditional-replayed',resumed.reason);assert.equal(resumed.history.at(-1).step.id,'TEST_OTHER');
const blockedGate=repairLogicalResearchRoute([{type:'research',id:'TEST_GOAL'},{type:'transform',transform:'UNKNOWN',soldier:'origin'}],autoGateData);assert.equal(blockedGate.kind,'unresolved');assert.equal(blockedGate.originalProcessed,1);
assert.equal(produceLogicalResearchRoute('TEST_SAMPLE',{...autoGateData,sourceItemIds:new Set()}).kind,'unresolved');
const restoredOgre=repairLogicalResearchRoute([{type:'research',id:goal}],data);assert.equal(restoredOgre.kind,'conditional-replayed',restoredOgre.reason);assert.equal(restoredOgre.history.at(-1).step.id,goal);assert.equal(restoredOgre.finalAdmission,false);

// Preserve original/reverse priority while expanding the available order set.
for(const [size,expected] of [[0,1],[1,1],[3,6],[4,24],[5,120],[6,120]]){
 const ids=Array.from({length:size},(_,i)=>'G'+i),rows=[...researchOrderVariants(ids,120)];
 assert.equal(rows.length,expected);assert.equal(new Set(rows.map(x=>x.join('|'))).size,expected);
 assert.deepEqual(rows[0],ids);if(size>1)assert.deepEqual(rows[1],ids.slice().reverse());
 if(size===6)assert.equal(new Set(rows.map(x=>x[0])).size,6);
}
assert.deepEqual([...researchOrderVariants(['A','A','B'],120)],[['A','B'],['B','A']]);
const limitedOrders=produceLogicalResearchGroups([{ids:orderIds}],orderData,{maxGoalOrders:2});
assert.equal(limitedOrders.kind,'unresolved');assert.equal(limitedOrders.stages[0].orderCandidatesTried,2);
assert.equal(limitedOrders.stages[0].orderSearchTruncated,true);
assert(limitedOrders.reason.includes('미탐색 연구 순서'));


// Final flags can be invariant without an invariant chronological sequence:
// A is discovered only when the optional function exists, then B closes it.
import {inspectInvariantAutoZeroCascade as inspectOrderInvariant} from '../public/soldiers/modern/auto-zero-cascade.js';
import {verifyCampaignSequence as verifyOrderInvariant} from '../public/soldiers/modern/campaign-proof.js';
import {completionEvidence as inspectCompletionOrder,matchCompletionSequence as matchOrderEvidence} from '../public/soldiers/modern/research-completion-view-v6.js';
const ambiguousQueueData={researchRules:{
 TEST_QUEUE_ROOT:{cost:1},
 TEST_QUEUE_A:{cost:0,requiresBaseFunc:['TEST_QUEUE_FUNCTION']},
 TEST_QUEUE_B:{cost:0,disables:['TEST_QUEUE_A']}
}};
const ambiguousWorld={researched:new Set(),disabled:new Set(),baseFunctions:new Set(),activeResearch:new Set(),items:{},autoZeroEvidence:true};
const invariantQueue=inspectOrderInvariant(ambiguousQueueData,'TEST_QUEUE_ROOT',ambiguousWorld,{inventoryKnown:true,activeResearchKnown:true});
assert.equal(invariantQueue.kind,'conditional');
assert.equal(invariantQueue.chronologyInvariant,false);
assert(invariantQueue.finalState.researched.has('TEST_QUEUE_B'));
assert(invariantQueue.finalState.disabled.has('TEST_QUEUE_A'));
const ambiguousProof=verifyOrderInvariant(ambiguousWorld,[{type:'research',id:'TEST_QUEUE_ROOT'}],ambiguousQueueData,{includeChronology:true});
assert.equal(ambiguousProof.trace[0].kind,'applied');
assert(ambiguousProof.chronology[0].some(x=>x.kind==='unordered-cascade'));
assert(!ambiguousProof.chronology[0].some(x=>x.kind==='auto-zero'));
const ambiguousEvidence=[{chronology:ambiguousProof.chronology[0],trace:{added:['TEST_QUEUE_ROOT','TEST_QUEUE_B']}}];
assert.equal(inspectCompletionOrder(ambiguousEvidence).uncertain,true);
assert.equal(matchOrderEvidence(ambiguousEvidence,['TEST_QUEUE_B']).kind,'unresolved');
const blockedAwardData={researchRules:{
 TEST_AWARD_SOURCE:{cost:1,getOneFree:['TEST_AWARD_LOCK']},
 TEST_AWARD_LOCK:{cost:1,disables:['TEST_AWARD_SOURCE']}
}};
const blockedAwardProof=verifyOrderInvariant(ambiguousWorld,[
 {type:'research',id:'TEST_AWARD_SOURCE'},
 {type:'freeResearch',source:'TEST_AWARD_SOURCE',research:'TEST_AWARD_LOCK'}
],blockedAwardData,{includeChronology:true});
assert(blockedAwardProof.chronology[1].some(x=>x.kind==='source-blocked'&&x.id==='TEST_AWARD_SOURCE'));
assert(!blockedAwardProof.world.researched.has('TEST_AWARD_SOURCE'));
assert(!blockedAwardProof.chronology[1].some(x=>x.kind==='complete'&&x.id==='TEST_AWARD_SOURCE'));


// A protected award can require completion of its own source first.
// The initial lab run does not grant the guarded reward prematurely.
const selfGuardData={...data,researchRules:{
 TEST_GUARD_SOURCE:{cost:1,getOneFreeProtected:{TEST_GUARD_SOURCE:['TEST_GUARD_REWARD']}},
 TEST_GUARD_REWARD:{cost:1,requires:['TEST_NO_LAB']}
},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const selfGuardRoute=produceLogicalResearchRoute('TEST_GUARD_REWARD',selfGuardData);
assert.equal(selfGuardRoute.kind,'conditional-replayed',selfGuardRoute.reason);
assert.deepEqual(selfGuardRoute.history.map(x=>[x.step.type,x.step.research||x.step.id]),[
 ['research','TEST_GUARD_SOURCE'],['repeatResearch','TEST_GUARD_SOURCE'],['freeResearch','TEST_GUARD_REWARD']]);
assert.deepEqual(replayLogicalResearchRoute(selfGuardRoute.history.map(x=>x.step),selfGuardData).history,selfGuardRoute.history);
const lateGuardData={...selfGuardData,researchRules:{
 TEST_GUARD_SOURCE:{cost:1,getOneFreeProtected:{TEST_GUARD_FLAG:['TEST_GUARD_REWARD']}},
 TEST_GUARD_FLAG:{cost:1,dependencies:['TEST_GUARD_SOURCE']},
 TEST_GUARD_REWARD:{cost:1,requires:['TEST_NO_LAB']}
}};
const lateGuardRoute=produceLogicalResearchRoute('TEST_GUARD_REWARD',lateGuardData);
assert.equal(lateGuardRoute.kind,'conditional-replayed',lateGuardRoute.reason);
assert.deepEqual(lateGuardRoute.history.map(x=>[x.step.type,x.step.research||x.step.id]),[
 ['research','TEST_GUARD_SOURCE'],['research','TEST_GUARD_FLAG'],['repeatResearch','TEST_GUARD_SOURCE'],['freeResearch','TEST_GUARD_REWARD']]);
assert.deepEqual(replayLogicalResearchRoute(lateGuardRoute.history.map(x=>x.step),lateGuardData).history,lateGuardRoute.history);
const impossibleGuard={...lateGuardData,researchRules:{...lateGuardData.researchRules,TEST_GUARD_FLAG:{cost:1,dependencies:['TEST_UNINDEXED_GATE']}}};
assert.equal(produceLogicalResearchRoute('TEST_GUARD_REWARD',impossibleGuard).kind,'unresolved');

// A free payout may legally close its own source before source completion.
// The reward, not the uncompleted source, is the requested target.
const closingDrawData={...selfGuardData,researchRules:{
 TEST_GUARD_SOURCE:{cost:1,getOneFree:['TEST_GUARD_REWARD']},
 TEST_GUARD_REWARD:{cost:1,requires:['TEST_NO_LAB'],disables:['TEST_GUARD_SOURCE']}
}};
const closingDraw=produceLogicalResearchRoute('TEST_GUARD_REWARD',closingDrawData);
assert.equal(closingDraw.kind,'conditional-replayed',closingDraw.reason);
assert(closingDraw.history.at(-1).trace.added.includes('TEST_GUARD_REWARD'));
assert(closingDraw.history.at(-1).trace.closed.includes('TEST_GUARD_SOURCE'));
assert(!closingDraw.history.some(x=>x.trace.added.includes('TEST_GUARD_SOURCE')));
assert.deepEqual(replayLogicalResearchRoute(closingDraw.history.map(x=>x.step),closingDrawData).history,closingDraw.history);


// A stage-local success can permanently close a later prerequisite.
// Restart the complete campaign using a closure-aware acquisition ranking.
const stageForkData={...data,researchRules:{
 TEST_FORK_BAD:{cost:1,getOneFree:['TEST_FORK_FIRST'],disables:['TEST_FORK_INPUT']},
 TEST_FORK_GOOD:{cost:1,getOneFree:['TEST_FORK_FIRST']},
 TEST_FORK_FIRST:{cost:1,requires:['TEST_NO_LAB']},
 TEST_FORK_INPUT:{cost:1},
 TEST_FORK_LATER:{cost:1,dependencies:['TEST_FORK_INPUT']}
},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const localFork=produceLogicalResearchRoute('TEST_FORK_FIRST',stageForkData);
assert.equal(localFork.kind,'conditional-replayed',localFork.reason);
assert(localFork.history.some(x=>x.step.id==='TEST_FORK_BAD'));
const combinedFork=produceLogicalResearchGroups([{ids:['TEST_FORK_FIRST']},{ids:['TEST_FORK_LATER']}],stageForkData);
assert.equal(combinedFork.kind,'conditional-replayed',combinedFork.reason);
assert.equal(combinedFork.crossStageRetry.selected,true);
assert(combinedFork.history.some(x=>x.step.id==='TEST_FORK_GOOD'));
assert(!combinedFork.history.some(x=>x.step.id==='TEST_FORK_BAD'));
assert(combinedFork.stages.every(x=>x.status==='ready'));
assert.deepEqual(replayLogicalResearchRoute(combinedFork.history.map(x=>x.step),stageForkData).history,combinedFork.history);


// Lookahead must prefer an acquisition route that avoids a future closure
// caused by a linked topic, an automatic flag, or a nested free draw.
import {researchClosureRisk} from '../public/soldiers/modern/logical-research-route.js';
const indirectBase={...data,researchRules:{
 TEST_INDIRECT_BAD:{cost:1,getOneFree:['TEST_INDIRECT_FIRST']},
 TEST_INDIRECT_GOOD:{cost:1,getOneFree:['TEST_INDIRECT_FIRST']},
 TEST_INDIRECT_FIRST:{cost:1,requires:['TEST_NO_LAB']},
 TEST_INDIRECT_LOCK:{cost:1,requires:['TEST_NO_LAB'],disables:['TEST_INDIRECT_INPUT']},
 TEST_INDIRECT_INPUT:{cost:1},
 TEST_INDIRECT_LATER:{cost:1,dependencies:['TEST_INDIRECT_INPUT']}
},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
for(const mode of ['lookup','automatic']){
 const ir=structuredClone(indirectBase.researchRules);
 if(mode==='lookup')ir.TEST_INDIRECT_BAD.lookup='TEST_INDIRECT_LOCK';
 else ir.TEST_INDIRECT_LOCK={cost:0,dependencies:['TEST_INDIRECT_BAD'],disables:['TEST_INDIRECT_INPUT']};
 const d={...indirectBase,researchRules:ir};
 assert(researchClosureRisk(ir,'TEST_INDIRECT_BAD',new Set(['TEST_INDIRECT_INPUT']))>0);
 assert.equal(researchClosureRisk(ir,'TEST_INDIRECT_GOOD',new Set(['TEST_INDIRECT_INPUT'])),0);
 const route=produceLogicalResearchGroups([{ids:['TEST_INDIRECT_FIRST']},{ids:['TEST_INDIRECT_LATER']}],d);
 assert.equal(route.kind,'conditional-replayed',route.reason);
 assert.equal(route.crossStageRetry.selected,true);
 assert(route.history.some(x=>x.step.id==='TEST_INDIRECT_GOOD'));
 assert(!route.history.some(x=>x.step.id==='TEST_INDIRECT_BAD'));
 assert.deepEqual(replayLogicalResearchRoute(route.history.map(x=>x.step),d).history,route.history);
}
const drawFork={...indirectBase,researchRules:{
 TEST_INDIRECT_ROOT:{cost:1,getOneFree:['TEST_INDIRECT_BAD','TEST_INDIRECT_GOOD']},
 TEST_INDIRECT_BAD:{cost:1,requires:['TEST_NO_LAB'],lookup:'TEST_INDIRECT_LOCK'},
 TEST_INDIRECT_GOOD:{cost:1,requires:['TEST_NO_LAB']},
 TEST_INDIRECT_LOCK:{cost:1,requires:['TEST_NO_LAB'],disables:['TEST_INDIRECT_INPUT']},
 TEST_INDIRECT_INPUT:{cost:1},TEST_INDIRECT_LATER:{cost:1,dependencies:['TEST_INDIRECT_INPUT']}
}};
const drawForkRoute=produceLogicalResearchGroups([{ids:['TEST_INDIRECT_ROOT']},{ids:['TEST_INDIRECT_LATER']}],drawFork);
assert.equal(drawForkRoute.kind,'conditional-replayed',drawForkRoute.reason);
assert.equal(drawForkRoute.crossStageRetry.selected,true);
assert(drawForkRoute.history.some(x=>x.step.research==='TEST_INDIRECT_GOOD'));
assert(!drawForkRoute.history.some(x=>x.step.research==='TEST_INDIRECT_BAD'));
assert.deepEqual(replayLogicalResearchRoute(drawForkRoute.history.map(x=>x.step),drawFork).history,drawForkRoute.history);

// The same visible target must reuse the canonical chronology in the
// research detail and one-requirement milestone, including the Ogre case.
import {getLogicalResearchRoute,getLogicalResearchGroups} from '../public/soldiers/modern/logical-research-route.js';
const sharedOgre=getLogicalResearchRoute(modern,goal,catalog);
const sharedOgreGroup=getLogicalResearchGroups(modern,[{label:'Ogre recruitment',ids:[goal,goal]}],catalog);
assert.equal(sharedOgreGroup.result.kind,'conditional-replayed',sharedOgreGroup.result.reason);
assert.strictEqual(sharedOgreGroup.result.history,sharedOgre.result.history);
assert.equal(sharedOgreGroup.result.stages[0].status,'ready');
assert.strictEqual(getLogicalResearchGroups(modern,[{label:'Ogre recruitment',ids:[goal]}],catalog).result,sharedOgreGroup.result);
const blockedShared=getLogicalResearchGroups(modern,[{ids:['STR_UNAVAILABLE']}],catalog).result;
assert.equal(blockedShared.kind,'unresolved');
assert.equal(blockedShared.stages[0].status,'unresolved');
assert.deepEqual(blockedShared.remaining,['STR_UNAVAILABLE']);
// A valid catalog replacement must invalidate a previous result even if
// its source version/hash is unchanged: the specimen ID set is input data.
const cacheRules={...modern,researchRules:{TEST_CACHE_SAMPLE:{cost:1,needItem:true,neededItem:'TEST_CACHE_ITEM'}},itemSupply:{},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const cacheWith={...catalog,itemIds:['TEST_CACHE_ITEM']},cacheWithout={...catalog,itemIds:[]};
const cacheGoals=[{ids:['TEST_CACHE_SAMPLE']}];
const cachedWith=getLogicalResearchGroups(cacheRules,cacheGoals,cacheWith);
assert.equal(cachedWith.result.kind,'conditional-replayed',cachedWith.result.reason);
const cachedWithout=getLogicalResearchGroups(cacheRules,cacheGoals,cacheWithout);
assert.equal(cachedWithout.result.kind,'unresolved');
assert.notStrictEqual(cachedWithout.result,cachedWith.result);
assert.equal(getLogicalResearchGroups(cacheRules,cacheGoals,cacheWith).result.kind,'conditional-replayed');

// Both acquisition orders fail with the cheap mutually destructive sources.
// A same-milestone retry must choose an alternative source, not combine
// incompatible worlds or treat the two flags as independently attainable.
const sameStageData={...data,researchRules:{
 TEST_JOINT_A_BAD:{cost:1,getOneFree:['TEST_JOINT_A'],disables:['TEST_JOINT_B']},
 TEST_JOINT_A_GOOD:{cost:1,getOneFree:['TEST_JOINT_A']},
 TEST_JOINT_B_BAD:{cost:1,getOneFree:['TEST_JOINT_B'],disables:['TEST_JOINT_A']},
 TEST_JOINT_B_GOOD:{cost:1,getOneFree:['TEST_JOINT_B']},
 TEST_JOINT_A:{cost:1,requires:['TEST_NO_LAB']},
 TEST_JOINT_B:{cost:1,requires:['TEST_NO_LAB']}
},itemSupply:{},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const jointGoals=[{label:'same time',ids:['TEST_JOINT_A','TEST_JOINT_B']}];
const jointRoute=produceLogicalResearchGroups(jointGoals,sameStageData);
assert.equal(jointRoute.kind,'conditional-replayed',jointRoute.reason);
assert.equal(jointRoute.crossStageRetry?.selected,true);
assert(jointRoute.stages.every(g=>g.status==='ready'));
assert(!jointRoute.history.some(x=>['TEST_JOINT_A_BAD','TEST_JOINT_B_BAD'].includes(x.step.id)));
assert.deepEqual(replayLogicalResearchRoute(jointRoute.history.map(x=>x.step),sameStageData).history,jointRoute.history);
const noJoint={...sameStageData,researchRules:Object.fromEntries(Object.entries(sameStageData.researchRules).filter(([id])=>!id.endsWith('_GOOD')))};
assert.equal(produceLogicalResearchGroups(jointGoals,noJoint).kind,'unresolved');

// A seed that injects a purchasable specimen must go through the current
// supply planner, whereas an unchanged external facility assumption is OK.
import {initialGroupSeedAllowed} from '../public/soldiers/modern/logical-research-route.js';
const groupSeedData={researchRules:{},itemSupply:{TEST_BUY:{exists:true,buyCost:100}}};
assert.equal(initialGroupSeedAllowed({steps:[{type:'externalInputs',items:{TEST_BUY:1},functions:[],funds:0}]},groupSeedData),false);
assert.equal(initialGroupSeedAllowed({steps:[{type:'externalInputs',items:{},functions:['TEST_LAB'],funds:0}]},groupSeedData),true);
assert.equal(initialGroupSeedAllowed(null,groupSeedData),false);


// Reopening is a branch, not a commitment. The first reenabler closes a
// mandatory input; a different reenabler leaves the target executable.
import {newForwardSession,newForwardSession as recoverySession} from '../public/research-v2/forward/forward-core.js';
const recoveryData={...data,researchRules:{
 TEST_REC_CLOSE:{cost:1,disables:['TEST_REC_GOAL']},
 TEST_REC_BAD:{cost:1,reenables:['TEST_REC_GOAL'],disables:['TEST_REC_INPUT']},
 TEST_REC_GOOD:{cost:1,reenables:['TEST_REC_GOAL']},
 TEST_REC_INPUT:{cost:1},
 TEST_REC_GOAL:{cost:1,dependencies:['TEST_REC_INPUT']}
},itemSupply:{},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const recoveryTrial=recoverySession(recoveryData);
assert(recoveryTrial.append({type:'research',id:'TEST_REC_CLOSE'}).ok);
const recoveredRoute=produceLogicalResearchRoute('TEST_REC_GOAL',recoveryData,{newSession:()=>recoveryTrial});
assert.equal(recoveredRoute.kind,'conditional-replayed',recoveredRoute.reason);
assert(recoveredRoute.history.some(x=>x.step.id==='TEST_REC_GOOD'&&x.trace.reopened.includes('TEST_REC_GOAL')));
assert(!recoveredRoute.history.some(x=>x.step.id==='TEST_REC_BAD'));
assert(recoveryTrial.current().researched.has('TEST_REC_GOAL'));
assert.deepEqual(replayLogicalResearchRoute(recoveredRoute.history.map(x=>x.step),recoveryData).history,recoveredRoute.history);
const onlyBadRecovery={...recoveryData,researchRules:Object.fromEntries(Object.entries(recoveryData.researchRules).filter(([id])=>id!=='TEST_REC_GOOD'))};
const failedRecovery=recoverySession(onlyBadRecovery);
assert(failedRecovery.append({type:'research',id:'TEST_REC_CLOSE'}).ok);
assert.equal(produceLogicalResearchRoute('TEST_REC_GOAL',onlyBadRecovery,{newSession:()=>failedRecovery}).kind,'unresolved');
assert.deepEqual(failedRecovery.history().map(x=>x.step.id),['TEST_REC_CLOSE']);
assert(failedRecovery.current().disabled.has('TEST_REC_GOAL'));
assert(!failedRecovery.current().disabled.has('TEST_REC_INPUT'));
// A once-completed reenabler cannot be reused as though it completed again.
const spentRecovery=recoverySession(recoveryData);
assert(spentRecovery.append({type:'research',id:'TEST_REC_GOOD'}).ok);
assert(spentRecovery.append({type:'research',id:'TEST_REC_CLOSE'}).ok);
assert.equal(produceLogicalResearchRoute('TEST_REC_GOAL',recoveryData,{newSession:()=>spentRecovery}).kind,'unresolved');
assert.deepEqual(spentRecovery.history().map(x=>x.step.id),['TEST_REC_GOOD','TEST_REC_CLOSE']);


// A locally valid method for A may permanently close B. Trying the
// dependency permutations alone cannot fix this; the accepted A method
// must be retried from the same starting state.
const alternativeMethodData={...data,researchRules:{
 TEST_ALT_X:{cost:1,disables:['TEST_ALT_B']},
 TEST_ALT_S:{cost:1,unlocks:['TEST_ALT_A']},
 TEST_ALT_A:{cost:1,dependencies:['TEST_ALT_X']},
 TEST_ALT_B:{cost:1},
 TEST_ALT_GOAL:{cost:1,dependencies:['TEST_ALT_A','TEST_ALT_B']}
},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const greedyAlternative=produceLogicalResearchRoute('TEST_ALT_GOAL',alternativeMethodData,{maxChoiceRetries:0});
assert.equal(greedyAlternative.kind,'unresolved');
const recoveredAlternative=produceLogicalResearchRoute('TEST_ALT_GOAL',alternativeMethodData);
assert.equal(recoveredAlternative.kind,'conditional-replayed',recoveredAlternative.reason);
assert(recoveredAlternative.history.some(x=>x.step.id==='TEST_ALT_S'));
assert(!recoveredAlternative.history.some(x=>x.step.id==='TEST_ALT_X'));
assert(recoveredAlternative.choiceRetry?.selectedAlternative);
assert.equal(recoveredAlternative.finalAdmission,false);
assert.deepEqual(replayLogicalResearchRoute(recoveredAlternative.history.map(x=>x.step),alternativeMethodData).history,recoveredAlternative.history);


// The next milestone obtains its topic through a reverse free-award source,
// not through a nominal dependency. Closure-only lookahead cannot see this
// hidden source; retry the actual earlier accepted acquisition choice.
const stageHiddenSourceData={...data,researchRules:{
 TEST_HIDDEN_A_BAD:{cost:1,getOneFree:['TEST_HIDDEN_FIRST'],disables:['TEST_HIDDEN_SOURCE']},
 TEST_HIDDEN_A_GOOD:{cost:1,getOneFree:['TEST_HIDDEN_FIRST']},
 TEST_HIDDEN_FIRST:{cost:1,requires:['TEST_NO_LAB']},
 TEST_HIDDEN_SOURCE:{cost:1,getOneFree:['TEST_HIDDEN_LATER']},
 TEST_HIDDEN_LATER:{cost:1,requires:['TEST_NO_LAB']}
},itemSupply:{},eventResearchSources:{},researchEventSources:{},missionResearchSources:{}};
const hiddenStages=[{label:'First milestone',ids:['TEST_HIDDEN_FIRST']},{label:'Later free award',ids:['TEST_HIDDEN_LATER']}];
const hiddenWithoutDirected=produceLogicalResearchGroups(hiddenStages,stageHiddenSourceData,{maxStageChoiceRetries:0,lookaheadInbound:false});
assert.equal(hiddenWithoutDirected.kind,'unresolved');
const hiddenDirected=produceLogicalResearchGroups(hiddenStages,stageHiddenSourceData,{maxStageChoiceRetries:2,lookaheadInbound:false});
assert.equal(hiddenDirected.kind,'conditional-replayed',hiddenDirected.reason);
assert(hiddenDirected.crossStageRetry?.directed>0);
assert(hiddenDirected.stages.every(g=>g.status==='ready'));
assert(hiddenDirected.history.some(x=>x.step.id==='TEST_HIDDEN_A_GOOD'));
assert(!hiddenDirected.history.some(x=>x.step.id==='TEST_HIDDEN_A_BAD'));
assert.deepEqual(replayLogicalResearchRoute(hiddenDirected.history.map(x=>x.step),stageHiddenSourceData).history,hiddenDirected.history);
assert(hiddenDirected.attempts<=4200&&hiddenDirected.visits<=12000);
const hiddenLookahead=produceLogicalResearchGroups(hiddenStages,stageHiddenSourceData,{maxStageChoiceRetries:0});
assert.equal(hiddenLookahead.kind,'conditional-replayed',hiddenLookahead.reason);
assert(hiddenLookahead.history.some(x=>x.step.id==='TEST_HIDDEN_A_GOOD'));
assert(!hiddenLookahead.history.some(x=>x.step.id==='TEST_HIDDEN_A_BAD'));
assert.deepEqual(replayLogicalResearchRoute(hiddenLookahead.history.map(x=>x.step),stageHiddenSourceData).history,hiddenLookahead.history);

import {retryResearchChoices,stageChoiceVariants,canReserveResearchRetry} from '../public/soldiers/modern/logical-research-route.js';
const acceptedChoices=[
 {key:'stage0:A',selected:'lab',alternatives:['lab','other','third']},
 {key:'stage1:B',selected:'first',alternatives:['first','next','last']}
];
const biased=stageChoiceVariants(acceptedChoices,3);
assert.equal(biased[0].get('stage1:B'),'next');
assert.equal(biased[0].get('stage0:A'),'lab');
assert.equal(biased[1].get('stage0:A'),'other');
assert.equal(biased[2].get('stage1:B'),'last');
assert(canReserveResearchRetry({attempts:65,visits:30,maxAttempts:100,maxVisits:200,prefixLength:10,choicePoints:acceptedChoices}));
assert(!canReserveResearchRetry({attempts:65,visits:30,maxAttempts:100,maxVisits:200,prefixLength:36,choicePoints:acceptedChoices}));
const reservedRetry=retryResearchChoices(({choiceBias,maxAttempts,maxVisits})=>{
 const ok=choiceBias.get('stage1:B')==='next';
 if(ok){assert.equal(maxAttempts,40);assert.equal(maxVisits,170);}
 return {kind:ok?'conditional-replayed':'unresolved',history:[1,2],attempts:ok?9:60,visits:ok?12:30,reason:ok?null:'closure',choicePoints:acceptedChoices,reserveStopped:!ok};
},{maxAttempts:100,maxVisits:200,retainChoicePoints:true});
assert.equal(reservedRetry.kind,'conditional-replayed');
assert.equal(reservedRetry.attempts,69);
assert.equal(reservedRetry.visits,42);
assert.equal(reservedRetry.choiceRetry.reservedPasses,1);

// Shared live-candidate completion-trigger regression.
{

 const rd=(researchRules,itemSupply={})=>({researchRules,itemSupply,profiles:[],transformations:[],sourceItemIds:new Set(Object.keys(itemSupply)),meta:{source:{metadataSha256:'fixture'}}});
 const root='STR_WAT_DO',guard='STR_RECRUIT_PEASANTS';
 const d=rd({[root]:{cost:5},[guard]:{cost:5},Z:{cost:0,dependencies:[root],unlocks:['P']},P:{cost:0,requires:[guard],dependencies:['Z'],needItem:true,neededItem:'I'},T:{cost:5,dependencies:[root]}},{I:{}});
 const s=newForwardSession(d);
 for(const step of [{type:'research',id:root},{type:'research',id:guard},{type:'externalInputs',items:{I:1},functions:[],assumption:true,reason:'fixture stock'}])assert(s.append(step).ok);
 assert(s.current().researched.has('Z'));assert(!s.current().researched.has('P'));
 const r=produceLogicalResearchRoute('P',d,{newSession:()=>s,maxAttempts:100,maxChoiceRetries:0});
 assert.equal(r.kind,'conditional-replayed',r.reason);assert.equal(r.history.at(-1).step.id,'T');
 assert(s.current().researched.has('P'));
 const d2=rd({[root]:{cost:5,reenables:['GOAL'],unlocks:['SECRET']},CLOSE:{cost:5,dependencies:[root],disables:['GOAL']},GOAL:{cost:5,dependencies:[root]},SECRET:{cost:0,requires:['LOCKED'],dependencies:[root]},LOCKED:{cost:5,dependencies:['NEVER']},NEVER:{cost:5,dependencies:['NEVER']}});
 const s2=newForwardSession(d2);for(const id of [root,'CLOSE'])assert(s2.append({type:'research',id}).ok);
 const r2=produceLogicalResearchRoute('GOAL',d2,{newSession:()=>s2,maxAttempts:100,maxChoiceRetries:0});
 assert.equal(r2.kind,'conditional-replayed',r2.reason);assert(r2.history.some(h=>h.step.type==='repeatResearch'&&h.step.id===root));assert(s2.current().researched.has('GOAL'));
 const d3=rd({[root]:{cost:5,reenables:['GOAL']},CLOSE:{cost:5,dependencies:[root],disables:['GOAL']},GOAL:{cost:5,dependencies:[root]}});
 const s3=newForwardSession(d3);for(const id of [root,'CLOSE'])assert(s3.append({type:'research',id}).ok);
 const r3=produceLogicalResearchRoute('GOAL',d3,{newSession:()=>s3,maxAttempts:100,maxChoiceRetries:0});
 assert.equal(r3.kind,'unresolved');assert(s3.current().disabled.has('GOAL'));assert.equal(s3.history().length,2);

}

import {preferAcquiredResearchRoute,externalSpecimenAssumptions} from '../public/soldiers/modern/logical-research-route.js';

// Common acquisition-preference and total external-input cap regressions.
{

 const rd=(researchRules,itemSupply={},ids=[])=>({researchRules,itemSupply,profiles:[],transformations:[],sourceItemIds:new Set([...Object.keys(itemSupply),...ids]),meta:{mod:{version:'v.o2'},source:{metadataSha256:'fixture'}}});
 const root='STR_WAT_DO',spec='SPEC',goal='GOAL';
 const d=rd({[root]:{cost:5},MID:{cost:5,dependencies:[root],unlocks:[goal]},[goal]:{cost:5,dependencies:['NEVER']},[spec]:{cost:5,needItem:true,neededItem:'I',unlocks:[goal]},NEVER:{cost:5,dependencies:['NEVER']}},{},['I']);
 const base={kind:'conditional-replayed',history:[{step:{type:'externalInputs',items:{I:1}}}]};
 const result=preferAcquiredResearchRoute(base,d,limits=>produceLogicalResearchRoute(goal,d,{...limits,maxAttempts:80,maxChoiceRetries:0}));
 assert.equal(result.kind,'conditional-replayed');assert.equal(result.specimenSearch.selected,true);assert.equal(externalSpecimenAssumptions(result.history).length,0);assert(result.history.some(h=>h.step.id==='MID'));
 const d2=rd({[root]:{cost:5,needItem:true,neededItem:'A'},MID:{cost:5,needItem:true,neededItem:'B',dependencies:[root]},[goal]:{cost:5,dependencies:['MID']}},{},['A','B']);
 const denied=produceLogicalResearchRoute(goal,d2,{maxExternalUnits:1,maxAttempts:80,maxChoiceRetries:0});assert.equal(denied.kind,'unresolved');
 const allowed=produceLogicalResearchRoute(goal,d2,{maxExternalUnits:2,maxAttempts:80,maxChoiceRetries:0});assert.equal(allowed.kind,'conditional-replayed');assert.equal(externalSpecimenAssumptions(allowed.history).reduce((n,x)=>n+x.count,0),2);
 const baseline={kind:'conditional-replayed',history:[{step:{type:'externalInputs',items:{A:2,B:1}}}]};
 const partial=preferAcquiredResearchRoute(baseline,d2,limits=>produceLogicalResearchRoute(goal,d2,{...limits,maxAttempts:80,maxChoiceRetries:0}));
 assert.equal(partial.specimenSearch.selected,true);assert.equal(partial.specimenSearch.initialUnits,3);assert.equal(partial.specimenSearch.remainingUnits,2);
 assert.equal(initialGroupSeedAllowed({steps:baseline.history.map(x=>x.step)},d2,{maxExternalUnits:2}),false);

}

import {availableItemRewards} from '../public/research-v2/forward/item-reward-replay.mjs';

// Primary research side effects: receipt identity and strict specimen supply.
{

const rd=(researchRules,itemSupply)=>({researchRules,itemSupply,profiles:[],transformations:[],sourceItemIds:new Set(Object.keys(itemSupply)),meta:{mod:{version:'v.o2'},source:{metadataSha256:'fixture'}}});
const grant=(research,count=1)=>({exists:true,researchGrants:[{research,count}]});
const d=rd({SRC:{cost:5,getOneFree:['BONUS'],lookup:'LOOK'},BONUS:{cost:5,disables:['SRC']},LOOK:{cost:5},ZERO:{cost:0,dependencies:['BONUS']}},{A:grant('SRC'),B:grant('BONUS'),C:grant('LOOK'),D:grant('ZERO')});
const s=newForwardSession(d);
assert(s.append({type:'research',id:'SRC'}).ok);assert.equal(s.itemRewards().length,0);
assert(s.append({type:'freeResearch',source:'SRC',research:'BONUS'}).ok);
assert(!s.current().researched.has('SRC'));assert(s.current().disabled.has('SRC'));
assert.equal(s.itemRewards().length,2);
assert(s.itemRewards().some(x=>x.source==='SRC'));assert(s.itemRewards().some(x=>x.source==='BONUS'));
assert(!s.itemRewards().some(x=>x.source==='LOOK'||x.source==='ZERO'));
const reward=s.itemRewards().find(x=>x.source==='BONUS').step;
assert(s.append(reward).ok);assert.equal(s.current().items.B,1);assert(!s.append(reward).ok);s.undo();assert(s.itemRewards().some(x=>x.source==='BONUS'));
const d2=rd({SRC:{cost:5,getOneFree:['B1','B2'],sequentialGetOneFree:true},B1:{cost:5},B2:{cost:5}},{I:grant('SRC')});
const s2=newForwardSession(d2);assert(s2.append({type:'research',id:'SRC'}).ok);assert(s2.append({type:'freeResearch',source:'SRC',research:'B1'}).ok);
const first=s2.itemRewards()[0].step;assert.equal(first.receiptKey,'research:SRC');assert(s2.append(first).ok);
assert(s2.append({type:'repeatResearch',id:'SRC',assumeAvailability:true}).ok);assert.equal(s2.itemRewards().length,0);
assert(s2.append({type:'freeResearch',source:'SRC',research:'B2'}).ok);
const second=s2.itemRewards()[0].step;assert.equal(second.receiptKey,'research:SRC:run:2');assert(s2.append(second).ok);assert.equal(s2.current().items.I,2);assert(!s2.append(first).ok);
const d3=rd({SRC:{cost:5,repeatable:true},GOAL:{cost:5,needItem:true,neededItem:'I'}},{I:grant('SRC')});
const r=produceLogicalResearchRoute('GOAL',d3,{requireAcquiredSpecimens:true,maxAttempts:100,maxChoiceRetries:0});
assert.equal(r.kind,'conditional-replayed');assert.equal(externalSpecimenAssumptions(r.history).length,0);
assert(r.history.some(h=>h.step.type==='research'&&h.step.id==='SRC'));
assert(r.history.some(h=>h.step.type==='collectItemReward'&&h.step.source==='SRC'));
assert(!r.history.some(h=>h.trace.added.includes('SRC')));
const legacy=availableItemRewards(d2,[{step:{type:'research',id:'SRC'},trace:{added:['SRC']}}],{});
assert.equal(legacy[0].receiptKey,'research:SRC');
}

import {forwardCandidates} from '../public/research-v2/forward/forward-core.js';

import {makeForwardIndex} from '../public/research-v2/forward/forward-core.js';

// Event primary reward, event rerun and global trigger regressions.
{

 const script={script:'SCRIPT',mode:'weighted',executionOdds:100,firstMonth:0,lastMonth:12,monthWeights:[{month:0,weight:1,totalWeight:1}]};
 const event={event:'EV',choiceCount:1,scripts:[script]};
 const rules={SRC:{cost:0,requires:['LOCK'],getOneFree:['A','B'],sequentialGetOneFree:true,lookup:'LOOK'},A:{cost:5,dependencies:['LOCK']},B:{cost:5,dependencies:['LOCK']},LOOK:{cost:5,dependencies:['LOCK']},LOCK:{cost:5,dependencies:['LOCK']}};
 const grant=research=>({exists:true,researchGrants:[{research,count:1}]});
 const data={researchRules:rules,itemSupply:{I:grant('SRC'),J:grant('A'),K:grant('B'),L:grant('LOOK')},eventResearchSources:{SRC:[event]},profiles:[],transformations:[],meta:{source:{metadataSha256:'fixture'}}};
 const s=newForwardSession(data),step={type:'eventResearch',event:'EV',script:'SCRIPT',research:'SRC',assumeOutcome:true};
 assert(s.append(step).ok);assert.equal(s.itemRewards().length,0);
 assert(s.append({type:'freeResearch',source:'SRC',research:'A'}).ok);
 assert.deepEqual(s.itemRewards().map(x=>x.source),['SRC','A']);
 assert(!s.itemRewards().some(x=>x.source==='LOOK'));
 const first=s.itemRewards().find(x=>x.source==='SRC').step;assert(s.append(first).ok);assert.equal(s.current().items.I,1);assert(!s.append(first).ok);
 const current=forwardCandidates(makeForwardIndex(data),s.current()).find(x=>x.kind==='event'&&x.id==='SRC');
 assert(current&&current.eligibility.repeated);
 const route=produceLogicalResearchRoute('B',data,{newSession:()=>s,maxAttempts:100,maxChoiceRetries:0});
 assert.equal(route.kind,'conditional-replayed');assert(s.current().researched.has('B'));assert(route.history.some((h,i)=>i>1&&h.step.type==='eventResearch'&&h.step.research==='SRC'));
 const second=s.itemRewards().find(x=>x.source==='SRC').step;assert.notEqual(first.receiptKey,second.receiptKey);assert(s.append(second).ok);assert.equal(s.current().items.I,2);
 assert(!forwardCandidates(makeForwardIndex(data),s.current()).some(x=>x.kind==='event'&&x.id==='SRC'));assert(!s.append(step).ok);
 const once={...data,eventResearchSources:{SRC:[{...event,scripts:[{...script,mode:'oneTimeSequential'}]}]}};
 const t=newForwardSession(once);assert(t.append(step).ok);assert(t.append({type:'freeResearch',source:'SRC',research:'A'}).ok);assert(!t.append(step).ok);assert(!forwardCandidates(makeForwardIndex(once),t.current()).some(x=>x.kind==='event'&&x.id==='SRC'));
 const global={...data,eventResearchSources:{SRC:[{...event,scripts:[{...script,itemPositive:['REMOTE'],facilityPositive:['REMOTE_F']}]}]}};
 const w={...newForwardSession(global).current(),otherItems:{REMOTE:1},globalFacilities:new Set(['REMOTE_F'])};
 assert(forwardCandidates(makeForwardIndex(global),w).some(x=>x.kind==='event'&&x.id==='SRC'));
 const denied={...w,otherItems:{},globalFacilities:new Set()};assert(!forwardCandidates(makeForwardIndex(global),denied).some(x=>x.kind==='event'&&x.id==='SRC'));
 const noBonus={...data,researchRules:{...rules,SRC:{cost:5}},itemSupply:{I:grant('SRC')},eventResearchSources:{SRC:[event]}};
 const n=newForwardSession(noBonus);assert(n.append(step).ok);assert.equal(n.itemRewards().length,1);assert.equal(n.itemRewards()[0].source,'SRC');
}


// Repeated research events have independent fixed item receipts, but
// the same receipt and a one-time event cannot be replayed for extra stock.
{
 const script={script:'FIXED_EVENT_SCRIPT',mode:'weighted',executionOdds:100,firstMonth:0,lastMonth:12,monthWeights:[{month:0,weight:1,totalWeight:1}]};
 const source={event:'FIXED_EVENT',choiceCount:1,scripts:[script]};
 const d={researchRules:{SRC:{cost:5,getOneFree:['A','B'],sequentialGetOneFree:true},A:{cost:5},B:{cost:5}},
  eventResearchSources:{SRC:[source]},itemSupply:{SAMPLE:{exists:true,eventGrants:[{event:source.event,scriptIds:[script.script],grants:[{mode:'everyMulti',count:2}]}]}},
  profiles:[],transformations:[],meta:{source:{metadataSha256:'fixture'}}};
 const step={type:'eventResearch',event:source.event,script:script.script,research:'SRC',assumeOutcome:true};
 const s=newForwardSession(d);
 assert(s.append(step).ok);
 assert.equal(s.itemRewards().length,0);
 assert(s.append({type:'freeResearch',source:'SRC',research:'A'}).ok);
 const first=s.itemRewards()[0].step;
 assert.equal(first.receiptKey,'event:FIXED_EVENT');
 assert(s.append(first).ok);assert.equal(s.current().items.SAMPLE,2);
 assert(!s.append(first).ok);
 assert(s.append(step).ok);
 assert(s.append({type:'freeResearch',source:'SRC',research:'B'}).ok);
 const second=s.itemRewards()[0].step;
 assert.equal(second.receiptKey,'event:FIXED_EVENT:run:2');
 assert(s.append(second).ok);assert.equal(s.current().items.SAMPLE,4);
 assert(!s.append(second).ok);assert(!s.append(step).ok);
 s.undo();assert.equal(s.itemRewards()[0].step.receiptKey,second.receiptKey);
 const once={...d,eventResearchSources:{SRC:[{...source,scripts:[{...script,mode:'oneTimeSequential'}]}]}};
 const t=newForwardSession(once);assert(t.append(step).ok);assert(t.append({type:'freeResearch',source:'SRC',research:'A'}).ok);
 assert(t.append(t.itemRewards()[0].step).ok);assert(!t.append(step).ok);assert.equal(t.itemRewards().length,0);
}


// Continue an existing branch, including its mandatory free award.
{
 const d={researchRules:{SRC:{cost:5,getOneFree:['A','B'],sequentialGetOneFree:true},A:{cost:5},B:{cost:5},GOAL:{cost:5,dependencies:['A']},LOCK:{cost:5,requires:['LOCK']}},
  profiles:[],transformations:[],meta:{source:{rules:{fixture:'continue'}}}};
 const current=newForwardSession(d);
 assert(current.append({type:'research',id:'SRC'}).ok);
 assert(current.current().pendingFree);
 const original=current.exportRoute();
 const r=continueLogicalResearchRoute(current,d,'GOAL',{maxAttempts:100,maxChoiceRetries:0});
 assert(r.ok);assert.equal(r.prefixLength,1);assert.equal(r.appended,2);
 assert.equal(r.session.history()[1].step.type,'freeResearch');
 assert(r.session.current().researched.has('GOAL'));assert(!r.session.current().pendingFree);
 assert.deepEqual(current.exportRoute(),original);assert(current.current().pendingFree);
 const failed=continueLogicalResearchRoute(current,d,'LOCK',{maxAttempts:100,maxChoiceRetries:0});
 assert(!failed.ok);assert.deepEqual(current.exportRoute(),original);
 const already=continueLogicalResearchRoute(r.session,d,'GOAL',{maxAttempts:100,maxChoiceRetries:0});
 assert(already.ok);assert.equal(already.appended,0);
}


// An event eligibility checkpoint cannot invent earlier occurrences.
{
 const window={eventId:'E',mode:'oneTimeSequential',oneTimeEarlier:['PRE1','PRE2']};
 assert(!milestoneEventSequence({},window).ok);
 assert.deepEqual(milestoneEventSequence({generatedEvents:{PRE1:1}},window).missing,['PRE2']);
 assert(milestoneEventSequence({generatedEvents:{PRE1:1,PRE2:1}},window).ok);
 assert(!milestoneEventSequence({generatedEvents:{PRE1:1,PRE2:1,E:1}},window).ok);
 assert(milestoneEventSequence({generatedEvents:{E:1}},{mode:'weighted',eventId:'E'}).ok);
}


// A later event-only research requires real accepted preceding actions.
// Prior occurrence may include both a research event and a fixed-item event.
{
 const script=(id,extra={})=>({script:id,mode:'oneTimeSequential',executionOdds:100,firstMonth:0,lastMonth:12,...extra});
 const a=script('SA'),b=script('SB',{oneTimeEarlier:['EA']}),c=script('SC',{oneTimeEarlier:['EA','EB']});
 const d={researchRules:{R:{cost:5,requires:['R']},GOAL:{cost:5,requires:['GOAL']}},
  eventResearchSources:{R:[{event:'EA',choiceCount:1,scripts:[a]}],GOAL:[{event:'EC',choiceCount:1,scripts:[c]}]},
  itemSupply:{I:{exists:true,eventGrants:[{event:'EB',scriptIds:['SB'],scriptRoutes:[b],directResearchAwards:[],grants:[{mode:'every',count:1}]}]}},
  profiles:[],transformations:[],meta:{source:{rules:{fixture:'prior-events'}}}};
 assert.equal(indexedOccurrenceRoutes(d,'EB')[0].step.type,'eventItem');
 const result=produceLogicalResearchRoute('GOAL',d,{maxAttempts:100,maxChoiceRetries:0});
 assert.equal(result.kind,'conditional-replayed',result.reason);
 assert.deepEqual(result.history.filter(x=>['eventResearch','eventItem'].includes(x.step.type)).map(x=>x.step.event),['EA','EB','EC']);
 const group=produceLogicalResearchGroups([{ids:[],eventWindow:{...c,eventId:'EC'}}],d,{maxTotalAttempts:100,maxStageChoiceRetries:0});
 assert.equal(group.kind,'conditional-replayed',group.reason);
 assert.deepEqual(group.history.filter(x=>['eventResearch','eventItem'].includes(x.step.type)).map(x=>x.step.event),['EA','EB']);
 const missing=produceLogicalResearchRoute('GOAL',{...d,itemSupply:{}},{maxAttempts:100,maxChoiceRetries:0});
 assert.equal(missing.kind,'unresolved');
}


// One production batch yields all indexed fixed outputs. A co-product
// that was also an input is credited only after material consumption.
{
 const r={id:'R',quantity:2,cost:10,requires:[],requiresBaseFunc:[],requiredItems:{MAT:3}};
 const data={researchRules:{},profiles:[],transformations:[],meta:{source:{rules:{fixture:'coproduct'}}},
  itemSupply:{A:{exists:true,manufacture:[r]},B:{exists:true,manufacture:[{...r,quantity:3}]},
   MAT:{exists:true,manufacture:[{...r,quantity:1}]},RNG:{exists:true,randomManufacture:[{...r,weight:1,weightTotal:2}]}}};
 const session=newForwardSession(data);
 assert(session.append({type:'externalInputs',items:{MAT:6},functions:[],funds:25,assumption:true,reason:'fixture'}).ok);
 assert(session.append({type:'manufacture',item:'A',recipe:'R',count:2}).ok);
 assert.equal(session.current().items.A,4);assert.equal(session.current().items.B,6);
 assert.equal(session.current().items.MAT,2);assert.equal(session.current().items.RNG,undefined);
 assert.equal(session.current().funds,5);
 assert(!session.append({type:'manufacture',item:'B',recipe:'R',count:1}).ok);
 session.undo();assert.equal(session.current().items.MAT,6);assert.equal(session.current().funds,25);
 assert.equal(session.current().items.A,undefined);
 const bad={...data,itemSupply:{...data.itemSupply,B:{exists:true,manufacture:[{...r,cost:99}]}}};
 const t=newForwardSession(bad);
 assert(t.append({type:'externalInputs',items:{MAT:6},functions:[],funds:100,assumption:true,reason:'fixture'}).ok);
 assert(!t.append({type:'manufacture',item:'A',recipe:'R',count:1}).ok);
 assert.equal(t.current().items.MAT,6);assert.equal(t.current().funds,100);
}

// A prerequisite's manufacturing coproduct can satisfy the outer sample goal.
{
 const r={id:'R',quantity:1,cost:0,requires:[],requiresBaseFunc:[],requiredItems:{}};
 const d={researchRules:{PRE:{cost:5,needItem:true,neededItem:'P'},GOAL:{cost:5,needItem:true,neededItem:'T'}},profiles:[],transformations:[],meta:{source:{rules:{fixture:'coproduct-reuse'}}},itemSupply:{P:{exists:true,manufacture:[r]},T:{exists:true,manufacture:[r,{...r,id:'OUTER',requires:['PRE']}]}}};
 const result=produceLogicalResearchRoute('GOAL',d,{maxAttempts:100,maxChoiceRetries:0,requireAcquiredSpecimens:true});
 assert.equal(result.kind,'conditional-replayed',result.reason);
 assert.equal(result.history.filter(x=>x.step.type==='manufacture').length,1);
}

 
// Shared seed upgrade: resolve intermediate production on the live ledger,
// and credit only inventory still present after subsequent material use.
import {upgradeSeedSupply as upgradeManufactureSeed} from '../public/soldiers/modern/seed-supply-upgrade.js';
{
 const recipe=(id,requiredItems={},quantity=1)=>({id,quantity,cost:10,requires:[],requiresBaseFunc:[],requiredItems});
 const supply=manufacture=>({exists:true,manufacture});
 const ext=items=>({type:'externalInputs',items,functions:[],funds:0,assumption:true,reason:'fixture'});
 const goal={type:'research',id:'GOAL'};
 const d={researchRules:{GOAL:{cost:5,needItem:true,neededItem:'A'}},profiles:[],transformations:[],meta:{source:{rules:{fixture:'seed-multi-stage'}}},
  itemSupply:{M:{exists:true},I:supply([recipe('MAKE_I',{M:1})]),J:supply([recipe('MAKE_J',{I:1})]),A:supply([recipe('MAKE_A',{J:1})]),B:supply([recipe('MAKE_J',{I:1})])}};
 const upgrade=(steps,input,finite=()=>null)=>upgradeManufactureSeed(steps,input,'GOAL',newForwardSession,()=>null,finite);
 const result=upgrade([ext({M:1}),ext({A:1,B:1}),goal],d);
 assert(result);assert.equal(result.supplySubstitutions,2);
 assert.deepEqual(result.history.filter(x=>x.step.type==='manufacture').map(x=>x.step.recipe),['MAKE_I','MAKE_J','MAKE_A']);
 assert.deepEqual(replayLogicalResearchRoute(result.history.map(x=>x.step),d,{contextual:false}).history,result.history);
 const mixed={...d,itemSupply:{M:{exists:true},X:supply([recipe('MAKE_X',{M:1})]),A:supply([recipe('MAKE_A',{X:1})])}};
 const settled=upgrade([ext({M:1}),ext({X:1,A:1}),goal],mixed);
 assert(settled);assert.equal(settled.supplySubstitutions,1);
 assert(settled.history.some(x=>x.step.type==='externalInputs'&&x.step.items.X===1));
 const cyclic={...d,itemSupply:{X:supply([recipe('MAKE_X',{A:1})]),A:supply([recipe('MAKE_A',{X:1})])}};
 assert.equal(upgrade([ext({A:1}),goal],cyclic),null);
 assert.equal(upgrade([ext({A:1}),goal],cyclic,(_d,id)=>id==='A'),null);
 const alternative={...d,itemSupply:{M:{exists:true},I:supply([recipe('MAKE_I',{M:1})]),Z:{exists:true},
  A:supply([recipe('FAIL',{I:1,Z:1}),recipe('GOOD',{M:1})])}};
 const fallback=upgrade([ext({M:1}),ext({A:1}),goal],alternative);
 assert(fallback);assert.deepEqual(fallback.history.filter(x=>x.step.type==='manufacture').map(x=>x.step.recipe),['GOOD']);
}


// A seed with an assumed specimen now delegates missing manufacturing
// research to the same stock planner as the existing research detail.
// No new external specimen is permitted during the inserted research.
import {extendSeedStock as canonicalSeedStock} from '../public/soldiers/modern/logical-research-route.js';
{
 const recipe=(id,requires,requiredItems)=>({id,quantity:1,cost:10,requires,requiresBaseFunc:[],requiredItems});
 const ext=items=>({type:'externalInputs',items,functions:[],funds:0,assumption:true,reason:'fixture'});
 const goal={type:'research',id:'GOAL'};
 const d={researchRules:{PRE:{cost:5},GATE:{cost:5,dependencies:['PRE']},GOAL:{cost:5,needItem:true,neededItem:'A'}},profiles:[],transformations:[],meta:{source:{rules:{fixture:'canonical-gated-seed'}}},
  itemSupply:{M:{exists:true},I:{exists:true,manufacture:[recipe('MAKE_I',['GATE'],{M:1})]},A:{exists:true,manufacture:[recipe('MAKE_A',[],{I:1})]}}};
 const run=(steps,input)=>upgradeManufactureSeed(steps,input,'GOAL',newForwardSession,()=>null,()=>null,{acquireStock:(s,id,n,h)=>canonicalSeedStock(s,input,id,n,h)});
 const steps=[ext({M:1}),ext({A:1}),goal];
 const result=run(steps,d);
 assert(result);assert.equal(result.supplySubstitutions,1);assert.equal(result.supplyResearchExpansions,1);
 assert.deepEqual(result.history.filter(x=>x.step.type==='research').map(x=>x.step.id),['PRE','GATE','GOAL']);
 assert.deepEqual(result.history.filter(x=>x.step.type==='manufacture').map(x=>x.step.recipe),['MAKE_I','MAKE_A']);
 assert.deepEqual(result.history.filter(x=>x.step.type==='externalInputs'&&Object.keys(x.step.items).length).map(x=>x.step.items),[{M:1}]);
 assert.deepEqual(replayLogicalResearchRoute(result.history.map(x=>x.step),d,{contextual:false}).history,result.history);
 const unavailable={...d,researchRules:{...d.researchRules,GATE:{cost:5,needItem:true,neededItem:'NO_SOURCE'}},itemSupply:{...d.itemSupply,NO_SOURCE:{exists:true}}};
 assert.equal(run(steps,unavailable),null);
 const closed={...d,researchRules:{...d.researchRules,OLD:{cost:5},GATE:{cost:5,dependencies:['PRE'],disables:['OLD']}}};
 assert.equal(run([{type:'research',id:'OLD'},...steps],closed),null);
 const withFree={...d,researchRules:{...d.researchRules,PRE:{cost:5,getOneFree:['GIFT']},GIFT:{cost:5},GATE:{cost:5,dependencies:['PRE','GIFT']}}};
 const free=run(steps,withFree);assert(free);
 const at=free.history.findIndex(x=>x.step.type==='freeResearch'&&x.step.research==='GIFT');
 assert(at>=0&&at<free.history.findIndex(x=>x.step.id==='GATE'));
}


// A stored seed can retain exact reward occurrences while replacing a
// separate speculative specimen with manufacturing on the same ledger.
import {createSeedReceiptLedger as seedReceiptLedger} from '../public/soldiers/modern/seed-supply-upgrade.js';
{
 const ext=items=>({type:'externalInputs',items,functions:[],funds:0,assumption:true,reason:'fixture'});
 const lab=id=>({type:'research',id});
 const recipe={id:'MAKE_A',quantity:1,cost:10,requires:[],requiresBaseFunc:[],requiredItems:{M:1}};
 const d={researchRules:{R:{cost:5},GOAL:{cost:5,dependencies:['R'],needItem:true,neededItem:'A'}},
  profiles:[],transformations:[],meta:{source:{rules:{fixture:'seed-receipt-preservation'}}},
  itemSupply:{M:{exists:true},A:{exists:true,manufacture:[recipe]},X:{exists:true,researchGrants:[{research:'R',count:1}]}}};
 const before=newForwardSession(d);
 assert(before.append(ext({M:1})).ok);assert(before.append(ext({A:1})).ok);assert(before.append(lab('R')).ok);
 const reward=before.itemRewards()[0].step;
 assert(before.append(reward).ok);assert(before.append(lab('GOAL')).ok);
 const steps=before.history().map(x=>x.step),original=JSON.stringify(steps);
 const result=upgradeManufactureSeed(steps,d,'GOAL',newForwardSession,()=>null,()=>null);
 assert(result);assert.equal(result.supplySubstitutions,1);
 const at=result.history.findIndex(x=>x.step.id==='R');
 const row=result.history.find(x=>x.step.type==='collectItemReward').step;
 assert.notEqual(at,reward.sourceIndex);assert.equal(row.sourceIndex,at);
 assert.equal(row.source,reward.source);assert.equal(row.receiptKey,reward.receiptKey);
 assert.equal(JSON.stringify(steps),original);
 const replay=replayLogicalResearchRoute(result.history.map(x=>x.step),d,{contextual:false});
 assert.equal(replay.kind,'conditional-replayed',replay.reason);assert.deepEqual(replay.history,result.history);
 // The earlier replacement cannot take a receipt reserved by a later
 // original action, even if it would satisfy a currently missing item.
 const ledgerSession=newForwardSession(d),ledger=seedReceiptLedger([lab('R'),{...reward,sourceIndex:0}],ledgerSession);
 assert(ledger);assert(ledger.appendOriginal(lab('R'),0));assert.equal(ledger.guarded.itemRewards().length,0);
 assert(!ledger.guarded.append({...reward,sourceIndex:0}).ok);
 assert(ledger.appendOriginal({...reward,sourceIndex:0},1));
 assert.equal(ledgerSession.current().items.X,1);
 assert.equal(seedReceiptLedger([lab('R'),{...reward,sourceIndex:1}],newForwardSession(d)),null);
}


// A lab required by a manufactured specimen may already have been moved
// earlier by the shared stock planner. Do not run the same lab twice.
import {plainMovableResearch as seedMovableResearch} from '../public/soldiers/modern/logical-research-route.js';
{
 const ext=items=>({type:'externalInputs',items,functions:[],funds:0,assumption:true,reason:'fixture'});
 const lab=id=>({type:'research',id});
 const d={researchRules:{GATE:{cost:5},GOAL:{cost:5,dependencies:['GATE'],needItem:true,neededItem:'A'}},
  profiles:[],transformations:[],meta:{source:{rules:{fixture:'seed-reuse-lab'}}},
  itemSupply:{A:{exists:true,manufacture:[{id:'MAKE_A',quantity:1,cost:0,requires:['GATE'],requiresBaseFunc:[],requiredItems:{}}]},
   X:{exists:true,researchGrants:[{research:'GATE',count:1}]}}};
 const original=newForwardSession(d);
 assert(original.append(ext({A:1})).ok);assert(original.append(lab('GATE')).ok);
 const reward=original.itemRewards()[0].step;assert(original.append(reward).ok);assert(original.append(lab('GOAL')).ok);
 const steps=original.history().map(x=>x.step);
 const run=(input,actions)=>upgradeManufactureSeed(actions,input,'GOAL',newForwardSession,()=>null,()=>null,{
  acquireStock:(s,id,n,h)=>canonicalSeedStock(s,input,id,n,h),canReuseResearch:step=>seedMovableResearch(step,input.researchRules)});
 const result=run(d,steps);assert(result);assert.equal(result.supplySubstitutions,1);
 assert.equal(result.reusedResearchCompletions,1);
 const rows=result.history.map(x=>x.step);
 assert.equal(rows.filter(x=>x.type==='research'&&x.id==='GATE').length,1);
 const gate=rows.findIndex(x=>x.type==='research'&&x.id==='GATE');
 assert(gate<rows.findIndex(x=>x.type==='manufacture'));
 const receipt=rows.find(x=>x.type==='collectItemReward');assert.equal(receipt.sourceIndex,gate);
 assert.equal(receipt.source,'GATE');assert.equal(rows.filter(x=>x.type==='collectItemReward').length,1);
 assert.deepEqual(replayLogicalResearchRoute(rows,d,{contextual:false}).history,result.history);
 assert.equal(seedMovableResearch(lab('GATE'),{GATE:{cost:5,repeatable:true}}),false);
 assert.equal(seedMovableResearch(lab('GATE'),{GATE:{cost:5,getOneFree:['GIFT']}}),false);
}


// A locally successful manufacture is not a valid seed extension if it
// closes a previously active research. Retry the exact same prefix with
// the alternative recipe; never commit the incompatible candidate.
{
 const recipe=(id,requires)=>({id,quantity:1,cost:0,requires,requiresBaseFunc:[],requiredItems:{}});
 const d={researchRules:{OLD:{cost:5},BAD:{cost:5,disables:['OLD']},GOOD:{cost:5}},
  profiles:[],transformations:[],meta:{source:{rules:{fixture:'seed-branch-retry'}}},
  itemSupply:{A:{exists:true,manufacture:[recipe('BAD_RECIPE',['BAD']),recipe('GOOD_RECIPE',['GOOD'])]}}};
 const s=newForwardSession(d);assert(s.append({type:'research',id:'OLD'}).ok);
 const result=canonicalSeedStock(s,d,'A',1);
 assert.equal(result.kind,'conditional-replayed',result.reason);
 assert(result.choiceRetry?.selectedAlternative);
 assert(s.current().researched.has('OLD'));assert(!s.current().disabled.has('OLD'));
 assert(!s.current().researched.has('BAD'));
 assert(s.history().some(x=>x.step.recipe==='GOOD_RECIPE'));
 assert.deepEqual(replayLogicalResearchRoute(s.history().map(x=>x.step),d,{contextual:false}).history,result.history);
 const blocked={...d,itemSupply:{A:{exists:true,manufacture:[recipe('BAD_RECIPE',['BAD'])]}}};
 const t=newForwardSession(blocked);assert(t.append({type:'research',id:'OLD'}).ok);
 const before=t.exportRoute();const failure=canonicalSeedStock(t,blocked,'A',1);
 assert.equal(failure.kind,'unresolved');assert.deepEqual(t.exportRoute(),before);
 const premature={...d,researchRules:{NEXT:{cost:5},GOOD:{cost:5}},itemSupply:{A:{exists:true,manufacture:[recipe('EARLY',['NEXT']),recipe('SAFE',['GOOD'])]}}};
 const u=newForwardSession(premature);
 const alternate=canonicalSeedStock(u,premature,'A',1,{keepUndiscovered:['NEXT']});
 assert.equal(alternate.kind,'conditional-replayed',alternate.reason);
 assert(!u.current().researched.has('NEXT'));assert(u.history().some(x=>x.step.recipe==='SAFE'));
}


// A temporary closure is legal only if the original active research is
// actually restored and the stock goal still holds on the same ledger.
{
 const lab=id=>({type:'research',id});
 const recipe={id:'MAKE_A',quantity:1,cost:0,requires:['CLOSE'],requiresBaseFunc:[],requiredItems:{}};
 const d={researchRules:{OLD:{cost:5},CLOSE:{cost:5,disables:['OLD']},
   RESTORE:{cost:5,dependencies:['CLOSE'],reenables:['OLD']}},
  profiles:[],transformations:[],meta:{source:{rules:{fixture:'seed-stock-reactivation'}}},
  itemSupply:{A:{exists:true,manufacture:[recipe]}}};
 const run=input=>{const s=newForwardSession(input);assert(s.append(lab('OLD')).ok);
  const original=s.exportRoute();const result=canonicalSeedStock(s,input,'A',1);return {s,original,result};};
 const {s,result}=run(d);
 assert.equal(result.kind,'conditional-replayed',result.reason);
 assert(s.current().researched.has('OLD'));assert(!s.current().disabled.has('OLD'));
 assert.equal(s.current().items.A,1);
 const rows=s.history().map(x=>x.step);
 assert.deepEqual(rows.filter(x=>x.type==='research').map(x=>x.id),['OLD','CLOSE','RESTORE','OLD']);
 assert(rows.findIndex(x=>x.type==='manufacture')<rows.findIndex(x=>x.id==='RESTORE'));
 assert.deepEqual(replayLogicalResearchRoute(rows,d,{contextual:false}).history,result.history);
 const consumption={...d,researchRules:{...d.researchRules,RESTORE:{...d.researchRules.RESTORE,needItem:true,neededItem:'A',destroyItem:true}}};
 const c=run(consumption);
 assert.equal(c.result.kind,'conditional-replayed',c.result.reason);assert.equal(c.s.current().items.A,1);
 assert.equal(c.s.history().filter(x=>x.step.type==='manufacture').length,2);
 const impossible={...d,researchRules:{OLD:{cost:5},CLOSE:{cost:5,disables:['OLD']}}};
 const bad=run(impossible);assert.equal(bad.result.kind,'unresolved');
 assert.deepEqual(bad.s.exportRoute(),bad.original);
 const reserved=run({...d,researchRules:{...d.researchRules,RESTORE:{...d.researchRules.RESTORE,needItem:true,neededItem:'MISSING'}},
  itemSupply:{...d.itemSupply,MISSING:{exists:true}}});
 assert.equal(reserved.result.kind,'unresolved');assert.deepEqual(reserved.s.exportRoute(),reserved.original);
}


// Keep the same completion effects while trimming only replay-proven
// surplus inputs of an existing single-target display route.
import {compactSeedResources as compactResourceFixture} from '../public/soldiers/modern/seed-supply-upgrade.js';
{
 const ext=(items,funds=0,extra={})=>({type:'externalInputs',items,functions:[],funds,assumption:true,reason:'fixture',...extra});
 const lab=id=>({type:'research',id});
 const d={researchRules:{GOAL:{cost:5,needItem:true,neededItem:'A',destroyItem:true},R:{cost:5}},
  profiles:[],transformations:[],meta:{source:{rules:{fixture:'seed-resource-compaction'}}},
  itemSupply:{M:{exists:true},X:{exists:true},A:{exists:true,manufacture:[{id:'MAKE_A',quantity:1,cost:10,requires:[],requiresBaseFunc:[],requiredItems:{M:1}}]},
   REWARD:{exists:true,researchGrants:[{research:'R',count:1}]}}};
 const make=actions=>replayLogicalResearchRoute(actions,d,{contextual:false});
 const base=make([ext({M:3},50),{type:'manufacture',item:'A',recipe:'MAKE_A',count:1},lab('GOAL')]);
 assert.equal(base.kind,'conditional-replayed',base.reason);
 const result=compactResourceFixture(base,d,newForwardSession);
 assert.equal(result.resourceCompaction.removedUnits,2);assert.equal(result.resourceCompaction.fundsReduced,40);
 assert.deepEqual(result.history[0].step.items,{M:1});assert.equal(result.history[0].step.funds,10);
 assert.deepEqual(make(result.history.map(x=>x.step)).history,result.history);
 const s=newForwardSession(d);assert(s.append(ext({X:1},5)).ok);assert(s.append(lab('R')).ok);
 assert(s.append(s.itemRewards()[0].step).ok);
 const receipt=make(s.history().map(x=>x.step)),trimmed=compactResourceFixture(receipt,d,newForwardSession);
 assert.equal(trimmed.resourceCompaction.removedSteps,1);assert.equal(trimmed.history[1].step.sourceIndex,0);
 assert.equal(trimmed.history[1].step.receiptKey,receipt.history[2].step.receiptKey);
 assert.deepEqual(make(trimmed.history.map(x=>x.step)).history,trimmed.history);
 const keep={...d,researchRules:{R:{cost:5,needItem:true,neededItem:'X',returnsItem:true}}};
 const sample=replayLogicalResearchRoute([ext({X:1}),lab('R')],keep,{contextual:false});
 assert.equal(sample.kind,'conditional-replayed',sample.reason);
 assert.strictEqual(compactResourceFixture(sample,keep,newForwardSession),sample);
 assert.strictEqual(compactResourceFixture(base,d,newForwardSession,{maxTrials:0}),base);
}


// Reduce fixed batch and purchase quantities in the existing shared route;
// all indexed coproducts and the original research effects remain required.
{
 const ext=(items,funds)=>({type:'externalInputs',items,functions:[],funds,assumption:true,reason:'fixture'});
 const lab=id=>({type:'research',id});
 const recipe={id:'MAKE_AB',quantity:2,cost:10,requires:[],requiresBaseFunc:[],requiredItems:{M:1}};
 const d={researchRules:{GOAL:{cost:5,needItem:true,neededItem:'A',destroyItem:true},USE_B:{cost:5,needItem:true,neededItem:'B',destroyItem:true}},
  profiles:[],transformations:[],meta:{source:{rules:{fixture:'seed-batch-compaction'}}},
  itemSupply:{M:{exists:true},A:{exists:true,manufacture:[recipe]},B:{exists:true,manufacture:[{...recipe,quantity:1}]}}};
 const make=(steps,input=d)=>replayLogicalResearchRoute(steps,input,{contextual:false});
 const steps=[ext({M:4},40),{type:'manufacture',item:'A',recipe:'MAKE_AB',count:4},lab('GOAL'),lab('USE_B')];
 const baseline=make(steps);assert.equal(baseline.kind,'conditional-replayed',baseline.reason);
 const result=compactResourceFixture(baseline,d,newForwardSession);
 assert.equal(result.resourceCompaction.manufactureBatchesReduced,3);
 assert.equal(result.resourceCompaction.indexedCostAvoided,30);
 assert.equal(result.resourceCompaction.removedUnits,3);assert.equal(result.resourceCompaction.fundsReduced,30);
 assert.equal(result.history[1].step.count,1);assert.deepEqual(result.history[0].step.items,{M:1});
 assert.deepEqual(make(result.history.map(x=>x.step)).history,result.history);
 // Additional consuming labs require more than one coproduct batch.
 const more={...d,researchRules:{...d.researchRules,USE_B2:{...d.researchRules.USE_B},USE_B3:{...d.researchRules.USE_B}}};
 const retained=compactResourceFixture(make([...steps,lab('USE_B2'),lab('USE_B3')],more),more,newForwardSession);
 assert.equal(retained.history[1].step.count,3);assert.equal(retained.resourceCompaction.manufactureBatchesReduced,1);
 const shop={...d,researchRules:{GOAL:{cost:5,needItem:true,neededItem:'A',returnsItem:true}},
  itemSupply:{A:{exists:true,buyCost:10}}};
 const purchased=make([ext({},50),{type:'purchaseSpecimen',item:'A',count:5,assumeAvailability:true},lab('GOAL')],shop);
 assert.equal(purchased.kind,'conditional-replayed',purchased.reason);
 const trim=compactResourceFixture(purchased,shop,newForwardSession);
 assert.equal(trim.history[1].step.count,1);assert.equal(trim.resourceCompaction.purchaseUnitsReduced,4);
 assert.equal(trim.resourceCompaction.fundsReduced,40);assert.deepEqual(make(trim.history.map(x=>x.step),shop).history,trim.history);
 assert.strictEqual(compactResourceFixture(baseline,d,newForwardSession,{maxTrials:0}),baseline);
}
