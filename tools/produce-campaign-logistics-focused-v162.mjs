// V162: logistics and monthly research ledger, pinned V161 parent.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {gzipSync,gunzipSync} from 'node:zlib';
import {continueLogistics} from './campaign-forward-logistics-v162.mjs';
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
const gdxSupply=createLogisticsSupply(data,snapshot,{events,eventScripts,manufacture,items,files},civSupply);
const ledger=createMonthlyResearchLedger({research,eventScripts},root);
// Replay a pinned, actually produced parent, never inject research flags.
const base=read(path.resolve(req('baseline')));
const parents={161:{actions:1122,research:1043,hash:'a97f15cbf280d616de188fde2f4b8af04a1091cfda8250b96fe6aa3ba2043112'}};
const parent=parents[base.version];assert(parent,'unsupported baseline version');assert.equal(base.sourceFingerprint,source);
assert.equal(base.actionCount,base.actions.length);assert.equal(base.actionCount,parent.actions);assert.equal(base.actionHash,parent.hash);
assert.equal(base.actionHash,sha(JSON.stringify(base.actions)));
assert.equal(base.finalSum,1395);assert.equal(base.permanentStats.tu,99);
assert(!fs.existsSync(out),'output exists; choose a fresh --out path');
function stats(w){const m=w.soldiers.find(s=>s.id==='origin'&&s.state.exactStats&&!s.state.retired);assert(m,'exact origin missing');return careerStatVectors(m,data);}
function apply(w,a){
 if(['externalInputs','campaignContext'].includes(a.type))return {ok:false,reason:'external state forbidden'};
 if(['research','repeatResearch'].includes(a.type)){
  const v=labVerdict(w,a.id,data,{repeat:a.type==='repeatResearch'});if(!v.ok)return {ok:false,reason:v.reason};
 }
 try{const r=gdxSupply.apply(structuredClone(w),a,data);if(r.ok)ledger.record(w,a,r.world);return r;}catch(e){return {ok:false,reason:String(e.message||e)};}
}
let w=campaignStartWorld(data,snapshot);
const replayed=base.actions,omitted=[],replacements=[],fork=true;
for(const [i,a] of replayed.entries()){const r=apply(w,a);assert(r.ok,'V161 replay '+i+': '+r.reason);w=r.world;}
assert.deepEqual(stats(w).permanentStats,base.permanentStats);assert.deepEqual(stats(w).raw,base.raw);
assert.deepEqual([...w.soldiers.find(s=>s.id==='origin').state.history].sort(),[...base.history].sort());
assert(!w.disabled.has('STR_GDX_066'));const forkStats=stats(w);
const before={research:[...w.researched].sort(),disabled:[...w.disabled].sort(),functions:[...w.baseFunctions].sort(),month:w.month,mealStock:w.items.STR_ETHEREAL_MEAL||0};
assert.equal(before.research.length,parent.research);assert.equal(before.mealStock,3);assert(w.baseFunctions.has('BIO'));
const result=continueLogistics({world:w,supply:gdxSupply,data,raw:{research,items,facilities,manufacture,alienDeployments,missionScripts,events,eventScripts},apply,stats,labVerdict,facilityMaterials,purchaseVerdict,maxCalls:Number(opts['max-calls']||900)});
const {actions:extension,report}=result,actions=[...replayed,...extension];
const monthlyLedger=ledger.report(result.world);assert.equal(monthlyLedger.recordedActions,actions.length);
const route={version:162,mode:'focused-logistics',sourceFingerprint:source,priorGraphSha256:base.priorGraphSha256,parentActionHash:base.actionHash,conditionalModel:true,gameCertified:false,complete:report.transformed,actionCount:actions.length,actionHash:sha(JSON.stringify(actions)),extensionCount:extension.length,fork,omittedParentActions:omitted,replacedParentActions:replacements,finalSum:report.finalSum,permanentStats:report.final.permanentStats,raw:report.final.raw,history:report.history,actions};
const baselineRoute={...base,version:162,mode:'preserved-v161-control',complete:false,extensionCount:0,parentActionHash:base.actionHash};
const better=route.finalSum>base.finalSum||route.finalSum===base.finalSum&&route.permanentStats.tu>=base.permanentStats.tu;
const best=better?route:baselineRoute;
const record={version:162,mode:'focused-nephilim',sourceFingerprint:source,sourceFiles:files,...report,fork,forkStats,omittedParentActions:omitted,replacedParentActions:replacements,baseline:{actionCount:base.actionCount,actionHash:base.actionHash,raw:base.raw,permanentStats:base.permanentStats,...before},newResearch:report.completedResearch.filter(k=>!before.research.includes(k)),extensionCount:extension.length,extensionHash:sha(JSON.stringify(extension)),fullActionHash:route.actionHash,best:{mode:best.mode,finalSum:best.finalSum,tu:best.permanentStats.tu,actionHash:best.actionHash},gameCertified:false,registered:false};
record.monthlyScore={currentMonth:monthlyLedger.currentMonth,previousMonthResearchSubtotal:monthlyLedger.previousMonthResearchSubtotal,currentMonthResearchSubtotal:monthlyLedger.currentMonthResearchSubtotal,totalResearchSubtotal:monthlyLedger.researchSubtotal,unallocated:monthlyLedger.ambiguous.length,unknownPoints:monthlyLedger.unknownPoints.length,thresholds:monthlyLedger.thresholds,scoreGateApplied:false};
fs.mkdirSync(out,{recursive:true});
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
write('v162-production-report.json',record);
write('v162-best-route.json',best);
write('v162-training-routes.json',{version:162,sourceFingerprint:source,conditionalModel:true,gameCertified:false,routes:[baselineRoute,route]});
write('v162-monthly-research-ledger.json',monthlyLedger);
write('v162-extension-route.json',route);
console.log(JSON.stringify({version:162,transformed:report.transformed,baseline:base.finalSum,final:route.finalSum,tu:route.permanentStats.tu,delta:report.delta,extensionCount:extension.length,actionCount:actions.length,fork,omittedParentActions:omitted,baselineResearch:before.research.length,completedResearch:report.completedResearch.length,newResearch:record.newResearch,civilization:report.civilization,logistics:report.logistics,monthlyScore:record.monthlyScore,startFunds:report.startFunds,finalFunds:report.finalFunds,startScore:report.startScore,finalScore:report.finalScore,goals:report.goals,missing:report.missing,blocked:report.blocked.slice(-15),rejected:report.rejected.slice(-5),calls:report.calls,files:fs.readdirSync(out).map(n=>[n,fs.statSync(path.join(out,n)).size])}));
