// V160: raw nextStage mission award, with no synthetic research flags.
// Scope limited to the GDX canyon -> house route.
import assert from 'node:assert/strict';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const weighted=(t,m)=>t?.[Object.keys(t||{}).map(Number).filter(k=>k<=m).sort((a,b)=>b-a)[0]]||{};
const ROOT='STR_LOC_GDX_CANYON_OF_DEATH',END='STR_LOC_GDX_HOUSE',REWARD='STR_LOC_GDX_HOUSE_DONE';
export function createGdxHouseSupply(data,snapshot,raw,base){
 const {items,units,armors,alienRaces,terrains,mapScripts,alienMissions,alienDeployments,missionScripts,crafts,startingConditions,files}=raw;
 const s=missionScripts.gdxResidenceMission,m=alienMissions[ROOT],a=alienDeployments[ROOT],b=alienDeployments[END];
 const fields=['type','name','missionWeights','regionWeights','researchTriggers','useTable','executionOdds','startDelay','randomDelay','firstMonth','lastMonth'];
 const valid=!!s&&!!m&&!!a&&!!b&&Object.keys(s).every(k=>fields.includes(k))&&s.useTable===false&&a.nextStage===END&&!b.nextStage&&b.unlockedResearch===REWARD&&b.missionBountyItem==='STR_FOWLER_SWORD'&&A(m.waves).some(x=>x.count>0&&x.objective===true)&&a.startingCondition==='STR_STARCON_NOLANDTANKS'&&!b.startingCondition&&items.STR_FOWLER_SWORD?.recover!==false&&!!items.STR_FOWLER_SWORD;
 const route=valid?{deployment:END,reward:'mission-success',startingCondition:a.startingCondition,scripts:[{script:'gdxResidenceMission',firstMonth:s.firstMonth??0,lastMonth:s.lastMonth??null,executionOdds:s.executionOdds??100,researchPositive:Object.entries(s.researchTriggers||{}).filter(([,v])=>v===true).map(([k])=>k),researchNegative:Object.entries(s.researchTriggers||{}).filter(([,v])=>v===false).map(([k])=>k),itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],otherConditions:{}}]}:null;
 function house(w,enhanced=true){
  if(!valid||w.pendingFree||w.completedMissions?.has(END)||w.completedMissions?.has(ROOT)||w.researched.has(REWARD)||w.disabled.has(REWARD)||!Number.isInteger(w.month)||!(weighted(s.missionWeights,w.month)[ROOT]>0)||!(weighted(m.raceWeights,w.month).STR_NAZIS>0)||Object.entries(s.researchTriggers||{}).some(([k,v])=>typeof v!=='boolean'||active(w,k)!==v))return null;
  const spec=route.scripts[0],v=eventScriptVerdict({...spec,mode:'fixed',eventId:'MISSION:'+END},w,{mode:'current'});
  if(v.blocked.length||v.unknown.length)return null;
  const c=startingConditions[a.startingCondition];if(!c||Object.keys(c).some(k=>!['type','name','defaultArmor','forbiddenArmors','allowedVehicles'].includes(k)))return null;
  const crew=w.soldiers.find(x=>!x.state.retired&&Object.entries(c.defaultArmor?.[x.state.soldierType]||{}).some(([id,n])=>n===100&&!A(c.forbiddenArmors).includes(id)));
  const craft=['STR_AIRBUS_STANDARD','STR_PIRANHA_AIRBIKE','STR_BALOON'].find(id=>crafts[id]?.costBuy>0&&crafts[id].soldiers>0&&A(crafts[id].requires).every(k=>active(w,k)));
  if(!crew||!craft)return null;
  const baseAction={type:'gdxHouseVictoryV160',research:REWARD,loot:{item:'STR_FOWLER_SWORD',count:1},proof:{script:'gdxResidenceMission',mission:ROOT,stages:[ROOT,END],race:'STR_NAZIS',startingCondition:a.startingCondition,crew:crew.id,soldierType:crew.state.soldierType,craft,month:w.month},sourceFingerprint:snapshot.sourceFingerprint,sourceFiles:{factions:files['Piratez_Factions.rul'],globals:files['Piratez_Globals.rul']},researchOnly:true,assumeMissionGeneration:true,assumePurchasedTransportAndEligibleLoadout:true,assumeBothStageVictories:true,assumeBountyRecovery:true};
  if(!enhanced)return baseAction;
  const t=terrains?.GDX_HOUSE,bs=A(t?.mapBlocks),ms=mapScripts?.[t?.script],cmd=A(ms?.commands)[0],book='STR_BOOK_OF_SORCERY',mage='STR_NAZI_MAGE',u=units?.[mage],i=items[mage],armor=armors?.[u?.armor];
  if(!A(b.terrains).includes('GDX_HOUSE')||bs.length!==1||bs[0].name!=='GDX_HOUSE'||bs[0].width!==30||bs[0].length!==30||bs[0].groups!==1||A(ms?.commands).length!==1||cmd.type!=='addBlock'||cmd.groups!==1||cmd.size!==3||cmd.executions!==1||Object.keys(cmd).some(k=>!['type','groups','size','executions'].includes(k))||A(bs[0].items?.[book]).length!==1||!items[book]||items[book].recover===false)return baseAction;
  const rows=A(b.data),rowIndex=rows.findIndex(r=>r.lowQty===1&&r.highQty===1&&r.dQty===0&&alienRaces?.STR_NAZIS?.members?.[r.alienRank]===mage);
  if(rowIndex<0||i?.liveAlien!==true||i.recover!==true||u?.canSurrender!==true||u.capturable===false||u.immuneToStun===true||armor?.immuneToStun===true||i.recoveryTransformations||u.spawnUnit)return baseAction;
  return {...baseAction,type:'gdxHouseRecoveryV160',extraLoot:{[book]:1,[mage]:1},recoveryProof:{terrain:t.name,block:bs[0].name,mapScript:t.script,command:0,bookCount:1,mageRowIndex:rowIndex,mageRank:rows[rowIndex].alienRank,mageArmor:u.armor},sourceFiles:{...baseAction.sourceFiles,planet:files['Piratez_Planet.rul'],maps:files['Piratez_Mapscripts.rul']},assumeFixedBookRecovery:true,assumeNonlethalMageCaptureAndDetention:true};
 }
 function apply(w,step){
  if(!['gdxHouseVictoryV160','gdxHouseRecoveryV160'].includes(step.type))return base.apply(w,step);
  try{
   assert(w.researchOnly&&w.sourceFingerprint===snapshot.sourceFingerprint);
   assert.deepEqual(step,house(w,step.type==='gdxHouseRecoveryV160'));
   // The ordinary index lacks the terminal-stage script. Bind it only to
   // this verified nextStage edge, not to the global data or live save.
   const local={...data,missionResearchSources:{...data.missionResearchSources,[REWARD]:[route]}};
   const r=applyCampaignStartStep(w,{type:'missionResearch',deployment:END,script:step.proof.script,research:REWARD,assumeOutcome:true},local);
   assert(r.ok,r.reason);assert(active(r.world,REWARD)&&r.world.completedMissions.has(END));
   r.world.completedMissions.add(ROOT);
   r.world.items[step.loot.item]=(r.world.items[step.loot.item]||0)+step.loot.count;
   for(const [id,n] of Object.entries(step.extraLoot||{}))r.world.items[id]=(r.world.items[id]||0)+n;
   r.world.v160House=step.proof;
   return {...r,assumed:true,notes:[...(r.notes||[]),'raw-nextStage-edge','one-use-terminal-mission-bounty','two-stage-combat-transport-and-recovery-conditional']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,house,victory:(w,id)=>id===REWARD?house(w):base.victory(w,id)};
}
