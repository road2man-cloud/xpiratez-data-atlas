// B-owned source-bound follow-up from verified month-30 ALT4 GDX candidate.
// Isolated conditional supply continuation with retroactive receipt accounting. No production changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession as legacySession} from '../public/research-v2/forward/forward-core.js';
import {newForwardSession as proposalSession} from '../public/research-v2/forward/forward-core-b-proposal.js';
import {availableItemRewards,applyItemReward} from '../public/research-v2/forward/item-reward-replay-b-proposal.mjs';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const p=read('XPZ-B-0001-gdx-rejoin-month30-report.json'),early=read('XPZ-B-0001-gdx-early-continuation-report.json'),pers=read('XPZ-B-0001-gdx-persuasion-probe-report.json'),school=read('XPZ-B-0001-gdx-pupil-school-rejoin-report.json');
for(const [k,h] of Object.entries(p.source.pin))assert.equal(blob(k),h,k);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
globalThis.fetch=async u=>{const k=String(u).split('?')[0];return fs.existsSync(k)?new Response(fs.readFileSync(k)):new Response(null,{status:404});};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const t=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),m='export const directCareerRows = ';
const row=JSON.parse(t.slice(t.indexOf(m)+m.length).trim().replace(/;$/,''))[p.source.id];
const actions=[...row.actions.slice(0,188),...early.newActions,...pers.suffix,...school.suffix,...p.rejoinedActions];
assert.equal(actions.length,2129);

// The prior branch actions are already verified. Reconstruct them once to
// insert the missing original receipt and validate every later action anew.
const earlier=read('XPZ-B-0001-gdx-month30-followup-report.json'),hostage=read('XPZ-B-0001-gdx-hostage-reward-report.json'),free=read('XPZ-B-0001-gdx-free-research-report.json'),stone=read('XPZ-B-0001-gdx-sivalinga-offering-report.json');
const original=[...actions,...earlier.suffix,...hostage.suffix,...free.suffix,...stone.suffix.slice(0,4)];
assert.equal(original.length,2137);
const ev='STR_SACRIFICES',bless='STR_MUTANT_BLESSINGS',offering='STR_OFFERING_TO_PURPLE_BLOOM';
const originalIndex=835;
assert.equal(original[originalIndex].event,ev);assert.equal(original[originalIndex].type,'eventItem');
assert.equal(original.filter(a=>a.type==='collectItemReward'&&a.sourceIndex===originalIndex).length,0);


