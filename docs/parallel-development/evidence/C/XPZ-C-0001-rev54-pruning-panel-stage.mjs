import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const old='8a1a6f64c093230a4533358600f6062e7d02e24f',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',c='1de7b40fce482044a91f7bfe0a0fab7e867b6b97',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4',oldToken='xpz-c-whole-candidate-54-6',token='xpz-c-whole-candidate-54-7';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch,'refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208').split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const result={schema:'XPZ_C_REV54_PRUNING_PANEL_STAGE_V1',old,main,c,pages,branch,oldToken,token,checks:[],productionPublished:false,fullGatePassed:false,changes:[]};
const before=refs();result.refsBefore=before;assert.equal(before['refs/heads/main'],main);assert.equal(before['refs/heads/gh-pages'],pages);assert.equal(before['refs/heads/worker/c-0001'],c);assert.equal(before['refs/heads/'+branch],old);
const raw=fs.readFileSync('XPZ-C-0001-rev54-stage-release-gates-result.json');assert.equal(hash(raw),'573789669d83350f61dfde672b535322b446ba6a');const plan=JSON.parse(raw);assert.equal(plan.commit,'5184c7bacc0b4e723481a7af08e58046c1ec400c');
const last=fs.readFileSync('XPZ-C-0001-rev54-soldier-gate-modal-stage-result.json');assert.equal(hash(last),'acc19a3294401fef1974ae66d2df851c4683ef83');const previous=JSON.parse(last);assert.equal(previous.commit,old);assert.equal(previous.changed,54);const latest=new Map(previous.changes.map(x=>[x.path,x.to]));for(const x of plan.files){x.to=latest.get(x.path)||x.to;}assert.equal(plan.files.length,63);
const changes=new Map(),pending=[];
const mapTree=t=>new Map(git(['ls-tree','-r','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const oldMap=mapTree(old),blobIds=[...new Set([...plan.files.filter(x=>x.rewrites||x.path==='public/branch-soldier-atlas-career.js').map(x=>x.to),oldMap.get('public/soldiers/modern/app.js')])];
const batch=git(['cat-file','--batch'],{input:blobIds.join('\n')+'\n'}),blobs=new Map();let cursor=0;
for(const id of blobIds){const nl=batch.indexOf(10,cursor),[sha,type,size]=batch.subarray(cursor,nl).toString().split(' ');assert.equal(sha,id);assert.equal(type,'blob');const n=Number(size),b=batch.subarray(nl+1,nl+1+n);assert.equal(hash(b),id);blobs.set(id,b);cursor=nl+1+n+1;}assert.equal(cursor,batch.length);
const write=(p,b,oldHash,kind)=>{const h=hash(b);pending.push({h,b});changes.set(p,h);result.changes.push({path:p,from:oldHash,to:h,kind,bytes:b.length});return h};
function replace(s,from,to,n=1){assert.equal(s.split(from).length-1,n,'anchor '+from);return s.split(from).join(to)}
const root='public/soldiers/modern/',target=root+'comparison-main.js',html=root+'index.html',modulePath=root+'route-pruning-evidence.js';
const legacy=blobs.get(oldMap.get(root+'app.js')).toString();
const begin=legacy.indexOf("  if(PRUNING?.kind!=='soldier-route-pruning-proof-v1'"),finish=legacy.indexOf('  if(REPORT.campaignContextAuditVersion',begin);
assert(begin>=0&&finish>begin);
const validation=legacy.slice(begin,finish).replaceAll('\r\n','\n');
const prefix=`import {projectCandidateGrowthLimit} from './score-growth-12.js?v=${token}';
import {sameRouteStatVector} from './origin-route-tiebreak.js?v=${token}';
const sha=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x))))].map(n=>n.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const key=x=>JSON.stringify([x.id,x.target,x.sourceCandidate,x.removedStepIndex]);
const fail=message=>{throw Error(message)};
export async function validatePruningEvidence(report,DATA,PRUNING,DEPENDENCIES,ITERATIVE){
 if(!report?.sourceHash||report.sourceVersion!=='v.o2'||!Array.isArray(report.records))fail('출생 원장 검증 정보 없음');
 if(![PRUNING,DEPENDENCIES,ITERATIVE].every(x=>Array.isArray(x?.findings)))fail('훈련 생략 감사 형식 오류');
 if(PRUNING.findings.some(x=>!['origin','chort'].includes(x.target))||new Set(PRUNING.findings.map(key)).size!==PRUNING.findings.length)fail('훈련 생략 원본 중복 또는 분류 오류');
 if(new Set(DEPENDENCIES.findings.map(key)).size!==DEPENDENCIES.findings.length)fail('연구·재료 증거 중복');
 if(!Array.isArray(ITERATIVE.third)||ITERATIVE.third.length)fail('3단계 이상 증거는 별도 검증 필요');
 // Project the original ceiling only for the actual referenced archived candidates.
 // Do not mutate the signed candidate objects used by the comparison.
 const wanted=new Map();
 for(const x of PRUNING.findings){if(!wanted.has(x.id))wanted.set(x.id,new Set());wanted.get(x.id).add(x.sourceCandidate);}
 const REPORT={...report,records:report.records.filter(r=>wanted.has(r.profileId)).map(r=>({...r,candidates:r.candidates.filter(c=>wanted.get(r.profileId).has(c.id)).map(c=>({...c,growth:projectCandidateGrowthLimit(r,c,DATA)}))}))};
`;
const suffix=fs.readFileSync('XPZ-C-0001-rev54-pruning-panel-suffix.txt','utf8');
const moduleBytes=Buffer.from(prefix+validation+suffix);
assert(!oldMap.has(modulePath));
const testBlob=write(modulePath,moduleBytes,null,'standalone historical pruning validation and lazy evidence renderer');
let rewriteCount=0;
for(const x of plan.files){
 assert.equal(oldMap.get(x.path),x.to,x.path);
 if(!x.rewrites)continue;
 const b=blobs.get(x.to);assert(b,x.path);assert.equal(hash(b),x.to);let s=b.toString();
 assert.equal(s.split(oldToken).length-1,x.rewrites,x.path);s=s.split(oldToken).join(token);rewriteCount+=x.rewrites;
 if(x.path===target){
  s=replace(s,'let sourceVerified=false,archiveIntegrityVerified=false;','let sourceVerified=false,archiveIntegrityVerified=false,pruningSource=null;');
  s=replace(s,"if(rejected)errors.push('출생 원장 형식 불일치 '+rejected+'건');","if(rejected)errors.push('출생 원장 형식 불일치 '+rejected+'건');\n  if(!errors.length)pruningSource={sourceHash:report.sourceHash,sourceVersion:report.sourceVersion,records:report.records.map(r=>({profileId:r.profileId,candidates:r.candidates||[]}))};");
  s=replace(s,'return {rows,errors,sourceVerified,archiveIntegrityVerified};','return {rows,errors,sourceVerified,archiveIntegrityVerified,pruningSource};');
  const anchor="const table=mountRouteTable({modern,catalog,registry,isActive:()=>true,group:()=> 'routes',legacyRows:()=>archive.rows,initialErrors:archive.errors,loadNormalized});";
  s=replace(s,anchor,anchor+"\n const proofPanel=$('routePruningEvidence');\n if($('originMaxima').dataset.validation==='validated'&&archive.pruningSource){\n  const loadProof=async()=>{if(!proofPanel.open||proofPanel.dataset.pruningStatus!=='idle')return;proofPanel.dataset.pruningStatus='loading';try{const m=await import('./route-pruning-evidence.js?v="+token+"');await m.loadPruningEvidence(proofPanel,{modern,catalog,report:archive.pruningSource,rows:archive.rows});}catch(error){proofPanel.dataset.pruningStatus='rejected';$('routePruningEvidenceContent').textContent='훈련 생략 근거 표시 중단: '+error.message;}};\n  proofPanel.addEventListener('toggle',loadProof);void loadProof();\n }else{proofPanel.dataset.pruningStatus='rejected';$('routePruningEvidenceContent').textContent='출생 원본 검증 실패: 근거 표시 차단';}");
  // Ensure source-rejection startup never leaves an apparently usable proof panel.
  s=replace(s,"$('terminalResearchProgress').textContent='원본 지문 검증 실패: 상세 원장 표시 차단';\n  return;","$('terminalResearchProgress').textContent='원본 지문 검증 실패: 상세 원장 표시 차단';\n  $('routePruningEvidence').dataset.pruningStatus='rejected';$('routePruningEvidenceContent').textContent='출생 원본 검증 실패: 근거 표시 차단';\n  return;");
 }
 if(x.path===html){
  const anchor='</main>\n<dialog id="routeResearchDialog">';
  s=replace(s,anchor,'<details class="card" id="routePruningEvidence" data-pruning-status="idle"><summary>훈련 생략 · 연구·재료 단축 검증 원장 (과거 조건부 근거)</summary><div id="routePruningEvidenceContent" aria-live="polite">펼치면 원본 지문과 12종 상한을 검증합니다.</div></details>\n'+anchor);
 }
 write(x.path,Buffer.from(s),x.to,x.path===target||x.path===html?'cache token and restored proof access':'cache token only');
}
assert.equal(rewriteCount,108);assert(changes.has(html)&&changes.has(target));
const source=pending.find(x=>x.h===changes.get(target)).b;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'xpzc-git-'));try{const paths=pending.map((x,i)=>{const f=path.join(tmp,String(i));fs.writeFileSync(f,x.b);return f.replaceAll('\\','/');});const stored=git(['hash-object','-w','--no-filters','--stdin-paths'],{input:paths.join('\n')+'\n'}).toString().trim().split(/\r?\n/);assert.deepEqual(stored,pending.map(x=>x.h));}finally{fs.rmSync(tmp,{recursive:true,force:true});}for(const b of [moduleBytes,source])execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});
result.checks.push('108 prior cache references rewritten; lazy proof access plus unchanged extracted legacy validation; both modified JS modules parse');
function updateTree(t,prefix,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');const [mode,type,sha]=h.split(' ');return [n,{mode,type,sha}]})),groups=new Map();for(const [p,h] of entries){const parts=p.slice(prefix.length).split('/'),n=parts[0];if(parts.length===1){assert(!m.has(n)||m.get(n).type==='blob');m.set(n,{mode:m.get(n)?.mode||'100644',type:'blob',sha:h})}else{if(!groups.has(n))groups.set(n,[]);groups.get(n).push([p,h])}}for(const [n,g] of groups){const prior=m.get(n);assert(prior?.type==='tree');m.set(n,{mode:'040000',type:'tree',sha:updateTree(prior.sha,prefix+n+'/',g)})}return git(['mktree','-z','--missing'],{input:[...m].map(([n,e])=>e.mode+' '+e.type+' '+e.sha+'\t'+n+'\0').join('')}).toString().trim()}
const oldTree=txt('rev-parse',old+'^{tree}'),tree=updateTree(oldTree,'',changes);const diff=git(['diff-tree','--no-commit-id','--name-only','-r','-z',oldTree,tree]).toString().split('\0').filter(Boolean).sort();assert.deepEqual(diff,[...changes.keys()].sort());const newMap=mapTree(tree);for(const [p,h] of changes)assert.equal(newMap.get(p),h,p);
assert.equal(pin(tree,'.github/workflows/pages.yml'),pin(old,'.github/workflows/pages.yml'));assert.equal(pin(tree,'docs/parallel-development/ledger.json'),pin(old,'docs/parallel-development/ledger.json'));
const commit=git(['commit-tree',tree,'-p',old],{input:'C: restore retained training-omission evidence in current comparison view\n\nCandidate remains unadmitted; full legacy publication gate is unchanged.\nCache-token: '+token+'\n'}).toString().trim();
assert.deepEqual(refs(),before);result.commit=commit;result.tree=tree;result.moduleBlob=testBlob;result.legacyValidationHash=hash(Buffer.from(validation));result.rewrites=rewriteCount;result.changed=diff.length;result.checks.push('exact staged tree, unchanged workflow and ledger, previous candidate parent, refs unchanged');result.ok=true;
fs.writeFileSync('XPZ-C-0001-rev54-pruning-panel-stage-result.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({ok:true,commit,tree,testBlob,comparisonBlob:changes.get(target),changed:diff.length,rewrites:rewriteCount,checks:result.checks}));
