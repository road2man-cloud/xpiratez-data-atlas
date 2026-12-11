import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {applyA70Rescue,addRescueSource,rescueStep,patchCore,loadProof,proofSha} from './a70-rescue-v1.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-gdx117-v1.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'2283486d74b03a9c94a1b5c7f1cb412533940b78de7b9daa081af4f07c629643');
assert.equal(sha(readFileSync(new URL('forward-main-gdx117-v1-result.json',import.meta.url))),'481bc9141e0cd2f576762a70fe71ece52b3292b5a911d62979fac1e670f2effb');
for(const n of ['forward-main-a70-rescue-v1-pending.json','forward-main-a70-rescue-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
loadProof();
globalThis.__xpzA70Apply=applyA70Rescue;globalThis.__xpzA70Add=addRescueSource;globalThis.__xpzA70Step=rescueStep;globalThis.__xpzA70CorePatch=patchCore;
let transformed=0;
globalThis.__a70Transform=function(t){
 assert.equal(++transformed,1);function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit("mode!=='old'&&p===corePath?local('forward-core-v5.js')","mode!=='old'&&p===corePath?(mode==='spawn'?globalThis.__xpzA70CorePatch(local('forward-core-v5.js')):local('forward-core-v5.js'))");
 edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevRitual.route]});",String.raw`
const prev117Bytes=local('forward-main-gdx117-v1-result.json'),prev117=JSON.parse(prev117Bytes);
assert.equal(sha(prev117Bytes),'481bc9141e0cd2f576762a70fe71ece52b3292b5a911d62979fac1e670f2effb');assert(prev117.independentReplay);
assert.deepEqual(ritualProof,prev117.freshProof.gdx117Projection);
pSpawn=globalThis.__xpzA70Add(pSpawn);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prev117.route]});
`);
 edit("assert.equal(q.actionCount(),3330);assert.equal(q.current().researched.size,2357);assert.equal(digest(q.current()),prevRitual.summary.finalWorldDigest);","assert.equal(q.actionCount(),3334);assert.equal(q.current().researched.size,2358);assert.equal(digest(q.current()),prev117.summary.finalWorldDigest);");
 const start=t.indexOf("console.log('GDX117 BEFORE "),end=t.indexOf("console.log('GDX FINAL ",start);assert(start>0&&end>start);
 t=t.slice(0,start)+String.raw`
freshProof.gdx117Retirement=prev117.freshProof.gdx117Retirement;
const a70='STR_DOCTOR_X_A70',tower='STR_LOC_STYX_BLACK_TOWER_DONE';
assert(active(q.current(),sorc)&&active(q.current(),g117)&&stock(g117)===1&&!stock(wife)&&!stock(a70));
assert(!active(q.current(),'STR_GDX_151')&&!active(q.current(),tower));
const step=globalThis.__xpzA70Step(q.current().month),beforeA70=digest(q.current()),beforeN=q.actionCount();
const rejected=[];
for(const [name,bad] of Object.entries({wrongStage:{...step,stages:step.stages.slice(0,1)},noSurvival:{...step,assumeSpawnSurvival:false},noVictory:{...step,assumeFullVictory:false},noSquad:{...step,assumeEligibleSquad:false},noTransition:{...step,assumeStageTransition:false},wrongMonth:{...step,month:step.month+1},wrongProof:{...step,proofSha:'fake'},extraItems:{...step,items:{[a70]:2}},noTransport:{...step,assumeTransport:false}})){
 assert(!q.append(bad).ok,name);assert.equal(q.actionCount(),beforeN);assert.equal(digest(q.current()),beforeA70);rejected.push(name);
}
freshProof.a70Rescue={source:pSpawn.a70RescueProof,mission:pSpawn.missionResearchSources[tower],negativeTests:rejected};
if(apply(step,'atomic-A70-rescue')){
 assert.equal(stock(a70),1);assert.equal(stock(g117),1);assert(active(q.current(),tower));assert(q.current().completedMissions.has(step.stages[1]));
 const n=q.actionCount();assert(!q.append(step).ok&&q.actionCount()===n);freshProof.a70Rescue.duplicateRejected=true;
 if(!active(q.current(),a70))apply({type:'research',id:a70},'A70-study');
}
console.log('A70 FINAL '+JSON.stringify([a70,tower,'STR_GDX_151','STR_REALM_OF_WIZARDRY','STR_DOCTOR_X_KNIGHT_60'].map(id=>({id,active:active(q.current(),id),stock:stock(id),missing:missing(id)}))));
`+t.slice(end);
 edit('priorActions:3330,priorResearch:2357','priorActions:3334,priorResearch:2358');
 edit('priorSha:sha(prevRitualBytes),scope:digest({prior:prevRitual.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prev117Bytes),scope:digest({prior:prev117.scope,projection:scope(pSpawn),freshProof})');
 edit('newSuffix:route.slice(3330)','newSuffix:route.slice(3334)');
 t=t.replaceAll('forward-main-gdx117-v1-pending.json','forward-main-a70-rescue-v1-pending.json').replaceAll("new URL('forward-main-gdx117-v1-result.json'","new URL('forward-main-a70-rescue-v1-result.json'").replace('XPZ_A_MAIN_GDX117_V1','XPZ_A_MAIN_A70_RESCUE_V1');
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-gdx117-v1-pending.json','forward-main-gdx117-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');assert.equal(s.split('\n return t;\n').length,2);return {...r,source:s.replace('\n return t;\n','\n return globalThis.__a70Transform(t);\n')};}});
await import(prior.href);assert.equal(transformed,1);
