import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const old='5184c7bacc0b4e723481a7af08e58046c1ec400c',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',c='a4d290f333f6e64f57d680c95fe46ce5f3415b3d',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4',oldToken='xpz-c-whole-candidate-54-5',token='xpz-c-whole-candidate-54-6';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch,'refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208').split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const result={schema:'XPZ_C_REV54_SOLDIER_GATE_MODAL_STAGE_V1',old,main,c,pages,branch,oldToken,token,checks:[],productionPublished:false,fullGatePassed:false,changes:[]};
const before=refs();result.refsBefore=before;assert.equal(before['refs/heads/main'],main);assert.equal(before['refs/heads/gh-pages'],pages);assert.equal(before['refs/heads/worker/c-0001'],c);assert.equal(before['refs/heads/'+branch],old);
const raw=fs.readFileSync('XPZ-C-0001-rev54-stage-release-gates-result.json');assert.equal(hash(raw),'573789669d83350f61dfde672b535322b446ba6a');const plan=JSON.parse(raw);assert.equal(plan.commit,old);assert.equal(plan.files.length,63);
const changes=new Map(),pending=[];
const mapTree=t=>new Map(git(['ls-tree','-r','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const oldMap=mapTree(old),blobIds=[...new Set([...plan.files.filter(x=>x.rewrites||x.path==='public/branch-soldier-atlas-career.js').map(x=>x.to),oldMap.get('tools/check-soldier-modern-browser.mjs')])];
const batch=git(['cat-file','--batch'],{input:blobIds.join('\n')+'\n'}),blobs=new Map();let cursor=0;
for(const id of blobIds){const nl=batch.indexOf(10,cursor),[sha,type,size]=batch.subarray(cursor,nl).toString().split(' ');assert.equal(sha,id);assert.equal(type,'blob');const n=Number(size),b=batch.subarray(nl+1,nl+1+n);assert.equal(hash(b),id);blobs.set(id,b);cursor=nl+1+n+1;}assert.equal(cursor,batch.length);
const write=(p,b,oldHash,kind)=>{const h=hash(b);pending.push({h,b});changes.set(p,h);result.changes.push({path:p,from:oldHash,to:h,kind,bytes:b.length});return h};
function replace(s,from,to,n=1){assert.equal(s.split(from).length-1,n,'anchor '+from);return s.split(from).join(to)}
const target='public/branch-soldier-atlas-career.js';
let rewriteCount=0;
for(const x of plan.files){
 assert.equal(oldMap.get(x.path),x.to,x.path);
 if(!x.rewrites&&x.path!==target)continue;
 const b=blobs.get(x.to);assert(b,x.path);assert.equal(hash(b),x.to);let s=b.toString();
 assert.equal(s.split(oldToken).length-1,x.rewrites,x.path);s=s.split(oldToken).join(token);rewriteCount+=x.rewrites;
 if(x.path===target){
  s=replace(s,'if(generation!==viewGeneration)return;',"if(generation!==viewGeneration||$('researchDialog').open)return;",2);
  s=replace(s,'autoReplay=autoReplay&&!loading;', "autoReplay=autoReplay&&!loading&&!$('researchDialog').open;");
  s=replace(s,'if(generation===viewGeneration)await replayVisible(batch,f,generation);',"if(generation===viewGeneration&&!$('researchDialog').open)await replayVisible(batch,f,generation);");
  s=replace(s,"$('researchClose').onclick=()=>{dialogToken++;$('researchDialog').close()};","$('researchClose').onclick=()=>{dialogToken++;$('researchDialog').close()};\n// Do not compete with a modal's selected evidence. Keep paused table work\n// available through the existing next-batch control; filter changes can\n// start automatic replay again. Escape must also invalidate dialog work.\n$('researchDialog').addEventListener('cancel',()=>{dialogToken++});\n$('researchDialog').addEventListener('close',()=>{if(!$('researchDialog').open)render(false)});");
 }
 write(x.path,Buffer.from(s),x.to,x.path===target?'cache token and modal pause':'cache token only');
}
assert.equal(rewriteCount,108);
const oldGate='tools/check-soldier-modern-browser.mjs',gateHash=oldMap.get(oldGate);assert.equal(gateHash,'0374eaddce94d8501a0714bf3ecf8dbdb0a4dbd2');
let gate=blobs.get(gateHash).toString();
const start=' const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];';
const ending=" console.log('PASS source-first read-only Soldier DB browser gate | '+base);";
gate=replace(gate,start," if(process.argv.includes('--comparison-only')){\r\n  const {checkSoldierComparison}=await import('./check-soldier-modern-comparison-contract.mjs');\r\n  const part=process.argv.find(x=>x.startsWith('--comparison-part='))?.split('=')[1]||'all';\r\n  await checkSoldierComparison(browser,{base,part});\r\n  console.log('Focused current comparison contract only; NOT full publication certification.');\r\n }else{\r\n"+start);
gate=replace(gate,ending,ending+"\r\n }");
write(oldGate,Buffer.from(gate),gateHash,'opt-in current contract, unchanged mandatory legacy assertions');
const modulePath='tools/check-soldier-modern-comparison-contract.mjs',moduleBytes=fs.readFileSync('XPZ-C-0001-rev54-soldier-comparison-contract.mjs');
assert(!oldMap.has(modulePath));const testBlob=write(modulePath,moduleBytes,null,'current comparison contract executable');
const career=changes.get(target),source=pending.find(x=>x.h===career).b;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'xpzc-git-'));try{const paths=pending.map((x,i)=>{const f=path.join(tmp,String(i));fs.writeFileSync(f,x.b);return f.replaceAll('\\','/');});const stored=git(['hash-object','-w','--no-filters','--stdin-paths'],{input:paths.join('\n')+'\n'}).toString().trim().split(/\r?\n/);assert.deepEqual(stored,pending.map(x=>x.h));}finally{fs.rmSync(tmp,{recursive:true,force:true});}for(const b of [Buffer.from(gate),moduleBytes,source])execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});
result.checks.push('108 exact cache references rewritten; only modal scheduling behavior changed; default legacy gate remains mandatory; three changed scripts parse');
function updateTree(t,prefix,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');const [mode,type,sha]=h.split(' ');return [n,{mode,type,sha}]})),groups=new Map();for(const [p,h] of entries){const parts=p.slice(prefix.length).split('/'),n=parts[0];if(parts.length===1){assert(!m.has(n)||m.get(n).type==='blob');m.set(n,{mode:m.get(n)?.mode||'100644',type:'blob',sha:h})}else{if(!groups.has(n))groups.set(n,[]);groups.get(n).push([p,h])}}for(const [n,g] of groups){const prior=m.get(n);assert(prior?.type==='tree');m.set(n,{mode:'040000',type:'tree',sha:updateTree(prior.sha,prefix+n+'/',g)})}return git(['mktree','-z','--missing'],{input:[...m].map(([n,e])=>e.mode+' '+e.type+' '+e.sha+'\t'+n+'\0').join('')}).toString().trim()}
const oldTree=txt('rev-parse',old+'^{tree}'),tree=updateTree(oldTree,'',changes);const diff=git(['diff-tree','--no-commit-id','--name-only','-r','-z',oldTree,tree]).toString().split('\0').filter(Boolean).sort();assert.deepEqual(diff,[...changes.keys()].sort());const newMap=mapTree(tree);for(const [p,h] of changes)assert.equal(newMap.get(p),h,p);
assert.equal(pin(tree,'.github/workflows/pages.yml'),pin(old,'.github/workflows/pages.yml'));assert.equal(pin(tree,'docs/parallel-development/ledger.json'),pin(old,'docs/parallel-development/ledger.json'));
const commit=git(['commit-tree',tree,'-p',old],{input:'C: stage modal replay pause and focused current Soldier comparison gate\n\nCandidate remains unadmitted; full legacy publication gate is unchanged.\nCache-token: '+token+'\n'}).toString().trim();
assert.deepEqual(refs(),before);result.commit=commit;result.tree=tree;result.testBlob=testBlob;result.rewrites=rewriteCount;result.changed=diff.length;result.checks.push('exact staged tree, unchanged workflow and ledger, previous candidate parent, refs unchanged');result.ok=true;
fs.writeFileSync('XPZ-C-0001-rev54-soldier-gate-modal-stage-result.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({ok:true,commit,tree,testBlob,careerBlob:career,changed:diff.length,rewrites:rewriteCount,checks:result.checks}));
