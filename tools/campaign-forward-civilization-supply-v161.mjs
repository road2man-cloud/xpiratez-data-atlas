// V161: bounded direct guild capture for industrial and captain progression.
// Standard xcom1 items are merged before Piratez overlays by the producer.
// No research flags, inventory minima or external mission context are injected.
import assert from 'node:assert/strict';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const weighted=(t,m)=>t?.[Object.keys(t||{}).map(Number).filter(k=>k<=m).sort((a,b)=>b-a)[0]]||{};
const allowed=(o,keys)=>Object.keys(o).every(k=>keys.includes(k));
const captured=['STR_GUILD_ENGINEER','STR_GUILD_LEADER','STR_GUILD_COMMANDER'];
export function createCivilizationSupply(data,snapshot,raw,base){
 const {items,units,armors,alienMissions,alienDeployments,alienRaces,missionScripts,ufos,crafts,startingConditions,terrains,mapScripts,files}=raw;
 const scriptFields=['type','name','missionWeights','regionWeights','useTable','executionOdds','researchTriggers','firstMonth','lastMonth','startDelay','randomDelay'];
 function scriptEligible(w,s,mission){
  return !!s&&s.useTable===false&&allowed(s,scriptFields)&&Number.isInteger(w.month)&&w.month>=(s.firstMonth??0)&&(!(s.lastMonth>=0)||w.month<=s.lastMonth)&&(s.executionOdds??100)>0&&weighted(s.missionWeights,w.month)[mission]>0&&Object.entries(s.researchTriggers||{}).every(([k,v])=>typeof v==='boolean'&&active(w,k)===v);
 }
 function capture(w,item,minimum){
  if(!captured.includes(item)||w.pendingFree||(w.items[item]||0)>=minimum||minimum!==(w.items[item]||0)+1)return null;
  const u=units[item],i=items[item],armor=armors[u?.armor];
  if(!u||!i||i.liveAlien!==true||i.recover!==true||u.canSurrender!==true||u.capturable===false||u.immuneToStun===true||armor?.immuneToStun===true||!A(armor?.corpseBattle).length||items[armor.corpseBattle[0]]?.recover===false||i.recoveryTransformations||u.spawnUnit)return null;
  // Prefer the recurring academy passenger mission; no historical time rewind.
  const scripts=['giftsOfBlood_Sway','guildNotAngry','guildAngryAdvance',...Object.keys(missionScripts).sort()];
  for(const script of new Set(scripts)){
   const s=missionScripts[script];
   for(const mission of Object.keys(weighted(s?.missionWeights,w.month))){
    if(!scriptEligible(w,s,mission))continue;
    const m=alienMissions[mission];if(!m)continue;
    for(const race of Object.keys(weighted(m.raceWeights,w.month))){
     if(!(weighted(m.raceWeights,w.month)[race]>0))continue;
     const members=alienRaces[race]?.members;if(!Array.isArray(members))continue;
     for(const [waveIndex,wave] of A(m.waves).entries()){
      if(!(wave.count>0)||!ufos[wave.ufo]||wave.objective===true||wave.interruptPercentage>=100)continue;
      const bonus=ufos[wave.ufo].raceBonus?.[race];
      const dep=bonus?.missionCustomDeploy||wave.ufo,d=alienDeployments[dep];
      if(!d||d.startingCondition||d.nextStage)continue;
      for(const [rowIndex,row] of A(d.data).entries()){
       if(!(row.lowQty>0)||!A([].concat(members[row.alienRank]||[])).includes(item))continue;
       const sortie=(w.v161GuildSorties?.[script]||0)+1;
       if(sortie>24)continue;
       return {type:'civilizationGuildCaptureV161',item,minimum,count:1,proof:{script,mission,race,ufo:wave.ufo,deployment:dep,waveIndex,rowIndex,alienRank:row.alienRank,minimumSpawn:row.lowQty,month:w.month,sortie,armor:u.armor},sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez_Factions.rul'],researchOnly:true,assumeSeparateSortie:true,assumeEncounterAndRecovery:true,assumeNonlethalCaptureAndDetention:true};
      }
     }
    }
   }
  }return null;
 }
  function apply(w,step){
  if(step.type!=='civilizationGuildCaptureV161')return base.apply(w,step);
  try{
   assert(w.researchOnly&&w.sourceFingerprint===snapshot.sourceFingerprint);
   assert.deepEqual(step,capture(w,step.item,step.minimum));
   const z=structuredClone(w);
   z.items[step.item]=(z.items[step.item]||0)+1;
   z.v161GuildSorties={...z.v161GuildSorties,[step.proof.script]:step.proof.sortie};
   return {ok:true,world:z,assumed:true,notes:['raw-direct-ufo-wave-and-capture-rule','separate-conditional-sortie','capture-and-detention-not-native-certified']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,action:(w,id,n=1)=>capture(w,id,n)||base.action(w,id,n)};
}
