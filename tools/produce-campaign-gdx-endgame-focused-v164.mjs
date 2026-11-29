// V164: GDX 129-134, Black Sun, Thule boss and Nephilim endgame continuation.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {gzipSync,gunzipSync} from 'node:zlib';
import {continueLogistics} from './campaign-forward-logistics-v162.mjs';
import {createCaptainRankGate} from './campaign-forward-captain-rank-gate-v163.mjs';
import {continueGdxEndgameV164} from './campaign-forward-gdx-endgame-v164.mjs';
import {createGdxEndgameSupplyV164} from './campaign-forward-gdx-endgame-supply-v164.mjs';
import {createLogisticsSupply} from './campaign-forward-logistics-supply-v162.mjs';
import {createMonthlyResearchLedger} from './campaign-forward-monthly-research-ledger-v162.mjs';
import {createCivilizationSupply} from './campaign-forward-civilization-supply-v161.mjs';
import {createGdxHouseSupply} from './campaign-forward-gdx-house-supply-v160.mjs';
import {createGdxDuelSupply} from './campaign-forward-gdx-duel-supply-v159.mjs';
import {createGdxMissionSupply} from './campaign-forward-gdx-mission-supply-v158.mjs';
import {createGdxOrdersSupply} from './campaign-forward-gdx-orders-v157.mjs';
import {createTrophySupply} from './campaign-forward-trophy-supply-v154.mjs';
import {createQuestSupply} from './campaign-forward-quest-supply-v153.mjs';
import {createMedicalSupply} from './campaign-forward-medical-supply-v152.mjs';
import {createAdvancedSupply} from './campaign-forward-advanced-supply-v151.mjs';
import {createMapSupply} from './campaign-forward-map-supply-v150.mjs';
import {createResearchSupply} from './campaign-forward-research-supply-v148.mjs';
import {createWarriorSupplyGate} from './campaign-forward-warrior-supply-v147.mjs';
import {createPrimalGate} from './campaign-forward-primal-gate-v146.mjs';
import {createRejectPowerGate} from './campaign-forward-reject-power-gate-v145.mjs';
import {createOccultGate} from './campaign-forward-occult-gate-v144.mjs';
import {createPriestSupplyGate} from './campaign-forward-priest-supplies-v143.mjs';
import {createExpeditionGate} from './campaign-forward-expedition-gate-v142.mjs';
import {produceGraph} from './campaign-forward-graph-core-v132.mjs';
import {createSourceFunctionGate} from './campaign-forward-source-functions-v140.mjs';
import {createBookGate} from './campaign-forward-book-gate-v139.mjs';
import {createOfficerGate} from './campaign-forward-officer-gate-v138.mjs';
import {createDiskGate} from './campaign-forward-disk-gate-v136.mjs';
import {createBountyGate} from './campaign-forward-bounty-gate-v135.mjs';
import {createFoodEventGate} from './campaign-forward-food-events-v134.mjs';
import {createEncounterGate} from './campaign-forward-encounter-gate-v124.mjs';
import {createEventGate} from './campaign-forward-event-gate-v123.mjs';
import {createSupplyActions} from './campaign-forward-supply-v121.mjs';
import {eligibleTransformation} from '../public/soldiers/modern/eligibility.js';
import {convergeResearch} from './campaign-forward-convergence-v131.mjs';
import {createGoalPlanner} from './campaign-forward-goal-planner-v130.mjs';
import {facilityMaterials} from '../public/soldiers/modern/campaign-start-construction-v1.js';
import {purchaseVerdict} from '../public/soldiers/modern/campaign-start-reachability-v1.js';
import {careerStatVectors} from '../public/soldiers/modern/campaign-start-career-actions-v1.js';
import {START_RESEARCH,campaignStartWorld,labVerdict} from '../public/soldiers/modern/campaign-start-gate-v1.js';
const opts=Object.fromEntries(process.argv.slice(2).map(s=>{const m=/^--([a-z-]+)=(.+)$/.exec(s);assert(m,'invalid option '+s);return [m[1],m[2]]}));
const req=k=>{assert(opts[k],'missing --'+k);return opts[k]};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const root=path.resolve(opts.root||'.'),game=req('game'),out=path.resolve(req('out'));
const prefix=read(path.join(root,'public/data/campaign-start-gold-v3.json'));
const data=read(path.join(root,'public/data/soldiers-modern-index.json'));
const source=data.meta.source.metadataSha256;
assert.equal(data.meta.mod.version,'v.o2');
assert.equal(prefix.sourceMetadataSha256,source);
assert.equal(prefix.snapshot.sourceFingerprint,source);
assert.deepEqual([...prefix.initialResearch].sort(),Object.keys(START_RESEARCH).sort());
assert(!prefix.snapshot.researched.length&&!prefix.snapshot.disabled.length);
const yaml=createRequire(path.join(root,'package.json'))('js-yaml');
const files={},research={},items={},facilities={},events={},eventScripts={},manufacture={},alienDeployments={},alienMissions={},missionScripts={},ufos={},alienRaces={},regions={},textures={},units={},armors={},crafts={},startingConditions={},terrains={},mapScripts={};
let saleCoefficients=null;
function load(file,expected){
 const bytes=fs.readFileSync(file),name=path.basename(file),digest=sha(bytes);
 assert.equal(digest,expected||prefix.sourceFiles[name],'source hash mismatch '+name);
 files[name]=digest;
 const doc=yaml.load(bytes.toString('utf8'),{json:true})||{};
 if(doc.sellPriceCoefficient)saleCoefficients=doc.sellPriceCoefficient;
 for(const t of doc.globe?.textures||[])textures[t.id]={...textures[t.id],...t};
 for(const [k,dst] of Object.entries({research,items,facilities,events,eventScripts,manufacture,alienDeployments,alienMissions,missionScripts,ufos,alienRaces,regions,units,armors,crafts,startingConditions,terrains,mapScripts}))for(const row of doc[k]||[]){
  if(row.delete){delete dst[row.delete];continue;}
  const id=row.type||row.name||row.id;if(id)dst[id]={...dst[id],...row};
 }
}
for(const n of ['vars','startingBase','facilities','items','research'])load(path.join(game,'standard/xcom1',n+'.rul'));
for(const e of [...data.meta.source.rules].sort((a,b)=>a.file.localeCompare(b.file,'en')))load(path.join(game,'user/mods/Piratez/Ruleset',e.file),e.sha256);
for(const [n,h] of Object.entries(prefix.sourceFiles))assert.equal(files[n],h,'prefix source mismatch '+n);
const researchGrants={};
for(const [id,r] of Object.entries(research)){
 const grants={};if(r.spawnedItem&&items[r.spawnedItem])grants[r.spawnedItem]=r.spawnedItemCount??1;
 for(const k of r.spawnedItemList||[])if(items[k])grants[k]=(grants[k]||0)+1;
 if(Object.keys(grants).length)researchGrants[id]=grants;
}
data.campaignAssets={sourceFingerprint:source,facilities,items,researchGrants};
data.originRows=read(path.join(root,'public/data/soldier-acquisition-progression-20261102.json')).rows;
data.sourceItemIds=new Set(read(path.join(root,'public/data/soldier-source-catalog.json')).itemIds);
const gate=createEventGate(data,{events,eventScripts,files});
const snapshot=structuredClone(prefix.snapshot);
const encounter=createEncounterGate(data,snapshot,{files,facilities,items,research,events,eventScripts,alienDeployments,alienMissions,missionScripts,ufos,alienRaces,regions,textures,units,armors},gate,root);
const medical=createFoodEventGate(data,snapshot,{files,events,eventScripts,items},encounter,root);
const bounty=createBountyGate(data,snapshot,{files,events,eventScripts,items,manufacture},medical,root);
const disk=createDiskGate(data,snapshot,{files,events,eventScripts,items,facilities,research},bounty,root);
const officer=createOfficerGate(data,snapshot,{files,items,facilities,events,eventScripts,saleCoefficients},disk,root);
const book=createBookGate(data,snapshot,{files,events,eventScripts,items,research},officer,root);
const sourceFunctions=createSourceFunctionGate(data,snapshot,{facilities},book,root,game);
const expedition=createExpeditionGate(data,snapshot,{files,items,manufacture,events,eventScripts,facilities},sourceFunctions,root);
const priestSupply=createPriestSupplyGate(data,snapshot,{files,events,eventScripts,items,facilities,research},expedition,root);
const occult=createOccultGate(data,snapshot,{files,events,eventScripts,items,research},priestSupply,root);
const rejectGate=createRejectPowerGate(data,snapshot,{files,items,events,eventScripts,facilities,manufacture},occult,root);
const primal=createPrimalGate(data,snapshot,{files,items,research,manufacture,crafts,startingConditions,missionScripts,alienMissions,alienDeployments,regions},rejectGate,root);
const warrior=createWarriorSupplyGate(data,snapshot,{files,items,manufacture,alienRaces,alienMissions,alienDeployments,units,armors},primal,root);
const researchSupply=createResearchSupply(data,snapshot,{files,items,manufacture,events,eventScripts,alienRaces,alienMissions,alienDeployments,missionScripts,units,armors,ufos},warrior);
const mapSupply=createMapSupply(data,snapshot,{items,manufacture,missionScripts,alienMissions,alienDeployments,ufos,terrains},researchSupply);
const advancedSupply=createAdvancedSupply(data,snapshot,{events,eventScripts,items,research,missionScripts,alienMissions,alienDeployments,ufos,alienRaces,units,armors},mapSupply);
const medicalSupply=createMedicalSupply(data,snapshot,{files,items,manufacture,events,eventScripts,alienRaces,alienMissions,alienDeployments,missionScripts,units,armors,ufos},advancedSupply,root);
const questSupply=createQuestSupply(data,snapshot,{files,items,research,events,eventScripts,manufacture,missionScripts,alienMissions,alienDeployments,ufos,terrains,mapScripts,crafts,startingConditions},medicalSupply,root);
const trophySupply=createTrophySupply(data,snapshot,{files,items,manufacture,missionScripts,alienMissions,alienDeployments,alienRaces,units,startingConditions},questSupply);
const gdxOrders=createGdxOrdersSupply(data,snapshot,{events,eventScripts,files},trophySupply);
const gdxMissions=createGdxMissionSupply(data,snapshot,{items,units,armors,alienMissions,alienDeployments,alienRaces,missionScripts,ufos,crafts,startingConditions,terrains,mapScripts,files},gdxOrders);
const gdxDuel=createGdxDuelSupply(data,snapshot,{items,units,armors,alienMissions,alienDeployments,alienRaces,missionScripts,crafts,startingConditions,terrains,mapScripts,files},gdxMissions);
const houseSupply=createGdxHouseSupply(data,snapshot,{items,units,armors,alienRaces,terrains,mapScripts,alienMissions,alienDeployments,missionScripts,crafts,startingConditions,files},gdxDuel);
const civSupply=createCivilizationSupply(data,snapshot,{items,units,armors,alienRaces,alienMissions,alienDeployments,missionScripts,ufos,files},houseSupply);
const logisticsSupply=createLogisticsSupply(data,snapshot,{events,eventScripts,manufacture,items,files},civSupply);
const ledger=createMonthlyResearchLedger({research,eventScripts},root);
const gdxSupply=createCaptainRankGate(data,snapshot,{events,eventScripts,files},logisticsSupply,ledger);
const endgameSupply=createGdxEndgameSupplyV164(data,snapshot,{items,units,armors,alienMissions,alienDeployments,missionScripts,startingConditions,terrains,mapScripts,crafts,manufacture,files},gdxSupply);
const base=read(path.resolve(req('baseline')));
assert.equal(base.version,163);assert.equal(base.sourceFingerprint,source);
assert.equal(base.actionCount,1161);assert.equal(base.actions.length,1161);
assert.equal(base.actionHash,'852f5b0b7b0f5523d2c0248d20929ba6790a63868179b05ba2a57c039b35fdb7');
assert.equal(base.actionHash,sha(JSON.stringify(base.actions)));
assert.equal(base.finalSum,1395);assert.equal(base.permanentStats.tu,99);
assert(!fs.existsSync(out),'output exists');
function stats(w){const m=w.soldiers.find(s=>s.id==='origin'&&s.state.exactStats&&!s.state.retired);assert(m,'exact origin missing');return careerStatVectors(m,data);}
function applyBase(w,a){
 if(['externalInputs','campaignContext'].includes(a.type))return {ok:false,reason:'external state forbidden'};
 if(['research','repeatResearch'].includes(a.type)){
  const v=labVerdict(w,a.id,data,{repeat:a.type==='repeatResearch'});if(!v.ok)return {ok:false,reason:v.reason};
 }
 try{const r=endgameSupply.apply(structuredClone(w),a,data);if(r.ok)ledger.record(w,a,r.world);return r;}catch(e){return {ok:false,reason:String(e.message||e)};}
}
function applyExtension(w,a){
 if(['externalInputs','campaignContext'].includes(a.type))return {ok:false,reason:'external state forbidden'};
 if(['research','repeatResearch'].includes(a.type)){
  const v=labVerdict(w,a.id,data,{repeat:a.type==='repeatResearch'});if(!v.ok)return {ok:false,reason:v.reason};
 }
 const trial=structuredClone(w);
 if(['research','repeatResearch','freeResearch','eventResearch','missionResearch',
     'gdxBlackSunOutpostV164','gdxBlackSunHQV164','gdxThuleBossVictoryV164'].includes(a.type))
  trial.autoZeroScenario=true;
 try{
  const r=endgameSupply.apply(trial,a,data);
  if(r.ok){r.world.autoZeroScenario=w.autoZeroScenario;ledger.record(w,a,r.world);}
  return r;
 }catch(e){return {ok:false,reason:String(e.message||e)};}
}
let w=campaignStartWorld(data,snapshot);
for(const [i,a] of base.actions.entries()){
 const r=applyBase(w,a);assert(r.ok,'V163 replay '+i+': '+r.reason);w=r.world;
}
assert.deepEqual(stats(w).permanentStats,base.permanentStats);
assert.deepEqual(stats(w).raw,base.raw);
assert.deepEqual([...w.soldiers.find(s=>s.id==='origin').state.history].sort(),[...base.history].sort());
assert.equal(w.researched.size,1088);
assert(!w.disabled.has('STR_GDX_066'));
const before={research:[...w.researched].sort(),disabled:[...w.disabled].sort(),functions:[...w.baseFunctions].sort(),
 month:w.month,funds:w.funds,mealStock:w.items.STR_ETHEREAL_MEAL||0,
 items:Object.fromEntries(['STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_DOCTOR_X_KNIGHT_50','STR_GDX_129','STR_GDX_130',
  'STR_BLACK_SUN_ORDERS','STR_BLACK_SUN_DATABASE','STR_ZBOSS_CORPSE','STR_ETHEREAL_MEAL'].map(k=>[k,w.items[k]||0]))};
