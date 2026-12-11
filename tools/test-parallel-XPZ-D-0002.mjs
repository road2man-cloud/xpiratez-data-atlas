// XPZ-D-0002 read-only identity reconciliation; not a producer.
import assert from 'node:assert/strict';
import {readFileSync,createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {iterateCareerArchiveFile} from './normalized-career-archive-io.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const ids=['175732ed0b5c7d68d8711d7c04cd8bef744e7910280bda4652d4975adee1275a','cab99d8a9beb06e43bcca5f2872364b4b2117a80e3f73ee5db81fc2387cda149','2cc7559b4fff1aeb558de2de6de0a67c70d9117c0279cf72486036e1be8debbb'];
const expectedMetadata='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
const stored=JSON.parse(readFileSync(new URL('./final-combination-worklist-state.json',import.meta.url)));
assert.equal(stored.sourceMetadataSha256,expectedMetadata);
const batch=JSON.parse(execFileSync(process.execPath,['tools/build-final-combination-worklist.mjs','--emit=prepared-batch','--offset=0','--limit=12'],{encoding:'utf8',timeout:180000,maxBuffer:32*1024*1024}));
// Snapshot drift is not permission to replay. Diagnose constituent changes.
const live=JSON.parse(execFileSync(process.execPath,['tools/build-final-combination-worklist.mjs','--emit=worklist'],{encoding:'utf8',timeout:180000,maxBuffer:32*1024*1024}));
assert.equal(live.sourceMetadataSha256,expectedMetadata);
assert.equal(live.snapshot,batch.snapshot);
assert.equal(live.queueHash,batch.queueHash);
const changes={};
for(const k of ['registrySha256','sources','graphSources','codeHashes','queueHash']){
 if(JSON.stringify(live[k])!==JSON.stringify(stored[k]))changes[k]={stored:stored[k],live:live[k]};
}
const snapshotReconciliation={stored:stored.snapshot,live:live.snapshot,changes};
console.error(JSON.stringify({snapshotReconciliation}));
assert.equal(batch.queueHash,stored.queueHash,'Queue changed; coordinator must re-reserve representatives');
const selected=ids.map(id=>{
 const row=batch.items.find(x=>x.key===id),old=stored.firstBatch.find(x=>x.key===id);
 assert(row&&old&&row.prepared);
 assert.deepEqual(row.seed,old.seed);
 assert.equal(row.origin,old.origin);
 assert.equal(row.requiresComparison,false);
 assert.equal(old.requiresComparison,false);
 assert.deepEqual(row.aliases,[]);
 assert.equal(row.difficulty,0);
 assert.equal(row.branch,'branch-f6af5635516f776ab4015935');
 const actions=row.prepared.actions;
 assert.equal(hash(JSON.stringify(actions)),row.prepared.hash);
 assert.equal(hash(JSON.stringify([hash(JSON.stringify([row.origin,row.branch,row.prepared.hash])),row.difficulty])),id);
 assert.equal(actions[0].type,'eventResearch');
 assert.equal(actions[0].research,'STR_CAPTAIN_PERSONALITY_TEST');
 assert.equal(actions[0].assumeOutcome,true);
 return {workId:id,rowKey:row.seed.source+':'+row.seed.id,origin:row.origin,actionHash:row.prepared.hash,actions:actions.length,first:actions[0],matches:[]};
});
const file=process.argv[2];assert(file,'Pass latest verified normalized gzip file');
const digest=createHash('sha256');for await(const chunk of createReadStream(file))digest.update(chunk);
const archiveSha=digest.digest('hex');
assert.equal(archiveSha,process.env.D_ARCHIVE_SHA256,'Archive must be pinned to verified artifact');
const byKey=new Map(selected.map(x=>[x.rowKey,x]));
let metadata,schema;const counts={};
for await(const e of iterateCareerArchiveFile(file,{includeRow:(_section,id)=>byKey.has(id)})){
 if(e.kind==='field'&&e.key==='sourceMetadataSha256')metadata=e.value;
 if(e.kind==='field'&&e.key==='schema')schema=e.value;
 if(e.kind==='sectionEnd')counts[e.section]=e.count;
 if(e.kind==='row'&&e.selected){
  const target=byKey.get(e.id),v=e.value;
  target.matches.push({section:e.section,hash:v?.hash,kind:v?.kind,origin:v?.origin,identityMatch:v?.hash===target.actionHash&&v?.origin===target.origin});
 }
}
assert.equal(metadata,expectedMetadata);assert.equal(schema,'ATLAS_CAREER_NORMALIZED_V2');
assert(Number.isSafeInteger(counts.rows)&&Number.isSafeInteger(counts.carryover)&&Number.isSafeInteger(counts.attempts));
for(const t of selected){
 // Fail closed for existing or conflicting archived records; carryover is not a new row.
 t.disposition=t.matches.length?'ARCHIVE_PRESENT_REVIEW_REQUIRED':'NO_EXACT_KEY_MATCH_NOT_PROOF_OF_INDEPENDENCE';
}
console.log(JSON.stringify({task:'XPZ-D-0002',archiveSha,metadata,snapshotReconciliation,snapshot:batch.snapshot,queueHash:batch.queueHash,counts,selected,replayExecuted:0,certified:0,next:'Check equivalent aliases and live production reservation before independent replay'},null,2));
