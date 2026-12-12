import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const prefix='XPZ-C-0001-rev54-assault-acquisition-',dir='docs/parallel-development/evidence/C/';
const old='83a061cf0fd14bb89bdd145f498a43c5ecc94043',candidate='acf48345506f3842897070908b41866ea7189445',c='fb823f1a5fe572b9f942676ec50416ee86184cc4',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
const pass=JSON.parse(fs.readFileSync(prefix+'retest-result.json')),fail=JSON.parse(fs.readFileSync(prefix+'all-result.json'));
assert.equal(txt('rev-parse',candidate+'^'),old);const candidateTree=txt('rev-parse',candidate+'^{tree}');assert.equal(candidateTree,'5581b669630b178fe3284509561b3d51ec3eb244');
const changed=txt('diff-tree','--no-commit-id','--name-only','-r',old,candidate).split(/\r?\n/).sort();
const expected=['public/branch-soldier-atlas-career.js','public/soldiers/modern/acquisition-paths.js','public/soldiers/modern/comparison-main.js','public/soldiers/modern/index.html','tools/check-assault-acquisition-contract.mjs','tools/check-soldier-modern-browser.mjs'].sort();assert.deepEqual(changed,expected);
assert.equal(pass.candidate,candidate);assert.equal(pass.ok,true);assert.equal(pass.cases.ok,true);assert.equal(pass.cases.scripts.length,4);assert.equal(pass.cases.buyCost,125000);assert.equal(pass.cases.egypt,12);assert.equal(pass.cases.speech,3);assert.equal(pass.cases.navigation,'manufacture:STR_ROGUE_CLONE_RECRUITMENT');assert.deepEqual(pass.cases.errors,[]);assert.deepEqual(pass.serverErrors,[]);assert.deepEqual(pass.httpErrors,[]);
assert.equal(pass.testBlob,pin(candidate,'tools/check-assault-acquisition-contract.mjs'));assert.equal(pass.module,pin(candidate,'public/soldiers/modern/acquisition-paths.js'));assert.equal(pass.style,pin(candidate,'public/branch-soldier-atlas-career.js'));
const tree=new Map(git(['ls-tree','-r','-z',candidate]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
let exact=0,generated=0;const checked=new Set();
for(const r of pass.requests){if(r.generated){assert.equal(r.p,'public/data/soldier-source-catalog.json.gz');assert.equal(hash(gzipSync(git(['show',candidate+':'+r.p.slice(0,-3)]),{level:9})),r.blob);generated++;}else{assert.equal(tree.get(r.p),r.blob,r.p);exact++;checked.add(r.blob);}}
for(const p of ['docs/parallel-development/ledger.json','.github/workflows/pages.yml','public/data/research-v2-index.json','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/soldiers/modern/logical-research-route.js','public/soldiers/modern/acquisition-tech-view.js','tools/check-ogre-recruitment-contract.mjs','tools/check-research-v2-relations-contract.mjs'])assert.equal(pin(candidate,p),pin(old,p),p);
const active=JSON.parse(execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/runs?status=in_progress&per_page=25','--jq','.workflow_runs|map({id,name,head_sha,status})'],{encoding:'utf8',timeout:30000}));assert.deepEqual(active,[]);
const verification={schema:'XPZ_C_REV54_ASSAULT_VERIFICATION_V1',candidate,tree:candidateTree,changed:Object.fromEntries(changed.map(p=>[p,pin(candidate,p)])),exactRequests:exact,generatedRequests:generated,distinctRequestBlobs:checked.size,verifiedAssets:pass.verifiedAssets,testFinishedAt:pass.finishedAt,test:pass.cases,initialFailure:{candidate:fail.candidate,error:fail.error},refsBefore:before,fullGatePassed:false,productionPublished:false,verifiedAt:new Date().toISOString()};
const note=`# XPZ-C-0001 rev54 Assault Clone source acquisition detail

- Candidate ${candidate}, parent ${old}, tree ${candidateTree}. Current comparison-table recruitment cell now opens the existing source acquisition renderer lazily in the existing dialog. No game rules, extracted data or growth calculation modified. Distinguishes research from item/facility/country and other typed event conditions; related origin links navigate to actual filtered birth rows. Research links target declared research DB; individual link navigation not fully exercised. Source-only detail is separate from chronological recruitment replay; no real acquisition certification.
- Focused browser: ${pass.requests.length} HTTP requests, ${pass.verifiedAssets} verified assets, zero page/HTTP/server errors; ${exact} exact Git request records, ${generated} reproducibly generated gzip records. Original failed run preserved: nested summary locator matched eight elements; corrected to direct summary only and retested. No prior successful focused gate rerun.
- Source: manufacture 10000, raw time 1, one license, license research cost 3, research specimen not destroyed; shop 125000 with STR_CLEO_CHALLENGE_COMPLETED; Egypt 12 licenses at month 0 and country condition; Thebes speech 3 licenses plus direct research grant, four independent scripts with 23% execution checks (not unconditional event probabilities). Third script requires STR_WAR_BARRACKS; first negative STR_THE_GREAT_CAUSE. Independent branch evidence, mobile width 390 and actual Rogue Clone link verified. Catgirl link presence verified, navigation not tested.
- Mandatory soldier browser wrapper calls focused acquisition contract and replaces only superseded provenance/acquisition block. Historical clone maximum/depth, equal-vector, Chort, poltergeist and other legacy checks still retained. Standalone graphical acquisition tech viewer and old app regression not migrated/tested. Existing Ogre and other previous gates were not rerun. No main/gh-pages write, no full gate certification; latest main input adoption and failed performance run remain separate.
- Candidate/evidence refs must be verified after atomic push; this note itself is not deployment proof.

## Next
1. Migrate earliest remaining obsolete Assault Clone filters and archived longest-depth/default-candidate/equal-vector assertions to current origin, historical depth, score and route dialogs; use raw candidate source IDs and distinguish current replay from past cap. Preserve Chort separation and actual click navigation.
2. Migrate standalone acquisition tech viewer graph and training redirects to current detail consumers, preserving AND/OR and source evidence. Verify remaining research and catgirl navigation, legacy renderer regression, and positive reopening if present.
3. Resolve remaining mandatory old Chort, Poltergeist and pruning assertions; investigate performance run 48518230346, integrate current main data only with A adoption, then full Pages gate and operating site verification.

`;
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h;};
const evidence=new Map();
for(const name of ['stage.mjs','fixture.mjs','all-result.json','retest-result.json','publish.mjs'])evidence.set(dir+prefix+name,store(fs.readFileSync(prefix+name)));
for(const [name,p] of [['renderer.js','public/soldiers/modern/acquisition-paths.js'],['contract.mjs','tools/check-assault-acquisition-contract.mjs']])evidence.set(dir+prefix+name,store(git(['show',candidate+':'+p])));
evidence.set(dir+prefix+'verification.json',store(Buffer.from(JSON.stringify(verification,null,2)+'\n')));
evidence.set(dir+prefix+'stage.md',store(Buffer.from(note)));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name),'existing evidence '+p);m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const evidenceTree=updateTree(txt('rev-parse',c+'^{tree}'),'',evidence);
for(const [p,h] of evidence)assert.equal(pin(evidenceTree,p),h);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',c,evidenceTree).split(/\r?\n/).sort(),[...evidence.keys()].sort());
const evidenceCommit=input(['commit-tree',evidenceTree,'-p',c],'C: record Assault Clone acquisition source browser proof and remaining contracts\n');
assert.equal(txt('rev-parse',evidenceCommit+'^'),c);assert.deepEqual(refs(),before);
console.log(JSON.stringify({candidate,evidenceCommit,evidenceTree,evidenceFiles:evidence.size,verification}));
if(process.argv.includes('--publish')){
 console.log(txt('push','--atomic','origin',candidate+':refs/heads/'+branch,evidenceCommit+':refs/heads/worker/c-0001'));
 const after=refs();assert.deepEqual(after,{...before,['refs/heads/'+branch]:candidate,'refs/heads/worker/c-0001':evidenceCommit});console.log('REMOTE_CONFIRMED '+JSON.stringify(after));
}
