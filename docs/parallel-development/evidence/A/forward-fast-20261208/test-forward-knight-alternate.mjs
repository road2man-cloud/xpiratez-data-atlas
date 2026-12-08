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

const integratedBytes=local('forward-b-integration-result.json');assert.equal(sha(integratedBytes),'d41422a505adf216c0a78c0ea3ab38988a129e72fdfc9053f8ee00ef18c2f545');
const integrated=JSON.parse(integratedBytes);assert.equal(integrated.identity.scopeDigest,scopeDigest);assert.deepEqual(integrated.suffix.slice(0,fair.suffix.length),fair.suffix);
for(const step of integrated.suffix.slice(fair.suffix.length)){const r=s.append(step);assert(r.ok,r.reason);}
const checkpoint=s.current(),checkpointN=s.actionCount(),checkpointHash=digest(checkpoint);assert.equal(checkpointN,2448);assert.equal(checkpoint.researched.size,1798);assert.equal(checkpointHash,integrated.summary.finalWorldDigest);

const emancBytes=local('forward-emancipation-result.json');assert.equal(sha(emancBytes),'7bde95964284d540a7d68461c21612cee5c7ad1a3620186de86a567e6bea4e88');
const emanc=JSON.parse(emancBytes);assert.equal(emanc.identity.scopeDigest,scopeDigest);assert.deepEqual(emanc.suffix.slice(0,integrated.suffix.length),integrated.suffix);
for(const step of emanc.suffix.slice(integrated.suffix.length)){const r=s.append(step);assert(r.ok,r.reason);}
const world=s.current(),worldHash=digest(world);assert.equal(s.actionCount(),2454);assert.equal(world.researched.size,1801);assert.equal(worldHash,emanc.summary.finalWorldDigest);

