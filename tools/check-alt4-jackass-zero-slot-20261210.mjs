import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import yaml from 'js-yaml';
const sha=b=>createHash('sha256').update(b).digest('hex');
function read(p,h){const b=readFileSync(p);assert.equal(sha(b),h,p);return b.toString();}
const raw=yaml.load(read('C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/Piratez_Events.rul','00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6'));
const state=JSON.parse(read('docs/ALT4_JACKASS_ALL_GATE_20261210.json','dcf10bb44fddac7e6f0b4dc9d450ad8ab7c8a0ea6d65f0f4c0db7e9b25ddf9e5'));
const route=JSON.parse(read('docs/ALT4_JACKASS_BASELINE_VECTOR_20261209.json','b82f64333ed257d6599a16ce05e965d85138a43517bcf87644793869e8a5549a')).route;
const resolve=r=>({... (r.refNode?resolve(r.refNode):{}),...r});
const rules=raw.eventScripts.map(resolve),ids=new Map(state.gateIds.map((id,i)=>[id,i]));
const gates=(r,m)=>Object.entries(r.researchTriggers??{}).filter(([id,v])=>{assert(ids.has(id));return (state.rows[m].active[ids.get(id)]==='1')!==v;}).map(([id,required])=>({id,required}));
const channels=(r,e,m)=>{const out=[];if((r.oneTimeSequentialEvents??[]).includes(e))out.push('sequential');if((r.oneTimeRandomEvents?.[e]??0)>0)out.push('oneTimeRandom');const k=Object.keys(r.eventWeights??{}).map(Number).filter(x=>x<=m).sort((a,b)=>b-a)[0];if(k!==undefined&&(r.eventWeights[k][e]??0)>0)out.push('repeatable');return out;};
const window=(r,m)=>m>=(r.firstMonth??0)&&((r.lastMonth??-1)===-1||m<=r.lastMonth)&&(r.executionOdds??100)>0;
let month=0,count=0;const zero=[];
for(const [index,s] of route.steps.entries()){
 if(index===1739)month=21;if(s.type==='advanceMonth')month=s.month;
 if(!['eventResearch','eventItem','recruit'].includes(s.type))continue;
 const event=s.type==='recruit'?s.profile.slice(6):s.event;count++;
 const possible=[];for(let m=0;m<35;m++)for(const r of rules){if(!window(r,m))continue;const c=channels(r,event,m);if(c.length&&!gates(r,m).length)possible.push({month:m,script:r.type,channels:c});}
 if(possible.some(x=>x.month<=month))continue;
 const r=rules.find(x=>x.type===s.script);assert(r);
 zero.push({index,month,event,research:s.research??null,script:s.script,missingAtDeadline:gates(r,month),firstLater:possible.find(x=>x.month>month)??null,window:{first:r.firstMonth??0,last:r.lastMonth??null}});
}
assert.equal(count,409);
console.log(JSON.stringify({schema:'ALT4_ZERO_SLOT_V1',count,zeroCount:zero.length,zero,limitations:['Later slots use unchanged route states, including effects of the very event being delayed; null does not imply impossible after repair','Research gates only; no capacity competition, native timing or nonresearch predicates'],actualGameCertified:false,admittedForPruning:false}));
