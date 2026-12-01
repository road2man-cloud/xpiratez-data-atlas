import assert from 'node:assert/strict';
import {mergeLegacyEventReplay,legacyEventReplayScript} from '../public/research/legacy-event-replay.js';
import {indexedFiniteSupply} from '../public/soldiers/modern/specimen-supply.js';
import {produceLogicalResearchRoute} from '../public/soldiers/modern/logical-research-route.js';
const data={meta:{mod:{version:'v.o1.1.1'},source:{metadataSha256:'fixture'}},researchRules:{R:{cost:5,requires:['R']},PRE:{cost:5}},
 sourceItemIds:new Set(['I']),profiles:[],transformations:[],itemSupply:{}};
const detail={id:'E',raw:{name:'E',researchList:['R'],everyItemList:['I'],everyMultiItemList:{I:2}},
 scripts:[{id:'S',conditions:{firstMonth:2,lastMonth:5},triggerMaps:{researchTriggers:[{id:'PRE',value:true}]},
 eventWeights:[{bucket:'0',entries:[{eventId:'E',weight:1}]},{bucket:'2',entries:[{eventId:'E',weight:2}]}]}]};
const merged=mergeLegacyEventReplay(data,[detail]);
assert.equal(merged.eventResearchSources.R[0].scripts[0].script,'S');
assert.deepEqual(merged.eventResearchSources.R[0].scripts[0].researchPositive,['PRE']);
assert.equal(merged.itemSupply.I.eventGrants[0].grants[0].count,3);
assert.equal(indexedFiniteSupply(merged,'I'),null);
assert.equal(data.itemSupply.I,undefined);
assert.equal(legacyEventReplayScript(data,{...detail,scripts:[{...detail.scripts[0],triggerMaps:{counterTriggers:[{id:'X',value:1}]}}]},0),null);
assert.throws(()=>mergeLegacyEventReplay(data,[detail,detail]),/원본 불일치/);
assert.throws(()=>mergeLegacyEventReplay({...data,meta:{mod:{version:'v.o2'}}},[detail]),/출처 불일치/);
const result=produceLogicalResearchRoute('R',merged,{maxAttempts:100,maxChoiceRetries:0});
assert.equal(result.kind,'conditional-replayed',result.reason);
assert(result.history.some(x=>x.step.type==='advanceMonth'&&x.step.month===2));
assert(result.history.some(x=>x.step.type==='eventResearch'&&x.step.event==='E'));
console.log('PASS version-isolated event projection and shared replay');
