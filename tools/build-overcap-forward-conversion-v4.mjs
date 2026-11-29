import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {searchConversionOrders} from "./atlas-overcap-forward-conversion-v4.mjs";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createGoalGuide} from "./atlas-overcap-forward-goal-v4.mjs";
import {createOrdinaryStock} from "./atlas-overcap-ordinary-stock-v4.mjs";
import {createPromotionModel} from "./atlas-overcap-forward-promotion-v4.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const inputs={},read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=createHash("sha256").update(b).digest("hex");return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const early=read("tools/data/overcap-forward-gdx-orders-v4.json"),late=read("tools/data/overcap-forward-training-optimizer-v4.json"),rank=read("tools/data/overcap-forward-promotion-v4.json");
assert.equal(early.schema,"ATLAS_FORWARD_GDX_ORDERS_V4_8");assert.equal(late.schema,"ATLAS_FORWARD_TRAINING_OPTIMIZER_V4_26");assert.equal(rank.schema,"ATLAS_FORWARD_PROMOTION_V4_31");
const mf=Object.fromEntries(read("public/data/manufacture-v2-index.json").entries.map(x=>[x.id,x.fields]));
const stock=createOrdinaryStock(data,mf),promote=createPromotionModel(data,rank.ratios),engine=createLightResearch(data),guide=createGoalGuide(data);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
function source(old){const w=JSON.parse(JSON.stringify(old.checkpoint.state.world),revive);assert.equal(exactStateHash(w),old.checkpoint.worldHash);return w;}
const catRuns=[],goal="STR_CAT_PATH";
for(const [index,old] of early.runs.entries()){
 const w=source(old),r=guide.search(engine,engine.resume(w,old.root),goal,{maxExpanded:8,beam:2});
 const dest=r.state.world;assert.equal(exactStateHash(w),old.checkpoint.worldHash);
 catRuns.push({root:old.root,index,sourceWorldHash:old.checkpoint.worldHash,status:r.status,steps:r.state.steps,added:[...dest.researched].filter(id=>!w.researched.has(id)),disabled:[...dest.disabled].filter(id=>!w.disabled.has(id)),errors:r.errors,blockers:r.blockers,herbalistAgenda:guide.blockers(dest,"STR_HERBALIST_TRAINING").filter(b=>b.depth<=2),checkpoint:{worldHash:exactStateHash(dest),world:encode(dest)}});
 console.log(JSON.stringify({catRoot:old.root,index,status:r.status,steps:r.state.steps.map(x=>x.action)}));
}
const targets=["STR_WEIRDGAL_TRANSFORMATION","STR_ANG_102","STR_CHORT_SUMMONING"],runs=[];
for(const old of late.runs){
 const w=source(old),base={...w,funds:1000000000},cases=[];
 for(const id of targets){
  const r=data.transformations.find(t=>t.id===id);
  const candidates=base.soldiers.filter(m=>m.state.exactStats&&m.state.status==="healthy"&&r.allowedSoldierTypes.includes(m.state.soldierType));
  for(const m of candidates){
   const ids=[...late.candidateIds,...(m.state.soldierType==="STR_SOLDIER_S"?["STR_SHAKEUP"]:[]),id];
   const prepared=stock.prepare(base,ids.filter(k=>k!==id)); // never assumes rare conversion inputs
   let world=prepared.world,member=m,promotion=null;
   if(r.minRank>m.state.rank){
    const p=promote.promote(world,m.id,r.minRank,{missionExperience:true,manualPromotions:true,automaticPromotions:false});world=p.world;member=p.member;promotion=p.steps;
   }
   const actual=searchConversionOrders(data,world,member,ids),conditional=searchConversionOrders(data,world,member,ids,{conditionalRule:id});
   assert(actual.exhaustive&&conditional.exhaustive);
   const best=conditional.byBody[r.producedSoldierType]?.best||null;
   if(best){assert(best.path.includes(id));assert(best.assumptions.length||actual.byBody[r.producedSoldierType]);}
   cases.push({id:m.id,sourceBody:m.state.soldierType,rule:id,targetBody:r.producedSoldierType,sourceWorldHash:old.checkpoint.worldHash,promotion,supply:prepared.grants,researchAgenda:r.requires.flatMap(k=>guide.blockers(w,k).filter(b=>b.depth<=2)),actualConverted:actual.convertedRows,conditionalConverted:conditional.convertedRows,nodes:conditional.nodes,sourceBest:conditional.byBody[m.state.soldierType]?.best||null,best,pareto:conditional.byBody[r.producedSoldierType]?.pareto||[],blocked:conditional.blocked[id]||{}});
  }
 }
 assert.equal(exactStateHash(w),old.checkpoint.worldHash,"SOURCE_WORLD_MUTATED");
 runs.push({root:old.root,sourceWorldHash:old.checkpoint.worldHash,cases});
 console.log(JSON.stringify({root:old.root,cases:cases.length,reached:cases.filter(c=>c.best).length,conditionalRows:cases.reduce((n,c)=>n+c.conditionalConverted,0),actualRows:cases.reduce((n,c)=>n+c.actualConverted,0),best:targets.map(id=>{const c=cases.filter(x=>x.rule===id&&x.best).sort((a,b)=>b.best.score-a.best.score)[0];return c?{rule:id,id:c.id,body:c.targetBody,score:c.best.score,path:c.best.path,assumptions:c.best.assumptions}:null})}));
}
const all=runs.flatMap(r=>r.cases),summary={catForks:catRuns.filter(r=>r.status==="REACHED").length,catAttempts:catRuns.length,cases:all.length,conditionalCases:all.filter(c=>c.best).length,conditionalRows:all.reduce((n,c)=>n+c.conditionalConverted,0),currentRows:all.reduce((n,c)=>n+c.actualConverted,0)};
const out={schema:"ATLAS_FORWARD_CONVERSION_V4_32",actualGameCertified:false,normalizationComplete:false,scope:"Cat ideology forward replay is separate from hypothetical numeric body conversions. Conditional conversion research/material/facility assumptions do not mutate any research checkpoint; promotion and ordinary training stock are independent conditional scenarios; no repeated rules, clones, deaths or combat growth. Conditional numeric results cannot be admitted as completed research routes.",inputs,targets,catRuns,runs,summary};
fs.writeFileSync("tools/data/overcap-forward-conversion-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
