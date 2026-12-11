// XPZ-C-0001 attempt 1 / Rev35. Read-only differential of saved frontier records.
// The changed signature is a counterfactual, not a measured deployed state.
// Do not infer scheduling counts, production throughput or game admission.
// A owns integration and production; no repeat of candidate-generation benchmarks.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const main='28e92941da97d35adf5f0dbdf8b6dbf7e674a465';
const direct='public/data/soldier-career-normalized-v1-direct.js';
const workflow='.github/workflows/produce-soldier-chronology.yml';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
function read(p,h){assert.equal(git('rev-parse',main+':'+p).trim(),h);return git('show',main+':'+p)}
const t=read(direct,'71f85d93e0228a9c0f36434e60fc47677962b049');
const w=read(workflow,'89c1bd6a47f9185f9a7d83590fb6144cc28ef690');
const rows=JSON.parse(t.split('export const directCareerRows = ')[1].trim().replace(/;$/,''));
const id='alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0';
const row=rows[id],cloud=row.extensionReplay.cloudAttempts,attempts=cloud.targets;
assert.equal(row.actions.length,2110);assert.equal(cloud.baseActions,2110);
const src=w.split('\n').map(s=>s.trimStart());
const one=s=>{const a=src.filter(l=>l.startsWith(s));assert.equal(a.length,1,s);return a[0]};
const block=(a,b)=>{const i=src.indexOf(one(a)),j=src.indexOf(one(b));assert(j>i);return src.slice(i,j).join('\n')};
const f=Function('createHash','attempts','signature',[
 block('const frontierWidth=','const rememberChoices='),
 one('const exhaustedState='),
 one('const stateTries='),
 'return {nextBias,triedCombinations,exhaustedState,stateTries};'
].join('\n'));
const entries=Object.entries(attempts);
const valid=r=>typeof r.stateSignature==='string'&&/^[a-f0-9]{64}$/.test(r.stateSignature);
const signatureSet=new Set(entries.filter(([,r])=>valid(r)).map(([,r])=>r.stateSignature));
const legacy=entries.filter(([,r])=>!valid(r));
const changed=createHash('sha256').update('XPZ-C-0001 Rev35 hypothetical changed acquisition identity').digest('hex');
assert(!signatureSet.has(changed));
const cold=f(createHash,attempts,changed);
function fresh(){return {records:0,historicalTries:0,savedStateTries:0,reusedStateTries:0,sameStateExhausted:0,changedStateExhausted:0,sameStateBiasLanes:0,changedStateBiasLanes:0,savedScopes:0,savedCombinationDigests:0,knownCombinationChecks:0,changedCombinationFalsePositives:0}}
const all=fresh(),current=fresh();
const exhaustedExamples=[],biasExamples=[];
const original=JSON.stringify(cloud);
for(const [k,r] of entries){
 const hasSignature=valid(r),same=f(createHash,attempts,hasSignature?r.stateSignature:changed),count=Number(r.targetCount||1);
 const savedTries=same.stateTries(k),coldTries=cold.stateTries(k);
 assert.equal(savedTries,hasSignature?Number(r.stateTries||0):0,k);
 assert.equal(coldTries,0,k);
 const ex=same.exhaustedState(k,count),coldEx=cold.exhaustedState(k,count);
 assert(!coldEx,k);
 if(ex&&exhaustedExamples.length<8)exhaustedExamples.push(k);
 const sets=r.lastBase===cloud.baseActions?[all,current]:[all];
 for(const a of sets){a.records++;a.historicalTries+=Number(r.tries||0);a.savedStateTries+=savedTries;a.reusedStateTries+=coldTries;a.sameStateExhausted+=Number(ex);a.changedStateExhausted+=Number(coldEx)}
 for(const lane of ['strict','map']){
  const s=r.choiceFrontiers?.[lane],before=same.nextBias(r,lane,hasSignature?r.stateSignature:changed),after=cold.nextBias(r,lane,changed);
  assert.equal(after.signature,null,k+' '+lane);assert.equal(after.bias.size,0);
  if(before.signature&&biasExamples.length<8)biasExamples.push({key:k,lane});
  for(const a of sets){a.sameStateBiasLanes+=Number(!!before.signature);a.changedStateBiasLanes+=Number(!!after.signature)}
  for(const [scope,digests] of Object.entries(s?.combinations||{})){
   assert(Array.isArray(digests));const oldCheck=same.triedCombinations(r,lane,hasSignature?r.stateSignature:changed,scope),newCheck=cold.triedCombinations(r,lane,changed,scope);
   for(const a of sets){a.savedScopes++;a.savedCombinationDigests+=digests.length}
   // Invert only known candidate bias signatures, not opaque hashes.
   const probes=new Set(['[]']);
   for(const p of s?.points||[])for(const alt of p.alternatives||[])probes.add(JSON.stringify([[p.key,alt]]));
   for(const probe of probes){const digest=createHash('sha256').update('combination:'+probe).digest('hex');
    if(!digests.includes(digest))continue;
    assert.equal(oldCheck(probe),hasSignature,k+' stored combination');
    const falsePositive=newCheck(probe);assert(!falsePositive,k+' stale combination');
    for(const a of sets){a.knownCombinationChecks++;a.changedCombinationFalsePositives+=Number(falsePositive)}
   }
  }
 }
}
assert.equal(JSON.stringify(cloud),original,'history mutated');
assert.equal(all.records,935);assert.equal(signatureSet.size,266);assert.equal(legacy.length,257);assert.equal(current.records,123);assert(legacy.every(([,r])=>r.lastBase!==cloud.baseActions));
assert.equal(all.historicalTries,11731);assert.equal(cloud.pendingCascadeTasks.length,30);
console.log(JSON.stringify({status:'pass',main,row:id,base:cloud.baseActions,validSignatures:signatureSet.size,legacyWithoutValidSignature:legacy.length,legacyHistoricalTries:legacy.reduce((n,[,r])=>n+Number(r.tries||0),0),all,currentBaseRecords:current,pendingCascadeTasks:cloud.pendingCascadeTasks.length,historyUnchanged:true,exhaustedExamples,biasExamples,counterfactual:changed,actualGameCertified:false,productionChanged:false}));
