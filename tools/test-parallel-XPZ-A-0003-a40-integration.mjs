// A40 exact suffix integration on pinned A witness.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

import {pendingFreeOutcomes} from '../public/soldiers/modern/event-chronology.js';
import {indexedFixedProduction} from '../public/soldiers/modern/campaign-proof.js';
const [input,phase1,phase2,out]=process.argv.slice(2);assert(input&&phase1&&phase2&&out);
const wf='.github/workflows/produce-soldier-chronology.yml';
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),stock=(w,id)=>Number(w.items?.[id]??0);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const report={schema:'XPZ_A_A40_INTEGRATION_V1',sourceArtifact:16052286426,sourceCommit:'3969fe3e73635f7ec152d485ff8a6bb2a1f12035',bCommit:'75487948055488e92addac910eaa45183cf21acd',checks:[],attempts:[],receipts:[],routes:{},actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
try {
 const old=read(input),p1=read(phase1),p2=read(phase2);
 check('immutable B inputs and A witness metadata',()=>{
 assert.equal(sha(fs.readFileSync(phase1)),'5c185caa8569193580835aaf4f31f64e415b8d4c2aad75f6d7f44d6d972045e6');
 assert.equal(sha(fs.readFileSync(phase2)),'cc7f4f4616ba35acfe9025d98cbb1bc07f49ec1b175c4f16315910efdb8737b4');
 assert(old.ok&&!old.actualGameCertified&&!old.productionChanged);
 assert.equal(old.after.actions,2062);assert.equal(old.after.research,1380);
 assert.equal(p1.suffix.length,3);assert.equal(p2.suffix.length,41);
 assert.equal(p1.start.actions,2060);assert.deepEqual(p1.end,p2.start);
 assert.equal(p2.end.actions,2104);assert.equal(p2.end.research,1395);
 assert.deepEqual(p1.lost,[]);assert.deepEqual(p2.lost,[]);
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
 const acquisitionVersion=await new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;')(createHash,readFile,metadata);assert.equal(acquisitionVersion,old.baseAcquisitionVersion);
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
 const prefix=old.route,s=restoreForwardSession(projected,prefix);
 const prior=s.current(),priorResearch=[...prior.researched],priorActive=priorResearch.filter(id=>active(prior,id));
 const st=id=>stock(s.current(),id);
 check('exact A projected state identity and prefix',()=>{assert.equal(version,old.projectedWitnessVersion);assert.equal(witness(s),'26d0cbd12e54149c968ef1d9b24ad2e9c45585f2c0ca101e2efd33427feb309f');assert.equal(key(s),old.after.baseFormulaStateKey);assert.deepEqual(s.exportRoute(),prefix);assert.equal(st('STR_GNOME'),1);assert.equal(st('STR_MUTANT_BLESSINGS'),6);assert.equal(summary(s).mapClaims,23);});
 report.before=summary(s);report.routes.month30=prefix;report.projection=old.projection;report.projectedWitnessVersion=version;report.projectionSha256=old.projectionSha256;
 const blessing='STR_MUTANT_BLESSINGS',offering='STR_OFFERING_TO_PURPLE_BLOOM',credit='STR_TROPHY_CREDIT_MUTANT_ALLIANCE',a35='STR_DOCTOR_X_A35',a40='STR_DOCTOR_X_A40';
 const materials={[a35]:1,STR_OCCULAR:1,STR_ACADEMY_CORPSE:1,STR_AY_GOGGLES:1,STR_LINGERIE:2};
 const recipe=projected.itemSupply[a40].manufacture.find(x=>x.id==='STR_APPEASE_DR_X');assert.deepEqual(recipe.requiredItems,materials);assert.deepEqual(indexedFixedProduction(projected,'STR_APPEASE_DR_X'),{[a40]:1});assert.equal(recipe.cost,0);
 assert.deepEqual(indexedFixedProduction(projected,offering),{[offering]:1,[credit]:300});
 const suffix=[...p1.suffix,...p2.suffix],origin=new Map(),occupied=new Set();let m=0;
 for(const step of prefix.steps){if(step.type==='advanceMonth')m=step.month;if(step.script)occupied.add(m+':'+step.script);}
 for(const [i,original] of suffix.entries()){
   let step=structuredClone(original);const before=s.current(),index=s.actionCount(),bIndex=2060+i;
   assert(!['externalInputs','buy'].includes(step.type),'unexpected supply action');
   if(i===3){report.routes.phase1=s.exportRoute();assert.equal(index,2065);assert.equal(before.researched.size,1383);}
   if(step.id==='STR_GDX_013'&&step.type==='research')report.routes.beforeChoice=s.exportRoute();
   if(step.type==='eventItem'||step.type==='eventResearch'){const k=before.month+':'+step.script;assert(!occupied.has(k),'duplicate monthly script '+k);occupied.add(k);}
   if(step.type==='collectItemReward'){
      const source=origin.get(step.sourceIndex);assert(source,'unmapped source '+step.sourceIndex);
      const item=step.sourceType==='event'?blessing:a35;
      assert.equal(source.step.type,step.sourceType==='event'?'eventItem':'research');
      assert.equal(source.step.event??source.step.id,step.source);assert.equal(source.step.script,step.script);
      const candidates=s.itemRewards(item).filter(r=>r.sourceIndex===source.index&&r.items?.[item]===(item===blessing?5:1));
      assert.equal(candidates.length,1);
      const actual=candidates[0].step;
      assert.deepEqual(actual,{...step,sourceIndex:source.index});
      step=actual;report.receipts.push({bIndex:original.sourceIndex,aIndex:source.index,step,month:before.month,item});
   }
   if(step.type==='manufacture'&&step.item===offering)assert.equal(st(blessing),71);
   if(step.type==='freeResearch'){const t=pendingFreeOutcomes(before.pendingFree,before).find(x=>x.id==='STR_GDX_105');assert(t);assert.equal(t.ticketCount,1);assert.equal(t.totalTickets,10);assert.equal(t.conditional,true);report.ticket=t;}
   const r=s.append(step);assert.equal(r.ok,true,'suffix '+i+' '+JSON.stringify(step)+': '+r.reason);assert.equal(s.actionCount(),index+1);
   origin.set(bIndex,{index,step});
   if(step.type==='collectItemReward'){
     const item=report.receipts.at(-1).item;assert.equal(st(item)-stock(before,item),item===blessing?5:1);
     const snapshot=s.current();assert.equal(s.append(step).ok,false);assert.equal(s.current(),snapshot);
   }
   if(step.type==='manufacture'&&step.item===offering){assert.equal(st(blessing),2);assert.equal(st(credit)-stock(before,credit),300);assert.equal(st(offering),1);}
   if(step.type==='research'&&step.id===offering)assert.equal(st(offering),1);
   if(step.type==='manufacture'&&step.item===a40){for(const [id,n] of Object.entries(materials))assert.equal(stock(before,id)-st(id),n,id);assert.equal(st(a40),1);}
   if(step.type==='research'&&step.id===a40)assert.equal(st(a40),1);
   report.attempts.push({i,step,index,added:[...s.current().researched].filter(id=>!before.researched.has(id)).sort()});
 }
 const w=s.current(),route=s.exportRoute();
 report.after=summary(s);report.after.projectedWitnessStateKey=witness(s);
 report.added=[...w.researched].filter(id=>!prior.researched.has(id)).sort();
 report.lost=priorResearch.filter(id=>!w.researched.has(id));report.lostActive=priorActive.filter(id=>!active(w,id));
 report.disabledAdded=[...w.disabled].filter(id=>!prior.disabled.has(id)).sort();
 check('44 accepted actions, 14 bound receipts, no prior active loss',()=>{
   assert.equal(s.actionCount(),2106);assert.equal(w.researched.size,1395);assert.equal(w.month,34);assert.equal(w.difficulty,1);
   assert.equal(report.attempts.length,44);assert.equal(report.receipts.length,14);
   assert.equal(report.receipts.filter(x=>x.item===blessing).length,13);
   assert.equal(new Set(report.receipts.map(x=>x.step.receiptKey)).size,14);
   assert.deepEqual(report.added,[...p1.added,...p2.added].sort());assert.deepEqual(report.lost,[]);assert.deepEqual(report.lostActive,[]);
   assert.deepEqual(report.disabledAdded,[...p2.disabledAdded].sort());
   assert.equal(st('STR_GNOME'),1);assert.equal(st(a40),1);assert.equal(st(offering),1);assert.equal(st(blessing),2);
   assert(active(w,'STR_GDX_105'));assert(!w.pendingFree);assert.equal(report.after.mapClaims,23);
   assert.deepEqual(route.steps.slice(0,2062),prefix.steps);
 });
 report.routes.knight=route;report.route=route;
 const replay=restoreForwardSession(projected,route);
 check('independent complete replay and identity',()=>{assert.deepEqual(replay.current(),w);assert.deepEqual(replay.exportRoute(),route);assert.equal(witness(replay),witness(s));assert.deepEqual(missing,[]);});
 report.limitations=['Only the three inherited map-month projections are applied. Conditional event draws and abstract time are not native-game certification. No production publication. GDX013 closes the exclusive alternatives only in the separate knight candidate.'];
 report.ok=true;
 }catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1;console.error(report.error)}
 finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {routes,route,attempts,...compact}=report;console.log('RESULT '+JSON.stringify({...compact,acceptedActions:attempts.length}))}
