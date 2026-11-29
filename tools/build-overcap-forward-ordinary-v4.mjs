import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createOrdinaryStock,ORDINARY_TRAINING_ITEMS} from "./atlas-overcap-ordinary-stock-v4.mjs";
import {selectedBirth,optimizeTrainingOrders} from "./atlas-overcap-forward-training-optimizer-v4.mjs";
import {applyOriginWitnessStep} from "../public/soldiers/modern/origin-witness.js";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const inputs={},read=p=>{
 const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});
 inputs[p]=createHash("sha256").update(b).digest("hex");return JSON.parse(b);
};
const data=read("public/data/soldiers-modern-index.json");
data.originRows=read("public/data/soldier-acquisition-progression-20261102.json").rows;
const manufactureFields=Object.fromEntries(read("public/data/manufacture-v2-index.json").entries.map(x=>[x.id,x.fields]));
const late=read("tools/data/overcap-forward-training-optimizer-v4.json"),fork=read("tools/data/overcap-forward-goal-v4.json");
assert.equal(late.schema,"ATLAS_FORWARD_TRAINING_OPTIMIZER_V4_26");assert.equal(fork.schema,"ATLAS_FORWARD_GOAL_V4_29");
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const decode=x=>JSON.parse(JSON.stringify(x),revive);
const stock=createOrdinaryStock(data,manufactureFields),SHAKE="STR_SHAKEUP",candidateIds=[...late.candidateIds,SHAKE];
const profile="direct:STR_SOLDIER_S",p=data.profiles.find(x=>x.id===profile);
const runs=[],forkSupply=[],allMaterials=[...new Set(data.transformations.flatMap(r=>Object.keys(r.requiredItems||{})))].sort();
const catalog=w=>allMaterials.map(id=>({id,present:w.items[id]||0,...stock.source(w,id)}));
for(const old of late.runs){
 const w=decode(old.checkpoint.state.world),hash=exactStateHash(w);assert.equal(hash,old.checkpoint.worldHash);
 const hire=applyOriginWitnessStep({...w,funds:1000000000},{type:"recruit",soldier:"v430-new",profile,band:"min"},data);
 assert(hire.ok,hire.reason);
 const min=hire.world.soldiers.find(m=>m.id==="v430-new"),max=selectedBirth(data,profile,p.initialStatsBeforeTraits.max);
 const cases=[{id:"BIRTH_MIN",member:min},{id:"BIRTH_MAX",member:max},...w.soldiers.filter(m=>m.state.soldierType==="STR_SOLDIER_S"&&m.state.exactStats&&m.state.status==="healthy").map(member=>({id:member.id,member}))];
 const world={...w,funds:1000000000},supply=stock.prepare(world,candidateIds),opts={allowExplicitSameBody:true,maxSpend:1000000000};
 assert(supply.grants.some(g=>g.id==="STR_MOONSHINE"&&g.source.recipe==="STR_MOONSHINE_XXX"),"MOONSHINE_SOURCE");
 const training=cases.map(({id,member})=>{
  const before=optimizeTrainingOrders(data,world,member,candidateIds,opts),after=optimizeTrainingOrders(data,supply.world,member,candidateIds,opts);
  assert(before.exhaustive&&after.exhaustive);
  assert(after.allOrders.some(o=>o.path.includes(SHAKE)),"SHAKEUP_NOT_REACHED:"+id);
  return {id,body:member.state.soldierType,conditionalBirth:id.startsWith("BIRTH_"),initial:member.state.initialStats,baseline:before.baseline,before:before.best,after:after.best,gain:after.best.score-before.best.score,beforeNodes:before.nodes,afterNodes:after.nodes,shakeupRoutes:after.allOrders.filter(o=>o.path.includes(SHAKE)).length,pareto:after.pareto,blockedWithoutSupply:before.blocked[SHAKE]||{}};
 });
 assert.equal(exactStateHash(w),hash,"SOURCE_WORLD_MUTATED");
 const missingFacility={...world,items:{...world.items,STR_MOONSHINE:0},baseFunctions:new Set([...world.baseFunctions].filter(x=>x!=="ALKO"))};
 assert(!stock.prepare(missingFacility,[SHAKE]).grants.some(g=>g.id==="STR_MOONSHINE"),"BYPASSED_ALKO");
 runs.push({root:old.root,sourceWorldHash:hash,sourceWorldUnchanged:true,materialCatalog:catalog(w),supply:{demand:supply.demand,grants:supply.grants,unresolved:supply.unresolved},training});
 console.log(JSON.stringify({root:old.root,cases:training.length,improved:training.filter(t=>t.gain>0).length,grants:supply.grants.map(g=>[g.id,g.added]),births:training.slice(0,2).map(t=>({id:t.id,before:t.before.score,after:t.after.score,path:t.after.path})),shakeupRoutes:training.reduce((n,t)=>n+t.shakeupRoutes,0)}));
}
for(const old of fork.runs){
 const w=decode(old.checkpoint.world);assert.equal(exactStateHash(w),old.checkpoint.worldHash);
 forkSupply.push({root:old.root,index:old.index,sourceWorldHash:old.checkpoint.worldHash,materialCatalog:catalog(w)});
}
const summary={campaigns:runs.length,materialTypes:allMaterials.length,ordinaryWhitelist:ORDINARY_TRAINING_ITEMS.length,trainingCases:runs.reduce((n,r)=>n+r.training.length,0),improved:runs.reduce((n,r)=>n+r.training.filter(t=>t.gain>0).length,0),shakeupRoutes:runs.reduce((n,r)=>n+r.training.reduce((s,t)=>s+t.shakeupRoutes,0),0),beforeNodes:runs.reduce((n,r)=>n+r.training.reduce((s,t)=>s+t.beforeNodes,0),0),afterNodes:runs.reduce((n,r)=>n+r.training.reduce((s,t)=>s+t.afterNodes,0),0)};
const out={schema:"ATLAS_FORWARD_ORDINARY_V4_30",actualGameCertified:false,normalizationComplete:false,scope:"Conditional ordinary stock limited to per-member one-shot training search. Research and event worlds remain unchanged. Explicit same-body transformation opt-in, no arbitrary rank, no new research grants. All previously supported order checks retained.",inputs,ordinaryItems:ORDINARY_TRAINING_ITEMS,candidateIds,runs,forkSupply,summary};
fs.writeFileSync("tools/data/overcap-forward-ordinary-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
