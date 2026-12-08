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





const priorBytes=local('forward-tec190-progress-result.json');assert.equal(sha(priorBytes),'66049c6f1952f1360778d67ca7b9b2e46a3717d10930c8da4c3e4bd14e0462c0');
const prior=JSON.parse(priorBytes);
const scope=d=>digest({metadata:d.meta.source,sourceIds:d.sourceItemIds,researchRules:d.researchRules,itemSupply:d.itemSupply,eventResearchSources:d.eventResearchSources,missionResearchSources:d.missionResearchSources,bounty:d.b35Residence,careerReplayPolicies:d.careerReplayPolicies});
assert.equal(scope(residence),prior.identity.scopeDigest);assert.equal(sha(local('forward-core-v3.js')),prior.identity.core);assert.equal(sha(local('incremental-lab-frontier-v3.mjs')),prior.identity.frontier);
for(const [p,h] of Object.entries(prior.sourceBlobs))assert.equal(hash(bytes(p)),h,p);
for(const step of prior.suffix){const r=s.append(step);assert(r.ok,r.reason);}
const initial=s.current(),initialHash=digest(initial),n=s.actionCount();assert.equal(initialHash,prior.summary.finalWorldDigest);assert.equal(n,2482);assert.equal(initial.researched.size,1823);
const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const manifest=JSON.parse(bytes('public/ruleset/manifest.json')),rawPins={},rawLines={};
for(const name of ['Piratez.rul','Piratez_Factions.rul','Piratez_Planet.rul','Piratez_Mapscripts.rul','Piratez_Events.rul']){
 const b=readFileSync(rawRoot+'/'+name),expected=manifest.files.find(x=>x.path==='Ruleset/'+name);assert(expected);assert.equal(b.length,expected.bytes);assert.equal(sha(b),expected.sha256);rawPins[name]=sha(b);rawLines[name]=b.toString('utf8').split(/\r?\n/);
}
function block(file,from,to,required){const text=rawLines[file].slice(from-1,to).join('\n');for(const str of required)assert(text.includes(str),file+' '+from+' '+str);return {file,from,to,text};}
const witnesses={
 tecMap:block('Piratez_Planet.rul',30498,30535,['- name: ORBIT_COMMS_DISRUPTION','script: ORBIT_COMMS_DISRUPTION','- name: STATION_06','groups: [9]','STR_TEC_001:','- [9, 12, 15]']),
 tecSelector:block('Piratez_Mapscripts.rul',5992,5995,['- type: addBlock','groups: 9','size: 2','executions: 1']),
 tecDeployment:block('Piratez_Factions.rul',63029,63052,['- type: STR_LOC_COMMS_DISRUPTION','startingCondition: STR_STARCON_SPACE','unlockedResearch: STR_TEC_040','- ORBIT_COMMS_DISRUPTION']),
 tecScript:block('Piratez_Factions.rul',33446,33460,['- type: technocracySat','STR_LOC_COMMS_DISRUPTION: 100','STR_TEC_051: true','STR_TEC_042: false','STR_TEC_081: false','executionOdds: 40']),
 wizMap:block('Piratez_Planet.rul',14139,14158,['- name: CRYPTEK','- name: CRYPTEK_00','STR_WIZ_081:','- [9, 3, 3]']),
 wizSelector:block('Piratez_Mapscripts.rul',1032,1036,['- type: addBlock','size: 2','terrain: CRYPTEK']),
 wizTerrain:block('Piratez_Planet.rul',10218,10219,['script: CAVE_CRYPTEK_A']),
 wizDeployment:block('Piratez_Factions.rul',69586,69607,['- type: STR_LOC_CRYPTEK_CAVES','startingCondition: STR_STARCON_UNDERGROUND','- CAVES_CRYPTEK_A']),
 wizScript:block('Piratez_Factions.rul',33249,33262,['- type: redMageCryptekCaves','STR_LOC_CRYPTEK_CAVES: 100','STR_WIZ_080: true','STR_WIZ_101: false','executionOdds: 25']),
 zanScript:block('Piratez_Factions.rul',33083,33096,['- type: LabyrinthusNoctisMissionA','STR_LABYRINTHUS_NOCTIS_LANDING: 100','STR_GDX_135: true','STR_LABYRINTHUS_NOCTIS_DONE: false','executionOdds: 100']),
 zanLanding:block('Piratez_Factions.rul',115632,115659,['startingCondition: STR_STARCON_MARS','nextStage: STR_LABYRINTHUS_NOCTIS']),
 zanBounty:block('Piratez_Factions.rul',115703,115725,['- type: STR_LABYRINTHUS_NOCTIS','unlockedResearch: STR_LABYRINTHUS_NOCTIS_DONE','missionBountyItem: STR_ZAN_01']),
 zanEvent:block('Piratez_Events.rul',8205,8218,['STR_GDX_108: true','STR_GDX_134: true','STR_ORIGINAL_KNIGHTS_OF_CYDONIA: true','STR_INTERPLANETARY_CRAFT: true','STR_CYDONIA_OR_BUST: true','STR_PSI_INITIATION: true','STR_GDX_135: false','executionOdds: 100'])
};
const nativePath='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/Mod/RuleMissionScript.cpp',native=readFileSync(nativePath);
assert.equal(sha(native),'c0515eee2ad45166b0b5d41c067342eb42787c1ab6238235386d93250cf8a87a');const nativeText=native.toString('utf8').split(/\r?\n/).slice(388,411).join('\n');assert(nativeText.includes('_missionWeights.rbegin()')&&nativeText.includes('monthsPassed < rw->first'));
const month=initial.month;assert.equal(month,34);
const rows=[
 {id:'STR_TEC_001',terrain:'ORBIT_COMMS_DISRUPTION',block:'STATION_06',mapScript:'ORBIT_COMMS_DISRUPTION',deployment:'STR_LOC_COMMS_DISRUPTION',script:'technocracySat',odds:40,positive:['STR_TEC_051'],negative:['STR_TEC_042','STR_TEC_081']},
 {id:'STR_WIZ_081',terrain:'CRYPTEK',block:'CRYPTEK_00',mapScript:'CAVE_CRYPTEK_A',deployment:'STR_LOC_CRYPTEK_CAVES',script:'redMageCryptekCaves',odds:25,positive:['STR_WIZ_080'],negative:['STR_WIZ_101']}
];
const recovery={...residence,itemSupply:{...residence.itemSupply}},projections=[];
for(const r of rows){
 assert(residence.sourceItemIds.has(r.id));assert(!residence.itemSupply[r.id]?.mapLoot?.sources?.length);
 // Raw month table is exactly 0:100. The legacy fixed-map checker
 // requires an explicitly indexed current month: project only this evaluated
 // bucket, not an invented raw rule or an unbounded recurring entitlement.
 const source={terrain:r.terrain,block:r.block,mapScript:r.mapScript,placement:'fixedOnBlock',count:1,blockWidth:20,blockLength:20,missionPathsTruncated:false,missionPaths:[{deployment:r.deployment,mission:r.deployment,script:r.script,executionOdds:r.odds,firstMonth:0,lastMonth:null,monthWeights:[{month,weight:100}],researchPositive:r.positive,researchNegative:r.negative,itemPositive:[],itemNegative:[]}]};
 recovery.itemSupply[r.id]={...(residence.itemSupply[r.id]??{}),exists:true,mapLoot:{sourceCount:1,sources:[source],possiblyTruncated:false}};
 projections.push({id:r.id,rawMonthWeights:[{month:0,weight:100}],evaluatedMonth:month,source});
}
const q=fast.restoreForwardSession(recovery,s.exportRoute()),idx=fast.makeForwardIndex(recovery);
assert.equal(digest(q.current()),initialHash);assert.equal(q.actionCount(),n);
const {mapSpecimenRoutes}=await import(root+'actual/public/soldiers/modern/specimen-supply.js');
const logs=[],protectedIds=[...initial.researched].filter(id=>active(initial,id));
const append=(step,tag)=>{const r=q.append(step);logs.push({tag,step,ok:r.ok,reason:r.reason??null,trace:r.trace});return r.ok;};
const stock=(id,w=q.current())=>Number(w.items[id]||0);
const direct=id=>fast.forwardLabCandidates(idx,q.current()).find(x=>x.id===id&&fast.directlyReady(x));
const gateIds=['STR_GDX_135','STR_GDX_108','STR_GDX_134','STR_ORIGINAL_KNIGHTS_OF_CYDONIA','STR_INTERPLANETARY_CRAFT','STR_CYDONIA_OR_BUST','STR_PSI_INITIATION','STR_WIZ_080','STR_WIZ_003','STR_BLACK_MASK','STR_BRAZIL','STR_GDX_134_PREQ','STR_TEC_051','STR_TEC_042','STR_TEC_081','STR_WIZ_101'];
const gateState=()=>gateIds.map(id=>({id,active:active(q.current(),id),disabled:q.current().disabled.has(id),missing:rules[id]?.dependencies?.filter(k=>!active(q.current(),k))??[]}));
const before=gateState();
for(const r of rows){
 const w=q.current(),eligible=r.positive.every(id=>active(w,id))&&!r.negative.some(id=>active(w,id));
 const routes=mapSpecimenRoutes(recovery,r.id,1,w.month);assert.equal(routes.length,1);
 const step={type:'externalInputs',items:{[r.id]:1},functions:[],funds:0,assumption:true,reason:'raw-pinned single fixed-block specimen recovery; evaluated month 34',mapLootEvidence:routes[0].evidence};
 const h=digest(w),k=q.actionCount();
 const bad=structuredClone(step);bad.items[r.id]=2;assert(!append(bad,'negative quantity'));assert.equal(digest(q.current()),h);
 if(!eligible){assert(!append(step,'negative gate'));assert.equal(digest(q.current()),h);continue;}
 if(append(step,'conditional map recovery')){
  assert.equal(stock(r.id),1);
  assert(!append(step,'negative duplicate'));assert.equal(stock(r.id),1);
  // Research and free outcome must be legal in the actual current candidate list.
  const c=direct(r.id);assert(c);assert(append(c.step,'specimen research'));
  if(q.current().pendingFree){const choices=fast.forwardCandidates(idx,q.current()).filter(x=>x.kind==='free');assert(choices.length);assert(append(choices[0].step,'conditional free award'));}
  assert(active(q.current(),r.id));assert.equal(stock(r.id),0);
 }else{assert.equal(q.actionCount(),k);assert.equal(digest(q.current()),h);}
}
if(direct('STR_TEC_100'))assert(append(direct('STR_TEC_100').step,'TEC100'));
const end=q.current(),finalHash=digest(end),suffix=q.exportRoute().steps.slice(n);
assert(protectedIds.every(id=>active(end,id)));assert(!end.pendingFree);assert.equal(stock('STR_DOCTOR_X_KNIGHT_60',end),1);assert(initial.mapClaimKeys.every(id=>end.mapClaimKeys.includes(id)));assert.equal(new Set(end.mapClaimKeys).size,end.mapClaimKeys.length);
for(let i=0;i<suffix.length;i++)q.undo();assert.equal(digest(q.current()),initialHash);for(const step of suffix){const r=q.append(step);assert(r.ok,r.reason);}assert.equal(digest(q.current()),finalHash);
const summary={schema:'XPZ_A_RAW_TEC_ZAN_V1',priorActions:n,priorResearch:initial.researched.size,actions:q.actionCount(),research:end.researched.size,added:[...end.researched].filter(id=>!initial.researched.has(id)).sort(),lost:[],goals:goals.filter(id=>active(end,id)),priorWorldDigest:initialHash,finalWorldDigest:finalHash,claims:end.mapClaimKeys.length,month:end.month,tec001:active(end,'STR_TEC_001'),tec100:active(end,'STR_TEC_100'),wiz081:active(end,'STR_WIZ_081'),zan01:active(end,'STR_ZAN_01'),actualGameCertified:false,productionChanged:false,finalAdmission:false};
const report={summary,rawPins,witnesses,native:{path:'Mod/RuleMissionScript.cpp',sha256:sha(native),lines:[389,411],excerpt:nativeText},projections,identity:{priorReportSha256:sha(priorBytes),priorScope:scope(residence),newScope:scope(recovery),core:prior.identity.core,frontier:prior.identity.frontier},gateBefore:before,gateAfter:gateState(),logs,suffix:[...prior.suffix,...suffix],sourceBlobs:Object.fromEntries(pins)};
writeFileSync(new URL('forward-raw-tec-zan-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify(summary));console.log('GATES '+JSON.stringify(report.gateAfter));console.log('LOG '+JSON.stringify(logs.map(x=>({tag:x.tag,ok:x.ok,reason:x.reason}))));
