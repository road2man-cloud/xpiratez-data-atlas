// V159: source-bound single GDX duel victory, capture, and fixed loot.
import assert from 'node:assert/strict';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const weighted=(t,m)=>t?.[Object.keys(t||{}).map(Number).filter(k=>k<=m).sort((a,b)=>b-a)[0]]||{};
const DUEL='STR_LOC_GDX_DUEL',DONE='STR_LOC_GDX_DUEL_DONE',DOC='STR_DOCTOR_X';
export function createGdxDuelSupply(data,snapshot,raw,base){
 const {items,units,armors,alienMissions,alienDeployments,alienRaces,missionScripts,crafts,startingConditions,terrains,mapScripts,files}=raw;
 function duel(w){
  if(w.pendingFree||w.v159Duel||w.completedMissions?.has(DUEL)||w.researched.has(DONE)||w.disabled.has(DONE))return null;
  const script='gdxDuelMission',s=missionScripts[script],m=alienMissions[DUEL],d=alienDeployments[DUEL];
  if(!s||!m||!d||s.useTable!==false||s.varName!=='VAR_GDX_DUEL'||s.maxRuns!==3||s.avoidRepeats!==3||!(s.executionOdds>0)||weighted(s.missionWeights,w.month)[DUEL]<=0||Object.entries(s.researchTriggers||{}).some(([k,v])=>typeof v!=='boolean'||active(w,k)!==v))return null;
  const supported=['type','name','missionWeights','regionWeights','researchTriggers','useTable','executionOdds','maxRuns','avoidRepeats','varName','startDelay','randomDelay'];
  if(Object.keys(s).some(k=>!supported.includes(k)))return null;
  if(!A(m.waves).some(x=>x.objective===true&&x.count>0)||d.unlockedResearch!==DONE||d.startingCondition!=='STR_STARCON_DISC_DUEL'||d.nextStage)return null;
  const c=startingConditions[d.startingCondition],crew=w.soldiers.find(x=>!x.state.retired&&A(c?.allowedSoldierTypes).includes(x.state.soldierType));
  if(!crew||c.defaultArmor?.[crew.state.soldierType]?.BOXX_ARMOR!==100||!A(c.allowedArmors).includes('BOXX_ARMOR')||!A(c.allowedItems).includes('STR_DAZZLING_DISC'))return null;
  const craft=A(c.allowedCraft).find(id=>crafts[id]?.costBuy>0&&crafts[id].soldiers===1&&A(crafts[id].requires).every(k=>active(w,k)));
  if(!craft)return null;
  const race='STR_RACE_QUEST',u=units[DOC],i=items[DOC],armor=armors[u?.armor];
  if(!(weighted(m.raceWeights,w.month)[race]>0)||i?.recover!==true||i.liveAlien!==true||u?.canSurrender!==true||u.immuneToStun===true||armor?.immuneToStun===true||u.capturable===false)return null;
  const rowIndex=A(d.data).findIndex(r=>r.lowQty===1&&r.highQty===1&&r.dQty===0&&[].concat(alienRaces[race]?.members?.[r.alienRank]||[]).length===1&&[].concat(alienRaces[race]?.members?.[r.alienRank]||[])[0]===DOC);
  if(rowIndex<0||A(d.data).length!==1)return null;
  const row=d.data[rowIndex],t=terrains.GDX_DUEL,blocks=A(t?.mapBlocks),ms=mapScripts[t?.script||'GDX_DUEL'];
  if(!A(d.terrains).includes('GDX_DUEL')||blocks.length!==1||A(ms?.commands).length!==1)return null;
  const b=blocks[0],cmd=ms.commands[0];
  if(b.name!=='DUEL_00'||b.width!==40||b.length!==40||cmd.type!=='addBlock'||cmd.groups!==0||cmd.size!==4||cmd.conditionals||cmd.executionChances!==undefined||A(b.items?.STR_DAZZLING_DISC).length!==1)return null;
  const loot={};for(const id of ['STR_GDXCAR_ITEM']){
   if(!items[id]||items[id].recover===false||A(b.items?.[id]).length!==1)return null;
   loot[id]=1;
  }
  for(const id of ['STR_OCCULAR','STR_ACADEMY_CORPSE']){
   if(!items[id]||items[id].recover===false||!A(row.itemSets).length||!row.itemSets.every(set=>A(set).filter(k=>k===id).length===1))return null;
   loot[id]=1;
  }
  const ix=A(data.missionResearchSources?.[DONE]).find(r=>r.deployment===DUEL)?.scripts?.find(r=>r.script===script);
  if(!ix)return null;
  const v=eventScriptVerdict({...ix,mode:'fixed',eventId:'MISSION:'+DUEL},w,{mode:'current'});
  if(v.blocked.length||v.unknown.length)return null;
  return {type:'gdxDuelVictoryV159',research:DONE,item:DOC,count:1,loot,proof:{script,mission:DUEL,deployment:DUEL,startingCondition:d.startingCondition,crew:crew.id,soldierType:crew.state.soldierType,craft,defaultArmor:'BOXX_ARMOR',race,rowIndex,alienRank:row.alienRank,terrain:'GDX_DUEL',mapScript:t.script||'GDX_DUEL',block:b.name,fixedMissionDisc:true,month:w.month},sourceFingerprint:snapshot.sourceFingerprint,sourceFiles:{factions:files['Piratez_Factions.rul'],planet:files['Piratez_Planet.rul'],maps:files['Piratez_Mapscripts.rul'],globals:files['Piratez_Globals.rul']},researchOnly:true,assumeFirstGeneratedDuel:true,assumePurchasedCraftAndEligibleLoadout:true,assumeMapWeaponAccessible:true,assumeNonlethalVictoryAndDetention:true,assumeLootRecovery:true};
 }
 function apply(w,a){
  if(a.type!=='gdxDuelVictoryV159')return base.apply(w,a);
  try{
   assert(w.researchOnly&&w.sourceFingerprint===snapshot.sourceFingerprint);
   assert.deepEqual(a,duel(w));
   const r=applyCampaignStartStep(w,{type:'missionResearch',deployment:DUEL,script:a.proof.script,research:DONE,assumeOutcome:true},data);
   assert(r.ok,r.reason);assert(r.world.completedMissions.has(DUEL)&&active(r.world,DONE));
   r.world.items[DOC]=(r.world.items[DOC]||0)+1;
   for(const [id,n] of Object.entries(a.loot))r.world.items[id]=(r.world.items[id]||0)+n;
   r.world.v159Duel=a.proof;
   return {...r,assumed:true,notes:[...(r.notes||[]),'one-use-duel-victory-capture-and-fixed-loot','eligible-soldier-purchasable-craft-default-armor','map-weapon-access-and-tactical-success-conditional','bounty-not-double-credited']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,duel,action:(w,id,n=1)=>id===DOC&&n===1&&(w.items[id]||0)<1?duel(w)||base.action(w,id,n):base.action(w,id,n),victory:(w,id)=>id===DONE?duel(w)||base.victory(w,id):base.victory(w,id)};
}
