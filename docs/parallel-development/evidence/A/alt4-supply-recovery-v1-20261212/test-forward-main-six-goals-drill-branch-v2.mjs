import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
import {addZanSource,applyZanStep,patchZanCore,buildStep,bountyStep,materials} from './zan01-campaign-v1.mjs';
import {addBlackSun,blackSunStep,applyBlackSun} from './black-sun-recovery-v1.mjs';
import {addNightmare,nightmareBuild,nightmareBounty,applyNightmare} from './mars-nightmare-v1.mjs';
globalThis.__xpzNightmareBuild=nightmareBuild;globalThis.__xpzNightmareBounty=nightmareBounty;globalThis.__xpzNightmareApply=applyNightmare;
import {addMarsPurchase} from './mars-purchase-projection-v1.mjs';
import {addThule,thuleStep,applyThule} from './thule-boss-recovery-v1.mjs';
globalThis.__xpzThuleApply=applyThule;globalThis.__xpzThuleStep=thuleStep;
globalThis.__xpzBlackSunApply=applyBlackSun;globalThis.__xpzBlackSunStep=blackSunStep;
globalThis.__xpzZanApply=applyZanStep;globalThis.__xpzZanPatch=function(b){let s=String(b);const a="'missionRecovery','prissBounty'",d="const before=current(),result=step.type==='gnomeKnightCorpse'?";assert.equal(s.split(a).length,2);assert.equal(s.split(d).length,2);return s.replace(a,a+",'zanCapsuleBuild','zan01Bounty','blackSunRecovery','thuleBossRecovery','nightmareBuild','nightmareBounty'").replace(d,"const before=current(),result=['nightmareBuild','nightmareBounty'].includes(step.type)?globalThis.__xpzNightmareApply(before,step,data,applyOriginWitnessStep):step.type==='thuleBossRecovery'?globalThis.__xpzThuleApply(before,step,data,applyOriginWitnessStep):step.type==='blackSunRecovery'?globalThis.__xpzBlackSunApply(before,step,data,applyOriginWitnessStep):['zanCapsuleBuild','zan01Bounty'].includes(step.type)?globalThis.__xpzZanApply(before,step,data,applyOriginWitnessStep):step.type==='gnomeKnightCorpse'?");};globalThis.__xpzZanAdd=d=>addNightmare(addMarsPurchase(addThule(addBlackSun(addZanSource(d)))));globalThis.__xpzZanBuild=buildStep;globalThis.__xpzZanBounty=bountyStep;globalThis.__xpzZanMaterials=materials;
import {exploreRecovery} from './forward-recovery-lane.mjs';
globalThis.__xpzFacilityRecovery=exploreRecovery;
import {fairRecovery} from './forward-fair-recovery.mjs';
globalThis.__xpzPareto=fairRecovery;
const prior=new URL('test-forward-main-knight-gnome-v1.mjs',import.meta.url);
for(const n of ['forward-main-six-goals-drill-branch-v2-pending.json','forward-main-six-goals-drill-branch-v2-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-supply-recovery-v1-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'dca017ec5d8c274f215f1848b0a658e6e39a22c4e95e7d7ffe21191cdd07a3b3');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
const originBytes=local('forward-main-six-goals-hull-origin-v2-result.json');assert.equal(sha(originBytes),'6ac3dfb636b2e154f6b5ec794eeda86d77f101db19d9918f0f1b33f0ea88db5c');const originBranch=JSON.parse(originBytes).freshProof.originCorrectedBranch;assert(originBranch.independentReplay);let q=engine.restoreForwardSession(pSpawn,originBranch.route);
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3809);assert.equal(q.current().researched.size,2798);assert.equal(digest(q.current()),originBranch.finalDigest);");
edit("globalThis.__xpzGnomePatch(globalThis.__xpzA70CorePatch(local('forward-core-v5.js')))","globalThis.__xpzZanPatch(globalThis.__xpzGnomePatch(globalThis.__xpzA70CorePatch(local('forward-core-v5.js'))))");
const start=t.indexOf("freshProof.knightGnome=pSpawn.gnomeKnightProof;"),end=t.indexOf("console.log('GDX FINAL ",start);assert(start>0&&end>start);
t=t.slice(0,start)+`
freshProof.knightGnome=pSpawn.gnomeKnightProof;
const k50='STR_DOCTOR_X_KNIGHT_50',k60='STR_DOCTOR_X_KNIGHT_60',ka='STR_ARMOR_DOCTOR_X_KNIGHT',urn='STR_JADE_URN',ess='STR_VAMPIRE_ESSENCE',box='STR_LOOTBOX_ARCANE',corp='STR_CORPSE_DOCTOR_X_KNIGHT_GEO';
freshProof.zan01=pSpawn.zan01Proof;
freshProof.blackSun=pSpawn.blackSunProof;
freshProof.thule=pSpawn.thuleProof;
const targets=['STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const base=q.current(), protectedAll=[...base.researched].filter(id=>active(base,id));
const idx=engine.makeForwardIndex(pSpawn);
const specimen=await import(root+'spawn/public/soldiers/modern/specimen-supply.js');
const logs=[];
const safe=()=>!q.current().pendingFree&&protectedAll.every(id=>active(q.current(),id));
const priorBytes=local('forward-main-six-goals-hull-origin-v2-result.json');
assert.equal(sha(priorBytes),'6ac3dfb636b2e154f6b5ec794eeda86d77f101db19d9918f0f1b33f0ea88db5c');
const priorBranch=JSON.parse(priorBytes).freshProof.originCorrectedBranch;
assert(priorBranch.independentReplay);
const branch=q;
assert.equal(digest(branch.current()),priorBranch.finalDigest);
const before=new Set(branch.current().researched),keep=[...before].filter(x=>active(branch.current(),x));
const ids=['STR_TINY_DRILL_INVESTIGATION','STR_CODEX_CHOICE','STR_TINY_DRILL_INVESTIGATION_DEP','STR_TINY_DRILL_INVESTIGATION_ZZZ','STR_CHOOSE_GOLD_QUERY','STR_CHOOSE_RED_QUERY','STR_CHOOSE_GREEN_QUERY','STR_CHOOSE_GRAY_QUERY'];
const good=()=>!branch.current().pendingFree&&keep.every(x=>active(branch.current(),x));
for(const id of ids){
 if(active(branch.current(),id)||branch.current().disabled.has(id))continue;
 const mark=branch.actionCount(),hash=digest(branch.current());
 const rr=planner.produceLogicalResearchRoute(id,pSpawn,{newSession:()=>branch,trustedForwardSession:true,requireAcquiredSpecimens:true,maxExternalUnits:0,maxAttempts:140,maxVisits:450,maxDepth:16,deadlineMs:Date.now()+4000,preferOpen:keep,preserveStockResearch:keep,completionIssue:trial=>!good()?'protected conflict':trial.exportRoute().steps.slice(mark).some(x=>x.type==='externalInputs')?'external assumption excluded':null});
 const ok=rr.kind==='conditional-replayed'&&active(branch.current(),id)&&good()&&!branch.exportRoute().steps.slice(mark).some(x=>x.type==='externalInputs');
 logs.push({id,ok,kind:rr.kind,reason:rr.reason??null});
 if(!ok){while(branch.actionCount()>mark)branch.undo();assert.equal(digest(branch.current()),hash);}
}
assert(good());
// Full route is independently replayed by the outer report writer; do not duplicate it.
freshProof.drillBranch={conditional:true,priorSha:sha(priorBytes),research:branch.current().researched.size,actions:branch.actionCount(),added:[...branch.current().researched].filter(x=>!before.has(x)),lost:keep.filter(x=>!active(branch.current(),x)),route:branch.exportRoute(),finalDigest:digest(branch.current()),independentReplay:false,replayStatus:'see outer independentReplay for identical full route',actualGameCertified:false,logs};
console.log('DRILL BRANCH '+JSON.stringify({...freshProof.drillBranch,route:undefined}));
assert(safe());
console.log('DRILL SUMMARY '+JSON.stringify({logs}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3809,priorResearch:2798');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3809)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-drill-branch-v2-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-drill-branch-v2-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_DRILL_BRANCH_V2');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
