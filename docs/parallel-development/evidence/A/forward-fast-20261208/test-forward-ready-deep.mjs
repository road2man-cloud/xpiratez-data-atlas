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

import {resumeReadyDeep} from './forward-ready-resume-deep.mjs';
const s=fast.restoreForwardSession(residence,a.route),rules=residence.researchRules,index=fast.makeForwardIndex(residence);
const stable=v=>v instanceof Set?[...v].sort():v instanceof Map?Object.fromEntries([...v].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,x])=>[k,stable(x)])):Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const digest=w=>sha(JSON.stringify(stable(w)));
const start=s.current();assert.equal(digest(start),a.worldDigest);assert.equal(start.researched.size,1429);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const beforeGoals=goals.filter(id=>active(start,id)),baseCount=s.actionCount(),baseClaims=[...start.mapClaimKeys],rootActive=[...start.researched].filter(id=>active(start,id));
const readyRoot=fast.forwardLabCandidates(index,start).filter(fast.directlyReady);
assert.equal(readyRoot.length,128);
const priorBytes=local('forward-ready-local-result.json');assert.equal(sha(priorBytes),'9c5ed589cd5174c72d00a55c84f92b16a47dd06346e124d6a56758204e8ad0c6');
const prior=JSON.parse(priorBytes);assert.equal(prior.summary.engineCommit,'a96300fb25e4a064b25e311d46d85a1e14b25638');
assert.equal(prior.summary.baseWorldDigest,digest(start));
for(const [p,h] of Object.entries(prior.sourceBlobs))assert.equal(hash(bytes(p)),h,p);
assert.equal(hash(local('forward-core-v3.js')),'e2b2f7011c63ccbd30d8132f504823972ed6375f');
assert.equal(hash(local('incremental-lab-frontier-v3.mjs')),'35830376189b02e0aa208da8e9d68ddef79483ef');
// Pin actual effective rule/supply/mission and catalog data, not just a declaration.
const scopeDigest=digest({metadata:residence.meta.source,sourceIds:residence.sourceItemIds,researchRules:residence.researchRules,itemSupply:residence.itemSupply,eventResearchSources:residence.eventResearchSources,missionResearchSources:residence.missionResearchSources,bounty:residence.b35Residence,careerReplayPolicies:residence.careerReplayPolicies});
assert.equal(scopeDigest,prior.identity.scopeDigest);assert.equal(sha(local('forward-core-v3.js')),prior.identity.engineFiles.core);assert.equal(sha(local('incremental-lab-frontier-v3.mjs')),prior.identity.engineFiles.frontier);assert.equal(sha(local('forward-ready-resume-local.mjs')),prior.identity.engineFiles.resume);
const identity={schema:'READY_LANE_PIN_V1',priorReportSha256:sha(priorBytes),sourceBlobs:Object.fromEntries(pins),scopeDigest,engineFiles:{core:sha(local('forward-core-v3.js')),frontier:sha(local('incremental-lab-frontier-v3.mjs')),resume:sha(local('forward-ready-resume-deep.mjs'))}};
const result=resumeReadyDeep({session:s,engine:fast,index,digest,prior,protectedGoals:beforeGoals,rootActive,maxTrials:1400,maxDepth:400,perVisit:4,maxMs:45000,burst:32});assert.equal(result.priorTrials,2060);assert.equal(result.duplicateTrials,0);assert(result.newTrials>0);assert(result.pendingTrials>=0);assert(result.partialResumed>=0);
assert(result.best.steps.length>0,'no accepted extension');
assert.equal(s.actionCount(),baseCount,'search must restore starting state');
assert.equal(digest(s.current()),a.worldDigest);
const startReplay=performance.now();
for(const [i,step] of result.best.steps.entries()){
 const w=s.current(),candidates=(w.pendingFree?fast.forwardCandidates(index,w):fast.forwardLabCandidates(index,w).filter(fast.directlyReady));
 assert(candidates.some(c=>JSON.stringify(c.step)===JSON.stringify(step)),'not a current ready action '+i);
 const r=s.append(step);assert(r.ok,r.reason);
}
const end=s.current();assert.equal(digest(end),result.best.state);assert(!end.pendingFree);
assert.deepEqual(end.mapClaimKeys,baseClaims);assert.equal(end.month,start.month);assert.equal(end.difficulty,start.difficulty);assert(beforeGoals.every(id=>active(end,id)));
const added=[...end.researched].filter(id=>!start.researched.has(id)).sort(),lost=rootActive.filter(id=>!active(end,id));assert.deepEqual(lost,[]);
const priorLost=prior.summary.added.filter(id=>!active(end,id));
const finalLab=fast.forwardLabCandidates(index,end),finalReady=finalLab.filter(fast.directlyReady);const blockerCounts={ready:finalReady.length,total:finalLab.length,items:finalLab.filter(c=>Object.keys(c.missing?.items||{}).length).length,functions:finalLab.filter(c=>c.missing?.functions?.length).length,repeat:finalLab.filter(c=>c.kind==='repeat').length};
const targetStatus=goals.map(id=>({id,active:active(end,id),researched:end.researched.has(id),disabled:end.disabled.has(id),rule:rules[id]??null,lab:finalLab.find(c=>c.id===id)??null}));
const newRoute=s.exportRoute();assert.deepEqual(newRoute.steps.slice(0,baseCount),a.route.steps);
const replayMs=performance.now()-startReplay;
const summary={schema:'XPZ_A_FORWARD_READY_DEEP_V4',sourceArtifact:16080087626,sourceCommit:base,engineCommit:'a96300fb25e4a064b25e311d46d85a1e14b25638',baseWorldDigest:a.worldDigest,finalWorldDigest:digest(end),baseActions:baseCount,actions:s.actionCount(),baseResearch:start.researched.size,research:end.researched.size,added,lost,goals:goals.filter(id=>active(end,id)),month:end.month,difficulty:end.difficulty,claims:end.mapClaimKeys.length,pendingFree:false,rootReady:readyRoot.length,rootTrials:result.rootTrials,trials:result.trials,priorTrials:result.priorTrials,newTrials:result.newTrials,duplicateTrials:result.duplicateTrials,pendingTrials:result.pendingTrials,partialResumed:result.partialResumed,replayedEdgesForRestore:result.replayedEdgesForRestore,backtracked:result.backtracked,maintenanceVisits:result.maintenanceVisits,localVisits:result.localVisits,expanded:result.expanded,acceptedNodes:result.acceptedNodes,unexpanded:result.unexpanded,searchMs:result.elapsedMs,replayMs,newResearchSincePrior:end.researched.size-prior.summary.research,researchPerSecond:(end.researched.size-prior.summary.research)/(result.elapsedMs/1000),actualGameCertified:false,productionChanged:false,finalAdmission:false};
Object.assign(summary,{startingBestReady:result.startingBestReady.length,finalReady:finalReady.length,blockerCounts,bestDescendsFromPrior:result.bestDescendsFromPrior,priorLost,depth:result.best.steps.length});
const report={summary,identity,search:result,suffix:result.best.steps,sourceBlobs:Object.fromEntries(pins),finalReady:finalReady.map(c=>c.step),targetStatus};
const out=new URL('forward-ready-deep-result.json',import.meta.url);writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log('RESULT '+JSON.stringify(summary));console.log('TARGETS '+JSON.stringify(targetStatus));
