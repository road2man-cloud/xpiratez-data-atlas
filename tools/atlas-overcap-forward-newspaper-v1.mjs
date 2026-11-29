// V177: source-bound conditional newspaper mission witness.
import assert from 'node:assert/strict';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
const ITEM='STR_NEWSPAPER', SCRIPT='recurringTerrorNoPenalty1', MISSION='STR_MUTANT_POGROM_DISTRESS_NO_PENALTY', RACE='STR_BANDIT', DEP='STR_ATTACK_BANDIT_RAID';
const bucket=(table,month)=>table[Object.keys(table).map(Number).filter(k=>k<=month).sort((a,b)=>b-a)[0]];
export function createNewspaperWitness(proof,rp){
 const {script,mission,ufo,deployment,race,item,region}=proof;
 assert.equal(script.type,SCRIPT);assert.equal(mission.type,MISSION);assert.equal(race.id,RACE);
 assert.equal(item.type,ITEM);assert.equal(item.recover,true);
 assert.equal(ufo.raceBonus[RACE].missionCustomDeploy,DEP);assert.equal(deployment.type,DEP);
 assert.equal(region.type,'REGION_CITIES');assert(region.missionZones[mission.spawnZone]?.length);
 assert(mission.waves.some(w=>w.ufo===ufo.type&&w.objective===true));
 const rank=deployment.data.find(x=>x.alienRank===1);assert(rank);assert.equal(rank.lowQty,1);assert.equal(rank.highQty,1);assert.equal(rank.dQty,0);
 assert(rank.itemSets.length&&rank.itemSets.every(s=>s.filter(i=>i===ITEM).length===1));assert(race.members[1]);
 assert(Object.keys(script).every(k=>['type','missionWeights','regionWeights','useTable','executionOdds','firstMonth','startDelay','randomDelay'].includes(k)));
 function offer(s){
  const w=s.world;
  if(!rp.settled(s)||s.actions.at(-1)?.type!=='sourceMonthlyBoundary'||s.actions.at(-1).month!==w.month||w.month<(script.firstMonth??0)||w.forwardNewspaperWitness)return null;
  const mw=bucket(script.missionWeights,w.month),rw=bucket(script.regionWeights,w.month),aw=bucket(mission.raceWeights,w.month);
  if(!mw?.[MISSION]||!rw?.[region.type]||!aw?.[RACE]||!script.executionOdds)return null;
  return {type:'sourceNewspaperMission',script:SCRIPT,mission:MISSION,region:region.type,race:RACE,deployment:DEP,month:w.month,assumeGenerated:true,assumeReachable:true,assumeVictory:true};
 }
 function recovery(s){
  const w=s.world,m=w.forwardNewspaperWitness;
  if(!m||m.recovered||s.actions.at(-1)?.type!=='sourceNewspaperMission'||m.month!==w.month)return null;
  return {type:'sourceNewspaperRecovery',mission:MISSION,deployment:DEP,rank:1,item:ITEM,count:1,month:w.month,assumeSurvived:true,assumeRecovered:true};
 }
 function apply(s,a){
  const expected=a.type==='sourceNewspaperMission'?offer(s):recovery(s);assert(expected);assert.deepEqual(a,expected);
  const w=structuredClone(s.world);
  if(a.type==='sourceNewspaperMission')w.forwardNewspaperWitness={month:w.month,recovered:false};
  else {w.forwardNewspaperWitness.recovered=true;w.items[ITEM]=Number(w.items[ITEM]||0)+1;}
  return {...s,world:w,actions:[...s.actions,a],trace:[...s.trace,{action:a,stateHash:exactStateHash(w),balance:w.funds,conditional:true,evidence:{kind:'SOURCE_BOUND_CONDITIONAL_MISSION_WITNESS',sourceFiles:proof.sourceFiles,executionOdds:script.executionOdds,raceWeight:bucket(mission.raceWeights,w.month)[RACE],rankUnit:race.members[1],itemSets:rank.itemSets.length,missionGenerationConditional:true,travelAndCombatConditional:true,lootSurvivalConditional:true,otherLootAndScoreNotCredited:true,actualGameCertified:false}}]};
 }
 return {offer,recovery,apply};
}
