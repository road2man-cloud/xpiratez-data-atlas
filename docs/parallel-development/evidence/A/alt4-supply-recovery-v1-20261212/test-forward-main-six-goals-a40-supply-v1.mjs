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
for(const n of ['forward-main-six-goals-a40-supply-v1-pending.json','forward-main-six-goals-a40-supply-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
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
const id='STR_DOCTOR_X_A40',recipeId='STR_APPEASE_DR_X';
const raw=readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez.rul');
assert.equal(sha(raw),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
const lines=raw.toString('utf8').split(/\\r?\\n/);
const at=lines.indexOf('  - name: '+recipeId);
const block=lines.slice(at,lines.findIndex((x,i)=>i>at&&/^  - |^[A-Za-z]/.test(x)));
const inputs={STR_DOCTOR_X_A35:1,STR_OCCULAR:1,STR_ACADEMY_CORPSE:1,STR_AY_GOGGLES:1,STR_LINGERIE:2};
assert.deepEqual(block,['  - name: STR_APPEASE_DR_X','    category: STR_SPECIAL_PROJECT','    requires:','      - STR_GDX_030','    space: 0','    time: 400','    cost: 0','    requiredItems:',...Object.entries(inputs).map(([k,v])=>'      '+k+': '+v),'    producedItems:','      STR_DOCTOR_X_A40: 1','    refund: true']);
const old=pSpawn.itemSupply[id]??{},recipe={id:recipeId,requires:['STR_GDX_030'],requiresBaseFunc:[],requiredItems:inputs,cost:0,quantity:1,implicit:false};
const existing=(old.manufacture??[]).find(x=>x.id===recipeId);
if(existing)for(const k of ['requires','requiresBaseFunc','requiredItems','cost','quantity'])assert.deepEqual(existing[k],recipe[k]);
else pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[id]:{...old,exists:true,manufacture:[...(old.manufacture??[]),recipe]}}};
q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);
const audit={rawSha:sha(raw),block,recipeAdded:!existing,gate:['STR_GDX_030','STR_GDX_013',id].map(x=>({id:x,active:active(q.current(),x),disabled:q.current().disabled.has(x)})),inputs:Object.entries(inputs).map(([x,n])=>({id:x,required:n,stock:stock(x),supply:pSpawn.itemSupply[x]??null})),stock:stock(id)};
const mark=q.actionCount(),hash=digest(q.current());
for(const [x,n] of Object.entries(inputs)){
 if(stock(x)>=n)continue;
 const rewards=q.itemRewards(x);
 logs.push({id:x,stock:stock(x),rewardCandidates:rewards.filter(y=>JSON.stringify(y).includes(x)).slice(0,10)});
}
if(active(q.current(),'STR_GDX_030')&&Object.entries(inputs).every(([x,n])=>stock(x)>=n)){
 const r=q.append({type:'manufacture',item:id,recipe:recipeId,count:1});
 logs.push({id,ok:r.ok,reason:r.reason??null,stock:stock(id)});
 if(r.ok&&safe())globalThis.__xpzPareto({session:q,engine,index:engine.makeForwardIndex(pSpawn),digest,protectedIds:protectedAll,maxRounds:15,maxTrials:300,maxMs:5000,rootQuota:5});
}
if(!safe()||q.current().researched.size===base.researched.size){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),hash);}
freshProof.a40Supply={audit,logs};
console.log('A40 SUPPLY '+JSON.stringify({gate:audit.gate,inputs:audit.inputs.map(({id,required,stock})=>({id,required,stock})),logs}));
assert(safe());
console.log('A40 SUMMARY '+JSON.stringify({logs}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3807,priorResearch:2797');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3807)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-a40-supply-v1-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-a40-supply-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_A40_SUPPLY_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
