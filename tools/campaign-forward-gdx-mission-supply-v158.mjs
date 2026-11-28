// V158: bounded direct UFO-wave capture and the GDX prison's fixed document.
// Standard xcom1 items are merged before Piratez overlays by the producer.
// No research flags, inventory minima or external mission context are injected.
import assert from 'node:assert/strict';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const weighted=(t,m)=>t?.[Object.keys(t||{}).map(Number).filter(k=>k<=m).sort((a,b)=>b-a)[0]]||{};
const allowed=(o,keys)=>Object.keys(o).every(k=>keys.includes(k));
const captured=['STR_SECTOID_MEDIC','STR_SECTOID_SOLDIER','STR_SECTOID_LEADER','STR_SECTOID_ENGINEER','STR_SECTOID_COMMANDER','STR_NAZI_LEADER','STR_NAZI_MAGE','STR_NAZI_BLACK_KNIGHT'];
export function createGdxMissionSupply(data,snapshot,raw,base){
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
  const scripts=['academyNotAngry','giftsOfBlood_Sway','academyAngryAdvance',...Object.keys(missionScripts).sort()];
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
       const sortie=(w.v158Sorties?.[script]||0)+1;
       if(sortie>24)continue;
       return {type:'gdxWaveCaptureV158',item,minimum,count:1,proof:{script,mission,race,ufo:wave.ufo,deployment:dep,waveIndex,rowIndex,alienRank:row.alienRank,minimumSpawn:row.lowQty,month:w.month,sortie,armor:u.armor},sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez_Factions.rul'],researchOnly:true,assumeSeparateSortie:true,assumeEncounterAndRecovery:true,assumeNonlethalCaptureAndDetention:true};
      }
     }
    }
   }
  }return null;
 }
 const prison='STR_LOC_GDX_PRISON',doc='STR_GDX_005',reward='STR_LOC_GDX_PRISON_DONE';
 function prisonLoot(w){
  if(w.pendingFree||w.completedMissions?.has(prison)||w.v158Prison||w.disabled.has(reward)||w.researched.has(reward))return null;
  const s=missionScripts.gdxPrisonMission,m=alienMissions[prison],d=alienDeployments[prison];
  if(!scriptEligible(w,s,prison)||!A(m?.waves).some(x=>x.objective===true)||d?.unlockedResearch!==reward||d.startingCondition!=='STR_STARCON_PRISON'||!A(d.terrains).includes('GDX_PRISON'))return null;
  const c=startingConditions[d.startingCondition];if(!c||!A(c.allowedSoldierTypes).length||!A(c.allowedCraft).length)return null;
  const crew=w.soldiers.find(x=>!x.state.retired&&A(c.allowedSoldierTypes).includes(x.state.soldierType));
  if(!crew)return null;
  const craft=A(c.allowedCraft).find(id=>crafts[id]?.costBuy>0&&A(crafts[id].requires).every(k=>active(w,k))&&crafts[id].soldiers>0);
  if(!craft)return null;
  const t=terrains.GDX_PRISON,blocks=A(t?.mapBlocks),ms=mapScripts[t?.script||'GDX_PRISON'];
  const block=blocks.find(b=>b.name==='ABASE_03');
  if(!block||A(block.items?.[doc]).length!==1||!items[doc]||items[doc].recover===false)return null;
  const command=A(ms?.commands).findIndex(x=>x.type==='addBlock'&&x.groups===7&&x.size===2&&x.executions===1&&!x.conditionals&&x.executionChances===undefined);
  if(command<0||blocks.filter(b=>[].concat(b.groups??0).includes(7)&&b.width===20&&b.length===20).length!==1||!([].concat(block.groups??0).includes(7)))return null;
  const route=A(data.missionResearchSources?.[reward]).find(x=>x.deployment===prison),ix=A(route?.scripts).find(x=>x.script==='gdxPrisonMission');
  if(!ix)return null;
  const v=eventScriptVerdict({...ix,mode:'fixed',eventId:'MISSION:'+prison},w,{mode:'current'});
  if(v.blocked.length||v.unknown.length)return null;
  return {type:'gdxPrisonLootV158',item:doc,minimum:1,count:1,research:reward,proof:{script:'gdxPrisonMission',deployment:prison,startingCondition:d.startingCondition,crew:crew.id,soldierType:crew.state.soldierType,craft,terrain:'GDX_PRISON',mapScript:t.script||'GDX_PRISON',block:block.name,command,month:w.month},sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez_Factions.rul'],mapSourceSha256:files['Piratez_Planet.rul'],researchOnly:true,assumeMissionVictory:true,assumePurchasedCraftAndEligibleLoadout:true,assumeRecovery:true};
 }
 function action(w,item,n=1){
  if(item===doc&&n===1&&(w.items[item]||0)<1){const a=prisonLoot(w);if(a)return a;}
  return capture(w,item,n)||base.action(w,item,n);
 }
 function apply(w,a){
  if(!['gdxWaveCaptureV158','gdxPrisonLootV158'].includes(a.type))return base.apply(w,a);
  try{
   assert(w.researchOnly&&w.sourceFingerprint===snapshot.sourceFingerprint&&!w.pendingFree);
   if(a.type==='gdxWaveCaptureV158'){
    assert.deepEqual(a,capture(w,a.item,a.minimum));
    const z=structuredClone(w);z.items[a.item]=(z.items[a.item]||0)+1;
    (z.v158Sorties??={})[a.proof.script]=a.proof.sortie;
    return {ok:true,world:z,assumed:true,notes:['raw-ufo-wave-race-deployment-row','one-capture-per-distinct-conditional-sortie','tactical-encounter-detention-and-recovery-not-native-certified']};
   }
   assert.deepEqual(a,prisonLoot(w));
   const r=applyCampaignStartStep(w,{type:'missionResearch',deployment:prison,script:a.proof.script,research:reward,assumeOutcome:true},data);
   assert(r.ok,r.reason);assert(r.world.completedMissions.has(prison)&&active(r.world,reward));
   r.world.items[doc]=(r.world.items[doc]||0)+1;r.world.v158Prison=a.proof;
   return {...r,assumed:true,notes:[...(r.notes||[]),'one-use-fixed-document-from-sole-map-block','eligible-recruited-crew-and-purchasable-transport','combat-loadout-victory-recovery-conditional']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,action,apply,counts:{...base.counts,waveCaptureTargets:captured.length,prisonDocument:1}};
}
