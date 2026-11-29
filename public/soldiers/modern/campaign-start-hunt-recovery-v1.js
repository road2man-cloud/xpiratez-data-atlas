// Conditional encounter assumptions are not mission-success or native receipts.
export function huntRecoveryActions(world,data){
 const e=data.campaignAssets?.huntRecoveryEvidence;
 if(!e||e.schema!=='ATLAS_CONDITIONAL_HUNT_RECOVERY_V1'||e.sourceFingerprint!==world.sourceFingerprint||data.campaignAssets.sourceFingerprint!==world.sourceFingerprint||world.pendingFree)return [];
 return Object.values(e.routes).filter(r=>{
  const used=world.conditionalHuntCounts?.[r.id]??0;
  return world.month===r.month&&world.difficulty===r.difficulty&&Number.isSafeInteger(used)&&used>=0&&used<r.maxEncounters&&r.researchRequired.every(k=>world.researched.has(k)&&!world.disabled.has(k));
 }).map(r=>({type:'recoverHuntCorpse',deployment:r.id,script:r.script,craft:r.craft,item:r.item,count:r.count,encounterOrdinal:(world.conditionalHuntCounts?.[r.id]??0)+1,assumeOccurrence:true,assumeTransport:true,assumeVictory:true,assumeRecovery:true}));
}
export function applyHuntRecovery(world,step,data){
 const expected=huntRecoveryActions(world,data).find(a=>a.deployment===step.deployment);
 if(!expected||Object.keys(step).length!==Object.keys(expected).length||Object.entries(expected).some(([k,v])=>step[k]!==v))return {ok:false,world,reason:'conditional-hunt-route-or-ordinal-mismatch'};
 const n=(world.items[step.item]??0)+step.count;
 if(!Number.isSafeInteger(n)||n<1)return {ok:false,world,reason:'conditional-hunt-invalid-stock'};
 const w=structuredClone(world);
 w.items[step.item]=n;
 (w.conditionalHuntCounts??={})[step.deployment]=step.encounterOrdinal;
 return {ok:true,world:w,assumed:true,notes:['conditional-distinct-hunt-occurrence:'+step.deployment+':'+step.encounterOrdinal,'assumed-purchased-transport:'+step.craft,'assumed-native-arrival-victory-corpse-recovery','only-selected-corpses-credited; other rewards, losses, score, elapsed time and cost not modeled','encounter-count-bound-not-native-limit']};
}
