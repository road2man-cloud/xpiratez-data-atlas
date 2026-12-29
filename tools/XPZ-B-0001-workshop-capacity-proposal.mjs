// followup-87: scoped raw-pinned gold anomaly manufacture capacity and funds evidence.
// All game occurrence, retention and idle-engineer conditions are explicit assumptions.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const rawPins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Events.rul':'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6'};
const metadata='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
export const fundsStep={type:'receiveWorkshopFunds',event:'STR_GOODSCORE_SUPPLIES',script:'STR_GOODSCORE',assumeOutcome:true,assumeScoreAtLeast:6000,rawSha256:rawPins['Piratez_Events.rul']};
export const wellBuildStep={type:'buildWorkshopWell',facility:'STR_WELL',x:4,y:3,assumeDefaultLayoutRetained:true,rawSha256:rawPins['Piratez.rul']};
export const wellCompleteStep={type:'completeWorkshopWell',facility:'STR_WELL',x:4,y:3,assumeUninterruptedConstruction:true};
export const goldManufactureStep={type:'manufacture',item:'STR_FUEGO_ANOMALY',recipe:'STR_USE_DRILL_GOLD',count:1,workshopEvidence:{mode:'retained-default-plus-well-v1',assumeRetainedOperational:true,assumeNoOtherProduction:true,assumeEngineerAvailable:true,assignedEngineers:1}};
export function applyWorkshopProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'),'disposable archive required');
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const raw=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h,f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 const R=raw['Piratez.rul'],E=raw['Piratez_Events.rul'];
 const block=(t,tag,id)=>{const k='\n  - '+tag+': '+id+'\n',i=t.indexOf(k);assert(i>=0,id);return t.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0];};
 const well=block(R,'type','STR_WELL');
 assert.match(well,/buildCost: 425000\s+buildTime: 26\s+monthlyCost: 15000\s+refundValue: 200000\s+maxAllowedPerBase: 3\s+workshops: 20\s+provideBaseFunc: \[WELL, SHOP\]\s+requires:\s+- STR_INSPECT_MACHINERY/);
 assert(!/\n    (size|sizeX|sizeY|buildCostItems|requiresBaseFunc|connectorsDisabled|upgradeOnly|fakeUnderwater):/.test(well));
 const start=R.indexOf('\nstartingBase:\n');assert(start>=0);const layout=R.slice(start).split('\n  randomSoldiers:')[0];
 const placed=[...layout.matchAll(/^    - type: (STR_\w+)\n      x: (\d+)\n      y: (\d+)$/gm)].map(m=>({id:m[1],x:+m[2],y:+m[3]}));
 const occupied=new Map();let total=0;
 for(const p of placed){const b=block(R,'type',p.id),size=k=>Number(b.match(new RegExp('^    '+k+': (\\d+)$','m'))?.[1]??b.match(/^    size: (\d+)$/m)?.[1]??1);total+=Number(b.match(/^    workshops: (\d+)$/m)?.[1]??0);
  for(let x=p.x;x<p.x+size('sizeX');x++)for(let y=p.y;y<p.y+size('sizeY');y++){const k=x+','+y;assert(!occupied.has(k),'overlap '+k);occupied.set(k,p.id);}
 }
 assert.equal(total,55);assert.equal(occupied.has('4,3'),false);assert.equal(occupied.get('3,3'),'STR_WELL');assert.equal(placed.filter(p=>p.id==='STR_WELL').length,1);
 const e=block(E,'name','STR_GOODSCORE_SUPPLIES'),sc=block(E,'type','STR_GOODSCORE');
 assert.match(e,/funds: 750000\s+timer: 500\s+timerRandom: 5000/);
 assert(!/\n    (researchList|everyMultiItemList|randomItemList|points|fundsRandom):/.test(e));
 const weights=[...sc.matchAll(/^        (STR_\w+): (\d+)$/gm)];assert.equal(weights.length,11);assert(weights.every(x=>x[2]==='100'));assert(weights.some(x=>x[1]==='STR_GOODSCORE_SUPPLIES'));
 assert.match(sc,/firstMonth: 1\s+minScore: 6000\s+executionOdds: 75/);
 assert(!/\n    (researchTriggers|itemTriggers|lastMonth|maxScore|minDifficulty|maxDifficulty|minFunds|maxFunds|countries|regions):/.test(sc));
 const recipe=block(R,'name','STR_USE_DRILL_GOLD');assert.match(recipe,/space: 70\s+time: 1\s+requiredItems:\s+STR_TINY_DRILL: 1\s+STR_MENACING_HULL: 1\s+producedItems:\s+STR_FUEGO_ANOMALY: 1/);
 const nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const nativePins={'Savegame/Base.cpp':'74dfc9256c0b8bae9e10bc2412b7aee233d97f6897704e77f9319c2229223c99','Basescape/ManufactureInfoState.cpp':'0e4c93f6a474146a38dd2201751ad17698eebb059edd196fe49ed19fb3f3e23b','Savegame/Production.cpp':'926a0381a1c89d02298e97557662449a62da76a2c67a7d82847e2d643ef6d8f3'};
 for(const [f,h] of Object.entries(nativePins))assert.equal(sha(fs.readFileSync(path.join(nativeRoot,f))),h,f);
 const file='public/research-v2/forward/forward-core.js',p=path.join(root,file),before=fs.readFileSync(p),t=before.toString('utf8');
 const hook=[
 'const workshopExpected='+JSON.stringify({fundsStep,wellBuildStep,wellCompleteStep,goldManufactureStep})+';',
 'const workshopKeysEqual=(a,b)=>a===b||a&&b&&typeof a==="object"&&typeof b==="object"&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&workshopKeysEqual(a[k],b[k]));',
 'function workshopStep(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason});',
 ' const act=id=>input.researched.has(id)&&!input.disabled.has(id);',
 ' const seen=type=>history.find(h=>h.step?.type===type);',
 ' if(data.meta?.source?.metadataSha256!=="'+metadata+'"||!Object.entries('+JSON.stringify(rawPins)+').every(([file,sha256])=>arr(data.meta?.source?.rules).some(x=>x.file===file&&x.sha256===sha256)))return fail("workshop raw source mismatch");',
 ' if(input.pendingFree||input.difficulty!==1)return fail("workshop context missing or pending reward");',
 ' const world=structuredClone(input);',
 ' if(step.type==="receiveWorkshopFunds"){',
 '  if(!workshopKeysEqual(step,workshopExpected.fundsStep)||seen(step.type)||input.month<1||!Number.isSafeInteger(input.funds)||input.funds<0||input.score!=null&&(!Number.isFinite(input.score)||input.score<6000))return fail("invalid or duplicate conditional funds event");',
 '  if(!Number.isSafeInteger(input.funds+750000))return fail("funds overflow");world.funds+=750000;',
 '  return {ok:true,world,assumed:true,notes:["Original STR_GOODSCORE_SUPPLIES funds 750000, minScore6000, executionOdds75, weight100/1100; event occurrence and unknown score explicitly assumed; no score change."]};',
 ' }',
 ' if(step.type==="buildWorkshopWell"){',
 '  if(!workshopKeysEqual(step,workshopExpected.wellBuildStep)||seen(step.type)||!seen("retainStartingAssets")||!history.some(h=>h.step?.facilityEvidence?.mode==="starting-base-retained-v1")||!act("STR_INSPECT_MACHINERY")||!input.baseFunctions.has("WELL")||!input.baseFunctions.has("SHOP")||!Number.isSafeInteger(input.funds)||input.funds<425000)return fail("invalid or unaffordable original well construction");',
 '  world.funds-=425000;return {ok:true,world,assumed:true,notes:["Original well at empty (4,3), adjacent existing well, default retained layout assumed; cost425000 paid, 26 days construction, no space credit yet."]};',
 ' }',
 ' if(step.type==="completeWorkshopWell"){',
 '  const build=seen("buildWorkshopWell");if(!workshopKeysEqual(step,workshopExpected.wellCompleteStep)||!build||seen(step.type)||input.month<build.world.month+2)return fail("well not ready: require two month boundaries and uninterrupted construction assumption");',
 '  return {ok:true,world,assumed:true,notes:["At least one full intervening calendar month; 26 days elapsed if month continuity, no construction interruption. Additional well operational assumed. No native maintenance/calendar ledger."]};',
 ' }',
 ' return fail("unknown workshop step");',
 '}',
 'function checkSpecialWorkshop(history,input,step){',
 ' if(step.type!=="manufacture"||!/^STR_USE_DRILL_(GOLD|GRAY|RED|GREEN)$/.test(step.recipe??""))return null;',
 ' const fail=reason=>({ok:false,world:input,reason});',
 ' if(!workshopKeysEqual(step,workshopExpected.goldManufactureStep))return fail("special drill requires explicit verified workshop evidence; only gold recipe scoped");',
 ' if(!history.some(h=>h.step?.type==="completeWorkshopWell")||!input.baseFunctions.has("WELL")||!input.baseFunctions.has("SHOP")||!input.baseFunctions.has("LAB")||!input.baseFunctions.has("CPU"))return fail("special drill workspace unproven: 55 default, 70 + at least one engineer required");',
 ' return null;',
 '}'
 ].join('\n')+'\n';
 const replace=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,y);};
 let out=replace(t,"const allowed=new Set(['retainStartingAssets',","const allowed=new Set(['receiveWorkshopFunds','buildWorkshopWell','completeWorkshopWell','retainStartingAssets',");
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,'const before=current(),result=step.type==="retainStartingAssets"?','const before=current(),workshopError=checkSpecialWorkshop(snapshots,before,step);if(workshopError)return workshopError;const result=["receiveWorkshopFunds","buildWorkshopWell","completeWorkshopWell"].includes(step.type)?workshopStep(data,snapshots,before,step):step.type==="retainStartingAssets"?');
 // mark the gated manufacture conditional in trace, including original workspace and engineer evidence.
 out=replace(out,'conditional:result.assumed===true,notes:result.notes||[]','conditional:result.assumed===true||step.recipe==="STR_USE_DRILL_GOLD",notes:[...(result.notes||[]),...(step.recipe==="STR_USE_DRILL_GOLD"?["Default 55 + completed well20 = 75 total; assume 0 other used space and >=1 available engineer; 70 + 1 <= 75."]:[])]');
 const n=Buffer.from(out);fs.writeFileSync(p,n);
 return {file,beforeBlob:blob(before),afterBlob:blob(n),afterSha256:sha(n),rawPins,nativePins,defaultSpace:total,extraWellSpace:20,requiredSpace:70,engineerSpace:1,occupiedTiles:occupied.size,selectedTile:[4,3],scope:'Gold-only forward replay; actual event occurrence, score, operational retained layout, idle engineer and calendar assumed; not general production/capacity simulator.'};
}

