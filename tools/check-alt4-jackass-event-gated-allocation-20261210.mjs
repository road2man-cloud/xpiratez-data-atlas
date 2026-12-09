import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-event-allocation-20261210.mjs');
assert.equal(sha(src),'31fe84386f8f4d9efbb5d17c3baa4ce9fbbd739ea81eb2340a95a9328d2ecb76');
const snapshots=readFileSync('docs/ALT4_JACKASS_MONTH_START_20261210.json');
assert.equal(sha(snapshots),'832797bbc60ac54b283dd2c35096087a02c1b94e2fa31fac7539816782644c01');
const s=src.toString();
const anchor="const wanted=new Set(demands.map(d=>d.event));";
const patch=`
const monthStates=JSON.parse(readFileSync('docs/ALT4_JACKASS_MONTH_START_20261210.json')).selected;
const monitored=new Set(['STR_CAPTAIN_GOLD','STR_CAPTAIN_JACKDUMB','STR_DUMBASS_CBT_CHAMPION','STR_CAPTAINS_LOG_01']);
function gate(r,m,extra){
 // Uniform extension before the first positive-month deadline. Month-zero
 // research is available at month1, but positive-month acquisitions move.
 const state=monthStates[Math.min(34,m===0?0:Math.max(1,m-extra))];
 for(const [id,required] of Object.entries(r.researchTriggers??{})){
  if(monitored.has(id)&&state.active.includes(id)!==required)return false;
 }
 return true;
}
`;
const old="if(m<(r.firstMonth??0)||((r.lastMonth??-1)!==-1&&m>r.lastMonth)||(r.executionOdds??100)<=0)continue;";
assert.equal(s.split(anchor).length,2);assert.equal(s.split(old).length,2);
const modified=s.replace(anchor,anchor+patch).replace(old,old+"if(!gate(r,m,extra))continue;").replace("ALT4_JACKASS_EVENT_ALLOCATION_V1","ALT4_JACKASS_EVENT_GATED_ALLOCATION_V1").replace("Optimistic matching only, ignores research/item/facility/country triggers and global one-time uniqueness","Four monitored research gates enforced at modeled month start; all other gates and one-time global uniqueness relaxed").replace("Month0 deadlines fixed; all positive deadlines shifted uniformly; this is not a general minimal repair","Month0 fixed; uniform positive-month shift model with month0 research available from month1; no native chronology proof");
await import('data:text/javascript;base64,'+Buffer.from(modified.replace("import yaml from 'js-yaml';","import {createRequire} from 'node:module'; const yaml=createRequire(process.cwd()+'/package.json')('js-yaml');")).toString('base64'));
