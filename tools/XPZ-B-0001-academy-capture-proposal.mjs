// followup-92: narrow source-pinned conditional capture of two original outpost units.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rawPins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Armors.rul':'4c8956ae97ea267a6545cc2456fb677373a9148a951a6a154db3829ceac294bc','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a'};
const nativePins={'Battlescape/BattlescapeGenerator.cpp':'74c9ba9aebfb88b402204bb569f94ae4a75f98c1cc9acc06c68c0a24fe264db3','Battlescape/DebriefingState.cpp':'1232e938abaa18746b09529f5e3581b9b8ef17ea2acfd3bb87f133db0f55326a','Mod/Unit.cpp':'543fbdbaa5eb322dc2230e53d1a9590abd830bda83b7a730694b699a1810af06','Mod/AlienRace.cpp':'41ebcd77e9789a77a7cfee583bfb51378b9255454ff34919efa84ccd19d7c5a7','Mod/RuleItem.cpp':'25c974ee085dc4481f97d1780f27534892d0b732d31ba36e7c5af54be8aab0d5'};
const standardPin='d1cdc6021ee5ad27033a3471de53ca1807b7bf8f992cd5f38f626eb640d016ec',metadataPin='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
const medic='STR_SECTOID_MEDIC',nurse='STR_ACADEMY_NURSE',mission='STR_LOC_ACADEMY_OUTPOST',deployment=mission+'_TEMPERATE',script='academyOutpost',race='STR_SECTOID_NONCOM',region='REGION_ACADEMY_OUTPOST_TEMPERATE';
export const captureStep={type:'captureAcademyOutpost',mission,deployment,script,race,region,captures:{[medic]:1,[nurse]:1},assumeOccurrence:true,assumeMissionSuccess:true,assumeLiveExtraction:true,assumeCraftAndCrewReady:true,assumeOriginalJailRetained:true,assumeTwoFreeContainmentSlots:true,sourceHashes:rawPins};
export function applyAcademyCaptureProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const pinned=(f,h)=>{const b=fs.readFileSync(f);assert.equal(sha(b),h,f);return b.toString('utf8').replace(/\r\n/g,'\n');};
 const raw=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>[f,pinned(path.join(rawRoot,f),h)]));
 const native=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>[f,pinned(path.join(nativeRoot,f),h)]));
 const R=raw['Piratez.rul'],F=raw['Piratez_Factions.rul'],P=raw['Piratez_Planet.rul'],A=raw['Piratez_Armors.rul'];
 const blocks=(t,tag,id)=>[...t.matchAll(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','gm'))].map(m=>m[0]);
 const get=(t,tag,id,pattern)=>{const q=blocks(t,tag,id).filter(x=>pattern.test(x));assert.equal(q.length,1,id);return q[0];};
 const sc=get(F,'type',script,/missionWeights:/);assert.match(sc,/firstMonth: 0\s+missionWeights:\s+0:\s+STR_LOC_ACADEMY_OUTPOST: 100/);assert.match(sc,/REGION_ACADEMY_OUTPOST_TEMPERATE: 45/);assert.match(sc,/executionOdds: 22/);assert(!/researchTriggers:|minDifficulty:|maxDifficulty:|lastMonth:/.test(sc));
 const m=get(F,'type',mission,/raceWeights:/);assert.match(m,/STR_SECTOID_NONCOM: 90\s+STR_ZOMBIE: 10/);assert.match(m,/spawnZone: 0/);
 const reg=get(P,'type',region,/missionZones:/);assert.match(reg,/\[.*?, -21\]/);assert.match(P,/- id: -21\s+deployments:\s+STR_LOC_ACADEMY_OUTPOST_TEMPERATE: 100/);
 const dep=get(F,'type',deployment,/data:/);assert.match(dep,/customUfo: STR_LOC_ACADEMY_OUTPOST/);assert(!/\n    race:/.test(dep));
 const members=[...get(F,'id',race,/members:/).matchAll(/^      - (STR_\w+)/gm)].map(x=>x[1]);assert.equal(members[3],medic);assert.equal(members[9],nurse);
 for(const [rank,low] of [[3,1],[9,1]])assert.match(dep,new RegExp('alienRank: '+rank+'\\s+lowQty: '+low+'\\s+highQty: \\d+\\s+dQty: \\d+'));
 assert(!/customUnitType:/.test(dep));
 const std=pinned(path.resolve(rawRoot,'../../../../standard/xcom1/items.rul'),standardPin);
 const md=pinned(path.resolve(rawRoot,'../metadata.yml'),metadataPin);assert.match(md,/master: xcom1/);
 assert.match(get(std,'type',medic,/liveAlien:/),/recover: true\s+liveAlien: true/);
 assert.match(get(F,'type',nurse,/liveAlien:/),/recover: true\s+liveAlien: true/);
 for(const [id,armor,corpse] of [[medic,'SECTOID_ARMOR_P3','STR_ACADEMY_2_CORPSE_BATTLE'],[nurse,'SECTOID_ARMOR_P11','STR_ACADEMY_11_CORPSE_BATTLE']]){
  const u=get(F,'type',id,/stats:/);assert.match(u,new RegExp('armor: '+armor+'(?:\\n|$)'));assert.match(u,/canSurrender: true/);assert(!/capturable: false|\n    liveAlien:/.test(u));
  assert.match(get(A,'type',armor,/corpseBattle:/),new RegExp('corpseBattle:\\s+- '+corpse));
  const c=get(F,'type',corpse,/battleType:/);assert(!/recover: false/.test(c));
 }
 const start=R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];assert.match(start,/- type: STR_JAIL\s+x: 1\s+y: 5/);assert.match(get(R,'type','STR_JAIL',/aliens:/),/aliens: 15/);
 assert.match(native['Mod/Unit.cpp'],/_liveAlien = mod->getItem\(_type, false\)/);assert.match(native['Mod/Unit.cpp'],/_capturable\(true\)/);
 assert.match(native['Mod/AlienRace.cpp'],/return _members\[id\]/);assert.match(native['Battlescape/BattlescapeGenerator.cpp'],/race->getMember\(dd.alienRank\)/);assert.match(native['Battlescape/BattlescapeGenerator.cpp'],/case DIFF_EXPERIENCED:[\s\S]*?dd.lowQty;/);
 assert.match(native['Battlescape/DebriefingState.cpp'],/getAvailableContainment\(ruleLiveAlienItem->getPrisonType\(\)\)/);assert.match(native['Battlescape/DebriefingState.cpp'],/addItemsToBaseStores\(ruleLiveAlienItem, base, 1, false\)/);
 const p=path.join(root,'public/research-v2/forward/forward-core.js'),before=fs.readFileSync(p),t=before.toString('utf8');
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
 const hook=[
 'const academyExpected='+JSON.stringify(captureStep)+';',
 'function academyCapture(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason});',
 ' const same=(a,b)=>a===b||a&&b&&typeof a==="object"&&typeof b==="object"&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&same(a[k],b[k]));',
 ' if(!same(step,academyExpected))return fail("capture source or explicit assumptions mismatch");',
 ' if(data.meta?.source?.metadataSha256!=="'+metadataPin+'"||!Object.entries(academyExpected.sourceHashes).every(([file,sha256])=>arr(data.meta?.source?.rules).some(x=>x.file===file&&x.sha256===sha256)))return fail("capture source pin mismatch");',
 ' if(input.pendingFree||input.difficulty!==1||input.month<0||!input.inventoryKnown||!history.some(x=>x.step?.type==="retainStartingAssets")||!history.some(x=>x.step?.facilityEvidence?.mode==="starting-base-retained-v1"))return fail("capture campaign/starting base evidence missing");',
 ' if(history.some(x=>x.step?.type==="captureAcademyOutpost"))return fail("same conditional capture already recorded");',
 ' if(!Object.keys(academyExpected.captures).every(id=>data.itemSupply?.[id]?.exists&&data.researchRules?.[id]?.needItem&&(input.items[id]??0)===0))return fail("capture inventory or specimen source invalid");',
 ' const world=structuredClone(input);for(const [id,n] of Object.entries(academyExpected.captures))world.items[id]=(world.items[id]??0)+n;',
 ' return {ok:true,world,assumed:true,notes:["Original academyOutpost -> temperate site -> STR_SECTOID_NONCOM ranks 3 and 9, one live capture each. Assume accessible mission, successful live extraction, retained operational starting jail and two free slots. No arbitrary specimens; no other loot, score, fuel, casualty or calendar effects simulated."]};',
 '}'
 ].join('\n')+'\n';
 let out=replace(t,'const allowed=new Set([','const allowed=new Set(["captureAcademyOutpost",');
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,'const result=["receiveWorkshopFunds"','const result=step.type==="captureAcademyOutpost"?academyCapture(data,snapshots,before,step):["receiveWorkshopFunds"');
 fs.writeFileSync(p,out);
 return {rawPins,nativePins,standardPin,metadataPin,source:{mission,deployment,script,race,region,ranks:{[medic]:3,[nurse]:9},lowQty:{[medic]:1,[nurse]:1},startingJail:{x:1,y:5,capacity:15}},beforeSha256:sha(before),afterSha256:sha(Buffer.from(out)),scope:'Conditional specific mission capture only. Native battle, available slots, craft, exact time and other recovery effects not certified.'};
}
