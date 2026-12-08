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




const priorBytes=local('forward-knight60-final-result.json');assert.equal(sha(priorBytes),'8c716cf0dc07f2bd9d39cc47170f98bbcaf6f74a64a2acb92e028a63ad068abf');
const prior=JSON.parse(priorBytes),scopeDigest=digest({metadata:residence.meta.source,sourceIds:residence.sourceItemIds,researchRules:residence.researchRules,itemSupply:residence.itemSupply,eventResearchSources:residence.eventResearchSources,missionResearchSources:residence.missionResearchSources,bounty:residence.b35Residence,careerReplayPolicies:residence.careerReplayPolicies});
assert.equal(scopeDigest,prior.identity.scopeDigest);assert.equal(sha(local('forward-core-v3.js')),prior.identity.core);assert.equal(sha(local('incremental-lab-frontier-v3.mjs')),prior.identity.frontier);
for(const [p,h] of Object.entries(prior.sourceBlobs))assert.equal(hash(bytes(p)),h,p);
for(const [i,step] of prior.suffix.entries()){const r=s.append(step);assert(r.ok,'prior '+i+' '+r.reason);}
const initial=s.current(),n=s.actionCount(),initialHash=digest(initial);assert.equal(n,2480);assert.equal(initial.researched.size,1820);assert.equal(initialHash,prior.summary.finalWorldDigest);
const protectedIds=[...initial.researched].filter(id=>active(initial,id)),protectedGoals=goals.filter(id=>active(initial,id));
const planner=await import(root+'actual/public/soldiers/modern/logical-research-route.js');
const goal='STR_TEC_190',zan='STR_ZAN_01',knight='STR_DOCTOR_X_KNIGHT_60',stock=(id,w=s.current())=>Number(w.items[id]||0);
const gateIds=[goal,...rules[goal].dependencies,'STR_TEC_100','STR_GDX_015','STR_TEC_081',...rules.STR_TEC_100.dependencies,zan];
const audit=()=>{const w=s.current(),lab=fast.forwardLabCandidates(index,w);return gateIds.map(id=>({id,active:active(w,id),disabled:w.disabled.has(id),stock:stock(id,w),missing:rules[id]?.dependencies?.filter(k=>!active(w,k)),functions:rules[id]?.requiresBaseFunc?.filter(k=>!w.baseFunctions.has(k)),candidate:lab.find(c=>c.id===id)??null}));};
const before=audit(),logs=[],started=performance.now();
console.log('BEFORE '+JSON.stringify(before.map(({candidate,...x})=>x)));
function attempt(id,ms=6000){
 const w=s.current(),mark=s.actionCount(),hash0=digest(w);
 if(active(w,id)){logs.push({id,status:'already-active'});return true;}
 const opts={newSession:()=>s,trustedForwardSession:true,requireAcquiredSpecimens:true,maxExternalUnits:0,preferMapLootEvidence:true,maxAttempts:180,maxVisits:700,maxDepth:22,maxMethods:14,maxDependencyOrders:4,maxChoiceRetries:1,deadlineMs:Date.now()+ms,retainChoicePoints:true,preferOpen:protectedIds,priorityGoals:[goal,zan],avoidActive:['STR_GDX_065','STR_GDX_067','STR_TEC_081'],preserveStockResearch:protectedIds,completionIssue:trial=>{
 const e=trial.current(),tail=trial.exportRoute().steps.slice(mark);
 if(e.pendingFree||protectedIds.some(k=>!active(e,k)))return 'protected research conflict';
 if(stock(knight,e)!==1)return 'knight60 stock conflict';
 if(tail.some(x=>x.type==='externalInputs'&&((Object.keys(x.items||{}).length&&!x.mapLootEvidence)||Number(x.funds||0)>0)))return 'unproven external input';
 return null;
 }};
 const t=performance.now();const r=planner.produceLogicalResearchRoute(id,residence,opts),ok=r.kind==='conditional-replayed'&&active(s.current(),id);
 if(!ok){while(s.actionCount()>mark)s.undo();assert.equal(digest(s.current()),hash0);}
 const row={id,status:ok?'accepted':'deferred',reason:r.reason??null,errors:r.errors??[],attempts:r.attempts,visits:r.visits,deadlineStopped:r.deadlineStopped,elapsedMs:performance.now()-t,beforeHash:hash0,afterHash:digest(s.current()),steps:ok?s.exportRoute().steps.slice(mark):[],choicePoints:r.choicePoints??[],executedBiases:r.executedBiases??[]};logs.push(row);console.log('PROBE '+JSON.stringify({...row,choicePoints:row.choicePoints.length,executedBiases:row.executedBiases.length}).slice(0,3500));return ok;
}
for(const id of rules.STR_TEC_100.dependencies)if(!active(s.current(),id))attempt(id);
if(rules.STR_TEC_100.dependencies.every(id=>active(s.current(),id)))attempt('STR_TEC_100');
if(active(s.current(),'STR_TEC_100')&&!active(s.current(),'STR_GDX_053')){
 const ev=residence.eventResearchSources.STR_GDX_053.find(e=>e.event==='STR_TEC_EVENT_I_HAVE_DR_X'),script=ev.scripts.find(x=>x.script==='STR_TEC_EVENT_I_HAVE_DR_X');
 if(!active(s.current(),'STR_GDX_015'))attempt('STR_GDX_015');
 if(script.researchPositive.every(id=>active(s.current(),id))&&!script.researchNegative.some(id=>active(s.current(),id))){
  const k=s.actionCount(),hash0=digest(s.current()),step={type:'eventResearch',research:'STR_GDX_053',event:ev.event,script:script.script,assumeOutcome:true},r=s.append(step);
  const ok=r.ok&&active(s.current(),'STR_GDX_053')&&!s.current().pendingFree&&protectedIds.every(id=>active(s.current(),id));
  if(!ok){while(s.actionCount()>k)s.undo();assert.equal(digest(s.current()),hash0);}
  logs.push({id:'STR_GDX_053',status:ok?'accepted':'deferred',step,trace:r.trace,reason:r.reason??null,script});console.log('GDX053 '+JSON.stringify(logs.at(-1)));
 }
}
for(const id of ['STR_TEC_177','STR_TEC_183_DEP','STR_FAMILY_TIES_AURORA'])if(!active(s.current(),id))attempt(id);
if(rules[goal].dependencies.every(id=>active(s.current(),id)))attempt(goal);
const end=s.current(),finalHash=digest(end),suffix=s.exportRoute().steps.slice(n),lost=protectedIds.filter(id=>!active(end,id));assert.deepEqual(lost,[]);assert(!end.pendingFree);assert(protectedGoals.every(id=>active(end,id)));assert.equal(stock(knight,end),1);assert(initial.mapClaimKeys.every(id=>end.mapClaimKeys.includes(id)));assert.equal(new Set(end.mapClaimKeys).size,end.mapClaimKeys.length);
for(let i=0;i<suffix.length;i++)s.undo();assert.equal(digest(s.current()),initialHash);for(const step of suffix){const r=s.append(step);assert(r.ok,r.reason);}assert.equal(digest(s.current()),finalHash);
const summary={schema:'XPZ_A_TEC190_GATE_PROGRESS_V1',priorReportSha256:sha(priorBytes),priorActions:n,priorResearch:initial.researched.size,actions:s.actionCount(),research:end.researched.size,added:[...end.researched].filter(id=>!initial.researched.has(id)).sort(),lost,priorWorldDigest:initialHash,finalWorldDigest:finalHash,goals:goals.filter(id=>active(end,id)),claims:end.mapClaimKeys.length,month:end.month,difficulty:end.difficulty,knight60Stock:stock(knight,end),pendingFree:false,accepted:logs.filter(x=>x.status==='accepted').length,deferred:logs.filter(x=>x.status==='deferred').length,elapsedMs:performance.now()-started,actualGameCertified:false,productionChanged:false,finalAdmission:false};
const report={summary,before,after:audit(),logs,identity:prior.identity,suffix:[...prior.suffix,...suffix],sourceBlobs:Object.fromEntries(pins)};
writeFileSync(new URL('forward-tec190-progress-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify(summary));console.log('AFTER '+JSON.stringify(report.after.map(({candidate,...x})=>x)));
