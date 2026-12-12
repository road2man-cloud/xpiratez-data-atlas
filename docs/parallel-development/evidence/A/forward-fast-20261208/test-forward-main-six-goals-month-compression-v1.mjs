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
for(const n of ['forward-main-six-goals-month-compression-v1-pending.json','forward-main-six-goals-month-compression-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-manufacture-economy-v1-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'ac24274bdb13d4438e666cbf63123d4ba7079895ff2006fcd29938d65b165403');assert(prevGnome.independentReplay);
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
const caps=[56,57,58];
const cut=original.findIndex((st,i)=>i>=a.route.steps.length&&st.type==='advanceMonth'&&st.month===57);
proof.policy='Bounded abstract calendar compression; no invented income, no actual lab/manufacturing/mission scheduler certification. All original non-wait steps retained, source indices remapped, date-bound evidence revalidated by engine.';
proof.candidates=caps.map(month=>({month,cut}));
const key=e=>JSON.stringify([e.item,e.terrain,e.block,e.deployment,e.mission,e.script,e.oncePerCampaign===true?null:e.month]);
if(cut>=0){
 const trial=engine.restoreForwardSession(pSpawn,{...a.route,steps:original.slice(0,cut)});
 for(const cap of caps){
  while(trial.actionCount()>cut)trial.undo();
  const map=new Map(),changes=new Map(),removed=[],dateChanges=[];
  for(let j=0;j<cut;j++)map.set(j,j);
  try{
   for(let j=cut;j<original.length;j++){
    const st=original[j];let next={...st};
    if(st.type==='advanceMonth'&&st.month>cap){removed.push(j);continue;}
    if(Number.isSafeInteger(st.month)&&st.month>cap){next.month=cap;dateChanges.push({index:j,type:st.type,from:st.month,to:cap});}
    for(const field of ['mapLootEvidence','facilityEvidence']){
     const e=st[field];if(e&&Number.isSafeInteger(e.month)&&e.month>cap){
      next[field]={...e,month:cap};dateChanges.push({index:j,field,from:e.month,to:cap});
      if(field==='mapLootEvidence'&&key(e)!==key(next[field]))changes.set(key(e),key(next[field]));
     }
    }
    if(st.type==='collectItemReward'){
     assert(map.has(st.sourceIndex),'receipt refers to removed step');
     next.sourceIndex=map.get(st.sourceIndex);
    }
    map.set(j,trial.actionCount());
    const out=trial.append(next);
    if(!out.ok)throw Error('original index '+j+' '+st.type+': '+out.reason);
   }
   const after=trial.current();
   assert.equal(after.month,cap);
   assert.equal(trial.actionCount(),original.length-removed.length);
   assert.equal(after.funds,base.funds);
   assert(protectedAll.every(id=>active(after,id)));
   const expectedKeys=base.mapClaimKeys.map(k=>changes.get(k)??k);
   assert.equal(new Set(expectedKeys).size,new Set(base.mapClaimKeys).size,'map claim collision');
   assert.equal(digest(after.mapClaimKeys),digest(expectedKeys),'map claim identity mismatch');
   assert.equal(digest({...after,month:base.month,mapClaimKeys:base.mapClaimKeys}),digest(base),'unintended world difference');
   q=trial;steps=trial.exportRoute().steps;proof.accepted.push({month:cap,removed,dateChanges,mapKeyChanges:[...changes]});break;
  }catch(e){proof.attempts.push({month:cap,removed,dateChanges,rejected:String(e).slice(0,700)});}
 }
}
proof.monthsSaved=base.month-q.current().month;
proof.saved=q.current().funds-base.funds;
const recovery={added:[],trials:proof.accepted.length+proof.attempts.length,stopReason:'bounded-calendar-compression',suffix:[],rounds:[],compression:{...proof,finalActions:steps.length}};

assert(protectedAll.every(id=>active(q.current(),id)));
freshProof.pareto={...recovery,rounds:recovery.rounds.map(r=>({round:r.round,chosen:r.chosen}))};
console.log('PARETO '+JSON.stringify({added:recovery.added,trials:recovery.trials,stopReason:recovery.stopReason,suffix:recovery.suffix}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3477,priorResearch:2493');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3477)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-month-compression-v1-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-month-compression-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_MONTH_COMPRESSION_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
