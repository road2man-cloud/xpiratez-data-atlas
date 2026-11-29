import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildCatalog} from '../public/soldiers/modern/mission-growth-plan-v83.js';
const base=JSON.parse(fs.readFileSync('public/soldiers/modern/herbalist-growth-planner-v83.json'));
const cat=buildCatalog();
assert.equal(cat.planCount,1000);assert.equal(cat.rows.length,20);
assert.equal(base.deficit,10);assert.equal(base.cap,90);
const same=(a,b)=>{if(!a||!b){assert.equal(a,b);return;}const {percent:pa,...p}=a.probability,{percent:pb,...q}=b.probability;assert.deepEqual({...a,probability:p},{...b,probability:q});assert.ok(Math.abs(pa-pb)<1e-10);};
for(const row of base.byMissions)for(const t of row.targets)same(t.atMost,cat.rows[9].byMissions[row.missionLimit-1].targets.find(x=>x.level===t.level).atMost);
const get=(deficit,m,level,mode='atMost')=>cat.rows[deficit-1].byMissions[m-1].targets.find(x=>x.level===level)[mode];
assert.equal(get(10,1,0),null);
assert.deepEqual(get(10,2,0).probability,{numerator:'1',denominator:'20',percent:5});
assert.equal(get(10,3,0).xp,12);
assert.equal(get(10,5,50).xp,15);
assert.equal(get(10,6,80).xp,18);
assert.equal(get(10,8,95).xp,20);
assert.equal(get(10,10,100).xp,30);
assert.equal(get(1,1,100).xp,3);
assert.equal(get(10,5,0,'exact').missions,5);
for(const row of cat.rows)for(const m of row.byMissions)for(const t of m.targets)for(const mode of ['exact','atMost']){
 const p=t[mode];if(!p)continue;
 const n=BigInt(p.probability.numerator),d=BigInt(p.probability.denominator);
 assert.ok(n>0n&&n<=d&&n*100n>=BigInt(t.level)*d);
 assert.equal(p.xp,p.perMissionXp.reduce((a,b)=>a+b,0));assert.equal(p.missions,p.perMissionXp.length);
 assert.ok(mode==='exact'?p.missions===m.missionLimit:p.missions<=m.missionLimit);
}
console.log('V83: 1000 fixed schedules, 20 target deficits, exact rational thresholds and preserved V82 default catalog OK');
