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



const priorBytes=local('forward-knight60-disk-result.json');assert.equal(sha(priorBytes),'aaae7051f4f24b78918bddc1d65a4fa986116f56d44985ae64e6ee0438662e21');
const prior=JSON.parse(priorBytes),scopeDigest=digest({metadata:residence.meta.source,sourceIds:residence.sourceItemIds,researchRules:residence.researchRules,itemSupply:residence.itemSupply,eventResearchSources:residence.eventResearchSources,missionResearchSources:residence.missionResearchSources,bounty:residence.b35Residence,careerReplayPolicies:residence.careerReplayPolicies});
assert.equal(scopeDigest,prior.identity.scopeDigest);assert.equal(sha(local('forward-core-v3.js')),prior.identity.core);assert.equal(sha(local('incremental-lab-frontier-v3.mjs')),prior.identity.frontier);
for(const [p,h] of Object.entries(prior.sourceBlobs))assert.equal(hash(bytes(p)),h,p);
for(const [i,step] of prior.suffix.entries()){const r=s.append(step);assert(r.ok,'prior '+i+' '+r.reason);}
const initial=s.current(),n=s.actionCount(),initialHash=digest(initial);assert.equal(n,2477);assert.equal(initial.researched.size,1818);assert.equal(initialHash,prior.summary.finalWorldDigest);
const protectedIds=[...initial.researched].filter(id=>active(initial,id)),stock=(id,w=s.current())=>Number(w.items[id]||0);
const knight='STR_DOCTOR_X_KNIGHT_60',armor='STR_ARMOR_DOCTOR_X_KNIGHT',baseKnight='STR_DOCTOR_X_KNIGHT_50';
assert.equal(stock(armor),1);assert.equal(stock(baseKnight),1);assert.equal(stock(knight),0);
const suffix=[],log=[];
function append(step){const r=s.append(step);log.push({step,ok:r.ok,reason:r.reason??null,trace:r.trace});assert(r.ok,r.reason);suffix.push(step);}
append({type:'manufacture',item:knight,recipe:knight,count:1});assert.equal(stock(knight),1);assert.equal(stock(armor),0);assert.equal(stock(baseKnight),0);
const c=fast.forwardLabCandidates(index,s.current()).find(x=>x.id===knight&&fast.directlyReady(x));assert(c);append(c.step);
const pendingHash=digest(s.current()),pendingN=s.actionCount(),choices=fast.forwardCandidates(index,s.current()).filter(x=>x.kind==='free');
assert.deepEqual(choices.map(c=>c.id).sort(),['STR_ORDER_OF_HERMES','STR_SHADOW_DESCENT']);
const alternatives=[];
for(const c of choices){
 const r=s.append(c.step);assert(r.ok,r.reason);const w=s.current(),lost=protectedIds.filter(id=>!active(w,id));
 assert.deepEqual(lost,[]);assert(!w.pendingFree);assert(active(w,knight));assert.equal(stock(knight,w),1);assert.deepEqual(w.mapClaimKeys,initial.mapClaimKeys);assert.equal(w.month,initial.month);assert.equal(w.difficulty,initial.difficulty);
 alternatives.push({id:c.id,step:c.step,trace:r.trace,state:digest(w),actions:s.actionCount(),research:w.researched.size,added:[...w.researched].filter(id=>!initial.researched.has(id)).sort(),lost,goals:goals.filter(id=>active(w,id)),suffix:[...prior.suffix,...suffix,c.step]});
 s.undo();assert.equal(s.actionCount(),pendingN);assert.equal(digest(s.current()),pendingHash);
}
alternatives.sort((a,b)=>b.goals.length-a.goals.length||b.research-a.research||a.id.localeCompare(b.id,'en'));
const chosen=alternatives[0];append(chosen.step);
const end=s.current(),finalHash=digest(end);assert.equal(finalHash,chosen.state);assert.equal(chosen.goals.length,4);assert(beforeGoals.every(id=>active(end,id)));assert(active(end,knight));assert(!end.pendingFree);
for(let i=0;i<suffix.length;i++)s.undo();assert.equal(digest(s.current()),initialHash);for(const step of suffix){const r=s.append(step);assert(r.ok,r.reason);}assert.equal(digest(s.current()),finalHash);
const summary={schema:'XPZ_A_KNIGHT60_FINAL_V1',priorReportSha256:sha(priorBytes),priorActions:n,priorResearch:initial.researched.size,actions:s.actionCount(),research:end.researched.size,added:chosen.added,lost:chosen.lost,priorWorldDigest:initialHash,finalWorldDigest:finalHash,goals:chosen.goals,claims:end.mapClaimKeys.length,month:end.month,difficulty:end.difficulty,pendingFree:false,knight60Stock:stock(knight,end),knight60Active:true,chosenAward:chosen.id,alternatives:alternatives.map(({id,state,actions,research,added,goals})=>({id,state,actions,research,added,goals})),actualGameCertified:false,productionChanged:false,finalAdmission:false};
const report={summary,identity:prior.identity,log,alternatives,suffix:[...prior.suffix,...suffix],sourceBlobs:Object.fromEntries(pins)};
writeFileSync(new URL('forward-knight60-final-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify(summary));
