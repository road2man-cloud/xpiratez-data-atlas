import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createGoalGuide} from "./atlas-overcap-forward-goal-v4.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
import {applyOriginWitnessStep} from "../public/soldiers/modern/origin-witness.js";
import {selectedBirth} from "./atlas-overcap-forward-training-optimizer-v4.mjs";
const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p,"utf8"):execFileSync("git",["show","HEAD:"+p],{encoding:"utf8",maxBuffer:80*1024*1024}));
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
data.originRows=read("public/data/soldier-acquisition-progression-20261102.json").rows;
const forkFile="tools/data/overcap-forward-gdx-orders-v4.json",lateFile="tools/data/overcap-forward-training-optimizer-v4.json";
const fork=read(forkFile),late=read(lateFile);
assert.equal(fork.schema,"ATLAS_FORWARD_GDX_ORDERS_V4_8");assert.equal(late.schema,"ATLAS_FORWARD_TRAINING_OPTIMIZER_V4_26");
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const engine=createLightResearch(data),guide=createGoalGuide(data);
const goal="STR_SCHOOL_OF_HARD_KNOCKS",male="STR_WE_NEED_MALE_TOUCH_PREQ",lateBlockers=[],runs=[];
function resume(old){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);
 return engine.resume(s.world,old.root);
}
for(const old of late.runs){
 const s=resume(old);
 lateBlockers.push({root:old.root,sourceWorldHash:old.checkpoint.worldHash,goal,ideologyDisabled:s.world.disabled.has(male),blockers:guide.blockers(s.world,goal).filter(b=>b.depth<=2)});
}
for(const [index,old] of fork.runs.entries()){
 const s=resume(old);assert(!s.world.disabled.has(male)&&s.world.researched.has("STR_DIVERGING_PATHS"));
 const r=guide.search(engine,s,goal,{maxExpanded:12,beam:2}),w=r.state.world;
 const training=[];
 if(r.status==="REACHED"){
  const profile="direct:STR_SOLDIER_SLAVE",p=data.profiles.find(p=>p.id===profile);
  const recruit={type:"recruit",soldier:"v429-slave",profile,band:"min"};
  const hire=applyOriginWitnessStep(w,recruit,data);assert(hire.ok,hire.reason);
  const min=hire.world.soldiers.find(m=>m.id===recruit.soldier),max=selectedBirth(data,profile,p.initialStatsBeforeTraits.max);
  const trainState=engine.resume(hire.world,old.root);
  for(const [birth,member] of [["MIN",min],["MAX",max]]){
   const search=engine.train(trainState,member,[goal]);
   assert(search.exhaustive&&search.best.path.includes(goal),"HARD_KNOCKS_NOT_REACHED:"+birth);
   training.push({profile,birth,recruit,conditionalBirth:true,initialStats:member.state.initialStats,baseline:search.baseline,best:search.best,gain:search.best.score-search.baseline.score});
  }
 }
 runs.push({root:old.root,index,sourceWorldHash:old.checkpoint.worldHash,status:r.status,expanded:r.expanded,generated:r.generated,omitted:r.omitted,errors:r.errors,blockers:r.blockers,training,steps:r.state.steps,added:[...w.researched].filter(id=>!s.world.researched.has(id)),disabled:[...w.disabled].filter(id=>!s.world.disabled.has(id)),checkpoint:{worldHash:exactStateHash(w),world:encode(w)}});
 console.log(JSON.stringify({root:old.root,index,status:r.status,steps:r.state.steps.map(x=>x.action),expanded:r.expanded,errors:r.errors.length}));
}
const out={schema:"ATLAS_FORWARD_GOAL_V4_29",actualGameCertified:false,normalizationComplete:false,scope:"Bounded goal-directed forward witnesses from V4.8 pre-ideology checkpoints. Reverse hints only; all transitions revalidated by V3. No forced research, no alteration of V4.26.",sources:[forkFile,lateFile],goal,lateBlockers,runs,summary:{runs:runs.length,reached:runs.filter(r=>r.status==="REACHED").length,expanded:runs.reduce((s,r)=>s+r.expanded,0),generated:runs.reduce((s,r)=>s+r.generated,0),trainingCases:runs.reduce((s,r)=>s+r.training.length,0)}};
fs.writeFileSync("tools/data/overcap-forward-goal-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(out.summary));
