// V4.24: multiple independent soldier careers sharing ONE campaign and budget.
// Keep the inherited origin soldier, research history and monthly clock intact.
import assert from "node:assert/strict";
import {createAdvancedCareerClock} from "./atlas-overcap-forward-clock-v4-advanced-career.mjs";
import {careerStats} from "./atlas-overcap-forward-clock-v4-career.mjs";
import {applyOriginWitnessStep} from "../public/soldiers/modern/origin-witness.js";
import {eligibleTransformation,STAT_KEYS} from "../public/soldiers/modern/eligibility.js";
export function createCohortClock(data,config){
 const core=createAdvancedCareerClock(data,config);
 const member=(s,id)=>s.world.soldiers.find(m=>m.id===id);
 const profile=id=>data.profiles.find(p=>p.id===id);
 const rule=id=>data.transformations.find(t=>t.id===id);
 const record=(s,type,details)=>s.trace.push({...details,type,date:core.stamp(s),elapsedHours:s.elapsedHours});
 const midnight=s=>assert((s.elapsedHours+12)%24===0,"COHORT_ACTION_AT_MIDNIGHT");
 const cohort=s=>{assert(s.cohort?.schema==="ATLAS_COHORT_CLOCK_V4_24");return s.cohort;};
 function initializeCohort(s){
  assert(s.career?.hire?.arrived&&!s.career.training&&!s.cohort&&member(s,"origin"));
  s.cohort={schema:"ATLAS_COHORT_CLOCK_V4_24",salary:0,orders:[],training:[],completed:[],blocked:[],monthlyPurchaseHistory:"MODELED_ORDERS_ONLY"};
 }
 function orderMember(s,id,profileId,birthPsiStrength,birthOverrides={}){
  midnight(s);const c=cohort(s),p=profile(profileId),b=data.soldiers.find(x=>x.id===p?.soldierType);
  assert(typeof id==="string"&&id.length>0&&id!=="origin"&&!member(s,id)&&!c.orders.some(o=>o.id===id),"COHORT_DUPLICATE_MEMBER");
  assert(p?.sourceType==="direct"&&b&&p.cost===b.costBuy&&p.salary===b.costSalary&&p.time===b.transferTime,"COHORT_DIRECT_PROFILE_REQUIRED");
  assert(Number.isSafeInteger(p.time)&&p.time>0&&p.time%24===0&&Number.isSafeInteger(p.salary)&&p.salary>=0);
  const count=c.orders.filter(o=>o.profile===profileId&&o.month===s.world.month).length;
  if(p.monthlyBuyLimit!==null)assert(Number.isInteger(p.monthlyBuyLimit)&&count<p.monthlyBuyLimit,"COHORT_MONTHLY_BUY_LIMIT");
  assert(s.scientists+s.engineers+s.soldiers+s.transfers.filter(t=>t.type==="scientist").reduce((n,t)=>n+t.count,0)+1<=s.quarters,"COHORT_QUARTERS_LIMIT");
  assert(Number.isSafeInteger(birthPsiStrength)&&birthPsiStrength>=p.initialStatsBeforeTraits.min.psiStrength&&birthPsiStrength<=p.initialStatsBeforeTraits.max.psiStrength,"COHORT_BIRTH_PSI_RANGE");
  assert(!p.initialStatsOverride&&!p.currentStatsOverride&&!p.traits?.length&&p.initialStatsBeforeTraits.min.psiStrength===b.minStats.psiStrength&&p.initialStatsBeforeTraits.max.psiStrength===b.maxStats.psiStrength);
  const r=applyOriginWitnessStep(s.world,{type:"recruit",soldier:id,profile:profileId,band:"min"},data);
  assert(r.ok,r.reason);assert.equal(r.world.funds,s.world.funds-p.cost);
  const m=r.world.soldiers.pop();assert(m?.id===id&&m.state.exactStats);
  assert(birthOverrides&&typeof birthOverrides==="object"&&!Array.isArray(birthOverrides)&&!Object.hasOwn(birthOverrides,"psiStrength"),"COHORT_BIRTH_OVERRIDE_SHAPE");
  // Select only in-range, native integer birth rolls. Other statistics remain
  // at their baseline minimum; this is never an edit to an existing soldier.
  const selected={psiStrength:birthPsiStrength,...birthOverrides};
  for(const [k,v] of Object.entries(selected)){
   assert(STAT_KEYS.includes(k)&&Number.isSafeInteger(v)&&v>=p.initialStatsBeforeTraits.min[k]&&v<=p.initialStatsBeforeTraits.max[k]&&p.initialStatsBeforeTraits.min[k]===b.minStats[k]&&p.initialStatsBeforeTraits.max[k]===b.maxStats[k],"COHORT_BIRTH_STAT_RANGE:"+k);
   assert(k!=="bravery"||v%10===0,"COHORT_BIRTH_BRAVERY_STEP");
   assert(k!=="psiSkill"||v===p.initialStatsBeforeTraits.min[k],"COHORT_BIRTH_PSI_SKILL_FIXED");
   m.state.currentStats[k]=v;m.state.initialStats[k]=v;
  }
  const o={id,profile:profileId,body:p.soldierType,month:s.world.month,ordered:s.elapsedHours,due:s.elapsedHours+p.time,transferHours:p.time,cost:p.cost,salary:p.salary,birthPsiStrength,...(Object.keys(birthOverrides).length?{birthOverrides:{...birthOverrides}}:{}),member:m,arrived:false};
  s.world=r.world;s.soldiers++;c.salary+=p.salary;c.orders.push(o);
  const {member:_,...publicOrder}=o;record(s,"cohortHireOrder",{...publicOrder,funds:s.world.funds,conditionalBirth:Object.keys(birthOverrides).length?"MINIMUM_VECTOR_EXCEPT_SELECTED_STAT_ROLLS":"MINIMUM_VECTOR_EXCEPT_SELECTED_PSI_ROLL",monthlyBuyLimit:p.monthlyBuyLimit,modeledPurchases:count+1});
 }
 function verdictMember(s,id,trainingId){
  const m=member(s,id),r=rule(trainingId);assert(m&&r);
  return eligibleTransformation(r,m.state,data,{mode:"current",researched:[...s.world.researched],disabled:[...s.world.disabled],baseFunctions:[...s.world.baseFunctions],items:s.world.items,funds:s.world.funds,commendations:m.commendations});
 }
 function trainMember(s,id,trainingId){
  midnight(s);const c=cohort(s),m=member(s,id),r=rule(trainingId);
  assert(m&&r&&!c.training.some(p=>p.memberId===id)&&m.state.status==="healthy","COHORT_MEMBER_NOT_READY");
  assert(!r.createsClone&&!r.producedItem&&!r.producedSoldierType&&!r.reset&&!r.resetRank&&r.transferTime===0&&Number.isSafeInteger(r.recoveryTime)&&r.recoveryTime>=0,"COHORT_UNSUPPORTED_TRANSFORMATION");
  assert(!r.rerollStats&&["flatMin","flatMax","percentMin","percentMax","percentGainedMin","percentGainedMax"].every(k=>Object.values(r[k]||{}).every(v=>v===0)),"COHORT_RANDOM_TRANSFORMATION_UNMODELED");
  const v=verdictMember(s,id,trainingId);
  if(v.kind!=="eligible"){const b={memberId:id,id:trainingId,kind:v.kind,blockers:v.blockers||[],conditions:v.conditions||[]};c.blocked.push(b);record(s,"cohortTrainingBlocked",b);return false;}
  const before=careerStats(m,data);
  const a=applyOriginWitnessStep(s.world,{type:"transform",soldier:id,transform:trainingId},data);assert(a.ok,a.reason);
  assert.equal(a.world.funds,s.world.funds-r.cost);s.world=a.world;
  const target=member(s,id),after=careerStats(target,data);assert.equal(after.body,before.body);assert.equal(after.rank,before.rank);
  const p={memberId:id,id:trainingId,started:s.elapsedHours,due:s.elapsedHours+24*r.recoveryTime,cost:r.cost,recoveryDays:r.recoveryTime,before,after,delta:Object.fromEntries(STAT_KEYS.map(k=>[k,after.effective[k]-before.effective[k]]))};
  record(s,"cohortTrainingStart",{...p,funds:s.world.funds,conditionalRecovery:"ONE_UNIT_PER_DAY"});
  if(r.recoveryTime===0){const done={...p,completed:s.elapsedHours,afterRecovery:after};c.completed.push(done);record(s,"cohortTrainingRecovered",done);}
  else{target.state.status="wounded";c.training.push(p);}
  return true;
 }
 function arrivals(s){
  if(!s.cohort)return;
  const c=cohort(s);
  for(const o of c.orders.filter(o=>!o.arrived&&s.elapsedHours>=o.due)){
   assert.equal(s.elapsedHours,o.due,"COHORT_HIRE_ARRIVAL_ORDER");assert(!member(s,o.id)&&o.member.id===o.id);
   s.world.soldiers.push(o.member);o.arrived=true;delete o.member;
   record(s,"cohortHireArrival",{id:o.id,profile:o.profile,ordered:o.ordered,due:o.due,stats:careerStats(member(s,o.id),data)});
  }
  for(const p of [...c.training])if(s.elapsedHours>=p.due){
   assert.equal(s.elapsedHours,p.due,"COHORT_RECOVERY_ORDER");const m=member(s,p.memberId);assert(m?.state.status==="wounded");
   m.state.status="healthy";const done={...p,completed:s.elapsedHours,afterRecovery:careerStats(m,data)};
   c.completed.push(done);c.training=c.training.filter(x=>x!==p);record(s,"cohortTrainingRecovered",done);
  }
 }
 function tick(s){const t=structuredClone(s);core.tick(t);arrivals(t);Object.assign(s,t);}
 function flush(s){if(!s.deliveryDue.length)return;const t=structuredClone(s);core.flush(t);arrivals(t);Object.assign(s,t);}
 function memberStats(s,id){const m=member(s,id);return m?careerStats(m,data):null;}
 return {...core,initializeCohort,orderMember,trainMember,verdictMember,memberStats,tick,flush};
}
