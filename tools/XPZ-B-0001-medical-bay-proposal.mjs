// followup-115: native medical bay construction and bounded grenade receipt.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rawPin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6',factionPin='c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95';
const nativePins={'Basescape/PlaceFacilityState.cpp':'9f96e1c8aded83a46e874083cf4442dc5a455093ecea8c63f865791b067566a3','Savegame/BaseFacility.cpp':'60ae527d1c3d29a9fd25c54b3a5a12d5a78857107a67fb42da0349602e10fe14'};
export const medSteps={
 build:{type:'buildCivicMedBay',facility:'STR_MED_BAY',x:5,y:5,assumeRetainedConnectedLayout:true,rawSha256:rawPin},
 complete:{type:'completeCivicMedBay',facility:'STR_MED_BAY',x:5,y:5,assumeUninterruptedConstruction:true},
 grenade:{type:'collectCivicPrepperGrenade',mission:'STR_LOC_PREPPERS',script:'prepperBunkerLate',race:'STR_BANDIT',capture:'STR_BANDIT_TROUBLEMAKER',rank:11,item:'STR_GRENADE',count:1,assumeSelectedOriginalLoadoutAndUnusedRecovery:true,rawSha256:factionPin}
};
export function applyMedicalBayProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const read=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8').replace(/\r\n/g,'\n');};
 const R=read(path.join(rawRoot,'Piratez.rul'),rawPin),F=read(path.join(rawRoot,'Piratez_Factions.rul'),factionPin);
 const native=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>[f,read(path.join(nativeRoot,f),h)]));
 const blocks=t=>t.split(/(?=^  - (?:type|name|id): )/m);
 const get=(t,tag,id,re)=>{const a=blocks(t).filter(x=>x.startsWith('  - '+tag+': '+id+'\n')&&re.test(x));assert.equal(a.length,1,id);return a[0];};
 const bay=get(R,'type','STR_MED_BAY',/provideBaseFunc:/);
 assert.match(bay,/requires:\s+- STR_MED_BAY/);assert.match(bay,/buildCost: 725000\s+buildTime: 20\s+monthlyCost: 30000/);
 assert.match(bay,/maxAllowedPerBase: 1\s+labs: 1\s+buildCostItems:\s+STR_MEDICAL_SUPPLIES:\s+build: 10\s+refund: 0/);
 assert.match(bay,/provideBaseFunc: \[MED\]/);assert(!/\n    (size|sizeX|sizeY|requiresBaseFunc|upgradeOnly|connectorsDisabled):/.test(bay));
 const supplies=get(R,'type','STR_MEDICAL_SUPPLIES',/costBuy:/);assert.match(supplies,/requiresBuy:\s+- STR_CONTACT_MUTANT_ALLIANCE/);assert.match(supplies,/costBuy: 5000/);
 const layout=R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];
 const placed=[...layout.matchAll(/^    - type: (STR_\w+)\n      x: (\d+)\n      y: (\d+)$/gm)].map(m=>({id:m[1],x:+m[2],y:+m[3]}));
 for(const p of placed){const q=get(R,'type',p.id,/mapName:/);const size=k=>Number(q.match(new RegExp('^    '+k+': (\\d+)$','m'))?.[1]??q.match(/^    size: (\d+)$/m)?.[1]??1);assert(!(p.x<=5&&5<p.x+size('sizeX')&&p.y<=5&&5<p.y+size('sizeY')),'medical bay overlap '+p.id);}
 assert(placed.some(p=>p.id==='STR_SMALL_RADAR_SYSTEM'&&p.x===4&&p.y===5));
 assert.match(native['Basescape/PlaceFacilityState.cpp'],/setFunds\(_game->getSavedGame\(\)->getFunds\(\) - _rule->getBuildCost\(\)\)/);assert.match(native['Savegame/BaseFacility.cpp'],/_buildTime--/);
 const dep=get(F,'type','STR_LOC_PREPPERS',/\n    data:/),row=dep.match(/      - alienRank: 11[^\n]*\n([\s\S]*?)(?=\n      - alienRank:|\n    \w|$)/)[1];
 assert.match(row,/lowQty: 3/);assert.match(row,/itemSets:/);assert.match(row,/^            - STR_GRENADE$/m);
 const race=get(F,'id','STR_BANDIT',/members:/),members=[...race.split('    membersRandom:')[0].matchAll(/^      - (STR_\w+)/gm)].map(x=>x[1]);assert.equal(members[11],'STR_BANDIT_TROUBLEMAKER');
 const expected=Object.fromEntries(Object.values(medSteps).map(s=>[s.type,s]));
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const civicMedExpected=${JSON.stringify(expected)};
 function civicMedReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason}),seen=t=>history.find(x=>x.step?.type===t);
  if(!sameLeaderPrison(step,civicMedExpected[step.type])||seen(step.type)||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!data.meta.source.rules.some(x=>x.file==="Piratez.rul"&&x.sha256==="${rawPin}"))return fail("med bay or grenade source and context invalid");
  const world=structuredClone(input);
  if(step.type==="collectCivicPrepperGrenade"){
   const h=history.find(x=>x.step?.type==="captureCivicMission"&&x.step.mission===step.mission&&x.step.script===step.script&&x.step.race===step.race&&x.step.captures?.[step.capture]===1);
   if(!h||!data.meta.source.rules.some(x=>x.file==="Piratez_Factions.rul"&&x.sha256==="${factionPin}")||!data.sourceItemIds.has(step.item)||(input.items[step.item]??0)!==0)return fail("no matching new-campaign mission or grenade already present");
   world.items[step.item]=1;return {ok:true,world,assumed:true,notes:["Distinct one-time receipt from already recorded conditional prepper mission in this campaign; rank11 original item set contains grenade, assume unused and recovered. No other loot."]};
  }
  if(step.type==="buildCivicMedBay"){
   if(!seen("completeKnightWorkshop")||!input.facilities.has("STR_WORKSHOP")||!input.researched.has("STR_MED_BAY")||input.disabled.has("STR_MED_BAY")||input.facilities.has("STR_MED_BAY")||input.baseFunctions.has("MED")||!Number.isSafeInteger(input.funds)||input.funds<725000||(input.items.STR_MEDICAL_SUPPLIES??0)<10||history.some(h=>h.step?.x===5&&h.step?.y===5))return fail("medical bay prerequisites, tile, material or funds missing");
   world.funds-=725000;world.items.STR_MEDICAL_SUPPLIES-=10;
  }else if(step.type==="completeCivicMedBay"){
   const b=seen("buildCivicMedBay");if(!b||input.month<b.world.month+2||input.baseFunctions.has("MED"))return fail("medical bay requires two calendar boundaries");
   world.facilities.add("STR_MED_BAY");world.baseFunctions.add("MED");
  }else return fail("unknown civic med action");
  return {ok:true,world,assumed:true,notes:["Original connected med bay: 725000, 10 medical supplies, 20 days. MED only on completion after two calendar boundaries, assuming uninterrupted construction; maintenance and native daily calendar not simulated. No type-2 containment."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};
 replace('const allowed=new Set([','const allowed=new Set('+JSON.stringify(Object.keys(expected)).slice(0,-1)+',');
 replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 replace('const result=step.type==="captureGuildMansion"?','const result=Object.hasOwn(civicMedExpected,step.type)?civicMedReplay(data,snapshots,before,step):step.type==="captureGuildMansion"?');
 fs.writeFileSync(p,src);return {rawPin,factionPin,nativePins,medicalBay:{cost:725000,days:20,monthlyCost:30000,materials:{STR_MEDICAL_SUPPLIES:10},tile:[5,5]},grenade:medSteps.grenade};
}
