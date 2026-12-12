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
for(const n of ['forward-main-six-goals-deterministic-merge-v1-pending.json','forward-main-six-goals-deterministic-merge-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-compress-v2-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'46f54efe210ecf0302c2de42ab9e400896a257dfa7b11539b56d0c86b9032dda');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3469);assert.equal(q.current().researched.size,2493);assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);");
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
const mBytes=local('forward-main-six-goals-manufacture-economy-v1-result.json'),cBytes=local('forward-main-six-goals-month-compression-v1-result.json');
assert.equal(sha(mBytes),'ac24274bdb13d4438e666cbf63123d4ba7079895ff2006fcd29938d65b165403');
assert.equal(sha(cBytes),'23fba1b5d6447efb65b4540036ff55968bb0baee0d5d4aafe0df0d772bbe6b00');
const m=JSON.parse(mBytes),c=JSON.parse(cBytes);
assert(m.independentReplay&&c.independentReplay);
const recipe=m.freshProof.pareto.compression.accepted[0],calendar=c.freshProof.pareto.compression.accepted[0];
assert.equal(recipe.saved,55000);assert.equal(calendar.month,58);
assert.equal(Object.keys(recipe.materials).length,0);
proof.policy='Merge previously accepted deterministic manufacturing substitution and calendar compression into the low-action compress V2 baseline without the four additional weighted event draws. Actual scheduler not certified.';
proof.sources={manufacture:sha(mBytes),calendar:sha(cBytes)};
const matches=original.map((st,i)=>({st,i})).filter(({st,i})=>i>=a.route.steps.length&&st.type==='manufacture'&&st.item===recipe.item&&st.recipe===recipe.oldRecipe&&st.count===recipe.oldCount);
const cut=original.findIndex((st,i)=>i>=a.route.steps.length&&st.type==='advanceMonth'&&st.month===59);
assert.equal(matches.length,1);assert(cut>matches[0].i);
const ri=matches[0].i;
const map=new Map(),removed=[],dateChanges=[],changes=new Map();
const key=e=>JSON.stringify([e.item,e.terrain,e.block,e.deployment,e.mission,e.script,e.oncePerCampaign===true?null:e.month]);
proof.candidates=[{recipeIndex:ri,month:58,remove:cut}];
try{
 const trial=engine.restoreForwardSession(pSpawn,{...a.route,steps:original.slice(0,ri)});
 for(let j=0;j<ri;j++)map.set(j,j);
 for(let j=ri;j<original.length;j++){
  const st=original[j];let next={...st};
  if(j===ri){next.recipe=recipe.newRecipe;next.count=recipe.newCount;}
  if(st.type==='advanceMonth'&&st.month>58){removed.push(j);continue;}
  if(Number.isSafeInteger(st.month)&&st.month>58){next.month=58;dateChanges.push({index:j,type:st.type,from:st.month,to:58});}
  for(const field of ['mapLootEvidence','facilityEvidence']){
   const e=st[field];if(e&&Number.isSafeInteger(e.month)&&e.month>58){
    next[field]={...e,month:58};dateChanges.push({index:j,field,from:e.month,to:58});
    if(field==='mapLootEvidence'&&key(e)!==key(next[field]))changes.set(key(e),key(next[field]));
   }
  }
  if(st.type==='collectItemReward'){
   assert(map.has(st.sourceIndex),'receipt refers to removed step');
   next.sourceIndex=map.get(st.sourceIndex);
  }
  map.set(j,trial.actionCount());
  const out=trial.append(next);if(!out.ok)throw Error('original index '+j+' '+st.type+': '+out.reason);
 }
 const after=trial.current();
 assert.equal(after.month,58);assert.equal(removed.length,1);assert.equal(trial.actionCount(),original.length-1);
 assert.equal(after.funds-base.funds,recipe.saved);
 assert.equal(digest(after.items),digest(base.items));
 assert.equal(digest(after.generatedEvents),digest(base.generatedEvents));
 assert(protectedAll.every(id=>active(after,id)));
 const expectedKeys=base.mapClaimKeys.map(k=>changes.get(k)??k);
 assert.equal(new Set(expectedKeys).size,new Set(base.mapClaimKeys).size,'map claim collision');
 assert.equal(digest(after.mapClaimKeys),digest(expectedKeys));
 assert.equal(digest({...after,month:base.month,funds:base.funds,mapClaimKeys:base.mapClaimKeys}),digest(base),'unintended world difference');
 q=trial;steps=trial.exportRoute().steps;proof.accepted.push({recipe,recipeIndex:ri,month:58,removed,dateChanges,mapKeyChanges:[...changes]});
}catch(e){proof.attempts.push({rejected:String(e).slice(0,700)});}
proof.monthsSaved=base.month-q.current().month;
proof.saved=q.current().funds-base.funds;
const recovery={added:[],trials:proof.accepted.length+proof.attempts.length,stopReason:'deterministic-low-action-merge',suffix:[],rounds:[],compression:{...proof,finalActions:steps.length}};

assert(protectedAll.every(id=>active(q.current(),id)));
freshProof.pareto={...recovery,rounds:recovery.rounds.map(r=>({round:r.round,chosen:r.chosen}))};
console.log('PARETO '+JSON.stringify({added:recovery.added,trials:recovery.trials,stopReason:recovery.stopReason,suffix:recovery.suffix}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3469,priorResearch:2493');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3469)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-deterministic-merge-v1-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-deterministic-merge-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_DETERMINISTIC_MERGE_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
