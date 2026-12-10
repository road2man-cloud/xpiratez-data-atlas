import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const b=readFileSync(new URL('test-forward-main-witch-quest.mjs',import.meta.url));
assert.equal(createHash('sha256').update(b).digest('hex'),'e45cf82c8651ac04c0098d5202db9aa0a2026ff706bb14a30e5afe5bedcd6902');
let code=b.toString('utf8');
function edit(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,b);}
const here=JSON.stringify(import.meta.url);
edit("new URL('test-forward-main-guardian-ang010.mjs',import.meta.url)","new URL('test-forward-main-guardian-ang010.mjs',"+here+")");
code=code.replace("const here=JSON.stringify(import.meta.url);","const here=JSON.stringify("+here+");");
edit("const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...guardianCheckpoint.route]});\nassert.equal(q.actionCount(),3253);assert.equal(q.current().researched.size,2309);assert.equal(digest(q.current()),guardianCheckpoint.summary.finalWorldDigest);",String.raw`
const witchBytes=local('forward-main-witch-quest-result.json'),witchCheckpoint=JSON.parse(witchBytes);
assert.equal(sha(witchBytes),'0068820daae1d3ccb16c3b3316b3518bfb686eabffbd69590e9fa2acf2e28b48');assert(witchCheckpoint.independentReplay);
const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...witchCheckpoint.route]});assert.equal(q.actionCount(),3257);assert.equal(q.current().researched.size,2309);assert.equal(digest(q.current()),witchCheckpoint.summary.finalWorldDigest);
`);
edit("if(!active(q.current(),witch)){\n if(active(q.current(),saint))",String.raw`
const retired=lunar+'_PREQ';
assert.deepEqual(rawBlock(lunar).lines.filter(x=>x.includes('      - STR_')),['      - '+retired]);
assert.deepEqual(pSpawn.researchRules[lunar].disables,[retired]);
assert(protectedIds.includes(retired)&&stock(lunar)===1);
protectedIds.splice(protectedIds.indexOf(retired),1);
freshProof.explicitRetirement={id:retired,by:lunar,rule:rawBlock(lunar),policy:'Only this spent one-use gate may close; preserve all other prior research'};
assert(active(q.current(),emGate));assert(emScript.lines.includes('    executionOdds: 13'));assert(!emScript.lines.some(x=>/^    (firstMonth|lastMonth|maxRuns|itemTriggers):/.test(x)));
const newBookSource={...bookSource,missionPaths:[{...bookSource.missionPaths[0],monthWeights:[52,53,54,55,56].map(month=>({month,weight:100}))}]};
const priorBook=pSpawn.itemSupply[lib],priorMap=priorBook.mapLoot; pSpawn.itemSupply[lib]={...priorBook,mapLoot:{...priorMap,sourceCount:priorMap.sources.length+1,sources:[...priorMap.sources,newBookSource]}};
freshProof.bookExtension={source:newBookSource,raw:emScript,selector:emMap,block:eb};
assert(apply({type:'research',id:lunar},'retire-spent-lunar-preq'));assert(q.current().disabled.has(retired));assert(active(q.current(),lunar));
if(!active(q.current(),prize+'_PREQ'))plan(prize+'_PREQ');
for(const month of [52,53,54,55,56]){
 if(stock(creditId)>=2000)break;
 if(!apply({type:'advanceMonth',month},'book-month:'+month))break;
 const sourcePath=newBookSource.missionPaths[0],e={item:lib,terrain:newBookSource.terrain,block:newBookSource.block,deployment:sourcePath.deployment,mission:sourcePath.mission,script:sourcePath.script,month};
 if(apply({type:'externalInputs',items:{[lib]:1},functions:[],funds:0,assumption:true,reason:'Conditional repeated EMANS06 fixed book recovery',mapLootEvidence:e},'book:'+month))apply({type:'manufacture',item:creditId,recipe:donate,count:1},'donate-book:'+month);
}
if(active(q.current(),prize+'_PREQ')&&stock(creditId)>=2000){assert(apply({type:'manufacture',item:prize,recipe:prize,count:1},'redeem-resources'));assert(apply({type:'research',id:prize},'research-resources'));}
if(!active(q.current(),witch)){
 if(active(q.current(),saint))`);
edit("priorActions:3253,priorResearch:2309","priorActions:3257,priorResearch:2309");
edit("priorSha:sha(guardianBytes),scope:digest({prior:guardianCheckpoint.scope,projection:scope(pSpawn),freshProof})","priorSha:sha(witchBytes),scope:digest({prior:witchCheckpoint.scope,projection:scope(pSpawn),freshProof})");
edit("newSuffix:route.slice(3253)","newSuffix:route.slice(3257),retiredPreq:'STR_BOUNTY_HUNTING_PRIZE_LUNAR_WARD_PREQ'");
code=code.replaceAll('XPZ_A_MAIN_WITCH_QUEST_V1','XPZ_A_MAIN_WITCH_QUEST_REDEEM_V1').replaceAll('forward-main-witch-quest-pending.json','forward-main-witch-quest-redeem-pending.json').replaceAll('forward-main-witch-quest-result.json','forward-main-witch-quest-redeem-result.json');
code=code.replace("local('forward-main-witch-quest-redeem-result.json')","local('forward-main-witch-quest-result.json')");
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
