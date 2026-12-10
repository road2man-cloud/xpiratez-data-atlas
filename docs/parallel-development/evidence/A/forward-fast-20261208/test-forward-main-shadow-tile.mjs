import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {loadProof,addTileSource,patchTileValidator,tileSource,item} from './shadow-tile-recovery-v1.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-shadow-event-index.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'17e4e00131aad074cf375d01a65e3f54154415773d34afc626244e0964641a0e');
const fixture=readFileSync(new URL('shadow-tile-recovery-v1-fixture.json',import.meta.url));
assert.equal(sha(fixture),'369271d749c5dec2a3b0ba61e02ffbff13813688e676f13047c66244365ed850');assert(Object.values(JSON.parse(fixture).checks).every(Boolean));
loadProof();
globalThis.__xpzTilePatch=patchTileValidator;
globalThis.__xpzAddTileSource=addTileSource;
let patched=0;
globalThis.__xpzShadowTileTransform=function(s){
 assert(s.includes('let spawnSource;const modes=')&&s.includes('freshProof.eventIndex='));assert.equal(++patched,1);
 function edit(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 edit("?spawnSource:mode!==","?globalThis.__xpzTilePatch(spawnSource):mode!==");
 edit('const latestWorld=q.current();','let latestWorld=q.current();');
 const start=s.indexOf("const targets=['STR_GNOMEDISC'"),end=s.indexOf("if(!active(q.current(),witch)){",start);assert(start>0&&end>start);
 s=s.slice(0,start)+String.raw`
const idxBytes=local('forward-main-shadow-event-index-result.json'),idxCheckpoint=JSON.parse(idxBytes);
assert.equal(sha(idxBytes),'62a33a8c2cf68f87b3ccce6206fed4c9a3145f6fb01dafd319d0159aa37611c2');assert(idxCheckpoint.independentReplay);
pSpawn=globalThis.__xpzAddTileSource(pSpawn);
q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...idxCheckpoint.route]});assert.equal(q.actionCount(),3299);assert.equal(q.current().researched.size,2330);assert.equal(digest(q.current()),idxCheckpoint.summary.finalWorldDigest);
latestWorld=q.current();protectedIds.splice(0,protectedIds.length,...[...latestWorld.researched].filter(id=>active(latestWorld,id)));
{
const comm='STR_SHADOW_COMMUNICATOR',part='STR_PLASMA_SPITTER_PARTS',spitter='STR_PLASMA_SPITTER',gravity='STR_GRAVITY_PHYSICS';
const targets=[comm,'STR_TEC_006','STR_TEC_007','STR_DARK_STAR','STR_SCHOOLING_2_B','STR_SOULSENSE','STR_SMUGGLER_NEGOTIATOR','STR_TANNHAUSER_GATES','STR_MUTANT_SELF_DEFENSE','STR_CAPTAINS_RANK_10','STR_GUILD_ANGRY',part,spitter,gravity,'STR_CANNONS_ASSEMBLY_2','STR_GAT_LASCANNON_PARTS','STR_GAUSS_CANNON_PARTS',shadow];
const missing=id=>(pSpawn.researchRules[id]?.dependencies??[]).filter(k=>!active(q.current(),k));
const state=()=>targets.map(id=>({id,active:active(q.current(),id),disabled:q.current().disabled.has(id),stock:stock(id),missing:missing(id)}));
console.log('TILE BEFORE '+JSON.stringify(state()));
const proofBytes=local('shadow-communicator-map-recovery-result.json');assert.equal(sha(proofBytes),'5073c57eeeab890abf747147049da83f548ca09611c209ba93bd7d3c55d8a06e');
freshProof.specialTile={proofSha:sha(proofBytes),fixtureSha:'369271d749c5dec2a3b0ba61e02ffbff13813688e676f13047c66244365ed850',source:pSpawn.itemSupply[comm].mapLoot.sources.find(x=>x.placement==='specialTileRecovery')};
function getTile(){return mod.mapSpecimenRoutes(pSpawn,comm,1,q.current().month).filter(x=>x.evidence.placement==='specialTileRecovery').find(x=>x.researchPositive.every(id=>active(q.current(),id))&&!x.researchNegative.some(id=>active(q.current(),id))&&x.itemNegative.every(id=>!stock(id)&&!q.current().otherItems?.[id]));}
if(!active(q.current(),comm)&&!stock(comm)){
 let c=getTile();
 if(!c){for(const gate of ['STR_TEC_007','STR_TEC_006']){plan(gate);if(getTile())break;}c=getTile();}
 if(c){const receipt={type:'externalInputs',items:{[comm]:1},functions:[],funds:0,assumption:true,reason:'Conditional non-aborted recovery of intact WHITEBASE_13 special tile 102',mapLootEvidence:c.evidence};assert(mod.checkMapSpecimenAssumption(q.current(),receipt,pSpawn).ok);if(apply(receipt,'special-tile-receipt')){assert.equal(stock(comm),1);const n=q.actionCount();assert(!q.append(receipt).ok);assert.equal(q.actionCount(),n);}}
}
if(stock(comm))plan(comm);
const auditBytes=local('plasma-craft-source-audit-result.json');assert.equal(sha(auditBytes),'73c80110c62a53c4acf9a64a381a7008ec8ef3e66e5f55294f536413ccb57202');
const plasmaAudit=JSON.parse(auditBytes);const c=plasmaAudit.craftRows.find(x=>x.craft==='STR_VESSEL_SOTL'),m=plasmaAudit.paths.find(x=>x.craft===c.craft&&x.mission==='STR_ALIEN_HARVEST'&&x.script==='researchRetaliation');
assert.equal(c.count,6);assert.equal(m.weightAt57,5);assert(m.rawScript.includes('      STR_MUTANT_SELF_DEFENSE: true')&&m.rawScript.includes('    executionOdds: 50')&&m.rawScript.includes('    targetBaseOdds: 50'));assert(!m.rawScript.some(x=>/^    (minDifficulty|maxDifficulty|conditionals|lastMonth|firstMonth|itemTriggers):/.test(x)));
const gate='STR_MUTANT_SELF_DEFENSE';
if(!active(q.current(),part)&&!stock(part)&&!active(q.current(),gate))plan(gate);
if(active(q.current(),gate)&&stock(part)<(active(q.current(),part)?4:5)){
 const mo=q.current().month,source={placement:'fixedOnBlock',count:6,terrain:c.terrain,block:c.block,missionPaths:[{deployment:c.craft,mission:m.mission,script:m.script,executionOdds:50,firstMonth:0,lastMonth:-1,monthWeights:[{month:mo,weight:5}],researchPositive:[gate],researchNegative:[],itemPositive:[],itemNegative:[]}]};
 const prev=pSpawn.itemSupply[part]??{},mp=prev.mapLoot??{},rows=mp.sources??[];
 pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[part]:{...prev,exists:true,mapLoot:{...mp,sourceCount:rows.length+1,sources:[...rows,source]}}}};
 const saved=q.exportRoute();const d0=digest(q.current());q=engine.restoreForwardSession(pSpawn,saved);assert.equal(digest(q.current()),d0);
 freshProof.plasma={auditSha:sha(auditBytes),source,rawPath:m,rawCraft:c};
 const receipt={type:'externalInputs',items:{[part]:6},functions:[],funds:0,assumption:true,reason:'Conditional full recovery of six fixed SOTL components after intercepting positive harvest mission',mapLootEvidence:{item:part,terrain:c.terrain,block:c.block,deployment:c.craft,mission:m.mission,script:m.script,month:mo}};
 if(apply(receipt,'SOTL-parts')){const n=q.actionCount();assert(!q.append(receipt).ok);assert.equal(q.actionCount(),n);}
}
if(stock(part)&&!active(q.current(),part))apply({type:'research',id:part},'parts-study');
for(const id of [spitter,gravity,shadow])plan(id);
assert([...latestWorld.researched].filter(id=>active(latestWorld,id)).every(id=>active(q.current(),id)));assert(latestWorld.mapClaimKeys.every(k=>q.current().mapClaimKeys.includes(k)));
console.log('TILE AFTER '+JSON.stringify(state()));
}
`+s.slice(end);
 edit("priorActions:3284,priorResearch:2319","priorActions:3299,priorResearch:2330");
 edit("priorSha:sha(shadowBytes),scope:digest({prior:shadowCheckpoint.scope,projection:scope(pSpawn),freshProof})","priorSha:sha(idxBytes),scope:digest({prior:idxCheckpoint.scope,projection:scope(pSpawn),freshProof})");
 edit("newSuffix:route.slice(3284)","newSuffix:route.slice(3299)");
 s=s.replaceAll('XPZ_A_MAIN_SHADOW_EVENT_INDEX_V1','XPZ_A_MAIN_SHADOW_TILE_V1').replaceAll('forward-main-shadow-event-index-pending.json','forward-main-shadow-tile-pending.json').replaceAll('forward-main-shadow-event-index-result.json','forward-main-shadow-tile-result.json');
 s=s.replace("local('forward-main-shadow-tile-result.json')","local('forward-main-shadow-event-index-result.json')");
 return s;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;const s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const anchor='return {...r,source:s};';assert.equal(s.split(anchor).length,2);return {...r,source:s.replace(anchor,'return {...r,source:globalThis.__xpzShadowTileTransform(s)};')};}});
await import(prior.href);assert.equal(patched,1);
