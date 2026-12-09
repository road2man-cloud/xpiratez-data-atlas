import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const old='1f41747f81bcceb0e29c533af2d14219faedde56',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',c='a4e782075f12bba75d70bc40b3252ed868db9c29',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4',oldToken='xpz-c-whole-candidate-54-7',token='xpz-c-whole-candidate-54-8';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch,'refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208').split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const result={schema:'XPZ_C_REV54_BRANCH_PROOF_STAGE_V1',old,main,c,pages,branch,oldToken,token,checks:[],productionPublished:false,fullGatePassed:false,changes:[]};
const before=refs();result.refsBefore=before;assert.equal(before['refs/heads/main'],main);assert.equal(before['refs/heads/gh-pages'],pages);assert.equal(before['refs/heads/worker/c-0001'],c);assert.equal(before['refs/heads/'+branch],old);
const raw=fs.readFileSync('XPZ-C-0001-rev54-pruning-panel-stage-result.json');assert.equal(hash(raw),'499deb812b7477e9eb7489afd216d886ef8f81be');const plan=JSON.parse(raw);assert.equal(plan.commit,old);assert.equal(plan.changes.length,53);
const changes=new Map(),pending=[];
const mapTree=t=>new Map(git(['ls-tree','-r','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const oldMap=mapTree(old),blobIds=[...new Set(plan.changes.map(x=>x.to))];
const batch=git(['cat-file','--batch'],{input:blobIds.join('\n')+'\n'}),blobs=new Map();let cursor=0;
for(const id of blobIds){const nl=batch.indexOf(10,cursor),[sha,type,size]=batch.subarray(cursor,nl).toString().split(' ');assert.equal(sha,id);assert.equal(type,'blob');const n=Number(size),b=batch.subarray(nl+1,nl+1+n);assert.equal(hash(b),id);blobs.set(id,b);cursor=nl+1+n+1;}assert.equal(cursor,batch.length);
const write=(p,b,oldHash,kind)=>{const h=hash(b);pending.push({h,b});changes.set(p,h);result.changes.push({path:p,from:oldHash,to:h,kind,bytes:b.length});return h};
function replace(s,from,to,n=1){assert.equal(s.split(from).length-1,n,'anchor '+from);return s.split(from).join(to)}
const target='public/branch-soldier-atlas-career.js',modulePath='public/soldiers/modern/archived-branch-proof.js';
const moduleBytes=Buffer.from(fs.readFileSync('XPZ-C-0001-rev54-branch-proof-panel.txt','utf8').replaceAll('TOKEN',token).replace("from './origin-branch-evidence.js'","from './origin-branch-evidence.js?v="+token+"'"));
assert(!oldMap.has(modulePath));const moduleBlob=write(modulePath,moduleBytes,null,'lazy historical branch evidence validation');
let rewriteCount=0;
for(const x of plan.changes){
 assert.equal(oldMap.get(x.path),x.to,x.path);const b=blobs.get(x.to);let s=b.toString();const count=s.split(oldToken).length-1;
 assert(count>0,x.path);s=s.split(oldToken).join(token);rewriteCount+=count;
 if(x.path===target){
  const anchor="renderLogicalResearchRoute(host,result,name,modern.researchRules);";
  s=replace(s,anchor,anchor+"\n // Archive proof and current logical replay have different schemas. Never\n // use the stored branch claim as evidence until independently validated.\n if(r.originWitness){\n  const branchHost=el('details');branchHost.dataset.branchProofStatus='idle';\n  branchHost.append(el('summary','저장된 연구 분기·폐쇄 시점 검증 (원본 감사)'));content.append(branchHost);\n  const loadBranchProof=async()=>{if(!branchHost.open||branchHost.dataset.branchProofStatus!=='idle')return;branchHost.dataset.branchProofStatus='loading';try{const mod=await import('./soldiers/modern/archived-branch-proof.js?v="+token+"');if(token!==dialogToken||!branchHost.isConnected)return;branchHost.replaceChildren();mod.mountArchivedBranchEvidence(branchHost,{witness:r.originWitness,data:modern,name});}catch(error){if(token===dialogToken&&branchHost.isConnected){branchHost.dataset.branchProofStatus='unresolved';branchHost.append(el('p','저장 분기 검증 미해결: '+error.message));}}};\n  branchHost.addEventListener('toggle',loadBranchProof);\n }");
 }
 write(x.path,Buffer.from(s),x.to,x.path===target?'cache token and explicit branch audit access':'cache token only');
}
assert.equal(rewriteCount,111);assert(changes.has(target));const source=pending.find(x=>x.h===changes.get(target)).b;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'xpzc-git-'));try{const paths=pending.map((x,i)=>{const f=path.join(tmp,String(i));fs.writeFileSync(f,x.b);return f.replaceAll('\\','/');});const stored=git(['hash-object','-w','--no-filters','--stdin-paths'],{input:paths.join('\n')+'\n'}).toString().trim().split(/\r?\n/);assert.deepEqual(stored,pending.map(x=>x.h));}finally{fs.rmSync(tmp,{recursive:true,force:true});}for(const b of [moduleBytes,source])execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});
result.checks.push('111 existing cache references rewritten; independent lazy branch proof validator and UI integration parse');
function updateTree(t,prefix,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');const [mode,type,sha]=h.split(' ');return [n,{mode,type,sha}]})),groups=new Map();for(const [p,h] of entries){const parts=p.slice(prefix.length).split('/'),n=parts[0];if(parts.length===1){assert(!m.has(n)||m.get(n).type==='blob');m.set(n,{mode:m.get(n)?.mode||'100644',type:'blob',sha:h})}else{if(!groups.has(n))groups.set(n,[]);groups.get(n).push([p,h])}}for(const [n,g] of groups){const prior=m.get(n);assert(prior?.type==='tree');m.set(n,{mode:'040000',type:'tree',sha:updateTree(prior.sha,prefix+n+'/',g)})}return git(['mktree','-z','--missing'],{input:[...m].map(([n,e])=>e.mode+' '+e.type+' '+e.sha+'\t'+n+'\0').join('')}).toString().trim()}
const oldTree=txt('rev-parse',old+'^{tree}'),tree=updateTree(oldTree,'',changes);const diff=git(['diff-tree','--no-commit-id','--name-only','-r','-z',oldTree,tree]).toString().split('\0').filter(Boolean).sort();assert.deepEqual(diff,[...changes.keys()].sort());const newMap=mapTree(tree);for(const [p,h] of changes)assert.equal(newMap.get(p),h,p);
assert.equal(pin(tree,'.github/workflows/pages.yml'),pin(old,'.github/workflows/pages.yml'));assert.equal(pin(tree,'docs/parallel-development/ledger.json'),pin(old,'docs/parallel-development/ledger.json'));
const commit=git(['commit-tree',tree,'-p',old],{input:'C: independently validate archived branch claims in current route detail\n\nCandidate remains unadmitted; full legacy publication gate is unchanged.\nCache-token: '+token+'\n'}).toString().trim();
assert.deepEqual(refs(),before);result.commit=commit;result.tree=tree;result.moduleBlob=moduleBlob;result.rewrites=rewriteCount;result.changed=diff.length;result.checks.push('exact staged tree, unchanged workflow and ledger, previous candidate parent, refs unchanged');result.ok=true;
fs.writeFileSync('XPZ-C-0001-rev54-branch-proof-stage-result.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({ok:true,commit,tree,moduleBlob,careerBlob:changes.get(target),changed:diff.length,rewrites:rewriteCount,checks:result.checks}));
