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
import {fairRecovery} from './forward-fair-recovery.mjs';
globalThis.__xpzPareto=fairRecovery;
const prior=new URL('test-forward-main-knight-gnome-v1.mjs',import.meta.url);
for(const n of ['forward-main-six-goals-manufacture-economy-v1-pending.json','forward-main-six-goals-manufacture-economy-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-event-supply-v3-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'6418486c6e1a4372235f4eed58a723b3eb38d325757d1e49b40b6930d06d73b7');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3477);assert.equal(q.current().researched.size,2493);assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);");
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
const original=q.exportRoute().steps;
const proof={attempts:[],accepted:[],originalActions:original.length};
let steps=original;
const maxTrials=8,deadline=Date.now()+120000;
const book=new Map();
for(const [id,supply] of Object.entries(pSpawn.itemSupply??{}))for(const r of supply.manufacture??[]){
 if(typeof r.id!=='string'||r.weight!==undefined||!Number.isSafeInteger(r.quantity??r.count??1))continue;
 const row=book.get(r.id)??{recipe:r,outputs:{},conflict:false};
 const signature=x=>digest({cost:x.cost??0,requiredItems:x.requiredItems??{},requires:x.requires??[],requiresBaseFunc:x.requiresBaseFunc??[]});
 if(signature(r)!==signature(row.recipe)||Object.hasOwn(row.outputs,id)&&row.outputs[id]!== (r.quantity??r.count??1))row.conflict=true;
 row.outputs[id]=r.quantity??r.count??1;book.set(r.id,row);
}
const scale=(o,n)=>Object.fromEntries(Object.entries(o??{}).filter(([,v])=>v>0).map(([k,v])=>[k,v*n]));
const noMore=(a,b)=>Object.entries(a).every(([k,v])=>v<=(b[k]??0));
const referenced=new Set(steps.filter(st=>st.type==='collectItemReward').map(st=>st.sourceIndex));
const candidates=[];
for(let i=a.route.steps.length;i<original.length;i++){
 const st=original[i],old=book.get(st.recipe);
 if(st.type!=='manufacture'||st.assumeOutcome===true||!old||old.conflict||!Number.isSafeInteger(st.count)||st.count<1||referenced.has(i))continue;
 for(const r of pSpawn.itemSupply?.[st.item]?.manufacture??[]){
  if(r.id===st.recipe||r.weight!==undefined)continue;
  const alt=book.get(r.id);if(!alt||alt.conflict)continue;
  const n=old.outputs[st.item]*st.count/alt.outputs[st.item];
  if(!Number.isSafeInteger(n)||n<1||digest(scale(alt.outputs,n))!==digest(scale(old.outputs,st.count)))continue;
  const before=scale(old.recipe.requiredItems,st.count),after=scale(alt.recipe.requiredItems,n);
  const saved=(old.recipe.cost??0)*st.count-(alt.recipe.cost??0)*n;
  if(saved<0||!noMore(after,before))continue;
  const materials=Object.fromEntries(Object.entries(before).filter(([k,v])=>v>(after[k]??0)).map(([k,v])=>[k,v-(after[k]??0)]));
  if(!saved&&!Object.keys(materials).length)continue;
  candidates.push({index:i,item:st.item,oldRecipe:st.recipe,oldCount:st.count,newRecipe:r.id,newCount:n,saved,materials});
 }
}
candidates.sort((a,b)=>b.saved-a.saved||Object.values(b.materials).reduce((x,y)=>x+y,0)-Object.values(a.materials).reduce((x,y)=>x+y,0));
proof.policy='Deterministic fixed-output manufacturing replacements only. Equal total coproducts, no more materials, no greater money cost, no extra RNG. Exact engine replay and preserved non-economic world.';
proof.candidates=candidates;
for(const c of candidates){
 if(Date.now()>deadline||proof.accepted.length+proof.attempts.length>=maxTrials)break;
 const old=steps[c.index];if(old.recipe!==c.oldRecipe||old.count!==c.oldCount)continue;
 try{
  const before=q.current(),candidate=steps.map((x,j)=>j===c.index?{...x,recipe:c.newRecipe,count:c.newCount}:x);
  const trial=engine.restoreForwardSession(pSpawn,{...a.route,steps:candidate}),after=trial.current();
  assert.equal(trial.actionCount(),steps.length);
  assert.equal(after.funds-before.funds,c.saved,'funds mismatch');
  const expected={...before.items};for(const [id,n] of Object.entries(c.materials))expected[id]=(expected[id]??0)+n;
  assert.equal(digest(after.items),digest(expected),'inventory mismatch');
  assert.equal(digest({...after,funds:before.funds,items:before.items}),digest(before),'non-economic world mismatch');
  assert(protectedAll.every(id=>active(after,id)));
  q=trial;steps=candidate;proof.accepted.push(c);
 }catch(e){proof.attempts.push({...c,rejected:String(e).slice(0,500)});}
}
proof.saved=q.current().funds-base.funds;
const recovery={added:[],trials:proof.accepted.length+proof.attempts.length,stopReason:'deterministic-manufacture-dominance',suffix:[],rounds:[],compression:{...proof,finalActions:steps.length}};

assert(protectedAll.every(id=>active(q.current(),id)));
freshProof.pareto={...recovery,rounds:recovery.rounds.map(r=>({round:r.round,chosen:r.chosen}))};
console.log('PARETO '+JSON.stringify({added:recovery.added,trials:recovery.trials,stopReason:recovery.stopReason,suffix:recovery.suffix}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3477,priorResearch:2493');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3477)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-manufacture-economy-v1-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-manufacture-economy-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_MANUFACTURE_ECONOMY_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
