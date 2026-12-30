import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const main='4b4e668da24c60fdc54f6c3c8888642372994d4c',base='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',candidate='859e5b21f6f927d86bd527aff97a818d725e35be',evidence='d9eadb4fbbabb56ce211c27119cf62e3ffa5dcc1',a='20e2eef844bfe93fde567cc867d083821c22bccd',b='2582a7d2a28faba49be8bc817e8c0882d54950de',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',pr170='59a2291c970a02b970b0cf0e56088da81c8da0fb';
const root='docs/parallel-development/evidence/C/',prefix='XPZ-C-0001-rev54-integration-ready-',branch='refs/heads/worker/c-0001-integration-ready-54';
const pins={'refs/heads/main':main,'refs/heads/gh-pages':pages,'refs/heads/worker/c-0001':pr170,'refs/heads/worker/c-0001-cache-rollout-54-4':candidate,'refs/heads/worker/c-0001-evidence-pending-clone-route':evidence,'refs/heads/worker/a-0003-archive-transport':a,'refs/heads/worker/b-0001':b};
const git=(args,opts={})=>execFileSync('git',args,{maxBuffer:96*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...opts});
const txt=(...args)=>git(args).toString().trim(),input=(args,bytes)=>git(args,{input:bytes}).toString().trim(),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin',...Object.keys(pins),branch).split(/\r?\n/).filter(Boolean).map(x=>x.split(/\s+/).reverse()));
assert.deepEqual(refs(),pins);
assert.equal(txt('merge-base',main,candidate),base);
const paths=(x,y)=>txt('diff-tree','--no-commit-id','--name-only','-r',x,y).split(/\r?\n/).filter(Boolean);
const mainPaths=paths(base,main),cPaths=paths(base,candidate),expected=['public/data/soldier-career-normalized-v1-direct.js','public/soldiers/modern/precomputed-research-seeds-v10.js'].sort();
assert.deepEqual(mainPaths.slice().sort(),expected);assert.equal(cPaths.length,115);assert(!mainPaths.some(p=>cPaths.includes(p)));
for(const p of ['docs/parallel-development/README.md','docs/parallel-development/ledger.json','.github/workflows/pages.yml'])assert.equal(pin(candidate,p),pin(main,p),p);
const entries=(r,p='')=>new Map(git(['ls-tree','-r','-z',r,...(p?['--',p]:[])]).toString().split('\0').filter(Boolean).map(x=>{const [head,name]=x.split('\t');return [name,head]}));
const cm=entries(candidate),mm=entries(main),am=entries(a),bm=entries(b),ee=entries(evidence,root);
assert.equal(ee.size,446);assert(![...ee].some(([p])=>cm.has(p)||mm.has(p)));
const overlap=(other)=>cPaths.filter(p=>other.get(p)!==mm.get(p)).map(p=>({path:p,main:mm.get(p)||null,candidate:cm.get(p)||null,other:other.get(p)||null,same:cm.get(p)===other.get(p)}));
const aOverlap=overlap(am),bOverlap=overlap(bm);
const workflow='.github/workflows/large-db-performance.yml',workflowBlob=pin(a,workflow),yaml=git(['show',a+':'+workflow]).toString();
assert.equal(workflowBlob,'8d7bcc0d04ce5e359c964e71a0aa8d054a583d93');assert(yaml.indexOf('npm install --no-save')>=0&&yaml.indexOf('npm install --no-save')<yaml.indexOf('npm run check:all'));assert(yaml.includes('js-yaml@4.1.0'));assert(!/^\s*push:/m.test(yaml));
const active=JSON.parse(execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/runs?status=in_progress&per_page=25','--jq','.workflow_runs|map({id,name,head_sha,status})'],{encoding:'utf8',timeout:30000}));assert(!active.some(x=>[candidate,evidence,pr170].includes(x.head_sha)));
const changes=new Map();
for(const p of mainPaths){assert.equal(cm.get(p),entries(base,p).get(p));changes.set(p,mm.get(p));}
changes.set(workflow,am.get(workflow));
for(const [p,h] of ee)changes.set(p,h);
const manifest={schema:'XPZ_C_REV54_REVIEW_INTEGRATION_V1',main,base,candidate,evidence,aWorkflowSource:a,bSnapshot:b,pr170,pages,branch,mainPaths:mainPaths.map(p=>({path:p,entry:mm.get(p),matchesA:mm.get(p)===am.get(p)})),candidatePaths:cPaths.map(p=>({path:p,entry:cm.get(p)||null})),evidenceFiles:ee.size,workflow:{path:workflow,blob:workflowBlob,adoptedFromExistingA:true,executed:false},aOverlap,bOverlap,overlapMethod:'Conservative main-relative tree comparison, not merge conflict proof; local histories lack merge base for A/B snapshots. A/B whole trees not merged.',activeAtStage:active,checks:{treeOnly:true,browser:false,fullGate:false,production:false},next:['A reconcile listed A/B divergent paths, especially archive transport/comparison-main and engine, with this isolated review candidate; preserve A and B work and source identity.','Use existing corrected install-before-check CI from A on integrated head; do not dispatch stale PR170.','Run final integrated gate once including deferred empty-origin, direct chronology, captain, graph; then A-only main/Pages adoption and published witness verification.']};
const note='# XPZ-C-0001 rev54 integrated review candidate\n\n'+
'Source '+candidate+' plus latest main '+main+' (two nonoverlapping data/seed paths) and '+ee.size+' existing C evidence files from '+evidence+'. Adopt exact pre-existing A CI dependency-order workflow '+workflowBlob+' from '+a+' only in this isolated review branch. No new CI repair written; no CI dispatched. Main/ledger/Pages and all existing worker heads remain untouched. Preserve exact evidence files, not the detached evidence branch tree or unrelated workflows.\n\n'+
'115 C candidate source/test changes retained. A/B branches are NOT merged; compare their main-relative path inventory in the manifest and reconcile with A. Overlaps '+aOverlap.length+' A / '+bOverlap.length+' B, including identical entries; these are not proven merge conflicts. Local partial histories did not establish a shared merge base for those branches. No browser, actual engine integration replay, full gate or operating deployment performed. Changed main seeds may affect earlier focused results.\n\n'+
'Next: A integrates overlapping source changes and uses existing fixed CI, then one final mandatory gate and Pages/live witness check. Do not repeat old isolated proofs. No promotion or merge without A authority.\n';
const store=(p,bytes)=>{const h=input(['hash-object','-w','--stdin'],bytes);changes.set(p,'100644 blob '+h);};
store(root+prefix+'manifest.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));store(root+prefix+'stage.md',Buffer.from(note));store(root+prefix+'stage.mjs',fs.readFileSync(prefix+'stage.mjs'));
function updateTree(tree,base,delta){const m=new Map(git(['ls-tree','-z',tree]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of delta){const [name,...rest]=p.slice(base.length).split('/');if(!rest.length){m.set(name,h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,group] of groups){const prior=m.get(name);assert(!prior||prior.startsWith('040000 tree '));const subtree=prior?prior.split(' ')[2]:input(['mktree','-z','--missing'],'');m.set(name,'040000 tree '+updateTree(subtree,base+name+'/',group));}return input(['mktree','-z','--missing'],[...m].map(([name,h])=>h+'\t'+name+'\0').join(''));}
const tree=updateTree(txt('rev-parse',candidate+'^{tree}'),'',changes);
const got=entries(tree);for(const [p,h] of changes)assert.equal(got.get(p),h,p);
for(const [p,h] of cm)if(!changes.has(p))assert.equal(got.get(p),h,p);
assert.deepEqual(paths(candidate,tree).sort(),[...changes.keys()].sort());assert.equal(pin(tree,'docs/parallel-development/ledger.json'),pin(main,'docs/parallel-development/ledger.json'));
const head=input(['commit-tree',tree,'-p',main,'-p',candidate],'C: prepare latest-main review integration with immutable evidence and existing A CI fix\n');
console.log(JSON.stringify({head,tree,branch,main,candidate,evidence,changedFromCandidate:changes.size,candidatePaths:cPaths.length,mainPaths,evidenceFiles:ee.size,aOverlap:aOverlap.length,bOverlap:bOverlap.length,aDifferent:aOverlap.filter(x=>!x.same).length,bDifferent:bOverlap.filter(x=>!x.same).length,workflowBlob,active,verifiedScope:'tree only'}));
assert.deepEqual(refs(),pins);
if(process.argv.includes('--publish')){console.log(git(['push','origin',head+':'+branch],{env:{...process.env,GIT_NO_LAZY_FETCH:'0'}}).toString());assert.deepEqual(refs(),{...pins,[branch]:head});console.log('REMOTE_CONFIRMED '+JSON.stringify({...pins,[branch]:head}));}
