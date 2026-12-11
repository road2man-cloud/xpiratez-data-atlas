import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
import {addZanSource,applyZanStep,patchZanCore,buildStep,bountyStep,materials} from './zan01-campaign-v1.mjs';
import {addBlackSun,blackSunStep,applyBlackSun} from './black-sun-recovery-v1.mjs';
import {addThule,thuleStep,applyThule} from './thule-boss-recovery-v1.mjs';
globalThis.__xpzThuleApply=applyThule;globalThis.__xpzThuleStep=thuleStep;
globalThis.__xpzBlackSunApply=applyBlackSun;globalThis.__xpzBlackSunStep=blackSunStep;
globalThis.__xpzZanApply=applyZanStep;globalThis.__xpzZanPatch=function(b){let s=String(b);const a="'missionRecovery','prissBounty'",d="const before=current(),result=step.type==='gnomeKnightCorpse'?";assert.equal(s.split(a).length,2);assert.equal(s.split(d).length,2);return s.replace(a,a+",'zanCapsuleBuild','zan01Bounty','blackSunRecovery','thuleBossRecovery'").replace(d,"const before=current(),result=step.type==='thuleBossRecovery'?globalThis.__xpzThuleApply(before,step,data,applyOriginWitnessStep):step.type==='blackSunRecovery'?globalThis.__xpzBlackSunApply(before,step,data,applyOriginWitnessStep):['zanCapsuleBuild','zan01Bounty'].includes(step.type)?globalThis.__xpzZanApply(before,step,data,applyOriginWitnessStep):step.type==='gnomeKnightCorpse'?");};globalThis.__xpzZanAdd=d=>addThule(addBlackSun(addZanSource(d)));globalThis.__xpzZanBuild=buildStep;globalThis.__xpzZanBounty=bountyStep;globalThis.__xpzZanMaterials=materials;
const prior=new URL('test-forward-main-knight-gnome-v1.mjs',import.meta.url);
for(const n of ['forward-main-mars-supply-v2-pending.json','forward-main-mars-supply-v2-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-thule-v1-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'0cbd4119eb8e13327c6767340f95154a77c42d1cf918c0035320290ac7fac62d');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3368);assert.equal(q.current().researched.size,2391);assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);");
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
const all=[...Object.keys(need),'STR_ELECTRONIC_PIECES','STR_SC_WIRE','STR_MEDICAL_SUPPLIES','STR_FOOD_BAG'];
const reserve=900000,prices={STR_ALIEN_ALLOYS:7500,STR_UFO_NAVIGATION:450000,STR_ALIEN_FOOD:300000,STR_FUSION_TORCH_CLIP:8000,STR_FIGHTER_WRECKAGE:75000,STR_CLOAKING_DEVICE:75000,STR_SC_WIRE:2500,STR_UFO_POWER_SOURCE:1250000};
const recipes={STR_UFO_POWER_SOURCE:['STR_UFO_POWER_SOURCE'],STR_UFO_NAVIGATION:['STR_UFO_NAVIGATION'],STR_ALIEN_FOOD:['STR_ALIEN_FOOD'],STR_ELECTRONIC_PIECES:['STR_ACADEMY_CORPSE_EXTRACTION'],STR_MEDICAL_SUPPLIES:['STR_MEDICAL_SUPPLIES_XXX']};
const supply=id=>pSpawn.itemSupply[id]??{};
const eligibleMars=r=>(r.requires??[]).every(id=>active(q.current(),id))&&(r.requiresBaseFunc??[]).every(id=>q.current().baseFunctions.has(id));
console.log('MARS INITIAL '+JSON.stringify({functions:[...q.current().baseFunctions],targets:targets.map(id=>({id,active:active(q.current(),id)})),items:all.map(id=>({id,stock:stock(id),buy:supply(id).buyCost,requires:supply(id).buyRequires,manufacture:supply(id).manufacture}))}));
function obtainMars(id,n,stack=[]){if(stock(id)>=n)return true;if(stack.includes(id)||stack.length>5)return false;const next=[...stack,id];
 for(const r of supply(id).manufacture??[]){if(!recipes[id]?.includes(r.id)||!eligibleMars(r))continue;const req=Object.entries(r.requiredItems??{});if(req.some(([k])=>next.includes(k)||(k in need&&k!=='STR_ALIEN_ALLOYS')))continue;
 const out=r.producedItems?.[id]??1;if(!Number.isSafeInteger(out)||out<=0)continue;const count=Math.ceil((n-stock(id))/out),mark=q.actionCount();let ok=true;
 for(const [k,v] of req){const keep=k==='STR_ALIEN_ALLOYS'&&id!=='STR_ALIEN_ALLOYS'?need[k]:0;if(!obtainMars(k,v*count+keep,next)){ok=false;break;}}
 if(ok&&q.current().funds-(r.cost??0)*count>=reserve&&apply({type:'manufacture',item:id,recipe:r.id,count},'mars-make:'+id)&&stock(id)>=n)return true;while(q.actionCount()>mark)q.undo();}
 const price=supply(id).buyCost||prices[id],qty=n-stock(id);if(price>0&&q.current().funds-price*qty>=reserve)return apply({type:'purchaseSpecimen',item:id,count:qty,assumeAvailability:true},'mars-buy:'+id)&&stock(id)>=n;return false;}
for(const id of ['STR_FUSION_TORCH_CLIP','STR_FIGHTER_WRECKAGE','STR_CLOAKING_DEVICE','STR_UFO_POWER_SOURCE','STR_UFO_NAVIGATION','STR_ALIEN_FOOD','STR_ALIEN_ALLOYS']){const ok=obtainMars(id,need[id]);console.log('MARS ACQUIRE '+JSON.stringify({id,need:need[id],stock:stock(id),ok,funds:q.current().funds}));}
freshProof.marsSupply={policy:'allowlisted recipes, no navigation disassembly, preserve craft inputs and 900000 cash',stock:all.map(id=>({id,stock:stock(id),need:need[id]??0})),funds:q.current().funds};
console.log('MARS AFTER '+JSON.stringify(freshProof.marsSupply));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3368,priorResearch:2391');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3368)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-mars-supply-v2-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-mars-supply-v2-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_MARS_SUPPLY_V2');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
