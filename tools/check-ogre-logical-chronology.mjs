import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {prepareForwardData,produceLogicalResearchRoute,produceLogicalResearchGroups,replayLogicalResearchRoute,repairLogicalResearchRoute,researchTimelineRows,researchOrderCandidates} from '../public/soldiers/modern/logical-research-route.js';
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

// All simultaneous gate orders are considered up to an explicit bound.
// Three-gate cases must include the middle permutations, not only input/reverse.
const {orders:allThree,truncated:threeTruncated}=researchOrderCandidates(['A','B','C'],{limit:6});
assert.equal(allThree.length,6);
assert.equal(threeTruncated,false);
assert.equal(new Set(allThree.map(x=>x.join('|'))).size,6);
assert(allThree.some(x=>x.join('|')==='B|A|C'));
assert(allThree.some(x=>x.join('|')==='C|A|B'));
const cappedThree=researchOrderCandidates(['A','B','C'],{limit:2});
assert.equal(cappedThree.orders.length,2);
assert.equal(cappedThree.truncated,true);
assert.equal(cappedThree.totalOrdersAtLeast,3);
const deduped=researchOrderCandidates(['A','A','B'],{limit:4});
assert.deepEqual(deduped.orders,[['A','B'],['B','A']]);
assert.equal(deduped.truncated,false);
const emptyOrders=researchOrderCandidates([]);
assert.deepEqual(emptyOrders.orders,[[]]);
assert.equal(emptyOrders.truncated,false);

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
