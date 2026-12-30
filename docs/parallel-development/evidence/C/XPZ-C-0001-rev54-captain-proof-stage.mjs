import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const old='3cee666a60386c80a39c095973d9c1f7eb0c835b',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',c='706bdd05b85acc5b0f9d4d0c63d4b61b1c2bc476',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4',oldToken='xpz-c-whole-candidate-54-9',token='xpz-c-whole-candidate-54-10';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch,'refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208').split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const result={schema:'XPZ_C_REV54_CAPTAIN_PROOF_STAGE_V1',old,main,c,pages,branch,oldToken,token,checks:[],productionPublished:false,fullGatePassed:false,changes:[]};
const before=refs();result.refsBefore=before;assert.equal(before['refs/heads/main'],main);assert.equal(before['refs/heads/gh-pages'],pages);assert.equal(before['refs/heads/worker/c-0001'],c);assert.equal(before['refs/heads/'+branch],old);
const raw=fs.readFileSync('XPZ-C-0001-rev54-registered-audit-stage-result.json');assert.equal(hash(raw),'d44a3910c438f1865b014e92acab44bc884c56fb');const plan=JSON.parse(raw);assert.equal(plan.commit,old);assert.equal(plan.changes.length,54);
const changes=new Map(),pending=[];
const mapTree=t=>new Map(git(['ls-tree','-r','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const oldMap=mapTree(old),target='public/all-origin-cap-frontier.js',modulePath='public/captain-origin-proof.js',html='public/captains/index.html';
assert.equal(oldMap.get(target),'e8804a32ee2c2635d51ae2f29b2b68a735e382ca');assert(!oldMap.has(modulePath));
assert(!plan.changes.some(x=>x.path===target));
const blobIds=[...new Set([...plan.changes.map(x=>x.to),oldMap.get(target)])];
const batch=git(['cat-file','--batch'],{input:blobIds.join('\n')+'\n'}),blobs=new Map();let cursor=0;
for(const id of blobIds){const nl=batch.indexOf(10,cursor),[sha,type,size]=batch.subarray(cursor,nl).toString().split(' ');assert.equal(sha,id);assert.equal(type,'blob');const n=Number(size),b=batch.subarray(nl+1,nl+1+n);assert.equal(hash(b),id);blobs.set(id,b);cursor=nl+1+n+1;}assert.equal(cursor,batch.length);
const write=(p,b,oldHash,kind)=>{const h=hash(b);pending.push({h,b});changes.set(p,h);result.changes.push({path:p,from:oldHash,to:h,kind,bytes:b.length});return h};
function replace(s,from,to,n=1){assert.equal(s.split(from).length-1,n,'anchor '+from);return s.split(from).join(to)}
function between(s,start,end,text){const a=s.indexOf(start),b=s.indexOf(end,a+start.length);assert(a>=0&&b>a,start);return s.slice(0,a)+text+'\n'+s.slice(b);}
const ui=fs.readFileSync('XPZ-C-0001-rev54-captain-proof-ui.txt','utf8').replaceAll('TOKEN',token),moduleBytes=Buffer.from(fs.readFileSync('XPZ-C-0001-rev54-captain-source-proof.txt','utf8').replaceAll('TOKEN',token));
let frontier=blobs.get(oldMap.get(target)).toString();
frontier=between(frontier,' const captains=',' const statChoices=','');
frontier=replace(frontier,' const choices=c=>(o.archiveEvidence[c.id]?.branchChoices||[]).filter(x=>c.scope==="full-route"||x.at<c.actionEnd);','');
frontier=replace(frontier,'선택한 선장 기록은 공통 부모 이력의 정확 연결을 뜻하지 않습니다.','선장·폐쇄 요약은 원본 연결 대조 전 표시하지 않습니다. 원본 기록 대조와 독립 재생은 공통 부모 이력의 정확 연결 또는 실제 게임 인증을 뜻하지 않습니다.');
frontier=replace(frontier,'<label>기록된 선장 선택 <select data-oc-captain>'+ "'"+'+list([["","전체"],...captains.map(id=>[id,label(id)])],"")+'+"'"+'</select></label>','<label>선장 선택 (선택 출생처의 원본 대조 후) <select data-oc-captain disabled><option value="">전체</option></select></label><label>선장 근거 범위 <select data-oc-proof-mode disabled><option value="source">원본 기록 대조 (독립 재생 미인증 포함)</option><option value="replay">독립 재생 일치만</option></select></label><button type="button" data-oc-verify-origin disabled>선택 출생처 선장 원본 대조</button>');
frontier=replace(frontier,'<p data-oc-count aria-live="polite"></p>','<p data-oc-proof-status aria-live="polite"></p><p data-oc-count aria-live="polite"></p>');
frontier=between(frontier,' let shown=[],chosen=null,page=0;',' function draw(reset=true){',ui);
frontier=replace(frontier,'+n(new Set(eligible.map(x=>x.r.profileId)).size)+"개 출생처. 기존 경로 삭제 없음.";','+n(new Set(eligible.map(x=>x.r.profileId)).size)+"개 출생처. 기존 경로 삭제 없음."+ (captain.value?(proofMode.value==="replay"?" 독립 재생 일치 범위만 비교. 미검증 후보 제외.":" 선택 출생처 원본 기록 대조 범위만 비교. 독립 재생 미인증 포함."):"");');
frontier=replace(frontier,' for(const e of [origin,body,captain,stat,depth,scope,mode])e.addEventListener("change",()=>draw());',' for(const e of [body,captain,stat,depth,scope,mode])e.addEventListener("change",()=>draw());\n origin.addEventListener("change",()=>{captain.value="";proofMode.value="source";updateProofControls();draw();});\n proofMode.addEventListener("change",()=>{updateProofControls();draw();});\n proofButton.addEventListener("click",()=>void verifyOrigin());');
frontier=replace(frontier,'mode.value="pareto";draw();});','mode.value="pareto";proofMode.value="source";updateProofControls();draw();});');
frontier=replace(frontier,'if(pick){origin.value=pick.dataset.ocSelectOrigin;draw();return;}','if(pick){origin.value=pick.dataset.ocSelectOrigin;captain.value="";proofMode.value="source";updateProofControls();draw();return;}\n  const replay=e.target.closest("[data-oc-replay-proof]");if(replay){const c=evidence(chosen);if(c?.id===replay.dataset.ocReplayProof)void verifyRoute(chosen,c);return;}');
frontier=replace(frontier,' draw();\n if(db.originBaseline){',' updateProofControls();draw();\n if(db.originBaseline){');
assert(!frontier.includes('o.archiveEvidence'));assert(!frontier.includes('captains.map('));assert(frontier.includes('captainProofChoices'));
const source=Buffer.from(frontier);write(target,source,oldMap.get(target),'source-bound captain filtering, detail and independent selected replay');write(modulePath,moduleBytes,null,'exact archive binding and selected origin proof projection');
let rewriteCount=0;
for(const x of plan.changes){
 assert.equal(oldMap.get(x.path),x.to,x.path);const b=blobs.get(x.to);let s=b.toString();const count=s.split(oldToken).length-1;
 assert(count>0,x.path);s=s.split(oldToken).join(token);rewriteCount+=count;
 if(x.path===html){assert.equal(x.to,'9284a316b2c5d4d91fb6c550ba95017c6f025038');s=replace(s,'../all-origin-cap-frontier.js?v=20261124-population-baseline-1','../all-origin-cap-frontier.js?v='+token);}
 write(x.path,Buffer.from(s),x.to,x.path===html?'cache token and exact captain panel entry':'cache token only');
}
assert.equal(rewriteCount,114);assert(changes.has(html));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'xpzc-git-'));try{const paths=pending.map((x,i)=>{const f=path.join(tmp,String(i));fs.writeFileSync(f,x.b);return f.replaceAll('\\','/');});const stored=git(['hash-object','-w','--no-filters','--stdin-paths'],{input:paths.join('\n')+'\n'}).toString().trim().split(/\r?\n/);assert.deepEqual(stored,pending.map(x=>x.h));}finally{fs.rmSync(tmp,{recursive:true,force:true});}for(const b of [moduleBytes,source])execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});
result.checks.push('114 existing cache references rewritten; both new captain proof scripts parse');
function updateTree(t,prefix,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');const [mode,type,sha]=h.split(' ');return [n,{mode,type,sha}]})),groups=new Map();for(const [p,h] of entries){const parts=p.slice(prefix.length).split('/'),n=parts[0];if(parts.length===1){assert(!m.has(n)||m.get(n).type==='blob');m.set(n,{mode:m.get(n)?.mode||'100644',type:'blob',sha:h})}else{if(!groups.has(n))groups.set(n,[]);groups.get(n).push([p,h])}}for(const [n,g] of groups){const prior=m.get(n);assert(prior?.type==='tree');m.set(n,{mode:'040000',type:'tree',sha:updateTree(prior.sha,prefix+n+'/',g)})}return git(['mktree','-z','--missing'],{input:[...m].map(([n,e])=>e.mode+' '+e.type+' '+e.sha+'\t'+n+'\0').join('')}).toString().trim()}
const oldTree=txt('rev-parse',old+'^{tree}'),tree=updateTree(oldTree,'',changes);const diff=git(['diff-tree','--no-commit-id','--name-only','-r','-z',oldTree,tree]).toString().split('\0').filter(Boolean).sort();assert.deepEqual(diff,[...changes.keys()].sort());const newMap=mapTree(tree);for(const [p,h] of changes)assert.equal(newMap.get(p),h,p);
assert.equal(pin(tree,'.github/workflows/pages.yml'),pin(old,'.github/workflows/pages.yml'));assert.equal(pin(tree,'docs/parallel-development/ledger.json'),pin(old,'docs/parallel-development/ledger.json'));
const commit=git(['commit-tree',tree,'-p',old],{input:'C: bind captain filter and closure claims to original archive evidence\n\nCandidate remains unadmitted; full legacy publication gate is unchanged.\nCache-token: '+token+'\n'}).toString().trim();
assert.deepEqual(refs(),before);result.commit=commit;result.tree=tree;result.moduleBlob=changes.get(modulePath);result.appBlob=changes.get(target);result.rewrites=rewriteCount;result.changed=diff.length;result.checks.push('exact staged tree, unchanged workflow and ledger, previous candidate parent, refs unchanged');result.ok=true;
fs.writeFileSync('XPZ-C-0001-rev54-captain-proof-stage-result.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({ok:true,commit,tree,moduleBlob:changes.get(modulePath),appBlob:changes.get(target),changed:diff.length,rewrites:rewriteCount,checks:result.checks}));
