// Conditional surviving tile recovery, not a battle/debriefing receipt.
export function tileRecoveryActions(world,data){
 const e=data.campaignAssets?.tileRecoveryEvidence,r=e?.route;
 if(e?.schema!=='ATLAS_CONDITIONAL_SPECIAL_TILE_RECOVERY_V1'||!r||e.sourceFingerprint!==world.sourceFingerprint||
 data.campaignAssets.sourceFingerprint!==world.sourceFingerprint||world.pendingFree||world.month!==r.month||world.difficulty!==r.difficulty||
 world.conditionalTileEncounterCounts?.[r.mission]||world.conditionalMapEncounterCounts?.[r.mission]||world.conditionalHuntCounts?.[r.mission]||
 world.completedMissions?.has(r.mission)||!r.researchRequired.every(k=>world.researched.has(k)&&!world.disabled.has(k)))return [];
 return [{type:'recoverSpecialTiles',deployment:r.mission,script:r.script,terrain:r.terrain,block:r.block,craft:r.craft,item:r.item,count:r.count,encounterOrdinal:r.encounterOrdinal,
 assumeOccurrence:true,assumeTerrain:true,assumeBlockPlacement:true,assumeTransport:true,assumeVictory:true,assumeTilesSurvive:true}];
}
export function applyTileRecovery(world,step,data){
 const [a]=tileRecoveryActions(world,data);
 if(!a||Object.keys(a).length!==Object.keys(step).length||Object.entries(a).some(([k,v])=>step[k]!==v))return {ok:false,world,reason:'conditional-tile-route-or-ordinal-mismatch'};
 const n=(world.items[step.item]??0)+step.count;
 if(!Number.isSafeInteger(step.count)||step.count<1||!Number.isSafeInteger(n)||n<1)return {ok:false,world,reason:'conditional-tile-stock-invalid'};
 const w=structuredClone(world);w.items[step.item]=n;
 (w.conditionalTileEncounterCounts??={})[step.deployment]=step.encounterOrdinal;
 return {ok:true,world:w,assumed:true,notes:['conditional-distinct-tile-encounter:'+step.deployment,'source-map-object-count:'+step.block+':'+step.count,'assumed-placement-victory-and-surviving-tiles','only-selected-tile-recovery-credited; no native receipt or other rewards, losses, cost, calendar']};
}
