// V181: add four independently replayed recruit-and-training profiles to V180.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {restoreV180} from './build-overcap-hybrid-rank3-wave-v1.mjs';
import {createProfileTraining} from './atlas-overcap-forward-profile-training-v1.mjs';
import {data,rp,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {monthly,repeatCash,settle,lock} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
import {createGrowthReplay} from './population-growth-replay-core.mjs';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
import {STAT_KEYS} from '../public/soldiers/modern/eligibility.js';
const PRIOR='tools/data/overcap-hybrid-rank3-v1-aced4bfdb6ae639bd85b.json.gz';
const UI='public/data/soldier-forward-trait-progress-v180.json';
const BULK='tools/data/overcap-forward-bulk-normalization-v3-f332fe05e2e4b74e9eff.json.gz';
const LAMIA='direct:STR_SOLDIER_LAMIA',LOKNAR='direct:STR_SOLDIER_LOKNAR',PEASANT='direct:STR_SOLDIER_PEASANT',HIVER='manufacture:STR_HYBRID_HIVER_RECRUITMENT',LONER='manufacture:STR_HYBRID_LONER_RECRUITMENT';
const BASIC='STR_BASIC_FIREARMS_TRAINING',ATTN='STR_PERSONAL_ATTENTION',GLAD='STR_GLADIATOR_TRAINING',MILITIA='STR_MILITIA_TRAINING',CULTURE='STR_PERSON_OF_CULTURE_TRAINING',PSYCH='STR_PSYCHONAUT_TRAINING',CHAPLAIN='STR_CHAPLAIN_TRAINING',WEED='STR_SECTOWEED',CASH='STR_MAXIMUM_EXPLOITATION';
const arr=x=>Array.isArray(x)?x:[],active=(s,k)=>s.world.researched.has(k)&&!s.world.disabled.has(k),qty=(w,k)=>Number(w.items[k]||0),hash=s=>exactStateHash(s.world),fileSha=p=>sha(fs.readFileSync(p));
function source(){
 const root=process.env.XPZ_RULESET_DIR||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',y=createRequire(import.meta.url)(process.env.XPZ_YAML_MODULE||'D:/xpiratez-data-atlas/node_modules/js-yaml'),sourceFiles={};
 function load(file){const bytes=fs.readFileSync(root+'/'+file);sourceFiles[file]=sha(bytes);assert.equal(sourceFiles[file],data.meta.source.rules.find(x=>x.file===file)?.sha256);return y.load(bytes.toString('utf8'),{json:true});}
 const p=load('Piratez.rul'),t=load('Piratez_Transformations.rul'),b=load('Piratez_Bonuses.rul'),e=load('Piratez_Events.rul');
 const pick=(rows,id,key)=>{const x=rows.find(x=>x[key]===id);assert(x,key+'/'+id);return x;};
 const profileIds=[LAMIA,LOKNAR,PEASANT,HIVER,LONER];
 const profiles=profileIds.map(id=>{const profile=data.profiles.find(x=>x.id===id);assert(profile);const originRow=data.originRows.find(x=>x.id===id&&x.kind==='SOURCE_SPAWN');assert(originRow);const soldier=pick(p.soldiers,profile.soldierType,'type');const recipe=profile.sourceType==='manufacture'?pick(p.manufacture,profile.sourceId,'name'):null;
  if(recipe){assert.equal(profile.cost,recipe.cost);assert.deepEqual(profile.requires,arr(recipe.requires));assert.deepEqual(profile.acquisitionRequiredItems,recipe.requiredItems||{});}
  else{assert.equal(profile.cost,soldier.costBuy);assert.deepEqual(profile.requires,arr(soldier.requires));assert.deepEqual(profile.initialStatsBeforeTraits.min,soldier.minStats);assert.equal(profile.time,soldier.transferTime);}
  return {id,sourceType:profile.sourceType,soldierType:profile.soldierType,originRow,soldier,recipe};});
 const transforms=[BASIC,ATTN,GLAD,MILITIA,CULTURE,PSYCH,CHAPLAIN].map(id=>pick(t.soldierTransformation,id,'name'));
 const bonuses=[pick(b.soldierBonuses,'STR_HIVER_TRAIT','name')];
 const researchIds=[...new Set([ 'STR_LAMIA_RECRUITMENT','STR_LOKNAR_RECRUITMENT','STR_RECRUIT_PEASANTS','STR_HYBRID_PATH','STR_CONTACT_RETICULANS',BASIC,ATTN,GLAD,'STR_PEASANT_MILITIA',CULTURE,PSYCH,CHAPLAIN])];
 const research=researchIds.map(id=>pick(p.research,id,'name'));
 const weed=pick(p.items,WEED,'type'),cashEvent=pick(e.events,CASH,'name'),cashScript=pick(e.eventScripts,'STR_CAPTAIN_JACKDUMB_EVENTS_1','type');
 assert.equal(weed.costBuy,data.itemSupply[WEED].buyCost);assert.deepEqual(weed.requiresBuy,data.itemSupply[WEED].buyRequires);
 assert.equal(cashEvent.funds,500000);assert.equal(cashEvent.points,-150);assert.equal(cashScript.eventWeights['0'][CASH],100);
 const source={schema:'ATLAS_OVERCAP_PROFILE_TRAINING_SOURCE_V1',sourceMetadataSha256:data.meta.source.metadataSha256,sourceFiles,profiles,transformations:transforms,bonuses,items:{[WEED]:weed},research,cashEvent,cashScript,engineArchiveSha256:lock.archiveSha256};
 return source;
}
function snap(s){return {stateHash:hash(s),month:s.world.month,difficulty:s.world.difficulty,balance:s.world.funds,income:s.income,procurement:s.procurement,careerSpend:s.careerSpend,stock:{...s.world.items},functions:[...s.world.baseFunctions].sort(),soldiers:s.world.soldiers.map(x=>({id:x.id,type:x.state.soldierType,rank:x.state.rank,status:x.state.status})).sort((a,b)=>a.id.localeCompare(b.id))};}
function build(){
 const proof=source(),proofSha256=sha(JSON.stringify(proof)),growth=createGrowthReplay(data),ad=createProfileTraining(data,rp,growth,proof,proofSha256),seed=restoreV180(PRIOR).s,ui=read(UI),bulk=read(BULK);
 assert.equal(ui.branches.find(x=>x.id==='culture').stateHash,hash(seed));
 const startAction=seed.actions.length, startTrace=seed.trace.length;
 function make(id,soldier,training,{cashEvent=false,purchase=null,blocked=[]}={}){
  let s=seed;const initialHash=hash(seed);
  if(cashEvent){
   s=monthly.advance(s);const opt=repeatCash.options(s).find(x=>x.action.script===proof.cashScript.type);assert(opt,'Maximum Exploitation event unavailable');
   s=settle(repeatCash.apply(s,opt.action));
  }
  if(purchase){const item=data.itemSupply[purchase.item],unit=item.buyCost;const action={type:'sourceProfileMaterialPurchase',item:purchase.item,count:purchase.count,unitCost:unit,totalCost:unit*purchase.count};s=ad.purchase(s,action);}
  const recruited=ad.recruit(s,{type:'recruit',profile:id,soldier,band:'min'});s=recruited;
  for(const transform of training)s=ad.transform(s,{type:'transform',soldier,transform});
  const profile=data.profiles.find(x=>x.id===id),soldierState=s.world.soldiers.find(x=>x.id===soldier),stats=ad.finish(s,soldier);
  const blockedRows=ad.blockers(s,soldier,blocked);
  return {id:soldier,label:profile.soldierKoName||profile.soldierType,profileId:id,sourceType:profile.sourceType,soldierType:profile.soldierType,rank:soldierState.state.rank,monthlySalary:profile.salary??null,acquisitionCost:profile.cost,transferTimeHours:profile.time??null,initialStats:profile.initialStatsBeforeTraits.min,effectiveInitialStats:profile.effectiveStats.min,trainingApplied:training,trainingBlocked:blockedRows,statKeys:STAT_KEYS,raw:stats.raw,bonus:stats.bonus,effective:stats.vector,capRaw:stats.capRaw,capEffective:stats.capVector,finalBalance:s.world.funds,month:s.world.month,income:s.income,procurement:s.procurement,careerSpend:s.careerSpend,materialPurchase:purchase?{...purchase,totalCost:data.itemSupply[purchase.item].buyCost*purchase.count}:null,cashEvent:cashEvent?{event:CASH,script:proof.cashScript.type,funds:proof.cashEvent.funds,points:proof.cashEvent.points,executionOdds:proof.cashScript.executionOdds,conditional:true}:null,stateHash:hash(s),seedHash:initialHash,actionCount:s.actions.length-startAction,actions:s.actions.slice(startAction),trace:s.trace.slice(startTrace),finalAdmission:false,actualGameCertified:false};
 }
 const routes=[
  make(LAMIA,'v181-lamia',[BASIC,ATTN,GLAD],{blocked:[CHAPLAIN,CULTURE]}),
  make(LOKNAR,'v181-loknar',[BASIC,ATTN],{blocked:[GLAD,CULTURE,'STR_MAGICIENNE_TRAINING','STR_CENOBITE_TRAINING','STR_GUN_KATA_TRAINING','STR_ART_OF_TROUNCING']}),
  make(PEASANT,'v181-peasant',[BASIC,ATTN],{blocked:[GLAD,MILITIA,CHAPLAIN,CULTURE,'STR_BATTLE_FORM_AUGMENTATION','STR_NIGHTSHADE_AUGMENTATION']}),
  make(HIVER,'v181-hiver',[BASIC,ATTN,CULTURE,PSYCH],{cashEvent:true,purchase:{item:WEED,count:100},blocked:[GLAD,CHAPLAIN]})
 ];
 const alternatives=[LONER,HIVER].map(id=>{const p=data.profiles.find(x=>x.id===id);return {profileId:id,soldierType:p.soldierType,psiSkill:p.effectiveStats.min.psiSkill,psychonautMinimum:data.transformations.find(x=>x.id===PSYCH).requiredMinStats.psiSkill,psychonautEligible:p.effectiveStats.min.psiSkill>=data.transformations.find(x=>x.id===PSYCH).requiredMinStats.psiSkill,reason:p.effectiveStats.min.psiSkill>=21?'기준 충족':'사회 적응 장애 특성으로 최소 사이오닉 기술 21 미달'};});
 assert.equal(routes.length,4);assert.equal(routes.reduce((n,r)=>n+r.trainingApplied.length,0),11);assert(routes.find(x=>x.id==='v181-hiver').trainingApplied.includes(PSYCH));assert(routes.find(x=>x.id==='v181-hiver').finalBalance>0);
 function replay(route){let s=seed;for(const a of route.actions){if(a.type==='sourceMonthlyBoundary')s=monthly.advance(s,a);else if(a.type==='sourceMonthlyFixedReward'){s=settle(repeatCash.apply(s,a));}else if(a.type==='sourceProfileMaterialPurchase')s=ad.purchase(s,a);else if(a.type==='recruit')s=ad.recruit(s,a);else if(a.type==='transform')s=ad.transform(s,a);else if(a.type==='sourceResearchDelivery'){}else if(['research','repeatResearch','freeResearch'].includes(a.type))s=rp.research(s,a);else throw Error('Unsupported profile action '+a.type);}assert.equal(hash(s),route.stateHash);return s;}
 for(const r of routes)replay(r);
 const summary={preservedGoals:bulk.goals.length,preservedGroups:bulk.groups.length,independentRecruitmentProfiles:routes.length,newSoldiers:routes.length,trainingApplications:routes.reduce((n,r)=>n+r.trainingApplied.length,0),profiles:{lamia:routes.find(x=>x.id==='v181-lamia').trainingApplied.length,loknar:routes.find(x=>x.id==='v181-loknar').trainingApplied.length,peasant:routes.find(x=>x.id==='v181-peasant').trainingApplied.length,hiver:routes.find(x=>x.id==='v181-hiver').trainingApplied.length},hiverPsychonaut:true,hiverEffectivePsiSkill:routes.find(x=>x.id==='v181-hiver').effective[STAT_KEYS.indexOf('psiSkill')],lonerEffectivePsiSkill:alternatives[0].psiSkill,finalAdmission:0};
 const report={schema:'ATLAS_OVERCAP_HYBRID_PROFILE_TRAINING_V1',priorPath:PRIOR,priorSha256:fileSha(PRIOR),sourceMetadataSha256:data.meta.source.metadataSha256,engineArchiveSha256:lock.archiveSha256,proof,proofSha256,seed:snap(seed),routes,alternatives,summary,scope:'Four independent additional recruit profiles branched from the exact V180 research/economy checkpoint. Minimum source birth band is conditional; transfer/manufacture elapsed time, salary accrual, combat growth and native save execution are not simulated. No profile states are merged; original 184 goals and four branches remain unchanged.',actualGameCertified:false,finalAdmission:false};
 const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-hybrid-profile-training-v1-'+sha(bytes).slice(0,20)+'.json.gz';if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
 const profileTrainingRoutes=routes.map(({actions,trace,...x})=>({...x,finalAdmission:false}));
 ui.profileTrainingVersion=181;ui.profileTrainingRoutes=profileTrainingRoutes;ui.profileTrainingAlternatives=alternatives;ui.profileTrainingSource=out;ui.profileTrainingSourceSha256=sha(bytes);ui.previousProducer=ui.producer;ui.producer=out;ui.producerSha256=sha(bytes);
 assert.deepEqual(ui.goals,read(UI).goals);assert.deepEqual(ui.groups,read(UI).groups);assert.deepEqual(ui.branches,read(UI).branches);assert.equal(ui.profileTrainingRoutes.length,4);
 const output='public/data/soldier-forward-trait-progress-v181.json',uiBytes=JSON.stringify(ui)+'\n';if(fs.existsSync(output))assert.equal(fs.readFileSync(output,'utf8'),uiBytes,'Existing V181 differs');else fs.writeFileSync(output,uiBytes,{flag:'wx'});
 console.log(JSON.stringify({out,output,summary,routes:routes.map(r=>({id:r.id,label:r.label,training:r.trainingApplied,blocked:r.trainingBlocked,balance:r.finalBalance,month:r.month,stats:r.effective,cap:r.capEffective,hash:r.stateHash})),alternatives,stateHash:hash(seed)}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build();
