// XPZ-C-0001: incremental delta of the previously validated rev54 plan.
// Pinned Git objects only, no production writes. Prints the full result as JSON.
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
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208']).toString().trim().split(/\r?\n/).map(l=>l.split(/\s+/).reverse()));
const before=refs();const latestMain='01b9136bc4235d8a04a375acca15a5b1ef0d057c',currentC='6965a20661c0152204db7b0c46d6ec2b9702410d',fastHead='279ff24c01ef2186171f51dfbadb65805881e1bc';assert.equal(before['refs/heads/main'],latestMain);assert.equal(before['refs/heads/worker/c-0001'],currentC);assert.equal(before['refs/heads/worker/a-0003-effective-identity'],base);assert.equal(before['refs/heads/worker/a-0003-forward-fast-20261208'],fastHead);
const pb=exact(planPath,pin(c,planPath));assert.equal(hash(pb),'68f7d451c38c271a09ea1382c28e6f725a6274ea');
const plan=JSON.parse(pb);assert.equal(plan.base,base);assert.equal(plan.main,main);assert.equal(plan.affected.length,62);assert.equal(plan.rewrites.length,107);assert.equal(plan.html.length,14);
assert.deepEqual(plan.errors,[]);assert.deepEqual(plan.dynamic,[]);assert.deepEqual(plan.unknown,[]);
assert(!plan.external.some(x=>JSON.stringify(x).includes('incremental-lab-frontier')));
const publicDiff=git(['diff','--name-status',base,fast,'--','public']).toString().trim().split(/\r?\n/);
assert.deepEqual(publicDiff,['M\t'+core,'A\t'+frontier]);
for(const x of plan.patchInputs.filter(x=>x.path.startsWith('tools/')))assert.equal(pin(fast,x.path),x.blob);
const oldCore=exact(core,pin(base,core)),newCore=exact(core,pin(fast,core)),newFrontier=exact(frontier,pin(fast,frontier));
assert.equal(hash(oldCore),'229444f907104e9767b6c16a2f77a59d1f44e639');
assert.equal(hash(newCore),pin(fast,aPath+'forward-core-v3.js'));assert.equal(hash(newFrontier),pin(fast,aPath+'incremental-lab-frontier-v3.mjs'));
const native=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];assert(native);const am={exports:{}};vm.runInNewContext(native,{module:am,exports:am.exports});const acorn=am.exports;
function imports(b,allowComputed=false){const ast=acorn.parse(b.toString(),{ecmaVersion:'latest',sourceType:'module'}),out=[];function walk(n){if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(walk);return;}if((['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type)&&n.source)||n.type==='ImportExpression'){if(typeof n.source.value!=='string')assert(allowComputed,'nonliteral import in data/core');out.push({spec:typeof n.source.value==='string'?n.source.value:b.toString().slice(n.source.start,n.source.end),line:b.toString().slice(0,n.source.start).split('\n').length});}for(const v of Object.values(n))walk(v);}walk(ast);return out;}
const oldImports=imports(oldCore),newImports=imports(newCore);assert.deepEqual(newImports.slice(1).map(x=>x.spec),oldImports.map(x=>x.spec));assert.equal(newImports[0].spec,'./incremental-lab-frontier.mjs');assert.deepEqual(imports(newFrontier),[]);
const oldEdges=plan.rewrites.filter(x=>x.from===core),newEdges=oldEdges.map(x=>({...x,line:x.line+1,new:x.new.replace(plan.token,token)}));
for(const x of newEdges)assert(newImports.some(i=>i.spec===x.old&&i.line===x.line));
const edge={from:core,to:frontier,kind:'static-import',old:newImports[0].spec,new:newImports[0].spec+'?v='+token,line:newImports[0].line};
newEdges.push(edge);
function rewrite(b,edges){const lines=b.toString().split('\n'),groups=new Map();for(const x of edges){const k=JSON.stringify([x.line,x.old,x.new]);groups.set(k,(groups.get(k)||0)+1)}for(const [k,n] of groups){const [line,from,to]=JSON.parse(k),s=lines[line-1];assert.equal(s.split(from).length-1,n,k);lines[line-1]=s.split(from).join(to);}return Buffer.from(lines.join('\n'))}
const oldRoll=rewrite(oldCore,oldEdges);assert.equal(hash(oldRoll),plan.blobs.find(x=>x.path===core).rollout);
const rewrites=plan.rewrites.filter(x=>x.from!==core).map(x=>({...x,new:x.new.replace(plan.token,token)})).concat(newEdges);
assert.equal(rewrites.length,108);assert(rewrites.every(x=>x.new.includes('?v='+token)));
const effective=new Map(),patchLog=[];
for(const x of plan.blobs)effective.set(x.path,exact(x.path,x.before));
const patchRoots=new Set(plan.rootEngineBlobs.map(x=>x.path)),bInput=plan.patchInputs.find(x=>x.path.startsWith('docs/'));
const vf={readFileSync(p){const b=effective.get(p)||(p===bInput.path?exact(p,bInput.blob):null);assert(b,p);return b},writeFileSync(p,b){assert(patchRoots.has(p),p);effective.set(p,Buffer.from(b))}};
for(const name of ['shared','hardened']){const x=plan.patchInputs.find(x=>x.path.endsWith('residence-'+name+'-patch.mjs'));assert(x);const code=exact(x.path,x.blob).toString().replace(/^import .*;\r?$/gm,'');vm.runInNewContext(code,{fs:vf,assert,createHash,Buffer,process:{argv:['node',x.path,bInput.path]},console:{log:(...a)=>patchLog.push(a.join(' '))}},{filename:x.path,timeout:10000})}
for(const x of plan.mainDelta)effective.set(x.path,exact(x.path,x.newMain));
for(const x of plan.blobs){assert.equal(hash(effective.get(x.path)),x.effective,x.path);assert.equal(hash(rewrite(effective.get(x.path),plan.rewrites.filter(e=>e.from===x.path))),x.rollout,x.path);}
effective.set(core,newCore);effective.set(frontier,newFrontier);
const overlay=new Map(),blobs=[];
for(const [p,b] of effective){const r=rewrite(b,rewrites.filter(e=>e.from===p));overlay.set(p,r);const x=plan.blobs.find(x=>x.path===p);blobs.push({path:p,effective:hash(b),rollout:hash(r),previousRollout:x?.rollout??null,latestMain:x?.latestMain??null});}
assert.equal(overlay.size,63);
const rolledImports=imports(overlay.get(core));assert.deepEqual(rolledImports.map(x=>x.spec),newImports.map(x=>newEdges.find(e=>e.old===x.spec&&e.line===x.line)?.new??x.spec));
assert.deepEqual(imports(overlay.get(frontier)),[]);
const inbound=rewrites.filter(x=>x.to===core);assert.equal(inbound.length,3);
const treeChanged=blobs.filter(x=>x.rollout!==x.latestMain).length;
assert.equal(treeChanged,61);
// Verify prior result byte-for-byte, then change only the latest data delta and token.
const oldResultBytes=fs.readFileSync('XPZ-C-0001-rev54-forward-fast-cache-delta-result.json');
assert.equal(hash(oldResultBytes),'ba45859b50b0fb3424b7618e471faf17eb8b5071');
const prior=JSON.parse(oldResultBytes);assert.deepEqual(prior.blobs,blobs);assert.deepEqual(prior.rewrites,rewrites);
const fastCompare=JSON.parse(execFileSync('gh',['api','repos/'+repo+'/compare/'+fast+'...'+fastHead],opts));assert.equal(fastCompare.behind_by,0);assert(fastCompare.files.every(f=>!f.filename.startsWith('public/')));
const delta=git(['diff','--name-only',main,latestMain,'--','public']).toString().trim().split(/\r?\n/);
const direct='public/data/soldier-career-normalized-v1-direct.js',seed='public/soldiers/modern/precomputed-research-seeds-v10.js';
assert.deepEqual(delta,[direct,seed]);
const newToken='xpz-c-whole-candidate-54-3';
const updated=delta.map(p=>{
 const old=hash(effective.get(p)),latest=pin(latestMain,p),b=exact(p,latest);
 assert.equal(old,pin(main,p));assert.notEqual(old,latest);
 assert.equal(imports(b).length,0);assert.equal(imports(effective.get(p)).length,0);
 // Data-only exports evaluated without network, DOM, or production mutation.
 const read=(v)=>{const t=v.toString();const names=p===direct?['directCareerMetadata','directCareerRows']:['RESEARCH_SEED_PACK'];const obj=vm.runInNewContext(t.replace(/^export const /gm,'const ')+'\n;({'+names.join(',')+'});',Object.create(null),{timeout:12000});return JSON.parse(JSON.stringify(obj));};
 const a=read(effective.get(p)),z=read(b);
 let details;
 if(p===direct){
  assert.equal(a.directCareerMetadata,z.directCareerMetadata);
  const keysA=Object.keys(a.directCareerRows),keysB=Object.keys(z.directCareerRows),added=keysB.filter(k=>!Object.hasOwn(a.directCareerRows,k)),removed=keysA.filter(k=>!Object.hasOwn(z.directCareerRows,k)),changed=keysB.filter(k=>Object.hasOwn(a.directCareerRows,k)&&JSON.stringify(a.directCareerRows[k])!==JSON.stringify(z.directCareerRows[k]));
  details={metadata:z.directCareerMetadata,oldRows:keysA.length,newRows:keysB.length,added:added.length,removed:removed.length,changed:changed.length,addedKeys:added,removedKeys:removed,changedKeys:changed};
 }else{
  const q=a.RESEARCH_SEED_PACK,r=z.RESEARCH_SEED_PACK;assert.equal(q.sourceMetadataSha256,r.sourceMetadataSha256);assert.equal(q.schema,r.schema);
  const fields=Object.keys(r).filter(k=>JSON.stringify(q[k])!==JSON.stringify(r[k]));
  details={schema:r.schema,metadata:r.sourceMetadataSha256,oldSourceCommit:q.sourceCommit,newSourceCommit:r.sourceCommit,changedFields:fields,engineBlobs:r.engineBlobs,dataBlobs:r.dataBlobs,counts:Object.fromEntries(Object.keys(r).filter(k=>r[k]&&typeof r[k]==='object').map(k=>[k,Object.keys(r[k]).length]))};
 }
 effective.set(p,b);return {path:p,old,latest,bytes:b.length,details};
});
const newRewrites=rewrites.map(e=>({...e,new:e.new.replace(token,newToken)}));
assert.equal(newRewrites.length,108);assert(newRewrites.every(e=>e.new.includes('?v='+newToken)));
const newBlobs=[];
for(const [p,b] of effective){const r=rewrite(b,newRewrites.filter(e=>e.from===p)),priorBlob=blobs.find(x=>x.path===p);assert(priorBlob);assert(!r.toString().includes('?v='+token));if(p.endsWith('.js')||p.endsWith('.mjs')){if(newRewrites.some(e=>e.from===p)){const prevImports=imports(overlay.get(p),true);const nextImports=imports(r,true).map(e=>({...e,spec:e.spec.replaceAll(newToken,token)}));assert.deepEqual(nextImports,prevImports,p);}}
 newBlobs.push({path:p,effective:hash(b),rollout:hash(r),previousRollout:priorBlob.rollout,latestMain:delta.includes(p)?pin(latestMain,p):priorBlob.latestMain});}
assert.equal(newBlobs.length,63);assert.equal(newBlobs.filter(x=>x.rollout!==x.latestMain).length,61);
const seedInfo=updated.find(x=>x.path===seed).details;
const enginePinComparison=Object.entries(seedInfo.engineBlobs||{}).map(([p,declared])=>{const b=newBlobs.find(x=>x.path===p);let selected=b?.effective;if(!selected){try{selected=pin(base,p)}catch{selected=null}}return {path:p,declared,effective:selected,matches:declared===selected};});
const after=refs();assert.deepEqual(after,before);
const result={schema:'XPZ_C_REV54_MAIN_DATA_CACHE_REFRESH_V1',status:'PASS_STATIC_DELTA',main:latestMain,previousMain:main,base,fastContent:fast,fastHead,c:currentC,priorPlanBlob:hash(oldResultBytes),oldToken:token,token:newToken,refsBefore:before,refsAfter:after,prior63HashesVerified:blobs.length,delta:updated,enginePinComparison,candidate:{files:newBlobs.length,rewrites:newRewrites.length,html:14,edgesDerived:450,treeChanged:newBlobs.filter(x=>x.rollout!==x.latestMain).length,changedRollout:newBlobs.filter(x=>x.rollout!==x.previousRollout).length},objectsVerified:cache.size,blobs:newBlobs,rewrites:newRewrites,productionChanged:false,browserTested:false,adoptedByA:false,finalAdmission:false,next:'Review seed engine identity mismatches with A; independently test exact selected adoption, not stale prior overlay. Data metadata equality is not effective identity.'};
console.log('RESULT '+JSON.stringify(result));
