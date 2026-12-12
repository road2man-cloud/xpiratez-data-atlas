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
for(const n of ['forward-main-six-goals-gold-anomaly-v1-pending.json','forward-main-six-goals-gold-anomaly-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-supply-recovery-v1-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'dca017ec5d8c274f215f1848b0a658e6e39a22c4e95e7d7ffe21191cdd07a3b3');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
const originBytes=local('forward-main-six-goals-drill-branch-v2-result.json');assert.equal(sha(originBytes),'2e19538f4cc3ecacdc8028a98ccf3b103016157fd3afb618278e27462277e660');const originReport=JSON.parse(originBytes),originBranch=originReport.freshProof.drillBranch;assert(originReport.independentReplay);let q=engine.restoreForwardSession(pSpawn,originBranch.route);
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3812);assert.equal(q.current().researched.size,2803);assert.equal(digest(q.current()),originBranch.finalDigest);");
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
const drill='STR_TINY_DRILL',hull='STR_MENACING_HULL',dep='STR_TINY_DRILL_INVESTIGATION_DEP',id='STR_FUEGO_ANOMALY',recipeId='STR_USE_DRILL_GOLD';
const raw=readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez.rul');
assert.equal(sha(raw),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
const ls=raw.toString('utf8').split(/\\r?\\n/),at=ls.indexOf('  - name: '+recipeId),rb=ls.slice(at,at+13),ri=ls.indexOf('  - name: '+id),researchBlock=ls.slice(ri,ri+8);
assert(rb.includes('      STR_TINY_DRILL: 1')&&rb.includes('      STR_MENACING_HULL: 1')&&rb.includes('      STR_FUEGO_ANOMALY: 1')&&researchBlock.includes('      - '+dep));
const recipe={id:recipeId,requires:[dep,'STR_CHOOSE_GOLD_QUERY'],requiresBaseFunc:[],requiredItems:{[drill]:1,[hull]:1},cost:0,quantity:1,implicit:false};
const old=pSpawn.itemSupply[id]??{},existing=(old.manufacture??[]).find(x=>x.id===recipeId);
if(!existing)pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[id]:{...old,exists:true,manufacture:[...(old.manufacture??[]),recipe]}}};
else for(const k of ['requires','requiresBaseFunc','requiredItems','cost','quantity'])assert.deepEqual(existing[k],recipe[k]);
const original=q.exportRoute(),initial=engine.restoreForwardSession(pSpawn,{...original,steps:[]}).current();
const initialStock=initial.items[drill]??0,finalStock=stock(drill);
const originAt=ls.indexOf('startingBase:'),drillAt=ls.indexOf('    STR_TINY_DRILL: 1',originAt),endAt=ls.indexOf('ufopaedia:',originAt);
assert(originAt>=0&&drillAt>originAt&&drillAt<endAt);
let route=structuredClone(original),corrected=false;
if(finalStock===0&&initialStock===0){
 const evidence=route.steps[1];assert.equal(evidence.type,'externalInputs');assert.equal(evidence.items[hull],1);assert(!evidence.items[drill]);
 const mentions=route.steps.filter(x=>JSON.stringify(x).includes('"'+drill+'"'));assert.equal(mentions.length,0);
 evidence.items[drill]=1;evidence.reason+='; same startingBase STR_TINY_DRILL: 1 at line '+(drillAt+1);
 corrected=true;
}
const branch=engine.restoreForwardSession(pSpawn,route);
assert.equal(branch.current().researched.size,base.researched.size);assert.equal(branch.current().funds,base.funds);assert(protectedAll.every(x=>active(branch.current(),x)));
const keep=protectedAll.filter(x=>x!==dep);
const good=()=>!branch.current().pendingFree&&keep.every(x=>active(branch.current(),x));
const mark=branch.actionCount(),hash=digest(branch.current());
const m=branch.append({type:'manufacture',item:id,recipe:recipeId,count:1});logs.push({stage:'manufacture',ok:m.ok,reason:m.reason??null});
if(m.ok){const r=branch.append({type:'research',id});logs.push({stage:'research',ok:r.ok,reason:r.reason??null});if(!r.ok||!good()){while(branch.actionCount()>mark)branch.undo();assert.equal(digest(branch.current()),hash);}}
if(!good())throw Error('protected loss');
const gained=[...branch.current().researched].filter(x=>!base.researched.has(x)),retired=protectedAll.filter(x=>!active(branch.current(),x));
assert(retired.every(x=>x===dep));if(retired.length)assert(active(branch.current(),id));
const branchProof={conditional:true,priorSha:sha(originBytes),rawSha:sha(raw),recipeBlock:rb,researchBlock,initialStock,finalStock,corrected,retired,added:gained,research:branch.current().researched.size,actions:branch.actionCount(),lost:keep.filter(x=>!active(branch.current(),x)),route:branch.exportRoute(),finalDigest:digest(branch.current()),independentReplay:false,actualGameCertified:false,logs};
if(gained.length){const verify=engine.restoreForwardSession(pSpawn,branch.exportRoute());assert.equal(digest(verify.current()),branchProof.finalDigest);branchProof.independentReplay=true;}
freshProof.goldAnomaly=branchProof;
console.log('GOLD ANOMALY '+JSON.stringify({...branchProof,route:undefined}));
assert(safe());
console.log('GOLD SUMMARY '+JSON.stringify({logs}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3812,priorResearch:2803');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3812)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-gold-anomaly-v1-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-gold-anomaly-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_GOLD_ANOMALY_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