export function projectGoldAnomalyRewards(data){
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const bytes=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h);assert(data.meta.source.rules.some(x=>x.file===f&&x.sha256===h));return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 assert.equal(data.meta.source.metadataSha256,metadata);
 const E=bytes['Piratez_Events.rul'],R=bytes['Piratez.rul'],id='STR_FUEGO_ANOMALY_EVENT';
 const block=(t,tag,id)=>{const k='\n  - '+tag+': '+id+'\n',i=t.indexOf(k);assert(i>=0,id);return t.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0];};
 const e=block(E,'name',id),script=block(E,'type',id);
 assert.match(script,/STR_FUEGO_ANOMALY: true\s+STR_ANOMALY_DEP: true\s+STR_ANOMALY_DEP2: false\s+itemTriggers:\s+STR_FUEGO_ANOMALY: true\s+executionOdds: 100/);
 const expected=Object.fromEntries([...e.match(/everyMultiItemList:\n((?:      STR_\w+: \d+\n)+)/)[1].matchAll(/^      (STR_\w+): (\d+)$/gm)].map(m=>[m[1],+m[2]]));
 assert.deepEqual(expected,{STR_CODEX_GOLD:1,STR_SILVER_BAR:12,STR_GOLD_BAR:36,STR_TREASURE_CHEST:1,STR_SPACE_SUIT:3,STR_CLOTHING_OFFICER:1,STR_OFFICERS_BATON:1});
 const itemSupply={...data.itemSupply},added=[];
 for(const [item,n] of Object.entries(expected)){
   assert(data.sourceItemIds.has(item));assert(block(R,'type',item));
   const existing=itemSupply[item],grants=existing?.eventGrants??[];
   const matched=grants.filter(g=>g.event===id&&g.scriptIds?.includes(id)).flatMap(g=>g.grants??[]).filter(g=>g.mode==='every'||g.mode==='everyMulti');
   if(matched.length){assert(existing.exists);assert.equal(matched.reduce((a,g)=>a+g.count,0),n,item);continue;}
   // The only omitted supplies evidenced by the failing replay were these two.
   assert(['STR_CODEX_GOLD','STR_OFFICERS_BATON'].includes(item),item);
   const grant={event:id,scriptIds:[id],grants:[{mode:'everyMulti',count:n}]};
   itemSupply[item]={...existing,exists:true,eventGrants:[...grants,grant]};
   added.push({item,count:n,previousSupply:existing??null});
 }
 assert.deepEqual(added.map(x=>x.item).sort(),['STR_CODEX_GOLD','STR_OFFICERS_BATON']);
 return {data:{...data,itemSupply},expected,added};
}
