// A40 exact suffix integration on pinned A witness.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

import {pendingFreeOutcomes} from '../public/soldiers/modern/event-chronology.js';
import {indexedFixedProduction} from '../public/soldiers/modern/campaign-proof.js';
const [mode,input,bInput,baselinePath,out]=process.argv.slice(2);assert(['baseline','shared'].includes(mode)&&input&&bInput&&baselinePath&&out);
const wf='.github/workflows/produce-soldier-chronology.yml';
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),stock=(w,id)=>Number(w.items?.[id]??0);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];




const report={schema:'XPZ_A_RESIDENCE_SHARED_INTEGRATION_V1',mode,sourceArtifact:16073282827,sourceCommit:'cfcbd5743e7dd06819f3db6a3ca9ef5dd1374b19',bCommit:'46c7d06b9b18536c4d72e919a211efe0e70b841f',cCommit:'2a04f4baf92a07fe54dc333ef622424e0964b10d',checks:[],negative:[],attempts:[],routes:{},actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
const stable=v=>v instanceof Set?[...v].sort():v instanceof Map?Object.fromEntries([...v].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,x])=>[k,stable(x)])):Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const worldWithoutClaims=w=>{const {mapClaimKeys,...rest}=w;return stable(rest)};
try{
 const old=read(input),b=read(bInput);
 check('immutable Mars and B residence inputs',()=>{assert(old.ok&&old.marsAcquired&&!old.actualGameCertified&&!old.productionChanged);assert.equal(old.after.actions,2138);assert.equal(old.after.research,1423);assert.equal(sha(JSON.stringify(old.projection)),old.projectionSha256);assert.equal(old.projectionSha256,'cbbb4aa2078215faeb6346fb23aead54c377b81d8fcbb4e916e23a9e6eaef810');assert.equal(sha(fs.readFileSync(bInput)),'63616d795e0005b4fe7d568e04e1bb3f3ac570f283c5ba3327718887e70d2310');assert.equal(b.suffix.length,8);assert.deepEqual(b.lost,[]);});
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
 const acquisitionVersion=await new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;')(createHash,readFile,metadata);if(mode==='baseline')assert.equal(acquisitionVersion,'6f4b65b88a498d27f451f66db480733adc68a23cb776253e876759689390d4a3');else assert.notEqual(acquisitionVersion,'6f4b65b88a498d27f451f66db480733adc68a23cb776253e876759689390d4a3');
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




 const prefix=old.route,s=restoreForwardSession(projected,prefix),prior=s.current();
 const book='STR_BOOK_OF_SORCERY',sword='STR_FOWLER_SWORD',house='STR_LOC_GDX_HOUSE_DONE',stage='STR_LOC_GDX_HOUSE',trigger='STR_GDX_104',princess='STR_GDX_064',a40='STR_DOCTOR_X_A40',blue='STR_GDX_LAB_BLUEPRINT';
 const keys=prefix.steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));
 const worldDigest=w=>sha(JSON.stringify(worldWithoutClaims(w)));
 report.acquisitionVersion=acquisitionVersion;report.before=summary(s);report.before.worldDigest=worldDigest(prior);
 check('exact original prefix goals and stocks',()=>{assert.equal(s.actionCount(),2138);assert.equal(prior.researched.size,1423);assert.equal(prior.month,34);assert.equal(prior.difficulty,1);assert.deepEqual(s.exportRoute(),prefix);assert.deepEqual(report.before.goals,old.after.goals);assert.equal(keys.length,23);assert.equal(new Set(keys).size,23);assert.equal(stock(prior,book),0);assert.equal(stock(prior,sword),0);assert.equal(stock(prior,a40),1);assert.equal(stock(prior,blue),1);assert.equal(stock(prior,'STR_GNOME'),1);assert(active(prior,trigger));assert(!active(prior,house));assert.deepEqual(missing,[]);});
 if(mode==='baseline'){
  check('old engine exact state identity',()=>{assert.equal(version,old.projectedWitnessVersion);assert.equal(key(s),old.after.baseFormulaStateKey);assert.equal(witness(s),old.after.projectedWitnessStateKey);assert.equal(witness(s),'58e4baa27e013115fc7d20ae133d4de64053137e54ed92c0260e7dcee473c368');});
  report.world=worldWithoutClaims(prior);report.keys=keys;report.ok=true;
 }else{
 const baseline=read(baselinePath);
 check('shared engine prefix identical except persisted receipt keys',()=>{assert(baseline.ok&&baseline.mode==='baseline');assert.deepEqual(worldWithoutClaims(prior),baseline.world);assert.equal(worldDigest(prior),baseline.before.worldDigest);assert.deepEqual(keys,baseline.keys);assert.deepEqual(prior.mapClaimKeys,keys);});
 const q=b.bountyProjection;
 assert.deepEqual(q,{initialDeployment:'STR_LOC_GDX_CANYON_OF_DEATH',secondStage:stage,script:'gdxResidenceMission',trigger,successResearch:house,bounty:sword,count:1,book});
 const entry=projected.missionResearchSources[house].filter(x=>x.deployment===stage);assert.equal(entry.length,1);assert.deepEqual(entry[0].scripts,[]);
 const residence={...projected,missionResearchSources:{...projected.missionResearchSources,[house]:projected.missionResearchSources[house].map(x=>x.deployment===stage?{...x,scripts:[b.missionProjection],startingCondition:'STR_STARCON_NOLANDTANKS'}:x)},itemSupply:{...projected.itemSupply,[book]:{...(projected.itemSupply[book]??{}),exists:true,mapLoot:{sourceCount:1,sources:[b.mapProjection],possiblyTruncated:false}}},b35Residence:q};
 assert(residence.sourceItemIds.has(book)&&residence.sourceItemIds.has(sword));assert(!projected.itemSupply[book]?.mapLoot?.sourceCount);
 assert.deepEqual(b.missionProjection.researchPositive,[trigger]);assert.deepEqual(b.missionProjection.researchNegative,[house]);assert.deepEqual(b.missionProjection.nextStages,[stage]);assert.equal(b.mapProjection.count,1);
 assert.deepEqual(b.mapProjection.missionPaths[0].monthWeights,[{month:0,weight:100},{month:34,weight:100},{month:35,weight:100}]);
 const overlay={inherited:old.projection,mission:b.missionProjection,map:b.mapProjection,bounty:q};
 const combinedProjectionSha256=sha(JSON.stringify(overlay)),newVersion=sha(JSON.stringify([acquisitionVersion,combinedProjectionSha256]));
 const newKey=s=>sha(JSON.stringify([newVersion,key(s),s.current().mapClaimKeys??[]]));
 report.projection=old.projection;report.projectionSha256=old.projectionSha256;report.residenceProjection={mission:b.missionProjection,map:b.mapProjection,bounty:q};report.combinedProjectionSha256=combinedProjectionSha256;report.projectedWitnessVersion=newVersion;report.engineBlobs={origin:'3236dac8e093d8e27f8e482c24dc6f77b5bb888c',supply:'24a4dd4aea710f5053cfe985ef149e1667488972',campaign:'98891782f16e3c7723ac2e585fa6f93ccd525268',forward:'229444f907104e9767b6c16a2f77a59d1f44e639'};
 const live=restoreForwardSession(residence,prefix),start=live.current();
 check('new mission overlay leaves complete prefix unchanged',()=>{assert.deepEqual(start,prior);assert.deepEqual(live.exportRoute(),prefix);});
 report.before.projectedWitnessStateKey=newKey(live);report.routes={...old.routes,beforeResidence:prefix};
 const {applyOriginWitnessStep}=await import('../public/soldiers/modern/origin-witness.js');
 const [bookStep,victory]=b.suffix,bookKey=mapSpecimenClaimKey(bookStep.mapLootEvidence);
 const deny=(label,step)=>{const w=live.current(),n=live.actionCount(),k=newKey(live),r=live.append(step);assert.equal(r.ok,false,label);assert.equal(live.current(),w);assert.equal(live.actionCount(),n);assert.equal(newKey(live),k);const d=applyOriginWitnessStep(w,step,residence);assert.equal(d.ok,false,label+' direct');assert.equal(d.world,w);report.negative.push({label,forward:r.reason,direct:d.reason});};
 const accept=step=>{const w=live.current(),d=applyOriginWitnessStep(w,step,residence),r=live.append(step);assert(d.ok,d.reason);assert(r.ok,r.reason);assert.deepEqual(live.current(),d.world);return r;};
 check('stage and outcome negative probes, no unclaimed post-victory book',()=>{
  deny('wrong stage',{...victory,deployment:q.initialDeployment});deny('missing success assumption',{...victory,assumeOutcome:false});deny('wrong script',{...victory,script:'gdxDuelMission'});
  const bad=applyOriginWitnessStep(start,victory,{...residence,b35Residence:{...q,count:2}});assert(!bad.ok);assert.equal(bad.world,start);
  report.negative.push({label:'invalid bounty count',direct:bad.reason});
  accept(victory);assert.equal(stock(live.current(),sword),1);deny('post-victory unclaimed book',bookStep);live.undo();assert.equal(live.current(),start);
 });
 accept(bookStep);assert.equal(stock(live.current(),book),1);assert.deepEqual(live.current().mapClaimKeys,[...keys,bookKey]);
 check('same and cross-month book duplicate denied; undo retains accepted claim',()=>{
  deny('same book',bookStep);accept({type:'advanceMonth',month:35});const second={...bookStep,mapLootEvidence:{...bookStep.mapLootEvidence,month:35}};
  assert.equal(mapSpecimenClaimKey(second.mapLootEvidence),bookKey);deny('cross-month book',second);live.undo();assert.equal(live.current().month,34);assert.equal(stock(live.current(),book),1);
 });
 accept(victory);assert.equal(stock(live.current(),sword),1);
 check('victory credits one sword, duplicate denied and undo/reapply exact',()=>{
  assert(live.current().completedMissions.has(stage));deny('duplicate victory',victory);
  const snapshot=structuredClone(live.current()),k=newKey(live);live.undo();assert.equal(stock(live.current(),sword),0);assert(!live.current().completedMissions?.has(stage));accept(victory);assert.deepEqual(live.current(),snapshot);assert.equal(newKey(live),k);
 });
 report.attempts.push({step:bookStep},{step:victory});
 for(const step of b.suffix.slice(2)){
  let ticket=null;if(step.type==='freeResearch'){ticket=pendingFreeOutcomes(live.current().pendingFree,live.current()).find(t=>t.id===step.research);assert(ticket?.provenanceKnown);const expected=b.awards.find(x=>x.id===step.research);assert(expected&&ticket.guards.includes(expected.guard)&&!ticket.direct);assert.equal(ticket.conditional,step.assumeOutcome);}
  accept(step);report.attempts.push({step,ticket});
 }
 const w=live.current(),route=live.exportRoute();
 report.after=summary(live);report.after.projectedWitnessStateKey=newKey(live);
 report.added=[...w.researched].filter(id=>!start.researched.has(id)).sort();report.lost=[...start.researched].filter(id=>!w.researched.has(id));report.lostActive=[...start.researched].filter(id=>active(start,id)&&!active(w,id));
 check('eight source-bound actions, princess active, preserved Mars and no losses',()=>{assert.equal(live.actionCount(),2146);assert.equal(w.researched.size,1429);assert.equal(w.month,34);assert.deepEqual(report.added,[...b.added].sort());assert.deepEqual(report.lost,[]);assert.deepEqual(report.lostActive,[]);assert.deepEqual(w.disabled,start.disabled);assert.deepEqual(w.baseFunctions,start.baseFunctions);assert.equal(w.funds,start.funds);assert.equal(stock(w,book),0);assert.equal(stock(w,sword),1);assert.equal(stock(w,a40),1);assert.equal(stock(w,blue),1);assert.equal(stock(w,'STR_GNOME'),1);assert(active(w,princess));assert(active(w,'STR_MARS_CAPSULE'));assert(!w.pendingFree);assert.equal(report.after.mapClaims,24);assert.deepEqual(w.mapClaimKeys,[...keys,bookKey]);assert.deepEqual(route.steps.slice(0,2138),prefix.steps);});
 report.routes.princess=route;report.route=route;report.bookKey=bookKey;report.stocks={book:stock(w,book),sword:stock(w,sword),a40:stock(w,a40),blueprint:stock(w,blue)};report.princessAcquired=active(w,princess);
 const replay=restoreForwardSession(residence,route);
 check('full replay and new scoped identity',()=>{assert.deepEqual(replay.current(),w);assert.deepEqual(replay.exportRoute(),route);assert.equal(newKey(replay),newKey(live));assert.deepEqual(missing,[]);});
 report.frontier=['STR_EMANCIPATION','STR_CIVILIZATION','STR_SLAVE_SKILLED_TRAINING','STR_GDX_066','STR_DOCTOR_X_KNIGHT_60','STR_TEC_190','STR_ZAN_01'].map(id=>({id,active:active(w,id),missing:[...(residence.researchRules[id]?.dependencies??[]),...(residence.researchRules[id]?.requires??[])].filter(x=>!active(w,x))}));
 report.limitations=['Only C shared alternative, never B forward-only bounty. Exact pinned raw-backed B projections; actual staged combat/recovery conditional. Direct shared origin checked for each new step from exact full forward prefix; old forward-only item receipts are not supported by direct origin whole-route API. No production or native gameplay certification.'];report.ok=true;
 }
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1;console.error(report.error)}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {routes,route,world,keys,...compact}=report;console.log('RESULT '+JSON.stringify(compact))}
