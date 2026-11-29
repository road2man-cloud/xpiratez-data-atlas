// V182: minimum conditional stat growth to a named training gate.
// This is a cap-bounded scenario, NOT a native battle/psi-training witness.
import assert from 'node:assert/strict';
import {STAT_KEYS,bonusStats} from '../public/soldiers/modern/eligibility.js';
import {scalarGrowth,deterministicRule} from './population-scalar-upper-bound.mjs';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';

const hash=w=>exactStateHash(w),qty=(w,k)=>Number(w.items[k]||0);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const member=(w,id)=>w.soldiers.find(x=>x.id===id);
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const floor=k=>k==='health'?1:0;
const gate=(k,raw,bonus,include)=>!include?raw:k==='psiSkill'&&raw<=0?raw:Math.max(floor(k),raw+bonus);
const model='CONDITIONAL_MINIMUM_TRAINING_GATE_V1';

export function createProfileGateGrowth(data,rp,ad,proof){
 const bodies=new Map(data.soldiers.map(b=>[b.id,b]));
 const rules=new Map(data.transformations.map(r=>[r.id,r]));
 const sourceBodies=new Map(proof.profiles.map(p=>[p.soldierType,p.soldier]));
 const sourceRules=new Map(proof.transformations.map(t=>[t.name,t]));
 for(const [id,b] of sourceBodies){assert(bodies.has(id));assert.deepEqual(bodies.get(id).statCaps,b.statCaps);}
 function plan(s,id,target){
  assert(rp.settled(s),'Pending reward/delivery');
  const m=member(s.world,id),r=rules.get(target),rawRule=sourceRules.get(target);
  assert(m?.state.exactStats&&!m.state.retired&&m.state.status==='healthy','Healthy exact soldier required');
  assert(r&&rawRule,'Rule outside pinned source proof');
  const b=bodies.get(m.state.soldierType),rawBody=sourceBodies.get(m.state.soldierType);
  assert(b&&rawBody&&r.allowedSoldierTypes.includes(b.id),'Body not allowed');
  assert(r.allowsLiveSoldiers&&!r.createsClone&&!r.producedItem&&!r.producedSoldierType&&deterministicRule(r,[b]),'Non-deterministic or body-changing rule');
  assert(m.state.rank>=r.minRank,'Rank gate not met');
  assert(r.requires.every(k=>active(s.world,k)),'Research gate not met');
  assert(r.requiresBaseFunc.every(k=>s.world.baseFunctions.has(k)),'Facility gate not met');
  assert(Object.entries(r.requiredItems||{}).every(([k,n])=>qty(s.world,k)>=n),'Material gate not met');
  assert(s.world.funds>=r.cost,'Cash gate not met');
  assert.deepEqual(r.requiredItems,rawRule.requiredItems||{});
  assert.equal(r.cost,rawRule.cost??0);
  assert.equal(r.includeBonusesForMinStats,rawRule.includeBonusesForMinStats??true);
  const bonus=bonusStats(m.state,data,{commendations:m.commendations||{}}),changes=[];
  for(const k of STAT_KEYS){
   const raw=m.state.currentStats[k],extra=Number(bonus[k]||0),minimum=Number(r.requiredMinStats?.[k]||0);
   const effective=gate(k,raw,extra,r.includeBonusesForMinStats);
   if(effective>=minimum)continue;
   assert(Number.isSafeInteger(raw)&&Number.isSafeInteger(extra)&&Number.isSafeInteger(minimum));
   // The legacy scalar bound is ONLY the declared scenario envelope.
   // It does not prove access to battle XP, gym, psi training or RNG.
   const cap=scalarGrowth(b,k,raw,data),stride=k==='bravery'?10:1;
   const needed=Math.max(raw+stride,minimum-(r.includeBonusesForMinStats?extra:0),k==='psiSkill'?1:0);
   const after=raw+Math.ceil((needed-raw)/stride)*stride;
   assert(Number.isSafeInteger(cap)&&after<=cap,'Source cap envelope cannot reach '+k);
   assert(gate(k,after,extra,r.includeBonusesForMinStats)>=minimum,'Gate still unsatisfied');
   changes.push({stat:k,before:raw,after,delta:after-raw,bonus:extra,required:minimum,effectiveBefore:effective,effectiveAfter:gate(k,after,extra,r.includeBonusesForMinStats),sourceCap:rawBody.statCaps[k],trainingCap:rawBody.trainingStatCaps?.[k]??null,assumption:k==='psiStrength'?'PSI_STRENGTH_IMPROVEMENT_UNVERIFIED':'REACHABLE_EXPERIENCE_UNVERIFIED'});
  }
  return changes.length?{type:'conditionalProfileGateGrowth',model,soldier:id,target,body:b.id,assumption:true,changes}:null;
 }
 function apply(s,a){
  assert(a?.type==='conditionalProfileGateGrowth'&&a.assumption===true);
  const expected=plan(s,a.soldier,a.target);assert(expected&&same(a,expected),'Growth action differs from current minimum gate');
  const w=structuredClone(s.world),m=member(w,a.soldier);
  for(const c of a.changes)m.state.currentStats[c.stat]=c.after;
  // No recruitment, promotion, inventory, cash or other-soldier changes.
  assert.equal(w.funds,s.world.funds);
  assert.deepEqual(w.items,s.world.items);
  assert.deepEqual(w.soldiers.filter(x=>x.id!==a.soldier),s.world.soldiers.filter(x=>x.id!==a.soldier));
  const reverted=structuredClone(w),rm=member(reverted,a.soldier);
  for(const c of a.changes)rm.state.currentStats[c.stat]=c.before;
  assert.equal(hash(reverted),hash(s.world),'Growth changed unrelated state');
  return {...s,world:w,actions:[...s.actions,a],trace:[...s.trace,{action:a,stateHash:hash(w),balance:w.funds,conditional:true,evidence:{kind:model,sourceFiles:proof.sourceFiles,actualGameCertified:false,elapsedDays:null,experienceEvents:null,notes:'Minimum raw stat target inside existing conditional cap model; no native XP/psi-growth or simultaneous attainment evidence.'}}]};
 }
 function advance(s,id,target){
  const a=plan(s,id,target),n=a?apply(s,a):s;
  // Only commit the pair if the full source-backed training replay succeeds.
  const result=ad.transform(n,{type:'transform',soldier:id,transform:target});
  return {s:result,growth:a,training:target};
 }
 return {plan,apply,advance};
}
