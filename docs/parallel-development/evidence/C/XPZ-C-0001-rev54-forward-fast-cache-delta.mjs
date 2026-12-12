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
const before=refs();assert.equal(before['refs/heads/main'],main);assert.equal(before['refs/heads/worker/c-0001'],c);assert.equal(before['refs/heads/worker/a-0003-effective-identity'],base);assert.equal(before['refs/heads/worker/a-0003-forward-fast-20261208'],fast);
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
function imports(b){const ast=acorn.parse(b.toString(),{ecmaVersion:'latest',sourceType:'module'}),out=[];function walk(n){if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(walk);return;}if((['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type)&&n.source)||n.type==='ImportExpression'){assert.equal(typeof n.source.value,'string');out.push({spec:n.source.value,line:b.toString().slice(0,n.source.start).split('\n').length});}for(const v of Object.values(n))walk(v);}walk(ast);return out;}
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
const after=refs();assert.deepEqual(after,before);
const result={schema:'XPZ_C_REV54_FORWARD_FAST_CACHE_DELTA_V1',status:'PASS_STATIC_DELTA',main,base,fast,c,priorPlanBlob:hash(pb),token,refsBefore:before,refsAfter:after,publicDiff,prior:{files:62,rewrites:107,html:14,edges:449},candidate:{files:63,rewrites:108,html:14,edgesDerived:450,treeChanged},oldCore:hash(oldCore),newCore:hash(newCore),newFrontier:hash(newFrontier),addedEdge:edge,coreInbound:inbound,oldPlanRolloutHashesVerified:62,patchLog,objectsVerified:cache.size,blobs,rewrites,productionChanged:false,fullRouteRepeated:false,browserTested:false,adoptedByA:false,finalAdmission:false,next:'Browser import and warm-cache test on exact overlay; confirm A adoption/effective identity before final admission.'};
console.log('RESULT '+JSON.stringify(result));