const knightBaseline=s.current(),baselineN=s.actionCount(),baselineHash=digest(knightBaseline),full=s.exportRoute().steps;
const choice='STR_GDX_065',target='STR_GDX_066',knight='STR_DOCTOR_X_KNIGHT_50',armor='STR_ARMOR_DOCTOR_X_KNIGHT';
const pivot=full.findIndex(x=>x.type==='research'&&x.id===choice);assert.equal(pivot,2372);assert(knightBaseline.disabled.has(target));
assert.equal(Object.entries(rules).filter(([id,r])=>r.reenables?.includes(target)).length,0);
const stock=(id,w=s.current())=>Number(w.items[id]||0),activeIds=[...knightBaseline.researched].filter(id=>active(knightBaseline,id));
const originalSuffix=full.slice(pivot),logs=[],newSteps=[],indexMap=new Map();
while(s.actionCount()>pivot)s.undo();
const prefixHash=digest(s.current());assert(!s.current().disabled.has(target));
let failure=null;
function push(step,tag,originalIndex=null){const r=s.append(step);logs.push({tag,originalIndex,step,ok:r.ok,reason:r.reason??null,trace:r.trace});if(r.ok)newSteps.push(step);return r.ok;}
for(let i=pivot+1;i<full.length;i++){
 const original=full[i],step=structuredClone(original);
 if(step.type==='collectItemReward'){
   const sourceIndex=step.sourceIndex<pivot?step.sourceIndex:indexMap.get(step.sourceIndex);
   if(!Number.isSafeInteger(sourceIndex)){failure='unmapped source '+i;break;}
   const found=s.itemRewards(step.randomItem??null).filter(x=>x.sourceIndex===sourceIndex&&x.source===step.source&&x.script===step.script&&x.randomItem===step.randomItem);
   if(found.length!==1){failure='receipt rebinding '+i+' '+found.length;break;}
   Object.assign(step,found[0].step);
 }
 indexMap.set(i,s.actionCount());
 if(!push(step,'preserved-tail',i)){failure='tail rejected '+i;break;}
}
const afterTail=s.current(),tailLoss=activeIds.filter(id=>!active(afterTail,id));
if(!failure&&JSON.stringify(tailLoss.sort())!==JSON.stringify([choice]))failure='unexpected loss '+tailLoss.join(',');
if(!failure&&!goals.filter(id=>active(knightBaseline,id)).every(id=>active(afterTail,id)))failure='mandatory goal lost';
const tailHash=digest(afterTail),tailN=s.actionCount(),tailResearch=afterTail.researched.size;
let awardChoices=[];
if(!failure){
 const c=fast.forwardLabCandidates(index,s.current()).find(c=>c.id===target&&fast.directlyReady(c));
 if(!c||!push(c.step,'knight-choice'))failure='knight choice not ready';
}
if(!failure){
 const recipe=residence.itemSupply[knight].manufacture.find(m=>m.id==='STR_KNIGHT_DR_X');assert.deepEqual(recipe.requiredItems,{STR_DOCTOR_X_A40:1,STR_FOWLER_SWORD:1});
 if(!push({type:'manufacture',item:knight,recipe:recipe.id,count:1},'knight-manufacture'))failure='knight manufacture rejected';
}
if(!failure){
 assert.equal(stock(knight),1);
 const c=fast.forwardLabCandidates(index,s.current()).find(c=>c.id===knight&&fast.directlyReady(c));
 if(!c||!push(c.step,'knight-research'))failure='knight research rejected';
}
if(!failure&&s.current().pendingFree){
 const choices=fast.forwardCandidates(index,s.current());awardChoices=choices.map(c=>c.step);
 const c=choices.find(c=>c.id==='STR_GDX_130'&&c.step.source===knight);
 if(!c||!push(c.step,'knight-free'))failure='knight free outcome unavailable';
}
const candidate=s.current(),candidateLoss=activeIds.filter(id=>!active(candidate,id));
if(!failure&&(!active(candidate,knight)||!active(candidate,'STR_GDX_126')||candidate.pendingFree))failure='knight lookup not settled';
if(!failure&&candidateLoss.some(id=>id!==choice))failure='unexpected active loss';
if(!failure&&!goals.filter(id=>active(knightBaseline,id)).every(id=>active(candidate,id)))failure='mandatory goal lost';
if(!failure)assert.deepEqual(candidate.mapClaimKeys,knightBaseline.mapClaimKeys);
const endHash=digest(candidate),endN=s.actionCount(),endResearch=candidate.researched.size;
if(!failure){
 while(s.actionCount()>pivot)s.undo();assert.equal(digest(s.current()),prefixHash);
 for(const step of newSteps){const r=s.append(step);assert(r.ok,r.reason);}assert.equal(digest(s.current()),endHash);
}
const armorRule=rules[armor],recipe=residence.itemSupply[armor].manufacture.find(m=>m.id===armor);
const summary={schema:'XPZ_A_KNIGHT_ALTERNATE_V1',priorReportSha256:sha(emancBytes),priorActions:baselineN,priorResearch:knightBaseline.researched.size,pivot,omitted:choice,prefixHash,tailN,tailResearch,tailHash,tailLoss,actions:endN,research:endResearch,added:[...candidate.researched].filter(id=>!knightBaseline.researched.has(id)).sort(),lost:candidateLoss,goals:goals.filter(id=>active(candidate,id)),claims:candidate.mapClaimKeys.length,priorWorldDigest:baselineHash,finalWorldDigest:endHash,failure,knight50:active(candidate,knight),knight50Stock:stock(knight,candidate),armorDependencies:armorRule.dependencies.map(id=>({id,active:active(candidate,id)})),armorMaterials:Object.entries(recipe.requiredItems).map(([id,count])=>({id,count,stock:stock(id,candidate)})),actualGameCertified:false,productionChanged:false,finalAdmission:false};
const report={summary,logs,awardChoices,identity:{...identity,priorReportSha256:sha(emancBytes)},suffix:s.exportRoute().steps.slice(baseCount),sourceBlobs:Object.fromEntries(pins)};
writeFileSync(new URL('forward-knight-alternate-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log('RESULT '+JSON.stringify(summary));console.log('TAIL '+JSON.stringify(logs.slice(-8)));
