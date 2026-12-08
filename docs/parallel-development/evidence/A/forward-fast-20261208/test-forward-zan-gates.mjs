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






const priorBytes=local('forward-raw-tec-zan-result.json');assert.equal(sha(priorBytes),'40314f5a62e9888a5ee0e5b92a13065f981207b8683cde82fb2b0d9bcd52a1a5');
const prior=JSON.parse(priorBytes),scope=d=>digest({metadata:d.meta.source,sourceIds:d.sourceItemIds,researchRules:d.researchRules,itemSupply:d.itemSupply,eventResearchSources:d.eventResearchSources,missionResearchSources:d.missionResearchSources,bounty:d.b35Residence,careerReplayPolicies:d.careerReplayPolicies});
assert.equal(scope(residence),prior.identity.priorScope);assert.equal(sha(local('forward-core-v3.js')),prior.identity.core);assert.equal(sha(local('incremental-lab-frontier-v3.mjs')),prior.identity.frontier);
for(const [p,h] of Object.entries(prior.sourceBlobs))assert.equal(hash(bytes(p)),h,p);
const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
for(const [file,h] of Object.entries(prior.rawPins))assert.equal(sha(readFileSync(rawRoot+'/'+file)),h);
const recovery={...residence,itemSupply:{...residence.itemSupply}};
for(const p of prior.projections)recovery.itemSupply[p.id]={...(residence.itemSupply[p.id]??{}),exists:true,mapLoot:{sourceCount:1,sources:[p.source],possiblyTruncated:false}};
assert.equal(scope(recovery),prior.identity.newScope);
const q=fast.restoreForwardSession(recovery,a.route),idx=fast.makeForwardIndex(recovery);
const orig='STR_ORIGINAL_KNIGHTS_OF_CYDONIA',ev='STR_THE_MAGNIFICIENT_SEVEN_EVENT';
const event=recovery.eventResearchSources[orig].find(x=>x.event===ev),script=event.scripts.find(x=>x.script===ev);assert.equal(script.firstMonth,11);assert.equal(script.lastMonth,11);
const historical=[],snapshot=()=>{const w=q.current();return {actions:q.actionCount(),month:w.month,positive:script.researchPositive.map(id=>({id,active:active(w,id),disabled:w.disabled.has(id)})),negative:script.researchNegative.map(id=>({id,active:active(w,id)})),items:script.itemNegative.map(id=>({id,count:Number(w.items[id]||0)+Number(w.otherItems?.[id]||0)}))}};
for(const step of prior.suffix){const r=q.append(step);assert(r.ok,r.reason);}
const initial=q.current(),n=q.actionCount(),initialHash=digest(initial);assert.equal(n,2485);assert.equal(initial.researched.size,1825);assert.equal(initialHash,prior.summary.finalWorldDigest);
const route=q.exportRoute();
while(q.actionCount()&&q.current().month>11)q.undo();
if(q.current().month===11){
 historical.push(snapshot());while(q.actionCount()&&q.current().month===11){q.undo();if(q.current().month===11)historical.push(snapshot());}
}
const pivot=q.actionCount();for(const step of route.steps.slice(pivot)){const r=q.append(step);assert(r.ok,r.reason);}
assert.equal(digest(q.current()),initialHash);assert.equal(q.actionCount(),n);
const planner=await import(root+'actual/public/soldiers/modern/logical-research-route.js'),protectedIds=[...initial.researched].filter(id=>active(initial,id)),stock=(id,w=q.current())=>Number(w.items[id]||0),logs=[];
const started=performance.now();
function attempt(id,ms=5000){
 if(active(q.current(),id)){logs.push({id,status:'already-active'});return true;}
 const mark=q.actionCount(),h=digest(q.current()),t=performance.now();
 const r=planner.produceLogicalResearchRoute(id,recovery,{newSession:()=>q,trustedForwardSession:true,requireAcquiredSpecimens:true,maxExternalUnits:0,preferMapLootEvidence:true,maxAttempts:180,maxVisits:650,maxDepth:20,maxMethods:12,maxDependencyOrders:4,maxChoiceRetries:1,deadlineMs:Date.now()+ms,retainChoicePoints:true,preferOpen:protectedIds,priorityGoals:['STR_PSI_INITIATION','STR_GDX_134','STR_WIZ_081'],avoidActive:['STR_GDX_065','STR_GDX_067','STR_TEC_081'],preserveStockResearch:protectedIds,completionIssue:trial=>{
 const w=trial.current(),tail=trial.exportRoute().steps.slice(mark);
 if(w.pendingFree||protectedIds.some(k=>!active(w,k))||stock('STR_DOCTOR_X_KNIGHT_60',w)!==1)return 'protected conflict';
 if(tail.some(x=>x.type==='externalInputs'&&((Object.keys(x.items||{}).length&&!x.mapLootEvidence)||Number(x.funds||0)>0)))return 'unproven external input';
 return null;
 }});
 const ok=r.kind==='conditional-replayed'&&active(q.current(),id);if(!ok){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),h);}
 const row={id,status:ok?'accepted':'deferred',reason:r.reason??null,errors:r.errors??[],attempts:r.attempts,visits:r.visits,deadlineStopped:r.deadlineStopped,elapsedMs:performance.now()-t,beforeHash:h,afterHash:digest(q.current()),steps:ok?q.exportRoute().steps.slice(mark):[],choicePoints:r.choicePoints??[]};logs.push(row);console.log('PROBE '+JSON.stringify({...row,choicePoints:row.choicePoints.length}).slice(0,2200));return ok;
}
const gateIds=['STR_PSI_INITIATION', 'STR_PSI_INITIATION_PREQ',...rules.STR_PSI_INITIATION_PREQ.dependencies,'STR_GDX_134_PREQ',...rules.STR_GDX_134_PREQ.dependencies,'STR_GDX_134','STR_GDX_135',orig,'STR_WIZ_080','STR_WIZ_003','STR_WIZ_002','STR_BLACK_MASK','STR_BOUNTY_HUNTING_B_PASS'];
const gates=()=>gateIds.map(id=>({id,active:active(q.current(),id),disabled:q.current().disabled.has(id),missing:rules[id]?.dependencies?.filter(x=>!active(q.current(),x))??[]}));
const before=gates();
for(const id of rules.STR_PSI_INITIATION_PREQ.dependencies)if(!active(q.current(),id))attempt(id);
if(rules.STR_PSI_INITIATION_PREQ.dependencies.every(id=>active(q.current(),id))){attempt('STR_PSI_INITIATION_PREQ');attempt('STR_PSI_INITIATION');}
for(const id of ['STR_FEUDALISM','STR_GDX_129','STR_LOC_THULE_BOSSBATTLE_DONE','STR_ZBOSS_CORPSE'])if(!active(q.current(),id))attempt(id);
if(rules.STR_GDX_134_PREQ.dependencies.every(id=>active(q.current(),id))){attempt('STR_GDX_134_PREQ');attempt('STR_GDX_134');}
const final=q.current(),h=digest(final),suffix=q.exportRoute().steps.slice(n);assert(protectedIds.every(id=>active(final,id)));assert(!final.pendingFree);assert.equal(stock('STR_DOCTOR_X_KNIGHT_60',final),1);assert(initial.mapClaimKeys.every(id=>final.mapClaimKeys.includes(id)));
for(let i=0;i<suffix.length;i++)q.undo();assert.equal(digest(q.current()),initialHash);for(const step of suffix){const r=q.append(step);assert(r.ok,r.reason);}assert.equal(digest(q.current()),h);
const summary={schema:'XPZ_A_ZAN_GATES_V1',priorActions:n,priorResearch:initial.researched.size,actions:q.actionCount(),research:final.researched.size,added:[...final.researched].filter(id=>!initial.researched.has(id)).sort(),lost:[],goals:goals.filter(id=>active(final,id)),claims:final.mapClaimKeys.length,month:final.month,priorWorldDigest:initialHash,finalWorldDigest:h,historicalMonth11States:historical.length,historicalMonth11Eligible:historical.filter(x=>x.positive.every(y=>y.active)&&!x.negative.some(y=>y.active)&&!x.items.some(y=>y.count>0)).length,accepted:logs.filter(x=>x.status==='accepted').length,deferred:logs.filter(x=>x.status==='deferred').length,elapsedMs:performance.now()-started,actualGameCertified:false,productionChanged:false,finalAdmission:false};
const report={summary,identity:{...prior.identity,priorReportSha256:sha(priorBytes)},before,after:gates(),historical,logs,suffix:[...prior.suffix,...suffix],sourceBlobs:Object.fromEntries(pins)};
writeFileSync(new URL('forward-zan-gates-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify(summary));console.log('GATES '+JSON.stringify(report.after));console.log('HIST '+JSON.stringify(historical.slice(0,1)));
