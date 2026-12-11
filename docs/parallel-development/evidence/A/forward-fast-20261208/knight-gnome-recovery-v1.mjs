import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/',native='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/';
const a70='STR_DOCTOR_X_A70',corpse='STR_CORPSE_DOCTOR_X_KNIGHT_GEO',gate='STR_MISSION_DEMON_BAIT',done='STR_DEMON_BAIT_TRAP_DONE',mission='STR_LOC_DEMON_BAIT_TRAP',script='demonBaiting',key='vehicleCorpse:STR_DOCTOR_X_A70:gnomeTrap:1';
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const source={deployment:mission,reward:'mission-success',startingCondition:'STR_STARCON_GNOMES_SHADOWTRAP',scripts:[{script,mode:'fixed',firstMonth:24,lastMonth:-1,executionOdds:33,researchPositive:[gate],researchNegative:[],itemPositive:[],itemNegative:[]}]};
function loadProof(){
 const files={};function read(root,n,needles){const b=readFileSync(root+n),s=b.toString('utf8').replace(/\r\n/g,'\n');for(const x of needles)assert(s.includes(x),n+': '+x);files[n]=sha(b);return s;}
 const r=read(raw,'Piratez.rul',['  - type: STR_ARMOR_DOCTOR_X_GNOME','  - type: STR_DOCTOR_X_A70','    armor: STR_ARMOR_DOCTOR_X_SORCERESS']);
 const f=read(raw,'Piratez_Factions.rul',['        STR_LOC_DEMON_BAIT_TRAP: 25','    executionOdds: 33','  - type: STR_LOC_DEMON_BAIT_TRAP','    enviroEffects: STR_ENVIRO_GNOMES_SHADOWTRAP']);
 read(raw,'Piratez_Globals.rul',['STR_ARMOR_DOCTOR_X_SORCERESS: STR_ARMOR_DOCTOR_X_GNOME','  - type: STR_STARCON_GNOMES_SHADOWTRAP','      - STR_DOCTOR_X_A70']);
 function block(s,h){const i=s.indexOf(h);assert(i>=0);const e=s.indexOf('\n  - ',i+1);return s.slice(i,e<0?undefined:e);}
 const arm=block(r,'  - type: STR_ARMOR_DOCTOR_X_GNOME\n');assert(arm.includes('    corpseBattle:\n      - '+corpse)&&!arm.includes('    corpseGeo:'));
 const item=block(f,'  - type: '+corpse+'\n');assert(item.includes('    battleType: 11')&&!/recover: false|recoverCorpse: false|scripts:|recoveryTransformations:/.test(item));
 const dep=block(f,'  - type: '+mission+'\n    startingCondition:');assert(dep.includes('    unlockedResearch: '+done)&&!dep.includes('    vipSurvivalPercentage:')&&!dep.includes('    nextStage:'));
 const sc=block(f,'  - type: '+script+'\n');assert(sc.includes('      24:\n')&&sc.includes('        '+mission+': 25')&&sc.includes('      '+gate+': true')&&sc.includes('    executionOdds: 33'));
 read(native,'Savegame/BattleUnit.cpp',['auto newArmor = enviro->getArmorTransformation(_armor);','_armor = newArmor;']);
 read(native,'Savegame/SavedBattleGame.cpp',['getEnviroEffects(),','rules->getArmor(),','BattleItem *item = new BattleItem(rule, getCurrentItemId());','item->setUnit(corpseFor);']);
 read(native,'Savegame/BattleItem.cpp',['_XCOMProperty(false)']);
 read(native,'Battlescape/BattlescapeGenerator.cpp',['addXCOMUnit(_save->createTempUnit(rule, FACTION_PLAYER, _unitSequence++))']);
 read(native,'Battlescape/UnitDieBState.cpp',['if (!_overKill)','createItemForTile(_unit->getArmor()->getCorpseBattlescape()[i], nullptr, _unit)']);
 read(native,'Mod/Armor.cpp',['_corpseGeoName = _corpseBattleNames[0];']);
 read(native,'Mod/RuleItem.cpp',['_recover(true), _recoverCorpse(true)']);
 read(native,'Mod/AlienDeployment.cpp',['_vipSurvivalPercentage(0)']);
 read(native,'Battlescape/DebriefingState.cpp',['if (rule->isRecoverable() && !bi->getXCOMProperty())','if (rule->isCorpseRecoverable())','addItemsToBaseStores(corpseUnit->getArmor()->getCorpseGeoscape(), base, 1, true);','recoverItems(battle->getTile(i)->getInventory(), base, craft);','addStat("STR_TANKS_DESTROYED", 1','addItemsToBaseStores(bunit->getType(), base, 1, false);']);
 return {schema:'XPZ_GNOME_KNIGHT_CORPSE_V1',files,source,vehicle:a70,corpse,quantity:1,policy:'Conditional vehicle deployed, transformed, killed without overkill, remaining squad wins and recovers corpse. A70 permanently consumed; no actual battle certification.'};
}
export const step=month=>({type:'gnomeKnightCorpse',month,script,mission,key,assumeEligibleGnomeSquad:true,assumeTransport:true,assumeOutcome:true,assumeFullVictory:true,assumeVehicleDeath:true,assumeNoOverkill:true,assumeCorpseRecovery:true});
export function addSource(d){const proof=loadProof();assert(d.sourceItemIds.has(corpse)&&d.sourceItemIds.has(a70));const old=d.missionResearchSources[done]??[];return {...d,gnomeKnightProof:proof,missionResearchSources:{...d.missionResearchSources,[done]:[...old.filter(x=>x.deployment!==mission),source]}}}
export function applyCorpse(w,s,d,origin){
 const fail=reason=>({ok:false,world:w,reason});const e=step(w.month);
 if(JSON.stringify(d.gnomeKnightProof?.source)!==JSON.stringify(source)||Object.keys(s).sort().join()!==Object.keys(e).sort().join()||Object.keys(e).some(k=>s[k]!==e[k]))return fail('gnome corpse proof mismatch');
 if(w.month<24||!active(w,gate)||!active(w,a70)||w.items[a70]!==1||w.pendingFree||w.mapClaimKeys.includes(key)||w.items[corpse]>0)return fail('gnome corpse prerequisites or duplicate');
 let res;
 if(active(w,done)){res={ok:true,world:structuredClone(w),notes:[],assumed:true};}
 else res=origin(w,{type:'missionResearch',research:done,deployment:mission,script,assumeOutcome:true},d);
 if(!res.ok||!active(res.world,done)||res.world.pendingFree)return fail(res.reason??'mission completion rejected');
 const n=res.world;n.items[a70]-=1;n.items[corpse]=(n.items[corpse]||0)+1;n.mapClaimKeys.push(key);
 return {...res,world:n,assumed:true,notes:[...(res.notes??[]),'A70 consumed; transformed gnome armor corpse maps to knight corpse; conditional full mission success and intact recovery']};
}
export function patchCore(b){let s=Buffer.isBuffer(b)?b.toString('utf8'):String(b);function edit(a,b){assert.equal(s.split(a).length,2);s=s.replace(a,b);}edit("'missionRecovery','prissBounty'","'missionRecovery','prissBounty','gnomeKnightCorpse'");edit("const before=current(),result=step.type==='a70Rescue'?","const before=current(),result=step.type==='gnomeKnightCorpse'?globalThis.__xpzGnomeApply(before,step,data,applyOriginWitnessStep):step.type==='a70Rescue'?");return s;}
