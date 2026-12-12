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
const native=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];assert(native);const am={exports:{}};vm.runInNewContext(native,{module:am,exports:am.exports});const acorn=am.exports;
function imports(b,allowComputed=false){const ast=acorn.parse(b.toString(),{ecmaVersion:'latest',sourceType:'module'}),out=[];function walk(n){if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(walk);return;}if((['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type)&&n.source)||n.type==='ImportExpression'){if(typeof n.source.value!=='string')assert(allowComputed,'nonliteral import in data/core');out.push({spec:typeof n.source.value==='string'?n.source.value:b.toString().slice(n.source.start,n.source.end),line:b.toString().slice(0,n.source.start).split('\n').length});}for(const v of Object.values(n))walk(v);}walk(ast);return out;}
function rewrite(b,edges){const lines=b.toString().split('\n'),groups=new Map();for(const x of edges){const k=JSON.stringify([x.line,x.old,x.new]);groups.set(k,(groups.get(k)||0)+1)}for(const [k,n] of groups){const [line,from,to]=JSON.parse(k),s=lines[line-1];assert.equal(s.split(from).length-1,n,k);lines[line-1]=s.split(from).join(to);}return Buffer.from(lines.join('\n'))}
const previousMain='01b9136bc4235d8a04a375acca15a5b1ef0d057c',latestMain='5e4535dbf8a4867157b6fbd1660c477034f5e55e',currentC='fc64c78b08412e54fdb03f48e0c81fce9125b5e5',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',fastHead='279ff24c01ef2186171f51dfbadb65805881e1bc';
const priorPath='docs/parallel-development/evidence/C/XPZ-C-0001-rev54-main-data-cache-refresh-result.json';
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208','refs/heads/worker/b-0001','refs/heads/worker/d-0001','refs/heads/worker/d-0002']).toString().trim().split(/\r?\n/).map(l=>l.split(/\s+/).reverse()));
const before=refs();const expected={main:latestMain,'gh-pages':pages,'worker/c-0001':currentC,'worker/a-0003-effective-identity':base,'worker/a-0003-forward-fast-20261208':fastHead,'worker/b-0001':'26feb7083217a0ec87bd1ad8c2f843642c13fa6c','worker/d-0001':'340c4a19d04085fad0c3127c4e5878a2cd5f5838','worker/d-0002':'2ab1d17a1d146c94726fd8e97b292ba565681895'};
for(const [k,v] of Object.entries(expected))assert.equal(before['refs/heads/'+k],v,k);
const ledger=pin(latestMain,'docs/parallel-development/ledger.json');assert.equal(ledger,'019ca16ba32252f95af0b746d1c9dc8ddee8092c');
const priorBytes=exact(priorPath,pin(currentC,priorPath));assert.equal(hash(priorBytes),'51754a8a73f38765b75eb7ec9e644af19657b3ad');
const prior=JSON.parse(priorBytes);assert.equal(prior.main,previousMain);assert.equal(prior.token,'xpz-c-whole-candidate-54-3');assert.equal(prior.base,base);assert.equal(prior.fastHead,fastHead);assert.equal(prior.blobs.length,63);assert.equal(prior.rewrites.length,108);
const pb=exact(planPath,pin(c,planPath));assert.equal(hash(pb),'68f7d451c38c271a09ea1382c28e6f725a6274ea');const plan=JSON.parse(pb);
const result={schema:'XPZ_C_REV54_MAIN_PREFIX_CACHE_DELTA_V1',main:latestMain,previousMain,base,fastHead,c:currentC,pages,ledger,priorPlanBlob:hash(priorBytes),oldToken:prior.token,token:'xpz-c-whole-candidate-54-4',refsBefore:before,checks:[],productionChanged:false,browserTested:false,adoptedByA:false,finalAdmission:false};
const check=t=>{result.checks.push(t);console.log('PASS '+t)};
try{
const direct='public/data/soldier-career-normalized-v1-direct.js',seed='public/soldiers/modern/precomputed-research-seeds-v10.js';
const delta=git(['diff','--name-only',previousMain,latestMain]).toString().trim().split(/\r?\n/);assert.deepEqual(delta,[direct,seed]);
check('latest main delta is exactly two data modules; eight refs and ledger match checkpoint');
const effective=new Map(),patchLog=[];
for(const x of plan.blobs)effective.set(x.path,exact(x.path,x.before));
const patchRoots=new Set(plan.rootEngineBlobs.map(x=>x.path)),bInput=plan.patchInputs.find(x=>x.path.startsWith('docs/'));
const vf={readFileSync(p){const b=effective.get(p)||(p===bInput.path?exact(p,bInput.blob):null);assert(b,p);return b},writeFileSync(p,b){assert(patchRoots.has(p),p);effective.set(p,Buffer.from(b))}};
for(const name of ['shared','hardened']){const x=plan.patchInputs.find(x=>x.path.endsWith('residence-'+name+'-patch.mjs'));assert(x);const code=exact(x.path,x.blob).toString().replace(/^import .*;\r?$/gm,'');vm.runInNewContext(code,{fs:vf,assert,createHash,Buffer,process:{argv:['node',x.path,bInput.path]},console:{log:(...a)=>patchLog.push(a.join(' '))}},{filename:x.path,timeout:10000})}
for(const x of plan.mainDelta)effective.set(x.path,exact(x.path,x.newMain));
effective.set(core,exact(core,pin(fast,core)));effective.set(frontier,exact(frontier,pin(fast,frontier)));
for(const x of prior.delta)effective.set(x.path,exact(x.path,x.latest));
assert.equal(effective.size,prior.blobs.length);
for(const x of prior.blobs){const b=effective.get(x.path);assert(b,x.path);assert.equal(hash(b),x.effective,x.path);assert.equal(hash(rewrite(b,prior.rewrites.filter(e=>e.from===x.path))),x.rollout,x.path);}
check('reconstructed prior planned bytes reproduce all 63 recorded effective and rollout hashes');
const read=(p,b)=>{const names=p===direct?['directCareerMetadata','directCareerRows']:['RESEARCH_SEED_PACK'];const obj=vm.runInNewContext(b.toString().replace(/^export const /gm,'const ')+'\n;({'+names.join(',')+'});',Object.create(null),{timeout:20000});return JSON.parse(JSON.stringify(obj));};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const keyDelta=(a={},b={})=>{const ak=Object.keys(a),bk=Object.keys(b);return {old:ak.length,new:bk.length,added:bk.filter(k=>!Object.hasOwn(a,k)),removed:ak.filter(k=>!Object.hasOwn(b,k)),changed:bk.filter(k=>Object.hasOwn(a,k)&&!equal(a[k],b[k]))};};
const summarize=(x,depth=2)=>{if(x===null||typeof x!=='object')return typeof x==='string'&&x.length>250?x.slice(0,250):x;if(Array.isArray(x))return {type:'array',length:x.length};const keys=Object.keys(x);if(!depth||keys.length>30)return {type:'object',keys:keys.length};return Object.fromEntries(keys.map(k=>[k,summarize(x[k],depth-1)]));};
let seedPack;
result.delta=delta.map(p=>{
 const prev=effective.get(p),old=hash(prev),latest=pin(latestMain,p),b=exact(p,latest);assert.equal(old,pin(previousMain,p));assert.notEqual(old,latest);assert.equal(imports(b).length,0);assert.equal(imports(prev).length,0);const a=read(p,prev),z=read(p,b);let details;
 if(p===direct){assert.equal(a.directCareerMetadata,z.directCareerMetadata);const kd=keyDelta(a.directCareerRows,z.directCareerRows);details={metadata:z.directCareerMetadata,rows:kd,changedRowFields:kd.changed.map(k=>({key:k,fields:keyDelta(a.directCareerRows[k],z.directCareerRows[k])}))};}
 else{const q=a.RESEARCH_SEED_PACK,r=z.RESEARCH_SEED_PACK;assert.equal(q.schema,r.schema);assert.equal(q.sourceMetadataSha256,r.sourceMetadataSha256);seedPack=r;const kd=keyDelta(q,r);details={schema:r.schema,metadata:r.sourceMetadataSha256,oldSourceCommit:q.sourceCommit,newSourceCommit:r.sourceCommit,fields:kd,rows:keyDelta(q.rows,r.rows),targets:keyDelta(q.targets,r.targets),engineBlobsChanged:!equal(q.engineBlobs,r.engineBlobs),dataBlobsChanged:!equal(q.dataBlobs,r.dataBlobs),prefixIndex:{old:summarize(q.prefixIndex),new:summarize(r.prefixIndex),fields:keyDelta(q.prefixIndex,r.prefixIndex)},seedExpansion:{old:summarize(q.seedExpansion),new:summarize(r.seedExpansion),fields:keyDelta(q.seedExpansion,r.seedExpansion)},careerResearchScan:{old:summarize(q.careerResearchScan),new:summarize(r.careerResearchScan)},attempts:{old:summarize(q.attempts),new:summarize(r.attempts)}};}
 effective.set(p,b);return {path:p,old,latest,bytes:b.length,details};
});
check('new data exports parsed; metadata stable and no new module edges');
const newToken=result.token;const rewrites=prior.rewrites.map(e=>({...e,new:e.new.replace(prior.token,newToken)}));assert.equal(rewrites.length,108);assert(rewrites.every(e=>e.new.includes('?v='+newToken)));
const blobs=[];
for(const [p,b] of effective){const prev=prior.blobs.find(x=>x.path===p);assert(prev);const edges=rewrites.filter(e=>e.from===p),r=rewrite(b,edges);assert(!r.toString().includes('?v='+prior.token));const latest=delta.includes(p)?pin(latestMain,p):prev.latestMain;
 if(edges.length&&(p.endsWith('.js')||p.endsWith('.mjs'))){const expected=imports(rewrite(b,prior.rewrites.filter(e=>e.from===p)),true),actual=imports(r,true).map(e=>({...e,spec:e.spec.replaceAll(newToken,prior.token)}));assert.deepEqual(actual,expected,p);}
 blobs.push({path:p,effective:hash(b),rollout:hash(r),previousRollout:prev.rollout,latestMain:latest});}
assert.equal(blobs.length,63);assert.equal(blobs.filter(x=>x.rollout!==x.latestMain).length,61);assert.equal(blobs.filter(x=>x.effective!==prior.blobs.find(y=>y.path===x.path).effective).length,2);
result.blobs=blobs;result.rewrites=rewrites;result.candidate={files:blobs.length,rewrites:rewrites.length,html:prior.candidate.html,edgesDerived:prior.candidate.edgesDerived,graphCountInherited:true,treeChanged:blobs.filter(x=>x.rollout!==x.latestMain).length,changedRollout:blobs.filter(x=>x.rollout!==x.previousRollout).length,effectiveChanged:2};
check('incremental token rollout preserves graph and updates only two effective data inputs');
result.enginePinComparison=Object.entries(seedPack.engineBlobs||{}).map(([p,declared])=>{const b=blobs.find(x=>x.path===p);const effective=b?.effective??pin(base,p),main=pin(latestMain,p);return {path:p,declared,effective,main,matches:declared===effective,matchesMain:declared===main};});
const dataPaths={modernGzip:'public/data/soldiers-modern-index.json.gz',catalog:'public/data/soldier-source-catalog.json'};
result.dataPinComparison=Object.entries(seedPack.dataBlobs||{}).map(([key,declared])=>{const p=dataPaths[key];assert(p,key);const effective=blobs.find(x=>x.path===p)?.effective??pin(base,p),main=pin(latestMain,p);return {key,path:p,declared,effective,main,matches:declared===effective,matchesMain:declared===main};});
result.identitySummary={engineDeclared:result.enginePinComparison.length,engineMatched:result.enginePinComparison.filter(x=>x.matches).length,engineMatchedMain:result.enginePinComparison.filter(x=>x.matchesMain).length,dataDeclared:result.dataPinComparison.length,dataMatched:result.dataPinComparison.filter(x=>x.matches).length,dataMatchedMain:result.dataPinComparison.filter(x=>x.matchesMain).length};
check('seed declared engine and data fingerprints independently compared to effective plan and current main');
result.next='If no selected A integration, assess prefix proof identity and retained pruning evidence access. Never inherit exhaustion/attempt decisions across effective engine identities. Do not repeat prior cache or semantic negative trials; no final browser certificate until adopted candidate.';
result.status='PASS_STATIC_DELTA';result.ok=true;
}catch(e){result.ok=false;result.status='FAIL';result.error=String(e.stack??e)}finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=cache.size;const compact={...result};
if(result.ok){
 compact.outputFormat='delta-compact-v1';
 compact.rolloutHashes=prior.blobs.map(x=>result.blobs.find(y=>y.path===x.path).rollout);
 compact.effectiveDeltas=result.blobs.filter(x=>x.effective!==prior.blobs.find(y=>y.path===x.path).effective).map(x=>({path:x.path,effective:x.effective,latestMain:x.latestMain}));
 compact.rewriteRule={from:prior.token,to:result.token,count:result.rewrites.length};
 delete compact.blobs;delete compact.rewrites;
 const cap=(d)=>{if(!d||typeof d!=='object')return;for(const [k,v] of Object.entries(d)){if(Array.isArray(v)&&v.length>30)d[k]={count:v.length,first30:v.slice(0,30)};else if(v&&typeof v==='object'&&!Array.isArray(v))cap(v);}};
 compact.delta=structuredClone(result.delta);for(const x of compact.delta)cap(x.details);
}
console.log('RESULT '+JSON.stringify(compact));if(!result.ok||!result.refsUnchanged)process.exitCode=1;}
