// V164: source-bound GDX endgame manufacturing, Black Sun missions and Thule boss.
// Every physical document/corpse is credited only from its unique raw map/deployment witness.
import assert from 'node:assert/strict';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const weighted=(t,m)=>t?.[Object.keys(t||{}).map(Number).filter(k=>k<=m).sort((a,b)=>b-a)[0]]||{};
const count=(w,k)=>Number(w.items?.[k]||0);
const contains=(a,k)=>A(a).includes(k);
const MOON1='STR_LOC_MOON_NAZIS_1',MOON2='STR_LOC_MOON_NAZIS_2',THULEBASE='STR_LOC_THULEBASE',BOSS='STR_LOC_THULE_BOSSBATTLE';
const MOON_DONE='STR_MOON_MISSION_DONE',ORDERS='STR_BLACK_SUN_ORDERS',DATABASE='STR_BLACK_SUN_DATABASE',BOSS_DONE='STR_LOC_THULE_BOSSBATTLE_DONE',ZCORPSE='STR_ZBOSS_CORPSE';
const fieldsMission=['type','objective','spawnZone','raceWeights','waves','despawnEvenIfTargeted'];
const fieldsDeployment=['type','startingCondition','unlockedResearch','nextStage','terrains','script','data','duration','width','length','height','shade','noWeaponPile','winCutscene','briefing','alert','alertBackground','alertDescription','markerName','despawnPenalty','enviroEffects','music'];
const scriptFields=['type','missionWeights','regionWeights','researchTriggers','useTable','executionOdds','firstMonth','lastMonth','startDelay','randomDelay'];
function crewFor(w,start){
 for(const s of w.soldiers||[]){
  if(s.state.retired)continue;
  const armors=Object.keys(start.defaultArmor?.[s.state.soldierType]||{});
  const armor=armors.find(id=>contains(start.allowedArmors,id));
  if(armor)return {id:s.id,soldierType:s.state.soldierType,armor};
 }
 return null;
}
function craftFor(w,start,crafts){
 for(const id of A(start.allowedCraft)){
  const c=crafts[id];if(!c||!(c.costBuy>0)||!(c.soldiers>0))continue;
  if(A(c.requires).every(k=>active(w,k)))return id;
 }
 return null;
}
function scriptEligible(w,s,mission,region){
 if(!s||!Object.keys(s).every(k=>scriptFields.includes(k))||s.useTable!==false)return false;
 if(!Number.isInteger(w.month)||w.month<(s.firstMonth??0)||((s.lastMonth??-1)>=0&&w.month>s.lastMonth))return false;
 if(!(s.executionOdds>0)||!(weighted(s.missionWeights,w.month)[mission]>0)||!(weighted(s.regionWeights,w.month)[region]>0))return false;
 return Object.entries(s.researchTriggers||{}).every(([k,v])=>typeof v==='boolean'&&active(w,k)===v);
}
function missionVerdict(data,w,research,deployment,script){
 const route=A(data.missionResearchSources?.[research]).find(x=>x.deployment===deployment&&x.reward==='mission-success');
 const spec=A(route?.scripts).find(x=>x.script===script);
 if(!route||!spec)return null;
 const v=eventScriptVerdict({...spec,mode:'fixed',eventId:'MISSION:'+deployment},w,{mode:'current'});
 return v.blocked.length||v.unknown.length?null:{route,spec};
}
export function installKnight50Recipe(data,raw){
 const id='STR_DOCTOR_X_KNIGHT_50',recipe=raw.manufacture?.STR_KNIGHT_DR_X,item=raw.items?.[id];
 assert(recipe&&item,'raw knight manufacture or item missing');
 assert.deepEqual(recipe.requires,['STR_GDX_066']);
 assert.deepEqual(recipe.requiredItems,{STR_DOCTOR_X_A40:1,STR_FOWLER_SWORD:1});
 assert.deepEqual(recipe.producedItems,{[id]:1});
 const row={id:'STR_KNIGHT_DR_X',quantity:1,implicit:false,requires:A(recipe.requires),requiresBaseFunc:A(recipe.requiresBaseFunc),requiredItems:recipe.requiredItems,cost:recipe.cost||0};
 const old=data.itemSupply[id]||{};
 data.itemSupply[id]={...old,exists:true,manufacture:[...A(old.manufacture).filter(x=>x.id!==row.id),row]};
 return {item:id,recipe:row,source:'Piratez.rul',rawCost:recipe.cost||0,rawTime:recipe.time||0};
}
export function createGdxEndgameSupplyV164(data,snapshot,raw,base){
 const {items,units,armors,alienMissions,alienDeployments,missionScripts,startingConditions,terrains,mapScripts,crafts,files}=raw;
 const recipe=installKnight50Recipe(data,raw);
 function knight(w){
  if(count(w,recipe.item)>0)return null;
  const r=raw.manufacture.STR_KNIGHT_DR_X;
  if(!active(w,'STR_GDX_066')||!A(r.requires).every(k=>active(w,k))||
     !Object.entries(r.requiredItems).every(([k,n])=>count(w,k)>=n))return null;
  return {type:'manufacture',item:recipe.item,recipe:'STR_KNIGHT_DR_X',count:1};
 }
 function outpost(w){
  const s=missionScripts.blackSunCultOutpost1,d=alienDeployments[MOON1],m=alienMissions[MOON1];
  const start=startingConditions[d?.startingCondition],terrain=terrains.MOONBERIA,map=mapScripts.NOOBERIA;
  const block=A(terrain?.mapBlocks).find(x=>x.name==='MOONBERIA20');
  const command=A(map?.commands).findIndex(x=>x.type==='addBlock'&&x.size===2&&x.groups===5&&!x.executions);
  const itemPos=A(block?.items?.[ORDERS]);
  const crew=start&&crewFor(w,start),craft=start&&craftFor(w,start,crafts);
  const route=missionVerdict(data,w,MOON_DONE,MOON1,'blackSunCultOutpost1');
  if(w.pendingFree||w.completedMissions?.has(MOON1)||count(w,ORDERS)>0||!s||!d||!m||!start||!crew||!craft||!route)return null;
  if(!Object.keys(s).every(k=>scriptFields.includes(k))||!scriptEligible(w,s,MOON1,'REGION_MOON_NAZIS_1'))return null;
  if(!contains(d.terrains,'MOONBERIA')||d.startingCondition!=='STR_STARCON_EXO'||d.unlockedResearch!==MOON_DONE||
     !contains(m.waves?.filter(x=>x.objective===true).map(x=>x.ufo),'dummy')||
     !(weighted(m.raceWeights,w.month).STR_NAZIS>0))return null;
  if(!block||block.width!==20||block.length!==20||!contains([block.groups],5)||itemPos.length!==1||itemPos[0][2]!==1||command<0)return null;
  const group5=A(terrain.mapBlocks).filter(x=>contains([x.groups],5));
  if(group5.filter(x=>x.items?.[ORDERS]?.length).length!==1)return null;
  return {type:'gdxBlackSunOutpostV164',deployment:MOON1,research:MOON_DONE,script:'blackSunCultOutpost1',item:ORDERS,count:1,
   proof:{mission:MOON1,region:'REGION_MOON_NAZIS_1',script:'blackSunCultOutpost1',startingCondition:d.startingCondition,crew,craft,terrain:'MOONBERIA',mapScript:'NOOBERIA',block:block.name,group:block.groups,itemPosition:itemPos[0],mapCommand:command,month:w.month},
   sourceFingerprint:snapshot.sourceFingerprint,sourceFiles:{factions:files['Piratez_Factions.rul'],globals:files['Piratez_Globals.rul'],planet:files['Piratez_Planet.rul'],maps:files['Piratez_Mapscripts.rul']},
   assumeMissionGeneration:true,assumeTransportAndEligibleLoadout:true,assumeMissionVictory:true,assumeFixedDocumentRecovery:true,researchOnly:true};
 }
 function blackSunHQ(w){
  const s=missionScripts.blackSunCultHQ,d=alienDeployments[MOON2],next=alienDeployments[THULEBASE],m=alienMissions[MOON2];
  const start=startingConditions[d?.startingCondition],terrain=terrains.THULEBASE,map=mapScripts.THULEBASE;
  const block=A(terrain?.mapBlocks).find(x=>x.name==='THULEBASE_08B');
  const itemPos=A(block?.items?.[DATABASE]);
  const command=A(map?.commands).findIndex(x=>x.type==='addBlock'&&x.size===1&&x.groups===7&&!x.executions);
  const crew=start&&crewFor(w,start),craft=start&&craftFor(w,start,crafts);
  if(w.pendingFree||w.completedMissions?.has(MOON2)||w.completedMissions?.has(THULEBASE)||count(w,DATABASE)>0||!s||!d||!next||!m||!start||!crew||!craft)return null;
  if(!Object.keys(s).every(k=>scriptFields.includes(k))||!scriptEligible(w,s,MOON2,'REGION_MOON_NAZIS_2'))return null;
  if(d.startingCondition!=='STR_STARCON_EXO'||d.nextStage!==THULEBASE||!contains(d.terrains,'MOONBERIA')||
     !contains(next.terrains,'THULEBASE')||!contains(m.waves?.filter(x=>x.objective===true).map(x=>x.ufo),'dummy')||
     !(weighted(m.raceWeights,w.month).STR_NAZIS>0))return null;
  if(!block||block.width!==10||block.length!==10||!contains([block.groups],7)||itemPos.length!==1||itemPos[0][2]!==1||command<0)return null;
  const group7=A(terrain.mapBlocks).filter(x=>contains([x.groups],7));
  if(group7.filter(x=>x.items?.[DATABASE]?.length).length!==1||
     A(map.commands).filter(x=>x.type==='addBlock'&&x.size===1&&x.groups===7&&!x.executions).length!==1)return null;
  return {type:'gdxBlackSunHQV164',deployment:MOON2,nextStage:THULEBASE,region:'REGION_MOON_NAZIS_2',script:'blackSunCultHQ',
   item:DATABASE,count:1,proof:{mission:MOON2,nextStage:THULEBASE,region:'REGION_MOON_NAZIS_2',script:'blackSunCultHQ',
    startingCondition:d.startingCondition,crew,craft,firstTerrain:'MOONBERIA',secondTerrain:'THULEBASE',mapScript:'THULEBASE',
    block:block.name,group:block.groups,itemPosition:itemPos[0],mapCommand:command,month:w.month},
   sourceFingerprint:snapshot.sourceFingerprint,sourceFiles:{factions:files['Piratez_Factions.rul'],globals:files['Piratez_Globals.rul'],planet:files['Piratez_Planet.rul'],maps:files['Piratez_Mapscripts.rul']},
   assume35PercentMissionGeneration:true,assumeTransportAndEligibleLoadout:true,assumeBothStageVictories:true,assumeFixedDatabaseRecovery:true,researchOnly:true};
 }
 function boss(w){
  const s=missionScripts.blackSunBossBattle,d=alienDeployments[BOSS],m=alienMissions[BOSS],start=startingConditions[d?.startingCondition];
  const u=units.STR_ZBOSS,armor=armors[u?.armor],terrain=terrains.ICEKING_CAVE_BOSSBATTLE,map=mapScripts.ICEKING_CAVE_BOSSBATTLE;
  const row=A(d?.data),ix=row.findIndex(x=>x.alienRank===21&&x.lowQty===1&&x.highQty===1&&x.dQty===0);
  const crew=start&&crewFor(w,start);
  const route=missionVerdict(data,w,BOSS_DONE,BOSS,'blackSunBossBattle');
  if(w.pendingFree||w.completedMissions?.has(BOSS)||count(w,ZCORPSE)>0||!s||!d||!m||!start||!crew||!route)return null;
  if(!Object.keys(s).every(k=>scriptFields.includes(k))||!scriptEligible(w,s,BOSS,'STR_ANTARCTICA'))return null;
  if(d.unlockedResearch!==BOSS_DONE||d.startingCondition!=='STR_STARCON_SHADOWLANDS_6'||
     !contains(d.terrains,'ICEKING_CAVE_BOSSBATTLE')||!(weighted(m.raceWeights,w.month).STR_RACE_QUEST>0)||
     !m.waves?.some(x=>x.objective===true&&x.count===1&&x.ufo===BOSS)||ix<0||row.length!==1)return null;
  if(!u||u.capturable!==false||u.canSurrender!==false||u.armor!=='ZBOSS_ARMOR'||
     !contains(armor?.corpseBattle,ZCORPSE)||!items[ZCORPSE])return null;
  if(!terrain||terrain.name!=='ICEKING_CAVE_BOSSBATTLE'||!map||A(map.commands).length!==15)return null;
  return {type:'gdxThuleBossVictoryV164',deployment:BOSS,research:BOSS_DONE,script:'blackSunBossBattle',corpse:ZCORPSE,count:1,
   proof:{mission:BOSS,region:'STR_ANTARCTICA',script:'blackSunBossBattle',startingCondition:d.startingCondition,crew,
    terrain:terrain.name,mapScript:map.type,spawnRow:ix,alienRank:row[ix].alienRank,spawnCount:row[ix].lowQty,
    unit:u.type,armor:u.armor,corpseBattle:armor.corpseBattle,month:w.month},
   sourceFingerprint:snapshot.sourceFingerprint,sourceFiles:{factions:files['Piratez_Factions.rul'],globals:files['Piratez_Globals.rul'],planet:files['Piratez_Planet.rul'],maps:files['Piratez_Mapscripts.rul'],armors:files['Piratez_Armors.rul']},
   assume100PercentScriptExecution:true,assumeMissionGeneration:true,assumeEligibleLoadout:true,assumeBossDefeated:true,assumeCorpseRecovered:true,researchOnly:true};
 }
 function apply(w,a){
  if(!['gdxBlackSunOutpostV164','gdxBlackSunHQV164','gdxThuleBossVictoryV164'].includes(a.type))return base.apply(w,a);
  try{
   assert(w.researchOnly&&w.sourceFingerprint===snapshot.sourceFingerprint&&!w.pendingFree);
   if(a.type==='gdxBlackSunOutpostV164'){
    assert.deepEqual(a,outpost(w));
    const r=applyCampaignStartStep(w,{type:'missionResearch',deployment:MOON1,script:'blackSunCultOutpost1',research:MOON_DONE,assumeOutcome:true},data);
    assert(r.ok,r.reason);assert(r.world.completedMissions?.has(MOON1)&&active(r.world,MOON_DONE));
    r.world.items[ORDERS]=count(r.world,ORDERS)+1;r.world.v164Outpost=a.proof;
    return {...r,assumed:true,notes:[...(r.notes||[]),'fixed-document:MOONBERIA/MOONBERIA20','conditional-strategic-mission-and-tactical-recovery']};
   }
   if(a.type==='gdxBlackSunHQV164'){
    assert.deepEqual(a,blackSunHQ(w));
    const z=structuredClone(w);z.completedMissions??=new Set();z.completedMissions.add(MOON2);z.completedMissions.add(THULEBASE);
    z.items[DATABASE]=count(z,DATABASE)+1;z.v164BlackSunHQ=a.proof;
    return {ok:true,world:z,assumed:true,notes:['raw-nextStage-edge:MOON_NAZIS_2->THULEBASE','fixed-document:THULEBASE/THULEBASE_08B','35-percent-mission-generation-and-two-stage-victory-conditional']};
   }
   assert.deepEqual(a,boss(w));
   const r=applyCampaignStartStep(w,{type:'missionResearch',deployment:BOSS,script:'blackSunBossBattle',research:BOSS_DONE,assumeOutcome:true},data);
   assert(r.ok,r.reason);assert(r.world.completedMissions?.has(BOSS)&&active(r.world,BOSS_DONE));
   r.world.items[ZCORPSE]=count(r.world,ZCORPSE)+1;r.world.v164ThuleBoss=a.proof;
   return {...r,assumed:true,notes:[...(r.notes||[]),'fixed-rank-21-ZBOSS-spawn','corpse-from-ZBOSS_ARMOR.corpseBattle','boss-victory-and-corpse-recovery-conditional']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,knight, outpost,blackSunHQ,boss,recipe};
}
