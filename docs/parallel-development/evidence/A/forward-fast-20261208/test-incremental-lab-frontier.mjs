import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {createIncrementalLabFrontier} from './incremental-lab-frontier.mjs';
const repo='D:/workspace/xpz-c-repro-67f89425.git';
const pin='ba7b60805fe0bb059717d239ad7507fd4175cd45';
const blobs={data:'270fd95ec03e1c8b64d6d538173afec6f86fb1ed',event:'5991b424aaa673e016cfae554d07ff4fd61207b4',forward:'229444f907104e9767b6c16a2f77a59d1f44e639'};
function read(id){
 const b=execFileSync('git',['--git-dir='+repo,'cat-file','blob',id],{maxBuffer:32*1024*1024});
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),id);return b.toString('utf8');
}
const data=JSON.parse(read(blobs.data)),rules=data.researchRules;
const eventUrl='data:text/javascript;base64,'+Buffer.from(read(blobs.event)).toString('base64');
const {researchAvailability}=await import(eventUrl);
const src=read(blobs.forward);
const extract=(start,end)=>{const a=src.indexOf(start),b=src.indexOf(end,a+1);assert(a>=0&&b>a);return src.slice(a,b)};
const original=await import('data:text/javascript;base64,'+Buffer.from("import {researchAvailability} from "+JSON.stringify(eventUrl)+";const arr=x=>Array.isArray(x)?x:[];\n"+extract('export function makeForwardIndex','export function forwardCandidates')+extract('export function forwardLabCandidates','export function newForwardSession')).toString('base64'));
const index=original.makeForwardIndex(data);
const init=()=>({researched:new Set(),disabled:new Set(),items:{},baseFunctions:new Set(),activeResearch:new Set(),pendingFree:null});
const s=init(),states=[structuredClone(s)],labels=['empty fixture'];
const arr=x=>Array.isArray(x)?x:[];
function snap(label){labels.push(label);states.push(structuredClone(s));}
const ids=Object.keys(rules),positive=ids.filter(id=>rules[id].cost>0&&!arr(rules[id].requires).length);
let rng=0x5a17;function pick(xs){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return xs[rng%xs.length]}
const depIds=[...new Set(positive.flatMap(id=>[id,...arr(rules[id].dependencies),...arr(rules[id].unlocks),...arr(rules[id].getOneFree),...Object.keys(rules[id].getOneFreeProtected||{}),...Object.values(rules[id].getOneFreeProtected||{}).flatMap(arr)]))];
const itemIds=[...new Set(positive.filter(id=>rules[id].needItem).map(id=>rules[id].neededItem||id))];
const fnIds=[...new Set(positive.flatMap(id=>arr(rules[id].requiresBaseFunc)))];
for(let i=0;i<120;i++){const id=pick(depIds);s.researched.add(id);snap('research '+id);}
for(let i=0;i<120;i++){
 const id=pick(depIds),lab=pick(positive),item=pick(itemIds),fn=pick(fnIds);
 switch(i%6){
 case 0:s.disabled.has(id)?s.disabled.delete(id):s.disabled.add(id);break;
 case 1:s.researched.has(id)?s.researched.delete(id):s.researched.add(id);break;
 case 2:s.items[item]=s.items[item]>0?0:1;break;
 case 3:s.baseFunctions.has(fn)?s.baseFunctions.delete(fn):s.baseFunctions.add(fn);break;
 case 4:s.activeResearch.has(lab)?s.activeResearch.delete(lab):s.activeResearch.add(lab);break;
 case 5:s.pendingFree=s.pendingFree?null:{source:id,tickets:[{id:lab,guard:null}]};break;
 }
 snap('mutation '+i);
}
s.pendingFree=null;s.researched=new Set(depIds.slice(0,1400));snap('large fixture 1400 discovered');snap('unchanged world');
s.researched.delete(depIds[40]);snap('rollback one research');
const baseline=[],expectedChecks=states.filter(w=>!w.pendingFree).length*positive.length;
let t=performance.now();for(const w of states)baseline.push(original.forwardLabCandidates(index,w));const fullMs=performance.now()-t;
const fast=createIncrementalLabFrontier(index,researchAvailability),actual=[];t=performance.now();for(const w of states)actual.push(fast.update(w));const incrementalMs=performance.now()-t;
for(let i=0;i<states.length;i++)assert.deepEqual(actual[i],baseline[i],labels[i]);
assert.equal(fast.update(states.at(-1)).length,baseline.at(-1).length);assert.equal(fast.stats().lastGateChecks,0);
const stats=fast.stats();assert(stats.totalGateChecks<expectedChecks);
console.log(JSON.stringify({schema:'XPZ_A_FORWARD_FRONTIER_BENCH_V1',pin,blobs,ruleCount:ids.length,states:states.length,labRules:stats.eligibleRules,fullGateChecks:states.filter(w=>!w.pendingFree).length*stats.eligibleRules,incrementalGateChecks:stats.totalGateChecks,fullMs,incrementalMs,speedup:fullMs/incrementalMs,exactCandidateParity:states.length,unchangedGateChecks:0,actualGameCertified:false,fixture:'deterministic mutations of pinned real rule IDs; not a legal campaign replay'},null,2));
