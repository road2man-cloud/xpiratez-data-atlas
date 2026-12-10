import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const prefix='XPZ-C-0001-rev54-ogre-recruitment-',dir='docs/parallel-development/evidence/C/';
const old='67e825d0f34a8c0e2cfd6ecb56f93f175d8f41de',candidate='83a061cf0fd14bb89bdd145f498a43c5ecc94043',c='c3059fb3bc52c3f2b3c2d318246c8ecce93c2d6c',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};
assert.deepEqual(refs(),before);
const stage=JSON.parse(fs.readFileSync(prefix+'stage-result.json')),pass=JSON.parse(fs.readFileSync(prefix+'retest-result.json')),fail=JSON.parse(fs.readFileSync(prefix+'all-result.json'));
assert.equal(stage.candidate,candidate);assert.equal(stage.old,old);assert.equal(txt('rev-parse',candidate+'^'),old);assert.equal(txt('rev-parse',candidate+'^{tree}'),stage.tree);
const changed=txt('diff-tree','--no-commit-id','--name-only','-r',old,candidate).split(/\r?\n/).sort();
assert.deepEqual(changed,Object.keys(stage.changes).sort());
for(const [p,h] of Object.entries(stage.changes))assert.equal(pin(candidate,p),h);
assert.equal(pass.candidate,candidate);assert.equal(pass.ok,true);assert.equal(pass.cases.ok,true);assert.equal(pass.cases.entryPoints,3);assert.equal(pass.cases.actions,4);assert.equal(pass.cases.status,'conditional-replayed');assert.equal(pass.cases.acquisition,'specimen-unresolved');assert.deepEqual(pass.cases.errors,[]);assert.deepEqual(pass.serverErrors,[]);assert.deepEqual(pass.httpErrors,[]);
assert.equal(pass.testBlob,pin(candidate,'tools/check-ogre-recruitment-contract.mjs'));assert.equal(pass.module,pin(candidate,'public/research-v2-recruitment.js'));assert.equal(pass.style,pin(candidate,'public/tech-v2.js'));
const tree=new Map(git(['ls-tree','-r','-z',candidate]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
let exact=0,generated=0;const checked=new Set();
for(const r of pass.requests){if(r.generated){assert.equal(r.p,'public/data/soldier-source-catalog.json.gz');assert.equal(hash(gzipSync(git(['show',candidate+':'+r.p.slice(0,-3)]),{level:9})),r.blob);generated++;}else{assert.equal(tree.get(r.p),r.blob,r.p);exact++;checked.add(r.blob);}}
const mainChanges=txt('diff','--name-only',stage.refs['refs/heads/main'],main).split(/\r?\n/);
assert.deepEqual(mainChanges,['public/data/soldier-career-normalized-v1-direct.js','public/soldiers/modern/precomputed-research-seeds-v10.js']);
for(const p of ['docs/parallel-development/ledger.json','.github/workflows/pages.yml','public/data/research-v2-index.json','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/soldiers/modern/logical-research-route.js','public/soldiers/modern/acquisition-tech-view.js','tools/check-research-v2-relations-contract.mjs'])assert.equal(pin(candidate,p),pin(old,p),p);
const active=JSON.parse(execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/runs?status=in_progress&per_page=25','--jq','.workflow_runs|map({id,name,head_sha,status})'],{encoding:'utf8',timeout:30000}));assert.deepEqual(active,[]);
const ci=JSON.parse(execFileSync('gh',['run','view','48518230346','--repo','road2man-cloud/xpiratez-data-atlas','--json','status,conclusion,headSha,name'],{encoding:'utf8',timeout:30000}));assert.equal(ci.status,'completed');assert.equal(ci.conclusion,'failure');
const verification={schema:'XPZ_C_REV54_OGRE_RECOVERY_VERIFICATION_V1',candidate,tree:stage.tree,changed:stage.changes,exactRequests:exact,generatedRequests:generated,distinctRequestBlobs:checked.size,priorVerifiedAssets:pass.verifiedAssets,priorTestFinishedAt:pass.finishedAt,priorTest:pass.cases,initialFailure:{candidate:fail.candidate,error:fail.error},mainChanges,refsBefore:before,priorPerformanceCI:ci,fullGatePassed:false,productionPublished:false,browserRerun:false,verifiedAt:new Date().toISOString()};
const note=`# XPZ-C-0001 rev54 Ogre recruitment recovery and candidate publication

- Candidate ${candidate}, parent ${old}, tree ${stage.tree}. The interrupted prior session had already built and browser-tested this exact candidate. Resumed without repeating implementation or the successful test.
- Browser retest: ${pass.requests.length} HTTP requests, ${pass.verifiedAssets} verified assets, zero browser/HTTP/server errors, three entry points, four actions with identical ledger and completion hashes. All ${exact} non-generated request blob records match the Git tree; ${generated} generated gzip records match their exact source. Initial failure caused by trying the recruitment button in a closed details element; retest opens the details and clicks the actual button.
- Source-backed direct-research profile linkage is lazy and rejects mismatched provenance. Ogre direct hire 75000, research cost 20, points 50; three dependencies. Direct research requirement is not actual recruitment certification. External specimen assumption remains and acquisition status is specimen-unresolved.
- Six changed blobs match stage record. Unchanged source, engine, ledger and official workflow pins verified. Existing focused contracts preserved. Mandatory wrapper invokes Ogre contract and removes only superseded legacy Ogre UI selectors.
- Main advanced to ${main}, including normalized direct rows and precomputed seed data. No automatic adoption/merge of these independent inputs; the passed browser result is for the C candidate only. Performance CI 48518230346 on previous C evidence head completed with failure. It is not a successful mandatory or release gate. No active CI at pre-publication check. No main/gh-pages write or full-gate certification.
- Atomic candidate/evidence push requested only after the local pins and remote heads match. Inspect the actual remote refs to verify publication; this note alone does not prove it.

## Next
1. Migrate the retained Assault Clone acquisition selectors to the current birth-row recruitment cell and source-backed condition tree. Verify explicit research, manufacturing, license quantity/cost 125000, four separate event scripts and their positive/negative requirements, facility/time/funds, no merging alternatives; keep cross-origin navigation and training condition semantics.
2. Investigate failed performance run 48518230346 and latest main data adoption separately; do not mark old performance or full Pages gate passed. Do not rerun the unchanged Ogre/relation/chronology/score/education tests except for changed inputs or integrated final gate.
3. Remaining mandatory legacy contracts, actual positive reopening, full integrated browser checks, A adoption, official Pages and live site verification remain incomplete. No production publication.

`;
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h;};
const evidence=new Map();
for(const name of ['stage.mjs','stage-result.json','fixture.mjs','all-result.json','retest-result.json','resume-publish.mjs'])evidence.set(dir+prefix+name,store(fs.readFileSync(prefix+name)));
for(const [name,p] of [['module.js','public/research-v2-recruitment.js'],['contract.mjs','tools/check-ogre-recruitment-contract.mjs']])evidence.set(dir+prefix+name,store(git(['show',candidate+':'+p])));
evidence.set(dir+prefix+'verification.json',store(Buffer.from(JSON.stringify(verification,null,2)+'\n')));
evidence.set(dir+prefix+'stage.md',store(Buffer.from(note)));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name),'existing evidence '+p);m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const evidenceTree=updateTree(txt('rev-parse',c+'^{tree}'),'',evidence);
for(const [p,h] of evidence)assert.equal(pin(evidenceTree,p),h);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',c,evidenceTree).split(/\r?\n/).sort(),[...evidence.keys()].sort());
const evidenceCommit=input(['commit-tree',evidenceTree,'-p',c],'C: preserve recovered Ogre chronology browser proof and next acquisition contract\n');
assert.equal(txt('rev-parse',evidenceCommit+'^'),c);assert.deepEqual(refs(),before);
console.log(JSON.stringify({candidate,evidenceCommit,evidenceTree,evidenceFiles:evidence.size,verification}));
if(process.argv.includes('--publish')){
 const output=txt('push','--atomic','origin',candidate+':refs/heads/'+branch,evidenceCommit+':refs/heads/worker/c-0001');console.log(output);
 const after=refs();assert.deepEqual(after,{...before,['refs/heads/'+branch]:candidate,'refs/heads/worker/c-0001':evidenceCommit});console.log('REMOTE_CONFIRMED '+JSON.stringify(after));
}
