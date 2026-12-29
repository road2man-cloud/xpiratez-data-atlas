// followup-95: two specific source-bound mission receipts in disposable replay only.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rawPins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Armors.rul':'4c8956ae97ea267a6545cc2456fb677373a9148a951a6a154db3829ceac294bc','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a','Piratez_Mapscripts.rul':'3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b','Piratez_Globals.rul':'edb8bcb32e37592bade81150e2cc7b42f3ec8b85b9a892cc015698a5168f2104'};
const nativePins={'Battlescape/BattlescapeGenerator.cpp':'74c9ba9aebfb88b402204bb569f94ae4a75f98c1cc9acc06c68c0a24fe264db3','Battlescape/DebriefingState.cpp':'1232e938abaa18746b09529f5e3581b9b8ef17ea2acfd3bb87f133db0f55326a','Mod/Unit.cpp':'543fbdbaa5eb322dc2230e53d1a9590abd830bda83b7a730694b699a1810af06','Mod/AlienRace.cpp':'41ebcd77e9789a77a7cfee583bfb51378b9255454ff34919efa84ccd19d7c5a7','Savegame/SavedGame.cpp':'ea740bca12f3fc678f4122bedcb1c14c8c4f0f1ad3cb3494805723125d747bd5'};
const standardPin='d1cdc6021ee5ad27033a3471de53ca1807b7bf8f992cd5f38f626eb640d016ec',metadataPin='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
export const leaderStep={type:'captureAcademyPassengerLeader',mission:'STR_MISSION_PASSENGER_ACADEMY',script:'academyNotAngry',region:'REGION_WORLD_ACADEMY',deployment:'STR_VESSEL_HOPPER_ACADEMY',race:'STR_SECTOID_NONCOM',rank:1,captures:{STR_SECTOID_LEADER:1},assumeOccurrence:true,assumeAccessibleIntactCraft:true,assumeCraftAndCrewReady:true,assumeMissionSuccess:true,assumeLiveExtraction:true,assumeRetainedOperationalJail:true,assumeOneFreeContainmentSlot:true,sourceHashes:rawPins};
export const prisonStep={type:'recoverGdxPrisonDocument',mission:'STR_LOC_GDX_PRISON',script:'gdxPrisonMission',region:'REGION_LOC_GDX_PRISON',deployment:'STR_LOC_GDX_PRISON',race:'STR_SECTOID_HOUSE',terrain:'GDX_PRISON',mapScript:'GDX_PRISON',block:'ABASE_03',item:'STR_GDX_005',count:1,assumeOccurrence:true,assumeAccessibleMission:true,assumeAllowedCraft:'STR_AIRBUS',assumeAllowedCrewAndStartingRestrictions:true,assumeMissionSuccess:true,assumeIntactDocumentRecovered:true,sourceHashes:rawPins};
export const prisonResearchStep={type:'missionResearch',deployment:'STR_LOC_GDX_PRISON',script:'gdxPrisonMission',research:'STR_LOC_GDX_PRISON_DONE',assumeOutcome:true};
export function applyLeaderPrisonProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const read=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8').replace(/\r\n/g,'\n');};
 const raw=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>[f,read(path.join(rawRoot,f),h)])),native=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>[f,read(path.join(nativeRoot,f),h)]));
 const R=raw['Piratez.rul'],F=raw['Piratez_Factions.rul'],P=raw['Piratez_Planet.rul'],A=raw['Piratez_Armors.rul'],M=raw['Piratez_Mapscripts.rul'],G=raw['Piratez_Globals.rul'];
 const blocks=(t,tag,id)=>[...t.matchAll(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','gm'))].map(x=>x[0]);
 const get=(t,tag,id,re)=>{const a=blocks(t,tag,id).filter(x=>re.test(x));assert.equal(a.length,1,id);return a[0];};
 const s=get(F,'type',leaderStep.script,/missionWeights:/),m=get(F,'type',leaderStep.mission,/raceWeights:/),dep=get(F,'type',leaderStep.deployment,/data:/);
 assert.match(s,/STR_MISSION_PASSENGER_ACADEMY: 100/);assert.match(s,/REGION_WORLD_ACADEMY: 100/);assert.match(s,/STR_ACADEMY_ANGRY: false/);assert.match(s,/firstMonth: 4\s+executionOdds: 33/);assert(!/lastMonth:|minDifficulty:|maxDifficulty:/.test(s));
 assert.match(m,/STR_SECTOID_NONCOM: 95\s+STR_ZOMBIE_SMART: 5/);assert.match(m,/ufo: STR_VESSEL_HOPPER_ACADEMY/);
 assert.match(get(P,'type',leaderStep.region,/missionZones:/),/missionZones: \*SECTION_GLOBAL_MISSION_ZONES/);
 const ufo=get(F,'type',leaderStep.deployment,/battlescapeTerrainData:/);assert(!/missionCustomDeploy:|raceBonus:\s+STR_SECTOID_NONCOM:/.test(ufo));assert(!/customUnitType:|\n    race:/.test(dep));assert.match(dep,/alienRank: 1\s+lowQty: 1\s+highQty: 1\s+dQty: 0/);
 const members=[...get(F,'id',leaderStep.race,/members:/).matchAll(/^      - (STR_\w+)/gm)].map(x=>x[1]);assert.equal(members[1],'STR_SECTOID_LEADER');
 const u=get(F,'type','STR_SECTOID_LEADER',/stats:/);assert.match(u,/armor: SECTOID_ARMOR_P4/);assert.match(u,/canSurrender: true/);assert(!/capturable: false|\n    liveAlien:/.test(u));
 const a=get(A,'type','SECTOID_ARMOR_P4',/corpseBattle:/);assert.match(a,/corpseBattle:\s+- STR_ACADEMY_4_CORPSE_BATTLE/);assert(!/recover: false/.test(get(F,'type','STR_ACADEMY_4_CORPSE_BATTLE',/battleType:/)));
 const std=read(path.resolve(rawRoot,'../../../../standard/xcom1/items.rul'),standardPin),md=read(path.resolve(rawRoot,'../metadata.yml'),metadataPin);assert.match(md,/master: xcom1/);
 assert.match(get(std,'type','STR_SECTOID_LEADER',/liveAlien:/),/recover: true\s+liveAlien: true/);
 assert.match(R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0],/- type: STR_JAIL\s+x: 1\s+y: 5/);assert.match(get(R,'type','STR_JAIL',/aliens:/),/aliens: 15/);
 assert.match(native['Mod/Unit.cpp'],/_liveAlien = mod->getItem\(_type, false\)/);assert.match(native['Mod/Unit.cpp'],/_capturable\(true\)/);assert.match(native['Mod/AlienRace.cpp'],/return _members\[id\]/);assert.match(native['Battlescape/BattlescapeGenerator.cpp'],/race->getMember\(dd.alienRank\)/);assert.match(native['Battlescape/DebriefingState.cpp'],/getAvailableContainment\(ruleLiveAlienItem->getPrisonType\(\)\)/);
 assert.match(native['Battlescape/DebriefingState.cpp'],/addItemsToBaseStores\(ruleLiveAlienItem, base, 1, false\)/);
 const ps=get(F,'type',prisonStep.script,/missionWeights:/),pm=get(F,'type',prisonStep.mission,/raceWeights:/),pd=get(F,'type',prisonStep.deployment,/data:/);
 assert.match(ps,/STR_LOC_GDX_PRISON: 100/);assert.match(ps,/REGION_LOC_GDX_PRISON: 100/);assert.match(ps,/STR_GDX_004: true\s+STR_LOC_GDX_PRISON_DONE: false\s+useTable: false\s+executionOdds: 100/);
 assert.match(pm,/STR_SECTOID_HOUSE: 100/);assert.match(pd,/startingCondition: STR_STARCON_PRISON/);assert.match(pd,/unlockedResearch: STR_LOC_GDX_PRISON_DONE/);assert.match(pd,/terrains:\s+- GDX_PRISON/);
 assert.match(get(P,'type',prisonStep.region,/missionZones:/),/\[.*?, -14\]/);assert.match(P,/- id: -14\s+deployments:\s+STR_LOC_GDX_PRISON: 100/);
 const sc=get(G,'type','STR_STARCON_PRISON',/allowedSoldierTypes:/);assert.match(sc,/allowedCraft:\s+- STR_AIRBUS(?:\n|$)/);assert.match(sc,/allowedSoldierTypes:\s+- STR_SOLDIER(?:\n|$)/);
 const terrain=get(P,'name','GDX_PRISON',/mapBlocks:/);assert.match(terrain,/script: GDX_PRISON/);
 const mapBlocks=terrain.split(/^      - name: /m).slice(1);const groups7=mapBlocks.filter(x=>/^        groups: 7$/m.test(x));assert.equal(groups7.length,1);assert.match(groups7[0],/^ABASE_03\n/);assert.match(groups7[0],/width: 20\s+length: 20\s+groups: 7/);assert.match(groups7[0],/STR_GDX_005:\s+- \[15, 2, 1\]/);assert.equal((terrain.match(/STR_GDX_005:/g)||[]).length,1);
 const ms=get(M,'type','GDX_PRISON',/commands:/);assert.equal((ms.match(/groups: 7/g)||[]).length,1);assert.match(ms,/- type: addBlock\s+groups: 7\s+size: 2\s+rects:\s+- \[0,0,2,2\]\s+executions: 1/);
 const item=get(R,'type','STR_GDX_005',/categories:/);assert(!/recover: false|fixedWeapon: true/.test(item));assert.match(get(R,'name','STR_GDX_005',/needItem:/),/needItem: true\s+destroyItem: true/);
 assert.match(native['Battlescape/DebriefingState.cpp'],/if \(success && ruleDeploy && base\)[\s\S]*?handleResearchUnlockedByMissions/);assert.match(native['Battlescape/DebriefingState.cpp'],/recoverItems\(battle->getTile\(i\)->getInventory\(\), base, craft\)/);assert.match(native['Savegame/SavedGame.cpp'],/SavedGame::handleResearchUnlockedByMissions[\s\S]*?addFinishedResearch\(research, mod, base, true\)/);
 const p=path.join(root,'public/research-v2/forward/forward-core.js'),before=fs.readFileSync(p),t=before.toString('utf8');
 const hook=[
 'const leaderPrisonExpected='+JSON.stringify({[leaderStep.type]:leaderStep,[prisonStep.type]:prisonStep})+';',
 'const leaderPrisonAward='+JSON.stringify(prisonResearchStep)+';',
 'function sameLeaderPrison(a,b){return a===b||a&&b&&typeof a==="object"&&typeof b==="object"&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&sameLeaderPrison(a[k],b[k]));}',
 'function leaderPrisonReplay(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason}),act=id=>input.researched.has(id)&&!input.disabled.has(id);',
 ' if(!sameLeaderPrison(step,leaderPrisonExpected[step.type])||history.some(h=>h.step?.type===step.type)||input.pendingFree||input.difficulty!==1||!input.inventoryKnown||!history.some(h=>h.step?.type==="retainStartingAssets"))return fail("leader/prison source or assumptions invalid");',
 ' if(data.meta?.source?.metadataSha256!=="'+metadataPin+'"||!Object.entries(step.sourceHashes).every(([file,sha256])=>arr(data.meta?.source?.rules).some(x=>x.file===file&&x.sha256===sha256)))return fail("leader/prison source pin mismatch");',
 ' const world=structuredClone(input);',
 ' if(step.type==="captureAcademyPassengerLeader"){',
 '  if(input.month<4||act("STR_ACADEMY_ANGRY")||!act("STR_PERSUASION")||(input.items.STR_SECTOID_LEADER??0)!==0||!data.sourceItemIds.has("STR_SECTOID_LEADER"))return fail("passenger gate or inventory invalid");',
 '  world.items.STR_SECTOID_LEADER=1;return {ok:true,world,assumed:true,notes:["academyNotAngry -> passenger mission -> intact academy hopper, noncom rank1. Actual occurrence, accessible intact craft, success/live extraction, crew and free retained jail slot assumed. No other loot or battle expenses credited."]};',
 ' }',
 ' if(!act("STR_GDX_004")||act("STR_LOC_GDX_PRISON_DONE")||(input.items.STR_GDX_005??0)!==0||!data.sourceItemIds.has("STR_GDX_005"))return fail("prison research gate or document inventory invalid");',
 ' const map=arr(data.itemSupply?.STR_GDX_005?.mapLoot?.sources).find(x=>x.terrain==="GDX_PRISON"&&x.mapScript==="GDX_PRISON"&&x.block==="ABASE_03"&&x.count===1&&x.blockSelection==="soleCandidateForAddBlock"&&arr(x.missionPaths).some(p=>p.deployment==="STR_LOC_GDX_PRISON"&&p.script==="gdxPrisonMission"));if(!map)return fail("original fixed document projection absent");',
 ' world.items.STR_GDX_005=1;return {ok:true,world,assumed:true,notes:["One intact fixed prison document recovered under explicitly assumed allowed crew/craft, successful mission and extraction; mission success research must immediately follow. Other loot, casualties, travel and cost not modeled."]};',
 '}'
 ].join('\n')+'\n';
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
 let out=replace(t,'const allowed=new Set([','const allowed=new Set(["captureAcademyPassengerLeader","recoverGdxPrisonDocument",');
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,'const result=Object.hasOwn(cultureExpected,step.type)?','const last=snapshots.at(-1)?.step;const isPrisonAward=step.type==="missionResearch"&&step.deployment==="STR_LOC_GDX_PRISON";if(last?.type==="recoverGdxPrisonDocument"&&!sameLeaderPrison(step,leaderPrisonAward)||isPrisonAward&&(last?.type!=="recoverGdxPrisonDocument"||!sameLeaderPrison(step,leaderPrisonAward)))return {ok:false,reason:"Prison receipt and success research must be paired"};const result=Object.hasOwn(leaderPrisonExpected,step.type)?leaderPrisonReplay(data,snapshots,before,step):Object.hasOwn(cultureExpected,step.type)?');
 fs.writeFileSync(p,out);return {rawPins,nativePins,standardPin,metadataPin,beforeSha256:sha(before),afterSha256:sha(Buffer.from(out)),source:{passenger:{firstMonth:4,odds:33,raceWeight:[95,100],rank:1,lowQty:1,highQty:1,jailCapacity:15},prison:{odds:100,block:'ABASE_03',count:1,startingCondition:'STR_STARCON_PRISON',allowedCraft:'STR_AIRBUS'}},scope:'Conditional specific mission receipts only. No actual native gameplay, travel, troop loadout, combat, casualties, score, containment availability or economics certified.'};
}
