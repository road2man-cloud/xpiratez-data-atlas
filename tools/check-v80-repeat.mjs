import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const f='campaign-career-v80-herbalist-nepotism-repeat.json';
const bytes=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'),d=JSON.parse(bytes);
const p=JSON.parse(fs.readFileSync('public/soldiers/modern/herbalist-repeat-v80.json','utf8'));
assert.equal(p.sourceSha256,createHash('sha256').update(bytes).digest('hex'));
assert.equal(d.summary.attempts,198);assert.equal(d.rows.length,198);assert.equal(d.failures.length,0);
assert.equal(d.prefixTrace.length,192);
assert.equal(d.prefixTraceSha256,createHash('sha256').update(JSON.stringify(d.prefixTrace)).digest('hex'));
for(const f of d.families){
 const rs=d.rows.filter(r=>r.family===f.id).sort((a,b)=>a.count-b.count);
 assert.deepEqual(rs.map(r=>r.count),Array.from({length:22},(_,i)=>i));
 for(const [i,r] of rs.entries()){
  assert.equal(r.history.STR_NEPOTISM||0,i);
  assert.equal(r.history.STR_HERBALIST_TRAINING,1);
  assert.equal(r.repeatEffects.length,i);
  assert.equal(r.stats.mana,r.raw.mana+r.bonus.mana);
  assert.ok(r.raw.mana<=50);
  assert.equal(r.bonus.mana,30+(r.trainingIds.includes('STR_BASIC_FIREARMS_TRAINING')?1:0)+(i?15:0));
  assert.equal(r.cost,rs[0].cost+100000*i);
  assert.equal(r.recoveryDays,rs[0].recoveryDays);
  for(const id of ['STR_APPLE','STR_MEDI_KIT','STR_SECTOWEED'])assert.equal(r.materialReceipt[id].delta,-10);
  if(i>1)assert.equal(r.repeatEffects.at(-1).beforeBonusMana,r.repeatEffects.at(-1).afterBonusMana);
  const row=p.rows.find(v=>v.id===r.id);assert.ok(row);assert.deepEqual(row.stats,r.stats);assert.equal(row.cost,r.cost);
 }
 const s=d.summaries.find(s=>s.id===f.id),max=Math.max(...rs.map(r=>r.stats.mana));
 const first=rs.find(r=>r.stats.mana===max);
 assert.equal(s.maxMana,max);assert.equal(s.cheapestMaxCount,first.count);assert.equal(s.cheapestMaxCost,first.cost);
}
const get=(id,n)=>d.rows.find(r=>r.family===id&&r.count===n);
assert.equal(get('herb-then-repeat',1).stats.mana,85);
assert.equal(get('herb-then-repeat',11).stats.mana,95);
assert.equal(get('repeat-then-herb',20).stats.mana,95);
assert.equal(get('herb-gun-repeat',10).stats.mana,96);
assert.equal(get('grown-gun-herb-repeat',1).stats.mana,96);
assert.equal(get('grown-gun-herb-repeat',21).stats.mana,96);
assert.equal(get('herb-gun-repeat',10).cost-get('grown-gun-herb-repeat',1).cost,900000);
assert.equal(Math.max(...d.rows.map(r=>r.stats.mana)),96);
console.log('V80: 198 repeat replays, single-ID bonus, material receipts, cap, marginal costs and public catalog OK');
