// V4.37: source-grounded regional research and conditional ordinary-stock
// training branches. Physical coconut supply is NOT established by meditation.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createTargetAcquisition} from "./atlas-overcap-forward-target-acquisition-v4.mjs";
import {createGdxLight} from "./atlas-overcap-forward-gdx-light-v4.mjs";
import {regionalSiteWitness,createRegionalResearch} from "./atlas-overcap-forward-regional-v4.mjs";
import {searchConversionOrders} from "./atlas-overcap-forward-conversion-v4.mjs";
import {selectedBirth} from "./atlas-overcap-forward-training-optimizer-v4.mjs";
import {eligibleTransformation,applyTransformation} from "../public/soldiers/modern/eligibility.js";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex");
const inputs={},read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=sha(b);return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-alchemy-v4.json"),p=read("tools/data/overcap-forward-persuasion-sources-v3.json"),prison=read("tools/data/overcap-forward-prison-timed-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_ALCHEMY_V4_36");
const mf=Object.fromEntries(read("public/data/manufacture-v2-index.json").entries.map(x=>[x.id,x.fields]));
const rawDir=process.env.XPZ_RULES_DIR||"C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset";
const rawSources={};
function raw(file){const b=fs.readFileSync(rawDir+"/"+file);rawSources[file]=sha(b);assert.equal(rawSources[file],data.meta.source.rules.find(x=>x.file===file)?.sha256);return b.toString("utf8").replace(/\r/g,"");}
const planet=raw("Piratez_Planet.rul"),events=raw("Piratez_Events.rul");
const witness=regionalSiteWitness(planet,data);
const eventBlock=events.split(/\n(?=  - (?:type|name): )/).find(b=>b.startsWith("  - type: STR_SOUTH_AMERICA_MEDITATION_EVENT\n"));
const awardBlock=events.split(/\n(?=  - (?:type|name): )/).find(b=>b.startsWith("  - name: STR_SOUTH_AMERICA_MEDITATION_EVENT\n"));
assert(eventBlock?.includes("STR_SOUTH_AMERICA: true")&&witness.forbiddenCountries.every(k=>eventBlock.includes(k+": false"))&&eventBlock.includes("executionOdds: 50"));
assert(awardBlock?.includes("researchList:")&&awardBlock.includes("STR_COCONUT")&&!awardBlock.includes("everyMultiItemList"));
witness.eventBlockHash=sha(eventBlock);witness.awardBlockHash=sha(awardBlock);
const engine=createLightResearch(data,{repeatSampleSources:["STR_DATA_DISK_B"]}),acq=createTargetAcquisition(data,engine),adapter=createGdxLight(data,engine,p,prison.prisonSource,mf),regional=createRegionalResearch(data,engine,witness);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const checkpoint=w=>({worldHash:exactStateHash(w),world:encode(w)});
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),qty=(w,id)=>Number(w.items[id]||0);
const HERB="STR_HERBALIST_TRAINING",RUM="STR_MEDI_KIT",COCONUT="STR_COCONUT",DEST="STR_SOLDIER_NEKOMIMI_H",PROFILE="direct:STR_SOLDIER_NEKOMIMI";
const rule=data.transformations.find(t=>t.id===HERB),rum=mf[RUM],recipe=p.recipes.find(r=>r.id==="STR_LOOTBOX_EXPEDITION_EX");
assert.deepEqual(rum.requiredItems,{[COCONUT]:1});assert.deepEqual(rum.requires,[RUM]);assert.deepEqual(rum.requiresBaseFunc,["ALKO"]);assert(!rum.producedItems&&!rum.randomProducedItems&&!rum.producedCraft&&!rum.spawnedPersonType&&!rum.transferTimes&&!rum.requiredCrafts);
assert.equal(data.itemSupply[RUM].manufacture.find(m=>m.id===RUM).quantity,1);
assert.deepEqual(rule.requiredItems,{STR_APPLE:10,STR_MEDI_KIT:10,STR_SECTOWEED:10});
const targets=[COCONUT,RUM,HERB];
function topUp(s,id,n){
 const outcome=recipe.outcomes.findIndex(o=>o.items[id]>0);assert(outcome>=0);
 for(let i=0;qty(s.world,id)<n&&i<10;i++){
  if(!qty(s.world,"STR_LOOTBOX_EXPEDITION")){
   if(!qty(s.world,p.purchase.id))s=adapter.advance(s,{type:"conditionalExpeditionPurchase",id:p.purchase.id,count:1});
   s=adapter.advance(s,{type:"conditionalExpeditionManufacture",id:"STR_EXPEDITION_DEBRIEF",outcome:2});
  }
  s=adapter.advance(s,{type:"conditionalExpeditionManufacture",id:recipe.id,outcome});
 }
 assert(qty(s.world,id)>=n,"FINITE_EXPEDITION_TOPUP_FAILED");
 return s;
}
function produce(s,member,birth){
 const w=structuredClone(s.world),parentHash=exactStateHash(s.world);
 assert(active(w,HERB)&&active(w,RUM)&&w.baseFunctions.has("ALKO")&&w.baseFunctions.has("LIB"));
 const m=w.soldiers.find(x=>x.id===member.id);assert(m);
 m.state=structuredClone(member.state);m.commendations=structuredClone(member.commendations);
 const strict=searchConversionOrders(data,w,m,[HERB]);assert(strict.exhaustive);
 // Ordinary resources may be assumed for research-path simulation, but this
 // assumption is not a source-proven coconut acquisition and is never merged
 // into the research checkpoint.
 const batches=Math.max(0,rule.requiredItems[RUM]-qty(w,RUM)),need=batches*rum.requiredItems[COCONUT],missing=Math.max(0,need-qty(w,COCONUT));
 const materialAssumptions=missing?[{kind:"ORDINARY_TRAINING_INPUT_ASSUMED",item:COCONUT,count:missing,reason:"User permits ordinary resources; no ongoing physical coconut source proved",researchAlreadyCompleted:active(w,COCONUT)}]:[];
 if(missing)w.items[COCONUT]=qty(w,COCONUT)+missing;
 assert(w.funds>=rum.cost*batches+rule.cost);
 w.items[COCONUT]=qty(w,COCONUT)-need;w.items[RUM]=qty(w,RUM)+batches;w.funds-=rum.cost*batches;
 const prepared=checkpoint(w);
 const opts={mode:"current",researched:[...w.researched],disabled:[...w.disabled],baseFunctions:[...w.baseFunctions],items:w.items,funds:w.funds,commendations:m.commendations};
 const verdict=eligibleTransformation(rule,m.state,data,opts);assert.equal(verdict.kind,"eligible",JSON.stringify(verdict));
 const result=searchConversionOrders(data,w,m,[HERB]);assert(result.exhaustive&&result.convertedRows===1);
 const best=result.byBody[DEST].best,base=result.byBody[m.state.soldierType].best;
 m.state=applyTransformation(rule,m.state,data,opts).state;
 assert.equal(m.state.soldierType,DEST);assert(m.state.history.has(HERB));assert(m.state.exactStats);
 for(const [id,n] of Object.entries(rule.requiredItems)){assert(qty(w,id)>=n);w.items[id]=qty(w,id)-n;}
 w.funds-=rule.cost;
 assert.equal(exactStateHash(s.world),parentHash,"RESEARCH_WORLD_MUTATED");
 return {birth,sourceWorldHash:parentHash,scope:"CONDITIONAL_ORDINARY_STOCK_AND_BIRTH_NOT_NATIVE_CERTIFIED",strictConvertedRows:strict.convertedRows,materialAssumptions,manufacture:{id:RUM,batches,inputs:{[COCONUT]:need},outputs:{[RUM]:batches},cost:rum.cost*batches,hours:rum.time*batches,timingOmitted:true},prepared,transformation:{id:HERB,consumed:rule.requiredItems,cost:rule.cost,recoveryDays:rule.recoveryTime,timingOmitted:true},baseline:base,best,checkpoint:checkpoint(w)};
}
const runs=[];
for(const old of prior.runs){
 const source=JSON.parse(JSON.stringify(old.checkpoint.world),revive),hash=exactStateHash(source);assert.equal(hash,old.checkpoint.worldHash);
 let s=engine.resume(source,old.root);
 s=regional.coconut(s);
 s=acq.direct(s,RUM);s=acq.direct(s,HERB);
 const researchHits=targets.filter(k=>active(s.world,k)),training=[];
 if(active(s.world,HERB)){
  s=topUp(s,"STR_APPLE",rule.requiredItems.STR_APPLE);s=topUp(s,"STR_SECTOWEED",rule.requiredItems.STR_SECTOWEED);
  const min=s.world.soldiers.find(m=>m.id==="v433-cat"),profile=data.profiles.find(p=>p.id===PROFILE),max=selectedBirth(data,PROFILE,profile.initialStatsBeforeTraits.max);max.id=min.id;
  training.push(produce(s,min,"MIN"),produce(s,max,"MAX"));
 }
 assert.equal(exactStateHash(source),hash);
 const member=s.world.soldiers.find(m=>m.id==="v433-cat");assert.equal(member.state.soldierType,"STR_SOLDIER_NEKOMIMI");
 const added=[...s.world.researched].filter(k=>!source.researched.has(k));
 runs.push({root:old.root,index:old.index,sourceWorldHash:hash,steps:s.steps,added,researchHits,researchCheckpoint:checkpoint(s.world),training,remaining:targets.filter(k=>!active(s.world,k)).map(id=>({id,missing:data.researchRules[id].dependencies.filter(k=>!active(s.world,k))}))});
 console.log(JSON.stringify({root:old.root,index:old.index,researchHits,steps:s.steps.length,training:training.map(t=>({birth:t.birth,before:t.baseline.score,after:t.best.score,strict:t.strictConvertedRows,assumed:t.materialAssumptions,body:t.best.body}))}));
}
const all=runs.flatMap(r=>r.training),summary={campaigns:runs.length,edges:runs.reduce((n,r)=>n+r.steps.length,0),uniqueResearch:new Set(runs.flatMap(r=>r.added)).size,researchOccurrences:runs.reduce((n,r)=>n+r.added.length,0),targetCoverage:Object.fromEntries(targets.map(id=>[id,runs.filter(r=>r.researchHits.includes(id)).length])),trainingCases:all.length,strictConverted:all.reduce((n,t)=>n+t.strictConvertedRows,0),conditionalConverted:all.length};
const out={schema:"ATLAS_FORWARD_REGIONAL_V4_37",actualGameCertified:false,normalizationComplete:false,scope:"Regional event conditional base context; physical coconut input explicitly assumed only for independent training branches; no retroactive start reward. Finite expedition materials and actual transformation rule checked. All earlier conditional assumptions retained.",inputs,rawSources,witness,targets,runs,summary};
fs.writeFileSync("tools/data/overcap-forward-regional-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
