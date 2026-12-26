import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const oldMain='5e4535dbf8a4867157b6fbd1660c477034f5e55e',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',old='f58df4e13322a3d69039b8f58c489322a0964ed4',c='ae22d70b2b4fcab435c78aa25d5274bbe0cdb71d',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4',token='xpz-c-whole-candidate-54-5';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const txt=(...a)=>git(a).toString().trim();
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const expected={'refs/heads/main':main,'refs/heads/gh-pages':pages,'refs/heads/worker/c-0001':c,'refs/heads/worker/a-0003-effective-identity':a,['refs/heads/'+branch]:old};
const result={schema:'XPZ_C_REV54_STAGE_RELEASE_GATES_V1',main,oldMain,old,c,a,pages,branch,token,checks:[],dataDelta:[],files:[],testPatches:[],productionPublished:false,browserGatePassed:false};
const check=t=>{result.checks.push(t);console.log('PASS '+t)};
const bytes=new Map();
function exact(h,p){if(bytes.has(h))return bytes.get(h);let b;for(const args of [[],['-C','D:/xpiratez-data-atlas']]){try{const x=git([...args,'cat-file','blob',h]);if(hash(x)===h){b=x;break}}catch{}}if(!b){b=git(['cat-file','blob',h],{env:{...process.env,GIT_NO_LAZY_FETCH:'0'},timeout:120000});}assert.equal(hash(b),h,p);bytes.set(h,b);return b;}
function save(b){const h=hash(b);assert.equal(txtHash(b),h);return h;}
function txtHash(b){return git(['hash-object','-w','--stdin'],{input:b}).toString().trim()}
function tree(ref){return new Map(git(['ls-tree','-r','-z',ref]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');const [mode,type,sha]=h.split(' ');return [p,{mode,type,sha}]}))}
function updateTree(t,prefix,entries){const m=new Map((t?git(['ls-tree','-z',t]).toString():'').split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');const [mode,type,sha]=h.split(' ');return [n,{mode,type,sha}]})),groups=new Map();for(const [p,h] of entries){const parts=p.slice(prefix.length).split('/'),n=parts[0];if(parts.length===1){assert(!m.has(n)||m.get(n).type==='blob');m.set(n,{mode:m.get(n)?.mode||'100644',type:'blob',sha:h})}else{if(!groups.has(n))groups.set(n,[]);groups.get(n).push([p,h])}}for(const [n,g] of groups){const prior=m.get(n);assert(!prior||prior.type==='tree');m.set(n,{mode:'040000',type:'tree',sha:updateTree(prior?.sha,prefix+n+'/',g)})}return git(['mktree','-z','--missing'],{input:[...m].map(([n,e])=>e.mode+' '+e.type+' '+e.sha+'\t'+n+'\0').join('')}).toString().trim()}
try{
 const before=refs();assert.deepEqual(before,expected);result.refsBefore=before;
 const ledger=pin(main,'docs/parallel-development/ledger.json');assert.equal(ledger,'019ca16ba32252f95af0b746d1c9dc8ddee8092c');result.ledger=ledger;
 const planPath='docs/parallel-development/evidence/C/XPZ-C-0001-rev54-main-prefix-cache-delta-result.json',ph=pin(c,planPath);assert.equal(ph,'f84f8ea0e79add20ba9ecc7b7af242097b5e1b0e');const plan=JSON.parse(exact(ph,planPath));assert.equal(plan.main,oldMain);assert.equal(plan.token,'xpz-c-whole-candidate-54-4');assert.equal(plan.blobs.length,63);assert.equal(plan.rewrites.length,108);
 const dataPaths=['public/data/soldier-career-normalized-v1-direct.js','public/soldiers/modern/precomputed-research-seeds-v10.js'];assert.deepEqual(txt('diff','--name-only',oldMain,main).split(/\r?\n/),dataPaths);
 const candidate=tree(old),base=tree(main),previous=tree(oldMain),changes=new Map(),planned=new Map(plan.blobs.map(x=>[x.path,x]));
 for(const x of plan.blobs){assert.equal(candidate.get(x.path)?.sha,x.rollout,x.path);assert.equal(previous.get(x.path)?.sha??null,x.latestMain,x.path+' previous main')}
 check('existing staged candidate retained, all 63 plan paths pinned; latest main changes only two data modules');
 const count=(b,t)=>b.toString().split(t).length-1;
 for(const x of plan.blobs){
  let h=x.rollout;
  const e=plan.rewrites.filter(y=>y.from===x.path);
  if(dataPaths.includes(x.path)){
   assert(!e.length);h=base.get(x.path).sha;assert.notEqual(h,x.rollout);const b=exact(h,x.path);result.dataDelta.push({path:x.path,from:x.rollout,to:h,bytes:b.length});
  }else if(e.length){
   const b=exact(h,x.path),s=b.toString();assert.equal(count(b,plan.token),e.length,x.path+' token count');
   const next=Buffer.from(s.split(plan.token).join(token));assert.equal(count(next,token),e.length);assert.equal(next.toString().split(token).join(plan.token),s);h=save(next);
  }
  if(h!==base.get(x.path)?.sha)changes.set(x.path,h);
  result.files.push({path:x.path,from:x.rollout,to:h,latestMain:base.get(x.path)?.sha??null,rewrites:e.length});
 }
 assert.equal(result.files.reduce((n,x)=>n+x.rewrites,0),108);assert.equal(changes.size,61);
 check('incremental new main data + 108 exact token substitutions; no replay or duplicate full reconstruction');
 // Reuse A's existing completion-gate migration intact; no duplicate implementation.
 const full='tools/check-atlas-completion-browser.mjs',af=pin(a,full);assert.equal(af,'95fa29e596cc96da9eeb1d8089d37508f909b6de');
 const as=exact(af,full).toString();assert(as.includes("'.mjs':'text/javascript; charset=utf-8'")&&as.includes("Existing detail-panel coverage is unresolved")&&as.includes("if(process.argv.includes('--scope-only'))"));changes.set(full,af);result.testPatches.push({path:full,from:base.get(full).sha,to:af,kind:'reuse exact A full-gate migration'});
 // Repair only actual MIME omissions in the remaining invoked fixture servers;
 // preserve their semantic assertions and fail-closed workflow order.
 const gate=exact(pin(main,'.github/workflows/pages.yml'),'.github/workflows/pages.yml').toString();
 const gates=[...gate.matchAll(/node (tools\/check-[\w-]+\.mjs)(?: --local)?/g)].map(x=>x[1]);
 const targets=[...new Set(gates.filter(p=>/browser|functional|progressive-reader/.test(p)))].filter(p=>p!==full);
 for(const p of targets){
  const h=base.get(p)?.sha;assert(h,p);const b=exact(h,p),s=b.toString();let next=s,kinds=[];
  const map=s.match(/(['"])\.js\1\s*:\s*(['"])text\/javascript; charset=utf-8\2/);
  if(map&&!/['"]\.mjs['"]\s*:/.test(s)){next=next.replace(map[0],map[0]+','+map[1]+'.mjs'+map[1]+':'+map[2]+'text/javascript; charset=utf-8'+map[2]);kinds.push('add missing MJS MIME')}
  if(p.endsWith('/check-research-tech-browser.mjs')){const n=(next.match(/\/research\/#research=/g)||[]).length;assert.equal(n,3);next=next.replaceAll('/research/#research=','/research/?version=legacy#research=');kinds.push('three explicit legacy test navigations')}
  if(next!==s){const nb=Buffer.from(next),nh=save(nb);changes.set(p,nh);result.testPatches.push({path:p,from:h,to:nh,kind:kinds.join('; ')});}
 }
 // Check JavaScript syntax of every new gate file without importing or executing it.
 for(const p of result.testPatches){const b=exact(p.to,p.path);execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
 check('existing A gate adopted, actual fixture MIME and legacy route fixes staged; all changed tests pass syntax');
 const mainTree=txt('rev-parse',main+'^{tree}'),newTree=updateTree(mainTree,'',changes);
 const diff=git(['diff-tree','--no-commit-id','--name-only','-r','-z',mainTree,newTree]).toString().split('\0').filter(Boolean).sort();assert.deepEqual(diff,[...changes.keys()].sort());
 for(const x of result.files)assert.equal(pin(newTree,x.path),x.to);
 for(const x of result.testPatches)assert.equal(pin(newTree,x.path),x.to);
 assert.equal(pin(newTree,'.github/workflows/pages.yml'),pin(main,'.github/workflows/pages.yml'));assert.equal(pin(newTree,'docs/parallel-development/ledger.json'),ledger);
 const commit=git(['commit-tree',newTree,'-p',old,'-p',main],{input:'C: advance staged release to latest main and repair browser fixture startup\n\nPrevious-candidate: '+old+'\nBase-main: '+main+'\nCache-token: '+token+'\nProduction admission: pending full existing gate.\n'}).toString().trim();
 result.commit=commit;result.tree=newTree;result.changed=diff.length;result.publicChanged=diff.filter(x=>x.startsWith('public/')).length;result.testChanged=result.testPatches.length;result.objectsVerified=bytes.size;
 assert.deepEqual(txt('show','-s','--format=%H %P %T',commit).split(' '),[commit,old,main,newTree]);assert.deepEqual(refs(),expected);
 check('new candidate is fast-forward of staged branch, preserves latest main and workflow/ledger; no refs altered yet');result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
fs.writeFileSync('XPZ-C-0001-rev54-stage-release-gates-result.json',JSON.stringify(result,null,2)+'\n');
console.log('RESULT '+JSON.stringify({ok:result.ok,checks:result.checks,commit:result.commit,tree:result.tree,dataDelta:result.dataDelta,testPatches:result.testPatches,changed:result.changed,publicChanged:result.publicChanged,testChanged:result.testChanged,error:result.error}));
if(!result.ok)process.exitCode=1;
