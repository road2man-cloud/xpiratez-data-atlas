// A40 exact suffix integration on pinned A witness.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

import {pendingFreeOutcomes} from '../public/soldiers/modern/event-chronology.js';
import {indexedFixedProduction} from '../public/soldiers/modern/campaign-proof.js';
const [mode,input,baselinePath,out]=process.argv.slice(2);assert(['shared','hardened'].includes(mode)&&input&&baselinePath&&out);
const wf='.github/workflows/produce-soldier-chronology.yml';
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),stock=(w,id)=>Number(w.items?.[id]??0);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];





const report={schema:'XPZ_A_RESIDENCE_HARDENED_V1',mode,sourceArtifact:16076320289,sourceCommit:'643ba2c3336c0e1344b461c2b42010d2a7f24940',cCommit:'f973bb8fab9423c964840f0f6ab43ff80c2176de',checks:[],negative:[],actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
const stable=v=>v instanceof Set?[...v].sort():v instanceof Map?Object.fromEntries([...v].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,x])=>[k,stable(x)])):Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
try{
 const old=read(input);
 check('verified full residence artifact',()=>{assert(old.ok&&old.princessAcquired&&!old.actualGameCertified);assert.equal(old.after.actions,2146);assert.equal(old.after.research,1429);assert.equal(old.after.projectedWitnessStateKey,'52222f3d99bd836656620fe2cca253d2351953f46eab2c61b5f1db7e5e8bee2d');assert.equal(sha(JSON.stringify(old.projection)),old.projectionSha256);});
 const root=pathToFileURL(resolve('public')+sep),page=new URL('soldiers/modern/',root),missing=[];
 globalThis.fetch=async input=>{const u=new URL(input instanceof Request?input.url:String(input),page);if(u.protocol!=='file:'||!u.pathname.startsWith(root.pathname))throw Error('Unsupported source '+u);try{return new Response(await readFile(fileURLToPath(u)),{status:200})}catch{missing.push(u.pathname.slice(root.pathname.length));return new Response(null,{status:404})}};
 const {loadRuntime}=await import('../public/db-runtime.js'),{loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js'),{loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
 const {prepareForwardData,restoreForwardSession}=await import('../public/research-v2/forward/forward-core.js');
 const {mapSpecimenClaimKey}=await import('../public/soldiers/modern/specimen-supply.js');
 const modern=await loadRuntime('../../data/soldiers-modern-index.json'),catalog=await (await fetch('../../data/soldier-source-catalog.json')).json(),archive=await loadOriginRows(modern,catalog);
 assert(modern.originRows?.length,archive.errors.join('; '));const registry=await loadBranchSoldierResults(),metadata=modern.meta.source.metadataSha256;assert.equal(metadata,registry.sourceMetadataSha256);
 const data={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
 const lines=fs.readFileSync(wf,'utf8').split('\n').map(s=>s.trimStart()),i=lines.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);
 assert(lines[i+3].startsWith('const acquisitionVersion='));assert(lines[i+4].startsWith('const stable='));assert(lines[i+5].startsWith('const receiptState='));assert(lines[i+6].startsWith('const stateKey='));
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const acquisitionVersion=await new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;')(createHash,readFile,metadata);assert.equal(acquisitionVersion,mode==='shared'?'b6493319a0b0b529913c3ac18fb213c6525c77f44a3339b4306a3ee2325f9218':'ada9af5622cdab318aeb65192c685b5ac56eb81b5df254652e439a2e73817bae');
 const identity=new Function('createHash','acquisitionVersion','session',lines.slice(i+4,i+7).join('\n')+'\nreturn stateKey;');
 const key=s=>identity(createHash,acquisitionVersion,s)(s.current());
 const summary=s=>{const w=s.current(),keys=s.exportRoute().steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));assert.equal(keys.length,new Set(keys).size);return {actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty,pendingFree:!!w.pendingFree,baseFormulaStateKey:key(s),mapClaims:keys.length,distinctClaims:new Set(keys).size,goals:goals.filter(id=>active(w,id)),gnomeStock:stock(w,'STR_GNOME')}};

 const projected={...data,itemSupply:{...data.itemSupply}};
 assert.deepEqual(old.projection.map(x=>[x.id,x.count]),[['STR_GDXCAR_ITEM',1],['STR_LINGERIE',2],['STR_GRAVBALL_OUTFIT',1]]);
 for(const p of old.projection){
   assert.equal(p.terrain,'GDX_DUEL');assert.equal(p.block,'DUEL_00');assert.equal(p.script,'gdxDuelMission');assert.equal(p.deployment,'STR_LOC_GDX_DUEL');
   assert.deepEqual(p.before,[{month:0,weight:100}]);assert.deepEqual(p.after,[...p.before,{month:30,weight:100}]);
   const copy=structuredClone(data.itemSupply[p.id]);projected.itemSupply[p.id]=copy;
   const src=copy.mapLoot.sources.filter(x=>x.terrain===p.terrain&&x.block===p.block&&x.placement==='fixedOnBlock');assert.equal(src.length,1);assert.equal(src[0].count,p.count);
   const paths=src[0].missionPaths.filter(x=>x.script===p.script&&x.deployment===p.deployment);assert.equal(paths.length,1);assert.deepEqual(paths[0].monthWeights,p.before);paths[0].monthWeights=p.after;
 }
 const version=sha(JSON.stringify([acquisitionVersion,old.projectionSha256]));
 const witness=s=>sha(JSON.stringify([version,key(s)]));





 const book='STR_BOOK_OF_SORCERY',sword='STR_FOWLER_SWORD',house='STR_LOC_GDX_HOUSE_DONE',stage='STR_LOC_GDX_HOUSE';
 const b=old.residenceProjection,q=b.bounty;
 const entry=projected.missionResearchSources[house].filter(x=>x.deployment===stage);assert.equal(entry.length,1);assert.deepEqual(entry[0].scripts,[]);
 const residence={...projected,missionResearchSources:{...projected.missionResearchSources,[house]:projected.missionResearchSources[house].map(x=>x.deployment===stage?{...x,scripts:[b.mission],startingCondition:'STR_STARCON_NOLANDTANKS'}:x)},itemSupply:{...projected.itemSupply,[book]:{...(projected.itemSupply[book]??{}),exists:true,mapLoot:{sourceCount:1,sources:[b.map],possiblyTruncated:false}}},b35Residence:q};
 const overlay={inherited:old.projection,mission:b.mission,map:b.map,bounty:q};
 const combined=sha(JSON.stringify(overlay));assert.equal(combined,old.combinedProjectionSha256);
 const newVersion=sha(JSON.stringify([acquisitionVersion,combined])),newKey=s=>sha(JSON.stringify([newVersion,key(s),s.current().mapClaimKeys??[]]));
 const s=restoreForwardSession(residence,old.route),w=s.current(),route=s.exportRoute(),keys=route.steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));
 report.acquisitionVersion=acquisitionVersion;report.projectedWitnessVersion=newVersion;report.combinedProjectionSha256=combined;report.after=summary(s);report.after.projectedWitnessStateKey=newKey(s);report.worldDigest=sha(JSON.stringify(stable(w)));report.claimKeys=keys;
 check('valid full candidate, all 24 receipts and goals retained',()=>{assert.deepEqual(route,old.route);assert.equal(s.actionCount(),2146);assert.equal(w.researched.size,1429);assert.equal(w.month,34);assert.equal(w.difficulty,1);assert.deepEqual(report.after.goals,old.after.goals);assert(active(w,'STR_GDX_064'));assert.equal(keys.length,24);assert.equal(new Set(keys).size,24);assert.deepEqual(w.mapClaimKeys,keys);assert.equal(stock(w,book),0);for(const id of [sword,'STR_DOCTOR_X_A40','STR_GDX_LAB_BLUEPRINT','STR_GNOME'])assert.equal(stock(w,id),1);assert(!w.pendingFree);assert.deepEqual(missing,[]);});
 if(mode==='shared'){
 check('prior engine state identity',()=>{assert.equal(newVersion,old.projectedWitnessVersion);assert.equal(newKey(s),old.after.projectedWitnessStateKey);assert.equal(key(s),old.after.baseFormulaStateKey);});report.world=stable(w);
 }else{
 const prior=read(baselinePath);check('changed engine full world identical to prior verified engine',()=>{assert(prior.ok&&prior.mode==='shared');assert.deepEqual(stable(w),prior.world);assert.equal(report.worldDigest,prior.worldDigest);assert.deepEqual(keys,prior.claimKeys);assert.notEqual(newKey(s),prior.after.projectedWitnessStateKey);});
 const {residenceProjectionVerified}=await import('../public/soldiers/modern/specimen-supply.js');assert(residenceProjectionVerified(residence));
 const {applyOriginWitnessStep}=await import('../public/soldiers/modern/origin-witness.js');
 const prefix=old.routes.beforeResidence,start=restoreForwardSession(residence,prefix).current(),[bookStep,victory]=route.steps.slice(2138);
 const bads=[['missing bounty',{...residence,b35Residence:undefined},[bookStep,victory]],['wrong bounty count',{...residence,b35Residence:{...q,count:2}},[bookStep,victory]],['missing book projection',{...residence,itemSupply:{...residence.itemSupply,[book]:{...residence.itemSupply[book],mapLoot:undefined}}},[bookStep,victory]],['nonboolean victory',residence,[{...victory,assumeOutcome:'yes'}]]];
 check('full prefix rejects scoped malformed operations atomically',()=>{for(const [label,d,steps] of bads){const trial=restoreForwardSession(d,prefix),before=trial.current(),beforeRoute=trial.exportRoute();for(const step of steps){const a=applyOriginWitnessStep(start,step,d),f=trial.append(step);assert(!a.ok&&!f.ok,label);assert.equal(a.world,start);assert.equal(trial.current(),before);assert.deepEqual(trial.exportRoute(),beforeRoute);report.negative.push({label,type:step.type,direct:a.reason,forward:f.reason});}}});
 check('missing package import denied with same source hashes',()=>{assert.throws(()=>restoreForwardSession({...residence,b35Residence:undefined},route),/residence projection package mismatch/);});
 report.routes=old.routes;report.route=route;report.projection=old.projection;report.projectionSha256=old.projectionSha256;report.residenceProjection=b;report.engineBlobs={...old.engineBlobs,supply:'818530649330018a2731985ab25ea6b33bff9077',campaign:'dd18606f2102e564cfbafb52052210cdafbded6c'};
 report.identityReviewPending=true;report.limitations=['Exact C hardened package on full valid candidate; effective-input and transitive runtime identity coverage still under review, not final admission. No native combat or deployment.'];
 }
 report.ok=true;
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1;console.error(report.error)}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {world,routes,route,claimKeys,...compact}=report;console.log('RESULT '+JSON.stringify(compact))}
