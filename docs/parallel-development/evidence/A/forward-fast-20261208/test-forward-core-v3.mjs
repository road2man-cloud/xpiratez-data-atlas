import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {runInNewContext} from 'node:vm';
import {inflateRawSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
const base='ba7b60805fe0bb059717d239ad7507fd4175cd45',repo='D:/workspace/xpz-c-repro-67f89425.git';
const repoName='road2man-cloud/xpiratez-data-atlas',root='file:///xpz-a-forward-v2-virtual/';
const local=(name)=>readFileSync(new URL(name,import.meta.url));
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
const opts={maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['ignore','pipe','pipe']};
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],opts);
const gh=(path)=>execFileSync('gh',['api',path],opts);
const cache=new Map(),pins=new Map(),overrides=new Map();
function bytes(p){
 if(!cache.has(p)){
  const h=git(repo,'rev-parse',base+':'+p).toString().trim();assert.match(h,/^[a-f0-9]{40}$/);
  let b;for(const dir of [repo,'D:/xpiratez-data-atlas']){try{b=git(dir,'cat-file','blob',h);break}catch{}}
  if(!b){const r=JSON.parse(gh('repos/'+repoName+'/git/blobs/'+h));assert.equal(r.sha,h);b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size)}
  assert.equal(hash(b),h,p);cache.set(p,b);pins.set(p,h);
 }
 return cache.get(p);
}
function effective(p){return overrides.get(p)||bytes(p)}
function artifact(id,expectedZip,expectedJson){
 const zip=gh('repos/'+repoName+'/actions/artifacts/'+id+'/zip');assert.equal(sha(zip),expectedZip);
 let e=-1;for(let i=zip.length-22;i>=Math.max(0,zip.length-65557);i--)if(zip.readUInt32LE(i)===0x06054b50&&i+22+zip.readUInt16LE(i+20)===zip.length){e=i;break}
 assert(e>=0);let p=zip.readUInt32LE(e+16),found=[];
 for(let i=0;i<zip.readUInt16LE(e+10);i++){
  assert.equal(zip.readUInt32LE(p),0x02014b50);
  const method=zip.readUInt16LE(p+10),compressed=zip.readUInt32LE(p+20),plain=zip.readUInt32LE(p+24),nl=zip.readUInt16LE(p+28),xl=zip.readUInt16LE(p+30),cl=zip.readUInt16LE(p+32),off=zip.readUInt32LE(p+42),name=zip.toString('utf8',p+46,p+46+nl);p+=46+nl+xl+cl;
  if(!name.endsWith('.json'))continue;
  assert.equal(zip.readUInt32LE(off),0x04034b50);const start=off+30+zip.readUInt16LE(off+26)+zip.readUInt16LE(off+28),chunk=zip.subarray(start,start+compressed);
  const b=method===0?chunk:inflateRawSync(chunk,{maxOutputLength:64*1024*1024});assert.equal(b.length,plain);assert.equal(sha(b),expectedJson);found.push(JSON.parse(b));
 }
 assert.equal(found.length,1);return found[0];
}
const corePath='public/research-v2/forward/forward-core.js',frontierPath='public/research-v2/forward/incremental-lab-frontier.mjs';
const modes=['old','new','actual'];
registerHooks({resolve(s,c,next){if(s.startsWith(root))return {url:s,shortCircuit:true};if(c.parentURL?.startsWith(root)&&s.startsWith('.'))return {url:new URL(s,c.parentURL).href,shortCircuit:true};return next(s,c)},load(url,c,next){if(!url.startsWith(root))return next(url,c);const [mode,...parts]=decodeURIComponent(new URL(url).pathname.slice('/xpz-a-forward-v2-virtual/'.length)).split('/');assert(modes.includes(mode));const p=parts.join('/');return {format:'module',source:mode!=='old'&&p===corePath?local('forward-core-v3.js'):mode!=='old'&&p===frontierPath?local('incremental-lab-frontier-v3.mjs'):effective(p),shortCircuit:true}}});
const old=await import(root+'old/'+corePath),fast=await import(root+'new/'+corePath);
const data=JSON.parse(bytes('public/data/soldiers-modern-index.json')),rules=data.researchRules;
const initial=()=>({researched:new Set(),disabled:new Set(),items:{},baseFunctions:new Set(),activeResearch:new Set(),pendingFree:null});
const oldIndex=old.makeForwardIndex(data),newIndex=fast.makeForwardIndex(data);
const checks=[];let parity=0;
function compare(w,label,oi=oldIndex,ni=newIndex){
 const a=old.forwardLabCandidates(oi,w),b=fast.forwardLabCandidates(ni,w);assert.deepEqual(b,a,label);parity++;return b;
}
const fixture={researchRules:{
 A:{cost:1,unlocks:['B','P'],getOneFree:['F'],getOneFreeProtected:{G:['Q']}},
 B:{cost:1,dependencies:['MISSING']},P:{cost:0,requires:['G']},F:{cost:1},Q:{cost:1},G:{cost:1},
 ITEM:{cost:1,needItem:true,neededItem:'X',destroyItem:true},FUNC:{cost:1,requiresBaseFunc:['LAB']},
 D:{cost:1,dependencies:['A']},STR_UNAVAILABLE:{cost:1}
}};
const fi=old.makeForwardIndex(fixture),fj=fast.makeForwardIndex(fixture);let w=initial();
const eq=label=>compare(w,label,fi,fj);
eq('initial');w.researched.add('A');assert(eq('direct bypass').some(c=>c.id==='B'&&!c.conditional));w.researched.add('F');w.researched.add('P');assert(!eq('consumed free and protected unlock').some(c=>c.id==='A'));
w.researched.add('G');assert(eq('protected free becomes eligible').some(c=>c.id==='A'&&c.kind==='repeat'));w.disabled.add('Q');assert(!eq('protected free disabled').some(c=>c.id==='A'));w.disabled.delete('Q');assert(eq('reenabled protected free').some(c=>c.id==='A'));
w.items.X=1;assert(!eq('stock obtained').find(c=>c.id==='ITEM').conditional);w.items.X=2;eq('positive stock count unchanged');w.items.X=0;assert(eq('stock consumed').find(c=>c.id==='ITEM').conditional);
w.baseFunctions.add('LAB');assert(!eq('base function obtained').find(c=>c.id==='FUNC').conditional);w.baseFunctions.delete('LAB');eq('base function removed');w.activeResearch.add('B');assert(!eq('active research excluded').some(c=>c.id==='B'));w.activeResearch.delete('B');
w.pendingFree={source:'A',choices:['Q']};assert.deepEqual(eq('pending free blocks lab'),[]);w.researched.add('Q');w.pendingFree=null;eq('free settled');
const returned=eq('cache ownership');returned[0].id='MUTATED';returned[0].eligibility.dependencies.push('MUTATED');eq('consumer mutation isolated');
w.researched=['A'];w.disabled=[];eq('array state fallback');w.researched=new Set(['A']);w.disabled=new Set();eq('fallback back to sets');
w.researched=new Map([['A',0],['F',1]]);eq('map state fallback');w.researched=new Set();w.disabled=new Set();eq('map back to native sets');
w.items=new Map([['X',1]]);eq('map stock');w.items=['X'];eq('array stock');w.items=null;eq('missing stock');w.items={};eq('empty stock');
const alternate=initial();compare(alternate,'second index independent',fi,fast.makeForwardIndex(fixture));eq('undo to earlier state');fast.invalidateForwardLabCandidates(fj);eq('explicit invalidation');
checks.push('targeted real engine API differential cases');
const start=initial();compare(start,'real rules initial');
const keys=Object.keys(rules);let r=0x5a17;const pick=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return keys[r%keys.length]};
for(let i=0;i<80;i++){const id=pick();start.researched.has(id)?start.researched.delete(id):start.researched.add(id);if(i%7===0)start.disabled.add(pick());compare(start,'real rule transition '+i);}
checks.push('80 real-rule transitions');
console.log('TARGETED '+JSON.stringify({checks,parity,ruleCount:keys.length,stats:fast.forwardLabCandidateStats(newIndex),sourcePins:Object.fromEntries(pins)}));
