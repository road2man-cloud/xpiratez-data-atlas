// A selected direct-recruit birth vector, never an upgrade of an existing soldier.
import {STAT_KEYS} from './eligibility.js';
export function applyConditionalBirth(input,step,data,recruit){
 try{
  const e=data.campaignAssets?.directBirthEvidence,p=data.profiles.find(x=>x.id===step.profile);
  if(e?.schema!=='ATLAS_DIRECT_BIRTH_EVIDENCE_V1'||e.sourceFingerprint!==input.sourceFingerprint||
    data.campaignAssets.sourceFingerprint!==input.sourceFingerprint||step.assumption!==true||step.profile!==e.profileId||
    step.soldier!=='origin'||!['mid','max'].includes(step.band)||p?.sourceType!=='direct'||input.pendingFree||
    Object.keys(step).sort().join('|')!=='assumption|band|profile|soldier|type'||input.soldiers.some(s=>s.id===step.soldier))
   throw Error('conditional-birth-context-invalid');
  const vector=e.vectors[step.band];
  if(!vector||!STAT_KEYS.every(k=>Number.isSafeInteger(vector[k])&&vector[k]>=e.min[k]&&vector[k]<=e.max[k])||
    vector.bravery%10||vector.psiSkill!==e.min.psiSkill)throw Error('conditional-birth-vector-invalid');
  const result=recruit(input,{type:'recruit',profile:step.profile,soldier:step.soldier,band:'min'},data);
  if(!result.ok)return result;
  const state=result.world.soldiers.find(s=>s.id===step.soldier)?.state;
  if(!state?.exactStats||state.soldierType!==e.body||state.history.size||state.bonusCounts.size||
    !STAT_KEYS.every(k=>state.currentStats[k]===e.min[k]&&state.initialStats[k]===e.min[k]))throw Error('conditional-birth-base-vector-mismatch');
  state.initialStats={...vector};state.currentStats={...vector};
  return {...result,assumed:true,notes:[...(result.notes||[]).filter(n=>!n.startsWith('출생 수치:')),
   'conditional-direct-birth-vector:'+step.band,'birth-vector-source-bounds-and-bravery-step-checked; actual RNG and arrival not simulated']};
 }catch(err){return {ok:false,world:input,reason:err.message};}
}
