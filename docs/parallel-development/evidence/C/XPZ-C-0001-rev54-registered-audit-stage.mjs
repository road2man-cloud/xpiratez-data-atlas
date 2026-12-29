import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const old='3d79be6a3187350010b0b39ba74c83676bb91e73',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',c='efe236fd900046abe9ff458b7745dc0d6481aa2e',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4',oldToken='xpz-c-whole-candidate-54-8',token='xpz-c-whole-candidate-54-9';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch,'refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208').split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const result={schema:'XPZ_C_REV54_REGISTERED_AUDIT_STAGE_V1',old,main,c,pages,branch,oldToken,token,checks:[],productionPublished:false,fullGatePassed:false,changes:[]};
const before=refs();result.refsBefore=before;assert.equal(before['refs/heads/main'],main);assert.equal(before['refs/heads/gh-pages'],pages);assert.equal(before['refs/heads/worker/c-0001'],c);assert.equal(before['refs/heads/'+branch],old);
const raw=fs.readFileSync('XPZ-C-0001-rev54-branch-proof-stage-result.json');assert.equal(hash(raw),'8552ce61a119736401ca708f9f42a1f8ccdcf0d0');const plan=JSON.parse(raw);assert.equal(plan.commit,old);assert.equal(plan.changes.length,54);
const changes=new Map(),pending=[];
const mapTree=t=>new Map(git(['ls-tree','-r','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const oldMap=mapTree(old),blobIds=[...new Set(plan.changes.map(x=>x.to))];
const batch=git(['cat-file','--batch'],{input:blobIds.join('\n')+'\n'}),blobs=new Map();let cursor=0;
for(const id of blobIds){const nl=batch.indexOf(10,cursor),[sha,type,size]=batch.subarray(cursor,nl).toString().split(' ');assert.equal(sha,id);assert.equal(type,'blob');const n=Number(size),b=batch.subarray(nl+1,nl+1+n);assert.equal(hash(b),id);blobs.set(id,b);cursor=nl+1+n+1;}assert.equal(cursor,batch.length);
const write=(p,b,oldHash,kind)=>{const h=hash(b);pending.push({h,b});changes.set(p,h);result.changes.push({path:p,from:oldHash,to:h,kind,bytes:b.length});return h};
function replace(s,from,to,n=1){assert.equal(s.split(from).length-1,n,'anchor '+from);return s.split(from).join(to)}
function between(s,start,end,text){const a=s.indexOf(start),b=s.indexOf(end,a+start.length);assert(a>=0&&b>a,start);return s.slice(0,a)+text+'\n'+s.slice(b);}
const base='public/research-v2/forward/',modulePath=base+'registered-routes.js',target=base+'forward-app.js',html=base+'index.html';
const functions=fs.readFileSync('XPZ-C-0001-rev54-registered-audit-functions.txt','utf8'),ui=fs.readFileSync('XPZ-C-0001-rev54-registered-audit-ui.txt','utf8');
let rewriteCount=0;
for(const x of plan.changes){
 assert.equal(oldMap.get(x.path),x.to,x.path);const b=blobs.get(x.to);let s=b.toString();const count=s.split(oldToken).length-1;
 assert(count>0,x.path);s=s.split(oldToken).join(token);rewriteCount+=count;
 if(x.path===modulePath){
  assert.equal(x.to,'04447b180939bc006b687257bcf749270333abd1');
  s=between(s,'// Reverse index of observed discoveries','// Replay actual steps, never set',functions);
 }
 if(x.path===target){
  assert.equal(x.to,'2ce85a0228bfdef3b2d30d7a746f6f09ffe3683d');
  s=replace(s,'bindRegisteredPack,guideRegisteredRoute,buildRegisteredCoverage,advanceGuideToResearch','bindRegisteredPack,guideRegisteredRoute,buildRegisteredHints,auditRegisteredRoute,buildRegisteredCoverage,advanceGuideToResearch');
  s=replace(s,'coverage=new Map();','coverage=new Map();\nlet registeredHints=new Map(),registeredAudits=new Map(),auditBusy=null,withheldRegistered=0,registeredLoadSerial=0;');
  s=between(s,'function showTargets(){','async function init(){',ui);
  s=replace(s,'const candidate=await input;','const ticket=++registeredLoadSerial,candidate=await input;');
  s=replace(s,'const nextData=await bindRegisteredPack(data,catalog,candidate);','const nextData=await bindRegisteredPack(data,catalog,candidate);\n    if(ticket!==registeredLoadSerial)return;');
  s=replace(s,'pack={...candidate,routes:eligible};boundData=nextData;coverage=buildRegisteredCoverage(pack);','pack={...candidate,routes:eligible};boundData=nextData;withheldRegistered=withheld;\n    auditBusy=null;registeredAudits=new Map();registeredHints=buildRegisteredHints(pack);coverage=buildRegisteredCoverage(pack,registeredAudits,boundData);\n    $(\'registered-audit-message\').textContent=\'저장 검색 단서만 불러왔습니다. 경로를 선택하여 독립 검증하세요.\';');
  const statusStart=s.indexOf("    $('coverage-status').textContent='등록 경로 '");const statusEnd=s.indexOf("\n  }\n  $('registered-load')",statusStart);
  assert(statusStart>=0&&statusEnd>statusStart);
  s=s.slice(0,statusStart)+"    refreshRegisteredStatus();showTargets();setMessage('등록 경로 '+pack.routes.length+'개 로딩. 출처와 단계 지문 일치 · 연구 발견 시점은 독립 재생 전 미검증.');"+s.slice(statusEnd);
  s=replace(s,"  $('guide-start').onclick=()=>{","  $('registered-verify').onclick=()=>{const route=pack?.routes.find(r=>r.candidateId===$('registered-select').value);if(route)void verifyRegistered(route);};\n  $('guide-start').onclick=()=>{");
 }
 if(x.path===html){
  assert.equal(x.to,'6b9fddf3d40c7d97e1cb8094e561d34e19a2668b');
  s=replace(s,'<button id="guide-start" disabled>연구 0개부터 안내</button>','<button id="guide-start" disabled>연구 0개부터 안내</button> <button id="registered-verify" type="button" disabled>선택 경로 전체 독립 검증</button>\n<p id="registered-audit-message" aria-live="polite">독립 검증 전에는 저장된 연구 발견 시점과 종료 상태를 표시하지 않습니다.</p>');
 }
 write(x.path,Buffer.from(s),x.to,[target,modulePath,html].includes(x.path)?'cache token and registered semantic coverage boundary':'cache token only');
}
assert.equal(rewriteCount,114);assert(changes.has(target)&&changes.has(modulePath)&&changes.has(html));const source=pending.find(x=>x.h===changes.get(target)).b,moduleBytes=pending.find(x=>x.h===changes.get(modulePath)).b;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'xpzc-git-'));try{const paths=pending.map((x,i)=>{const f=path.join(tmp,String(i));fs.writeFileSync(f,x.b);return f.replaceAll('\\','/');});const stored=git(['hash-object','-w','--no-filters','--stdin-paths'],{input:paths.join('\n')+'\n'}).toString().trim().split(/\r?\n/);assert.deepEqual(stored,pending.map(x=>x.h));}finally{fs.rmSync(tmp,{recursive:true,force:true});}for(const b of [moduleBytes,source])execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});
result.checks.push('114 existing cache references rewritten; both changed registered research scripts parse');
function updateTree(t,prefix,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');const [mode,type,sha]=h.split(' ');return [n,{mode,type,sha}]})),groups=new Map();for(const [p,h] of entries){const parts=p.slice(prefix.length).split('/'),n=parts[0];if(parts.length===1){assert(!m.has(n)||m.get(n).type==='blob');m.set(n,{mode:m.get(n)?.mode||'100644',type:'blob',sha:h})}else{if(!groups.has(n))groups.set(n,[]);groups.get(n).push([p,h])}}for(const [n,g] of groups){const prior=m.get(n);assert(prior?.type==='tree');m.set(n,{mode:'040000',type:'tree',sha:updateTree(prior.sha,prefix+n+'/',g)})}return git(['mktree','-z','--missing'],{input:[...m].map(([n,e])=>e.mode+' '+e.type+' '+e.sha+'\t'+n+'\0').join('')}).toString().trim()}
const oldTree=txt('rev-parse',old+'^{tree}'),tree=updateTree(oldTree,'',changes);const diff=git(['diff-tree','--no-commit-id','--name-only','-r','-z',oldTree,tree]).toString().split('\0').filter(Boolean).sort();assert.deepEqual(diff,[...changes.keys()].sort());const newMap=mapTree(tree);for(const [p,h] of changes)assert.equal(newMap.get(p),h,p);
assert.equal(pin(tree,'.github/workflows/pages.yml'),pin(old,'.github/workflows/pages.yml'));assert.equal(pin(tree,'docs/parallel-development/ledger.json'),pin(old,'docs/parallel-development/ledger.json'));
const commit=git(['commit-tree',tree,'-p',old],{input:'C: index registered discovery claims only after independent current replay\n\nCandidate remains unadmitted; full legacy publication gate is unchanged.\nCache-token: '+token+'\n'}).toString().trim();
assert.deepEqual(refs(),before);result.commit=commit;result.tree=tree;result.moduleBlob=changes.get(modulePath);result.appBlob=changes.get(target);result.rewrites=rewriteCount;result.changed=diff.length;result.checks.push('exact staged tree, unchanged workflow and ledger, previous candidate parent, refs unchanged');result.ok=true;
fs.writeFileSync('XPZ-C-0001-rev54-registered-audit-stage-result.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({ok:true,commit,tree,moduleBlob:changes.get(modulePath),appBlob:changes.get(target),changed:diff.length,rewrites:rewriteCount,checks:result.checks}));
