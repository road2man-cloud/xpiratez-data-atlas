import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const prefix='XPZ-C-0001-rev54-unresolved-origin-fast-',dir='docs/parallel-development/evidence/C/';
const old='e7180f4cb80ccf35681d01c6161d35d58d4df69c',candidate='514454b3c40e9d0a00a3bc9a0aa5ba22ccd7c6c1',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
const parent='d65367fbbdd14e6952f78fbd487e70ed694f896e';
assert.equal(txt('rev-parse',candidate+'^'),old);const candidateTree=txt('rev-parse',candidate+'^{tree}');assert.equal(candidateTree,'2d9d727995229cefbf55ecb9f12ea2064cf543e0');
const changed=txt('diff-tree','--no-commit-id','--name-only','-r',old,candidate).split(/\r?\n/).sort();
assert.deepEqual(changed,['public/soldiers/modern/comparison-main.js','public/soldiers/modern/origin-score-reference.js','public/soldiers/modern/index.html','tools/check-soldier-modern-browser.mjs'].sort());
const active=JSON.parse(execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/runs?status=in_progress&per_page=25','--jq','.workflow_runs|map({id,name,head_sha,status})'],{encoding:'utf8',timeout:30000}));assert(!active.some(x=>[c,parent,old,candidate].includes(x.head_sha)),'active job on relevant ref');
const pending='refs/heads/worker/c-0001-evidence-pending-clone-route';assert.equal(txt('ls-remote','origin',pending),parent+'\t'+pending);
const workflow=git(['show',c+':.github/workflows/large-db-performance.yml']).toString();assert(!/^\s*push:/m.test(workflow));assert(!/^concurrency:/m.test(workflow));
const prs=JSON.parse(execFileSync('gh',['pr','list','--repo','road2man-cloud/xpiratez-data-atlas','--state','open','--json','number,headRefName','--limit','100'],{encoding:'utf8',timeout:30000}));assert(!prs.some(x=>x.headRefName===branch||'refs/heads/'+x.headRefName===pending));
const verification={schema:'XPZ_C_REV54_UNRESOLVED_ORIGIN_FAST_V1',candidate,tree:candidateTree,changed:Object.fromEntries(changed.map(p=>[p,pin(candidate,p)])),refsBefore:before,priorEvidence:parent,activeAtPublication:active,syntaxPassed:true,browserExecuted:false,fullGatePassed:false,productionPublished:false,reason:'User requested fast implementation. Prior archive had no empty records. No synthetic or live browser test executed.',recordedAt:new Date().toISOString()};
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h;};
const evidence=new Map();
for(const name of ['stage.mjs','publish.mjs'])evidence.set(dir+prefix+name,store(fs.readFileSync(prefix+name)));
evidence.set(dir+prefix+'verification.json',store(Buffer.from(JSON.stringify(verification,null,2)+'\n')));
evidence.set(dir+prefix+'stage.md',store(Buffer.from("# XPZ-C-0001 rev54 unresolved origin implementation / fast track\n\n- Candidate 514454b3c40e9d0a00a3bc9a0aa5ba22ccd7c6c1, parent e7180f4cb80ccf35681d01c6161d35d58d4df69c. Preserve empty-candidate bottleneck evidence after existing hash and field checks; display true birth stats, leave unacquired projections blank, separate Chort-only records, link recorded unresolved conditions and research/search evidence. Does not equate archive bottleneck with a proven current failure. Update cache token and obsolete conditional wrapper selectors.\n- Syntax checked during staging. No fresh browser, empty-record fixture, source audit or full gate executed, by user request for rapid progress. Prior real archive audit had no empty records. Exception acceptance is pending. No game rule/engine data changes.\n- Preserve PR170, main, Pages and independent jobs; no repeated performance dispatch. Candidate and evidence branches advanced only after matching pins.\n\n## Next\n1. Prioritize substantive remaining implementation/integration rather than audit-only cycles. Address current longest Assault Clone route replay/repair if broken; finish captain and standalone graph compatibility and consolidate changes for A adoption.\n2. At final integration, run empty-origin source-consistent fixture (including invalid/missing evidence and actual research/search links) and full required gate once. Do not repeat unchanged focused tests at intermediate implementation stages.\n3. A resolves shared CI install order, adopts pending evidence and current C candidate after reconciling latest main. Official Pages publication remains incomplete.\n")));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name),'existing evidence '+p);m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const evidenceTree=updateTree(txt('rev-parse',parent+'^{tree}'),'',evidence);
for(const [p,h] of evidence)assert.equal(pin(evidenceTree,p),h);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',parent,evidenceTree).split(/\r?\n/).sort(),[...evidence.keys()].sort());
const evidenceCommit=input(['commit-tree',evidenceTree,'-p',parent],'C: record unresolved-origin implementation and deferred acceptance\n');
assert.equal(txt('rev-parse',evidenceCommit+'^'),parent);assert.deepEqual(refs(),before);assert.equal(txt('ls-remote','origin',pending),parent+'\t'+pending);
console.log(JSON.stringify({candidate,evidenceCommit,evidenceTree,evidenceFiles:evidence.size,verification}));
if(process.argv.includes('--publish')){
 console.log(txt('push','--atomic','origin',candidate+':refs/heads/'+branch,evidenceCommit+':'+pending));
 const after=refs();assert.deepEqual(after,{...before,['refs/heads/'+branch]:candidate});assert.equal(txt('ls-remote','origin',pending),evidenceCommit+'\t'+pending);console.log('REMOTE_CONFIRMED '+JSON.stringify({...after,[pending]:evidenceCommit}));
}
