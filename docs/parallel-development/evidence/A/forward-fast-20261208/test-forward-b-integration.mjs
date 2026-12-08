import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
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

// Reconstruct the previously verified hardened engine in memory, without
// modifying C's repository or the existing A checkout.
const bReport=JSON.parse(gh('repos/'+repoName+'/git/blobs/7b6de4c255e9fb712990fb8ffc92467cb2b8fb12'));
const reportBytes=Buffer.from(bReport.content,'base64');assert.equal(hash(reportBytes),'7b6de4c255e9fb712990fb8ffc92467cb2b8fb12');
assert.equal(sha(reportBytes),'63616d795e0005b4fe7d568e04e1bb3f3ac570f283c5ba3327718887e70d2310');
const reportName='b-report.json';
const fs={readFileSync:p=>p===reportName?reportBytes:effective(p),writeFileSync:(p,b)=>overrides.set(p,Buffer.from(b))};
for(const p of ['tools/apply-test-XPZ-A-0003-residence-shared-patch.mjs','tools/apply-test-XPZ-A-0003-residence-hardened-patch.mjs']){
 const code=bytes(p).toString('utf8').replace(/^import .*;$/gm,'');
 runInNewContext(code,{fs,assert,createHash,Buffer,process:{argv:['node',p,reportName]},console},{filename:p});
}
for(const [p,h] of [['public/soldiers/modern/origin-witness.js','3236dac8e093d8e27f8e482c24dc6f77b5bb888c'],['public/soldiers/modern/specimen-supply.js','818530649330018a2731985ab25ea6b33bff9077'],['public/soldiers/modern/campaign-proof.js','dd18606f2102e564cfbafb52052210cdafbded6c']])assert.equal(hash(effective(p)),h);
const a=artifact(16080087626,'3bd09e8856ef3e4e158a2ac19d878d60e47db69f2fd52b937641c92ea346e0b3','93318a5d1131850a427549bf055f90b0af546885631cb92eceb99fbec40b9ca3');
assert(a.ok&&a.after.actions===2146&&a.after.research===1429&&!a.actualGameCertified);
console.log('ARTIFACT verified '+a.schema+' '+a.after.actions);
const page=new URL('actual/public/soldiers/modern/',root),missing=[];
globalThis.fetch=async input=>{
 const u=new URL(input instanceof Request?input.url:String(input),page);
 assert(u.href.startsWith(root+'actual/public/'),u.href);
 const p=decodeURIComponent(u.pathname.slice('/xpz-a-forward-v2-virtual/actual/'.length));
 try{return new Response(bytes(p),{status:200})}catch(e){missing.push(p);return new Response(null,{status:404})}
};
const old=await import(root+'old/'+corePath),fast=await import(root+'actual/'+corePath);
const {loadRuntime}=await import(root+'actual/public/db-runtime.js');
const {loadOriginRows}=await import(root+'actual/public/soldiers/modern/comparison-main.js');
const {loadBranchSoldierResults}=await import(root+'actual/public/branch-soldier-catalog.js');
const modern=await loadRuntime('../../data/soldiers-modern-index.json'),catalog=await(await fetch('../../data/soldier-source-catalog.json')).json();
const archive=await loadOriginRows(modern,catalog);assert(modern.originRows?.length,archive.errors.join('; '));
const registry=await loadBranchSoldierResults();assert.equal(modern.meta.source.metadataSha256,registry.sourceMetadataSha256);
const data={...fast.prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
const projected={...data,itemSupply:{...data.itemSupply}};
for(const p of a.projection){
 const copy=structuredClone(data.itemSupply[p.id]);projected.itemSupply[p.id]=copy;
 const src=copy.mapLoot.sources.filter(x=>x.terrain===p.terrain&&x.block===p.block&&x.placement==='fixedOnBlock');assert.equal(src.length,1);assert.equal(src[0].count,p.count);
 const paths=src[0].missionPaths.filter(x=>x.script===p.script&&x.deployment===p.deployment);assert.equal(paths.length,1);assert.deepEqual(paths[0].monthWeights,p.before);paths[0].monthWeights=p.after;
}
const book='STR_BOOK_OF_SORCERY',house='STR_LOC_GDX_HOUSE_DONE',stage='STR_LOC_GDX_HOUSE',b=a.residenceProjection;
const residence={...projected,missionResearchSources:{...projected.missionResearchSources,[house]:projected.missionResearchSources[house].map(x=>x.deployment===stage?{...x,scripts:[b.mission],startingCondition:'STR_STARCON_NOLANDTANKS'}:x)},itemSupply:{...projected.itemSupply,[book]:{...(projected.itemSupply[book]??{}),exists:true,mapLoot:{sourceCount:1,sources:[b.map],possiblyTruncated:false}}},b35Residence:b.bounty};
const {residenceProjectionVerified}=await import(root+'actual/public/soldiers/modern/specimen-supply.js');
assert(residenceProjectionVerified(residence));assert.deepEqual(missing,[]);


const s=fast.restoreForwardSession(residence,a.route),rules=residence.researchRules,index=fast.makeForwardIndex(residence);
const stable=v=>v instanceof Set?[...v].sort():v instanceof Map?Object.fromEntries([...v].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,x])=>[k,stable(x)])):Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const digest=w=>sha(JSON.stringify(stable(w)));
const start=s.current();assert.equal(digest(start),a.worldDigest);assert.equal(start.researched.size,1429);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const beforeGoals=goals.filter(id=>active(start,id)),baseCount=s.actionCount(),baseClaims=[...start.mapClaimKeys],rootActive=[...start.researched].filter(id=>active(start,id));
const readyRoot=fast.forwardLabCandidates(index,start).filter(fast.directlyReady);
assert.equal(readyRoot.length,128);
const priorBytes=local('forward-ready-deep-result.json');assert.equal(sha(priorBytes),'694fec948ae53e7ba4c4a4f59b31ad6f684fb3842b5b0b2dba034b7eeb8968dc');
const prior=JSON.parse(priorBytes);assert.equal(prior.summary.engineCommit,'a96300fb25e4a064b25e311d46d85a1e14b25638');
assert.equal(prior.summary.baseWorldDigest,digest(start));
for(const [p,h] of Object.entries(prior.sourceBlobs))assert.equal(hash(bytes(p)),h,p);
assert.equal(hash(local('forward-core-v3.js')),'e2b2f7011c63ccbd30d8132f504823972ed6375f');
assert.equal(hash(local('incremental-lab-frontier-v3.mjs')),'35830376189b02e0aa208da8e9d68ddef79483ef');
// Pin actual effective rule/supply/mission and catalog data, not just a declaration.
const scopeDigest=digest({metadata:residence.meta.source,sourceIds:residence.sourceItemIds,researchRules:residence.researchRules,itemSupply:residence.itemSupply,eventResearchSources:residence.eventResearchSources,missionResearchSources:residence.missionResearchSources,bounty:residence.b35Residence,careerReplayPolicies:residence.careerReplayPolicies});
assert.equal(scopeDigest,prior.identity.scopeDigest);assert.equal(sha(local('forward-core-v3.js')),prior.identity.engineFiles.core);assert.equal(sha(local('incremental-lab-frontier-v3.mjs')),prior.identity.engineFiles.frontier);assert.equal(sha(local('forward-ready-resume-deep.mjs')),prior.identity.engineFiles.resume);
const identity={schema:'READY_LANE_PIN_V1',priorReportSha256:sha(priorBytes),sourceBlobs:Object.fromEntries(pins),scopeDigest,engineFiles:{core:sha(local('forward-core-v3.js')),frontier:sha(local('incremental-lab-frontier-v3.mjs')),recovery:sha(local('forward-recovery-lane.mjs'))}};

