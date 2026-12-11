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
const prior=new URL('test-forward-main-knight-gnome-v1.mjs',import.meta.url);
for(const n of ['forward-main-mars-nightmare-v1-pending.json','forward-main-mars-nightmare-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-mars-supply-v3-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'412e35df0f920d4cee6d21853892cb4bbfd0a0f3aa88be05b9d0cc0268dec6d9');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3378);assert.equal(q.current().researched.size,2391);assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);");
edit("globalThis.__xpzGnomePatch(globalThis.__xpzA70CorePatch(local('forward-core-v5.js')))","globalThis.__xpzZanPatch(globalThis.__xpzGnomePatch(globalThis.__xpzA70CorePatch(local('forward-core-v5.js'))))");
const start=t.indexOf("freshProof.knightGnome=pSpawn.gnomeKnightProof;"),end=t.indexOf("console.log('GDX FINAL ",start);assert(start>0&&end>start);
t=t.slice(0,start)+`
freshProof.knightGnome=pSpawn.gnomeKnightProof;
const k50='STR_DOCTOR_X_KNIGHT_50',k60='STR_DOCTOR_X_KNIGHT_60',ka='STR_ARMOR_DOCTOR_X_KNIGHT',urn='STR_JADE_URN',ess='STR_VAMPIRE_ESSENCE',box='STR_LOOTBOX_ARCANE',corp='STR_CORPSE_DOCTOR_X_KNIGHT_GEO';
freshProof.zan01=pSpawn.zan01Proof;
freshProof.blackSun=pSpawn.blackSunProof;
freshProof.thule=pSpawn.thuleProof;
const targets=['STR_GDX_135','STR_NEW_FIGHTER_CRAFT','STR_NIGHTMARE_INTERCEPTOR','STR_PRECISION_MANUFACTURING','STR_HABITATION_ADVANCE','STR_CONTACT_SHIP_JUNKYARD','STR_CLOAKING_DEVICE'];
const need={STR_ALIEN_ALLOYS:80,STR_UFO_POWER_SOURCE:2,STR_UFO_NAVIGATION:3,STR_ALIEN_FOOD:2,STR_FUSION_TORCH_CLIP:3,STR_FIGHTER_WRECKAGE:1,STR_CLOAKING_DEVICE:1};
freshProof.marsPurchase=pSpawn.marsPurchaseProof;freshProof.nightmare=pSpawn.nightmareProof;
const all=[...Object.keys(need),'STR_SC_WIRE','STR_ELECTRONIC_PIECES'];
function buy(id,n){const count=n-stock(id),s=pSpawn.itemSupply[id];if(count<=0)return true;if(!s||q.current().funds-s.buyCost*count<900000)return false;return apply({type:'purchaseSpecimen',item:id,count,assumeAvailability:true},'mars-buy:'+id);}
const power='STR_UFO_POWER_SOURCE',n=2-stock(power);
if(n>0&&q.current().baseFunctions.has('PRINT')&&active(q.current(),'STR_PRECISION_MANUFACTURING')&&stock('STR_ELECTRONIC_PIECES')>=5*n&&buy('STR_SC_WIRE',10*n)&&buy('STR_ALIEN_ALLOYS',80+5*n)&&q.current().funds-25000*n>=900000)apply({type:'manufacture',item:power,recipe:power,count:n},'mars-power-make');
freshProof.marsSupply={stock:all.map(id=>({id,stock:stock(id),need:need[id]??0})),funds:q.current().funds};
console.log('MARS BEFORE BUILD '+JSON.stringify(freshProof.marsSupply));
if(Object.entries(need).every(([id,n])=>stock(id)>=n)&&apply(globalThis.__xpzNightmareBuild(q.current().month),'nightmare-build'))apply(globalThis.__xpzNightmareBounty(q.current().month),'nightmare-bounty');
if(stock('STR_ZAN_01')&&!active(q.current(),'STR_ZAN_01'))apply({type:'research',id:'STR_ZAN_01'},'zan-study');
console.log('MARS FINAL '+JSON.stringify({zan:active(q.current(),'STR_ZAN_01'),funds:q.current().funds,stock:all.map(id=>({id,stock:stock(id)}))}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3378,priorResearch:2391');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3378)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-mars-nightmare-v1-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-mars-nightmare-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_MARS_NIGHTMARE_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
