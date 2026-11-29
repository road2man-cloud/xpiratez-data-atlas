// V167: independent Embrace branch with early Gold Codex; no Reject-only rewards.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {gzipSync,gunzipSync} from 'node:zlib';
import {continueLogistics} from './campaign-forward-logistics-v162.mjs';
import {createCaptainRankGate} from './campaign-forward-captain-rank-gate-v163.mjs';
import {createHeroBirthGateV165} from './campaign-forward-hero-birth-judicial-v165.mjs';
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
import {START_RESEARCH,campaignStartWorld,labVerdict,applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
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

const base=read(path.resolve(req('baseline')));
assert.equal(base.version,165);assert.equal(base.sourceFingerprint,source);
assert.equal(base.actionHash,sha(JSON.stringify(base.actions)));
assert.equal(base.actionCount,base.actions.length);
assert(!fs.existsSync(out),'output exists');
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const stock=(w,id)=>w.items[id]||0;
const actions=[],trace=[],failures=[],skipped=[],replacements=[];
let w=campaignStartWorld(data,snapshot);
function apply(action,label,auto=false){
 const before=w,trial=structuredClone(w);
 // This is the existing conditional queue scenario, not an externally granted flag.
 if(auto)trial.autoZeroScenario=true;
 let r;
 if(action.type==='research'||action.type==='repeatResearch'){
  const v=labVerdict(trial,action.id,data,{repeat:action.type==='repeatResearch'});
  if(!v.ok){failures.push({label,action,reason:v.reason});return false;}
 }
 try{r=birthSupply.apply(trial,action,data);}catch(e){r={ok:false,reason:String(e.message||e)};}
 if(!r.ok){failures.push({label,action,reason:r.reason});return false;}
 w=r.world;ledger.record(before,action,w);actions.push(action);
 trace.push({index:actions.length-1,label,autoZeroScenario:auto,action,
  added:[...w.researched].filter(id=>!before.researched.has(id)),
  disabled:[...w.disabled].filter(id=>!before.disabled.has(id)),
  changedItems:Object.fromEntries([...new Set([...Object.keys(before.items),...Object.keys(w.items)])]
    .map(id=>[id,stock(w,id)-stock(before,id)]).filter(([,n])=>n!==0)),
  assumed:!!r.assumed,notes:r.notes||[]});
 return true;
}
function resolve(preferred,label,auto=true){
 for(let i=0;i<20&&w.pendingFree;i++){
  const p=w.pendingFree,choice=p.sequential?p.choices[0]:p.choices.includes(preferred)?preferred:p.choices[0];
  if(!choice||!apply({type:'freeResearch',source:p.source,research:choice,assumeOutcome:!p.sequential&&p.choices.length>1},label,auto))return false;
 }
 return !w.pendingFree;
}
function lab(id,preferred){
 if(active(w,id))return true;
 if(!resolve(null,'resolve before '+id))return false;
 return apply({type:'research',id},'gold:'+id,true)&&resolve(preferred,'gold award:'+id)&&active(w,id);
}
function event(id,researchId){
 if(active(w,researchId))return true;
 const e=events[id],s=eventScripts[id];
 assert.deepEqual(e.researchList,[researchId]);
 assert.equal(s.executionOdds,100);
 assert.equal(s.eventWeights[0][id],100);
 // V123 applies all fixed rewards once, with raw/indexed trigger checks.
 return apply({type:'eventResearch',event:id,script:id,research:researchId,assumeOutcome:true},'gold event:'+id,true)&&resolve(null,'event award:'+id)&&active(w,researchId);
}
for(let i=0;i<28;i++){
 const original=base.actions[i],a=i===14?{type:'research',id:'STR_EMBRACE_THE_POWER'}:original;
 if(i===14){assert.equal(original.id,'STR_REJECT_THE_POWER');replacements.push({parentIndex:i,original,replacement:a});}
 assert(apply(a,'parent-prefix:'+i,false),'prefix failed '+i+': '+JSON.stringify(failures.at(-1)));
}
assert(active(w,'STR_EMBRACE_THE_POWER')&&w.disabled.has('STR_REJECT_THE_POWER'));
assert(!w.disabled.has('STR_TINY_DRILL_INVESTIGATION'));
assert.equal(base.actions[28].event,'STR_SCHOOLBUS_EVENT');
skipped.push({parentIndex:28,action:base.actions[28],reason:'Reject-only trigger absent; no alternative sample grant'});
const prefixCount=actions.length,goals=[];
function goal(id,fn){const n=actions.length,ok=fn();goals.push({id,ok:!!ok,actions:actions.length-n,reason:ok?null:failures.at(-1)?.reason||'prerequisite unavailable'});return ok;}
goal('STR_MENACING_HULL',()=>lab('STR_MENACING_HULL'));
goal('STR_TINY_DRILL_INVESTIGATION',()=>lab('STR_TINY_DRILL_INVESTIGATION','STR_CODEX_CHOICE'));
goal('STR_CHOOSE_GOLD_QUERY',()=>lab('STR_CHOOSE_GOLD_QUERY'));
goal('STR_TINY_DRILL_INVESTIGATION_DEP',()=>active(w,'STR_TINY_DRILL_INVESTIGATION_DEP'));
goal('STR_USE_DRILL_GOLD',()=>{
 if(stock(w,'STR_FUEGO_ANOMALY')>0)return true;
 const r=manufacture.STR_USE_DRILL_GOLD;
 assert.deepEqual(r.requiredItems,{STR_TINY_DRILL:1,STR_MENACING_HULL:1});
 assert.deepEqual(r.producedItems,{STR_FUEGO_ANOMALY:1});
 assert.equal(r.space,70);assert.equal(r.time,1);
 if(!r.requires.every(id=>active(w,id)))return false;
 return apply({type:'manufacture',recipe:'STR_USE_DRILL_GOLD',item:'STR_FUEGO_ANOMALY',count:1},'gold manufacture (capacity/time conditional)',true)&&stock(w,'STR_FUEGO_ANOMALY')===1;
});
goal('STR_FUEGO_ANOMALY',()=>lab('STR_FUEGO_ANOMALY'));
goal('STR_ANOMALY_DEP',()=>event('STR_FUEGO_ANOMALY_TENSION_EVENT','STR_ANOMALY_DEP'));
goal('STR_ANOMALY_DEP2',()=>event('STR_FUEGO_ANOMALY_EVENT','STR_ANOMALY_DEP2'));
goal('STR_CODEX_GOLD',()=>lab('STR_CODEX_GOLD','STR_SHADOW_PLOT'));
goal('STR_GODS_E1',()=>{
 if(active(w,'STR_GODS_E1'))return true;
 if(!active(w,'STR_SHADOW_PLOT')||!active(w,'STR_CODEX_GOLD'))return false;
 return apply({type:'repeatResearch',id:'STR_CODEX_GOLD',assumeAvailability:true},'codex repeat for gods E1',true)&&resolve('STR_GODS_E1','codex free gods E1')&&active(w,'STR_GODS_E1');
});
const earlyCount=actions.length;
const early={research:[...w.researched].sort(),disabled:[...w.disabled].sort(),stock:{...w.items},month:w.month};
const t=data.transformations.find(x=>x.id==='STR_HERO_GOLD_TRAINING');
assert.equal(t.cost,0);assert.deepEqual(t.requiredItems,{STR_CRACK:36,STR_GLAMOUR:36});
assert.equal(t.requiredMinStats.tu,90);assert.equal(t.recoveryTime,23);
const member=w.soldiers.find(x=>x.id==='origin'),v=careerStatVectors(member,data);
const sum=Object.values(v.permanentStats).reduce((a,b)=>a+b,0);
const route={version:167,mode:'independent-embrace-early-gold',parentVersion:165,parentActionHash:base.actionHash,
 sourceFingerprint:source,conditionalModel:true,gameCertified:false,actionCount:actions.length,
 actionHash:sha(JSON.stringify(actions)),actions,permanentStats:v.permanentStats,raw:v.raw,finalSum:sum,
 completedResearch:early.research,disabledResearch:early.disabled,autoZeroPolicy:'actions 0-27 preserve original strict mode; all subsequent actions use existing conditional auto-zero queue'};
const report={version:167,sourceFingerprint:source,sourceFiles:files,
 baseline:{actionHash:base.actionHash,finalSum:base.finalSum,permanentStats:base.permanentStats,preserved:true},
 prefixCount,earlyCount,branch:'STR_EMBRACE_THE_POWER',goals,trace,failures,skipped,replacements,
 final:{...early,permanentStats:v.permanentStats,raw:v.raw,finalSum:sum,actionHash:route.actionHash},
 heroGold:{cost:t.cost,requiredItems:t.requiredItems,requiredMinStats:t.requiredMinStats,recoveryTime:t.recoveryTime,
 bonus:t.fixedEffectiveDelta,missingResearch:research.STR_HERO_GOLD_TRAINING.dependencies.filter(k=>!active(w,k)),
 transformed:member.state.history.has(t.id)},conditionalModel:true,gameCertified:false,
 scope:'independent early branch; no late V165 state injected; manufacture capacity/timing, event delivery and auto-zero queue conditional'};
fs.mkdirSync(out,{recursive:true});
const write=(n,x)=>fs.writeFileSync(path.join(out,n),JSON.stringify(x,null,2)+'\n',{flag:'wx'});
write('v167-early-gold-route.json',route);write('v167-production-report.json',report);
write('v167-monthly-research-ledger.json',ledger.report(w));
console.log(JSON.stringify({version:167,goals,actionCount:route.actionCount,actionHash:route.actionHash,
 research:early.research.length,month:w.month,stock:Object.fromEntries(['STR_TINY_DRILL','STR_MENACING_HULL','STR_FUEGO_ANOMALY','STR_CODEX_GOLD','STR_GOLD_BAR','STR_BIG_ROCK'].map(k=>[k,stock(w,k)])),
 heroGold:report.heroGold,failures,files:fs.readdirSync(out)}));
