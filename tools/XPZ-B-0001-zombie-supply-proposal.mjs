// followup-116: original retained type-2 containment and distinct month-21 zombie mission.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Armors.rul':'4c8956ae97ea267a6545cc2456fb677373a9148a951a6a154db3829ceac294bc','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a'};
const nativePins={'Battlescape/BattlescapeGenerator.cpp':'74c9ba9aebfb88b402204bb569f94ae4a75f98c1cc9acc06c68c0a24fe264db3','Battlescape/DebriefingState.cpp':'1232e938abaa18746b09529f5e3581b9b8ef17ea2acfd3bb87f133db0f55326a','Mod/Unit.cpp':'543fbdbaa5eb322dc2230e53d1a9590abd830bda83b7a730694b699a1810af06','Mod/AlienRace.cpp':'41ebcd77e9789a77a7cfee583bfb51378b9255454ff34919efa84ccd19d7c5a7'};
const standardPin='d1cdc6021ee5ad27033a3471de53ca1807b7bf8f992cd5f38f626eb640d016ec';
export const zombieStep={type:'recoverCivicZombieSpecimens',mission:'STR_LOC_PREPPERS',deployment:'STR_LOC_PREPPERS',script:'prepperBunkerLate',region:'REGION_PREPPERS',race:'STR_ZOMBIE',month:21,live:{STR_ZOMBIE_STERILE_TERRORIST:1,STR_ZOMBIE_GRUBAS_TERRORIST:1},corpses:{STR_ZOMBIE_STERILE_CORPSE:1,STR_ZOMBIE_GRUBAS_CORPSE:1},assumeOccurrence:true,assumeMissionSuccess:true,assumeCraftAndCrewReady:true,assumeRank14ExtraSpawns:2,assumeSeparateLiveAndDeadUnits:true,assumeIntactCorpseRecovery:true,assumeOriginalBurrowRetained:true,assumeTwoFreeType2Slots:true,sourceHashes:pins};
export const freshMedicStep={type:'captureCivicFreshMedic',mission:'STR_LOC_ACADEMY_OUTPOST',deployment:'STR_LOC_ACADEMY_OUTPOST_TEMPERATE',script:'academyOutpost',region:'REGION_ACADEMY_OUTPOST_TEMPERATE',race:'STR_SECTOID_NONCOM',month:21,captures:{STR_SECTOID_MEDIC:1},assumeOccurrence:true,assumeMissionSuccess:true,assumeLiveExtraction:true,assumeCraftAndCrewReady:true,assumeOriginalJailRetained:true,assumeFreeContainmentSlot:true,sourceHashes:pins};
export function applyZombieSupplyProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const read=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8').replace(/\r\n/g,'\n');};
 const raw=Object.fromEntries(Object.entries(pins).map(([f,h])=>[f,read(path.join(rawRoot,f),h)]));
 const N=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>[f,read(path.join(nativeRoot,f),h)]));
 const R=raw['Piratez.rul'],F=raw['Piratez_Factions.rul'],A=raw['Piratez_Armors.rul'],P=raw['Piratez_Planet.rul'];
 const get=(t,tag,id,re)=>{const a=t.split(/(?=^  - (?:type|name|id): )/m).filter(b=>b.startsWith('  - '+tag+': '+id+'\n')&&re.test(b));assert.equal(a.length,1,id);return a[0];};
 const sc=get(F,'type','prepperBunkerLate',/missionWeights:/);assert.match(sc,/firstMonth: 16\s+missionWeights:\s+0:\s+STR_LOC_PREPPERS: 100\s+regionWeights:\s+0:\s+REGION_PREPPERS: 100/);
 assert.match(sc,/executionOdds: 10\s+researchTriggers:\s+STR_HUMAN_RETICULAN_ALLIANCE: false/);assert(!/\n    (lastMonth|minScore|maxScore|minDifficulty|maxDifficulty|itemTriggers):/.test(sc));
 const m=get(F,'type','STR_LOC_PREPPERS',/raceWeights:/);assert.match(m,/12:\s+STR_APOCALYPSE_CULT: 40\s+STR_BANDIT: 15\s+STR_SPARTANS: 30\s+STR_ZOMBIE: 15\s+waves: \*dummyWave/);assert.match(m,/spawnZone: 0/);
 assert.match(get(P,'type','REGION_PREPPERS',/missionZones:/),/, -74\]/);assert.match(P,/- id: -74\s+deployments:\s+STR_LOC_PREPPERS: 100/);
 const dep=get(F,'type','STR_LOC_PREPPERS',/\n    data:/);assert(!/\n    race:|customUnitType:/.test(dep));
 assert.match(dep,/alienRank: 14\s+lowQty: 0\s+highQty: 5\s+dQty: 2/);assert.match(dep,/alienRank: 10\s+lowQty: 6\s+highQty: 16\s+dQty: 6/);
 const race=get(F,'id','STR_ZOMBIE',/membersRandom:/),members=[...race.split('    membersRandom:')[1].matchAll(/^      - \[([^\]]+)\]/gm)].map(x=>x[1]);
 assert.equal(members[14],'STR_ZOMBIE_GRUBAS_TERRORIST');assert.equal(members[10],'STR_ZOMBIE_STERILE_TERRORIST');
 const start=R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];assert.match(start,/- type: STR_BURROW\s+x: 3\s+y: 5/);assert.match(get(R,'type','STR_BURROW',/mapName:/),/aliens: 10\s+prisonType: 2/);
 for(const kind of ['STERILE','GRUBAS']){
  const live='STR_ZOMBIE_'+kind+'_TERRORIST',corpse='STR_ZOMBIE_'+kind+'_CORPSE',armor='ZOMBIE_'+kind+'_ARMOR';
  assert.match(get(F,'type',live,/liveAlien:/),/recover: true\s+liveAlien: true\s+prisonType: 2/);
  const u=get(F,'type',live,/stats:/);assert.match(u,new RegExp('armor: '+armor));assert(!/capturable: false/.test(u));
  assert.match(get(A,'type',armor,/corpseBattle:/),new RegExp('corpseBattle:\\s+- '+corpse));
  assert(!/recover: false/.test(get(F,'type',corpse,/battleType: 11/)));
  for(const id of [live,corpse])assert.match(get(R,'name',id,/needItem:/),/requiresBaseFunc: \[MED\][\s\S]*?needItem: true\s+destroyItem: true/);
 }
 assert.match(N['Battlescape/BattlescapeGenerator.cpp'],/case DIFF_EXPERIENCED:[\s\S]*?dd.lowQty;/);
 assert.match(N['Battlescape/BattlescapeGenerator.cpp'],/RNG::generate\(0, dd.dQty\)/);assert.match(N['Battlescape/BattlescapeGenerator.cpp'],/race->getMember\(dd.alienRank\)/);
 assert.match(N['Mod/AlienRace.cpp'],/return _membersRandom\[id\]\[rng\]/);assert.match(N['Mod/Unit.cpp'],/_capturable\(true\)/);
 assert.match(N['Battlescape/DebriefingState.cpp'],/getAvailableContainment\(ruleLiveAlienItem->getPrisonType\(\)\)/);
 // Repeat only an eligible new academy occurrence, not the old specimen or receipt.
 const asc=get(F,'type','academyOutpost',/missionWeights:/);assert.match(asc,/firstMonth: 0\s+missionWeights:\s+0:\s+STR_LOC_ACADEMY_OUTPOST: 100/);assert.match(asc,/executionOdds: 22/);assert(!/researchTriggers:|lastMonth:|minScore:|maxScore:/.test(asc));
 assert.match(get(F,'type','STR_LOC_ACADEMY_OUTPOST',/raceWeights:/),/STR_SECTOID_NONCOM: 90\s+STR_ZOMBIE: 10/);
 assert.match(get(P,'type','REGION_ACADEMY_OUTPOST_TEMPERATE',/missionZones:/),/, -21\]/);assert.match(P,/- id: -21\s+deployments:\s+STR_LOC_ACADEMY_OUTPOST_TEMPERATE: 100/);
 assert.match(get(F,'type','STR_LOC_ACADEMY_OUTPOST_TEMPERATE',/\n    data:/),/alienRank: 3\s+lowQty: 1\s+highQty: 1\s+dQty: 0/);
 assert.equal([...get(F,'id','STR_SECTOID_NONCOM',/members:/).matchAll(/^      - (STR_\w+)/gm)].map(x=>x[1])[3],'STR_SECTOID_MEDIC');
 assert.match(get(read(path.resolve(rawRoot,'../../../../standard/xcom1/items.rul'),standardPin),'type','STR_SECTOID_MEDIC',/liveAlien:/),/recover: true\s+liveAlien: true/);
 const expected=Object.fromEntries([zombieStep,freshMedicStep].map(s=>[s.type,s]));
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const civicZombieExpected=${JSON.stringify(expected)};
 function civicZombieReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason}),seen=t=>history.find(x=>x.step?.type===t),active=id=>input.researched.has(id)&&!input.disabled.has(id);
  if(!sameLeaderPrison(step,civicZombieExpected[step.type])||seen(step.type)||input.pendingFree||input.difficulty!==1||input.month!==step.month||!input.inventoryKnown||!history.some(x=>x.step?.type==="retainStartingAssets")||!history.some(x=>x.step?.facilityEvidence?.mode==="starting-base-retained-v1")||!Object.entries(step.sourceHashes).every(([file,sha256])=>data.meta.source.rules.some(x=>x.file===file&&x.sha256===sha256)))return fail("zombie/medic campaign source or context invalid");
  const zombie=step.type==="recoverCivicZombieSpecimens";
  if(zombie&&(!seen("completeCivicMedBay")||!input.baseFunctions.has("MED")||active("STR_HUMAN_RETICULAN_ALLIANCE")||!history.some(h=>h.step?.type==="captureCivicMission"&&h.step.mission===step.mission&&h.step.race==="STR_BANDIT"&&h.world.month<step.month)))return fail("new eligible zombie occurrence or med bay missing");
  if(!zombie&&(!seen("captureAcademyOutpost")||seen("captureAcademyOutpost").world.month>=step.month))return fail("fresh academy occurrence missing");
  const items=zombie?{...step.live,...step.corpses}:step.captures;
  if(!Object.keys(items).every(id=>data.sourceItemIds.has(id)&&data.researchRules?.[id]?.needItem&&(input.items[id]??0)===0))return fail("invalid specimen or existing stock");
  const world=structuredClone(input);for(const [id,n] of Object.entries(items))world.items[id]=(world.items[id]??0)+n;
  return {ok:true,world,assumed:true,notes:[zombie?"New month21 prepper zombie occurrence, two distinct rank14 grubas (extra spawns=2), two of >=6 rank10 sterile, one live and one corpse each. Starting burrow retained, two free type2 slots assumed. No score/funds/other loot credited.":"New month21 original academy outpost occurrence; rank3 medic, retained jail and one free slot assumed. No other loot or score credited."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};
 replace('const allowed=new Set([','const allowed=new Set('+JSON.stringify(Object.keys(expected)).slice(0,-1)+',');
 replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 replace('const result=Object.hasOwn(civicMedExpected,step.type)?','const result=Object.hasOwn(civicZombieExpected,step.type)?civicZombieReplay(data,snapshots,before,step):Object.hasOwn(civicMedExpected,step.type)?');
 fs.writeFileSync(p,src);return {pins,nativePins,standardPin,burrow:{x:3,y:5,capacity:10,prisonType:2},zombieStep,freshMedicStep};
}