assert.equal(prior.summary.actions,2393);assert.equal(prior.summary.research,1745);assert.equal(prior.search.trials,2713);
for(const [i,step] of prior.suffix.entries()){const r=s.append(step);assert(r.ok,'prior suffix '+i+' '+r.reason);}
const priorWorld=s.current();assert.equal(digest(priorWorld),prior.summary.finalWorldDigest);assert.equal(s.actionCount(),2393);assert.equal(priorWorld.researched.size,1745);assert(!priorWorld.pendingFree);
const protectedIds=[...priorWorld.researched].filter(id=>active(priorWorld,id));const facility=await import(root+'actual/public/soldiers/modern/facility-capability.js');

const recoveryBytes=local('forward-recovery-result.json');assert.equal(sha(recoveryBytes),'f57c9d4a18355a13e2120e8033444ae4fb79b9f1513559bf6f6d0864569a6774');const recovery=JSON.parse(recoveryBytes);
assert.equal(recovery.identity.scopeDigest,scopeDigest);assert.equal(recovery.summary.priorWorldDigest,digest(s.current()));assert.deepEqual(recovery.suffix.slice(0,prior.suffix.length),prior.suffix);
for(const step of recovery.recovery.suffix){const r=s.append(step);assert(r.ok,r.reason);}
const before=s.current(),beforeHash=digest(before),n=s.actionCount();assert.equal(beforeHash,recovery.summary.finalWorldDigest);assert.equal(n,2395);assert.equal(before.researched.size,1749);

