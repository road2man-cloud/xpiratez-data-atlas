// followup-97: bounded original traitors bounty receipts, three separate script occurrences.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rawPins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Armors.rul':'4c8956ae97ea267a6545cc2456fb677373a9148a951a6a154db3829ceac294bc','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a'};
const nativePins={'Battlescape/DebriefingState.cpp':'1232e938abaa18746b09529f5e3581b9b8ef17ea2acfd3bb87f133db0f55326a','Battlescape/BattlescapeGenerator.cpp':'74c9ba9aebfb88b402204bb569f94ae4a75f98c1cc9acc06c68c0a24fe264db3','Mod/AlienRace.cpp':'41ebcd77e9789a77a7cfee583bfb51378b9255454ff34919efa84ccd19d7c5a7','Mod/RuleItem.cpp':'25c974ee085dc4481f97d1780f27534892d0b732d31ba36e7c5af54be8aab0d5','Savegame/Production.cpp':'926a0381a1c89d02298e97557662449a62da76a2c67a7d82847e2d643ef6d8f3'};
const scriptGates={traitorsAtLarge:'STR_BOUNTY_HUNTING_A_PASS',traitorsAtLarge1:'STR_BOUNTY_HUNTING_C_PASS',traitorsAtLarge2:'STR_BOUNTY_HUNTING_B_PASS'};
const trophy='STR_TROPHY_TARGET_75_MUTANT_ALLIANCE',credit='STR_TROPHY_CREDIT_MUTANT_ALLIANCE';
export function projectAlliancePrizeRecipes(data){
 assert(data.meta.source.rules.some(x=>x.file==='Piratez.rul'&&x.sha256===rawPins['Piratez.rul']));
 const itemSupply={...data.itemSupply},ids=['STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS','STR_BOUNTY_HUNTING_PRIZE_ALLIANCE_FAVORS'];
 for(const [i,id] of ids.entries()){
  assert(data.sourceItemIds.has(id),id);
  const recipe={id,quantity:1,implicit:true,requires:[id+'_PREQ'],requiredItems:{[credit]:i===0?300:600},requiresBaseFunc:[],cost:0};
  const existing=itemSupply[id],match=existing?.manufacture?.find(x=>x.id===id);
  if(match){assert.deepEqual(match,recipe);continue;}
  itemSupply[id]={...existing,exists:true,manufacture:[...(existing?.manufacture??[]),recipe]};
 }
 return {...data,itemSupply};
}
export const bountySteps=Object.keys(scriptGates).map((script,i)=>({type:'recoverTraitorsBounty',mission:'STR_LOC_TRAITORS',deployment:'STR_LOC_TRAITORS',region:'REGION_TRAITORS',race:'STR_REBEL_TRAITORS',script,occurrence:i+1,corpseCounts:{STR_REBEL_FEMALE_TRAITOR:2,STR_REBEL_BUGEYE_TRAITOR:2},items:{[trophy]:4},assumeDistinctOccurrence:true,assumeAccessibleMission:true,assumeReadyCrewAndCraft:true,assumeMissionSuccess:true,assumeFourIntactDeadBodyRecoveries:true,sourceHashes:rawPins}));
export function applyAllianceBountyProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const read=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8').replace(/\r\n/g,'\n');};
 const raw=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>[f,read(path.join(rawRoot,f),h)])),native=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>[f,read(path.join(nativeRoot,f),h)]));
 const R=raw['Piratez.rul'],F=raw['Piratez_Factions.rul'],A=raw['Piratez_Armors.rul'],P=raw['Piratez_Planet.rul'];
 const get=(t,tag,id,re)=>{const a=[...t.matchAll(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','gm'))].map(x=>x[0]).filter(x=>re.test(x));assert.equal(a.length,1,id);return a[0];};
 for(const [script,gate] of Object.entries(scriptGates)){const s=get(F,'type',script,/missionWeights:/);assert.match(s,/STR_LOC_TRAITORS: 100/);assert.match(s,/REGION_TRAITORS: 100/);assert.match(s,/executionOdds: 16/);assert.match(s,new RegExp('STR_BOUNTY_HUNTING: true\\s+'+gate+': false'));assert(!/maxRuns:|firstMonth:|lastMonth:/.test(s));}
 const m=get(F,'type','STR_LOC_TRAITORS',/raceWeights:/),dep=get(F,'type','STR_LOC_TRAITORS',/data:/);
 assert.match(m,/STR_REBEL_TRAITORS: 100/);assert.match(m,/spawnZone: 0/);assert.match(get(P,'type','REGION_TRAITORS',/missionZones:/),/ -124,/);assert.match(P,/- id: -124\s+deployments:\s+STR_LOC_TRAITORS: 100/);
 const members=[...get(F,'id','STR_REBEL_TRAITORS',/members:/).matchAll(/^      - (STR_\w+)/gm)].map(x=>x[1]);
 assert(!/customUnitType:|\n    race:/.test(dep));
 for(const [id,rank,armor,corpse] of [['STR_REBEL_FEMALE_TRAITOR',4,'CIV_ARMOR_F1_TRAITOR','CIVF_CORPSE_TRAITOR'],['STR_REBEL_BUGEYE_TRAITOR',3,'CIV_ARMOR_MUT_3_TRAITOR','CIV_MUT_3_CORPSE_TRAITOR']]){
  assert.equal(members[rank],id);assert.match(dep,new RegExp('alienRank: '+rank+'\\s+lowQty: 2\\s+highQty: 2\\s+dQty: 0'));
  assert.match(get(F,'type',id,/stats:/),new RegExp('armor: '+armor+'(?:\\n|$)'));
  const a=get(A,'type',armor,/corpseBattle:/);assert.match(a,new RegExp('corpseBattle:\\s+- '+corpse+'\\s+corpseGeo: '+trophy));
  const item=get(F,'type',corpse,/battleType:/);assert.match(item,/battleType: 11/);assert(!/recover: false|recoverCorpse: false/.test(item));
 }
 assert.match(native['Mod/RuleItem.cpp'],/_recover\(true\), _recoverCorpse\(true\)/);
 assert.match(native['Battlescape/DebriefingState.cpp'],/getStatus\(\) == STATUS_DEAD\)[\s\S]*?isCorpseRecoverable\(\)[\s\S]*?addItemsToBaseStores\(corpseUnit->getArmor\(\)->getCorpseGeoscape\(\), base, 1, true\)/);
 assert.match(native['Mod/AlienRace.cpp'],/return _members\[id\]/);assert.match(native['Battlescape/BattlescapeGenerator.cpp'],/race->getMember\(dd.alienRank\)/);
 for(const [id,input,n,output,m] of [['STR_TROPHY_TARGET_75_MUTANT_ALLIANCE_DA',trophy,1,credit,75],['STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS',credit,300,'STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS',1],['STR_BOUNTY_HUNTING_PRIZE_ALLIANCE_FAVORS',credit,600,'STR_BOUNTY_HUNTING_PRIZE_ALLIANCE_FAVORS',1]]){
  const b=get(R,'name',id,/requiredItems:/);assert.match(b,/space: 0\s+time: 5\s+cost: 0/);assert.match(b,new RegExp('requiredItems:\\s+'+input+': '+n+'(?:\\n|$)'));if(output!==id)assert.match(b,new RegExp('producedItems:\\s+'+output+': '+m));else assert(!/producedItems:/.test(b));assert.match(b,/refund: true/);
 }
 const p=path.join(root,'public/research-v2/forward/forward-core.js'),before=fs.readFileSync(p),t=before.toString('utf8');
 const hook=[
 'const bountyExpected='+JSON.stringify(bountySteps)+';',
 'const bountyGates='+JSON.stringify(scriptGates)+';',
 'function traitorsBounty(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason}),act=id=>input.researched.has(id)&&!input.disabled.has(id);',
 ' const expected=bountyExpected.find(a=>a.script===step.script),count=history.filter(h=>h.step?.type==="recoverTraitorsBounty").length;',
 ' if(!expected||!sameLeaderPrison(step,expected)||step.occurrence!==count+1||history.some(h=>h.step?.type===step.type&&h.step?.script===step.script)||input.pendingFree||input.difficulty!==1||!input.inventoryKnown||!act("STR_BOUNTY_HUNTING")||act(bountyGates[step.script]))return fail("bounty script, gate or distinct occurrence invalid");',
 ' if(!Object.entries(step.sourceHashes).every(([file,sha256])=>arr(data.meta?.source?.rules).some(x=>x.file===file&&x.sha256===sha256))||!data.sourceItemIds.has("'+trophy+'"))return fail("bounty source pin invalid");',
 ' const world=structuredClone(input);world.items.'+trophy+'=(world.items.'+trophy+'??0)+4;',
 ' return {ok:true,world,assumed:true,notes:["Distinct conditional traitors mission, two rank4 and two rank3 original units, four intact dead body recoveries mapped to four 75-point trophies. Successful access/extraction and crew/craft assumed; other loot, travel, costs and score not modeled."]};',
 '}'
 ].join('\n')+'\n';
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
 let out=replace(t,'const allowed=new Set([','const allowed=new Set(["recoverTraitorsBounty",');
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,'const result=step.type==="captureAcademyPassengerCrew"?','const result=step.type==="recoverTraitorsBounty"?traitorsBounty(data,snapshots,before,step):step.type==="captureAcademyPassengerCrew"?');
 fs.writeFileSync(p,out);return {rawPins,nativePins,source:{scripts:scriptGates,rank4:2,rank3:2,trophiesPerMission:4,creditsPerTrophy:75},beforeSha256:sha(before),afterSha256:sha(Buffer.from(out)),scope:'Three distinct conditional source-bound receipts; no actual gameplay, scheduling, expenses or generic reward injection.'};
}
