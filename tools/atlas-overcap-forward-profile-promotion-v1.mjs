// V183: conditional debrief promotion with paid roster, pinned native rules.
// This is a deliberately narrow five-rookie scenario, not a battle simulation.
import assert from 'node:assert/strict';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
const hash=exactStateHash, same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const CHAPLAIN='STR_CHAPLAIN_TRAINING',SUPPORT='direct:STR_SOLDIER_PEASANT';
export function createProfilePromotion(data,rp,proof,proofSha256){
 assert.equal(proof.schema,'ATLAS_OVERCAP_PROFILE_PROMOTION_SOURCE_V1');
 assert.equal(proof.sourceMetadataSha256,data.meta.source.metadataSha256);
 assert.equal(proof.sourceFiles['Piratez.rul'],data.meta.source.rules.find(x=>x.file==='Piratez.rul')?.sha256);
 assert.deepEqual(proof.soldiersPerRank,{2:5,3:16,4:33,5:69});
 assert.equal(proof.engineChecks.all,true);
 const bodies=new Map(data.soldiers.map(b=>[b.id,b]));
 const raw=new Map(proof.bodies.map(b=>[b.type,b]));
 for(const [id,b] of raw){const x=bodies.get(id);assert(x);assert.equal(x.allowPromotion,b.allowPromotion??true);assert.deepEqual(x.raw.rankStrings,b.rankStrings);assert.equal(x.costSalary,b.costSalary??0);}
 function roster(s){
  assert(rp.settled(s),'Pending reward/delivery');
  const rows=s.world.soldiers.map(m=>{const b=bodies.get(m.state.soldierType),r=raw.get(m.state.soldierType);
   assert(b&&r&&m.state.exactStats&&!m.state.retired&&m.state.status==='healthy','Unsupported roster member');
   return {id:m.id,body:b.id,rank:m.state.rank,promotable:b.allowPromotion!==false,maxRank:r.rankStrings?.length?r.rankStrings.length-1:5,baseSalary:r.costSalary,sergeantSalary:r.costSalarySergeant??null};});
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  return rows;
 }
 function score(stats,missions,kills){
  const s=stats;return 2*s.health+2*s.stamina+4*s.reactions+4*s.bravery+3*(s.tu+2*s.firing)+s.melee+s.throwing+s.strength+(s.psiSkill>0?s.psiStrength+2*s.psiSkill:0)+10*(missions+kills);
 }
 function plan(s,soldier){
  const rows=roster(s),m=s.world.soldiers.find(x=>x.id===soldier),target=rows.find(x=>x.id===soldier);
  assert(target?.promotable&&target.maxRank>=2,'Promotion forbidden or rank unavailable');
  assert(rows.every(x=>x.rank===0),'Only all-rookie starting roster supported');
  assert.equal(rows.filter(x=>x.promotable).length,proof.soldiersPerRank[2],'Five actual modeled promotable soldiers required');
  assert.equal(rows.length,5,'Full modeled roster is five soldiers; no hidden extra member');
  assert(!s.actions.some(a=>a.type==='conditionalProfileDebriefPromotion'&&a.soldier===soldier),'Repeated promotion witness');
  // One participant receives one firing experience; all possible stat-increase
  // RNG draws are selected as zero, no injuries or scripted state changes.
  // Native engine first promotes that rookie, then checks automatic vacancies.
  const experience={firing:1};
  const candidateScore=score(m.state.currentStats,1,0);
  assert(Number.isSafeInteger(candidateScore)&&candidateScore>0);
  return {type:'conditionalProfileDebriefPromotion',soldier,fromRank:0,toRank:2,roster:rows,eligibleCount:5,sergeantOpenings:1,participants:[soldier],experience,assumedMissionCount:1,assumedKills:0,selectedZeroGrowth:true,rawCandidateScore:candidateScore,rankSequence:[0,1,2],conditions:{fullNativeRosterMatchesModel:true,automaticPromotions:true,fieldPromotions:true,targetReturnsAliveHealthy:true,positiveFiringExperience:true,zeroGrowthRng:true,armorReturnScriptNoRelevantChange:true,noOtherParticipantsGainExperience:true,noOtherRankChanges:true},assumption:true};
 }
 function apply(s,a){
  assert(a?.assumption===true&&a.type==='conditionalProfileDebriefPromotion');
  assert(same(a,plan(s,a.soldier)),'Promotion action does not match current roster or source conditions');
  const w=structuredClone(s.world),m=w.soldiers.find(x=>x.id===a.soldier);
  m.state.rank=1;
  // Higher automatic promotion uses the updated roster after rookie promotion.
  const eligible=w.soldiers.filter(x=>bodies.get(x.state.soldierType).allowPromotion!==false);
  const rank2=eligible.filter(x=>x.state.rank===2).length;
  const candidates=eligible.filter(x=>x.state.rank===1&&a.participants.includes(x.id));
  assert(Math.floor(eligible.length/proof.soldiersPerRank[2])>rank2);
  assert.equal(candidates.length,1);assert.equal(candidates[0].id,a.soldier);
  m.state.rank=2;
  const reverted=structuredClone(w);reverted.soldiers.find(x=>x.id===a.soldier).state.rank=0;
  assert.equal(hash(reverted),hash(s.world),'Non-rank state changed');
  assert.equal(w.funds,s.world.funds);
  return {...s,world:w,actions:[...s.actions,a],trace:[...s.trace,{action:a,stateHash:hash(w),balance:w.funds,conditional:true,evidence:{kind:'CONDITIONAL_NATIVE_DEBRIEF_RANK_QUOTA_V1',proofSha256,actualGameCertified:false,sourceArchiveSha256:proof.engineArchiveSha256,missionActuallyPlayed:false,missionCountersPersisted:false,combatRewardsCredited:false,rankCalculation:'rookie experience -> squaddie -> available sergeant slot; sole field candidate',unmodeled:['actual combat','mission diary','combat economy','native save options','other native bases','elapsed calendar','armor scripts','XP acquisition']}}]};
 }
 function salary(s){
  const rows=roster(s);
  const known=rows.map(x=>({soldier:x.id,rank:x.rank,salary:x.rank===2?x.sergeantSalary:x.baseSalary}));
  assert(known.every(x=>Number.isSafeInteger(x.salary)&&x.salary>=0),'Unknown salary');
  return {roster:known,monthlyTotal:known.reduce((n,x)=>n+x.salary,0),accrued:false};
 }
 return {plan,apply,roster,salary};
}
