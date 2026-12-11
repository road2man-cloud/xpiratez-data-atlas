// followup-113: bounded live recovery from original score-free mission routes.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Armors.rul':'4c8956ae97ea267a6545cc2456fb677373a9148a951a6a154db3829ceac294bc','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a'};
const nativePins={'Battlescape/BattlescapeGenerator.cpp':'74c9ba9aebfb88b402204bb569f94ae4a75f98c1cc9acc06c68c0a24fe264db3','Battlescape/DebriefingState.cpp':'1232e938abaa18746b09529f5e3581b9b8ef17ea2acfd3bb87f133db0f55326a','Mod/Unit.cpp':'543fbdbaa5eb322dc2230e53d1a9590abd830bda83b7a730694b699a1810af06','Mod/AlienRace.cpp':'41ebcd77e9789a77a7cfee583bfb51378b9255454ff34919efa84ccd19d7c5a7'};
const metadataPin='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
const defs=[
 {mission:'STR_LOC_DEATH_AND_TAXES',deployment:'STR_LOC_DEATH_AND_TAXES',script:'deathAndTaxesLate',region:'REGION_DEATH_AND_TAXES',texture:-68,race:'STR_BANDIT',firstMonth:4,odds:7,positive:[],negative:['STR_HUMAN_RETICULAN_ALLIANCE'],raceBucket:0,raceWeight:100,ranks:{STR_BANDIT_RUFFIAN:10,STR_BANDIT_HIGHWAYMAN:3}},
 {mission:'STR_LOC_PREPPERS',deployment:'STR_LOC_PREPPERS',script:'prepperBunkerLate',region:'REGION_PREPPERS',texture:-74,race:'STR_BANDIT',firstMonth:16,odds:10,positive:[],negative:['STR_HUMAN_RETICULAN_ALLIANCE'],raceBucket:12,raceWeight:15,ranks:{STR_BANDIT_TROUBLEMAKER:11}},
 {mission:'STR_LOC_PREPPERS',deployment:'STR_LOC_PREPPERS',script:'prepperBunkerSS',region:'REGION_PREPPERS',texture:-74,race:'STR_BANDIT',firstMonth:1,odds:25,positive:['STR_SS_OPERATIONS'],negative:[],raceBucket:12,raceWeight:15,ranks:{STR_BANDIT_TROUBLEMAKER:11}},
 {mission:'STR_LOC_COMMS_TOWER',deployment:'STR_LOC_COMMS_TOWER_TEMPERATE',script:'commsTower',region:'REGION_COMMS_TOWER_TEMPERATE',texture:-27,race:'STR_FLOATER_NONCOM',firstMonth:0,odds:23,positive:['STR_MISSION_COMMS_TOWER'],negative:[],raceBucket:0,raceWeight:35,ranks:{STR_GUILD_ENGINEER:2}}
];
export const captureRoutes=defs;
export function civicCaptureStep(r){return {type:'captureCivicMission',mission:r.mission,deployment:r.deployment,script:r.script,region:r.region,race:r.race,captures:Object.fromEntries(Object.keys(r.ranks).map(id=>[id,1])),assumeOccurrence:true,assumeMissionSuccess:true,assumeLiveExtraction:true,assumeCraftAndCrewReady:true,assumeOriginalJailRetained:true,assumeFreeContainmentSlots:true,sourceHashes:pins};}
export function applyCivicCaptureProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const pinned=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8').replace(/\r\n/g,'\n');};
 const raw=Object.fromEntries(Object.entries(pins).map(([f,h])=>[f,pinned(path.join(rawRoot,f),h)]));
 const N=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>[f,pinned(path.join(nativeRoot,f),h)]));
 const R=raw['Piratez.rul'],F=raw['Piratez_Factions.rul'],A=raw['Piratez_Armors.rul'],P=raw['Piratez_Planet.rul'];
 const blocks=(t,tag,id)=>[...t.matchAll(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','gm'))].map(m=>m[0]);
 const get=(t,tag,id,pat)=>{const a=blocks(t,tag,id).filter(b=>pat.test(b));assert.equal(a.length,1,id);return a[0];};
 for(const r of defs){
  const sc=get(F,'type',r.script,/missionWeights:/);
  assert.match(sc,new RegExp('missionWeights:\\s+0:\\s+'+r.mission+': 100'));
  assert.match(sc,new RegExp('^        '+r.region+': \\d+','m'));
  assert.equal(Number(sc.match(/^    firstMonth: (\d+)/m)?.[1]??0),r.firstMonth);
  assert.match(sc,new RegExp('executionOdds: '+r.odds+'(?:\\n|$)'));
  assert(!/\n    (lastMonth|minScore|maxScore|minDifficulty|maxDifficulty|itemTriggers|xcomBaseInRegionTriggers|missionVarName|counterMin|counterMax):/.test(sc));
  assert.deepEqual([...sc.matchAll(/^      (STR_\w+): (true|false)$/gm)].map(m=>[m[1],m[2]]),[...r.positive.map(id=>[id,'true']),...r.negative.map(id=>[id,'false'])]);
  const mission=get(F,'type',r.mission,/raceWeights:/);assert.match(mission,/spawnZone: 0/);assert.match(mission,/waves: \*dummyWave/);
  const buckets=[...mission.matchAll(/^      (\d+):\n((?:          STR_\w+: \d+\n)+)/gm)];
  const latest=buckets.filter(m=>+m[1]<=19).at(-1);assert(latest,r.mission);assert.equal(+latest[1],r.raceBucket);assert.match(latest[2],new RegExp(r.race+': '+r.raceWeight+'(?:\\n|$)'));
  const reg=get(P,'type',r.region,/missionZones:/);assert.match(reg,new RegExp(', '+r.texture+'\\]'));assert.match(P,new RegExp('- id: '+r.texture+'\\s+deployments:\\s+'+r.deployment+': 100'));
  const dep=get(F,'type',r.deployment,/\n    data:/);assert(!/\n    race:|customUnitType:/.test(dep));
  const members=[...get(F,'id',r.race,/members:/).matchAll(/^      - (STR_\w+)/gm)].map(m=>m[1]);
  for(const [id,rank] of Object.entries(r.ranks)){
   assert.equal(members[rank],id);
   assert.match(dep,new RegExp('alienRank: '+rank+'(?: [^\\n]*)?\\n        lowQty: [1-9]\\d*\\n'));
   assert.match(get(F,'type',id,/liveAlien:/),/recover: true\s+liveAlien: true/);
   const u=get(F,'type',id,/stats:/);assert.match(u,/canSurrender: true/);assert(!/capturable: false|\n    liveAlien:/.test(u));
   const armor=u.match(/^    armor: (\w+)/m)[1],a=get(A,'type',armor,/corpseBattle:/),corpse=a.match(/corpseBattle:\s+- (STR_\w+)/)[1];assert(!/recover: false/.test(get(F,'type',corpse,/battleType:/)));
  }
 }
 const start=R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];assert.match(start,/- type: STR_JAIL\s+x: 1\s+y: 5/);assert.match(get(R,'type','STR_JAIL',/aliens:/),/aliens: 15/);
 assert.match(N['Mod/Unit.cpp'],/_liveAlien = mod->getItem\(_type, false\)/);assert.match(N['Mod/Unit.cpp'],/_capturable\(true\)/);
 assert.match(N['Mod/AlienRace.cpp'],/return _members\[id\]/);assert.match(N['Battlescape/BattlescapeGenerator.cpp'],/race->getMember\(dd.alienRank\)/);
 assert.match(N['Battlescape/DebriefingState.cpp'],/getAvailableContainment\(ruleLiveAlienItem->getPrisonType\(\)\)/);assert.match(N['Battlescape/DebriefingState.cpp'],/addItemsToBaseStores\(ruleLiveAlienItem, base, 1, false\)/);
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const expected=defs.map(r=>({step:civicCaptureStep(r),positive:r.positive,negative:r.negative,firstMonth:r.firstMonth}));
 const hook=`const civicCaptureRoutes=${JSON.stringify(expected)};
 function civicMissionCapture(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason}),r=civicCaptureRoutes.find(x=>sameLeaderPrison(step,x.step)),active=id=>input.researched.has(id)&&!input.disabled.has(id);
  if(!r||data.meta?.source?.metadataSha256!=="${metadataPin}"||!Object.entries(r.step.sourceHashes).every(([file,sha256])=>data.meta.source.rules.some(x=>x.file===file&&x.sha256===sha256)))return fail("civic capture raw source mismatch");
  if(input.pendingFree||input.difficulty!==1||input.month!==19||input.month<r.firstMonth||!input.inventoryKnown||!r.positive.every(active)||r.negative.some(active)||!history.some(x=>x.step?.type==="retainStartingAssets")||!history.some(x=>x.step?.facilityEvidence?.mode==="starting-base-retained-v1"))return fail("civic capture campaign conditions, jail or month");
  if(history.some(x=>x.step?.type===step.type&&x.step.mission===step.mission))return fail("same conditional civic mission already recorded");
  if(!Object.keys(step.captures).every(id=>data.itemSupply?.[id]?.exists&&data.researchRules?.[id]?.needItem&&(input.items[id]??0)===0))return fail("capture specimen or stock invalid");
  const world=structuredClone(input);for(const [id,n] of Object.entries(step.captures))world.items[id]=(world.items[id]??0)+n;
  return {ok:true,world,assumed:true,notes:["Original score-free mission script/region/deployment/race/rank, conditional successful live capture and intact recovery; operational jail and free containment assumed. No unrelated loot, cash, score, time, or facility credit."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};
 replace('const allowed=new Set([','const allowed=new Set(["captureCivicMission",');
 replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 replace('const result=step.type==="settleBriefcaseRecipe"?','const result=step.type==="captureCivicMission"?civicMissionCapture(data,snapshots,before,step):step.type==="settleBriefcaseRecipe"?');
 fs.writeFileSync(p,src);return {pins,nativePins,metadataPin,routes:defs,scope:'Conditional original mission captures, month 19 only; no actual battle or score certification'};
}
