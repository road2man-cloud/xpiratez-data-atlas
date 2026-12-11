import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const raw='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/',native='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/';
const mission='STR_LOC_THULE_BOSSBATTLE',done=mission+'_DONE',gate='STR_GDX_133',corpse='STR_ZBOSS_CORPSE',script='blackSunBossBattle',key='thuleBoss:corpse:1';
const source={deployment:mission,reward:'mission-success',startingCondition:'STR_STARCON_SHADOWLANDS_6',scripts:[{script,mode:'fixed',firstMonth:0,lastMonth:-1,executionOdds:100,researchPositive:[gate],researchNegative:[done],itemPositive:[],itemNegative:[]}]};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
function prove(){const files={};function load(root,n,need=[]){const b=readFileSync(root+n),t=b.toString('utf8').replace(/\r\n/g,'\n');files[n]=createHash('sha256').update(b).digest('hex');for(const x of need)assert(t.includes(x),n+': '+x);return t;}
const f=load(raw,'Piratez_Factions.rul'),a=load(raw,'Piratez_Armors.rul'),r=load(raw,'Piratez.rul');
function block(s,h){const i=s.indexOf(h+'\n');assert(i>=0,h);const j=s.indexOf('\n  - ',i+1);return s.slice(i,j<0?undefined:j);}
const sc=block(f,'  - type: '+script);assert(sc.includes(mission+': 100')&&sc.includes(gate+': true')&&sc.includes(done+': false')&&sc.includes('executionOdds: 100'));
const mi=block(f,'  - type: '+mission+'\n    objective: 3');assert(mi.includes('STR_RACE_QUEST: 100'));
const dep=block(f,'  - type: '+mission+'\n    startingCondition: STR_STARCON_SHADOWLANDS_6');assert(dep.includes('unlockedResearch: '+done)&&dep.includes('alienRank: 21\n        lowQty: 1\n        highQty: 1\n        dQty: 0')&&!dep.includes('nextStage:'));
const race=block(f,'  - id: STR_RACE_QUEST'),members=[...race.matchAll(/^      - (STR_\w+)$/gm)].map(x=>x[1]);assert.equal(members[21],'STR_ZBOSS');
assert(block(f,'  - type: STR_ZBOSS\n    race: STR_NAZIS').includes('armor: ZBOSS_ARMOR'));
const armor=block(a,'  - type: ZBOSS_ARMOR');assert(armor.includes('corpseBattle:\n      - '+corpse)&&!armor.includes('corpseGeo:'));
const item=block(f,'  - type: '+corpse);assert(item.includes('battleType: 11')&&!/recover: false|recoverCorpse: false|recoveryTransformations:/.test(item));assert(block(r,'  - name: '+corpse).includes('destroyItem: true'));
load(raw,'Piratez_Globals.rul',['  - type: STR_STARCON_SHADOWLANDS_6']);
load(native,'Battlescape/UnitDieBState.cpp',['if (!_overKill)','createItemForTile(_unit->getArmor()->getCorpseBattlescape()[i], nullptr, _unit)']);
load(native,'Mod/Armor.cpp',['_corpseGeoName = _corpseBattleNames[0];']);
load(native,'Mod/RuleItem.cpp',['_recover(true), _recoverCorpse(true)']);
load(native,'Battlescape/DebriefingState.cpp',['if (rule->isRecoverable() && !bi->getXCOMProperty())','if (rule->isCorpseRecoverable())','addItemsToBaseStores(corpseUnit->getArmor()->getCorpseGeoscape(), base, 1, true);']);
const e=load(raw,'Piratez_Events.rul');assert(block(e,'  - name: STR_GDX_135_EVENT').includes('researchList: [STR_GDX_135]'));const es=block(e,'  - type: STR_GDX_135_EVENT');for(const id of ['STR_GDX_108','STR_GDX_134','STR_ORIGINAL_KNIGHTS_OF_CYDONIA','STR_INTERPLANETARY_CRAFT','STR_CYDONIA_OR_BUST','STR_PSI_INITIATION'])assert(es.includes(id+': true'));assert(es.includes('STR_GDX_135: false')&&es.includes('executionOdds: 100'));
return {schema:'XPZ_THULE_BOSS_RECOVERY_V1',files,source,corpse,quantity:1,policy:'Conditional eligible squad and transport, full victory, no overkill and recovery; actual battle not observed.'};}
export function addThule(d){const proof=prove();assert(d.sourceItemIds.has(corpse));return {...d,thuleProof:proof,missionResearchSources:{...d.missionResearchSources,[done]:[...(d.missionResearchSources[done]??[]).filter(x=>x.deployment!==mission),source]}};}
export const thuleStep=month=>({type:'thuleBossRecovery',month,mission,script,receiptKey:key,assumeEligibleSquad:true,assumeTransport:true,assumeOutcome:true,assumeFullVictory:true,assumeNoOverkill:true,assumeCorpseRecovery:true});
export function applyThule(w,s,d,origin){const fail=reason=>({ok:false,world:w,reason});if(!eq(s,thuleStep(w.month))||!eq(d.thuleProof?.source,source)||w.pendingFree||!active(w,gate)||active(w,done)||w.disabled.has(done)||w.mapClaimKeys.includes(key)||w.items[corpse]>0)return fail('thule prerequisites or duplicate');const res=origin(w,{type:'missionResearch',research:done,deployment:mission,script,assumeOutcome:true},d);if(!res.ok||!active(res.world,done)||res.world.pendingFree)return fail(res.reason??'thule completion mismatch');res.world.items[corpse]=(res.world.items[corpse]||0)+1;res.world.mapClaimKeys.push(key);return {...res,assumed:true,notes:[...(res.notes??[]),'One conditional intact ZBOSS corpse and mission completion']};}
