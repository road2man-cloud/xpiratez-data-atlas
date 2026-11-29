// V4.31: conditional, source-bounded rank advancement for research careers.
// No battle simulation: a successful mission with experience is an explicit
// assumption. Do not turn this into a native battle or exact growth claim.
import assert from "node:assert/strict";
export function createPromotionModel(data,ratios){
 for(const k of [2,3,4,5])assert(Number.isSafeInteger(ratios[k])&&ratios[k]>0,"MISSING_RANK_RATIO:"+k);
 const body=id=>data.soldiers.find(b=>b.id===id);
 function limit(m){
  const b=body(m.state.soldierType);assert(b,"UNKNOWN_SOLDIER_TYPE");
  if(b.allowPromotion!==true)return 0;
  const ranks=b.raw?.rankStrings;
  assert(ranks==null||Array.isArray(ranks),"UNMODELED_RANK_LIST");
  return ranks?.length?Math.min(5,ranks.length-1):5;
 }
 function openings(world){
  const counts=[0,0,0,0,0,0];
  for(const m of world.soldiers){
   if(m.state.status==="dead"||body(m.state.soldierType)?.allowPromotion!==true)continue;
   assert(Number.isInteger(m.state.rank)&&m.state.rank>=0&&m.state.rank<=5);
   counts[m.state.rank]++;
  }
  const total=counts.reduce((s,n)=>s+n,0);
  return {total,counts,available:[null,null,...[2,3,4,5].map(k=>Math.max(0,(k===5?Number(total>=ratios[k]):Math.floor(total/ratios[k]))-counts[k]))]};
 }
 function promote(world,id,target,{missionExperience=false,manualPromotions=false,automaticPromotions=false}={}){
  assert(Number.isInteger(target)&&target>=1&&target<=5);
  // Isolated branch. Other soldiers' ranks and original checkpoint untouched.
  const next=structuredClone(world),m=next.soldiers.find(x=>x.id===id);
  assert(m&&m.state.status==="healthy","TARGET_NOT_HEALTHY");
  const max=limit(m),steps=[],initialRank=m.state.rank;
  assert(target<=max,"RANK_NOT_SUPPORTED_BY_BODY");
  if(initialRank>=target)return {world:next,member:m,steps,initialRank,target,conditional:false};
  if(m.state.rank===0){
   assert(missionExperience===true,"ROOKIE_NEEDS_MISSION_EXPERIENCE");
   m.state.rank=1;
   steps.push({type:"conditionalMissionExperience",from:0,to:1,victoryAssumed:true,experienceAssumed:true,combatGrowthMode:"OMITTED_FIXED_INPUT_VECTOR"});
  }
  if(m.state.rank<target){
   assert(manualPromotions===true&&automaticPromotions===false,"MANUAL_RANK_SCENARIO_REQUIRED");
   const before=openings(next);
   assert(before.available[target]>0,"NO_RANK_OPENING");
   const from=m.state.rank;m.state.rank=target;
   steps.push({type:"manualPromotion",from,to:target,openingBefore:before.available[target],population:before.total,countsBefore:before.counts,manualPromotions:true,automaticPromotions:false});
  }
  assert(m.state.rank>=target);
  return {world:next,member:m,steps,initialRank,target,conditional:true};
 }
 return {limit,openings,promote};
}
