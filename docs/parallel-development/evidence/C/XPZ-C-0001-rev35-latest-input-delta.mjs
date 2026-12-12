// XPZ-C-0001 / Rev35 new main delta, pinned to 2026-12-07.
// Read-only verification of changed inputs; no repeated planner benchmarks.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const old='28e92941da97d35adf5f0dbdf8b6dbf7e674a465';
const main='bde57fb59b63f308b06310fd1b9cc9f1b8b240ab';
const candidate='1dc9fd58a15e691b9927186f50e49bf9040c1984';
const direct='public/data/soldier-career-normalized-v1-direct.js';
const seed='public/soldiers/modern/precomputed-research-seeds-v10.js';
const workflow='.github/workflows/produce-soldier-chronology.yml';
const env={...process.env,GIT_NO_LAZY_FETCH:'1'};
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:64*1024*1024,env});
const cache=new Map();
function bytes(h){if(!cache.has(h)){const b=execFileSync('git',['cat-file','blob',h],{maxBuffer:64*1024*1024,env});assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h);cache.set(h,b)}return cache.get(h)}
const blob=(r,p)=>git('rev-parse',r+':'+p).trim();
function read(r,p,h){assert.equal(blob(r,p),h);return bytes(h).toString('utf8')}
const parse=s=>JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const changed=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!eq(a[k],b[k]));
const directs=[read(old,direct,'71f85d93e0228a9c0f36434e60fc47677962b049'),read(main,direct,'2140a395e8ddfae6d430045b84b185a51a78cc22'),read(candidate,direct,'a2b534fcefcae84626c7fd4eda1c73944af75ff1')].map(parse);
const id='alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0';
for(const d of directs)assert.deepEqual(Object.keys(d),[id]);
const [a,b,c]=directs.map(d=>d[id]);
assert.equal(b.actions.length,2110);assert.deepEqual(b.actions,a.actions);assert.deepEqual(b.actions,c.actions);
assert.deepEqual(changed(a,b),['extensionReplay']);
assert.deepEqual(changed(a.extensionReplay,b.extensionReplay),['cloudAttempts']);
const cp=b.extensionReplay.incrementalCheckpoint;
assert.equal(cp.actionCount,2110);assert.deepEqual(cp.chronologicalHistory.map(h=>h.step),b.actions);assert.equal(cp.state.researched.length,1416);
assert.deepEqual(a.extensionReplay.incrementalCheckpoint,cp);
const [ac,bc,cc]=[a,b,c].map(r=>r.extensionReplay.cloudAttempts);
assert.deepEqual(changed(ac,bc),['targets']);
const keys=Object.keys(bc.targets);assert.equal(keys.length,935);assert.deepEqual(keys,Object.keys(ac.targets));
const changedRecords=changed(ac.targets,bc.targets);assert.equal(changedRecords.length,100);
const total=x=>Object.values(x.targets).reduce((n,r)=>n+Number(r.tries||0),0);
assert.deepEqual([total(cc),total(ac),total(bc)],[11575,11731,11874]);
let fields={},increased=0,decreased=0,resolutionChanged=0,changedSignature=0;
for(const k of keys){
 const x=ac.targets[k],y=bc.targets[k];increased+=Number(y.tries>x.tries);decreased+=Number(y.tries<x.tries);resolutionChanged+=Number(x.targetResolved!==y.targetResolved);changedSignature+=Number(x.stateSignature!==y.stateSignature);
 for(const f of changed(x,y))fields[f]=(fields[f]||0)+1;
}
assert.deepEqual([increased,decreased,resolutionChanged,changedSignature],[100,0,0,100]);
const [x,y]=[read(old,seed,'caa2ce4890ee6d12b2812723d3d5455f5f68cf7f'),read(main,seed,'ea427199777c68d207c7ae6fe3e471c39cfb94ab')].map(parse);
assert.deepEqual(changed(x,y),['seedExpansion','careerResearchScan']);
assert.equal(Object.keys(y.rows).length,463);assert.deepEqual(x.rows,y.rows);assert.deepEqual(x.prefixIndex,y.prefixIndex);
const seedDelta=[];
function walk(a,b,p){if(eq(a,b))return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))walk(a[k],b[k],p+'.'+k)}else seedDelta.push({path:p,old:a??null,new:b??null})}
walk(x,y,'seed');assert.equal(seedDelta.length,6);
// Calculate only the new acquisition identities, using the exact workflow block.
const extract=(r)=>{const l=bytes(blob(r,workflow)).toString('utf8').split('\n').map(s=>s.trimStart());const i=l.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);return l.slice(i,i+4).join('\n')};
const source=extract(main);assert.equal(source,extract(candidate));
assert.equal(blob(main,workflow),'89c1bd6a47f9185f9a7d83590fb6144cc28ef690');
const l=source.split('\n')[2];const paths=[workflow,...JSON.parse(l.slice(l.indexOf('['),l.indexOf(']')+1).replaceAll("'",'"'))];assert.equal(paths.length,18);
const metadata=cp.sourceMetadataSha256;assert.equal(metadata,'a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e');
const calc=new (Object.getPrototypeOf(async function(){}).constructor)('createHash','readFile','metadata',source+'\nreturn acquisitionVersion;');
const version=(ref,overlay=false)=>calc(createHash,async p=>bytes(blob(overlay&&p===seed?main:ref,p)),metadata);
const newMain=await version(main),overlay=await version(candidate,true);
assert.notEqual(newMain,'16b023e5de6283211cfc01a5f51edd6abec9ba303d6f4ba58eaabe9691e618f9');
assert.notEqual(overlay,'cbbcdc0667128a313fc1f8711ec2732ac653fadfc545dd56b01693f0d48de329');
assert.notEqual(overlay,'6b910112ad3ab0396fa4f02cc60d9ee4d915fd1fc2921710110a2b1c7bd3a0e6');
console.log(JSON.stringify({status:'pass',old,main,candidate,actions:2110,research:1416,worldUnchanged:true,attemptRecords:935,tries:{candidate:total(cc),old:total(ac),main:total(bc)},changedRecords:changedRecords.length,increased,decreased,resolutionChanged,changedSignature,attemptFields:fields,pendingCascade:bc.pendingCascadeTasks.length,seedRows:463,seedRowsChanged:0,seedDelta,newMainAcquisitionVersion:newMain,hypotheticalRefreshedAAcquisitionVersion:overlay,checkedGitBlobs:cache.size,liveStateKeyCalculated:false,actualGameCertified:false,productionChanged:false}));
