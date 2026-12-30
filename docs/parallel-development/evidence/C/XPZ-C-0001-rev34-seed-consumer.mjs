// XPZ-C-0001 / attempt 1 / Rev34: reproducible seed consumer differential.
// Worker C, review_pending. No game rule changes, no production, no publication.
// Executed the exact selected source blocks in the JS Code Mode isolate using
// GitHub-fetched contents. Reproduction below uses git show and Node instead;
// the Node wrapper itself was not run on a full repository checkout.
// Observed result: 14,053 comparisons, zero differences, 3 negative gates pass.
// 4,653 target IDs x 3 budgets, 1 effective-row comparison, 90 event IDs,
// 3 negative gates; raw rows 463, effective rows 495, 32 priority additions,
// default nonempty target IDs 1,989, default candidates 5,042, event candidates 313.
// This is candidate construction only, NOT authoritative forward replay.
// Next: A preserves latest seed when refreshing combined candidate; run
// current-source mandatory replay gates once. No duplicate production or TEC051
// join, no main/ledger writes by C. Stock-prefix/full planner replay not tested.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const A='77c4b59f6a2839c7c95e198174ea0aca6b398a8e';
const M='9b4fdf1779b640990111a1d6b051d3ef7ff4414d';
const dir='public/soldiers/modern/';
const engine='logical-research-route.js', seed='precomputed-research-seeds-v10.js', priority='research-seed-priority-prefixes.js';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
const get=(ref,path,sha)=>{
 const obj=ref+':'+dir+path;
 assert.equal(git('rev-parse',obj).trim(),sha);
 return git('show',obj);
};
const source=get(A,engine,'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7');
const parse=s=>JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));
const old=parse(get(A,seed,'6247b26fd7a3f15b8c58d28df415bed588f65b1b'));
const latest=parse(get(M,seed,'caa2ce4890ee6d12b2812723d3d5455f5f68cf7f'));
const priorityBlob='010a98af9a0e5726641b87a3aceeb01bb0c624ed';
const prefixes=parse(get(M,priority,priorityBlob));
assert.equal(git('rev-parse',A+':'+dir+priority).trim(),priorityBlob);
const lines=source.split('\n');
function slice(start,end){
 const i=lines.findIndex(x=>x.startsWith(start));
 const j=lines.findIndex((x,k)=>k>=i&&x.startsWith(end));
 assert(i>=0&&j>=i,start);
 return lines.slice(i,j+1).join('\n');
}
const fn=name=>slice('export function '+name+'(','}').replace(/^export /,'');
const program=[
 slice('const priorityRows = {};','const RESEARCH_SEED_PACK ='),
 slice('const MEDICAL_BRANCH_ACTIONS=',']);'),
 slice('function medicalBranchPrefixes(','}'),
 fn('indexedResearchPrefixes'),fn('indexedEventOccurrencePrefixes'),
 'return {pack:RESEARCH_SEED_PACK, research:id=>indexedResearchPrefixes(RESEARCH_SEED_PACK,id,RESEARCH_SEED_PACK.sourceMetadataSha256), indexedResearchPrefixes,indexedEventOccurrencePrefixes};'
].join('\n');
const build=new Function('BASE_RESEARCH_SEED_PACK','PRIORITY_RESEARCH_PREFIXES',program);
const a=build(old,prefixes),b=build(latest,prefixes);
let checks=0;
const equal=(x,y,label)=>{checks++;assert.equal(JSON.stringify(x),JSON.stringify(y),label);};
equal(a.pack.rows,b.pack.rows,'effective rows');
const ids=[...new Set([...old.targets,...latest.targets,...Object.keys(a.pack.rows),...Object.keys(a.pack.prefixIndex.rows)])].sort();
let nonempty=0,rows=0;
for(const id of ids){
 for(const opts of [{},{maxActions:2048,maxCandidates:8,maxTotalActions:8192},{maxActions:128,maxCandidates:1,maxTotalActions:128}]){
  const x=a.indexedResearchPrefixes(a.pack,id,old.sourceMetadataSha256,opts);
  const y=b.indexedResearchPrefixes(b.pack,id,latest.sourceMetadataSha256,opts);
  equal(x,y,id+JSON.stringify(opts));
  if(Object.keys(opts).length===0){nonempty+=x.length?1:0;rows+=x.length;}
 }
}
const events=new Set();
for(const row of Object.values(a.pack.rows))
 for(const step of row.steps||[])
  if(['eventResearch','eventItem'].includes(step.type)&&step.event)events.add(step.event);
let eventCandidates=0;
for(const id of [...events].sort()){
 const x=a.indexedEventOccurrencePrefixes(a.pack,id,old.sourceMetadataSha256);
 const y=b.indexedEventOccurrencePrefixes(b.pack,id,latest.sourceMetadataSha256);
 equal(x,y,id);eventCandidates+=x.length;
}
const probe=ids.find(id=>a.research(id).length);
assert(probe&&events.size);
equal(b.indexedResearchPrefixes(b.pack,probe,'bad-hash'),[],'metadata negative');
equal(b.indexedEventOccurrencePrefixes(b.pack,[...events][0],'bad-hash'),[],'event metadata negative');
const altered={...b.pack,prefixIndex:{...b.pack.prefixIndex,schema:'bad'}};
equal(b.indexedResearchPrefixes(altered,probe,latest.sourceMetadataSha256),[],'schema negative');
const result={checks,ids:ids.length,rawRows:Object.keys(old.rows).length,effectiveRows:Object.keys(a.pack.rows).length,nonemptyDefault:nonempty,defaultCandidates:rows,events:events.size,eventCandidates,sourceBlocks:program.length};
assert.deepEqual(result,{checks:14053,ids:4653,rawRows:463,effectiveRows:495,nonemptyDefault:1989,defaultCandidates:5042,events:90,eventCandidates:313,sourceBlocks:15082});
console.log(JSON.stringify({...result,status:'pass',production:false,actualGameCertified:false}));
