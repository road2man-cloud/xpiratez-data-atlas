// Exact partial post-mission stat growth from explicit BattleUnit EXP counters
// and selected native RNG outcomes. No blanket cap jump is used.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {produceForwardCareer} from './atlas-v53-career-engine.mjs';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {careerStatVectors} from '../public/soldiers/modern/campaign-start-career-actions-v1.js';
import {STAT_KEYS} from '../public/soldiers/modern/eligibility.js';
const ENGINE='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb';
const PROFILE='direct:STR_SOLDIER_NEKOMIMI',BODY='STR_SOLDIER_NEKOMIMI',TARGET='STR_SOLDIER_NEKOMIMI_H',H='STR_HERBALIST_TRAINING';
const EXP_KEYS=['bravery','reactions','firing','throwing','psiSkill','psiStrength','mana','melee'];
const PRIMARY=['reactions','firing','melee','throwing','psiSkill','psiStrength','mana'];
const SECONDARY=['tu','health','strength','stamina','mana'];
const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=x=>x instanceof Set?[...x].sort().map(canon):x instanceof Map?Object.fromEntries([...x.entries()].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,v])=>[k,canon(v)])):Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const digest=x=>sha(JSON.stringify(canon(x)));
const eq=(a,b)=>digest(a)===digest(b);
function fixedRoll(exp,primaryThrowing,secondaryZero=0){
 return {experience:Object.fromEntries(EXP_KEYS.map(k=>[k,k==='throwing'?exp:0])),
  rolls:{bravery:0,primary:Object.fromEntries(PRIMARY.map(k=>[k,k==='throwing'?primaryThrowing:0])),
   secondary:Object.fromEntries(SECONDARY.map(k=>[k,secondaryZero]))}};
}
export function buildMissionGrowthEvidence({data,game,repo,yaml,files}){
 if(sha(fs.readFileSync(path.join(repo,'tools/headless-simulator/native/oxce-source.tar.gz')))!==ENGINE)throw Error('mission-growth-engine-mismatch');
 const read=file=>{
  const bytes=fs.readFileSync(path.join(game,'user/mods/Piratez/Ruleset',file)),hash=sha(bytes);
  if(hash!==files[file]||hash!==data.meta.source.rules.find(x=>x.file===file)?.sha256)throw Error('mission-growth-source-mismatch:'+file);
  return yaml.load(bytes.toString('utf8'),{json:true})||{};
 };
 const globals=read('Piratez_Globals.rul'),armorBase=read('Piratez.rul'),armorVisual=read('Piratez_Armors.rul'),scripts=read('Yankes_Scripts.rul');
 const p=data.profiles.find(x=>x.id===PROFILE),armor=p?.armor||'';
 const soldier=(armorBase.soldiers||[]).find(x=>x.type===BODY),armorRule=(armorBase.armors||[]).find(x=>x.type===armor);
 const visual=(armorVisual.armors||[]).find(x=>x.type===armor);
 const scriptTag=(scripts.armors||[]).find(x=>x.type===armor);
 const percent=scriptTag?.tags?.ARMOR_GAINS_EXTRA_SECONDARY_STATS_PERCENT??0;
 const throwingExperienceWeapons=(armorBase.items||[]).filter(i=>i.battleType===1&&i.arcingShot===true&&!i.experienceTrainingMode).map(i=>i.type||i.name).sort();
 const expectedThrowingWeapons=['STR_BOW_PRIMITIVE','STR_BOW','STR_JAVELINS','STR_STICK_GRENADE','STR_MOLOTOV','STR_FLASK_ACID'];
 const indexedArmor=data.armorCatalog?.find(x=>x.id===armor);
 if(!soldier||!armorRule||!visual||!p||!indexedArmor||!Number.isSafeInteger(percent)||percent!==0||
    !expectedThrowingWeapons.every(id=>throwingExperienceWeapons.includes(id))||
    indexedArmor.extraSecondaryGrowthPercent!==0||globals.constants?.extendedExperienceAwardSystem!==true||
    globals.mana?.trainingPrimary!==true||globals.mana?.trainingSecondary!==true||
    armorRule.returnFromMissionUnit||armorRule.scripts?.returnFromMissionUnit||
    scriptTag?.scripts?.returnFromMissionUnit)
  throw Error('mission-growth-source-policy-mismatch');
 if(!eq(soldier.statCaps,data.soldiers.find(x=>x.id===BODY)?.statCaps)||
    !eq(soldier.trainingStatCaps,data.soldiers.find(x=>x.id===BODY)?.trainingStatCaps))throw Error('mission-growth-cap-source-mismatch');
 return {schema:'ATLAS_MISSION_GROWTH_EVIDENCE_V1',sourceFingerprint:data.meta.source.metadataSha256,
  engineArchiveSha256:ENGINE,profileId:PROFILE,body:BODY,armorId:armor,
  files:Object.fromEntries(['Piratez_Globals.rul','Piratez.rul','Piratez_Armors.rul','Yankes_Scripts.rul'].map(k=>[k,files[k]])),
  extendedExperienceAwardSystem:globals.constants.extendedExperienceAwardSystem,
  manaTrainingPrimary:globals.mana.trainingPrimary,manaTrainingSecondary:globals.mana.trainingSecondary,
  armorExtraSecondaryGrowthPercent:percent,statCaps:soldier.statCaps,
  throwingExperienceWeapons:expectedThrowingWeapons,
  experienceCounterSemantics:{throwing:'eligible hostile-target award units from default-mode arcing weapons; extended experience enabled',primary:'BattleUnit::improveStat: exp>10 => 2..6; >5 => 1..4; >2 => 1..3; >0 => 0..1',bravery:'if exp > RNG(0,10), +10',secondary:'if any experience, TU/health/strength RNG(0,floor(gap/10)+2), stamina RNG(0,floor(gap/15)+2), mana secondary likewise'},
  exclusions:['no armor extra-secondary tag for STR_NEKO_STS_UC','no native mission battle or RNG replay','no kill, mission-count, wound, recovery, calendar, salary or unrelated debrief effects']};
}
function profile(id,label,missions){
 return {id,label,missions:missions.map((x,i)=>({id:id+'-'+(i+1),...fixedRoll(...x)}))};
}
export function produceHerbalistPartialGrowth({data,snapshot,graph,graphFile,graphSha256,targetState,maxStates=30000}){
 if(!Number.isSafeInteger(maxStates)||maxStates<1||maxStates>80000)throw Error('partial-growth-state-budget-invalid');
 const node=graph.nodes.find(n=>n.id===targetState),e=data.campaignAssets?.missionGrowthEvidence,birth=data.campaignAssets?.directBirthEvidence;
 if(!node||!graph.herbalistReadyStates?.includes(targetState)||!e||e.sourceFingerprint!==snapshot.sourceFingerprint||
    !birth||birth.sourceFingerprint!==snapshot.sourceFingerprint)throw Error('partial-growth-ready-state-required');
 const p=data.profiles.find(x=>x.id===PROFILE),active=id=>node.completed.includes(id)&&!node.disabled.includes(id);
 const candidates=data.transformations.filter(t=>t.allowedSoldierTypes?.some(k=>k===BODY||k===TARGET)&&t.requires.every(active)&&(!t.producedSoldierType||t.producedSoldierType===TARGET)&&!t.createsClone&&!t.producedItem).sort((a,b)=>a.id.localeCompare(b.id));
 if(candidates.length!==5||!candidates.some(t=>t.id===H)||!p.requires.every(active))throw Error('partial-growth-training-scope-changed');
 const profiles=[
  profile('no-battle-growth','전투 성장 없음',[]),
  profile('two-mission-efficient','부분 성장 2회 · XP 11/+6, XP 6/+4',[[11,6],[6,4]]),
  profile('two-mission-balanced','부분 성장 2회 · XP 11/+5, XP 11/+5',[[11,5],[11,5]]),
  profile('three-mission','부분 성장 3회 · XP 6/+4, XP 3/+3, XP 3/+3 (총 12 XP)',[[6,4],[3,3],[3,3]])
 ];
 const cache=new Map(),baseline=produceForwardCareer({data,snapshot,graph,graphFile,graphSha256,targetState,profileId:PROFILE,trainingIds:[],includeUntrained:true,prefixCache:cache});
 const prefix=cache.get(JSON.stringify([graphSha256,targetState]));
 if(!prefix||digest(prefix.world)!==node.stateHash||baseline.prefixLength!==prefix.trace.length)throw Error('partial-growth-prefix-mismatch');
 const member=w=>w.soldiers.find(s=>s.id==='origin'),apply=(w,a)=>applyCampaignStartStep(w,a,data);
 const rows=[],failures=[],counters={},groups=[],groupMap=new Map();let visitedTotal=0;
 const bands=['min','mid','max'];
 for(const band of bands)for(const scenario of profiles){
  if(scenario.missions.length&&band!=='min')continue;
  const count=counters[band+'/'+scenario.id]={visited:0,duplicate:0,missionGrowth:0,trainingAttempts:0,trainingFailures:0,terminal:0};
  const birthStep=band==='min'?{type:'recruit',profile:PROFILE,soldier:'origin',band:'min'}:{type:'conditionalDirectBirth',profile:PROFILE,soldier:'origin',band,assumption:true};
  const born=apply(prefix.world,birthStep);
  if(!born.ok||!eq(member(born.world).state.currentStats,birth.vectors[band]))throw Error('partial-growth-birth-failed:'+band);
  const seen=new Set();
  function visit(w,ids,missionIndex,suffix,missionEvents,cost,days,receipt){
   const hash=digest(w),key=hash+'|'+missionIndex;
   if(seen.has(key)){count.duplicate++;return;}
   seen.add(key);count.visited++;visitedTotal++;
   if(visitedTotal>maxStates)throw Error('partial-growth-state-budget-exhausted:'+maxStates);
   const m=member(w),s=m.state;
   if(s.soldierType===TARGET&&ids.includes(H)){
    if(!receipt||Object.entries(receipt).some(([k,v])=>v.before-v.after!==v.required))throw Error('partial-growth-material-receipt-invalid');
    const vec=careerStatVectors(m,data),id='PG'+String(rows.length+1).padStart(5,'0');
    const row={id,birthBand:band,profile:scenario.id,profileLabel:scenario.label,body:s.soldierType,trainingIds:ids,missionCount:missionIndex,
     missionEvents,finalRank:s.rank,cost,recoveryDays:days,raw:vec.raw,bonus:vec.bonus,stats:vec.stats,
     materialReceipt:receipt,history:canon(s.history),suffix,finalStateHash:hash};
    const gkey=JSON.stringify([band,scenario.id,s.rank,missionIndex,cost,days,vec.raw,vec.bonus,vec.stats]);
    let g=groupMap.get(gkey);
    if(!g){g={id:'PGG'+String(groups.length+1).padStart(4,'0'),birthBand:band,profile:scenario.id,profileLabel:scenario.label,
      rank:s.rank,missionCount:missionIndex,cost,recoveryDays:days,raw:vec.raw,bonus:vec.bonus,stats:vec.stats,representative:id,rowIds:[]};groupMap.set(gkey,g);groups.push(g);}
    g.rowIds.push(id);row.groupId=g.id;rows.push(row);count.terminal++;
   }
   if(missionIndex<scenario.missions.length){
    const spec=scenario.missions[missionIndex],step={type:'conditionalMissionGrowth',soldier:'origin',assumption:true,experience:spec.experience,rolls:spec.rolls};
    const result=apply(w,step);
    if(!result.ok)throw Error('partial-growth-action-rejected:'+result.reason);
    const g=result.growth,rankBefore=s.rank,rankAfter=member(result.world).state.rank;
    const ev={mission:missionIndex+1,afterTrainingCount:ids.length,experience:spec.experience,rolls:spec.rolls,
      before:g.before,after:g.after,delta:g.delta,rankBefore,rankAfter,promoted:!!g.promoted};
    count.missionGrowth++;
    visit(result.world,ids,missionIndex+1,[...suffix,step],[...missionEvents,ev],cost,days,receipt);
   }
   for(const t of candidates){
    if(ids.includes(t.id)||!t.allowedSoldierTypes.includes(s.soldierType))continue;
    count.trainingAttempts++;
    let next=w,actions=[],failure=null;
    for(let rank=s.rank+1;rank<=t.minRank;rank++){
     const step={type:'conditionalPromotion',soldier:'origin',rank,assumption:true},r=apply(next,step);
     if(!r.ok){failure=r.reason;break;}next=r.world;actions.push(step);
    }
    const before=careerStatVectors(member(next),data),prior={...next.items};
    const step={type:'transform',soldier:'origin',transform:t.id},result=failure?{ok:false,reason:failure}:apply(next,step);
    if(!result.ok){count.trainingFailures++;failures.push({birthBand:band,profile:scenario.id,trainingIds:ids,missionCount:missionIndex,action:step,reason:result.reason});continue;}
    const after=careerStatVectors(member(result.world),data);
    const gate=Object.fromEntries(STAT_KEYS.filter(k=>t.requiredMinStats?.[k]>0).map(k=>[k,{required:t.requiredMinStats[k],before:t.includeBonusesForMinStats?before.stats[k]:before.raw[k],passed:(t.includeBonusesForMinStats?before.stats[k]:before.raw[k])>=t.requiredMinStats[k]}]));
    const nextReceipt=t.id===H?Object.fromEntries(Object.entries(t.requiredItems).map(([k,required])=>[k,{required,before:prior[k]||0,after:result.world.items[k]||0}])):receipt;
    if(t.id===H&&!Object.values(nextReceipt).every(v=>v.before-v.after===v.required))throw Error('partial-growth-herbalist-material-receipt');
    if(!Number.isSafeInteger(t.cost)||!Number.isSafeInteger(t.recoveryTime))throw Error('partial-growth-training-cost-unresolved');
    const trainingStep={...step,before:before.stats,after:after.stats,gate};
    visit(result.world,[...ids,t.id],missionIndex,[...suffix,...actions,trainingStep],missionEvents,cost+t.cost,days+t.recoveryTime,nextReceipt);
   }
  }
  visit(born.world,[],0,[birthStep],[],p.cost,0,null);
 }
 if(!rows.length)throw Error('partial-growth-no-herbalist-results');
 const scenarios=[];
 for(const band of bands)for(const prof of profiles.filter(x=>!x.missions.length||band==='min'))for(const rank of [0,1,2,3])for(let missions=0;missions<=prof.missions.length;missions++){
  const gs=groups.filter(g=>g.birthBand===band&&g.profile===prof.id&&g.rank===rank&&g.missionCount===missions);
  if(!gs.length)continue;
  const dominates=(a,b)=>a.cost<=b.cost&&a.recoveryDays<=b.recoveryDays&&STAT_KEYS.every(k=>a.stats[k]>=b.stats[k])&&(a.cost<b.cost||a.recoveryDays<b.recoveryDays||STAT_KEYS.some(k=>a.stats[k]>b.stats[k]));
  const maxima=Object.fromEntries(STAT_KEYS.map(k=>[k,Math.max(...gs.map(g=>g.stats[k]))]));
  const cheapest=gs.filter(g=>g.stats.mana===maxima.mana).sort((a,b)=>a.cost-b.cost||a.recoveryDays-b.recoveryDays)[0];
  scenarios.push({birthBand:band,profile:prof.id,profileLabel:prof.label,rank,missionCount:missions,groups:gs.length,rows:gs.reduce((n,g)=>n+g.rowIds.length,0),maxima,
   nondominated:gs.filter(g=>!gs.some(h=>g!==h&&dominates(h,g))).map(g=>g.id),cheapestMaxMana:cheapest.id,
   jointMax:gs.filter(g=>STAT_KEYS.every(k=>g.stats[k]===maxima[k])).sort((a,b)=>a.cost-b.cost)[0]?.id??null});
 }
 return {schema:'ATLAS_HERBALIST_PARTIAL_GROWTH_V1',sourceMetadataSha256:snapshot.sourceFingerprint,graphFile,graphSha256,targetState,targetStateHash:node.stateHash,
  birthEvidence:birth,missionGrowthEvidence:e,limits:{maxStates,trainingCount:candidates.length,distinctTrainingIdsOnly:true,maxMissionGrowths:3,financeMode:'unlimited',gameCertified:false,globalMaximum:false,
   growth:'exact native postMissionProcedures core with explicit experience counters and RNG endpoints; mission and counter acquisition assumed',
   compression:'exact world-state hash and mission profile index; equivalent histories merged; no-op growth not generated'},
  summary:{visited:visitedTotal,rows:rows.length,groups:groups.length,uniqueEffectiveVectors:new Set(rows.map(r=>JSON.stringify(r.stats))).size,
   blockedTrainingAttempts:failures.length,duplicateStates:Object.values(counters).reduce((n,c)=>n+c.duplicate,0),missionGrowthActions:Object.values(counters).reduce((n,c)=>n+c.missionGrowth,0),
   maxMana:Math.max(...rows.map(r=>r.stats.mana)),scenarios:scenarios.length},
  counters,candidates:candidates.map(t=>({id:t.id,koName:t.koName,cost:t.cost,recoveryTime:t.recoveryTime,minRank:t.minRank,requiredMinStats:t.requiredMinStats,includeBonusesForMinStats:t.includeBonusesForMinStats})),
  profiles,scenarios,groups,rows,failures,prefixTrace:prefix.trace,prefixTraceSha256:digest(prefix.trace),
  limitations:['Mission XP counters are assumed inputs, not simulated from attacks.','Chosen RNG endpoints are conditional outcomes; probability and tactical survival not modeled.','No mission calendar, wounds, recovery, kills, equipment, loot or full debrief effects.','No armor extra-secondary script applies to the source Nekomimi space suit (tag 0).','Only three selected birth vectors and five current distinct trainings.']};
}
