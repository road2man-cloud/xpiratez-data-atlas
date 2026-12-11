// followup-99: scoped nominal gold sale and paid library completion.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rawPin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
const nativePins={'Basescape/SellState.cpp':'7cbd762925d1f05d6a3572aa2cc06546783eeaca4cebc1be81bc26d666b3681c','Basescape/PlaceFacilityState.cpp':'9f96e1c8aded83a46e874083cf4442dc5a455093ecea8c63f865791b067566a3','Savegame/BaseFacility.cpp':'60ae527d1c3d29a9fd25c54b3a5a12d5a78857107a67fb42da0349602e10fe14'};
export const librarySteps={
 sale:{type:'sellKnightLibraryGold',item:'STR_GOLD_BAR',count:27,assumeAdjustedQuoteEqualsNominal:true,assumeAccessibleBaseInventory:true,rawSha256:rawPin},
 build:{type:'buildKnightLibrary',facility:'STR_LIBRARY',x:5,y:2,assumeRetainedConnectedLayout:true,rawSha256:rawPin},
 complete:{type:'completeKnightLibrary',facility:'STR_LIBRARY',x:5,y:2,assumeUninterruptedConstruction:true}
};
export function applyKnightLibraryProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const read=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8').replace(/\r\n/g,'\n');};
 const R=read(path.join(rawRoot,'Piratez.rul'),rawPin),native=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>[f,read(path.join(nativeRoot,f),h)]));
 const get=(tag,id,re)=>{const a=[...R.matchAll(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','gm'))].map(x=>x[0]).filter(x=>re.test(x));assert.equal(a.length,1,id);return a[0];};
 assert.match(get('type','STR_GOLD_BAR',/costSell:/),/costSell: 40000/);
 const lib=get('type','STR_LIBRARY',/provideBaseFunc:/);assert.match(lib,/buildCost: 1050000\s+buildTime: 18\s+monthlyCost: 40000/);assert.match(lib,/provideBaseFunc: \[LIB\]/);assert.match(lib,/requires:\s+- STR_LIBRARY/);assert(!/\n    (size|sizeX|sizeY|buildCostItems|upgradeOnly|connectorsDisabled):/.test(lib));
 const start=R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];const placed=[...start.matchAll(/^    - type: (STR_\w+)\n      x: (\d+)\n      y: (\d+)$/gm)].map(x=>({id:x[1],x:+x[2],y:+x[3]}));
 for(const p of placed){const q=get('type',p.id,/mapName:/);const sz=k=>Number(q.match(new RegExp('^    '+k+': (\\d+)$','m'))?.[1]??q.match(/^    size: (\d+)$/m)?.[1]??1);assert(!(p.x<=5&&5<p.x+sz('sizeX')&&p.y<=2&&2<p.y+sz('sizeY')),'library overlaps '+p.id);}
 assert.match(native['Basescape/SellState.cpp'],/getSellCostAdjusted\(_base, _game->getSavedGame\(\)\)/);assert.match(native['Basescape/SellState.cpp'],/setFunds\(_game->getSavedGame\(\)->getFunds\(\) \+ _total\)/);assert.match(native['Basescape/SellState.cpp'],/container->removeItem\(rule, toRemove\)/);
 assert.match(native['Basescape/PlaceFacilityState.cpp'],/setFunds\(_game->getSavedGame\(\)->getFunds\(\) - _rule->getBuildCost\(\)\)/);assert.match(native['Savegame/BaseFacility.cpp'],/_buildTime--/);
 const p=path.join(root,'public/research-v2/forward/forward-core.js'),before=fs.readFileSync(p),t=before.toString('utf8');
 const hook=[
 'const libraryExpected='+JSON.stringify(Object.fromEntries(Object.values(librarySteps).map(x=>[x.type,x])))+';',
 'function knightLibraryReplay(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason}),seen=type=>history.find(h=>h.step?.type===type);',
 ' if(!sameLeaderPrison(step,libraryExpected[step.type])||seen(step.type)||input.pendingFree||input.difficulty!==1||!input.inventoryKnown||!input.baseFunctionsKnown||!Number.isSafeInteger(input.funds)||input.funds<0||!arr(data.meta?.source?.rules).some(x=>x.file==="Piratez.rul"&&x.sha256==="'+rawPin+'"))return fail("library source or assumptions invalid");',
 ' const world=structuredClone(input);',
 ' if(step.type==="sellKnightLibraryGold"){if(!data.sourceItemIds.has("STR_GOLD_BAR")||(input.items.STR_GOLD_BAR??0)<27)return fail("insufficient gold");world.items.STR_GOLD_BAR-=27;world.funds+=1080000;}',
 ' else if(step.type==="buildKnightLibrary"){if(!seen("sellKnightLibraryGold")||!seen("completePersuasionMessHall")||!input.facilities.has("STR_MESS_HALL")||!input.researched.has("STR_LIBRARY")||input.disabled.has("STR_LIBRARY")||input.baseFunctions.has("LIB")||input.funds<1050000)return fail("library prerequisites or funds missing");world.funds-=1050000;}',
 ' else if(step.type==="completeKnightLibrary"){const b=seen("buildKnightLibrary");if(!b||input.month<b.world.month+2||input.baseFunctions.has("LIB"))return fail("library construction not complete");world.facilities.add("STR_LIBRARY");world.baseFunctions.add("LIB");}',
 ' else return fail("unknown library action");',
 ' return {ok:true,world,assumed:true,notes:["Nominal adjusted quote and accessible stock assumed; 27 gold bars sold for 1080000. Paid library costs1050000, retained connected (5,2), 18 days, two calendar boundaries before LIB activates. Upkeep and economy continuity not simulated."]};',
 '}'
 ].join('\n')+'\n';
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
 let out=replace(t,'const allowed=new Set([','const allowed=new Set('+JSON.stringify(Object.keys(libraryExpectedDummy())).slice(0,-1)+',');
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,'const result=step.type==="recoverTraitorsBounty"?','const result=Object.hasOwn(libraryExpected,step.type)?knightLibraryReplay(data,snapshots,before,step):step.type==="recoverTraitorsBounty"?');
 fs.writeFileSync(p,out);return {rawPin,nativePins,beforeSha256:sha(before),afterSha256:sha(Buffer.from(out)),sale:{count:27,nominalEach:40000,total:1080000},library:{x:5,y:2,cost:1050000,days:18,monthlyCost:40000},scope:'Specific conditional sale and paid construction; actual adjusted sale price, access, time and upkeep not certified.'};
}
function libraryExpectedDummy(){return Object.fromEntries(Object.values(librarySteps).map(x=>[x.type,x]));}
