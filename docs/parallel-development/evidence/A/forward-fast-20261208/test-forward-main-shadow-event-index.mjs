import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const prior=new URL('test-forward-main-shadow-event.mjs',import.meta.url);
assert.equal(createHash('sha256').update(readFileSync(prior)).digest('hex'),'53433284aca4fdad6fc27958a394a1b35c9e9a0a2113c30125870f0824d7f560');
let patched=0;
registerHooks({load(url,ctx,next){
 const r=next(url,ctx);if(!url.startsWith('data:text/javascript;base64,'))return r;
 let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');
 if(!s.includes('let spawnSource;const modes=')||!s.includes("SHADOW BEFORE "+'\x27'))return r;
 assert.equal(++patched,1);
 function edit(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 edit("const latestWorld=q.current();",String.raw`
const shadowBytes=local('forward-main-shadow-event-result.json'),shadowCheckpoint=JSON.parse(shadowBytes);
assert.equal(sha(shadowBytes),'addd935ac40cdf6583058e66892bfa2231f5ebdad7465ade065b2d468669434a');assert(shadowCheckpoint.independentReplay);
q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...shadowCheckpoint.route]});assert.equal(q.actionCount(),3284);assert.equal(q.current().researched.size,2319);assert.equal(digest(q.current()),shadowCheckpoint.summary.finalWorldDigest);
const latestWorld=q.current();
`);
 edit("const targets=['STR_GNOMEDISC'",String.raw`
const expectedWeights=[100,75,75,100,50,100,100];
assert.deepEqual(rawEs.lines.filter(x=>/^        STR_.*: [0-9]+$/.test(x)).map(x=>Number(x.split(': ').at(-1))),expectedWeights);
assert(rawEs.lines.every((x,i)=>i===0||/^    (eventWeights|executionOdds|researchTriggers):/.test(x)||/^      0:$/.test(x)||/^        STR_.*: [0-9]+$/.test(x)||/^       STR_.*: true$/.test(x)||!x.trim()||x.trim().startsWith('#')));
assert(!rawEv.lines.some(x=>/^    (researchList|researchListProtected|research|spawnedResearch|everyResearch|randomResearch)/.test(x)));
const itemList=rawEv.lines.find(x=>x.includes('randomItemList:')).split('[')[1].split(']')[0].split(',').map(x=>x.trim());
assert.equal(itemList.length,16);assert.equal(itemList.filter(x=>x===corpse).length,1);
const rawRoute={script:es,mode:'weighted',monthWeights:[{month:0,weight:100,totalWeight:expectedWeights.reduce((a,b)=>a+b,0)}],oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,firstMonth:0,lastMonth:null,executionOdds:23,researchPositive:['STR_CAPTAIN_JACKSORE','STR_CAPTAIN_YESRED_NOGREEN'],researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],pactPositive:[],pactNegative:[],otherConditions:{}};
assert(!Object.values(pSpawn.eventResearchSources).flat().some(x=>x.event===ev));
const patchedSupply={...pSpawn.itemSupply};let count=0;
for(const [id,entry] of Object.entries(pSpawn.itemSupply)){
 if(!(entry.eventGrants??[]).some(g=>g.event===ev))continue;
 assert(itemList.includes(id));
 patchedSupply[id]={...entry,eventGrants:entry.eventGrants.map(g=>{
 if(g.event!==ev)return g;
 assert(g.scriptIds.includes(es)&&g.grants.some(x=>x.mode==='randomOneOf'&&x.choices===16));assert(!g.directResearchAwards?.length);
 count++;return {...g,directResearchAwards:[],scriptRoutes:[...(g.scriptRoutes??[]).filter(x=>x.script!==es),rawRoute]};})};
}
assert(count>0);pSpawn={...pSpawn,itemSupply:patchedSupply};
const evModule=await import(root+'spawn/public/soldiers/modern/item-only-event.js?v=20261130-item-event-1');
assert.deepEqual(evModule.itemOnlyEventScript(pSpawn,ev,es),rawRoute);
assert.equal(evModule.itemOnlyEventScript(pSpawn,ev,'fake'),null);
const eventStep={type:'eventItem',event:ev,script:es,assumeOutcome:true};
for(const gate of rawRoute.researchPositive){
 const bad={...latestWorld,researched:new Set([...latestWorld.researched].filter(x=>x!==gate))};assert(!evModule.applyItemOnlyEvent(bad,eventStep,pSpawn).ok);
}
assert(!evModule.applyItemOnlyEvent(latestWorld,{...eventStep,assumeOutcome:false},pSpawn).ok);
q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...shadowCheckpoint.route]});assert.equal(digest(q.current()),shadowCheckpoint.summary.finalWorldDigest);
freshProof.eventIndex={rawRoute,rawEv,rawEs,items:itemList,patchedEntries:count,negativeTests:['wrong script','both missing gates independently','no outcome assumption'],sourcePolicy:'Raw verified index projection, not bypass; fresh data identity'};
const targets=['STR_GNOMEDISC'`);
 edit("if(receipt){assert(apply(receipt.step,'corpse-receipt'));assert.equal(stock(corpse),1);}","if(receipt){assert(apply(receipt.step,'corpse-receipt'));assert.equal(stock(corpse),1);const n=q.actionCount();assert(!q.append(receipt.step).ok);assert.equal(q.actionCount(),n);}");
 edit("for(const id of targets.slice(0,4))plan(id);","for(const id of ['STR_GNOMEDISC','STR_PLASMA_SPITTER','STR_GRAVITY_PHYSICS','STR_CELESTIAL_SPIRIT_MEDDLING','STR_SHADOW_COMMUNICATOR',shadow])plan(id);");
 edit("priorActions:3278,priorResearch:2316","priorActions:3284,priorResearch:2319");
 edit("priorSha:sha(angDoneBytes),scope:digest({prior:angDone.scope,projection:scope(pSpawn),freshProof})","priorSha:sha(shadowBytes),scope:digest({prior:shadowCheckpoint.scope,projection:scope(pSpawn),freshProof})");
 edit("newSuffix:route.slice(3278)","newSuffix:route.slice(3284)");
 s=s.replaceAll('XPZ_A_MAIN_SHADOW_EVENT_V1','XPZ_A_MAIN_SHADOW_EVENT_INDEX_V1').replaceAll('forward-main-shadow-event-pending.json','forward-main-shadow-event-index-pending.json').replaceAll('forward-main-shadow-event-result.json','forward-main-shadow-event-index-result.json');
 s=s.replace("local('forward-main-shadow-event-index-result.json')","local('forward-main-shadow-event-result.json')");
 return {...r,source:s};
}});
await import(prior.href);assert.equal(patched,1);
