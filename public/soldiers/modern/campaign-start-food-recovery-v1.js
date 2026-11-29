// Conditional map-block recovery, not a native mission-success receipt.
export function foodRecoveryActions(world,data){
 const e=data.campaignAssets?.foodRecoveryEvidence;
 if(!e||e.schema!=='ATLAS_CONDITIONAL_FOOD_RECOVERY_V1'||e.sourceFingerprint!==world.sourceFingerprint||data.campaignAssets.sourceFingerprint!==world.sourceFingerprint||world.pendingFree)return [];
 return e.routes.filter(r=>{
  const used=world.conditionalMapEncounterCounts?.[r.mission]??0;
  return world.month===r.month&&world.difficulty===r.difficulty&&
   Number.isSafeInteger(used)&&used>=0&&r.ordinal===used+1&&
   !(world.conditionalHuntCounts?.[r.mission])&&!world.completedMissions?.has(r.mission)&&
   r.researchRequired.every(k=>world.researched.has(k)&&!world.disabled.has(k));
 }).map(r=>({type:'recoverFoodMapBlock',block:r.id,deployment:r.mission,script:r.script,terrain:r.terrain,craft:r.craft,encounterOrdinal:r.ordinal,
   assumeOccurrence:true,assumeTerrain:true,assumeBlockPlacement:true,assumeTransport:true,assumeVictory:true,assumeIntactRecovery:true}));
}
export function applyFoodRecovery(world,step,data){
 const expected=foodRecoveryActions(world,data).find(a=>a.block===step.block);
 if(!expected||Object.keys(step).length!==Object.keys(expected).length||Object.entries(expected).some(([k,v])=>step[k]!==v))return {ok:false,world,reason:'conditional-food-route-or-ordinal-mismatch'};
 const r=data.campaignAssets.foodRecoveryEvidence.routes.find(r=>r.id===step.block);
 const w=structuredClone(world);
 for(const [item,count] of Object.entries(r.items)){
  const n=(w.items[item]??0)+count;
  if(!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(n)||n<1)return {ok:false,world,reason:'conditional-food-invalid-stock'};
  w.items[item]=n;
 }
 (w.conditionalMapEncounterCounts??={})[step.deployment]=step.encounterOrdinal;
 return {ok:true,world:w,assumed:true,notes:['conditional-distinct-map-encounter:'+step.deployment+':'+step.encounterOrdinal,'conditional-terrain-and-block:'+step.terrain+'/'+step.block,'assumed-purchased-transport:'+step.craft,'assumed-victory-and-intact-unused-consumable-recovery','only-selected-block-items-credited; other rewards, losses, score, elapsed time and costs not modeled','encounter-count-bound-not-native-limit']};
}
