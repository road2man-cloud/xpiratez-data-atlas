import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const input=process.argv[2]||'campaign-career-v78-herbalist-comparison.json';
const catalog=process.argv[3]||'campaign-career-v78-herbalist-catalog.json';
const bytes=fs.readFileSync(input),d=JSON.parse(bytes),c=JSON.parse(fs.readFileSync(catalog));
assert.equal(c.comparisonSha256,createHash('sha256').update(bytes).digest('hex'));
assert.equal(d.prefixTrace.length,192);
assert.equal(d.prefixTraceSha256,createHash('sha256').update(JSON.stringify(d.prefixTrace)).digest('hex'));
assert.equal(d.summary.sequences,261);
assert.equal(d.rows.length,840);assert.equal(d.failures.length,791);
assert.equal(d.groups.length,43);assert.equal(c.groups.length,43);
assert.equal(d.summary.nondominatedGroups,29);
const all=new Map([...d.rows,...d.failures].map(r=>[r.id,r]));
assert.equal(all.size,1631);
const seen=new Set();
for(const s of c.sequences){
 assert.equal(s.placements.length,s.trainingIds.length+2);
 for(const p of s.placements){
  assert.ok(!seen.has(p.rowId));seen.add(p.rowId);
  const r=all.get(p.rowId);
  assert.deepEqual(r.trainingIds,s.trainingIds);
  assert.equal(r.growthSlots[0]??null,p.growthSlot);
  assert.equal(r.groupId,p.groupId);assert.equal(r.reason,p.failure);
 }
}
assert.equal(seen.size,all.size);
const keys=Object.keys(d.rows[0].stats);
const dominates=(a,b)=>a.cost<=b.cost&&a.recoveryDays<=b.recoveryDays&&keys.every(k=>a.stats[k]>=b.stats[k])&&
 (a.cost<b.cost||a.recoveryDays<b.recoveryDays||keys.some(k=>a.stats[k]>b.stats[k]));
for(const s of c.scenarios){
 const groups=c.groups.filter(g=>g.scenario===s.scenario);
 assert.deepEqual(groups.filter(g=>!groups.some(h=>h!==g&&dominates(h,g))).map(g=>g.id),s.nondominated);
 for(const [k,v] of Object.entries(s.maxima))assert.equal(v.value,Math.max(...groups.map(g=>g.stats[k])));
}
for(const r of d.rows){
 assert.equal(r.body,'STR_SOLDIER_NEKOMIMI_H');
 assert.equal(new Set(r.trainingIds).size,r.trainingIds.length);
 assert.equal(r.history.STR_HERBALIST_TRAINING,1);
 assert.equal(r.materialReceipt.STR_APPLE.delta,-10);assert.equal(r.materialReceipt.STR_MEDI_KIT.delta,-10);assert.equal(r.materialReceipt.STR_SECTOWEED.delta,-10);
}
const before=d.rows.find(r=>r.id==='H0008'),after=d.rows.find(r=>r.id==='H0016');
assert.deepEqual(before.trainingIds,['STR_BASIC_FIREARMS_TRAINING','STR_HERBALIST_TRAINING']);
assert.deepEqual(after.trainingIds,['STR_HERBALIST_TRAINING','STR_BASIC_FIREARMS_TRAINING']);
assert.equal(before.cost,after.cost);assert.equal(before.recoveryDays,after.recoveryDays);
assert.equal(before.stats.mana,61);assert.equal(after.stats.mana,71);
assert.equal(before.stats.bravery,50);assert.equal(after.stats.bravery,60);
const best=c.groups.find(g=>g.id==='G0043');
assert.equal(best.stats.mana,96);assert.equal(best.stats.health,48);assert.equal(best.stats.strength,43);assert.equal(best.cost,227000);assert.equal(best.recoveryDays,84);
assert.equal(best.routeCount,360);
console.log('V78: 1631 placements, 43 groups, exact references, six scenario frontiers, materials and order effect OK');
