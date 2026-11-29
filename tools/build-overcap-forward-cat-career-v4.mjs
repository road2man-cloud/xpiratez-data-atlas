// V4.33: resumable, source-checked cat career campaign prefixes.
// Each committed edge is generated from the current world. No forced flags.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createGoalGuide} from "./atlas-overcap-forward-goal-v4.mjs";
import {applyOriginWitnessStep} from "../public/soldiers/modern/origin-witness.js";
import {selectedBirth} from "./atlas-overcap-forward-training-optimizer-v4.mjs";
import {searchConversionOrders} from "./atlas-overcap-forward-conversion-v4.mjs";
import {createOrdinaryStock} from "./atlas-overcap-ordinary-stock-v4.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const inputs={},read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=createHash("sha256").update(b).digest("hex");return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
data.originRows=read("public/data/soldier-acquisition-progression-20261102.json").rows;
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-conversion-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_CONVERSION_V4_32");
const mf=Object.fromEntries(read("public/data/manufacture-v2-index.json").entries.map(x=>[x.id,x.fields]));
const stock=createOrdinaryStock(data,mf),engine=createLightResearch(data),guide=createGoalGuide(data);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const goals=["STR_SOLDIER_TYPE_NEKOMIMI","STR_NEKOMIMI_NETWORK","STR_PEREGRINES","STR_CATGIRL_VICTIM","STR_SOCIALIZING","STR_CONTACT_NEKOMIMI","STR_CATGIRL_RECRUITMENT","STR_LIBRARY","STR_PHARMACOLOGY","STR_SECFLOWER","STR_SHROOM_BROWN","STR_MEDI_KIT","STR_HERBALIST_TRAINING"];
const HERB="STR_HERBALIST_TRAINING",profile="direct:STR_SOLDIER_NEKOMIMI";
const limit=Number(process.env.XPZ_CAT_SEARCH_BUDGET||12);assert(Number.isSafeInteger(limit)&&limit>=1&&limit<=120);
const runs=[];let proposed=null;
function settle(s,preferred=[]){
 for(let i=0;i<30;i++){
  const w=s.world;if(!w.pendingFree&&!w.forwardDeliveries?.length)return s;
  const opts=engine.options(s).choices;
  assert(opts.length,"PENDING_ACTION_UNRESOLVED");
  const chosen=opts.find(o=>preferred.includes(o.action.research))||opts.find(o=>goals.includes(o.action.research))||opts[0];
  s=engine.advance(s,chosen.action);
 }
 throw Error("PENDING_ACTION_LIMIT");
}
function direct(s,type,id){
 const q=engine.options(s).choices.find(o=>o.action.type===type&&o.action.id===id);
 return q?settle(engine.advance(s,q.action)):s;
}
function prefix(s){
 for(const id of ["STR_SOLDIER_TYPE_NEKOMIMI","STR_NEKOMIMI_NETWORK","STR_PEREGRINES"])if(!active(s.world,id))s=direct(s,"research",id);
 if(!s.world.baseFunctions.has("CULT"))s=direct(s,"sourceBuildFacility","STR_MESS_HALL");
 if(!active(s.world,"STR_CATGIRL_VICTIM")){
  if(!(s.world.items.STR_CATGIRL_VICTIM>0)){
   const q=engine.options(s).choices.find(o=>o.action.type==="sourceEventItems"&&o.action.event==="STR_KNOCK_KNOCK_CATGIRL");
   if(q)s=settle(engine.advance(s,q.action));
  }
  s=direct(s,"research","STR_CATGIRL_VICTIM");
 }
 return s;
}
function replay(s,steps){
 let count=0;for(const step of steps){
  try{s=engine.advance(s,step.action);count++;}catch(e){return {s: settle(s),count,reason:e.message};}
 }return {s:settle(s),count,reason:null};
}
function findNext(s){
 const agendas=[];
 // Target intermediate prerequisites in a short, reusable forward budget.
 for(const goal of ["STR_SOCIALIZING","STR_LIBRARY"]){
  if(active(s.world,goal))continue;
  const old=s.steps.length,r=guide.search(engine,s,goal,{maxExpanded:limit,beam:2});
  s=settle(r.state);
  agendas.push({goal,status:r.status,expanded:r.expanded,generated:r.generated,omitted:r.omitted,newSteps:s.steps.length-old,errors:r.errors,blockers:r.blockers.filter(x=>x.depth<=2)});
 }
 for(const goal of goals)if(!active(s.world,goal))s=direct(s,"research",goal);
 return {s,agendas};
}
for(const old of prior.catRuns){
 const world=JSON.parse(JSON.stringify(old.checkpoint.world),revive),hash=exactStateHash(world);
 assert.equal(hash,old.checkpoint.worldHash);assert(active(world,"STR_CAT_PATH"));
 let s=prefix(engine.resume(world,old.root)),agendas=[],reused=null;
 const prefixLength=s.steps.length;
 if(proposed===null){
  const r=findNext(s);s=r.s;agendas=r.agendas;proposed=s.steps.slice(prefixLength);
 }else{
  const r=replay(s,proposed);s=r.s;reused={planned:proposed.length,applied:r.count,stopped:r.reason};
  // Reuse only legal transitions; no forced completion after a divergence.
  for(const goal of goals)if(!active(s.world,goal))s=direct(s,"research",goal);
 }
 // Explicitly target the final socializing prerequisite via a documented
 // free-research alternative; do not assume a bottle into research inventory.
 if(!active(s.world,"STR_VODKA")){
  const src="STR_WANDERER_VICTIM";
  if(!active(s.world,src)&&!(s.world.items[src]>0)){
   const q=engine.options(s).choices.find(o=>o.action.type==="sourceEventItems"&&o.action.event==="STR_KNOCK_KNOCK_WANDERER");
   if(q)s=settle(engine.advance(s,q.action));
  }
  const q=engine.options(s).choices.find(o=>o.action.type==="research"&&o.action.id===src);
  if(q)s=settle(engine.advance(s,q.action),["STR_VODKA"]);
 }
 for(const goal of ["STR_SOCIALIZING","STR_CONTACT_NEKOMIMI","STR_CATGIRL_RECRUITMENT"])if(!active(s.world,goal))s=direct(s,"research",goal);
 const w=s.world,training=[],hireStatus={status:"OPEN",missingResearch:data.profiles.find(p=>p.id===profile).requires.filter(k=>!active(w,k))};
 if(!hireStatus.missingResearch.length){
  const action={type:"recruit",soldier:"v433-cat",profile,band:"min"};
  const hire=applyOriginWitnessStep(w,action,data);
  if(hire.ok){
   const min=hire.world.soldiers.find(m=>m.id==="v433-cat"),p=data.profiles.find(p=>p.id===profile),max=selectedBirth(data,profile,p.initialStatsBeforeTraits.max);
   hireStatus.status="REACHED_CONDITIONAL_BIRTH";hireStatus.profile=profile;
   hireStatus.action=action;hireStatus.parentWorldHash=exactStateHash(w);
   hireStatus.checkpoint={worldHash:exactStateHash(hire.world),world:encode(hire.world)};
   hireStatus.assumptions=["One direct hire within monthly limit; transfer wait omitted.","MIN/MAX birth vectors are independent conditional birth outcomes."];
   max.id=min.id;
   const ids=[HERB,"STR_CHAPLAIN_TRAINING","STR_BASIC_FIREARMS_TRAINING"];
   const prepared=stock.prepare(hire.world,ids);
   for(const [birth,member] of [["MIN",min],["MAX",max]]){
    const current=searchConversionOrders(data,prepared.world,member,ids);
    const hypothetical=searchConversionOrders(data,prepared.world,member,ids,{conditionalRule:HERB});
    training.push({birth,current,conditional: hypothetical,supply:prepared.grants});
   }
  }else hireStatus.reason=hire.reason;
 }
 assert.equal(exactStateHash(world),hash,"SOURCE_WORLD_MUTATED");
 const hits=goals.filter(k=>active(w,k)),added=[...w.researched].filter(k=>!world.researched.has(k));
 runs.push({root:old.root,index:old.index,sourceWorldHash:hash,steps:s.steps,added,hits,reused,agendas,hireStatus,training,remaining:goals.filter(k=>!active(w,k)).map(goal=>({goal,blockers:guide.blockers(w,goal).filter(b=>b.depth===0)})),checkpoint:{worldHash:exactStateHash(w),world:encode(w)}});
 console.log(JSON.stringify({root:old.root,index:old.index,steps:s.steps.length,added:added.length,hits,hire:hireStatus.status,reused,agendas:agendas.map(a=>({goal:a.goal,status:a.status,newSteps:a.newSteps}))}));
}
const summary={campaigns:runs.length,catType:runs.filter(r=>r.hits.includes("STR_SOLDIER_TYPE_NEKOMIMI")).length,network:runs.filter(r=>r.hits.includes("STR_NEKOMIMI_NETWORK")).length,victim:runs.filter(r=>r.hits.includes("STR_CATGIRL_VICTIM")).length,hired:runs.filter(r=>r.hireStatus.status==="REACHED_CONDITIONAL_BIRTH").length,herbalistResearch:runs.filter(r=>r.hits.includes(HERB)).length,addedResearchOccurrences:runs.reduce((n,r)=>n+r.added.length,0),uniqueAddedResearch:new Set(runs.flatMap(r=>r.added)).size,edges:runs.reduce((n,r)=>n+r.steps.length,0)};
const out={schema:"ATLAS_FORWARD_CAT_CAREER_V4_33",actualGameCertified:false,normalizationComplete:false,scope:"Forward replay from V4.32 cat checkpoints; bounded pilot agenda reused only when currently available. Conditional event outcomes retain their evidence; future numeric conversions kept separate. No economic or hourly simulation.",inputs,goals,searchBudget:limit,runs,summary};
fs.writeFileSync("tools/data/overcap-forward-cat-career-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
