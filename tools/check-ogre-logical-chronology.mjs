import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {prepareForwardData,produceLogicalResearchRoute,produceLogicalResearchGroups,replayLogicalResearchRoute,researchTimelineRows} from '../public/soldiers/modern/logical-research-route.js';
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

const group=produceLogicalResearchGroups([{label:'Ogre hiring',ids:[goal]},{label:'Ogre worker research',ids:['STR_OGRE_WORKERS']}],data);
assert.equal(group.stages[0].status,'ready');
assert(group.history.some(x=>x.trace.added.includes(goal)));
assert(replayLogicalResearchRoute(group.history.map(x=>x.step),data).kind==='conditional-replayed');
const failedGroup=produceLogicalResearchGroups([{label:'blocked',ids:['STR_UNAVAILABLE']},{label:'later',ids:[goal]}],data);
assert.equal(failedGroup.kind,'unresolved');assert.equal(failedGroup.stages[1].status,'unprocessed');assert.equal(failedGroup.history.length,0);
