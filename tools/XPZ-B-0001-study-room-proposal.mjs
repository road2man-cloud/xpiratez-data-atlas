// Followup-120: source-bound resource production and ANAL facility construction.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6',sha=b=>createHash('sha256').update(b).digest('hex');
const facility='STR_STUDY_ROOM',x=0,y=2,units=197,engineers=10,unitHours=360,minimumMonths=12;
export const studySteps={
 exhibition:{type:'settleStudyExhibition',recipe:'STR_OLD_BOOKS_EXH',count:2,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:pin},
 start:{type:'startStudyDataMining',recipe:'STR_WEBCAM',units,engineers,assumeRetainedStartingEngineersAvailable:true,assumeContinuousProduction:true,rawSha256:pin},
 harvest:{type:'completeStudyDataMining',recipe:'STR_WEBCAM',units,assumeUninterruptedProduction:true},
 build:{type:'buildCivicStudyRoom',facility,x,y,assumeRetainedConnectedLayout:true,rawSha256:pin},
 complete:{type:'completeCivicStudyRoom',facility,x,y,assumeUninterruptedConstruction:true}
};
export function applyStudyRoomProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const bytes=fs.readFileSync(path.join(rawRoot,'Piratez.rul'));assert.equal(sha(bytes),pin);
 const R=bytes.toString('utf8').replace(/\r\n/g,'\n'),rows=R.split(/(?=^  - (?:type|name|id): )/m);
 const one=(tag,id,re)=>{const a=rows.filter(b=>b.startsWith('  - '+tag+': '+id+'\n')&&re.test(b));assert.equal(a.length,1,id);return a[0];};
 const mining=one('name','STR_WEBCAM',/category: STR_HACKING/);
 assert.match(mining,/requires:\s+- STR_DATA_MINING\s+space: 0\s+time: 360\s+cost: 0\s+requiresBaseFunc: \[CPU\]\s+producedItems:\s+STR_GOVT_CORPSE: 1/);
 assert(!/^    (requiredItems|randomProducedItems):/m.test(mining));
 const books=one('name','STR_OLD_BOOKS_EXH',/category: STR_MERCHANDISE/);
 assert.match(books,/requires:\s+- STR_CONTACT_GNOME_MUSEUM\s+space: 0\s+time: 50\s+cost: 0\s+requiresBaseFunc: \[CULT\]\s+requiredItems:\s+STR_OLD_BOOKS: 1\s+producedItems:\s+STR_CULTURAL_WEALTH: 24/);
 const f=one('type',facility,/mapName:/);
 assert.match(f,/buildCost: 2500000\s+buildTime: 26\s+monthlyCost: 150000/);
 assert.match(f,/labs: 4\s+provideBaseFunc: \[ANAL\]\s+maxAllowedPerBase: 1\s+requiresBaseFunc: \[LIB, CULT, ALKO\]\s+requires:\s+- STR_STUDY_ROOM\s+buildCostItems:\s+STR_GOVT_CORPSE:\s+build: 200\s+refund: 200\s+STR_CULTURAL_WEALTH:\s+build: 50\s+refund: 50/);
 assert(!/^    (size|sizeX|sizeY|upgradeOnly|connectorsDisabled):/m.test(f));
 const start=R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];
 const orig=R.slice(R.indexOf('\nstartingBase:\n'),R.indexOf('\nstartingBase:\n')+6000);
 assert.match(orig,/^  engineers: 10$/m);assert.match(one('type','STR_INDUSTRIAL_PRINTER',/mapName:/),/workshops: 100/);
 const placed=[...start.matchAll(/^    - type: (STR_\w+)\n      x: (\d+)\n      y: (\d+)$/gm)].map(m=>({id:m[1],x:+m[2],y:+m[3]}));
 const dim=(id,k)=>{const b=one('type',id,/mapName:/);return Number(b.match(new RegExp('^    '+k+': (\\d+)$','m'))?.[1]??b.match(/^    size: (\d+)$/m)?.[1]??1);};
 for(const p of placed)assert(!(p.x<=x&&x<p.x+dim(p.id,'sizeX')&&p.y<=y&&y<p.y+dim(p.id,'sizeY')),'study overlap '+p.id);
 assert(placed.some(p=>p.id==='STR_HANGAR'&&p.x===0&&p.y===0&&dim(p.id,'sizeY')===2));
 assert(!/^    connectorsDisabled: true$/m.test(one('type','STR_HANGAR',/mapName:/)));
 const native={};for(const file of ['Savegame/Production.cpp','Savegame/BaseFacility.cpp','Basescape/PlaceFacilityState.cpp','Basescape/BaseView.cpp','Basescape/BaseView.h']){const b=fs.readFileSync(path.join(nativeRoot,file));native[file]={sha256:sha(b),text:b.toString('utf8')};}
 assert.match(native['Savegame/Production.cpp'].text,/_timeSpent \+= _engineers/);assert.match(native['Savegame/Production.cpp'].text,/_timeSpent \/ _rules->getManufactureTime\(\)/);assert.match(native['Savegame/BaseFacility.cpp'].text,/_buildTime--/);
 assert.match(native['Basescape/PlaceFacilityState.cpp'].text,/getStorageItems\(\)->removeItem\(item.first, item.second.first\)/);assert.match(native['Basescape/BaseView.h'].text,/BASE_SIZE = 6/);
 assert(minimumMonths>1&&(minimumMonths-1)*28*24*engineers>=units*unitHours);
 const expected=Object.fromEntries(Object.values(studySteps).map(s=>[s.type,s]));
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const studyExpected=${JSON.stringify(expected)};
 function studyReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason}),seen=t=>history.find(h=>h.step?.type===t),active=id=>input.researched.has(id)&&!input.disabled.has(id);
  if(!sameLeaderPrison(step,studyExpected[step.type])||seen(step.type)||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!data.meta.source.rules.some(z=>z.file==="Piratez.rul"&&z.sha256==="${pin}"))return fail("study source, sequence or context invalid");
  const world=structuredClone(input);
  if(step.type==="settleStudyExhibition"){
   if(!active("STR_CONTACT_GNOME_MUSEUM")||!input.baseFunctions.has("CULT")||!input.baseFunctions.has("WORKS")||(input.items.STR_OLD_BOOKS??0)<2||!data.sourceItemIds.has("STR_CULTURAL_WEALTH"))return fail("exhibition stock or prerequisites");
   world.items.STR_OLD_BOOKS-=2;world.items.STR_CULTURAL_WEALTH=(world.items.STR_CULTURAL_WEALTH??0)+48;
  }else if(step.type==="startStudyDataMining"||step.type==="completeStudyDataMining"){
   if(!active("STR_DATA_MINING")||!["CPU","WORKS","PRINT"].every(z=>input.baseFunctions.has(z))||!seen("retainStartingAssets")||!seen("completeIndustrialPrinter")||!data.sourceItemIds.has("STR_GOVT_CORPSE"))return fail("data mining research, facilities or original staff context missing");
   if(step.type==="completeStudyDataMining"){
    const b=seen("startStudyDataMining");if(!b||input.month<b.world.month+${minimumMonths})return fail("197 jobs require 70920 engineer-hours, 10 retained engineers and 12 month boundaries");
    world.items.STR_GOVT_CORPSE=(world.items.STR_GOVT_CORPSE??0)+${units};
   }
  }else{
   if(!active("STR_STUDY_ROOM")||!seen("retainStartingAssets")||!seen("completeIndustrialPrinter")||!["LIB","CULT","ALKO"].every(z=>input.baseFunctions.has(z))||input.baseFunctions.has("ANAL")||input.facilities.has("STR_STUDY_ROOM"))return fail("study room research or facilities missing");
   if(history.some(h=>h.step?.type?.startsWith("build")&&h.step.x===0&&h.step.y===2&&h.step.type!=="buildCivicStudyRoom"))return fail("study room tile already occupied");
   if(step.type==="buildCivicStudyRoom"){
    if(!Number.isSafeInteger(input.funds)||input.funds<2500000||(input.items.STR_GOVT_CORPSE??0)<200||(input.items.STR_CULTURAL_WEALTH??0)<50)return fail("study room funds and materials");
    world.funds-=2500000;world.items.STR_GOVT_CORPSE-=200;world.items.STR_CULTURAL_WEALTH-=50;
   }else if(step.type==="completeCivicStudyRoom"){
    const b=seen("buildCivicStudyRoom");if(!b||input.month<b.world.month+2)return fail("26-day construction requires two month boundaries");
    world.facilities.add("STR_STUDY_ROOM");world.baseFunctions.add("ANAL");
   }else return fail("unknown study action");
  }
  return {ok:true,world,assumed:true,notes:["Original recipe/facility, exact stock and cost; conditional retained personnel, continuous work and connected layout. No simulated salary, maintenance, monthly income or campaign score."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};
 replace('const allowed=new Set([','const allowed=new Set('+JSON.stringify(Object.keys(expected)).slice(0,-1)+',');
 replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 replace('const result=Object.hasOwn(printerExpected,step.type)?','const result=Object.hasOwn(studyExpected,step.type)?studyReplay(data,snapshots,before,step):Object.hasOwn(printerExpected,step.type)?');
 fs.writeFileSync(p,src);return {pin,nativePins:Object.fromEntries(Object.entries(native).map(([k,v])=>[k,v.sha256])),dataMining:{units,engineers,unitHours,totalHours:units*unitHours,minimumMonths,assumedRetainedStaff:true},exhibition:{books:2,wealth:48,cost:0,hours:100},studyRoom:{facility,x,y,size:1,cost:2500000,days:26,monthlyCost:150000,materials:{STR_GOVT_CORPSE:200,STR_CULTURAL_WEALTH:50},function:'ANAL'}};
}