assert.equal(before.mealStock,3);assert(w.baseFunctions.has('BIO'));assert(w.baseFunctions.has('PSION'));
const result=continueGdxEndgameV164({world:w,supply:endgameSupply,data,raw:{research,items,facilities,manufacture,alienDeployments,missionScripts,events,eventScripts},
 apply:applyExtension,stats,labVerdict,maxCalls:Number(opts['max-calls']||260)});
w=result.world;
const extension=result.actions,report=result.report,actions=[...base.actions,...extension];
const finalStats=stats(w),monthlyLedger=ledger.report(w);
assert.equal(monthlyLedger.recordedActions,actions.length);
const route={version:164,mode:'focused-gdx-endgame',sourceFingerprint:source,priorGraphSha256:base.priorGraphSha256,
 parentActionHash:base.actionHash,conditionalModel:true,gameCertified:false,complete:report.transformed,
 actionCount:actions.length,actionHash:sha(JSON.stringify(actions)),extensionCount:extension.length,
 finalSum:report.finalSum,permanentStats:report.final.permanentStats,raw:report.final.raw,
 history:report.history,actions};
const baselineRoute={...base,version:164,mode:'preserved-v163-control',complete:false,extensionCount:0,parentActionHash:base.actionHash};
const better=report.finalSum>base.finalSum||report.finalSum===base.finalSum&&
 (report.transformed||report.completedResearch.length>before.research.length);
