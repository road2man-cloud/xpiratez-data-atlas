// Materialize exact previously verified cache plan as an isolated Git release candidate.
// Only Git objects are built; no worktree, main, Pages or other worker refs are changed.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
const main='3fc950addc5760a9beef8e44ac138bcdeb4778a5',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='acb59a92c1832d812582809bc26e3828f00e67a0',c='09a4c7a6b5902f8ee1a8d5633859937e9781f186';
const local='D:/xpiratez-data-atlas',repo='road2man-cloud/xpiratez-data-atlas';
const core='public/research-v2/forward/forward-core.js',frontier='public/research-v2/forward/incremental-lab-frontier.mjs';
const planPath='docs/parallel-development/evidence/C/XPZ-C-0001-rev54-whole-candidate-cache-result.json';
const aPath='docs/parallel-development/evidence/A/forward-fast-20261208/';
const token='xpz-c-whole-candidate-54-2';
const opts={maxBuffer:192*1024*1024,timeout:30000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pin=(r,p)=>git(['rev-parse',r+':'+p]).toString().trim();
const cache=new Map();
function exact(p,h){
 if(cache.has(h))return cache.get(h);
 let b;
 try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}
 for(const args of [['-C',local],[]]){if(b)break;try{const x=git([...args,'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){const r=JSON.parse(execFileSync('gh',['api','repos/'+repo+'/git/blobs/'+h],opts));assert.equal(r.sha,h);b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size)}
 assert.equal(hash(b),h,p);cache.set(h,b);return b;
}
function rewrite(b,edges){const lines=b.toString().split('\n'),groups=new Map();for(const x of edges){const k=JSON.stringify([x.line,x.old,x.new]);groups.set(k,(groups.get(k)||0)+1)}for(const [k,n] of groups){const [line,from,to]=JSON.parse(k),s=lines[line-1];assert.equal(s.split(from).length-1,n,k);lines[line-1]=s.split(from).join(to);}return Buffer.from(lines.join('\n'))}
const latestMain='5e4535dbf8a4867157b6fbd1660c477034f5e55e',currentC='8c09f721175e53fe1935d10dab1842a6ee7743d7',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',fastHead='279ff24c01ef2186171f51dfbadb65805881e1bc',branch='worker/c-0001-cache-rollout-54-4';
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208','refs/heads/worker/b-0001','refs/heads/worker/d-0001','refs/heads/worker/d-0002','refs/heads/'+branch]).toString().trim().split(/\r?\n/).map(l=>l.split(/\s+/).reverse()));
const before=refs();const expected={main:latestMain,'gh-pages':pages,'worker/c-0001':currentC,'worker/a-0003-effective-identity':base,'worker/a-0003-forward-fast-20261208':fastHead,'worker/b-0001':'26feb7083217a0ec87bd1ad8c2f843642c13fa6c','worker/d-0001':'340c4a19d04085fad0c3127c4e5878a2cd5f5838','worker/d-0002':'2ab1d17a1d146c94726fd8e97b292ba565681895'};
for(const [k,v] of Object.entries(expected))assert.equal(before['refs/heads/'+k],v,k);
assert(!before['refs/heads/'+branch],'candidate branch already exists; do not duplicate');
const ledger=pin(latestMain,'docs/parallel-development/ledger.json');assert.equal(ledger,'019ca16ba32252f95af0b746d1c9dc8ddee8092c');
const approvedPlanPath='docs/parallel-development/evidence/C/XPZ-C-0001-rev54-main-prefix-cache-delta-result.json';
const rp=exact(approvedPlanPath,pin(currentC,approvedPlanPath));assert.equal(hash(rp),'f84f8ea0e79add20ba9ecc7b7af242097b5e1b0e');
const target=JSON.parse(rp);assert(target.ok);assert.equal(target.main,latestMain);assert.equal(target.base,base);assert.equal(target.fastHead,fastHead);assert.equal(target.token,'xpz-c-whole-candidate-54-4');assert.equal(target.blobs.length,63);assert.equal(target.rewrites.length,108);
const pb=exact(planPath,pin(c,planPath));assert.equal(hash(pb),'68f7d451c38c271a09ea1382c28e6f725a6274ea');const plan=JSON.parse(pb);
const result={schema:'XPZ_C_REV54_MATERIALIZED_CACHE_RELEASE_V1',main:latestMain,base,fastHead,c:currentC,pages,ledger,branch,planBlob:hash(rp),token:target.token,checks:[],refsBefore:before,adoptedByA:false,productionPublished:false,browserGatePassed:false};
const check=t=>{result.checks.push(t);console.log('PASS '+t)};
try{
const effective=new Map(),patchLog=[];
for(const x of plan.blobs)effective.set(x.path,exact(x.path,x.before));
const patchRoots=new Set(plan.rootEngineBlobs.map(x=>x.path)),bInput=plan.patchInputs.find(x=>x.path.startsWith('docs/'));
const vf={readFileSync(p){const b=effective.get(p)||(p===bInput.path?exact(p,bInput.blob):null);assert(b,p);return b},writeFileSync(p,b){assert(patchRoots.has(p),p);effective.set(p,Buffer.from(b))}};
for(const name of ['shared','hardened']){const x=plan.patchInputs.find(x=>x.path.endsWith('residence-'+name+'-patch.mjs'));assert(x);const code=exact(x.path,x.blob).toString().replace(/^import .*;\r?$/gm,'');vm.runInNewContext(code,{fs:vf,assert,createHash,Buffer,process:{argv:['node',x.path,bInput.path]},console:{log:(...a)=>patchLog.push(a.join(' '))}},{filename:x.path,timeout:10000})}
for(const x of plan.mainDelta)effective.set(x.path,exact(x.path,x.newMain));
effective.set(core,exact(core,pin(fast,core)));effective.set(frontier,exact(frontier,pin(fast,frontier)));
for(const x of target.blobs){if(x.path==='public/data/soldier-career-normalized-v1-direct.js'||x.path==='public/soldiers/modern/precomputed-research-seeds-v10.js')effective.set(x.path,exact(x.path,x.effective));}
assert.equal(effective.size,target.blobs.length);
const changes=new Map(),all=[];
for(const x of target.blobs){
 const b=effective.get(x.path);assert(b,x.path);assert.equal(hash(b),x.effective,x.path);
 const r=rewrite(b,target.rewrites.filter(e=>e.from===x.path));assert.equal(hash(r),x.rollout,x.path);
 let actualMain=null;try{actualMain=pin(latestMain,x.path)}catch{}
 assert.equal(actualMain,x.latestMain,x.path+' main blob');
 const entry={path:x.path,sha:x.rollout,bytes:r.length,changed:actualMain!==x.rollout};
 if(entry.changed){assert(x.path.startsWith('public/'));assert.equal(git(['hash-object','-w','--stdin'],{input:r}).toString().trim(),x.rollout,x.path);changes.set(x.path,x.rollout);}
 all.push(entry);
}
assert.equal(changes.size,61);check('materialized all 63 planned bytes; stored exactly 61 changed/new blobs in local Git object database');
// Rebuild only changed tree paths; do not use a worktree or replace unrelated files.
function updateTree(tree,prefix,entries){
 const map=new Map((tree?git(['ls-tree','-z',tree]).toString(): '').split('\0').filter(Boolean).map(line=>{const [head,name]=line.split('\t');const [mode,type,sha]=head.split(' ');return [name,{mode,type,sha}]}));
 const groups=new Map();
 for(const [p,h] of entries){const rest=p.slice(prefix.length),parts=rest.split('/'),name=parts[0];if(parts.length===1){const previous=map.get(name);assert(!previous||previous.type==='blob');map.set(name,{mode:previous?.mode||'100644',type:'blob',sha:h});}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}
 for(const [name,children] of groups){const old=map.get(name);assert(!old||old.type==='tree');map.set(name,{mode:'040000',type:'tree',sha:updateTree(old?.sha,prefix+name+'/',children)});}
 const listing=[...map].map(([name,e])=>e.mode+' '+e.type+' '+e.sha+'\t'+name+'\0').join('');
 return git(['mktree','-z','--missing'],{input:listing}).toString().trim();
}
const parentTree=git(['rev-parse',latestMain+'^{tree}']).toString().trim(),tree=updateTree(parentTree,'',changes);
const diff=git(['diff-tree','--no-commit-id','--name-only','-r','-z',parentTree,tree]).toString().split('\0').filter(Boolean).sort();
assert.deepEqual(diff,[...changes.keys()].sort());
for(const x of all)assert.equal(pin(tree,x.path),x.sha,x.path);
assert.equal(pin(tree,'docs/parallel-development/ledger.json'),ledger);
assert.equal(pin(tree,'.github/workflows/pages.yml'),pin(latestMain,'.github/workflows/pages.yml'));
check('actual candidate tree matches saved plan on all 63 files and changes no nonplanned path or gate/ledger');
const message='C: materialize pinned rev54 cache rollout candidate (not admitted)\n\nBase-main: '+latestMain+'\nC-evidence: '+currentC+'\nPlan-blob: '+hash(rp)+'\nCache-token: '+target.token+'\nPublication-gate: pending A adoption and full browser verification.\n';
const commit=git(['commit-tree',tree,'-p',latestMain],{input:message}).toString().trim();
const actual=git(['show','-s','--format=%H %P %T',commit]).toString().trim().split(' ');assert.deepEqual(actual,[commit,latestMain,tree]);
check('actual isolated release commit created with exact current main parent');
result.commit=commit;result.tree=tree;result.parentTree=parentTree;result.files=all.length;result.changed=diff;result.rewrites=target.rewrites.length;result.html=target.candidate.html;result.objectsVerified=cache.size;result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);console.log('RESULT '+JSON.stringify(result));if(!result.ok||!result.refsUnchanged)process.exitCode=1;}
