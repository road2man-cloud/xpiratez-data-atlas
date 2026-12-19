// XPZ-C-0001 / Rev35 acquisition identity audit. No planner execution.
// Compute the producer's exact acquisitionVersion from Git blob bytes;
// hypothetical overlays are explicitly not committed/integrated candidates.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const main='28e92941da97d35adf5f0dbdf8b6dbf7e674a465';
const candidate='1dc9fd58a15e691b9927186f50e49bf9040c1984';
const prior='297c616f42ad342b3d9e1ac196f8b440f16c2435';
const workflow='.github/workflows/produce-soldier-chronology.yml';
const seed='public/soldiers/modern/precomputed-research-seeds-v10.js';
const planner='public/soldiers/modern/logical-research-route.js';
const direct='public/data/soldier-career-normalized-v1-direct.js';
const index='public/data/soldiers-modern-index.json';
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:64*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
const bytes=(blob)=>execFileSync('git',['cat-file','blob',blob],{maxBuffer:64*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const tree=(ref,paths)=>Object.fromEntries(git('ls-tree','-r',ref,'--',...paths).trim().split('\n').map(x=>{const [mode,p]=x.split('\t');return [p,mode.split(' ')[2]]}));
const readRef=(r,p)=>git('show',r+':'+p);
function extract(y){
 const lines=y.split('\n').map(x=>x.trimStart());
 const a=lines.findIndex(x=>x==='const engineHash=createHash(\'sha256\');');
 const b=lines.findIndex(x=>x==='const acquisitionVersion=engineHash.update(metadata).digest(\'hex\');');
 assert(a>=0&&b===a+3,'hash block changed');
 return lines.slice(a,b+1).join('\n');
}
const producer=extract(readRef(main,workflow));
assert.equal(extract(readRef(candidate,workflow)),producer,'candidate hash algorithm changed');
assert.equal(extract(readRef(prior,workflow)),producer,'prior hash algorithm changed');
const inputLine=producer.split('\n')[2];
const paths=[workflow,...JSON.parse(inputLine.slice(inputLine.indexOf('['),inputLine.indexOf(']')+1).replaceAll("'",'"'))];
assert.equal(paths.length,18);assert.equal(new Set(paths).size,18);
const M=tree(main,[...paths,direct]),A=tree(candidate,[...paths,direct]),P=tree(prior,[...paths,direct]);
for(const p of [...paths,direct])for(const t of [M,A,P])assert.match(t[p]||'',/^[a-f0-9]{40}$/);
const cache=new Map();
const get=h=>{if(!cache.has(h)){const b=bytes(h);assert.equal(sha(b),h);cache.set(h,b)}return cache.get(h)};
const metadata=JSON.parse(get(M[index])).meta.source.metadataSha256;
assert.equal(metadata,'a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e');
assert.equal(A[index],M[index]);assert.equal(P[index],M[index]);
assert.equal(M[direct],'71f85d93e0228a9c0f36434e60fc47677962b049');
assert.equal(A[direct],'a2b534fcefcae84626c7fd4eda1c73944af75ff1');
assert.equal(M[seed],'caa2ce4890ee6d12b2812723d3d5455f5f68cf7f');
assert.equal(A[seed],'6247b26fd7a3f15b8c58d28df415bed588f65b1b');
const compute=new (Object.getPrototypeOf(async function(){}).constructor)('createHash','readFile','metadata',producer+'\nreturn acquisitionVersion;');
async function version(label,t,actual){
 const requested=[];
 const digest=await compute(createHash,async p=>{assert(paths.includes(p));requested.push(p);return get(t[p])},metadata);
 assert.deepEqual(requested,paths);
 const independent=createHash('sha256');for(const p of paths)independent.update(get(t[p]));independent.update(metadata);
 assert.equal(digest,independent.digest('hex'));
 return {label,actual,acquisitionVersion:digest};
}
const diff=paths.filter(p=>M[p]!==A[p]).map(p=>({path:p,main:M[p],candidate:A[p]}));
assert.equal(diff.length,5);
const all=[await version('main',M,true),await version('prior successful A runtime CI',P,true),await version('current A candidate',A,true),
 await version('candidate plus latest checkpoint only',{...A,[direct]:M[direct]},false),
 await version('candidate plus latest seed only',{...A,[seed]:M[seed]},false),
 await version('candidate plus latest checkpoint and seed',{...A,[direct]:M[direct],[seed]:M[seed]},false),
 await version('main with C planner only',{...M,[planner]:A[planner]},false),
 await version('main with A workflow only',{...M,[workflow]:A[workflow]},false)];
const h=i=>all[i].acquisitionVersion;
assert.equal(h(1),h(2),'prior A CI hashed inputs differ from current A');
assert.equal(h(2),h(3),'checkpoint alone is not an acquisitionVersion input');
assert.notEqual(h(2),h(4),'seed revision must change acquisitionVersion');
assert.equal(h(4),h(5),'checkpoint does not affect acquisitionVersion');
assert.notEqual(h(0),h(6),'planner must change acquisitionVersion');
assert.notEqual(h(0),h(7),'workflow alone must change acquisitionVersion');
assert.notEqual(h(0),h(5));
const out={status:'pass',main,candidate,prior,metadata,inputFiles:paths,changedInputs:diff,verifiedUniqueBlobs:cache.size,bytesVerified:[...cache.values()].reduce((n,b)=>n+b.length,0),versions:all,liveStateKeyCalculated:false,actualGameCertified:false,productionChanged:false};
console.log(JSON.stringify(out));
