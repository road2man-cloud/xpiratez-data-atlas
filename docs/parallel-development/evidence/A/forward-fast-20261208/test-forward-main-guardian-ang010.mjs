import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const b=readFileSync(new URL('test-forward-main-demon-altar.mjs',import.meta.url));
assert.equal(createHash('sha256').update(b).digest('hex'),'64885ea7a852ef90828ac89354f2f93a1cacbf79cde3fed4e4e03a588ea1d062');
let code=b.toString('utf8');
function edit(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,b);}
const here=JSON.stringify(import.meta.url);
edit("new URL('test-forward-main-pyramid-spawn.mjs',import.meta.url)","new URL('test-forward-main-pyramid-spawn.mjs',"+here+")");
edit("const here=JSON.stringify(import.meta.url);","const here=JSON.stringify("+here+");");
edit("const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:replaySteps});assert.equal(digest(q.current()),priorNew.summary.finalWorldDigest);",String.raw`
const checkpointBytes=local('forward-main-demon-altar-receipt-result.json'),checkpoint=JSON.parse(checkpointBytes);
assert.equal(sha(checkpointBytes),'7a3d99f12d796067f54ebdcbbe468e7712c7f414c9e391ac82b97c75ffa98c73');
assert(checkpoint.independentReplay);assert.equal(checkpoint.scope,digest({prior:priorNew.scope,projection:scope(pSpawn),newProof,sources}));
const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...checkpoint.route]});
assert.equal(q.actionCount(),3249);assert.equal(q.current().researched.size,2306);assert.equal(q.current().month,51);assert.equal(q.current().funds,2828900);assert.equal(digest(q.current()),checkpoint.summary.finalWorldDigest);
const advice='STR_ADVICE_ON_ANG_004',ang7='STR_ANG_007',vip='STR_VIP_016',ragnarock='STR_WITCH_QUEST_RAGNAROCK_DONE';
const adviceRaw=rawBlock(advice);assert(adviceRaw.lines.includes('    spawnedItem: '+ang7));assert.deepEqual(adviceRaw.lines.filter(x=>/^      - STR_/.test(x)),['      - '+vip,'      - STR_ANG_004','      - '+ragnarock]);
const freshProof={advice:adviceRaw,guardianProof:proof,guardianSource:source,policy:'one source-bound conditional hostile spawn capture, no fixed loot substitution; preserve prior research and receipts'};
`);
edit("claim(angel,sources[0][1]);plan(angel);plan('STR_ANG_002');claim(maiden,sources[1][1]);plan(maiden);\nfor(const id of ids.slice(3))plan(id);",String.raw`
assert(active(q.current(),'STR_ANG_004')&&!active(q.current(),'STR_ANG_010'));
const exact=mod.mapSpecimenRoutes(pSpawn,guardian,1,q.current().month).find(x=>x.evidence.placement==='spawnedLiveCapture');
assert(exact);assert(exact.researchPositive.every(id=>active(q.current(),id)));
if(!active(q.current(),guardian)){
 if(!q.current().items[guardian]){
  const e=exact.evidence;
  const receipt={type:'externalInputs',items:{[guardian]:1},functions:[],funds:0,assumption:true,reason:'One conditional map-spawn live capture in ZombiePyramids',mapLootEvidence:e};
  assert(mod.checkMapSpecimenAssumption(q.current(),receipt,pSpawn).ok);
  if(e.month>q.current().month)apply({type:'advanceMonth',month:e.month},'pyramid-month');
  if(apply(receipt,'guardian-live-capture')){
   assert.equal(q.current().items[guardian],1);
   const n=q.actionCount();const duplicate=q.append(receipt);assert(!duplicate.ok);assert.equal(q.actionCount(),n);
  }
 }
 if(q.current().items[guardian])apply({type:'research',id:guardian},'guardian-research');
}
if(active(q.current(),guardian))plan('STR_ZOMBIE_DREAMS');
for(const id of [vip,ragnarock,advice])plan(id);
if(q.current().items[ang7]&&!active(q.current(),ang7))apply({type:'research',id:ang7},'ANG007-research');
if(!active(q.current(),ang7))plan(ang7);
if(active(q.current(),ang7)&&active(q.current(),'STR_ZOMBIE_DREAMS'))plan('STR_ANG_010');
`);
edit("priorActions:3240,priorResearch:2299","priorActions:3249,priorResearch:2306");
edit("schema:'XPZ_A_MAIN_DEMON_ALTAR_V1',priorSha:sha(priorNewBytes),scope:digest({prior:priorNew.scope,projection:scope(pSpawn),newProof,sources}),newProof,sources,validation:","schema:'XPZ_A_MAIN_GUARDIAN_ANG010_V1',priorSha:sha(checkpointBytes),scope:digest({prior:checkpoint.scope,projection:scope(pSpawn),freshProof}),freshProof,validation:");
edit("newSuffix:route.slice(3240)","newSuffix:route.slice(3249)");
code=code.replaceAll('forward-main-demon-altar-pending.json','forward-main-guardian-ang010-pending.json').replaceAll('forward-main-demon-altar-result.json','forward-main-guardian-ang010-result.json');
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
