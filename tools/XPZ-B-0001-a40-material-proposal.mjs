// followup-101: reconcile previously uncredited loot and settle exact original recipes.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a','Piratez_Mapscripts.rul':'3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b'};
const recipeDefs={
 purse:{recipe:'STR_MONEY_PURSE_XXX',requires:['STR_MONEY_PURSE'],functions:[],input:{STR_MONEY_PURSE:1},output:{STR_CREDIT_CHIP_D:24,STR_CREDIT_CHIP_M:18,STR_CREDIT_CHIP_00:14,STR_CREDIT_CHIP_01:3},cost:0,time:5},
 donation:{recipe:'STR_BOUNTY_HUNTING_DONATION_JACK',requires:['STR_TROPHIES'],functions:[],input:{STR_GLAMOUR:1},output:{STR_TROPHY_CREDIT_JACK:10},cost:100000,time:5},
 wheel:{recipe:'STR_SPIN_THE_WHEEL',requires:['STR_GAMBLING'],functions:['GAMB'],input:{STR_CREDIT_CHIP_M:1,STR_TROPHY_CREDIT_JACK:1},output:{STR_CASINO_KUPON_2:1},cost:0,time:1,weight:20},
 coupon:{recipe:'STR_CASINO_KUPON_2_RECLAIM',requires:['STR_GAMBLING'],functions:['GAMB'],input:{STR_CASINO_KUPON_2:1},output:{STR_CHEM_COAT:1,STR_GAS_MASK:1,STR_AY_GOGGLES:1},cost:0,time:1,weight:1}
};
export const a40Steps={
 duel:{type:'settleHistoricalGdxDuelLoot',captureActionIndex:260,successActionIndex:261,occurrenceMonth:12,items:{STR_OCCULAR:1,STR_ACADEMY_CORPSE:1,STR_LINGERIE:2,STR_GDXCAR_ITEM:1},assumeIntactUncreditedExtraction:true,sourceHashes:pins},
 ...Object.fromEntries(Object.entries(recipeDefs).map(([key,r])=>[key,{type:'settleKnightA40Recipe',recipe:r.recipe,assumeIdleEngineerAndWorkspace:true,assumeCompletion:true,...(r.weight?{assumeOutcome:true,selectedOutput:r.output}:{}),rawSha256:pins['Piratez.rul']} ])),
 build:{type:'buildKnightWorkshop',facility:'STR_WORKSHOP',x:5,y:4,assumeRetainedConnectedLayout:true,rawSha256:pins['Piratez.rul']},
 complete:{type:'completeKnightWorkshop',facility:'STR_WORKSHOP',x:5,y:4,assumeUninterruptedConstruction:true}
};
export function applyA40Proposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const raw=Object.fromEntries(Object.entries(pins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h,f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 const get=(f,tag,id,re)=>{const a=[...raw[f].matchAll(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','gm'))].map(x=>x[0]).filter(x=>re.test(x));assert.equal(a.length,1,id);return a[0];};
 const R='Piratez.rul',F='Piratez_Factions.rul',P='Piratez_Planet.rul',M='Piratez_Mapscripts.rul';
 const dep=get(F,'type','STR_LOC_GDX_DUEL',/itemSets:/);assert.match(dep,/alienRank: 20\s+lowQty: 1\s+highQty: 1\s+dQty: 0/);assert.equal((dep.match(/- STR_OCCULAR\b/g)||[]).length,5);assert.equal((dep.match(/- STR_ACADEMY_CORPSE\b/g)||[]).length,5);assert.equal((dep.match(/- STR_DAZZLING_DISC\b/g)||[]).length,5);
 const terrain=get(P,'name','GDX_DUEL',/mapBlocks:/);assert.equal((terrain.match(/- name: /g)||[]).length,2);assert.match(terrain,/name: DUEL_00\s+width: 40\s+length: 40/);assert.match(terrain,/STR_GDXCAR_ITEM:\s+- \[0, 20, 3\]/);assert.match(terrain,/STR_LINGERIE:\s+- \[0, 20, 3\]\s+- \[0, 20, 3\]/);assert.match(get(M,'type','GDX_DUEL',/commands:/),/commands:\s+- type: addBlock\s+groups: 0\s+size: 4/);
 const getRecipe=id=>get(R,'name',id,/requiredItems:/);
 const objectBlock=(b,key)=>Object.fromEntries([...(b.match(new RegExp('^    '+key+':\\n((?:      STR_\\w+: \\d+\\n)+)','m'))?.[1]??'').matchAll(/^      (STR_\w+): (\d+)$/gm)].map(x=>[x[1],+x[2]]));
 for(const r of Object.values(recipeDefs)){const b=getRecipe(r.recipe);assert.deepEqual(objectBlock(b,'requiredItems'),r.input);assert.match(b,new RegExp('time: '+r.time+'\\s+cost: '+r.cost+'(?:\\n|$)'));for(const id of r.requires)assert.match(b,new RegExp('requires:\\s+- '+id));if(r.functions.length)assert.match(b,/requiresBaseFunc: \[GAMB\]/);
  if(r.weight){const items=Object.entries(r.output).map(([k,n])=>k+': '+n).join(', ');assert(b.includes('- ['+r.weight+', {'+items+'}]'));assert.match(b,/producedItems: \{\}/);}else assert.deepEqual(objectBlock(b,'producedItems'),r.output);
 }
 const workshop=get(R,'type','STR_WORKSHOP',/workshops:/);assert.match(workshop,/buildCost: 800000\s+buildTime: 32/);assert.match(workshop,/maxAllowedPerBase: 1\s+workshops: 30\s+provideBaseFunc: \[WORKS, SHOP\]\s+requires:\s+- STR_WORKSHOP/);assert(!/\n    (size|sizeX|sizeY|buildCostItems|upgradeOnly):/.test(workshop));
 const layout=raw[R].slice(raw[R].indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];for(const m of layout.matchAll(/^    - type: (STR_\w+)\n      x: (\d+)\n      y: (\d+)$/gm)){const q=get(R,'type',m[1],/mapName:/),size=k=>Number(q.match(new RegExp('^    '+k+': (\\d+)$','m'))?.[1]??q.match(/^    size: (\d+)$/m)?.[1]??1);assert(!(Number(m[2])<=5&&5<Number(m[2])+size('sizeX')&&Number(m[3])<=4&&4<Number(m[3])+size('sizeY')),'workshop overlap '+m[1]);}
 const p=path.join(root,'public/research-v2/forward/forward-core.js'),before=fs.readFileSync(p),t=before.toString('utf8');
 const hook=[
 'const a40Expected='+JSON.stringify(a40Steps)+';',
 'const a40Recipes='+JSON.stringify(Object.values(recipeDefs))+';',
 'function a40Replay(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason}),act=id=>input.researched.has(id)&&!input.disabled.has(id),seen=type=>history.find(h=>h.step?.type===type);',
 ' if(input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!Number.isSafeInteger(input.funds)||!Object.entries('+JSON.stringify(pins)+').every(([file,sha256])=>arr(data.meta?.source?.rules).some(x=>x.file===file&&x.sha256===sha256)))return fail("A40 source or context invalid");',
 ' const world=structuredClone(input);',
 ' if(step.type==="settleHistoricalGdxDuelLoot"){',
 '  if(!sameLeaderPrison(step,a40Expected.duel)||seen(step.type)||!act("STR_LOC_GDX_DUEL_DONE"))return fail("historical duel receipt invalid");',
 '  const actions=history.filter(h=>h.step),capture=actions[step.captureActionIndex],success=actions[step.successActionIndex];',
 '  const e=capture?.step?.mapLootEvidence;if(e?.deployment!=="STR_LOC_GDX_DUEL"||e?.placement!=="deploymentLiveCapture"||e?.item!=="STR_DOCTOR_X"||e?.month!==12||capture.step.items?.STR_DOCTOR_X!==1||success?.step?.deployment!=="STR_LOC_GDX_DUEL"||success.step.research!=="STR_LOC_GDX_DUEL_DONE")return fail("historical occurrence not found");',
 '  for(const [id,n] of Object.entries(step.items)){if(!data.sourceItemIds.has(id)||history.some(h=>h.step?.mapLootEvidence?.deployment==="STR_LOC_GDX_DUEL"&&h.step?.items?.[id]))return fail("duplicate or invalid historical item");const sources=arr(data.itemSupply[id]?.mapLoot?.sources);if(!sources.some(x=>x.count===n&&(x.deployment==="STR_LOC_GDX_DUEL"&&x.placement==="deploymentItemSet"&&x.deploymentRow===1||x.terrain==="GDX_DUEL"&&x.block==="DUEL_00"&&x.placement==="fixedOnBlock"&&x.blockSelection==="soleCandidateForAddBlock")&&arr(x.missionPaths).some(m=>m.deployment==="STR_LOC_GDX_DUEL"&&m.script==="gdxDuelMission")))return fail("historical source absent: "+id);world.items[id]=(world.items[id]??0)+n;}',
 '  return {ok:true,world,assumed:true,notes:["One-time late settlement tied to historical action260/261, not a second duel. Additional intact extraction assumed; only listed previously uncredited source-backed items."]};',
 ' }',
 ' if(step.type==="settleKnightA40Recipe"){const r=a40Recipes.find(x=>x.recipe===step.recipe),expected=Object.values(a40Expected).find(x=>x.recipe===step.recipe);if(!r||!sameLeaderPrison(step,expected)||history.some(h=>h.step?.type===step.type&&h.step?.recipe===step.recipe)||!r.requires.every(act)||!r.functions.every(f=>input.baseFunctions.has(f))||input.funds<r.cost||!Object.entries(r.input).every(([id,n])=>(input.items[id]??0)>=n))return fail("recipe requirements missing or duplicate");for(const [id,n] of Object.entries(r.input))world.items[id]-=n;for(const [id,n] of Object.entries(r.output)){if(!data.sourceItemIds.has(id))return fail("unknown output");world.items[id]=(world.items[id]??0)+n;}world.funds-=r.cost;return {ok:true,world,assumed:true,notes:["Exact original recipe and whole selected bundle. Engineer and completion assumed; random outcome conditional, not guaranteed."]};}',
 ' if(step.type==="buildKnightWorkshop"){if(!sameLeaderPrison(step,a40Expected.build)||seen(step.type)||!act("STR_WORKSHOP")||!input.facilities.has("STR_PERSONAL_LABS")||input.facilities.has("STR_WORKSHOP")||input.funds<800000)return fail("workshop prerequisites missing");world.funds-=800000;}',
 ' else if(step.type==="completeKnightWorkshop"){const b=seen("buildKnightWorkshop");if(!sameLeaderPrison(step,a40Expected.complete)||seen(step.type)||!b||input.month<b.world.month+3)return fail("32-day workshop not ready");world.facilities.add("STR_WORKSHOP");world.baseFunctions.add("WORKS");world.baseFunctions.add("SHOP");}',
 ' else return fail("unknown A40 action");return {ok:true,world,assumed:true,notes:["Original workshop 800000, 32 days, max one per base. Adjacent retained layout and calendar continuity assumed; operational only after three month boundaries."]};',
 '}'
 ].join('\n')+'\n';
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
 let out=replace(t,'const allowed=new Set([','const allowed=new Set(["settleHistoricalGdxDuelLoot","settleKnightA40Recipe","buildKnightWorkshop","completeKnightWorkshop",');
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,'const result=Object.hasOwn(fundedExpected,step.type)?','const result=["settleHistoricalGdxDuelLoot","settleKnightA40Recipe","buildKnightWorkshop","completeKnightWorkshop"].includes(step.type)?a40Replay(data,snapshots,before,step):Object.hasOwn(fundedExpected,step.type)?');
 fs.writeFileSync(p,out);return {pins,recipeDefs,beforeSha256:sha(before),afterSha256:sha(Buffer.from(out)),scope:'Late conditional duel loot settlement; exact bounded recipe bundles; paid workshop. No game save changed.'};
}
