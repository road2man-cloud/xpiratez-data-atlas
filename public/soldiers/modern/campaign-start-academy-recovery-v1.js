// One conditional academy victory yields one atomic capture/tile bundle.
export function academyRecoveryActions(world,data){
 const e=data.campaignAssets?.academyRecoveryEvidence,r=e?.route;
 if(e?.schema!=='ATLAS_CONDITIONAL_ACADEMY_RECOVERY_V1'||!r||e.sourceFingerprint!==world.sourceFingerprint||
    data.campaignAssets.sourceFingerprint!==world.sourceFingerprint||world.pendingFree||world.month!==r.month||world.difficulty!==r.difficulty||
    world.conditionalAcademyCounts?.[r.deployment]||world.conditionalTileEncounterCounts?.[r.deployment]||
    world.conditionalMapEncounterCounts?.[r.deployment]||world.conditionalHuntCounts?.[r.deployment]||
    world.completedMissions?.has(r.deployment)||world.completedMissions?.has(r.mission)||
    !r.researchRequired.every(k=>world.researched.has(k)&&!world.disabled.has(k))||
    !Array.isArray(world.baseLayout)||world.activeResearch?.size!==0)return [];
 const capacity=world.baseLayout.filter(f=>f.complete===true).reduce((n,f)=>n+(e.containmentFacilities[f.id]||0),0);
 // This model has no active research or transfers. Native external transfers
 // and unmodeled occupants remain an explicit free-capacity assumption.
 const held=new Set([...e.containmentItems,r.medic]);
 let used=0;
 for(const id of held){
  const n=world.items[id]??0;
  if(!Number.isSafeInteger(n)||n<0)return [];
  used+=n;
 }
 if(!Number.isSafeInteger(capacity)||!Number.isSafeInteger(used)||capacity-used<1)return [];
 return [{type:'recoverAcademyBundle',mission:r.mission,deployment:r.deployment,script:r.script,region:r.region,
   race:r.race,terrain:r.terrain,block:r.block,craft:r.craft,encounterOrdinal:1,
   assumeOccurrence:true,assumeRegion:true,assumeRace:true,assumeTerrain:true,assumeBlockPlacement:true,
   assumeTransport:true,assumeVictory:true,assumeLiveCapture:true,assumeTilesSurvive:true,assumeExternalCapacity:true}];
}
export function applyAcademyRecovery(world,step,data){
 const [a]=academyRecoveryActions(world,data);
 if(!a||Object.keys(step).length!==Object.keys(a).length||Object.entries(a).some(([k,v])=>step[k]!==v))
  return {ok:false,world,reason:'conditional-academy-route-capacity-or-ordinal-mismatch'};
 const r=data.campaignAssets.academyRecoveryEvidence.route,w=structuredClone(world);
 for(const [id,n] of Object.entries(r.items)){
  const next=(w.items[id]??0)+n;
  if(!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(next)||next<1)return {ok:false,world,reason:'conditional-academy-stock-invalid'};
  w.items[id]=next;
 }
 (w.conditionalAcademyCounts??={})[r.deployment]=1;
 return {ok:true,world:w,assumed:true,notes:['conditional-single-academy-encounter:'+r.deployment,
 'selected-race-rank-live-capture:'+r.medic,'selected-surviving-special-tiles:'+r.block,
 'modeled-type-zero-containment-capacity-checked; external transfers and occupants assumed absent',
 'transport, mission generation, victory, physical capture and debriefing assumed; other rewards and costs not modeled']};
}
