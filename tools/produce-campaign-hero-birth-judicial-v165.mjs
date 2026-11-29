// V165: separate conditional TU birth lane and post-Nephilim judicial production.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {gzipSync,gunzipSync} from 'node:zlib';
import {continueLogistics} from './campaign-forward-logistics-v162.mjs';
import {createCaptainRankGate} from './campaign-forward-captain-rank-gate-v163.mjs';
import {createHeroBirthGateV165,continueJudicialV165} from './campaign-forward-hero-birth-judicial-v165.mjs';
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
const soldiersRaw={};
let saleCoefficients=null;
function load(file,expected){
 const bytes=fs.readFileSync(file),name=path.basename(file),digest=sha(bytes);
 assert.equal(digest,expected||prefix.sourceFiles[name],'source hash mismatch '+name);
 files[name]=digest;
 const doc=yaml.load(bytes.toString('utf8'),{json:true})||{};
 if(doc.sellPriceCoefficient)saleCoefficients=doc.sellPriceCoefficient;
 for(const row of doc.soldiers||[]){if(row.delete)delete soldiersRaw[row.delete];else if(row.type)soldiersRaw[row.type]={...soldiersRaw[row.type],...row};}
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
const birthSupply=createHeroBirthGateV165(data,snapshot,{soldiersRaw,manufacture,files},root,endgameSupply);
const base=read(path.resolve(req('baseline'))),tu=Number(opts['birth-tu']||70);
assert.equal(base.version,164);assert.equal(base.sourceFingerprint,source);
assert.equal(base.actionCount,1212);assert.equal(base.actions.length,1212);
assert.equal(base.actionHash,'b043d6f8ca4ddd0e4a75e15f07474dc8261a055123a467afffb05bf8c18cc4e4');
assert.equal(base.actionHash,sha(JSON.stringify(base.actions)));
assert.equal(base.finalSum,1445);assert.equal(base.permanentStats.tu,99);
assert(Number.isSafeInteger(tu)&&tu>=70&&tu<=105);
assert(!fs.existsSync(out),'output exists');
const sum=x=>Object.values(x).reduce((a,b)=>a+b,0);
function stats(w){const m=w.soldiers.find(s=>s.id==='origin'&&s.state.exactStats&&!s.state.retired);assert(m,'exact origin missing');return careerStatVectors(m,data);}
function apply(w,a,late=false){
 if(['externalInputs','campaignContext'].includes(a.type))return {ok:false,reason:'external state forbidden'};
 if(['research','repeatResearch'].includes(a.type)){
  const v=labVerdict(w,a.id,data,{repeat:a.type==='repeatResearch'});if(!v.ok)return {ok:false,reason:v.reason};
 }
 const trial=structuredClone(w);
 if(late&&['research','repeatResearch','freeResearch','eventResearch','missionResearch','gdxBlackSunOutpostV164','gdxBlackSunHQV164','gdxThuleBossVictoryV164'].includes(a.type))trial.autoZeroScenario=true;
 try{const r=birthSupply.apply(trial,a,data);if(r.ok){if(late)r.world.autoZeroScenario=w.autoZeroScenario;ledger.record(w,a,r.world);}return r;}
 catch(e){return {ok:false,reason:String(e.message||e)};}
}
let w=campaignStartWorld(data,snapshot),replayed=[],replaced=[];
for(const [i,original] of base.actions.entries()){
 let a=original;
 if(i===27&&tu!==70){
  assert.equal(a.type,'recruit');assert.equal(a.soldier,'origin');
  a=birthSupply.birth(w,tu);assert(a,'birth gate unavailable');
  replaced.push({index:i,original,replacement:a});
 }
 const r=apply(w,a,i>=1161);assert(r.ok,'V164 replay '+i+': '+r.reason);w=r.world;replayed.push(a);
}
const before=stats(w);
assert.equal(w.researched.size,1139);
assert.deepEqual([...w.soldiers.find(s=>s.id==='origin').state.history.keys()],base.history);
for(const k of Object.keys(base.permanentStats))if(k!=='tu'||tu===70)assert.equal(before.permanentStats[k],base.permanentStats[k],k);
for(const k of Object.keys(base.raw))if(k!=='tu'||tu===70)assert.equal(before.raw[k],base.raw[k],k);
assert.equal(before.permanentStats.tu,Math.max(tu,80)+19);
const researchBefore=[...w.researched].sort();
const result=continueJudicialV165({world:w,data,raw:{manufacture},apply:(w,a)=>apply(w,a,true),stats});
w=result.world;
const final=stats(w),actions=[...replayed,...result.actions],monthly=ledger.report(w);
assert.equal(monthly.recordedActions,actions.length);
assert.deepEqual([...w.researched].sort(),researchBefore);
const origin=w.soldiers.find(s=>s.id==='origin'),route={version:165,mode:tu===70?'min-birth-judicial':'conditional-tu-roll-judicial',sourceFingerprint:source,priorGraphSha256:base.priorGraphSha256,parentActionHash:base.actionHash,conditionalModel:true,gameCertified:false,complete:result.report.transformed,birthTu:tu,otherBirthStats:'min',actionCount:actions.length,actionHash:sha(JSON.stringify(actions)),extensionCount:result.actions.length,finalSum:sum(final.permanentStats),permanentStats:final.permanentStats,raw:final.raw,history:[...origin.state.history.keys()],actions};
const report={version:165,sourceFingerprint:source,sourceFiles:files,parent:{version:164,actionHash:base.actionHash,actionCount:1212,finalSum:1445},birthTu:tu,replacedParentActions:replaced,parentReplayComplete:true,parentReplayCount:replayed.length,conditionalModel:true,gameCertified:false,completedResearch:[...w.researched].sort(),disabledResearch:[...w.disabled].sort(),functions:[...w.baseFunctions].sort(),...result.report,finalSum:route.finalSum,permanentStats:final.permanentStats,raw:final.raw,actionHash:route.actionHash,extensionCount:result.actions.length,deltaFromV164:Object.fromEntries(Object.keys(final.permanentStats).map(k=>[k,final.permanentStats[k]-base.permanentStats[k]])),rankReceipts:w.v163CaptainRanks||[],scope:'birth RNG scenario separate from same-minimum comparison; money and manufacturing duration abstracted; no native certification'};
fs.mkdirSync(out,{recursive:true});
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
write('v165-extension-route.json',route);
write('v165-production-report.json',report);
console.log(JSON.stringify({version:165,birthTu:tu,transformed:report.transformed,actionCount:route.actionCount,actionHash:route.actionHash,finalSum:route.finalSum,permanentStats:route.permanentStats,delta:report.deltaFromV164,completedResearch:w.researched.size,extensionCount:route.extensionCount,before:report.before,after:report.after,receipts:report.receipts,failures:report.failures,replaced:replaced.length,files:fs.readdirSync(out).map(n=>[n,fs.statSync(path.join(out,n)).size])}));
