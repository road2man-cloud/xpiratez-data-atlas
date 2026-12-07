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



const report={schema:'XPZ_A_MARS_RED_INTEGRATION_V1',sourceArtifact:16071844059,sourceCommit:'23d3b441c0e263827701937bccfcae9725a1cc17',checks:[],routes:{},attempts:[],actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
try{
 const old=read(input);
 check('pinned space witness metadata',()=>{assert(old.ok&&!old.actualGameCertified&&!old.productionChanged);assert.equal(old.after.actions,2126);assert.equal(old.after.research,1408);assert.equal(old.projectionSha256,'cbbb4aa2078215faeb6346fb23aead54c377b81d8fcbb4e916e23a9e6eaef810');assert.equal(sha(JSON.stringify(old.projection)),old.projectionSha256);});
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



 const {researchAvailability,freeResearchTickets}=await import('../public/soldiers/modern/event-chronology.js');
 const {specimenPurchase}=await import('../public/soldiers/modern/specimen-supply.js');
 const prefix=old.route,s=restoreForwardSession(projected,prefix),prior=s.current(),rules=projected.researchRules;
 const st=id=>stock(s.current(),id),act=id=>active(s.current(),id);
 const priorResearch=[...prior.researched],priorActive=priorResearch.filter(id=>active(prior,id));
 const pre='STR_CINDERELLA_PROJECT_PREQ',gnome='STR_GNOME',museum='STR_CONTACT_GNOME_MUSEUM',culture='STR_PERSON_OF_CULTURE_TRAINING',diplomacy='STR_DIPLOMACY',merc='STR_CONTACT_MERCENARIES',vip='STR_VIP_KIDNAPPING',commander='STR_SECTOID_COMMANDER',know='STR_ACADEMY_COM_KNOWHOW',red='STR_KEYCARD_RED',mars='STR_MARS_CAPSULE';
 const tomes=[3,5,6,9,13].map(n=>'STR_GNOME_TOME_'+n);
 check('exact previous state and unchanged source overlay',()=>{assert.equal(version,old.projectedWitnessVersion);assert.equal(witness(s),'2799fb279c0908a3b1420eaaea1d0a4377876f3cd5ef00f2bcb8b308ea0e7f80');assert.equal(key(s),old.after.baseFormulaStateKey);assert.deepEqual(s.exportRoute(),prefix);assert.equal(st(gnome),1);assert(act('STR_SPACE_SURVIVAL'));assert.equal(summary(s).mapClaims,23);});
 report.before=summary(s);report.projection=old.projection;report.projectionSha256=old.projectionSha256;report.projectedWitnessVersion=version;report.routes={...old.routes,beforeRed:prefix};
 const describe=id=>({id,active:act(id),disabled:s.current().disabled.has(id),stock:st(id),missing:[...(rules[id]?.dependencies??[]),...(rules[id]?.requires??[])].filter(x=>!act(x)),gate:researchAvailability(s.current(),id,rules,{mode:'lab'}),unlockers:Object.entries(rules).filter(([k,v])=>v.unlocks?.includes(id)).map(([k])=>({id:k,active:act(k)})),eventSources:projected.eventResearchSources?.[id]??[],missionSources:projected.missionResearchSources?.[id]??[]});
 const core=[culture,museum,pre,...tomes,gnome,diplomacy,merc,vip,commander,know,red,mars];
 report.frontierBefore=core.map(describe);
 check('raw-backed Cinderella alternate unlock and commander protected ticket',()=>{assert(rules[pre].dependencies.includes('STR_REJECT_THE_POWER'));assert(tomes.every(id=>rules[id].unlocks.includes(pre)));assert(tomes.every(id=>rules[gnome].getOneFree.includes(id)));assert(rules[commander].getOneFreeProtected.STR_INTERROGATION.includes(know));assert(act('STR_INTERROGATION')&&act('STR_PERSUASION'));assert(act('STR_EMBRACE_THE_POWER')&&!act('STR_REJECT_THE_POWER'));assert.equal(specimenPurchase(projected,commander,1).cost,100000000);});
 function atomic(label,fn,goal){
  const n=s.actionCount(),w=s.current(),k=witness(s),steps=[],tickets=[];
  const add=step=>{assert(!['externalInputs','eventItem','eventResearch','missionResearch','advanceMonth'].includes(step.type),'unsupported new source');const r=s.append(step);if(!r.ok)throw Error(r.reason);steps.push(step);return r};
  const draw=(source,id)=>{const v=s.current(),t=pendingFreeOutcomes(v.pendingFree,v).find(x=>x.id===id);if(v.pendingFree?.source!==source||!t?.provenanceKnown)throw Error('source-bound ticket missing '+source+' -> '+id);tickets.push(t);add({type:'freeResearch',source,research:id,assumeOutcome:t.conditional});return t;};
  try{fn(add,draw);assert(goal());assert(!s.current().pendingFree);assert(priorActive.every(act));assert.deepEqual(s.current().disabled,prior.disabled);assert.equal(s.current().month,prior.month);assert.equal(s.current().difficulty,prior.difficulty);report.attempts.push({label,ok:true,steps,tickets});return true;}
  catch(e){while(s.actionCount()>n)s.undo();assert.equal(s.current(),w);assert.equal(witness(s),k);report.attempts.push({label,ok:false,reason:String(e.message),rolledBack:steps.length,unchanged:true});return false;}
 }
 const attempted=new Set();
 function ensure(id,depth=0){
  if(act(id))return true;
  if(depth>12||attempted.has(id)||attempted.size>=48)return false;attempted.add(id);
  if(id===pre){
   if(!s.current().disabled.has(gnome)&&st(gnome)>0){
    for(const tome of tomes.filter(t=>!act(t)&&!s.current().disabled.has(t))){
     if(atomic('gnome alternate unlock '+tome,(add,draw)=>{add({type:act(gnome)?'repeatResearch':'research',id:gnome,...(act(gnome)?{assumeAvailability:true}:{})});draw(gnome,tome);},()=>act(pre)&&act(tome)&&st(gnome)===1))return true;
    }
   }
   return act(pre);
  }
  const r=rules[id];if(!r||s.current().disabled.has(id))return false;
  if(!(r.cost>0))return false;
  if(!describe(id).gate.bypass)for(const dep of r.dependencies??[])if(!act(dep))ensure(dep,depth+1);
  if(act(id))return true;
  return atomic('direct research '+id,(add)=>{add({type:'research',id});if(s.current().pendingFree)throw Error('unresolved incidental free award; not chosen arbitrarily');},()=>act(id));
 }
 for(const id of [museum,culture,diplomacy,merc,vip]){if(!ensure(id))break;}
 report.routes.beforeCommander=s.exportRoute();
 if(act(vip)&&!act(know)){
  atomic('purchase and research commander, protected knowhow',(add,draw)=>{
   assert.equal(st(commander),0);const funds=s.current().funds,p=specimenPurchase(projected,commander,1);assert(p&&p.research.every(act)&&p.functions.every(f=>s.current().baseFunctions.has(f)));assert(funds>=p.cost);
   add({type:'purchaseSpecimen',item:commander,count:1,assumeAvailability:true});assert.equal(s.current().funds,funds-p.cost);assert.equal(st(commander),1);
   add({type:'research',id:commander});assert.equal(st(commander),0);
   const t=draw(commander,know);assert(t.guards.includes('STR_INTERROGATION')&&!t.direct);report.commander={cost:p.cost,initialFunds:funds,remainingFunds:s.current().funds,ticket:t,stock:st(commander)};
  },()=>act(know)&&act(commander));
 }
 if(act(know))ensure(red);
 if(act(red))ensure(mars);
 const w=s.current(),route=s.exportRoute();
 report.after=summary(s);report.after.projectedWitnessStateKey=witness(s);report.added=[...w.researched].filter(id=>!prior.researched.has(id)).sort();report.lost=priorResearch.filter(id=>!w.researched.has(id));report.lostActive=priorActive.filter(id=>!act(id));
 report.frontierAfter=core.map(describe);report.marsMissing=rules[mars].dependencies.filter(id=>!act(id));report.marsAcquired=act(mars);report.redAcquired=act(red);report.route=route;report.routes.mars=route;
 check('only source-bound suffix, no new external input or prior losses',()=>{assert.deepEqual(route.steps.slice(0,2126),prefix.steps);assert(route.steps.slice(2126).every(x=>['research','repeatResearch','freeResearch','purchaseSpecimen'].includes(x.type)));assert.deepEqual(report.lost,[]);assert.deepEqual(report.lostActive,[]);assert.deepEqual(w.disabled,prior.disabled);assert.deepEqual(w.baseFunctions,prior.baseFunctions);assert.equal(report.after.mapClaims,23);assert.equal(st(gnome),1);assert(!w.pendingFree);});
 const replay=restoreForwardSession(projected,route);
 check('complete replay and identity even if blocked',()=>{assert.deepEqual(replay.current(),w);assert.deepEqual(replay.exportRoute(),route);assert.equal(witness(replay),witness(s));assert.deepEqual(missing,[]);});
 report.limitations=['Bounded direct research/known gnome alternate unlock and purchase only; failure does not prove game impossibility. No extra map projections, external inputs or facilities. Existing prefix funds include earlier abstract assumptions; purchase is conditional, not native gameplay. No final admission/publication.'];
 report.ok=true;
 }catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1;console.error(report.error)}
 finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {routes,route,frontierBefore,frontierAfter,...compact}=report;console.log('RESULT '+JSON.stringify({...compact,frontierAfter:frontierAfter?.map(({gate,eventSources,missionSources,...rest})=>({...rest,reasons:gate.reasons,items:gate.items,functions:gate.functions}))}))}
