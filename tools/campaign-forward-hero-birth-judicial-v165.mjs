// V165: explicit recruitment RNG lane and post-Nephilim judicial education.
// The original min-birth route is never rewritten. Birth variation is
// restricted to the one TU roll, before any origin soldier exists.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {STAT_KEYS} from '../public/soldiers/modern/eligibility.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const count=(w,k)=>Number(w.items?.[k]||0);
const PROFILE='manufacture:STR_HERO_RECRUITMENT',TYPE='STR_SOLDIER_HERO',RECIPE='STR_HERO_RECRUITMENT';
export function createHeroBirthGateV165(data,snapshot,raw,root,base){
 const profile=data.profiles.find(p=>p.id===PROFILE),body=raw.soldiersRaw[TYPE],recipe=raw.manufacture[RECIPE];
 assert(profile&&body&&recipe);
 assert.equal(recipe.spawnedPersonType,TYPE);
 assert.deepEqual(recipe.requiredItems,{STR_HERO:1});
 assert.deepEqual(recipe.requires,[RECIPE]);
 assert(!recipe.spawnedSoldier?.currentStats&&!recipe.spawnedSoldier?.initialStats);
 assert.equal(profile.sourceType,'manufacture');assert.equal(profile.sourceId,RECIPE);
 assert.deepEqual(profile.acquisitionRequiredItems,recipe.requiredItems);
 assert.equal(profile.soldierType,TYPE);
 assert.equal(body.minStats.tu,70);assert.equal(body.maxStats.tu,105);
 assert.equal(profile.initialStatsBeforeTraits.min.tu,body.minStats.tu);
 assert.equal(profile.initialStatsBeforeTraits.max.tu,body.maxStats.tu);
 const native=path.join(root,'tools/headless-simulator/native');
 const lock=JSON.parse(fs.readFileSync(path.join(native,'source.lock.json'),'utf8'));
 const archive=path.join(native,lock.archive);
 assert.equal(sha(fs.readFileSync(archive)),lock.archiveSha256);
 const cpp=execFileSync('tar',['--force-local','-xOf',archive,'./src/Savegame/Soldier.cpp'],{encoding:'utf8',maxBuffer:8*1024*1024});
 assert(cpp.includes('_initialStats.tu = RNG::generate(minStats.tu, maxStats.tu);'));
 assert(cpp.includes('_currentStats = _initialStats;'));
 function birth(w,tu){
  if(!Number.isSafeInteger(tu)||tu<body.minStats.tu||tu>body.maxStats.tu||w.pendingFree||
      w.soldiers.some(s=>s.id==='origin')||!active(w,RECIPE)||count(w,'STR_HERO')<1)return null;
  return {type:'conditionalHeroBirthV165',soldier:'origin',profile:PROFILE,tuRoll:tu,otherStatsBand:'min',
   rawTuRange:[body.minStats.tu,body.maxStats.tu],sourceFingerprint:snapshot.sourceFingerprint,
   rulesSha256:raw.files['Piratez.rul'],nativeArchiveSha256:lock.archiveSha256,
   assumeBirthRng:true,researchOnly:true};
 }
 function apply(w,a){
  if(a.type!=='conditionalHeroBirthV165')return base.apply(w,a);
  try{
   assert(w.researchOnly&&w.sourceFingerprint===snapshot.sourceFingerprint);
   assert.deepEqual(a,birth(w,a.tuRoll));
   // Use the existing acquisition gate, with a scoped exact birth sample
   // rather than mutating an existing soldier or the shared profile index.
   const rolled=structuredClone(profile);
   for(const key of ['initialStatsBeforeTraits','currentStatsBeforeTraits']){
    assert(STAT_KEYS.every(k=>Number.isSafeInteger(rolled[key].min[k])));
    rolled[key].min.tu=a.tuRoll;
   }
   const scoped={...data,profiles:data.profiles.map(p=>p.id===PROFILE?rolled:p)};
   const r=applyCampaignStartStep(w,{type:'recruit',soldier:'origin',profile:PROFILE,band:'min'},scoped);
   assert(r.ok,r.reason);
   const member=r.world.soldiers.find(s=>s.id==='origin');
   assert(member?.state.exactStats&&member.state.initialStats.tu===a.tuRoll&&member.state.currentStats.tu===a.tuRoll);
   assert.equal(count(r.world,'STR_HERO'),count(w,'STR_HERO')-1);
   assert.deepEqual(member.state.initialStats,rolled.initialStatsBeforeTraits.min);
   assert.deepEqual(member.state.currentStats,rolled.currentStatsBeforeTraits.min);
   r.world.v165Birth=a;
   return {...r,assumed:true,notes:[...(r.notes||[]).filter(n=>!String(n).includes('출생 수치:')),'explicit-native-TU-birth-roll','all-other-birth-stats-minimum','birth-RNG-not-native-executed']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,birth};
}
export function continueJudicialV165({world,data,raw,apply,stats}){
 let w=world;const actions=[],receipts=[],failures=[];
 const t=data.transformations.find(x=>x.id==='STR_JUDICAL_EDUCATION');
 assert(t&&t.allowedSoldierTypes.includes(TYPE));
 assert.deepEqual(t.requiredItems,{STR_GOVT_CORPSE:30,STR_PORN:10});
 const baseline=stats(w),before={corpse:count(w,'STR_GOVT_CORPSE'),material:count(w,'STR_PORN')},medalRequirements=[];
 function use(a){
  const r=apply(w,a);if(!r.ok){failures.push({action:a,reason:r.reason});return false;}
  const old=w;w=r.world;actions.push(a);
  receipts.push({action:a,itemsDelta:Object.fromEntries([...new Set([...Object.keys(old.items),...Object.keys(w.items)])].map(k=>[k,count(w,k)-count(old,k)]).filter(([,n])=>n)),assumed:r.assumed===true});
  return true;
 }
 function manufacture(id,item,n,inputs,output){
  if(n===0)return true;
  assert(Number.isSafeInteger(n)&&n>0&&n<=200);
  const r=raw.manufacture[id],index=data.itemSupply[item]?.manufacture?.find(x=>x.id===id);
  assert(r&&index&&r.cost===0&&r.producedItems?.[item]===output&&Object.keys(r.producedItems).length===1);
  assert(!r.randomProducedItems&&!r.spawnedPersonType);
  assert.deepEqual(r.requiredItems||{},inputs);assert.deepEqual(index.requiredItems||{},inputs);
  assert.equal(index.quantity,output);
  if(!r.requires.every(k=>active(w,k))||!(r.requiresBaseFunc||[]).every(k=>w.baseFunctions.has(k)))return false;
  if(!Object.entries(inputs).every(([k,c])=>count(w,k)>=c*n))return false;
  return use({type:'manufacture',item,recipe:id,count:n});
 }
 let transformed=false;
 if(!t.requires.every(k=>active(w,k)))failures.push({reason:'judicial-research-missing'});
 else{
  const missingMaterial=Math.max(0,10-before.material),corpsesNeeded=30+5*missingMaterial;
  const deficit=Math.max(0,corpsesNeeded-before.corpse);
  if(manufacture('STR_WEBCAM','STR_GOVT_CORPSE',deficit,{},1)&&
     manufacture('STR_PORN_2','STR_PORN',missingMaterial,{STR_GOVT_CORPSE:5},1)){
   assert(count(w,'STR_GOVT_CORPSE')>=30&&count(w,'STR_PORN')>=10);
   let medals=true;
   for(const [medal,level] of Object.entries(t.requiredCommendations||{})){
    const def=data.commendationIndex[medal];
    assert(def&&Number.isSafeInteger(level)&&level>=0);
    const criteria=Object.fromEntries(Object.entries(def.criteria||{}).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v[level]]));
    assert(Object.keys(criteria).length&&Object.values(criteria).every(Number.isSafeInteger));
    const old=w.soldiers.find(s=>s.id==='origin').commendations?.[medal]??-1;
    medalRequirements.push({medal,level,criteria,priorLevel:old,conditionalAchievement:true});
    if(old<level&&!use({type:'conditionalMedal',soldier:'origin',medal,level,assumption:true})){medals=false;break;}
   }
   transformed=medals&&use({type:'transform',soldier:'origin',transform:t.id})&&
    w.soldiers.find(s=>s.id==='origin').state.history.has(t.id);
  }
 }
 const final=stats(w);
 return {world:w,actions,report:{transformed,baseline,final,before,after:{corpse:count(w,'STR_GOVT_CORPSE'),material:count(w,'STR_PORN')},receipts,failures,medalRequirements,policy:'raw-manufacturing-and-existing-transform-gates',nativeCertified:false,manufacturingDurationAssumed:true}};
}
