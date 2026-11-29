import assert from 'node:assert/strict';
import fs from 'node:fs';
import {huntRecoveryActions,applyHuntRecovery} from '../public/soldiers/modern/campaign-start-hunt-recovery-v1.js';
const graph=JSON.parse(fs.readFileSync(process.argv[2]||'campaign-forward-tree-v37-herbalist-corpse-recovery.json'));
const e=graph.huntRecoveryEvidence;
assert.equal(e.schema,'ATLAS_CONDITIONAL_HUNT_RECOVERY_V1');
const data={campaignAssets:{sourceFingerprint:e.sourceFingerprint,huntRecoveryEvidence:e}};
const world={sourceFingerprint:e.sourceFingerprint,month:5,difficulty:1,researched:new Set(['STR_MONSTER_HUNT','STR_SKINNING','STR_FIREFOX_TRANSPORT']),disabled:new Set(),items:{}};
const blood='STR_LOC_MONSTER_HUNT_BLOOD_DOG',shambler='STR_LOC_MONSTER_HUNT_SHAMBLER';
const select=(w,k)=>huntRecoveryActions(w,data).find(a=>a.deployment===k);
const b=select(world,blood);
assert.equal(b.count,2);
for(const bad of [{...b,count:3},{...b,assumeVictory:false},{...b,encounterOrdinal:2},{...b,craft:'FAKE'},{...b,unexpected:true}]){
 const r=applyHuntRecovery(world,bad,data);assert.equal(r.ok,false);assert.equal(r.world,world);
}
assert.equal(huntRecoveryActions({...world,month:6},data).length,0);
assert.equal(huntRecoveryActions({...world,difficulty:0},data).length,0);
assert.equal(huntRecoveryActions({...world,sourceFingerprint:'wrong'},data).length,0);
assert.equal(huntRecoveryActions({...world,researched:new Set(['STR_SKINNING'])},data).length,0);
assert.equal(huntRecoveryActions({...world,pendingFree:{}},data).length,0);
const r=applyHuntRecovery(world,b,data);assert.equal(r.ok,true);assert.equal(r.assumed,true);assert.equal(r.world.items.STR_BLOOD_DOG_CORPSE,2);assert.deepEqual(world.items,{});assert.equal(select(r.world,blood),undefined);
const s1=applyHuntRecovery(r.world,select(r.world,shambler),data);assert.equal(s1.world.items.STR_SHAMBLER_CORPSE,1);
const next=select(s1.world,shambler);assert.equal(next.encounterOrdinal,2);
const s2=applyHuntRecovery(s1.world,next,data);assert.equal(s2.world.items.STR_SHAMBLER_CORPSE,2);assert.equal(select(s2.world,shambler),undefined);
assert.equal(applyHuntRecovery(s2.world,next,data).ok,false);
assert.equal(s2.world.completedMissions,undefined);
console.log('V74 conditional recovery gate: quantity, occurrence bounds, prerequisites, evidence, immutability and no false mission marker OK');
