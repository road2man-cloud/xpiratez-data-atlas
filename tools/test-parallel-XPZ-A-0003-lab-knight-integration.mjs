// A40 exact suffix integration on pinned A witness.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

import {pendingFreeOutcomes} from '../public/soldiers/modern/event-chronology.js';
import {indexedFixedProduction} from '../public/soldiers/modern/campaign-proof.js';
const [input,labInput,knowledgeInput,out]=process.argv.slice(2);assert(input&&labInput&&knowledgeInput&&out);
const wf='.github/workflows/produce-soldier-chronology.yml';
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),stock=(w,id)=>Number(w.items?.[id]??0);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];

const report={schema:'XPZ_A_LAB_KNIGHT_INTEGRATION_V1',sourceArtifact:16061463888,sourceCommit:'fad3f9efa190ec3a3f4f257970ef52bb3807aa7b',bCommit:'46c7d06b9b18536c4d72e919a211efe0e70b841f',checks:[],attempts:[],awards:[],routes:{},actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
try{
 const old=read(input),lab=read(labInput),know=read(knowledgeInput);
 check('pinned B reports and A metadata',()=>{
 assert.equal(sha(fs.readFileSync(labInput)),'2d7acef97c2796831ab60ef23476eaaf052a9fbb2581175cc6a04ef0f8a97ecb');
 assert.equal(sha(fs.readFileSync(knowledgeInput)),'3393268185b3ed86d1c126b8f6a82f34f905d1cc6accffa536d4da7c12ee5610');
 assert(old.ok&&!old.actualGameCertified&&!old.productionChanged);
 assert.equal(old.after.actions,2106);assert.equal(old.after.research,1395);
 assert.equal(lab.suffix.length,5);assert.equal(know.suffix.length,14);assert.equal(lab.start.actions,2104);assert.deepEqual(lab.end,know.start);
 assert.equal(know.end.actions,2123);assert.equal(know.end.research,1407);assert.deepEqual(lab.lost,[]);assert.deepEqual(know.lost,[]);
 assert.equal(old.projectionSha256,'cbbb4aa2078215faeb6346fb23aead54c377b81d8fcbb4e916e23a9e6eaef810');assert.equal(sha(JSON.stringify(old.projection)),old.projectionSha256);
 });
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
 const acquisitionVersion=await new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;')(createHash,readFile,metadata);assert.equal(acquisitionVersion,'6f4b65b88a498d27f451f66db480733adc68a23cb776253e876759689390d4a3');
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
 const st=id=>stock(s.current(),id),a40='STR_DOCTOR_X_A40',blue='STR_GDX_LAB_BLUEPRINT';
 const priorResearch=[...prior.researched],priorActive=priorResearch.filter(id=>active(prior,id));
 check('exact A40 projected prefix',()=>{assert.equal(version,old.projectedWitnessVersion);assert.equal(witness(s),'35ad37dfad1c6fb96bdba191b5d6951ad60e5ddead984e4bacabcad4c731e4e4');assert.equal(key(s),old.after.baseFormulaStateKey);assert.deepEqual(s.exportRoute(),prefix);assert.equal(st(a40),1);assert.equal(st(blue),0);assert.equal(st('STR_GNOME'),1);assert.equal(summary(s).mapClaims,23);});
 report.before=summary(s);report.projection=old.projection;report.projectionSha256=old.projectionSha256;report.projectedWitnessVersion=version;report.routes={...old.routes,a40:prefix};
 const suffix=[...lab.suffix,...know.suffix],origin=new Map(),tickets=[lab.ticket,...know.awards.map(a=>a.ticket)];
 let awardIndex=0;
 for(const [i,original] of suffix.entries()){
 let step=structuredClone(original);const before=s.current(),index=s.actionCount(),bIndex=2104+i;
 if(i===5){assert.equal(index,2111);assert.equal(before.researched.size,1400);assert.equal(st(blue),1);assert(active(before,'STR_GDX_LAB')&&active(before,'STR_SPACE_SURVIVAL_PREQ'));assert(active(before,'STR_SURGERY_ROOM'));assert(before.funds>=lab.facility.cost);assert(!active(before,'STR_SPACE_SURVIVAL'));assert.deepEqual(before.baseFunctions,prior.baseFunctions);
 report.facility={...lab.facility,availableFunds:before.funds,blueprintStock:st(blue),constructed:false,layoutVerified:false};report.routes.lab=s.exportRoute();}
 assert(['repeatResearch','freeResearch','research','collectItemReward'].includes(step.type));
 if(step.type==='collectItemReward'){const source=origin.get(step.sourceIndex);assert(source);assert.equal(source.step.type,'research');assert.equal(source.step.id,step.source);assert.equal(step.source,'STR_GDX_121');
 const candidates=s.itemRewards(blue).filter(r=>r.sourceIndex===source.index&&r.items?.[blue]===1);assert.equal(candidates.length,1);
 assert.deepEqual(candidates[0].step,{...step,sourceIndex:source.index});step=candidates[0].step;report.receipt={bIndex:original.sourceIndex,aIndex:source.index,step};}
 if(step.type==='freeResearch'){const t=pendingFreeOutcomes(before.pendingFree,before).find(x=>x.id===step.research);assert(t);assert.deepEqual(t,tickets[awardIndex++]);report.awards.push(t);}
 const r=s.append(step);assert.equal(r.ok,true,'suffix '+i+' '+JSON.stringify(step)+': '+r.reason);assert.equal(s.actionCount(),index+1);
 origin.set(bIndex,{index,step});assert.equal(st(a40),1);
 if(step.type==='collectItemReward'){assert.equal(st(blue)-stock(before,blue),1);const snapshot=s.current();assert.equal(s.append(step).ok,false);assert.equal(s.current(),snapshot);}
 report.attempts.push({i,step,index,added:[...s.current().researched].filter(id=>!before.researched.has(id)).sort()});
 }
 const w=s.current(),route=s.exportRoute();report.after=summary(s);report.after.projectedWitnessStateKey=witness(s);
 report.added=[...w.researched].filter(id=>!prior.researched.has(id)).sort();report.lost=priorResearch.filter(id=>!w.researched.has(id));report.lostActive=priorActive.filter(id=>!active(w,id));
 check('19 actions and 12 studies with eight exact free tickets, no loss',()=>{assert.equal(s.actionCount(),2125);assert.equal(w.researched.size,1407);assert.equal(w.month,34);assert.equal(w.difficulty,1);assert.equal(report.attempts.length,19);assert.equal(report.awards.length,8);assert.deepEqual(report.added,[...lab.added,...know.added].sort());assert.deepEqual(report.lost,[]);assert.deepEqual(report.lostActive,[]);assert.deepEqual(w.disabled,prior.disabled);assert.deepEqual(w.baseFunctions,prior.baseFunctions);assert.equal(st('STR_GNOME'),1);assert.equal(st(a40),1);assert.equal(st(blue),1);assert.equal(st('STR_BOOK_OF_SORCERY'),0);assert.equal(st('STR_FOWLER_SWORD'),0);assert(active(w,'STR_GDX_104'));assert(!w.pendingFree);assert.equal(report.after.mapClaims,23);assert.deepEqual(route.steps.slice(0,2106),prefix.steps);});
 report.routes.knightKnowledge=route;report.route=route;const replay=restoreForwardSession(projected,route);
 check('complete replay with inherited overlay only',()=>{assert.deepEqual(replay.current(),w);assert.deepEqual(replay.exportRoute(),route);assert.equal(witness(replay),witness(s));assert.deepEqual(missing,[]);});
 report.frontier=['STR_SPACE_SURVIVAL','STR_UBER_BELTER','STR_LOC_GDX_HOUSE_DONE','STR_GDX_064','STR_GDX_066','STR_EMANCIPATION'].map(id=>({id,active:active(w,id),stock:st(id),missing:[...(projected.researchRules[id]?.dependencies??[]),...(projected.researchRules[id]?.requires??[])].filter(x=>!active(w,x))}));
 report.limitations=['Existing three map month projections only; conditional repeat/free draws and delivery. Facility blueprint and research gates verified, not constructed; no new base functions or layout proof. B residence proposal requires separate review and is not integrated. No native-game certification or publication.'];report.ok=true;
 }catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1;console.error(report.error)}
 finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {routes,route,attempts,...compact}=report;console.log('RESULT '+JSON.stringify({...compact,acceptedActions:attempts.length}))}
