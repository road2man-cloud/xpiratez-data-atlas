// V4.38: independent rank-2 herbalist careers from V4.37 checkpoints.
// Research prerequisites, recruitment and transformation history are replayed;
// only mission experience, ordinary-stock inputs and omitted timing are conditional.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createTargetAcquisition} from "./atlas-overcap-forward-target-acquisition-v4.mjs";
import {createPromotionModel} from "./atlas-overcap-forward-promotion-v4.mjs";
import {searchConversionOrders} from "./atlas-overcap-forward-conversion-v4.mjs";
import {applyOriginWitnessStep} from "../public/soldiers/modern/origin-witness.js";
import {eligibleTransformation,applyTransformation,STAT_KEYS} from "../public/soldiers/modern/eligibility.js";
import {careerStats} from "./atlas-overcap-forward-clock-v4-career.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const inputs={},read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=createHash("sha256").update(b).digest("hex");return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
data.originRows=read("public/data/soldier-acquisition-progression-20261102.json").rows;
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-regional-v4.json"),rank=read("tools/data/overcap-forward-promotion-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_REGIONAL_V4_37");assert.equal(rank.schema,"ATLAS_FORWARD_PROMOTION_V4_31");
assert.equal(rank.ruleHash,data.meta.source.rules.find(x=>x.file==="Piratez.rul").sha256);
const engine=createLightResearch(data),acq=createTargetAcquisition(data,engine),promotion=createPromotionModel(data,rank.ratios);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const checkpoint=w=>({worldHash:exactStateHash(w),world:encode(w)});
function decode(c){const w=JSON.parse(JSON.stringify(c.world),revive);assert.equal(exactStateHash(w),c.worldHash);return w;}
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const HERB="STR_HERBALIST_TRAINING",CHAP="STR_CHAPLAIN_TRAINING",HONOR="STR_HONORED_WARRIOR_TRAINING",BODY="STR_SOLDIER_NEKOMIMI_H",ID="v433-cat";
const goals=["STR_SMITHING","STR_GYMNASTICS","STR_PEASANT_MILITIA",CHAP,HONOR];
const rules=Object.fromEntries([HERB,CHAP,HONOR].map(id=>[id,data.transformations.find(t=>t.id===id)]));
assert(rules[HERB].producedSoldierType===BODY&&rules[CHAP].minRank===2&&rules[HONOR].minRank===2&&rank.ratios[2]===5);
const peasant=data.profiles.find(p=>p.id==="direct:STR_SOLDIER_PEASANT");
assert(peasant.monthlyBuyLimit===null&&data.soldiers.find(s=>s.id===peasant.soldierType).allowPromotion===true);
const policy={missionExperience:true,manualPromotions:true,automaticPromotions:false};
function research(w,root){
 let s=engine.resume(w,root);
 for(const id of goals)s=acq.direct(s,id);
 assert(goals.every(k=>active(s.world,k)),"TRAINING_RESEARCH_UNREACHED");
 return s;
}
function recruitAndPromote(w){
 let next=structuredClone(w);const hires=[];
 assert.equal(next.soldiers.length,1);assert.equal(next.soldiers[0].id,ID);
 assert.throws(()=>promotion.promote(next,ID,2,policy),/NO_RANK_OPENING/);
 while(promotion.openings(next).available[2]<1){
  assert(hires.length<rank.ratios[2]);
  const action={type:"recruit",soldier:"v438-peasant-"+(hires.length+1),profile:peasant.id,band:"min"};
  const r=applyOriginWitnessStep(next,action,data);assert(r.ok,r.reason);next=r.world;hires.push(action);
 }
 assert.equal(hires.length,4);
 const before=promotion.openings(next),p=promotion.promote(next,ID,2,policy);
 assert.equal(p.member.state.rank,2);assert.equal(promotion.openings(p.world).available[2],0);
 return {world:p.world,hires,promotionSteps:p.steps,openingsBefore:before,openingsAfter:promotion.openings(p.world)};
}
function applyPath(world,path){
 const w=structuredClone(world),m=w.soldiers.find(x=>x.id===ID),steps=[];
 for(const id of path){
  const r=rules[id],before=exactStateHash(w);
  const opts={mode:"current",researched:[...w.researched],disabled:[...w.disabled],baseFunctions:[...w.baseFunctions],items:w.items,funds:w.funds,commendations:m.commendations};
  const v=eligibleTransformation(r,m.state,data,opts);assert.equal(v.kind,"eligible",JSON.stringify(v));
  m.state=applyTransformation(r,m.state,data,opts).state;
  for(const [k,n] of Object.entries(r.requiredItems||{})){assert((w.items[k]||0)>=n);w.items[k]-=n;}
  w.funds-=r.cost;assert(m.state.exactStats&&m.state.history.has(id));
  steps.push({id,beforeHash:before,afterHash:exactStateHash(w),body:m.state.soldierType,rank:m.state.rank,cost:r.cost,recoveryDays:r.recoveryTime,consumed:r.requiredItems});
 }
 return {world:w,member:m,steps};
}
function trainFrom(c,root,mode){
 const w=decode(c),sourceHash=exactStateHash(w),s=research(w,root),p=recruitAndPromote(s.world);
 const m=p.world.soldiers.find(x=>x.id===ID);
 const ids=mode==="AFTER_CONVERSION"?[CHAP,HONOR]:[HERB,CHAP,HONOR];
 const search=searchConversionOrders(data,p.world,m,ids);
 assert(search.exhaustive&&search.byBody[BODY]);
 const best=search.byBody[BODY].best;
 assert(best.path.includes(CHAP)&&best.path.includes(HONOR)&&(!best.assumptions.length));
 assert(mode==="AFTER_CONVERSION"||best.path.includes(HERB));
 const final=applyPath(p.world,best.path),stats=careerStats(final.member,data);
 assert.deepEqual(stats,best.stats);
 assert.equal(final.member.state.rank,2);assert.equal(final.member.state.soldierType,BODY);
 assert.equal(exactStateHash(w),sourceHash);
 // Conversion is one-shot; a replayed result cannot acquire either bonus again.
 assert(final.member.state.history.has(CHAP)&&final.member.state.history.has(HONOR)&&final.member.state.history.has(HERB));
 return {mode,sourceWorldHash:sourceHash,researchSteps:s.steps,hires:p.hires,promotionSteps:p.promotionSteps,openingsBefore:p.openingsBefore,openingsAfter:p.openingsAfter,search,best,replay:final.steps,checkpoint:checkpoint(final.world)};
}
const runs=[];
for(const old of prior.runs){
 const source=decode(old.researchCheckpoint),s=research(source,old.root);
 assert.equal(exactStateHash(source),old.researchCheckpoint.worldHash);
 const training=[];
 for(const t of old.training){
  const after=trainFrom(t.checkpoint,old.root,"AFTER_CONVERSION"),joint=trainFrom(t.prepared,old.root,"JOINT_ORDER");
  // Rank promotion and conversion may not be commutative numerically.
  const compare={afterScore:after.best.score,jointScore:joint.best.score,delta:joint.best.score-after.best.score,afterMana:after.best.stats.effective.mana,jointMana:joint.best.stats.effective.mana,afterPath:[HERB,...after.best.path],jointPath:joint.best.path};
  training.push({birth:t.birth,sourceScope:t.scope,inheritedMaterialAssumptions:t.materialAssumptions,after,joint,compare});
 }
 runs.push({root:old.root,index:old.index,sourceWorldHash:old.researchCheckpoint.worldHash,steps:s.steps,added:[...s.world.researched].filter(k=>!source.researched.has(k)),hits:goals.filter(k=>active(s.world,k)),researchCheckpoint:checkpoint(s.world),training});
 console.log(JSON.stringify({root:old.root,index:old.index,research:goals.length,added:runs.at(-1).added.length,training:training.map(t=>({birth:t.birth,...t.compare,afterNodes:t.after.search.nodes,jointNodes:t.joint.search.nodes,excess:t.joint.best.effectiveExcess}))}));
}
const all=runs.flatMap(r=>r.training),summary={campaigns:runs.length,researchCoverage:Object.fromEntries(goals.map(id=>[id,runs.filter(r=>r.hits.includes(id)).length])),uniqueResearch:new Set(runs.flatMap(r=>r.added)).size,researchOccurrences:runs.reduce((n,r)=>n+r.added.length,0),birthCases:all.length,careerBranches:all.length*2,betterJointOrders:all.filter(t=>t.compare.delta>0).length,trainingNodes:all.reduce((n,t)=>n+t.after.search.nodes+t.joint.search.nodes,0)};
const out={schema:"ATLAS_FORWARD_HERBALIST_CAREER_V4_38",actualGameCertified:false,normalizationComplete:false,scope:"Rank-two training branches inherit V4.37 regional and physical coconut assumptions; conditional recruitment and mission experience, no hourly simulation or combat stat growth. All research, rank openings, transformation materials and histories rechecked. Independent branches are not simultaneous recruits.",inputs,goals,policy,summary,runs};
fs.writeFileSync("tools/data/overcap-forward-herbalist-career-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
