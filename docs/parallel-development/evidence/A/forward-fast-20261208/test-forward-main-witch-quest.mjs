import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const b=readFileSync(new URL('test-forward-main-guardian-ang010.mjs',import.meta.url));
assert.equal(createHash('sha256').update(b).digest('hex'),'425a87ad78627f4a5ff61d9a33345e5273b3724d28d040e1c042dbfe94964dfd');
let code=b.toString('utf8');
function edit(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,b);}
const here=JSON.stringify(import.meta.url);
edit("new URL('test-forward-main-demon-altar.mjs',import.meta.url)","new URL('test-forward-main-demon-altar.mjs',"+here+")");
code=code.replace("const here=JSON.stringify(import.meta.url);","const here=JSON.stringify("+here+");");
const start=code.indexOf("const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...checkpoint.route]});");
const end=code.indexOf("const advice=",start);assert(start>0&&end>start);
code=code.slice(0,start)+String.raw`
const guardianBytes=local('forward-main-guardian-ang010-result.json'),guardianCheckpoint=JSON.parse(guardianBytes);
assert.equal(sha(guardianBytes),'15be022e243dd9b5c19fba190b16d94b300ec2ca8284c9d2af0172103525b158');assert(guardianCheckpoint.independentReplay);
const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...guardianCheckpoint.route]});
assert.equal(q.actionCount(),3253);assert.equal(q.current().researched.size,2309);assert.equal(digest(q.current()),guardianCheckpoint.summary.finalWorldDigest);
`+code.slice(end);
const a=code.indexOf("assert(active(q.current(),'STR_ANG_004')&&!active(q.current(),'STR_ANG_010'));"),z=code.indexOf("\n\x60);",a);assert(a>0&&z>a);
code=code.slice(0,a)+String.raw`
const witch='STR_MISSION_WITCH_QUESTS',prize='STR_BOUNTY_HUNTING_PRIZE_WIZ_RESOURCES',lunar='STR_BOUNTY_HUNTING_PRIZE_LUNAR_WARD',customer='STR_CUSTOMER_WIZ_BIZ',creditId='STR_TROPHY_CREDIT_WIZ_BIZ',saint='STR_CAPTAIN_SAINT';
const auditIds=[witch,prize,prize+'_PREQ',lunar,lunar+'_PREQ',customer,saint,'STR_CAPTAIN_GREEN','STR_CODEX_RED','STR_LIBER_OCCULTIS',creditId,ragnarock,advice,ang7];
const stock=id=>q.current().items[id]||0;
const audit=()=>auditIds.map(id=>({id,active:active(q.current(),id),disabled:q.current().disabled.has(id),stock:stock(id),rule:pSpawn.researchRules[id]}));
console.log('WITCH AUDIT '+JSON.stringify(audit()));
const creditRecipes=pSpawn.itemSupply[creditId]?.manufacture??[];
console.log('CREDIT RECIPES '+JSON.stringify(creditRecipes.map(r=>({id:r.id,quantity:r.quantity,requires:r.requires,requiredItems:r.requiredItems,stock:Object.fromEntries(Object.keys(r.requiredItems??{}).map(id=>[id,stock(id)]))}))));
console.log('WITCH SOURCES '+JSON.stringify({event:pSpawn.eventResearchSources[witch],mission:pSpawn.missionResearchSources[ragnarock],lunar:pSpawn.itemSupply[lunar],prize:pSpawn.itemSupply[prize]}));
const missionBlocks=['WitchQuests1','WitchQuests2','WitchQuests3'].map(id=>topBlocks(fl,'type',id)[0]);for(const x of missionBlocks){assert(x.lines.includes('        STR_LOC_WITCH_QUEST_RAGNAROCK: 100'));assert(x.lines.includes('      '+witch+': true'));}
freshProof.witchMissionScripts=missionBlocks;freshProof.witchResearch=rawBlock(witch);freshProof.lunarRecipe=rawBlock(lunar,true);freshProof.prizeRecipe=rawBlock(prize,true);freshProof.creditRecipes=creditRecipes;
const eligible=r=>(r.requires??[]).every(id=>active(q.current(),id))&&(r.requiresBaseFunc??[]).every(id=>q.current().baseFunctions.has(id))&&q.current().funds>=(r.cost??0);
const needCredit=n=>{for(const r of creditRecipes.slice().sort((a,b)=>b.quantity-a.quantity)){if(stock(creditId)>=n)break;if(!eligible(r)||!r.quantity||!Object.keys(r.requiredItems??{}).length)continue;const limit=Math.min(...Object.entries(r.requiredItems).map(([id,k])=>Math.floor(stock(id)/k)),Math.ceil((n-stock(creditId))/r.quantity));if(limit>0)apply({type:'manufacture',item:creditId,recipe:r.id,count:limit},'credit:'+r.id);}};
function redeem(id,cost){if(active(q.current(),id))return;if(!active(q.current(),id+'_PREQ'))plan(id+'_PREQ');if(!active(q.current(),id+'_PREQ'))return;needCredit(cost);if(!stock(id)&&stock(creditId)>=cost)apply({type:'manufacture',item:id,recipe:id,count:1},'redeem:'+id);if(stock(id))apply({type:'research',id},'research:'+id);}
if(!active(q.current(),witch)){
 if(active(q.current(),saint))apply({type:'eventResearch',research:witch,event:witch,script:witch,assumeOutcome:true},'saint-witch-event');
 if(!active(q.current(),witch)){if(!active(q.current(),customer))plan(customer);if(active(q.current(),customer)){redeem(lunar,500);if(active(q.current(),lunar))redeem(prize,2000);}if(active(q.current(),prize))plan(witch);}
}
if(active(q.current(),witch)&&!active(q.current(),ragnarock)){apply({type:'missionResearch',research:ragnarock,deployment:'STR_LOC_WITCH_QUEST_RAGNAROCK',script:'WitchQuests1',assumeOutcome:true},'ragnarock');if(!active(q.current(),ragnarock))plan(ragnarock);}
if(active(q.current(),ragnarock)){plan(advice);if(stock(ang7)&&!active(q.current(),ang7))apply({type:'research',id:ang7},'ANG007');if(active(q.current(),ang7))plan('STR_ANG_010');}
console.log('WITCH AFTER '+JSON.stringify(audit().map(({rule,...x})=>x)));
`+code.slice(z);
edit("priorActions:3249,priorResearch:2306","priorActions:3253,priorResearch:2309");
edit("priorSha:sha(checkpointBytes),scope:digest({prior:checkpoint.scope,projection:scope(pSpawn),freshProof})","priorSha:sha(guardianBytes),scope:digest({prior:guardianCheckpoint.scope,projection:scope(pSpawn),freshProof})");
edit("newSuffix:route.slice(3249)","newSuffix:route.slice(3253)");
code=code.replaceAll('XPZ_A_MAIN_GUARDIAN_ANG010_V1','XPZ_A_MAIN_WITCH_QUEST_V1').replaceAll('forward-main-guardian-ang010-pending.json','forward-main-witch-quest-pending.json').replaceAll('forward-main-guardian-ang010-result.json','forward-main-witch-quest-result.json');
// Restore the input filename after replacing only output names.
code=code.replace("local('forward-main-witch-quest-result.json')","local('forward-main-guardian-ang010-result.json')");
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
