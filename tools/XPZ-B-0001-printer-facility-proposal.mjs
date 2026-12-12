// followup-119: paid original 2x2 printer, conservative calendar completion, art supply.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
const nativePins={'Basescape/PlaceFacilityState.cpp':'9f96e1c8aded83a46e874083cf4442dc5a455093ecea8c63f865791b067566a3','Savegame/BaseFacility.cpp':'60ae527d1c3d29a9fd25c54b3a5a12d5a78857107a67fb42da0349602e10fe14'};
const facility='STR_INDUSTRIAL_PRINTER',x=4,y=0,size=2,buildCost=3250000,days=35,monthlyCost=125000;
const material={STR_EXAMINATION_ROOM:2},functions=['WORKS','PRINT','SHOP'];
export const printerSteps={
 build:{type:'buildIndustrialPrinter',facility,x,y,assumeRetainedConnectedLayout:true,rawSha256:pin},
 complete:{type:'completeIndustrialPrinter',facility,x,y,assumeUninterruptedConstruction:true},
 art:{type:'settleSmugglerArt',recipe:'STR_LOOTBOX_SMUGGLER_EX',selectedRandomOutput:{STR_ART_PIECE:10},assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:pin}
};
const priorFacilities=[
 ['buildWorkshopWell','completeWorkshopWell','STR_WELL',4,3],
 ['buildPersuasionMessHall','completePersuasionMessHall','STR_MESS_HALL',4,2],
 ['buildKnightLibrary','completeKnightLibrary','STR_LIBRARY',5,2],
 ['buildFundedPersonalLabs','completeFundedPersonalLabs','STR_PERSONAL_LABS',5,3],
 ['buildKnightWorkshop','completeKnightWorkshop','STR_WORKSHOP',5,4],
 ['buildCivicMedBay','completeCivicMedBay','STR_MED_BAY',5,5]
];
export function applyPrinterFacilityProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const read=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8').replace(/\r\n/g,'\n');};
 const R=read(path.join(rawRoot,'Piratez.rul'),pin),N=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>[f,read(path.join(nativeRoot,f),h)]));
 const rows=R.split(/(?=^  - (?:type|name|id): )/m);
 const one=(tag,id,re)=>{const a=rows.filter(b=>b.startsWith('  - '+tag+': '+id+'\n')&&re.test(b));assert.equal(a.length,1,id);return a[0];};
 const f=one('type',facility,/mapName:/);
 assert.match(f,/size: 2\s+placeSound: 315\s+buildCost: 3250000\s+buildTime: 35\s+monthlyCost: 125000/);
 assert.match(f,/workshops: 100\s+provideBaseFunc: \[WORKS, PRINT, SHOP\]\s+requires:\s+- STR_INDUSTRIAL_PRINTER\s+buildCostItems:\s+STR_EXAMINATION_ROOM:\s+build: 2\s+refund: 2/);
 assert(!/^    (requiresBaseFunc|upgradeOnly|sizeX|sizeY):/m.test(f));
 assert.match(N['Basescape/PlaceFacilityState.cpp'],/setFunds\(_game->getSavedGame\(\)->getFunds\(\) - _rule->getBuildCost\(\)\)/);
 assert.match(N['Basescape/PlaceFacilityState.cpp'],/getStorageItems\(\)->removeItem\(item.first, item.second.first\)/);
 assert.match(N['Savegame/BaseFacility.cpp'],/_buildTime--/);
 const H=fs.readFileSync(path.join(nativeRoot,'Basescape/BaseView.h'),'utf8'),V=fs.readFileSync(path.join(nativeRoot,'Basescape/BaseView.cpp'),'utf8');
 assert.match(H,/BASE_SIZE = 6/);assert.match(V,/isBuiltOrHadPreviousFacility\(\)/);assert.match(V,/BPE_NotConnected/);
 const layout=R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];
 const starting=[...layout.matchAll(/^    - type: (STR_\w+)\n      x: (\d+)\n      y: (\d+)$/gm)].map(m=>({id:m[1],x:+m[2],y:+m[3]}));
 const dimension=(id,k)=>{const b=one('type',id,/mapName:/);return Number(b.match(new RegExp('^    '+k+': (\\d+)$','m'))?.[1]??b.match(/^    size: (\d+)$/m)?.[1]??1);};
 const occupied=[...starting,...priorFacilities.map(([build,complete,id,x,y])=>({id,x,y,build,complete}))].map(z=>({...z,w:dimension(z.id,'sizeX'),h:dimension(z.id,'sizeY')}));
 const tiles=(a,b,w,h)=>Array.from({length:w*h},(_,i)=>[a+i%w,b+Math.floor(i/w)]);
 const target=tiles(x,y,size,size);
 assert(target.every(([a,b])=>a>=0&&b>=0&&a<6&&b<6));
 for(const p of occupied)assert(!tiles(p.x,p.y,p.w,p.h).some(([a,b])=>target.some(([c,d])=>a===c&&b===d)),'printer overlap '+p.id);
 assert(occupied.some(p=>p.id==='STR_MESS_HALL'&&p.x===4&&p.y===2&&p.w===1&&p.h===1));
 assert(occupied.some(p=>p.id==='STR_LIBRARY'&&p.x===5&&p.y===2&&p.w===1&&p.h===1));
 const recipe=one('name','STR_LOOTBOX_SMUGGLER_EX',/category: STR_EXTRACTION/);
 assert.match(recipe,/requires:\s+- STR_LOOTBOX_SMUGGLER\s+space: 0\s+time: 200\s+cost: 1000\s+requiresBaseFunc: \[WORKS, CPU\]\s+requiredItems:\s+STR_LOOTBOX_SMUGGLER: 1\s+producedItems:\s+STR_ELECTRONIC_PIECES: 1\s+STR_ALIEN_ALLOYS: 2/);
 assert(recipe.includes('- [1, {STR_ART_PIECE: 10}]'));assert.equal([...recipe.matchAll(/^      - \[(\d+), \{/gm)].reduce((n,m)=>n+Number(m[1]),0),50);
 const expected=Object.fromEntries(Object.values(printerSteps).map(s=>[s.type,s]));
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const printerExpected=${JSON.stringify(expected)},printerOccupied=${JSON.stringify(occupied)},printerTarget=${JSON.stringify(target)};
 function printerReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason}),seen=t=>history.find(h=>h.step?.type===t),active=id=>input.researched.has(id)&&!input.disabled.has(id);
  if(!sameLeaderPrison(step,printerExpected[step.type])||seen(step.type)||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!data.meta.source.rules.some(z=>z.file==="Piratez.rul"&&z.sha256==="${pin}"))return fail("printer/art source or context invalid");
  const world=structuredClone(input);
  if(step.type==="settleSmugglerArt"){
   const output={STR_ELECTRONIC_PIECES:1,STR_ALIEN_ALLOYS:2,STR_ART_PIECE:10};
   if(!active("STR_LOOTBOX_SMUGGLER")||!["WORKS","CPU"].every(z=>input.baseFunctions.has(z))||!Number.isSafeInteger(input.funds)||input.funds<1000||(input.items.STR_LOOTBOX_SMUGGLER??0)<1||!Object.keys(output).every(z=>data.sourceItemIds.has(z)))return fail("art extraction prerequisites or stock");
   world.items.STR_LOOTBOX_SMUGGLER--;world.funds-=1000;for(const [id,n] of Object.entries(output))world.items[id]=(world.items[id]??0)+n;
   return {ok:true,world,assumed:true,notes:["Original smuggler extraction: one fresh box, 1000 fee, full fixed output and art-piece weight 1/50. Conditional selected outcome and completion."]};
  }
  if(!active("${facility}")||!seen("retainStartingAssets")||!printerOccupied.filter(p=>p.build).every(p=>seen(p.build)&&seen(p.complete)&&(p.id==="STR_WELL"?input.baseFunctions.has("WELL"):input.facilities.has(p.id)))||!input.facilities.has("STR_MESS_HALL")||!input.facilities.has("STR_LIBRARY")||input.facilities.has("${facility}")||input.baseFunctions.has("PRINT"))return fail("printer research, retained connected layout or duplicate");
  if(history.some(h=>h.step?.type?.startsWith("build")&&Number.isInteger(h.step.x)&&Number.isInteger(h.step.y)&&printerTarget.some(([x,y])=>x===h.step.x&&y===h.step.y)&&h.step.type!=="buildIndustrialPrinter"))return fail("printer site conflict");
  if(step.type==="buildIndustrialPrinter"){
   if(!Number.isSafeInteger(input.funds)||input.funds<${buildCost}||(input.items.STR_EXAMINATION_ROOM??0)<2)return fail("printer materials or funds missing");
   world.funds-=${buildCost};world.items.STR_EXAMINATION_ROOM-=2;
  }else if(step.type==="completeIndustrialPrinter"){
   const b=seen("buildIndustrialPrinter");if(!b||input.month<b.world.month+3)return fail("35 days require at least two whole intervening months");
   world.facilities.add("${facility}");for(const id of ${JSON.stringify(functions)})world.baseFunctions.add(id);
  }else return fail("unknown printer action");
  return {ok:true,world,assumed:true,notes:["Original 2x2 connected industrial printer, paid 3250000 and 2 examination rooms, 35-day build. Three month boundaries guarantee at least 56 elapsed days; daily calendar, maintenance and staffing not simulated. Functions activate only after completion."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};
 replace('const allowed=new Set([','const allowed=new Set('+JSON.stringify(Object.keys(expected)).slice(0,-1)+',');
 replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 replace('const result=step.type==="openSmugglerSupply"?','const result=Object.hasOwn(printerExpected,step.type)?printerReplay(data,snapshots,before,step):step.type==="openSmugglerSupply"?');
 fs.writeFileSync(p,src);return {pin,nativePins,nativeLayoutHashes:{baseView:sha(V),baseViewHeader:sha(H)},facility,x,y,size,buildCost,days,monthlyCost,material,functions,workshops:100,occupied,target,minimumMonthBoundaries:3,artRecipe:{cost:1000,weight:1,totalWeight:50,output:{STR_ELECTRONIC_PIECES:1,STR_ALIEN_ALLOYS:2,STR_ART_PIECE:10}}};
}
