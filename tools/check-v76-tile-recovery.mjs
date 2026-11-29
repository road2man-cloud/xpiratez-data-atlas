import assert from 'node:assert/strict';
import fs from 'node:fs';
import {decodeSpecialTiles} from './atlas-v76-tile-recovery.mjs';
import {tileRecoveryActions,applyTileRecovery} from '../public/soldiers/modern/campaign-start-tile-recovery-v1.js';
const graph=JSON.parse(fs.readFileSync(process.argv[2]||'campaign-forward-tree-v39-herbalist-medical-stock.json'));
const evidence=graph.tileRecoveryEvidence,r=evidence.route;
assert.equal(evidence.schema,'ATLAS_CONDITIONAL_SPECIAL_TILE_RECOVERY_V1');
assert.equal(r.specialType,67);assert.equal(r.tiles.length,18);
assert.ok(r.tiles.every(x=>x.dataset==='ISLANDURBAN2'&&x.record===47&&x.tileId===117));
const mock=Buffer.alloc(124);mock[62+59]=67;
const synthetic=Buffer.from([1,1,1,0,0,0,1,0]);
assert.deepEqual(decodeSpecialTiles(synthetic,[{id:'TEST',bytes:mock}],67).hits,
 [{x:0,y:0,z:0,part:3,tileId:1,dataset:'TEST',record:1}]);
assert.throws(()=>decodeSpecialTiles(Buffer.from([1,1,1,0,0,0,2]),[{id:'TEST',bytes:mock}],67));
assert.throws(()=>decodeSpecialTiles(Buffer.from([1,1,1,0]),[{id:'TEST',bytes:mock}],67));
const data={campaignAssets:{sourceFingerprint:evidence.sourceFingerprint,tileRecoveryEvidence:evidence}};
const world={sourceFingerprint:evidence.sourceFingerprint,month:5,difficulty:1,researched:new Set(r.researchRequired),disabled:new Set(),items:{}};
const [a]=tileRecoveryActions(world,data);
assert.equal(a.count,18);
for(const bad of [{...a,count:19},{...a,block:'FAKE'},{...a,assumeTilesSurvive:false},{...a,encounterOrdinal:2}]){
 const res=applyTileRecovery(world,bad,data);assert.equal(res.ok,false);assert.equal(res.world,world);
}
assert.equal(tileRecoveryActions({...world,month:6},data).length,0);
assert.equal(tileRecoveryActions({...world,difficulty:0},data).length,0);
assert.equal(tileRecoveryActions({...world,sourceFingerprint:'bad'},data).length,0);
assert.equal(tileRecoveryActions({...world,pendingFree:{}},data).length,0);
assert.equal(tileRecoveryActions({...world,disabled:new Set([r.researchRequired[0]])},data).length,0);
assert.equal(tileRecoveryActions({...world,completedMissions:new Set([r.mission])},data).length,0);
assert.equal(tileRecoveryActions({...world,conditionalMapEncounterCounts:{[r.mission]:1}},data).length,0);
const result=applyTileRecovery(world,a,data);
assert.equal(result.ok,true);assert.equal(result.assumed,true);
assert.deepEqual(result.world.items,{STR_COCONUT:18});assert.deepEqual(world.items,{});
assert.equal(tileRecoveryActions(result.world,data).length,0);
assert.equal(result.world.completedMissions,undefined);
const edges=graph.edges.filter(e=>e.from>=471);
const batches=edges.filter(e=>e.action.type==='manufactureBundle'&&e.action.recipe==='STR_MEDI_KIT');
assert.equal(batches.length,10);
for(const [i,e] of batches.entries()){
 assert.equal(e.action.batchOrdinal??1,i+1);
 assert.deepEqual(e.itemDelta,{STR_COCONUT:-1,STR_MEDI_KIT:1});
 assert.equal(e.manufactureHoursDelta,420);
}
const last=graph.nodes.at(-1);assert.equal(last.id,484);
assert.ok(last.completed.includes('STR_MEDI_KIT')&&last.completed.includes('STR_COCONUT'));
assert.deepEqual(graph.herbalistStates[last.id].items,{STR_SECTOWEED:7});
console.log('V76 binary tile parser, conditional recovery, bounds and ten manufacturing batches OK');
