// V184: money-sufficient policy, source-bound sample recovery and replay.
// Conditional funding is not earned game income; no free research/materials.
import assert from 'node:assert/strict';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
const hash=exactStateHash,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const qty=(w,k)=>Number(w.items[k]||0);
export const BOOK='STR_GUNS_N_AMMO',KATA='STR_GUN_KATA_TRAINING';
export function createWeaponResearchSupport(data,rp,proof,proofSha256){
 assert.equal(proof.schema,'ATLAS_WEAPON_RESEARCH_SOURCE_V1');
 assert.equal(proof.sourceMetadataSha256,data.meta.source.metadataSha256);
 for(const [f,sha] of Object.entries(proof.sourceFiles))assert.equal(sha,data.meta.source.rules.find(r=>r.file===f)?.sha256);
 assert(proof.engineChecks.all);
 const sources=new Map(proof.sites.map(r=>[r.mission.type,r]));
 const items=new Map(proof.items.map(r=>[r.type,r]));
 function fundingOption(s,amount,reason){
  assert(rp.settled(s));assert(Number.isSafeInteger(amount)&&amount>0);assert(typeof reason==='string'&&reason.length);
  return {type:'conditionalSufficientFunds',amount,reason,policy:'USER_AUTHORIZED_MONEY_SUFFICIENT',assumption:true};
 }
 function fund(s,a){
  assert(eq(a,fundingOption(s,a.amount,a.reason)));
  const w=structuredClone(s.world);w.funds+=a.amount;
  const income=s.income+a.amount,assumedFunding=(s.assumedFunding||0)+a.amount;
  assert.equal(w.funds,income-s.procurement-s.careerSpend);
  return {...s,world:w,income,assumedFunding,actions:[...s.actions,a],trace:[...s.trace,{action:a,stateHash:hash(w),balance:w.funds,conditional:true,evidence:{kind:'ASSUMED_CASH_ONLY',earnedIncome:false,physicalItemsGranted:false,amount:a.amount}}]};
 }
 function recoveryOption(s,site,claims){
  const w=s.world,src=sources.get(site);assert(src&&rp.settled(s));
  assert.equal(s.actions.at(-1)?.type,'sourceMonthlyBoundary','New month required');
  const {mission,deployment,script,race}=src;
  assert.equal(mission.type,deployment.type);assert.equal(mission.objective,3);assert.equal(mission.waves.length,1);assert.equal(mission.waves[0].count,1);assert.equal(mission.waves[0].trajectory,'CA_SPAWN');
  assert(!deployment.startingCondition&&!deployment.unlockedResearch,'Unmodeled deployment condition or reward');
  assert.deepEqual(mission.raceWeights,{'0':{[race.id]:100}});
  assert.deepEqual(script.missionWeights,{'0':{[site]:100}});assert.equal(script.useTable,false);
  assert(Object.keys(script).every(k=>['type','missionWeights','regionWeights','useTable','executionOdds','researchTriggers','startDelay','randomDelay'].includes(k)));
  assert(Object.entries(script.researchTriggers||{}).every(([k,v])=>active(w,k)===v));
  assert(script.executionOdds>0);assert(!s.actions.some(a=>a.type==='conditionalWeaponSampleRecovery'&&a.month===w.month));
  const row=proof.alienItemLevels[Math.min(w.month,proof.alienItemLevels.length-1)];
  assert(row?.length===10);
  assert(Array.isArray(claims)&&claims.length&&new Set(claims.map(c=>c.rank)).size===claims.length);
  const selected=claims.map(c=>{
   const slot=deployment.data.find(x=>x.alienRank===c.rank),item=items.get(c.item);
   assert(slot?.lowQty>=1&&slot.itemSets?.length&&item&&item.recover!==false&&!item.recoveryTransformations);
   assert(Number.isSafeInteger(c.set)&&c.set>=0&&c.set<slot.itemSets.length);
   assert.equal(slot.itemSets[c.set].filter(k=>k===c.item).length,1);
   const unit=race.members[c.rank];assert(unit&&src.nonLivingUnits.includes(unit));
   const draws=row.filter(x=>Math.min(x,slot.itemSets.length-1)===c.set).length;
   assert(draws>0,'Equipment set impossible at current month');
   return {rank:c.rank,item:c.item,set:c.set,unit,count:1,sourceMinEnemies:slot.lowQty,equipmentDrawCount:draws,equipmentDrawTotal:10};
  });
  return {type:'conditionalWeaponSampleRecovery',site,script:script.type,month:w.month,claims:selected,assumption:true,conditions:{siteGenerated:true,selectedEquipmentDraws:true,validCraftAndSquad:true,combatVictory:true,intactRecovery:true},scriptExecutionOdds:script.executionOdds};
 }
 function recover(s,a){
  assert(a.type==='conditionalWeaponSampleRecovery'&&a.assumption===true);
  assert(eq(a,recoveryOption(s,a.site,a.claims.map(c=>({rank:c.rank,item:c.item,set:c.set})))));
  const w=structuredClone(s.world);
  for(const c of a.claims)w.items[c.item]=qty(w,c.item)+c.count;
  assert.equal(w.funds,s.world.funds);
  return {...s,world:w,actions:[...s.actions,a],trace:[...s.trace,{action:a,stateHash:hash(w),balance:w.funds,conditional:true,evidence:{kind:'SOURCE_BOUND_SELECTED_ENEMY_EQUIPMENT',proofSha256,nativeBattleUnverified:true,otherLootAndScoreExcluded:true,conditionalDrawNotGuaranteed:true}}]};
 }
 return {fundingOption,fund,recoveryOption,recover};
}
