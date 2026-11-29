import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {academyRecoveryActions,applyAcademyRecovery} from '../public/soldiers/modern/campaign-start-academy-recovery-v1.js';
const b=fs.readFileSync(process.argv[2]||'campaign-forward-tree-v40-herbalist-ready.json'),g=JSON.parse(b);
const c=JSON.parse(fs.readFileSync(process.argv[3]||'campaign-career-v77-herbalist-growth.json'));
const e=g.academyRecoveryEvidence,r=e.route;
assert.equal(e.schema,'ATLAS_CONDITIONAL_ACADEMY_RECOVERY_V1');
assert.equal(r.tiles.length,8);
const data={campaignAssets:{sourceFingerprint:e.sourceFingerprint,academyRecoveryEvidence:e}};
const w={sourceFingerprint:e.sourceFingerprint,month:5,difficulty:1,researched:new Set(r.researchRequired),disabled:new Set(),activeResearch:new Set(),items:{},baseLayout:[{id:'STR_JAIL',complete:true}]};
const [a]=academyRecoveryActions(w,data);assert.ok(a);
for(const bad of [{...a,assumeLiveCapture:false},{...a,assumeTilesSurvive:false},{...a,race:'STR_ZOMBIE'},{...a,encounterOrdinal:2},{...a,count:2}]){const v=applyAcademyRecovery(w,bad,data);assert.equal(v.ok,false);assert.equal(v.world,w);}
assert.equal(academyRecoveryActions({...w,baseLayout:[]},data).length,0);
assert.equal(academyRecoveryActions({...w,items:{[r.medic]:15}},data).length,0);
assert.equal(academyRecoveryActions({...w,activeResearch:new Set(['X'])},data).length,0);
assert.equal(academyRecoveryActions({...w,month:6},data).length,0);
assert.equal(academyRecoveryActions({...w,sourceFingerprint:'wrong'},data).length,0);
const v=applyAcademyRecovery(w,a,data);assert.equal(v.ok,true);assert.equal(v.assumed,true);assert.deepEqual(v.world.items,{STR_SECTOID_MEDIC:1,STR_SECTOWEED:8});assert.deepEqual(w.items,{});assert.equal(academyRecoveryActions(v.world,data).length,0);assert.equal(v.world.completedMissions,undefined);
assert.deepEqual(g.herbalistReadyStates,[489]);assert.equal(g.summary.rejectedActions,0);
const n=g.nodes[489];for(const id of ['STR_SECTOID_MEDIC','STR_HEALER_PLUS','STR_PHARMACOLOGY','STR_HERBALIST_TRAINING'])assert.ok(n.completed.includes(id)&&!n.disabled.includes(id));
assert.equal(c.graphSha256,createHash('sha256').update(b).digest('hex'));
const h=c.results.filter(x=>x.body==='STR_SOLDIER_NEKOMIMI_H');
assert.equal(h.length,4);
for(const x of h){
 assert.equal(x.targetState,489);assert.equal(x.prefixLength,192);assert.equal(x.totalCost,92000);
 assert.equal(x.gameCertified,false);assert.deepEqual(x.trainingIds,['STR_HERBALIST_TRAINING']);
 const t=x.trainingResults[0];assert.equal(t.recoveryTime,31);
 assert.deepEqual(t.itemDelta,{STR_APPLE:-10,STR_MEDI_KIT:-10,STR_SECTOWEED:-10});
 assert.deepEqual(t.materialReceipt,{STR_APPLE:{required:10,before:20,after:10,delta:-10},STR_MEDI_KIT:{required:10,before:10,after:0,delta:-10},STR_SECTOWEED:{required:10,before:11,after:1,delta:-10}});
}
assert.equal(new Set(h.map(x=>x.finalStateHash)).size,2);
console.log('V77: atomic capture/tile recovery, containment, ready state, four conditional herbalist replays and exact material consumption OK');