const waveBytes=local('forward-wave2-result.json');assert.equal(sha(waveBytes),'75ca88036cfd2280aac0b063ca9398e5afa0188affcbb07bb41701540b2b6cf3');
const wave=JSON.parse(waveBytes);assert.equal(wave.identity.scopeDigest,scopeDigest);assert.equal(wave.summary.priorWorldDigest,beforeHash);assert.deepEqual(wave.suffix.slice(0,recovery.suffix.length),recovery.suffix);
for(const step of wave.suffix.slice(recovery.suffix.length)){const r=s.append(step);assert(r.ok,r.reason);}
const baseline=s.current(),baseHash=digest(baseline),baseActions=s.actionCount();assert.equal(baseHash,wave.summary.finalWorldDigest);assert.equal(baseActions,2397);assert.equal(baseline.researched.size,1749);assert(!baseline.pendingFree);
assert.deepEqual(fast.forwardLabCandidates(index,baseline).filter(fast.directlyReady).map(c=>c.id),['STR_CATGIRL_WARRIOR_RECRUITMENT']);

const fairBytes=local('forward-fair-recovery-result.json');assert.equal(sha(fairBytes),'e9053e0cd1f78f3b4584394a4c6b317467a81f891aa037194c674f3bede529b3');
const fair=JSON.parse(fairBytes);assert.equal(fair.identity.scopeDigest,scopeDigest);assert.equal(fair.summary.priorWorldDigest,baseHash);assert.deepEqual(fair.suffix.slice(0,wave.suffix.length),wave.suffix);
for(const step of fair.recovery.suffix){const r=s.append(step);assert(r.ok,r.reason);}
const initial=s.current(),initialDigest=digest(initial),initialN=s.actionCount();assert.equal(initialDigest,fair.summary.finalWorldDigest);assert.equal(initialN,2420);assert.equal(initial.researched.size,1779);assert(!initial.pendingFree);
const protectedActive=[...initial.researched].filter(id=>active(initial,id));
const bPins=[['36','b11093244f7cf15c779c0511fbce760b6b017c2c'],['37','c68f678fd6d5e7f9256dd2880e6bbced8117251f'],['38','7d53c4cf0f5b8a5ce3c7a6a07ff1d64e324969d8']];
const reports=bPins.map(([id,h])=>{const obj=JSON.parse(gh('repos/'+repoName+'/git/blobs/'+h));const b=Buffer.from(obj.content,'base64');assert.equal(hash(b),h);return {id,h,report:JSON.parse(b)}});
assert.deepEqual(reports.map(x=>x.report.suffix.length),[8,14,16]);assert.equal(reports[2].report.end.actions,2169);
const groups=[];
for(const {id,report} of reports){
 const steps=report.suffix;
 for(let i=0;i<steps.length;){
   const g=[steps[i++]];
   if(g[0].type==='eventItem'){assert.equal(steps[i].type,'collectItemReward');g.push(steps[i++]);assert(['research','repeatResearch'].includes(steps[i].type));g.push(steps[i++]);}
   if(['research','repeatResearch'].includes(g.at(-1).type)&&steps[i]?.type==='freeResearch'){assert.equal(steps[i].source,g.at(-1).id);g.push(steps[i++]);}
   groups.push({report:id,steps:g});
 }
}
const logs=[],suffix=[];const begin=performance.now();
for(const group of groups){
 const oldN=s.actionCount(),old=s.current(),oldHash=digest(old);
 const desired=group.steps.filter(x=>x.type==='research'||x.type==='freeResearch').map(x=>x.research||x.id);
 if(desired.length&&desired.every(id=>active(old,id))){logs.push({...group,status:'already-active',desired});continue;}
 const actual=[],attempts=[];let sourceIndex=null,reason=null;
 for(const original of group.steps){
   let step=structuredClone(original);
   if(step.type==='eventItem')sourceIndex=s.actionCount();
   if(step.type==='collectItemReward'){
     const eligible=s.itemRewards(step.randomItem).filter(x=>x.sourceIndex===sourceIndex&&x.source===step.source&&x.script===step.script&&x.randomItem===step.randomItem);
     if(eligible.length!==1){reason='unique current-history receipt unavailable';break;}
     step=eligible[0].step;
   }
   if(step.type==='research'&&active(s.current(),step.id)){
     if(group.steps.some(x=>x.type==='freeResearch'&&!active(s.current(),x.research)))step={type:'repeatResearch',id:step.id,assumeAvailability:true};
     else continue;
   }
   if(step.type==='freeResearch'){
     const offered=fast.forwardCandidates(index,s.current()).find(x=>x.kind==='free'&&x.step.source===step.source&&x.id===step.research);
     if(!offered){reason='saved award not currently offered';break;}step=offered.step;
   }
   const r=s.append(step);attempts.push({original,step,ok:r.ok,reason:r.reason??null,trace:r.trace});
   if(!r.ok){reason=r.reason;break;}actual.push(step);
 }
 const w=s.current(),lost=protectedActive.filter(id=>!active(w,id));
 if(!reason&&w.pendingFree)reason='unsettled free award';
 if(!reason&&lost.length)reason='active research loss';
 if(!reason&&desired.some(id=>!active(w,id)))reason='desired award not active';
 if(reason){while(s.actionCount()>oldN)s.undo();assert.equal(digest(s.current()),oldHash);logs.push({...group,status:'deferred',reason,attempts,lost});}
 else{suffix.push(...actual);logs.push({...group,status:'integrated',attempts,actual,added:[...w.researched].filter(id=>!old.researched.has(id)),state:digest(w)});}
}
const end=s.current(),endHash=digest(end),added=[...end.researched].filter(id=>!initial.researched.has(id)).sort(),lost=protectedActive.filter(id=>!active(end,id));assert.deepEqual(lost,[]);assert.deepEqual(end.mapClaimKeys,baseClaims);assert.equal(end.month,initial.month);assert.equal(end.difficulty,initial.difficulty);assert(!end.pendingFree);
assert(beforeGoals.every(id=>active(end,id)));
const elapsed=performance.now()-begin;
for(let i=0;i<suffix.length;i++)s.undo();assert.equal(digest(s.current()),initialDigest);
for(const step of suffix){const r=s.append(step);assert(r.ok,r.reason);}assert.equal(digest(s.current()),endHash);
const route=s.exportRoute();assert.deepEqual(route.steps.slice(0,initialN),[...a.route.steps,...fair.suffix]);
const closure=(id,seen=new Set())=>{if(seen.has(id)||active(end,id))return [];seen.add(id);const r=rules[id];if(!r)return [{id,missingRule:true}];return [...new Set([...(r.dependencies??[]),...(r.requires??[])])].flatMap(k=>closure(k,seen)).concat([{id,disabled:end.disabled.has(id),item:r.needItem?r.neededItem:null,stock:r.needItem?Number(end.items[r.neededItem]||0):null,functions:(r.requiresBaseFunc??[]).filter(k=>!end.baseFunctions.has(k))}]);};
const focus=['STR_EMANCIPATION','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];const blockers=focus.map(id=>({id,active:active(end,id),closure:closure(id)}));
const summary={schema:'XPZ_A_B_SUFFIX_INTEGRATION_V1',priorReportSha256:sha(fairBytes),sourceB:'6dfec81baad9cdaece8f5e51e1f7d8f3dcd413bd',priorActions:initialN,priorResearch:initial.researched.size,actions:s.actionCount(),research:end.researched.size,added,lost,goals:goals.filter(id=>active(end,id)),claims:end.mapClaimKeys.length,month:end.month,difficulty:end.difficulty,pendingFree:false,priorWorldDigest:initialDigest,finalWorldDigest:endHash,groups:groups.length,integrated:logs.filter(x=>x.status==='integrated').length,alreadyActive:logs.filter(x=>x.status==='already-active').length,deferred:logs.filter(x=>x.status==='deferred').length,reboundReceipts:suffix.filter(x=>x.type==='collectItemReward').length,elapsedMs:elapsed,actualGameCertified:false,productionChanged:false,finalAdmission:false};
const output={summary,identity:{...identity,priorReportSha256:sha(fairBytes),sourceB:bPins},logs,blockers,suffix:[...fair.suffix,...suffix],sourceBlobs:Object.fromEntries(pins)};
writeFileSync(new URL('forward-b-integration-result.json',import.meta.url),JSON.stringify(output,null,2)+'\n',{flag:'wx'});
console.log('RESULT '+JSON.stringify(summary));console.log('GROUPS '+JSON.stringify(logs.map(x=>({report:x.report,steps:x.steps.map(s=>s.research||s.id||s.randomItem||s.event),status:x.status,reason:x.reason,added:x.added}))));console.log('BLOCKERS '+JSON.stringify(blockers.map(x=>({id:x.id,active:x.active,remaining:x.closure.length,first:x.closure.slice(0,8)}))));
