// V183: extend V182 Lamia and Peasant with paid support recruits and chaplain training.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {restoreV182} from './build-overcap-profile-gate-growth-v1.mjs';
import {createProfilePromotion,CHAPLAIN,SUPPORT} from './atlas-overcap-forward-profile-promotion-v1.mjs';
import {data,rp,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {lock} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
import {STAT_KEYS} from '../public/soldiers/modern/eligibility.js';
const PRIOR='tools/data/overcap-profile-gate-growth-v1-51576450845869a50318.json.gz';
const UI='public/data/soldier-forward-trait-progress-v182.json',OUT='public/data/soldier-forward-trait-progress-v183.json';
const hash=s=>exactStateHash(s.world),fileSha=p=>sha(fs.readFileSync(p));
const sourceRoot=process.env.XPZ_RULESET_DIR||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const engineDir='tools/headless-simulator/native/';
function source(){
 const y=createRequire(import.meta.url)(process.env.XPZ_YAML_MODULE||'D:/xpiratez-data-atlas/node_modules/js-yaml'),sourceFiles={};
 function load(n){const b=fs.readFileSync(sourceRoot+'/'+n);sourceFiles[n]=sha(b);assert.equal(sourceFiles[n],data.meta.source.rules.find(x=>x.file===n)?.sha256);return y.load(b.toString('utf8'),{json:true});}
 const p=load('Piratez.rul'),t=load('Piratez_Transformations.rul'),b=load('Piratez_Bonuses.rul');
 const soldiersPerRank={2:p.soldiersPerSergeant,3:p.soldiersPerCaptain,4:p.soldiersPerColonel,5:p.soldiersPerCommander};
 assert.deepEqual(soldiersPerRank,{2:5,3:16,4:33,5:69});
 const archive=engineDir+lock.archive;assert.equal(fileSha(archive),lock.archiveSha256);
 const engineFiles={};
 function cpp(path){const bytes=execFileSync('tar',['-xOf',archive,'./src/'+path],{maxBuffer:16*1024*1024});engineFiles[path]=sha(bytes);return bytes.toString('utf8');}
 const save=cpp('Savegame/SavedGame.cpp'),battle=cpp('Savegame/BattleUnit.cpp'),counts=cpp('Savegame/RankCount.cpp'),soldier=cpp('Savegame/Soldier.cpp'),deb=cpp('Battlescape/DebriefingState.cpp'),mod=cpp('Mod/Mod.cpp');
 const checks={
  allActiveRoster:save.includes('SavedGame::getAllActiveSoldiers()')&&save.includes('TRANSFER_SOLDIER'),
  allowedRoster:counts.includes('getAllowPromotion()')&&counts.includes('_totalSoldiers++'),
  rookieXp:battle.includes('if (hasGainedAnyExperience())')&&battle.includes('if (s->getRank() == RANK_ROOKIE)')&&battle.includes('s->promoteRank();')&&battle.includes('_exp.firing'),
  firingZeroRng:battle.includes('else if (exp > 0)  return RNG::generate(0, 1);'),
  secondaryZeroRng:battle.includes('RNG::generate(0, v/10 + 2)')&&battle.includes('RNG::generate(0, v/15 + 2)'),
  psiStrengthGrowthBranch:battle.includes('if (_exp.psiStrength && stats->psiStrength < caps.psiStrength)'),
  higherQuota:save.includes('while ((totalSoldiers / mod->getSoldiersPerRank(rank)) > rankCounts[rank])')&&save.includes('RANK_COLONEL, RANK_CAPTAIN, RANK_SERGEANT'),
  candidate:save.includes('score > highestScore')&&save.includes('!Options::fieldPromotions')&&save.includes('rank >= (int)rankStrings.size() - 1'),
  scoreFormula:save.includes('2 * s->health + 2 * s->stamina + 4 * s->reactions + 4 * s->bravery')&&save.includes('3*( s->tu + 2*( s->firing ) )')&&save.includes('s->melee + s->throwing + s->strength')&&save.includes('s->psiStrength + 2 * s->psiSkill')&&save.includes('10 * ( soldier->getMissions() + soldier->getKills() )'),
  promotionLimit:soldier.includes('if (!_rules->getAllowPromotion())')&&soldier.includes('_rank = (SoldierRank)((int)_rank + 1)'),
  debriefAutomatic:deb.includes('if (Options::oxceAutomaticPromotions)')&&deb.includes('handlePromotions(participants')&&deb.includes('Options::fieldPromotions && !bu->hasGainedAnyExperience()'),
  rankOverride:mod.includes('reader.tryRead("soldiersPerSergeant"')
 };
 checks.all=Object.values(checks).every(Boolean);assert(checks.all,JSON.stringify(checks));
 const bodies=['STR_SOLDIER_S','STR_SOLDIER_PEASANT','STR_SOLDIER_LAMIA'].map(id=>{const x=p.soldiers.find(r=>r.type===id);assert(x);return {type:x.type,allowPromotion:x.allowPromotion??true,rankStrings:x.rankStrings,costBuy:x.costBuy??0,costSalary:x.costSalary??0,costSalarySergeant:x.costSalarySergeant??null,transferTime:x.transferTime??null};});
 const chaplain=t.soldierTransformation.find(r=>r.name===CHAPLAIN),bonus=b.soldierBonuses.find(r=>r.name==='STR_CHAPLAIN');assert(chaplain&&bonus);
 assert.equal(chaplain.minRank,2);assert.equal(chaplain.cost,10000);assert.equal(chaplain.recoveryTime,15);assert.deepEqual(chaplain.flatOverallStatChange,{bravery:10});assert.deepEqual(bonus.stats,{tu:3,stamina:3,health:3});
 return {schema:'ATLAS_OVERCAP_PROFILE_PROMOTION_SOURCE_V1',sourceMetadataSha256:data.meta.source.metadataSha256,sourceFiles,engineArchiveSha256:lock.archiveSha256,engineFiles,engineChecks:checks,soldiersPerRank,bodies,chaplain,bonus,installedExecutableMatchVerified:lock.exactInstalledExecutableMatchVerified};
}
function context(priorPath,proof,proofSha256){
 assert.equal(proofSha256,sha(JSON.stringify(proof)));
 assert.equal(proof.engineArchiveSha256,lock.archiveSha256);
 const promotion=createProfilePromotion(data,rp,proof,proofSha256);
 function restore(parent){return restoreV182(priorPath,parent);}
 function replay(seed,actions,ad){
  let s=seed;const start=s.actions.length;
  for(const a of actions){
   if(a.type==='recruit')s=ad.recruit(s,a);
   else if(a.type==='conditionalProfileDebriefPromotion')s=promotion.apply(s,a);
   else if(a.type==='transform')s=ad.transform(s,a);
   else throw Error('Unsupported promotion wave action '+a.type);
  }
  assert.deepEqual(s.actions.slice(start),actions);assert(rp.settled(s));return s;
 }
 return {promotion,restore,replay};
}
export function restoreV183(path,id){
 const r=read(path);assert.equal(r.schema,'ATLAS_OVERCAP_PROFILE_PROMOTION_V1');assert.equal(r.priorSha256,fileSha(r.priorPath));
 const c=context(r.priorPath,r.proof,r.proofSha256),route=r.routes.find(x=>x.id===id);assert(route);
 const p=c.restore(route.parentRoute),s=c.replay(p.s,route.actions,p.context.ad);assert.equal(hash(p.s),route.seedHash);assert.equal(hash(s),route.stateHash);
 assert.deepEqual(p.context.ad.finish(s,route.soldier).vector,route.effective);
 return {s,route,context:c,ad:p.context.ad};
}
function build(){
 const proof=source(),proofSha256=sha(JSON.stringify(proof)),c=context(PRIOR,proof,proofSha256),ui=read(UI),routes=[];
 assert.equal(ui.profileGrowthSourceSha256,fileSha(PRIOR));
 for(const parent of ['v182-lamia','v182-peasant']){
  const restored=c.restore(parent),seed=restored.s,ad=restored.context.ad,r=restored.route,target=r.soldier;
  assert.equal(hash(seed),r.stateHash);assert.equal(seed.world.soldiers.length,2);
  const initial=ad.finish(seed,target),start=seed.actions.length,t=seed.trace.length;
  let s=seed;const support=[];
  for(let i=1;i<=3;i++){
   const soldier=parent.replace('v182','v183')+'-support-'+i;
   s=ad.recruit(s,{type:'recruit',profile:SUPPORT,soldier,band:'min'});support.push(soldier);
  }
  assert.equal(seed.world.funds-s.world.funds,15000);const a=c.promotion.plan(s,target);
  s=c.promotion.apply(s,a);
  const promoted=ad.finish(s,target);assert.deepEqual(promoted,initial,'Promotion only scenario must not award raw stats');
  const beforeTraining=s;s=ad.transform(s,{type:'transform',soldier:target,transform:CHAPLAIN});
  const f=ad.finish(s,target),m=s.world.soldiers.find(x=>x.id===target),actions=s.actions.slice(start);
  assert.equal(m.state.rank,2);assert.equal(beforeTraining.world.funds-s.world.funds,10000);
  const check=c.replay(seed,actions,ad);assert.equal(hash(s),hash(check));assert.deepEqual(ad.finish(check,target),f);
  const salary=c.promotion.salary(s),remaining=ad.blockers(s,target,r.trainingBlocked.map(b=>b.transform));
  routes.push({id:parent.replace('v182','v183'),parentRoute:parent,soldier:target,label:r.label,profileId:r.profileId,soldierType:f.body,rankBefore:r.rank,rank:m.state.rank,statKeys:STAT_KEYS,seedHash:hash(seed),stateHash:hash(s),month:s.world.month,initialBalance:seed.world.funds,finalBalance:s.world.funds,supportRecruitIds:support,supportCost:15000,trainingCost:10000,careerSpendDelta:s.careerSpend-seed.careerSpend,promotion:a,trainingApplied:[...r.trainingApplied,CHAPLAIN],newTraining:[CHAPLAIN],rawBefore:initial.raw,effectiveBefore:initial.vector,raw:f.raw,bonus:f.bonus,effective:f.vector,effectiveDelta:f.vector.map((x,i)=>x-initial.vector[i]),capRaw:f.capRaw,capEffective:f.capVector,trainingBlocked:remaining,salary,monthlyPayrollShortfall:Math.max(0,salary.monthlyTotal-s.world.funds),supportTransferHours:48,trainingRecoveryDays:proof.chaplain.recoveryTime,actions,trace:s.trace.slice(t),actualGameCertified:false,finalAdmission:false});
 }
 const summary={preservedGoals:ui.preservedGoals,preservedGroups:ui.groups.length,preservedBranches:ui.branches.length,preservedProfileRoutes:ui.profileTrainingRoutes.length,preservedGrowthRoutes:ui.profileGrowthRoutes.length,extendedProfiles:routes.length,conditionalPromotions:routes.length,paidSupportRecruits:routes.reduce((n,r)=>n+r.supportRecruitIds.length,0),newTraining:routes.length,sergeantQuota:proof.soldiersPerRank[2],finalAdmission:0};
 const report={schema:'ATLAS_OVERCAP_PROFILE_PROMOTION_V1',priorPath:PRIOR,priorSha256:fileSha(PRIOR),sourceMetadataSha256:proof.sourceMetadataSha256,engineArchiveSha256:proof.engineArchiveSha256,proof,proofSha256,routes,summary,scope:'Two independent five-soldier modeled rosters. Recruitment and training costs consumed. Conditional one-debrief rank transitions with explicit XP and RNG assumptions; no battle, actual promotion, mission diary, full roster, pay-cycle, or elapsed-time certification. Prior V182 growth remains conditional.',actualGameCertified:false,finalAdmission:false};
 const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-profile-promotion-v1-'+sha(bytes).slice(0,20)+'.json.gz';
 if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
 ui.profilePromotionVersion=183;ui.profilePromotionSource=out;ui.profilePromotionSourceSha256=sha(bytes);ui.profilePromotionSummary=summary;ui.profilePromotionRoutes=routes.map(({actions,trace,...r})=>r);
 for(const k of ['goals','groups','branches','profileTrainingRoutes','profileGrowthRoutes'])assert.deepEqual(ui[k],read(UI)[k]);
 const uiBytes=JSON.stringify(ui)+'\n';if(fs.existsSync(OUT))assert.equal(fs.readFileSync(OUT,'utf8'),uiBytes,'Existing V183 differs');else fs.writeFileSync(OUT,uiBytes,{flag:'wx'});
 console.log(JSON.stringify({out,output:OUT,summary,routes:routes.map(r=>({id:r.id,before:r.effectiveBefore,after:r.effective,delta:r.effectiveDelta,balance:r.finalBalance,rank:r.rank,salary:r.salary,shortfall:r.monthlyPayrollShortfall,score:r.promotion.rawCandidateScore,hash:r.stateHash,remaining:r.trainingBlocked}))}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build();
