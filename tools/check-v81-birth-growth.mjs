import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {applyConditionalBirth} from '../public/soldiers/modern/campaign-start-birth-v1.js';
const source='campaign-career-v81-herbalist-birth-growth.json';
const bytes=fs.readFileSync(source,'utf8').replace(/\r\n/g,'\n'),d=JSON.parse(bytes);
const p=JSON.parse(fs.readFileSync('public/soldiers/modern/herbalist-birth-v81.json'));
const old=JSON.parse(fs.readFileSync('campaign-career-v78-herbalist-comparison.json'));
const e=d.birthEvidence;
assert.equal(p.sourceSha256,createHash('sha256').update(bytes).digest('hex'));
assert.equal(d.prefixTrace.length,192);
assert.equal(d.prefixTraceSha256,createHash('sha256').update(JSON.stringify(d.prefixTrace)).digest('hex'));
assert.equal(d.summary.visited,1695);
assert.equal(d.rows.length,1354);
assert.equal(d.groups.length,139);
assert.equal(d.summary.duplicateStates,714);
assert.equal(d.summary.noOpGrowth,975);
assert.equal(d.summary.failedTransitions,65);
assert.equal(d.summary.maxMana,96);
assert.deepEqual(e.vectors.mid,{tu:82,stamina:85,health:30,bravery:60,reactions:85,firing:62,throwing:50,strength:22,psiStrength:60,psiSkill:0,melee:75,mana:35});
assert.equal(e.max.psiSkill,10);
assert.equal(e.vectors.max.psiSkill,0);
const key=g=>JSON.stringify([g.rank,g.growthCount,g.cost,g.recoveryDays,g.raw,g.bonus,g.stats]);
assert.deepEqual(new Set(d.groups.filter(g=>g.birthBand==='min').map(key)),new Set(old.groups.map(key)));
assert.deepEqual(new Set(d.rows.filter(r=>r.birthBand==='min').map(r=>r.finalStateHash)),new Set(old.rows.map(r=>r.finalStateHash)));
assert.equal(d.rows.filter(r=>r.growthCount===2).length,0);
for(const [band,n] of [['min',310],['mid',522],['max',522]])assert.equal(d.rows.filter(r=>r.birthBand===band).length,n);
const seen=new Set();
for(const g of d.groups){
 assert.ok(g.rowIds.includes(g.representative));
 for(const id of g.rowIds){assert.ok(!seen.has(id));seen.add(id);}
 const q=p.groups.find(q=>q.id===g.id);assert.equal(q.routeCount,g.rowIds.length);assert.deepEqual(q.stats,g.stats);
}
assert.equal(seen.size,d.rows.length);
for(const r of d.rows){
 assert.equal(r.body,'STR_SOLDIER_NEKOMIMI_H');
 assert.equal(r.history.STR_HERBALIST_TRAINING,1);
 assert.equal(new Set(r.trainingIds).size,r.trainingIds.length);
 assert.equal(r.growthCount,r.growthSlots.length);
 for(const id of ['STR_APPLE','STR_MEDI_KIT','STR_SECTOWEED'])assert.equal(r.materialReceipt[id].before-r.materialReceipt[id].after,10);
 assert.equal(r.suffix[0].band,r.birthBand);
 assert.equal(r.suffix.filter(a=>a.type==='conditionalCapGrowth').length,r.growthCount);
}
const world={sourceFingerprint:e.sourceFingerprint,soldiers:[]};
const data={campaignAssets:{sourceFingerprint:e.sourceFingerprint,directBirthEvidence:e},profiles:[{id:e.profileId,sourceType:'direct'}]};
const step={type:'conditionalDirectBirth',profile:e.profileId,soldier:'origin',band:'max',assumption:true};
const mockRecruit=(w,a)=>({ok:true,world:{...w,soldiers:[{id:'origin',state:{exactStats:true,soldierType:e.body,history:new Map(),bonusCounts:new Map(),currentStats:{...e.min},initialStats:{...e.min}}}]},notes:[]});
assert.deepEqual(applyConditionalBirth(world,step,data,mockRecruit).world.soldiers[0].state.currentStats,e.vectors.max);
assert.equal(world.soldiers.length,0);
for(const bad of [{...step,band:'avg'},{...step,assumption:false},{...step,vector:e.vectors.max},{...step,profile:'wrong'}])assert.equal(applyConditionalBirth(world,bad,data,mockRecruit).ok,false);
assert.equal(applyConditionalBirth({...world,soldiers:[{id:'origin'}]},step,data,mockRecruit).ok,false);
console.log('V81: source birth vectors, transactional guard, 1354 routes, receipts, exact V78 equivalence and public catalog OK');
