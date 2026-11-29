// V159: GDX duel and laboratory continuation from immutable V158 run2.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {gzipSync,gunzipSync} from 'node:zlib';
import {continueGdxHouse} from './campaign-forward-gdx-house-v160.mjs';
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
const gdxSupply=createGdxHouseSupply(data,snapshot,{items,units,armors,alienRaces,terrains,mapScripts,alienMissions,alienDeployments,missionScripts,crafts,startingConditions,files},gdxDuel);
// Replay the actual V156 extension; do not merge research flags.
const base=read(path.resolve(req('baseline')));
assert.equal(base.version,159);assert.equal(base.sourceFingerprint,source);
assert.equal(base.actionCount,base.actions.length);assert.equal(base.actionCount,941);assert.equal(base.actionHash,'1becc722140a0d24c0acfe7a88db30012d4cd6d3c3c35d3e1b7c1673f2c28fec');
assert.equal(base.actionHash,sha(JSON.stringify(base.actions)));
assert.equal(base.finalSum,1395);assert.equal(base.permanentStats.tu,99);
assert(!fs.existsSync(out),'output exists; choose a fresh --out path');
function stats(w){const m=w.soldiers.find(s=>s.id==='origin'&&s.state.exactStats&&!s.state.retired);assert(m,'exact origin missing');return careerStatVectors(m,data);}
function apply(w,a){
 if(['externalInputs','campaignContext'].includes(a.type))return {ok:false,reason:'external state forbidden'};
 if(['research','repeatResearch'].includes(a.type)){
  const v=labVerdict(w,a.id,data,{repeat:a.type==='repeatResearch'});if(!v.ok)return {ok:false,reason:v.reason};
 }
 try{return gdxSupply.apply(structuredClone(w),a,data);}catch(e){return {ok:false,reason:String(e.message||e)};}
}
let w=campaignStartWorld(data,snapshot);
const fork=opts.fork==='knight',replayed=[],omitted=[],replacements=[];
for(const [i,a] of base.actions.entries()){
 if(fork&&a.type==='research'&&a.id==='STR_TEC_081'){omitted.push({index:i,action:a,reason:'preserve mutually exclusive STR_GDX_066'});continue;}
 if(fork&&i===516&&a.type==='repeatResearch'&&a.id==='STR_SOCIALIZING'&&base.actions[i+1]?.research==='STR_TEC_174'){omitted.push({index:i,action:a,reason:'paired free award unavailable without TEC_081'});continue;}
 if(fork&&i===517&&a.type==='freeResearch'&&a.research==='STR_TEC_174'){omitted.push({index:i,action:a,reason:'paired repeat removed'});continue;}
 if(fork&&((i===621&&a.id==='STR_TEC_175')||(i===622&&a.id==='STR_DREAMLINK_TRAINING')||(i===624&&a.type==='transform'&&a.transform==='STR_DREAMLINK_TRAINING'))){omitted.push({index:i,action:a,reason:'Dreamlink requires TEC_174 from mutually exclusive TEC_081 path'});continue;}
 let r=apply(w,a),used=a;
 if(fork&&!r.ok&&a.item&&Number.isSafeInteger(a.minimum)&&a.minimum>0){
  if((w.items[a.item]||0)>=a.minimum){omitted.push({index:i,action:a,reason:'stock already meets original minimum'});continue;}
  const fresh=gdxSupply.action(w,a.item,a.minimum);
  if(fresh){const rr=apply(w,fresh);if(rr.ok){replacements.push({index:i,original:a,replacement:fresh,reason:r.reason});r=rr;used=fresh;}}
 }
 assert(r.ok,'V159 replay '+i+': '+r.reason);w=r.world;replayed.push(used);
}
assert.equal(omitted.filter(x=>x.reason!=='stock already meets original minimum').length,fork?6:0);assert.equal(w.disabled.has('STR_GDX_066'),!fork);
if(!fork){assert.deepEqual(stats(w).permanentStats,base.permanentStats);assert.deepEqual(stats(w).raw,base.raw);}
assert.deepEqual([...w.soldiers.find(s=>s.id==='origin').state.history].sort(),[...base.history].filter(([id])=>!fork||id!=='STR_DREAMLINK_TRAINING').sort());
const forkStats=stats(w);
const before={research:[...w.researched].sort(),disabled:[...w.disabled].sort(),functions:[...w.baseFunctions].sort(),month:w.month,mealStock:w.items.STR_ETHEREAL_MEAL||0};
if(!fork)assert.equal(before.research.length,883);assert.equal(before.mealStock,3);assert(w.baseFunctions.has('BIO'));
const result=continueGdxHouse({world:w,supply:gdxSupply,data,raw:{research,items,facilities,manufacture,alienDeployments,missionScripts},apply,stats,labVerdict,facilityMaterials,purchaseVerdict,maxCalls:Number(opts['max-calls']||900)});
const {actions:extension,report}=result,actions=[...replayed,...extension];
const route={version:160,mode:'focused-gdx-house',sourceFingerprint:source,priorGraphSha256:base.priorGraphSha256,parentActionHash:base.actionHash,conditionalModel:true,gameCertified:false,complete:report.transformed,actionCount:actions.length,actionHash:sha(JSON.stringify(actions)),extensionCount:extension.length,fork,omittedParentActions:omitted,replacedParentActions:replacements,finalSum:report.finalSum,permanentStats:report.final.permanentStats,raw:report.final.raw,history:report.history,actions};
const baselineRoute={...base,version:160,mode:'preserved-v159-control',complete:false,extensionCount:0,parentActionHash:base.actionHash};
const better=route.finalSum>base.finalSum||route.finalSum===base.finalSum&&route.permanentStats.tu>=base.permanentStats.tu;
const best=better?route:baselineRoute;
const record={version:160,mode:'focused-nephilim',sourceFingerprint:source,sourceFiles:files,...report,fork,forkStats,omittedParentActions:omitted,replacedParentActions:replacements,baseline:{actionCount:base.actionCount,actionHash:base.actionHash,raw:base.raw,permanentStats:base.permanentStats,...before},newResearch:report.completedResearch.filter(k=>!before.research.includes(k)),extensionCount:extension.length,extensionHash:sha(JSON.stringify(extension)),fullActionHash:route.actionHash,best:{mode:best.mode,finalSum:best.finalSum,tu:best.permanentStats.tu,actionHash:best.actionHash},gameCertified:false,registered:false};
fs.mkdirSync(out,{recursive:true});
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
write('v160-production-report.json',record);
write('v160-best-route.json',best);
write('v160-training-routes.json',{version:160,sourceFingerprint:source,conditionalModel:true,gameCertified:false,routes:[baselineRoute,route]});
write('v160-extension-route.json',route);
console.log(JSON.stringify({version:160,transformed:report.transformed,baseline:base.finalSum,final:route.finalSum,tu:route.permanentStats.tu,delta:report.delta,extensionCount:extension.length,actionCount:actions.length,fork,omittedParentActions:omitted,baselineResearch:before.research.length,completedResearch:report.completedResearch.length,newResearch:record.newResearch,goals:report.goals,missing:report.missing,blocked:report.blocked.slice(-15),rejected:report.rejected.slice(-5),calls:report.calls,files:fs.readdirSync(out).map(n=>[n,fs.statSync(path.join(out,n)).size])}));
