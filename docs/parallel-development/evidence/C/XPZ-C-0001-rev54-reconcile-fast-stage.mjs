import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const old='3a52ec285f2617d528e977bb4299eae774d1d831',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',a='20e2eef844bfe93fde567cc867d083821c22bccd',b='2582a7d2a28faba49be8bc817e8c0882d54950de',branch='refs/heads/worker/c-0001-integration-ready-54',root='docs/parallel-development/evidence/C/',prefix='XPZ-C-0001-rev54-reconcile-fast-';
const pins={'refs/heads/main':main,'refs/heads/gh-pages':'28cfd2f026123f4915c057dd7b8726eb11aa221b','refs/heads/worker/c-0001':'59a2291c970a02b970b0cf0e56088da81c8da0fb','refs/heads/worker/c-0001-cache-rollout-54-4':'859e5b21f6f927d86bd527aff97a818d725e35be','refs/heads/worker/c-0001-evidence-pending-clone-route':'d9eadb4fbbabb56ce211c27119cf62e3ffa5dcc1','refs/heads/worker/a-0003-archive-transport':a,'refs/heads/worker/b-0001':b,[branch]:old};
const git=(args,opts={})=>execFileSync('git',args,{maxBuffer:96*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...opts});
const txt=(...args)=>git(args).toString().trim(),input=(args,bytes)=>git(args,{input:bytes}).toString().trim(),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin',...Object.keys(pins)).split(/\r?\n/).filter(Boolean).map(x=>x.split(/\s+/).reverse()));
assert.deepEqual(refs(),pins);
const prior=JSON.parse(git(['show',old+':'+root+'XPZ-C-0001-rev54-integration-ready-manifest.json']).toString());
assert.equal(prior.aWorkflowSource,a);assert.equal(prior.bSnapshot,b);
const reasons={
 'public/branch-soldier-atlas-table.css':'C includes A mobile origin visibility and 640px breakpoint, plus graph dialog width and 85px header.',
 'public/soldiers/modern/acquisition-tech-view.js':'C retains A trainingChronologyOutput marker; only four current engine cache tokens differ.',
 'public/soldiers/modern/app.js':'C retains A functional source with refreshed imports; old entry not activated.',
 'public/soldiers/modern/comparison-main.js':'C retains A transport, terminal reader, source and campaign checks; adds numeric validation, lazy references and unresolved evidence. Keep stronger checks.',
 'public/soldiers/modern/index.html':'C retains unified table and terminal detail; adds archive readers and cache keys.',
 'tools/check-site-functional.mjs':'Adopt exact A file: legacy research explicit switch, 2.1 redirect, registry fail-closed, targeted raw fallback and weapon research cross-link.',
 'tools/check-soldier-chort-readiness-browser.mjs':'Keep C source-backed contract instead of old hardcoded selectors; integrated browser acceptance deferred.',
 'tools/check-soldier-modern-browser.mjs':'A main-relative change is .mjs MIME only, already present in C; preserve migrated mandatory checks.',
 'public/soldiers/modern/specimen-supply.js':'C includes B prison receipt bound, map claim normalization, fixed-placement flag restriction and funds/functions guard; additionally preserves residence projection and receipt identity. No rollback.'
};
const site='tools/check-site-functional.mjs';
const decisions=[...prior.aOverlap,...prior.bOverlap].filter(x=>!x.same).map(x=>{assert(reasons[x.path]);assert.equal(pin(old,x.path),x.candidate.split(' ')[2]);const adopt=x.path===site;return {path:x.path,choice:adopt?'adopt-existing-A':'retain-C',before:pin(old,x.path),other:x.other.split(' ')[2],after:adopt?pin(a,x.path):pin(old,x.path),reason:reasons[x.path]};});
assert.equal(decisions.length,9);assert.equal(decisions.filter(x=>x.choice==='adopt-existing-A').length,1);
const bytes=git(['show',a+':'+site]);execFileSync(process.execPath,['--input-type=module','--check'],{input:bytes,stdio:['pipe','pipe','pipe'],timeout:15000});
const active=JSON.parse(execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/runs?status=in_progress&per_page=25','--jq','.workflow_runs|map({id,name,head_sha,status})'],{encoding:'utf8',timeout:30000}));assert(!active.some(x=>x.head_sha===old));
const changes=new Map([[site,'100644 blob '+pin(a,site)]]);
const manifest={schema:'XPZ_C_REV54_RECONCILE_FAST_V1',old,main,a,b,decisions,adopted:1,retained:8,activeAtStage:active,checks:{syntax:true,browser:false,fullGate:false,production:false},limitations:'Nine shared path source decisions only. A and B full branch trees, A transport workflow/tool additions and latest effective seeds are not adopted here. No A/B merge base established locally. Not an integrated runtime certification.',next:['A review source decisions; reconcile A archive producer/Pages transport tools and B bounded specimen proposals and newer seeds with latest main in assigned A integration branch. Do not blindly copy generated data or unrelated F11 workflow deletions.','Use corrected CI already present in C review candidate. Run one integrated required gate after A reconciliation; no repeat old isolated checks.','A-only main adoption and Pages/live acceptance.']};
const note='# XPZ-C-0001 rev54 overlap reconciliation\n\nAdopted exact existing A site functional test. Preserved eight C supersets/current migrations: '+decisions.filter(x=>x.choice==='retain-C').map(x=>x.path).join(', ')+'. Detailed nine file decisions in manifest. No full A/B branch merge, engine replay, browser run or deployment certification. Existing main, A/B/C source and evidence refs and PRs untouched. Next A integrates archive producer/Pages transport and bounded specimen inputs with latest main, then a single final gate. Preserve independent runs.\n';
function store(p,bytes){changes.set(p,'100644 blob '+input(['hash-object','-w','--stdin'],bytes));}
store(root+prefix+'manifest.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));store(root+prefix+'stage.md',Buffer.from(note));store(root+prefix+'stage.mjs',fs.readFileSync(prefix+'stage.mjs'));
function updateTree(tree,base,delta){const m=new Map(git(['ls-tree','-z',tree]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of delta){const [name,...rest]=p.slice(base.length).split('/');if(!rest.length){m.set(name,h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,group] of groups){const prior=m.get(name);assert(!prior||prior.startsWith('040000 tree '));const subtree=prior?prior.split(' ')[2]:input(['mktree','-z','--missing'],'');m.set(name,'040000 tree '+updateTree(subtree,base+name+'/',group));}return input(['mktree','-z','--missing'],[...m].map(([name,h])=>h+'\t'+name+'\0').join(''));}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',changes);
for(const d of decisions)assert.equal(pin(tree,d.path),d.after);
const head=input(['commit-tree',tree,'-p',old],'C: reconcile A and B shared paths and adopt existing functional gate\n');
assert.deepEqual(refs(),pins);
console.log(JSON.stringify({head,tree,adopted:site,retained:8,evidenceFiles:3,active}));
console.log(git(['push','origin',head+':'+branch],{env:{...process.env,GIT_NO_LAZY_FETCH:'0'}}).toString());
assert.deepEqual(refs(),{...pins,[branch]:head});console.log('REMOTE_CONFIRMED '+JSON.stringify({...pins,[branch]:head}));
