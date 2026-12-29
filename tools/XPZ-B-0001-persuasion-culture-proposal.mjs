// followup-94: source-pinned culture facility and expedition full-bundle settlement.
// Restricted to the compact witness and disposable archive. No general economy simulation.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rulePin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6',metadataPin='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
const nativePins={'Basescape/PlaceFacilityState.cpp':'9f96e1c8aded83a46e874083cf4442dc5a455093ecea8c63f865791b067566a3','Basescape/PurchaseState.cpp':'84ee90a16c59104632d12d07453fb70833a0fca1f67db03d8f7de429442c9351','Savegame/BaseFacility.cpp':'60ae527d1c3d29a9fd25c54b3a5a12d5a78857107a67fb42da0349602e10fe14','Savegame/Transfer.cpp':'aa3f8a6e7a5a634b1c3f57a501263675b8e9b753a9ff6792c59055e94e658f2e','Savegame/Production.cpp':'926a0381a1c89d02298e97557662449a62da76a2c67a7d82847e2d643ef6d8f3'};
export const cultureSteps={
 retainPersuasionStill:{type:'retainPersuasionStill',facility:'STR_STILL',x:0,y:5,assumeOriginalOperationalRetention:true,rawSha256:rulePin},
 buildPersuasionMessHall:{type:'buildPersuasionMessHall',facility:'STR_MESS_HALL',x:4,y:2,assumeLayoutRetainedAndConnected:true,rawSha256:rulePin},
 completePersuasionMessHall:{type:'completePersuasionMessHall',facility:'STR_MESS_HALL',x:4,y:2,assumeUninterruptedConstruction:true},
 orderPersuasionExpedition:{type:'orderPersuasionExpedition',item:'STR_EXPEDITION_RESEARCH',count:1,assumeNominalPrice:true,assume75FreeStorage:true,rawSha256:rulePin},
 receivePersuasionExpedition:{type:'receivePersuasionExpedition',item:'STR_EXPEDITION_RESEARCH',count:1,assumeUninterruptedDelivery:true},
 settleExpeditionDebrief:{type:'settleExpeditionDebrief',recipe:'STR_EXPEDITION_DEBRIEF',count:1,assumeOutcome:true,randomBundle:{},assumeIdleEngineerAndWorkspace:true,assumeCompletion:true,rawSha256:rulePin},
 settleExpeditionSermons:{type:'settleExpeditionSermons',recipe:'STR_LOOTBOX_EXPEDITION_EX',count:1,assumeOutcome:true,randomBundle:{STR_MEDALLION:3,STR_COINS:3,STR_BOOK_OF_SERMONS:1},assumeIdleEngineerAndWorkspace:true,assumeCompletion:true,rawSha256:rulePin}
};
export function applyPersuasionCultureProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const b=fs.readFileSync(path.join(rawRoot,'Piratez.rul'));assert.equal(sha(b),rulePin);const R=b.toString('utf8').replace(/\r\n/g,'\n');
 const native=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>{const b=fs.readFileSync(path.join(nativeRoot,f));assert.equal(sha(b),h,f);return [f,b.toString('utf8')];}));
 const blocks=(tag,id)=>[...R.matchAll(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','gm'))].map(x=>x[0]);
 const get=(tag,id,re)=>{const xs=blocks(tag,id).filter(x=>re.test(x));assert.equal(xs.length,1,id);return xs[0];};
 const still=get('type','STR_STILL',/provideBaseFunc:/),mess=get('type','STR_MESS_HALL',/provideBaseFunc:/);
 assert.match(still,/provideBaseFunc: \[ALKO\]\s+requiresBaseFunc: \[WELL\]/);
 assert.match(mess,/requires:\s+- STR_MESS_HALL/);assert.match(mess,/buildCost: 225000\s+buildTime: 14\s+monthlyCost: 10000/);assert.match(mess,/provideBaseFunc: \[CULT, GAMB\]\s+requiresBaseFunc: \[ALKO\]/);
 assert(!/\n    (size|sizeX|sizeY|buildCostItems|upgradeOnly|connectorsDisabled):/.test(mess));
 const start=R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];assert.match(start,/- type: STR_STILL\s+x: 0\s+y: 5/);
 const placed=[...start.matchAll(/^    - type: (STR_\w+)\n      x: (\d+)\n      y: (\d+)$/gm)].map(x=>({id:x[1],x:+x[2],y:+x[3]}));
 const occupied=new Set();for(const p of placed){const q=get('type',p.id,/mapName:/);const sz=k=>Number(q.match(new RegExp('^    '+k+': (\\d+)$','m'))?.[1]??q.match(/^    size: (\d+)$/m)?.[1]??1);for(let x=p.x;x<p.x+sz('sizeX');x++)for(let y=p.y;y<p.y+sz('sizeY');y++)occupied.add(x+','+y);}
 assert(!occupied.has('4,2'));assert(occupied.has('3,2'));assert(!occupied.has('4,3'));
 const order=get('type','STR_EXPEDITION_RESEARCH',/costBuy:/);assert.match(order,/requiresBuy:\s+- STR_EXPEDITION_RESEARCH_INCOMPLETE\s+size: 75\s+costBuy: 50000\s+costSell: 0\s+transferTime: 960/);
 const deb=get('name','STR_EXPEDITION_DEBRIEF',/requiredItems:/),open=get('name','STR_LOOTBOX_EXPEDITION_EX',/requiredItems:/);
 assert.match(deb,/requires:\s+- STR_EXPEDITIONS\s+space: 0\s+time: 20\s+cost: 0\s+requiredItems:\s+STR_EXPEDITION_RESEARCH: 1\s+producedItems:\s+STR_EXPEDITION_REPORTS: 1\s+STR_LOOTBOX_EXPEDITION: 1\s+randomProducedItems:\s+- \[20, \{\}\]/);
 assert.match(open,/requires:\s+- STR_EXPEDITIONS\s+space: 0\s+time: 5\s+cost: 0\s+requiredItems:\s+STR_LOOTBOX_EXPEDITION: 1\s+producedItems:\s+STR_SCRAP_METAL: 1/);
 assert.match(open,/- \[1, \{STR_MEDALLION: 3, STR_COINS: 3, STR_BOOK_OF_SERMONS: 1\}\]/);
 const total=x=>[...x.matchAll(/^      - \[(\d+), \{/gm)].reduce((n,m)=>n+Number(m[1]),0);assert.equal(total(deb),58);assert.equal(total(open),21);
 for(const id of ['STR_EXPEDITION_RESEARCH','STR_EXPEDITION_REPORTS','STR_LOOTBOX_EXPEDITION','STR_SCRAP_METAL','STR_MEDALLION','STR_COINS','STR_BOOK_OF_SERMONS'])assert(blocks('type',id).length,id);
 assert.match(native['Basescape/PlaceFacilityState.cpp'],/getFunds\(\) < \(_rule->getBuildCost\(\) - refundValueTemp\)/);
 assert.match(native['Savegame/BaseFacility.cpp'],/_buildTime--/);
 assert.match(native['Basescape/PurchaseState.cpp'],/setFunds\(_game->getSavedGame\(\)->getFunds\(\) - _total\)/);assert.match(native['Basescape/PurchaseState.cpp'],/new Transfer\(rule->getTransferTime\(\)\)/);
 assert.match(native['Savegame/Transfer.cpp'],/_hours--/);assert.match(native['Savegame/Transfer.cpp'],/addItem\(_itemId, _itemQty\)/);
 assert.match(native['Savegame/Production.cpp'],/getStorageItems\(\)->removeItem\(i.first, i.second\)/);assert.match(native['Savegame/Production.cpp'],/for \(const auto& i : _rules->getProducedItems\(\)\)/);assert.match(native['Savegame/Production.cpp'],/for \(const auto& i : itemSet.second\)/);assert.match(native['Savegame/Production.cpp'],/RNG::generate\(1, totalWeight\)/);
 const p=path.join(root,'public/research-v2/forward/forward-core.js'),before=fs.readFileSync(p),t=before.toString('utf8');
 const hook=[
 'const cultureExpected='+JSON.stringify(cultureSteps)+';',
 'function cultureReplay(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason});',
 ' const same=(a,b)=>a===b||a&&b&&typeof a==="object"&&typeof b==="object"&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&same(a[k],b[k]));',
 ' const seen=type=>history.find(h=>h.step?.type===type);const act=id=>input.researched.has(id)&&!input.disabled.has(id);',
 ' if(!same(step,cultureExpected[step.type])||seen(step.type)||input.pendingFree||input.difficulty!==1||!input.inventoryKnown||!input.baseFunctionsKnown||!Number.isSafeInteger(input.funds)||input.funds<0)return fail("culture source, duplicate, or conditional context invalid");',
 ' if(data.meta?.source?.metadataSha256!=="'+metadataPin+'"||!arr(data.meta?.source?.rules).some(x=>x.file==="Piratez.rul"&&x.sha256==="'+rulePin+'"))return fail("culture source pin mismatch");',
 ' const world=structuredClone(input),notes=[];',
 ' if(step.type==="retainPersuasionStill"){',
 '  if(!seen("retainStartingAssets")||!history.some(h=>h.step?.facilityEvidence?.mode==="starting-base-retained-v1")||!input.baseFunctions.has("WELL")||input.baseFunctions.has("ALKO"))return fail("starting still retention unsupported");',
 '  world.baseFunctions.add("ALKO");world.facilities.add("STR_STILL");notes.push("Original starting still (0,5) retained and operational assumed; not a free new building.");',
 ' }else if(step.type==="buildPersuasionMessHall"){',
 '  if(!seen("retainPersuasionStill")||!seen("completeWorkshopWell")||!act("STR_MESS_HALL")||!input.baseFunctions.has("ALKO")||input.facilities.has("STR_MESS_HALL")||input.funds<225000)return fail("mess hall prerequisites, layout, or funds missing");',
 '  world.funds-=225000;notes.push("Paid original nominal cost 225000; original empty (4,2) adjacent completed well; 14 days, no CULT until complete.");',
 ' }else if(step.type==="completePersuasionMessHall"){',
 '  const build=seen("buildPersuasionMessHall");if(!build||input.month<build.world.month+2||!input.baseFunctions.has("ALKO"))return fail("mess hall not yet complete");',
 '  world.baseFunctions.add("CULT");world.baseFunctions.add("GAMB");world.facilities.add("STR_MESS_HALL");notes.push("Two month boundaries ensure >=14 days with calendar continuity and no interruption assumed. Monthly upkeep not simulated.");',
 ' }else if(step.type==="orderPersuasionExpedition"){',
 '  if(!act("STR_EXPEDITIONS")||!act("STR_EXPEDITION_RESEARCH_INCOMPLETE")||input.funds<50000||(input.items.STR_EXPEDITION_RESEARCH??0)!==0)return fail("expedition order unavailable");',
 '  world.funds-=50000;notes.push("Paid 50000 nominal purchase; assumed quoted price and 75 free storage; 960-hour delivery pending.");',
 ' }else if(step.type==="receivePersuasionExpedition"){',
 '  const order=seen("orderPersuasionExpedition");if(!order||input.month<order.world.month+3||(input.items.STR_EXPEDITION_RESEARCH??0)!==0)return fail("expedition delivery not ready");',
 '  world.items.STR_EXPEDITION_RESEARCH=1;notes.push("Three month boundaries ensure >=960 hours if continuity and no interruption; storage availability assumed.");',
 ' }else if(step.type==="settleExpeditionDebrief"||step.type==="settleExpeditionSermons"){',
 '  const debrief=step.type==="settleExpeditionDebrief",need=debrief?"STR_EXPEDITION_RESEARCH":"STR_LOOTBOX_EXPEDITION",out=debrief?{STR_EXPEDITION_REPORTS:1,STR_LOOTBOX_EXPEDITION:1}:{STR_SCRAP_METAL:1,...cultureExpected.settleExpeditionSermons.randomBundle};',
 '  if(!seen(debrief?"receivePersuasionExpedition":"settleExpeditionDebrief")||!act("STR_EXPEDITIONS")||!input.baseFunctions.has("SHOP")||(input.items[need]??0)!==1||!data.sourceItemIds?.has(need)||!Object.keys(out).every(id=>data.sourceItemIds?.has(id)))return fail("expedition recipe context missing");',
 '  world.items[need]-=1;for(const [id,n] of Object.entries(out))world.items[id]=(world.items[id]??0)+n;notes.push(debrief?"20-hour free debrief; fixed report+box plus empty random bundle (20/58).":"5-hour free extraction; fixed scrap plus complete sermon bundle (1/21).");notes.push("Idle engineer, space, completion, selected RNG and retaining outputs assumed.");',
 ' }else return fail("unknown culture step");',
 ' return {ok:true,world,assumed:true,notes};',
 '}'
 ].join('\n')+'\n';
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
 let out=replace(t,'const allowed=new Set([','const allowed=new Set('+JSON.stringify(Object.keys(cultureSteps)).slice(0,-1)+',');
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,'const result=step.type==="captureAcademyOutpost"?','const result=Object.hasOwn(cultureExpected,step.type)?cultureReplay(data,snapshots,before,step):step.type==="captureAcademyOutpost"?');
 fs.writeFileSync(p,out);return {rawPin:rulePin,nativePins,beforeSha256:sha(before),afterSha256:sha(Buffer.from(out)),source:{still:[0,5],messHall:[4,2],buildCost:225000,buildDays:14,monthlyCost:10000,expeditionCost:50000,storage:75,transferHours:960,debriefWeight:[20,58],sermonWeight:[1,21],fullCoproduct:true},scope:'Conditional compact-route facility, paid order, delivery and exact two recipe bundles only; native battle, monthly payroll/upkeep, capacity, actual research and production times not certified.'};
}
