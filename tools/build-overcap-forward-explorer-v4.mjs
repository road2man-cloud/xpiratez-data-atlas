// Publish a compact, separate conditional training explorer. Never merge these
// bounded current-stat witnesses into the final/global-optimum origin registry.
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {selectedBirth,optimizeTrainingOrders} from "./atlas-overcap-forward-training-optimizer-v4.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
import {STAT_KEYS} from "../public/soldiers/modern/eligibility.js";
const inputs={data:"public/data/soldiers-modern-index.json",start:"tools/data/overcap-forward-gladiator-order-v4.json",optimizer:"tools/data/overcap-forward-training-optimizer-v4.json"};
const bytes=Object.fromEntries(Object.entries(inputs).map(([k,p])=>[k,fs.readFileSync(p)]));
const sha=b=>createHash("sha256").update(b).digest("hex");
const data=JSON.parse(bytes.data),start=JSON.parse(bytes.start),source=JSON.parse(bytes.optimizer);
assert.equal(start.schema,"ATLAS_FORWARD_GLADIATOR_ORDER_V4_25");assert.equal(source.schema,"ATLAS_FORWARD_TRAINING_OPTIMIZER_V4_26");
assert.equal(source.inputs[inputs.start],sha(bytes.start));assert.equal(source.inputs[inputs.data],sha(bytes.data));
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
function stateOf(r){assert.equal(sha(JSON.stringify(r.checkpoint.state)),r.checkpoint.fullStateHash);const s=JSON.parse(JSON.stringify(r.checkpoint.state),revive);assert.equal(exactStateHash(s.world),r.checkpoint.worldHash);return s;}
const initial=stateOf(start.runs[0]),final=stateOf(source.runs[0]);
const ids=source.candidateIds,labels={...Object.fromEntries(data.soldiers.map(t=>[t.id,t.koName||t.id])),...Object.fromEntries(data.transformations.map(t=>[t.id,t.koName||t.id]))};
const bodies=[...new Set(source.cases.map(c=>c.body))];
const rsort=(a,b)=>b.score-a.score||a.days-b.days||a.cost-b.cost||a.path.join("|").localeCompare(b.path.join("|"));
function compactRoute(r){return {path:r.path,score:r.score,days:r.days,cost:r.cost,raw:r.stats.raw,effective:r.stats.effective,bonus:r.stats.permanentBonus,history:r.stats.history,rawExcess:r.rawExcess,effectiveExcess:r.effectiveExcess};}
function exportCase(c,member,kind){
 const search=optimizeTrainingOrders(data,initial.world,member,ids);assert(search.exhaustive);assert.equal(search.nodes,c.search.nodes);assert.deepEqual(search.best,c.search.best);
 const frontier=search.pareto.map(compactRoute).sort(rsort);assert(frontier.some(r=>JSON.stringify(r.path)===JSON.stringify(search.best.path)));
 return {id:c.id,body:c.body,kind,tag:c.tag||null,birth:c.birth||member.state.initialStats,baseline:compactRoute(search.baseline),best:compactRoute(search.best),frontier,nodes:search.nodes,distinctScores:search.distinctScores,rawCaps:search.best.stats.rawStatCaps,trainingCaps:search.best.stats.trainingStatCaps,blocked:search.blocked};
}
const cases=[...source.cases.map(c=>exportCase(c,selectedBirth(data,"direct:"+c.body,c.birth),"birth")),...source.existing.map(c=>exportCase(c,initial.world.soldiers.find(m=>m.id===c.id),"existing"))];
const runs=source.runs.map(r=>{
 const s=stateOf(r);assert.equal(r.reason,"OPTIMIZED_COHORT_RECOVERED");assert(r.priorMembersPreserved);
 const members=r.members.map(m=>{
  const c=cases.find(x=>x.id===m.caseId);assert(c&&m.matches&&m.stats.status==="healthy");assert.deepEqual(m.stats.effective,c.best.effective);assert.deepEqual(m.completed.map(t=>t.id),c.best.path);
  const hire=r.trace.find(t=>t.type==="cohortHireOrder"&&t.id===m.id),arrival=r.trace.find(t=>t.type==="cohortHireArrival"&&t.id===m.id);assert(hire&&arrival);
  const steps=m.completed.map(t=>{
   const begin=r.trace.find(x=>x.type==="cohortTrainingStart"&&x.memberId===m.id&&x.id===t.id&&x.elapsedHours===t.started),end=r.trace.find(x=>x.type==="cohortTrainingRecovered"&&x.memberId===m.id&&x.id===t.id&&x.elapsedHours===t.completed);assert(begin&&end);
   return {id:t.id,start:begin.date,end:end.date,days:t.recoveryDays,cost:t.cost,before:t.before.effective,after:t.afterRecovery.effective,delta:t.delta};
  });
  return {id:m.id,caseId:m.caseId,hireDate:hire.date,hireCost:hire.cost,arrivalDate:arrival.date,salary:hire.salary,steps,final:m.stats.effective,score:c.best.score};
 });
 return {root:r.root,start:r.startDate,end:r.date,startFunds:r.startFunds,endFunds:r.funds,income:r.income,spend:r.spend,cohortPayroll:r.cohortPayroll,monthly:r.monthly.map(m=>({month:m.month,rating:m.rating,maintenance:m.maintenance,countryFunding:m.countryFunding,bonus:m.bonus,after:m.after})),members,checkpointHash:r.checkpoint.fullStateHash,worldHash:r.checkpoint.worldHash,roster:s.world.soldiers.length};
});
const active=id=>final.world.researched.has(id)&&!final.world.disabled.has(id);
const research=id=>{
 const r=data.researchRules[id];return {id,state:final.world.disabled.has(id)?"disabled":active(id)?"complete":"missing",defined:!!r,dependencies:r?.dependencies.filter(k=>!active(k))||[],requires:r?.requires.filter(k=>!active(k))||[],functions:r?.requiresBaseFunc.filter(k=>!final.world.baseFunctions.has(k))||[],sample:r?.needItem?{id:r.neededItem||id,stock:final.world.items[r.neededItem||id]||0}:null};
};
const gaps=bodies.map(body=>({body,targets:data.transformations.filter(t=>t.allowedSoldierTypes.includes(body)&&t.allowsLiveSoldiers&&!t.createsClone&&!t.producedSoldierType&&!t.producedItem&&!ids.includes(t.id)).map(t=>{
 const missing=t.requires.filter(k=>!active(k)).map(research),functions=t.requiresBaseFunc.filter(k=>!final.world.baseFunctions.has(k)),items=Object.entries(t.requiredItems||{}).map(([id,need])=>({id,need,stock:final.world.items[id]||0})).filter(x=>x.stock<x.need);
 return {id:t.id,name:t.koName,unavailable:t.requires.includes("STR_UNAVAILABLE"),research:missing,functions,items,rank:t.minRank,minStats:Object.fromEntries(Object.entries(t.requiredMinStats||{}).filter(([,n])=>n>0)),cost:t.cost,days:t.recoveryTime,transfer:t.transferTime,excludedFromOptimizer:true,sourceFiles:t.sourceFiles};
 }).sort((a,b)=>Number(a.unavailable)-Number(b.unavailable)||a.name.localeCompare(b.name,"ko"))}));