import {restoreSacrificeFixedProjection} from '../docs/parallel-development/evidence/B/proposals/sacrifice-fixed-projection.mjs';
import {readyFacilityCapabilityRoute,facilityProviders} from '../public/soldiers/modern/facility-capability.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rules=fs.readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez.rul');
assert.equal(sha(rules),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
const rt=rules.toString('utf8'),block=(tag,id)=>{const start=rt.indexOf('  - '+tag+': '+id+'\r\n')>=0?rt.indexOf('  - '+tag+': '+id+'\r\n'):rt.indexOf('  - '+tag+': '+id+'\n');assert(start>=0,id);return rt.slice(start).split(/\r?\n  - (?:name|type|id): /)[0];};
const pepper=block('type','STR_RED_PEPPER'),grapes=block('type','STR_GRAPES'),wheel=block('name','STR_SPIN_THE_WHEEL');
assert.match(pepper,/requiresBuy:\s*- STR_CUISINE/);assert.match(pepper,/costBuy: 400/);assert(!/costBuy:/.test(grapes));assert.match(wheel,/\[7, \{STR_GRAPES: 3\}\]/);assert.match(wheel,/\[7, \{STR_RED_PEPPER: 3\}\]/);assert.equal([...wheel.matchAll(/- \[(\d+), \{/g)].reduce((n,m)=>n+Number(m[1]),0),666);
const restored=restoreSacrificeFixedProjection(data);assert(restored.ok);
const prior=read('XPZ-B-0001-sacrifice-early-monthly-result.json');
assert.equal(sha(fs.readFileSync('XPZ-B-0001-sacrifice-early-monthly-result.json')),'121047a62e43265f92874840f9145724b0e267eb288d1d47145a3a9bc23f4e10');
assert.equal(prior.end.actions,2196);
const inserts=new Map(prior.log.map(r=>[r.index,r.step])),mapping=[],steps=[],rebind=[];
let j=0;
for(let i=0;i<prior.end.actions;i++){
 if(inserts.has(i)){steps.push(inserts.get(i));continue;}
 let a=original[j];assert(a);mapping.push(i);
 if(a.type==='collectItemReward'){
  const sourceIndex=mapping[a.sourceIndex];assert(Number.isInteger(sourceIndex));
  if(sourceIndex!==a.sourceIndex)rebind.push({oldIndex:j,newIndex:i,oldSource:a.sourceIndex,newSource:sourceIndex,key:a.receiptKey});
  a={...a,sourceIndex};
 }
 steps.push(a);j++;
}
assert.equal(j,2137);assert.deepEqual(rebind,prior.rebind);


import {restoreGrapeForestProjection,grapeSourcePins} from '../docs/parallel-development/evidence/B/proposals/grape-forest-projection.mjs';
import {mapSpecimenRoutes,mapSpecimenClaimKey} from '../public/soldiers/modern/specimen-supply.js';
const root=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const rawTexts={};
for(const [file,hash] of Object.entries(grapeSourcePins)){
 const bytes=fs.readFileSync(root+'/'+file);assert.equal(sha(bytes),hash,file);rawTexts[file]=bytes.toString('utf8').replace(/\r\n/g,'\n');
}
const planet=rawTexts['Piratez_Planet.rul'],faction=rawTexts['Piratez_Factions.rul'],maps=rawTexts['Piratez_Mapscripts.rul'];
const getBlock=(src,marker,end)=>{const at=src.indexOf(marker);assert(at>=0,marker);return src.slice(at).split(end)[0];};
const forestAt=planet.indexOf('\n  - name: FOREST\n    ambience:');assert(forestAt>=0);const forest=getBlock(planet.slice(forestAt+1),'  - name: FOREST\n',/\n  - name: /);
assert.match(forest,/script: STANDARDMAX/);
const mapBlock=getBlock(forest,'      - name: FOREST02\n',/\n      - name: /);
assert.match(mapBlock,/width: 10\s+length: 10/);
const pools=[...mapBlock.matchAll(/position: \[([^\]]+)\]\s+amount: 1\s+mixed: true\s+itemList: \[([^\]]+)\]/g)].map(m=>({positions:m[1].split(',').map(Number),items:m[2].split(',').map(x=>x.trim())}));
assert.equal(pools.length,2);assert.deepEqual(pools.map(x=>x.positions),[[7,4,0],[2,7,0]]);
for(const pool of pools){assert.equal(pool.items.length,17);assert.equal(pool.items.filter(x=>x==='STR_GRAPES').length,1);assert.equal(pool.items.filter(x=>x==='STR_SHROOM_RED').length,2);}
const missionScript=getBlock(faction,'  - type: zombieOutbreak\n',/\n  - type: /);
assert.match(missionScript,/missionWeights:\s+0:\s+STR_LOC_ZOMBIE_OUTBREAK: 100/);
assert.match(missionScript,/regionWeights: \*NonColdRegions/);assert.match(missionScript,/useTable: false/);
assert.match(missionScript,/executionOdds: 18/);assert.match(missionScript,/firstMonth: 1\s+lastMonth: 10/);
assert(!/researchTriggers|itemTriggers|facilityTriggers|[mM]inDifficulty|[mM]axDifficulty|maxRuns|[mM]inScore|[mM]axScore|[mM]inFunds|[mM]axFunds/.test(missionScript));
const deploymentMarker='  - type: STR_LOC_ZOMBIE_OUTBREAK\n    alert:';
const deployment=getBlock(faction,deploymentMarker,/\n  - type: /);
assert.match(deployment,/terrains: &terrainsZombieOutbreak\s+- FOREST\n/);assert(!/\n    script:/.test(deployment));
const mapScript=getBlock(maps,'  - type: STANDARDMAX\n',/\n  - type: /);
assert.match(mapScript,/- type: addBlock\s+size: 1\s+executions: 5/);
const engineRoot=process.env.XPZ_ENGINE_ROOT||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
const enginePins={'Mod/RuleMissionScript.cpp':'c0515eee2ad45166b0b5d41c067342eb42787c1ab6238235386d93250cf8a87a','Battlescape/BattlescapeGenerator.cpp':'74c9ba9aebfb88b402204bb569f94ae4a75f98c1cc9acc06c68c0a24fe264db3','Geoscape/GeoscapeState.cpp':'1a2f7181917954c750c1cd6b54b3f55ffd55e8a025c120133cb84b8887ff3027'};
const eng={};
for(const [file,hash] of Object.entries(enginePins)){const bytes=fs.readFileSync(engineRoot+'/'+file);assert.equal(sha(bytes),hash,file);eng[file]=bytes.toString('utf8');}
assert.match(eng['Mod/RuleMissionScript.cpp'],/while \(monthsPassed < rw->first\)\s+\+\+rw;\s+return rw->second->choose\(\)/);
assert.match(eng['Mod/RuleMissionScript.cpp'],/_minDifficulty\(0\), _maxDifficulty\(4\), _maxRuns\(-1\)/);
assert.match(eng['Battlescape/BattlescapeGenerator.cpp'],/if \(rngItems.mixed\)[\s\S]{0,160}index = RNG::generate\(0, rngItems.itemList.size\(\) - 1\)/);
assert.match(eng['Geoscape/GeoscapeState.cpp'],/isNewMonth \? mod->getMissionScriptList\(\) : mod->getAdhocScriptList\(\)/);
const item='STR_GRAPES',mission='STR_LOC_ZOMBIE_OUTBREAK',script='zombieOutbreak';
assert.equal(mapSpecimenRoutes(data,item,1,1).length,0);
const fixture=()=>({meta:structuredClone(data.meta),sourceItemIds:new Set(data.sourceItemIds),itemSupply:{[item]:structuredClone(data.itemSupply[item]),STR_SHROOM_RED:structuredClone(data.itemSupply.STR_SHROOM_RED)}});
const neg=[];
for(const [name,change] of [
 ['wrong version',d=>d.meta.mod.version='bad'],
 ['wrong source hash',d=>d.meta.source.rules.find(x=>x.file==='Piratez_Planet.rul').sha256='bad'],
 ['missing catalog item',d=>d.sourceItemIds.delete(item)],
 ['wrong draw pool',d=>d.itemSupply.STR_SHROOM_RED.mapLoot.sources.find(s=>s.terrain==='FOREST'&&s.block==='FOREST02'&&s.mapScript==='STANDARDMAX').draws[0].poolLength=99],
 ['wrong mission window',d=>d.itemSupply.STR_SHROOM_RED.mapLoot.sources.find(s=>s.terrain==='FOREST'&&s.block==='FOREST02'&&s.mapScript==='STANDARDMAX').missionPaths.find(p=>p.script===script).lastMonth=99]
]){
 const d=fixture();change(d);const before=JSON.stringify(d.itemSupply[item]);assert(!restoreGrapeForestProjection(d).ok,name);assert.equal(JSON.stringify(d.itemSupply[item]),before);neg.push(name);
}
const projection=restoreGrapeForestProjection(data);assert(projection.ok,JSON.stringify(projection));assert.equal(projection.added,1);assert.deepEqual(restoreGrapeForestProjection(data),{ok:true,added:0});
assert.equal(mapSpecimenRoutes(data,item,1,0)[0].evidence.month,1);assert.equal(mapSpecimenRoutes(data,item,1,11).length,0);assert.equal(mapSpecimenRoutes(data,item,2,1).length,0);
const checkpoint=read('XPZ-B-0001-early-trophy-fruit-result.json');
assert.equal(sha(fs.readFileSync('XPZ-B-0001-early-trophy-fruit-result.json')),'2229d92e00c29ee6e5e75778abe88de1f37ba36e2b011faf7d64f40b128fad34');
const at=steps.findIndex(a=>a.event==='STR_ENJOYING_THE_DREAM'&&a.research==='STR_CLOAKING_DEVICE');assert.equal(at,575);
const reserved=new Set(),blockedSourceActions=[];let month=0;
for(const [i,a] of steps.slice(0,at).entries()){
 if(a.type==='advanceMonth')month=a.month;
 if(a.mapLootEvidence?.script===script||a.mapLootEvidence?.deployment===mission||a.deployment===mission||a.script===script){reserved.add(month);blockedSourceActions.push({i,month,step:a});}
}
const s=proposalSession(data,{contextual:true}),claimed=new Set(),inserted=[],mapped=[],rebound=[],skipped=[];
const stock=id=>s.current().items[id]??0;
function claim(){
 const w=s.current(),m=w.month;
 if(m<1||m>10||reserved.has(m)||claimed.has(m)||w.pendingFree||inserted.length>=7)return;
 const route=mapSpecimenRoutes(data,item,1,m).find(r=>r.evidence.month===m);
 assert(route);const key=mapSpecimenClaimKey(route.evidence);
 assert(!inserted.some(x=>x.key===key));
 const step={type:'externalInputs',items:{[item]:1},functions:[],funds:0,assumption:true,reason:'Conditional mission loot: one grape from verified FOREST02 draw',mapLootEvidence:route.evidence};
 const old=stock(item),idx=s.actionCount(),r=s.append(step);assert(r.ok,JSON.stringify({m,reason:r.reason}));
 assert.equal(stock(item),old+1);claimed.add(m);inserted.push({index:idx,month:m,key,step});
}
for(let i=0;i<at;i++){
 claim();let a=steps[i];mapped.push(s.actionCount());
 if(a.type==='collectItemReward'){
  assert(Number.isInteger(mapped[a.sourceIndex]));if(mapped[a.sourceIndex]!==a.sourceIndex)rebound.push({i,old:a.sourceIndex,new:mapped[a.sourceIndex]});
  a={...a,sourceIndex:mapped[a.sourceIndex]};
 }
 const r=s.append(a);assert(r.ok,JSON.stringify({i,reason:r.reason,step:a}));
}
assert.equal(s.current().month,20);assert.equal(s.current().researched.size,checkpoint.start.research);assert.equal(s.current().funds,checkpoint.start.funds);
assert.equal(s.actionCount(),at+inserted.length);assert.equal(stock(item),inserted.length);
assert.deepEqual([...s.current().baseFunctions].sort(),[...checkpoint.start.functions].sort());
const grapeCount=stock(item);
const purchase=checkpoint.probes.find(x=>x.tag==='pepper purchase'&&x.ok).step;
const before=s.current().funds,pr=s.append(purchase);assert(pr.ok,pr.reason);assert.equal(s.current().funds,before-2800);assert.equal(stock('STR_RED_PEPPER'),7);
const report={schema:'XPZ_B_GRAPE_FOREST_PREFIX_V1',priorCommit:'6690059af14f0df6f73c416ad76322a34a834cc3',routeSource:p.source,rawPins:grapeSourcePins,enginePins,projection,negativeTests:neg,source:{item,mission,script,terrain:'FOREST',block:'FOREST02',window:[1,10],odds:18,perPlacementDraw:'1/17',originalWeightBucket:{month:0,weight:100}},baseline:{actions:at,month:20,research:checkpoint.start.research,funds:checkpoint.start.funds},reservedMonths:[...reserved],blockedSourceActions,inserted,reboundCount:rebound.length,end:{actions:s.actionCount(),month:s.current().month,research:s.current().researched.size,grapes:grapeCount,pepper:stock('STR_RED_PEPPER'),funds:s.current().funds,gamb:s.current().baseFunctions.has('GAMB')},allOriginalPrefixActionsPreserved:true,actualGameCertified:false,productionChanged:false,limitations:['One distinct assumed mission and one grape receipt per month, enforced by this test, not by general replay','Mission generation, terrain/block RNG, geography and recovery time not simulated','No full suffix or rank/difficulty replan; construction and budget remain unresolved']};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,inserted:inserted.map(x=>({index:x.index,month:x.month})),blockedSourceActions:blockedSourceActions.map(x=>({i:x.i,month:x.month}))}));