const best=better?route:baselineRoute;
const record={version:164,mode:'focused-gdx-endgame',sourceFingerprint:source,sourceFiles:files,
 parent:{version:163,actionHash:base.actionHash,actionCount:base.actionCount,researchCount:before.research.length,
 permanentStats:base.permanentStats},baseline:before,...report,
 newResearch:report.completedResearch.filter(k=>!before.research.includes(k)),
 extensionCount:extension.length,extensionHash:sha(JSON.stringify(extension)),fullActionHash:route.actionHash,
 monthlyLedger:{month:monthlyLedger.currentMonth,previousMonthResearchSubtotal:monthlyLedger.previousMonthResearchSubtotal,
 totalResearchSubtotal:monthlyLedger.researchSubtotal,scoreGateApplied:false},
 best:{mode:best.mode,finalSum:best.finalSum,tu:best.permanentStats.tu,actionHash:best.actionHash},
 gameCertified:false,registered:false};
fs.mkdirSync(out,{recursive:true});
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
write('v164-production-report.json',record);
write('v164-best-route.json',best);
write('v164-training-routes.json',{version:164,sourceFingerprint:source,conditionalModel:true,gameCertified:false,
 routes:[baselineRoute,route]});
write('v164-monthly-research-ledger.json',monthlyLedger);
write('v164-extension-route.json',route);
console.log(JSON.stringify({version:164,transformed:report.transformed,baseline:base.finalSum,final:route.finalSum,tu:route.permanentStats.tu,
 delta:report.delta,extensionCount:extension.length,actionCount:actions.length,baselineResearch:before.research.length,
 completedResearch:report.completedResearch.length,newResearch:record.newResearch,
 missions:{outpost:!!report.missions.outpost,blackSunHQ:!!report.missions.blackSunHQ,thuleBoss:!!report.missions.thuleBoss},
 stock:report.stock,goals:report.goals,missing:report.missing,blocked:report.blocked.slice(-18),
 rejected:report.rejected.slice(-8),calls:report.calls,files:fs.readdirSync(out).map(n=>[n,fs.statSync(path.join(out,n)).size])}));
