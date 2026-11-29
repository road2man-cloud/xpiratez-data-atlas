// V4.40: short source-backed firearms research branch and rank-3 herbalist training.
// No exhaustive weapon collection, monthly economy or combat simulation.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createTargetAcquisition} from "./atlas-overcap-forward-target-acquisition-v4.mjs";
import {eventScriptVerdict} from "../public/soldiers/modern/event-chronology.js";
import {eligibleTransformation,applyTransformation} from "../public/soldiers/modern/eligibility.js";
import {summarizeCareer} from "./atlas-overcap-forward-repeat-v4.mjs";
import {careerStats} from "./atlas-overcap-forward-clock-v4-career.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex"),inputs={};
const read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=sha(b);return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-nepotism-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_NEPOTISM_V4_39");
const mf=Object.fromEntries(read("public/data/manufacture-v2-index.json").entries.map(x=>[x.id,x.fields]));
const itemIds=new Set(read("public/data/items-v2-index.json").items.map(i=>i.id));
const rawDir=process.env.XPZ_RULES_DIR||"C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset",rawSources={};
function raw(file){const b=fs.readFileSync(rawDir+"/"+file);rawSources[file]=sha(b);assert.equal(rawSources[file],data.meta.source.rules.find(x=>x.file===file)?.sha256);return b.toString("utf8").replace(/\r/g,"");}
const main=raw("Piratez.rul"),events=raw("Piratez_Events.rul"),transformations=raw("Piratez_Transformations.rul");
function block(s,tag,id,check=()=>true){
 const matches=s.split(/\n(?=  - (?:name|type): )/).filter(x=>x.startsWith("  - "+tag+": "+id+"\n")&&check(x));assert.equal(matches.length,1,"SOURCE_BLOCK:"+id);return matches[0];
}
const EVENT="STR_JACKDUMB_PIRATEZ",SCRIPT="STR_CAPTAIN_JACKDUMB_EVENTS_1",BOX="STR_LOOTBOX_PREPPER",OPEN="STR_LOOTBOX_PREPPER_EX",MAG="STR_GUNS_N_AMMO",AK="STR_RIFLE_AK",PISTOLS="STR_PISTOLS_SUMMARY",RIFLES="STR_RIFLES_SUMMARY",TRAIN="STR_BASIC_FIREARMS_TRAINING",ID="v433-cat";
const eb=block(events,"name",EVENT),sb=block(events,"type",SCRIPT),mb=block(main,"name",OPEN),tb=block(transformations,"name",TRAIN);
const pool=eb.match(/^    randomItemList: \[([^\]]+)\]$/m)[1].split(",").map(x=>x.trim());
const fixed=eb.match(/^    everyItemList: \[([^\]]+)\]$/m)[1].split(",").map(x=>x.trim());
assert.deepEqual(fixed,["STR_JOURNEY_NOTES"]);assert.equal(pool.length,20);assert.equal(pool.filter(x=>x===BOX).length,3);
assert.deepEqual([...eb.matchAll(/^    (\w+):/gm)].map(x=>x[1]).sort(),["background","description","everyItemList","funds","randomItemList","timer","timerRandom"].sort());
const weights=Object.fromEntries([...sb.matchAll(/^        (STR_\w+): (\d+)$/gm)].map(x=>[x[1],Number(x[2])]));
const totalWeight=Object.values(weights).reduce((a,b)=>a+b,0);
assert.deepEqual([...sb.matchAll(/^    (\w+):/gm)].map(x=>x[1]).sort(),["eventWeights","executionOdds","researchTriggers"].sort());
assert.deepEqual([...sb.matchAll(/^       (STR_\w+): (true|false)$/gm)].map(x=>[x[1],x[2]]),[["STR_CAPTAIN_JACKDUMB","true"]]);
assert(weights[EVENT]===100&&sb.includes("executionOdds: 20")&&sb.includes("      0:"));
assert(data.itemSupply[BOX].eventGrants.some(e=>e.event===EVENT&&e.scriptIds.includes(SCRIPT)));
const script={script:SCRIPT,eventId:EVENT,mode:"weighted",firstMonth:0,lastMonth:null,executionOdds:20,researchPositive:["STR_CAPTAIN_JACKDUMB"],researchNegative:[],monthWeights:[{month:0,weight:weights[EVENT],totalWeight}],otherConditions:{}};
const recipe=mf[OPEN];
assert.deepEqual(recipe.requires,[BOX]);assert.deepEqual(recipe.requiredItems,{[BOX]:1});assert.deepEqual(recipe.producedItems,{STR_SCRAP_METAL:1});
assert(!recipe.transferTimes&&!recipe.requiredCrafts&&!recipe.producedCraft&&!recipe.spawnedPersonType&&!recipe.refNode);
assert.equal(recipe.time,5);assert.equal(recipe.cost,0);
const rawOutcomes=[...mb.matchAll(/^      - \[(\d+), \{([^}]+)\}\]$/gm)].map(m=>[Number(m[1]),Object.fromEntries(m[2].split(",").map(p=>p.trim().split(":").map((v,i)=>i===1?Number(v.trim()):v.trim())))]);
assert.deepEqual(rawOutcomes,recipe.randomProducedItems);
const oi=rawOutcomes.findIndex(x=>x[1][MAG]===1&&x[1][AK]>0);
assert(oi>=0);const [ow,outputs]=rawOutcomes[oi],outcomeWeight=rawOutcomes.reduce((n,x)=>n+x[0],0);
for(const k of [...fixed,BOX,...Object.keys(outputs),...Object.keys(recipe.producedItems)])assert(itemIds.has(k),"UNKNOWN_ITEM:"+k);
const rr=data.researchRules;
assert(rr[MAG].unlocks.includes(PISTOLS)&&rr[MAG].getOneFree.includes(AK)&&rr[AK].unlocks.includes(RIFLES));
assert(rr[TRAIN].dependencies.includes(PISTOLS)&&rr[TRAIN].dependencies.includes(RIFLES));
const tr=data.transformations.find(x=>x.id===TRAIN);
assert(tb.includes("cost: "+tr.cost)&&tb.includes("recoveryTime: "+tr.recoveryTime));
assert(tr.forbiddenPreviousTransformations.includes(TRAIN)&&tr.allowedSoldierTypes.includes("STR_SOLDIER_NEKOMIMI_H"));
const engine=createLightResearch(data),acq=createTargetAcquisition(data,engine);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const checkpoint=w=>({worldHash:exactStateHash(w),world:encode(w)});
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k),qty=(w,k)=>Number(w.items[k]||0);
function record(s,w,action,evidence){assert(!s.world.pendingFree&&!s.world.forwardDeliveries?.length);return {world:w,firstRoot:s.firstRoot,steps:[...s.steps,{action,evidence,conditional:true,added:[],beforeHash:exactStateHash(s.world),afterHash:exactStateHash(w)}]};}
function event(s){
 const w=s.world,v=eventScriptVerdict(script,w,{mode:"current"});
 assert(v.kind!=="blocked"&&!v.unknown.length&&!v.pending.some(x=>x.includes("카운터")),JSON.stringify(v));
 assert(!w.generatedEvents[EVENT],"ALREADY_USED_EVENT");
 const n=structuredClone(w);n.generatedEvents[EVENT]=1;
 for(const k of [...fixed,BOX])n.items[k]=qty(n,k)+1;
 n.forwardEventFunds=Number(n.forwardEventFunds||0)+Number(eb.match(/^    funds: (-?\d+)$/m)[1]);
 return record(s,n,{type:"conditionalWeightedBoxEvent",event:EVENT,script:SCRIPT,item:BOX},{kind:"RAW_EVENT_WEIGHTED_REWARD",requires:script.researchPositive,executionOdds:20,eventWeight:v.weight,totalWeight:v.totalWeight,selectedPoolCount:3,poolCount:pool.length,fixed,assumeOutcome:true,timingOmitted:true});
}
function open(s){
 const w=s.world;assert(recipe.requires.every(k=>active(w,k))&&(recipe.requiresBaseFunc||[]).every(k=>w.baseFunctions.has(k)));
 const n=structuredClone(w);
 for(const [k,count] of Object.entries(recipe.requiredItems)){assert(qty(n,k)>=count);n.items[k]=qty(n,k)-count;}
 for(const group of [recipe.producedItems,outputs])for(const [k,count] of Object.entries(group))n.items[k]=qty(n,k)+count;
 return record(s,n,{type:"conditionalWeightedExtraction",id:OPEN,outcome:oi},{kind:"RAW_RECIPE_WEIGHTED_OUTPUT",requires:recipe.requires,inputs:recipe.requiredItems,fixed:recipe.producedItems,random:outputs,weight:ow,totalWeight:outcomeWeight,assumeOutcome:true,timingOmitted:true});
}
const goals=[BOX,MAG,AK,PISTOLS,RIFLES,TRAIN];
function research(w,root){
 let s=engine.resume(w,root);
 if(active(s.world,TRAIN))return s;
 if(!qty(s.world,BOX)&&!active(s.world,MAG))s=event(s);
 s=acq.direct(s,BOX);
 if(!qty(s.world,MAG)&&!active(s.world,MAG))s=open(s);
 s=acq.direct(s,MAG,"research",[AK]);
 // A legal magazine reward can already provide AK; otherwise research its
 // recovered sample. Each summary can use an explicit unlock, not an all-item shortcut.
 s=acq.direct(s,AK);s=acq.direct(s,PISTOLS);s=acq.direct(s,RIFLES);s=acq.direct(s,TRAIN);
 return s;
}
const runs=[];
for(const old of prior.runs){
 const training=[];
 for(const t of old.training){
  const source=t.checkpoint,w=JSON.parse(JSON.stringify(source.world),revive),hash=exactStateHash(w);assert.equal(hash,source.worldHash);
  const member=w.soldiers.find(m=>m.id===ID),baseline=summarizeCareer(member,data);assert.equal(baseline.stats.effective.psiSkill,0);
  assert.equal(careerStats(member,data).effective.psiSkill,0,"SHARED_PSI_GUARD_MISSING");
  const s=research(w,old.root),reached=active(s.world,TRAIN);
  const researchCheckpoint=checkpoint(s.world),missing=goals.filter(k=>!active(s.world,k));
  let result=null;
  if(reached){
   const n=structuredClone(s.world),m=n.soldiers.find(m=>m.id===ID);
   const opts={mode:"current",researched:[...n.researched],disabled:[...n.disabled],baseFunctions:[...n.baseFunctions],items:n.items,funds:n.funds,commendations:m.commendations};
   const v=eligibleTransformation(tr,m.state,data,opts);assert.equal(v.kind,"eligible",JSON.stringify(v));
   m.state=applyTransformation(tr,m.state,data,opts).state;
   assert(m.state.exactStats&&m.state.history.has(TRAIN)&&m.state.rank===3);
   for(const [k,count] of Object.entries(tr.requiredItems||{})){assert(qty(n,k)>=count);n.items[k]-=count;}n.funds-=tr.cost;
   const stats=summarizeCareer(m,data);
   assert.equal(stats.stats.effective.psiSkill,0);
   assert.equal(eligibleTransformation(tr,m.state,data,opts).kind,"blocked","REPEATED_BASIC_TRAINING");
   result={...stats,delta:stats.score-baseline.score,manaDelta:stats.mana-baseline.mana,training:{id:TRAIN,cost:tr.cost,recoveryDays:tr.recoveryTime,consumed:tr.requiredItems},checkpoint:checkpoint(n)};
  }
  assert.equal(exactStateHash(w),hash,"PARENT_CHANGED");
  const added=[...s.world.researched].filter(k=>!w.researched.has(k));
  const coverage=[PISTOLS,RIFLES].map(id=>({id,missingDependencyCount:rr[id].dependencies.filter(k=>!active(s.world,k)).length,unlockWitness:s.steps.find(x=>x.action.id===id)?.evidence||null}));
  training.push({birth:t.birth,sourceWorldHash:hash,inheritedMaterialAssumptions:t.inheritedMaterialAssumptions,baseline,steps:s.steps,added,coverage,reached,missing,researchCheckpoint,result});
  console.log(JSON.stringify({root:old.root,birth:t.birth,reached,added:added.length,steps:s.steps.length,coverage,score:result?.score,delta:result?.delta,mana:result?.mana,excess:result?.effectiveExcess,missing}));
 }
 runs.push({root:old.root,index:old.index,training,blockedReason:training.length?null:"NO_RANK3_HERBALIST_CHECKPOINT"});
}
const all=runs.flatMap(r=>r.training),summary={campaigns:runs.length,eligibleCampaigns:runs.filter(r=>r.training.length).length,cases:all.length,reached:all.filter(t=>t.reached).length,trained:all.filter(t=>t.result).length,edges:all.reduce((n,t)=>n+t.steps.length,0),researchOccurrences:all.reduce((n,t)=>n+t.added.length,0),uniqueResearch:new Set(all.flatMap(t=>t.added)).size};
const out={schema:"ATLAS_FORWARD_HERBALIST_FIREARMS_V4_40",actualGameCertified:false,normalizationComplete:false,scope:"Conditional weighted in-game event and indexed extraction with raw rule anchors; current research and training gates checked. Existing rank-3 and regional/material assumptions inherited. No historical outputs overwritten. No complete weapons collection or native gameplay certification.",inputs,rawSources,anchors:{event:sha(eb),script:sha(sb),manufacture:sha(mb),training:sha(tb)},script,goals,runs,summary};
fs.writeFileSync("tools/data/overcap-forward-herbalist-firearms-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
