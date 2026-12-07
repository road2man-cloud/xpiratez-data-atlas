// A40 exact suffix integration on pinned A witness.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

import {pendingFreeOutcomes} from '../public/soldiers/modern/event-chronology.js';
import {indexedFixedProduction} from '../public/soldiers/modern/campaign-proof.js';
const [input,out]=process.argv.slice(2);assert(input&&out);
const wf='.github/workflows/produce-soldier-chronology.yml';
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),stock=(w,id)=>Number(w.items?.[id]??0);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];


const report={schema:'XPZ_A_SPACE_SURVIVAL_INTEGRATION_V1',sourceArtifact:16071233919,sourceCommit:'9af635a2f8d43524f6185448d5fd6da902d032b6',checks:[],routes:{},actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
try{
 const old=read(input);
 check('pinned lab-knight witness metadata',()=>{
 assert.equal(old.ok,true);assert.equal(old.actualGameCertified,false);assert.equal(old.productionChanged,false);
 assert.equal(old.after.actions,2125);assert.equal(old.after.research,1407);assert.equal(old.after.month,34);
 assert.equal(old.projectionSha256,'cbbb4aa2078215faeb6346fb23aead54c377b81d8fcbb4e916e23a9e6eaef810');
 assert.equal(sha(JSON.stringify(old.projection)),old.projectionSha256);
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
 const st=id=>stock(s.current(),id),rules=projected.researchRules;
 const pre='STR_SPACE_SURVIVAL_PREQ',space='STR_SPACE_SURVIVAL',uber='STR_UBER_BELTER',lab='STR_GDX_LAB',blue='STR_GDX_LAB_BLUEPRINT',mars='STR_MARS_CAPSULE';
 const priorResearch=[...prior.researched],priorActive=priorResearch.filter(id=>active(prior,id));
 check('exact previous state and unchanged source overlay',()=>{
 assert.equal(version,old.projectedWitnessVersion);
 assert.equal(witness(s),'ec7b99e4bd33c5c77efafea30c6c595a7704737214c20bb28599433f0d6fe7af');
 assert.equal(key(s),old.after.baseFormulaStateKey);assert.deepEqual(s.exportRoute(),prefix);
 assert.equal(st('STR_GNOME'),1);assert.equal(st(blue),1);assert.equal(summary(s).mapClaims,23);
 });
 report.before=summary(s);report.projection=old.projection;report.projectionSha256=old.projectionSha256;report.projectedWitnessVersion=version;report.routes={...old.routes,beforeSpace:prefix};
 check('native-backed unlock semantics and direct space gates',()=>{
 assert.deepEqual(rules[pre].dependencies,[uber,lab]);assert.equal(rules[pre].cost,0);
 assert(rules[lab].unlocks.includes(pre));assert.equal(rules[blue].lookup,lab);
 assert.equal(rules[space].cost,50);assert.equal(rules[space].needItem,false);
 assert.deepEqual(rules[space].dependencies,[pre,'STR_ALIEN_FOOD','STR_MUTANT_PHYSIOLOGY','STR_EXOSUITS','STR_SPACE_MISSIONS']);
 assert(rules[space].dependencies.every(id=>active(prior,id)));
 assert(active(prior,lab)&&active(prior,pre));assert(!active(prior,uber));assert.equal(st(uber),0);
 assert.equal(st(blue),1);assert(!active(prior,space));
 });
 report.nativeSourceAudit={ruleset:'Piratez.rul',rulesetSha256:'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6',engine:'Savegame/SavedGame.cpp',engineSha256:'ea740bca12f3fc678f4122bedcb1c14c8c4f0f1ad3cb3494805723125d747bd5',lines:[1633,1668,1743,1790,1827,1837],note:'Raw bytes checked independently on Windows; CI verifies indexed rules and live replay, not native binary gameplay.'};
 report.unlock={id:pre,dependencies:rules[pre].dependencies,source:lab,sourceActive:true,uberActive:false,uberStock:0,alreadyGranted:true,history:s.history().map((h,i)=>({i,step:h.step,added:h.trace?.added??[]})).filter(x=>x.added.includes(pre))};assert.equal(report.unlock.history.length,1);
 const step={type:'research',id:space},r=s.append(step);
 check('direct space survival accepted without new supplies or functions',()=>{
 assert.equal(r.ok,true,r.reason);assert.equal(s.actionCount(),2126);assert(active(s.current(),space));assert(!active(s.current(),uber));assert.equal(st(uber),0);
 assert.deepEqual(s.current().items,prior.items);assert.deepEqual(s.current().baseFunctions,prior.baseFunctions);assert.equal(s.current().funds,prior.funds);
 assert.equal(st(blue),1);assert.equal(st('STR_GNOME'),1);assert(!s.current().pendingFree);
 });
 const w=s.current(),route=s.exportRoute();report.after=summary(s);report.after.projectedWitnessStateKey=witness(s);
 report.added=[...w.researched].filter(id=>!prior.researched.has(id)).sort();report.lost=priorResearch.filter(id=>!w.researched.has(id));report.lostActive=priorActive.filter(id=>!active(w,id));
 assert.deepEqual(report.lost,[]);assert.deepEqual(report.lostActive,[]);assert.deepEqual(w.disabled,prior.disabled);assert.equal(report.after.mapClaims,23);assert.deepEqual(route.steps.slice(0,2125),prefix.steps);
 report.route=route;report.routes.space=route;
 const replay=restoreForwardSession(projected,route);
 check('complete replay and identity',()=>{assert.deepEqual(replay.current(),w);assert.deepEqual(replay.exportRoute(),route);assert.equal(witness(replay),witness(s));assert.deepEqual(missing,[]);});
 const ids=[mars,'STR_KEYCARD_RED','STR_ACADEMY_COM_KNOWHOW','STR_SECTOID_COMMANDER','STR_VIP_KIDNAPPING','STR_CONTACT_MERCENARIES','STR_DIPLOMACY','STR_INTERROGATION','STR_PERSUASION'];
 report.frontier=ids.map(id=>({id,active:active(w,id),disabled:w.disabled.has(id),stock:st(id),rule:rules[id]??null,missing:[...(rules[id]?.dependencies??[]),...(rules[id]?.requires??[])].filter(x=>!active(w,x)),supply:id==='STR_SECTOID_COMMANDER'?projected.itemSupply[id]??null:undefined,freeSources:Object.entries(rules).filter(([k,v])=>v.getOneFree?.includes(id)||Object.values(v.getOneFreeProtected??{}).some(x=>x.includes(id))).map(([k,v])=>({id:k,active:active(w,k)}))}));
 const beforeMars=s.current(),probe=s.append({type:'research',id:mars});
 report.marsProbe={ok:probe.ok,reason:probe.reason??null,added:probe.trace?.added??[]};
 if(probe.ok)s.undo();
 check('Mars probe does not alter certified space witness',()=>{assert.equal(s.current(),beforeMars);assert.deepEqual(s.exportRoute(),route);assert.equal(witness(s),report.after.projectedWitnessStateKey);});
 report.limitations=['No new projection, specimen, funds or facility functions. Native source rule semantics audited separately; no actual gameplay. Lab not constructed. Mars probe recorded separately, no admission.'];
 report.ok=true;
 }catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1;console.error(report.error)}
 finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {routes,route,frontier,...compact}=report;console.log('RESULT '+JSON.stringify({...compact,frontier:frontier?.map(({supply,rule,...rest})=>rest)}))}
