import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-event-allocation-20261210.mjs');
assert.equal(sha(src),'31fe84386f8f4d9efbb5d17c3baa4ce9fbbd739ea81eb2340a95a9328d2ecb76');
const data=readFileSync('docs/ALT4_JACKASS_ALL_GATE_20261210.json');
assert.equal(sha(data),'dcf10bb44fddac7e6f0b4dc9d450ad8ab7c8a0ea6d65f0f4c0db7e9b25ddf9e5');
let s=src.toString();
function patch(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
patch("if(s.type==='advanceMonth')month=s.month;","if(index===1739)month=21; if(s.type==='advanceMonth')month=s.month;");
patch("const wanted=new Set(demands.map(d=>d.event));", "const wanted=new Set(demands.map(d=>d.event)); const state=JSON.parse(readFileSync('docs/ALT4_JACKASS_ALL_GATE_20261210.json')); const gateIndex=new Map(state.gateIds.map((id,i)=>[id,i])); function gate(r,m){return Object.entries(r.researchTriggers??{}).every(([id,v])=>{assert(gateIndex.has(id));return (state.rows[m].active[gateIndex.get(id)]==='1')===v;});}");
patch("if(m<(r.firstMonth??0)||((r.lastMonth??-1)!==-1&&m>r.lastMonth)||(r.executionOdds??100)<=0)continue;","if(m<(r.firstMonth??0)||((r.lastMonth??-1)!==-1&&m>r.lastMonth)||(r.executionOdds??100)<=0||!gate(r,m))continue;");
const start=s.indexOf('const baseline=solve(0);');assert(start>0);
s=s.slice(0,start)+`const baseline=solve(0);const {allocations,...summary}=baseline;console.log(JSON.stringify({schema:'ALT4_ALL_RESEARCH_GATED_ALLOCATION_V1',baseline:summary,gateCount:state.gateIds.length,scriptCount:state.scriptCount,allocationSha:sha(JSON.stringify(allocations)),limitations:['Research gates only; all non-research predicates, global one-time identity and timer relaxed','Fixed corrected 34-month chronology; no extension search','Modeled pre-advance states including interpolation, not native captures'],actualGameCertified:false,admittedForPruning:false,actualCandidatesRemoved:0}));`;
s=s.replace("import yaml from 'js-yaml';","import {createRequire} from 'node:module'; const yaml=createRequire(process.cwd()+'/package.json')('js-yaml');");
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
