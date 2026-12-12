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
for(const n of ['forward-main-six-goals-hull-origin-v2-pending.json','forward-main-six-goals-hull-origin-v2-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-supply-recovery-v1-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'dca017ec5d8c274f215f1848b0a658e6e39a22c4e95e7d7ffe21191cdd07a3b3');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3807);assert.equal(q.current().researched.size,2797);assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);");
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
const id='STR_MENACING_HULL';
const raw=readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez.rul');
const lines=raw.toString('utf8').split(/\\r?\\n/);
const initialLine=lines.findIndex(x=>x==='    STR_MENACING_HULL: 1');
assert(initialLine>=0);
const researchLine=lines.indexOf('  - name: '+id);
const researchBlock=lines.slice(researchLine, researchLine+8);
assert(researchBlock.includes('    destroyItem: false')&&researchBlock.includes('    needItem: true'));
const route=q.exportRoute().steps;
const initialSession=engine.restoreForwardSession(pSpawn,{...a.route,steps:[]});
const initialStock=initialSession.current().items[id]??0;
const finalStock=stock(id);
const matches=route.flatMap((step,i)=>/STR_MENACING_HULL|STR_USE_DRILL|STR_EMBRACE_THE_POWER|STR_REJECT_THE_POWER|STR_INSPECT_MACHINERY/.test(JSON.stringify(step))?[{index:i,step}]:[]);
const gates=['STR_INSPECT_MACHINERY','STR_EMBRACE_THE_POWER','STR_REJECT_THE_POWER'].map(id=>({id,active:active(q.current(),id),disabled:q.current().disabled.has(id)}));
const audit={rawSha:sha(raw),initialLine:initialLine+1,initialContext:lines.slice(initialLine-12,initialLine+5),researchBlock,initialStock,finalStock,matches,gates,rule:pSpawn.researchRules[id],supply:pSpawn.itemSupply[id]??null};
assert.equal(sha(raw),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
assert.equal(initialStock,0);assert.equal(finalStock,0);
const originAt=lines.indexOf('startingBase:');assert(originAt>=0&&originAt<initialLine&&lines.slice(originAt,initialLine).includes('  items:'));
const full=q.exportRoute().steps;
const originPosition=full[0]?.type==='campaignContext'?1:0;
const originStep={type:'externalInputs',items:{[id]:1},assumption:true,reason:'Conditional original startingBase stock correction: Piratez.rul SHA256 '+sha(raw)+' line '+(initialLine+1)};
const corrected=[...full.slice(0,originPosition),originStep,...full.slice(originPosition)];
// Re-index receipts that point to action positions, preserving receipt identity.
for(let i=originPosition+1;i<corrected.length;i++){
 const step=corrected[i];if(Number.isInteger(step.sourceIndex)&&step.sourceIndex>=originPosition)corrected[i]={...step,sourceIndex:step.sourceIndex+1};
}
let branch;
try{branch=engine.restoreForwardSession(pSpawn,{...a.route,steps:corrected});}catch(e){logs.push({id,reason:String(e),stage:'origin replay'});}
if(branch){
 const w=branch.current();const protectedLost=protectedAll.filter(x=>!active(w,x));
 const beforeStock=w.items[id]??0;
 const sameResearch=base.researched.size===w.researched.size&&[...base.researched].every(x=>w.researched.has(x));
 const sameFunds=base.funds===w.funds;
 logs.push({stage:'origin replay',beforeStock,protectedLost,sameResearch,sameFunds,actions:branch.actionCount(),originPosition});
 if(!protectedLost.length&&sameResearch&&sameFunds&&beforeStock===1&&!w.pendingFree){
  const rr=branch.append({type:'research',id});
  logs.push({stage:'hull research',ok:rr.ok,reason:rr.reason??null,active:active(branch.current(),id)});
  if(rr.ok&&active(branch.current(),id)&&!branch.current().pendingFree&&protectedAll.every(x=>active(branch.current(),x))){
   const replay=engine.restoreForwardSession(pSpawn,{...a.route,steps:branch.exportRoute().steps});
   assert.equal(digest(replay.current()),digest(branch.current()));
   freshProof.originCorrectedBranch={conditional:true,originPosition,originStep,route:branch.exportRoute(),research:branch.current().researched.size,actions:branch.actionCount(),added:[...branch.current().researched].filter(x=>!base.researched.has(x)),lost:protectedAll.filter(x=>!active(branch.current(),x)),finalDigest:digest(branch.current()),independentReplay:true,actualGameCertified:false,limitation:'Research-only foundation begins empty; original startingBase applicability to chosen scenario remains conditional. Separate origin branch, not accepted baseline.'};
  }
 }
}
freshProof.hullRecovery={audit,logs};
console.log('HULL RECOVERY '+JSON.stringify(freshProof.hullRecovery));
assert(safe());
console.log('HULL SUMMARY '+JSON.stringify({logs}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3807,priorResearch:2797');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3807)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-hull-origin-v2-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-hull-origin-v2-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_HULL_ORIGIN_V2');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