const out={schema:"ATLAS_FORWARD_TRAINING_EXPLORER_V4_27",actualGameCertified:false,normalizationComplete:false,scope:"V4.26 five unlocked one-shot deterministic same-body training rules, fixed selected birth vectors or recorded existing soldiers. No combat growth, equipment, global maximum, or native campaign certification. Budget excludes hire, maintenance and supply. Pareto preserves different raw/effective vectors and histories at identical objective coordinates; identical outcomes use one representative. Later unlock gaps are snapshot-only, not completion claims.",source:{...Object.fromEntries(Object.entries(inputs).map(([k,p])=>[k,{path:p,sha256:sha(bytes[k])}])),startRoot:start.runs[0].root,startDate:start.runs[0].date,endDate:source.runs[0].date},statKeys:STAT_KEYS,statLabels:data.statLabels,labels,bodies,candidateIds:ids,cases,runs,gaps,summary:{birthCases:source.summary.birthCases,existingCases:source.summary.existingCases,nodes:cases.reduce((n,c)=>n+c.nodes,0),frontierRows:cases.reduce((n,c)=>n+c.frontier.length,0),priorFrontierRows:[...source.cases,...source.existing].reduce((n,c)=>n+c.search.pareto.length,0),replayed:runs.reduce((n,r)=>n+r.members.length,0),gapRows:gaps.reduce((n,g)=>n+g.targets.length,0)}};
assert.equal(out.summary.nodes,source.summary.enumeratedOrders);assert.equal(out.summary.replayed,source.summary.replayed);
const output="public/data/overcap-forward-training-explorer-v4.json";fs.writeFileSync(output,JSON.stringify(out)+"\n");console.log(JSON.stringify({...out.summary,bytes:fs.statSync(output).size}));
