// V4.36: reusable alchemy and pharmacology research witnesses.
// All samples come from indexed supply or the V4.35 expedition adapter.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createTargetAcquisition} from "./atlas-overcap-forward-target-acquisition-v4.mjs";
import {createGdxLight} from "./atlas-overcap-forward-gdx-light-v4.mjs";
import {createGoalGuide} from "./atlas-overcap-forward-goal-v4.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const inputs={},read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=createHash("sha256").update(b).digest("hex");return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-gdx-light-v4.json"),p=read("tools/data/overcap-forward-persuasion-sources-v3.json"),prison=read("tools/data/overcap-forward-prison-timed-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_GDX_LIGHT_V4_35");
const mf=Object.fromEntries(read("public/data/manufacture-v2-index.json").entries.map(x=>[x.id,x.fields]));
for(const a of [p.purchase.anchor,...p.recipes.map(r=>r.anchor)])assert.equal(a.sha256,data.meta.source.rules.find(x=>x.file===a.file)?.sha256);
const engine=createLightResearch(data,{repeatSampleSources:["STR_DATA_DISK_B"]}),acq=createTargetAcquisition(data,engine),adapter=createGdxLight(data,engine,p,prison.prisonSource,mf),guide=createGoalGuide(data);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),qty=(w,id)=>Number(w.items[id]||0);
const goals=["STR_SKINNING","STR_MUTANT_EGG","STR_MEGASCORPION_POISON","STR_CUISINE","STR_POISONED_WEAPONS","STR_APPLE","STR_BIG_BONE","STR_MONSTER_EYE","STR_ORE","STR_SILVER_BAR","STR_SHROOM_RED","STR_ALCHEMY","STR_WINE","STR_PHARMACOLOGY","STR_COCONUT","STR_MEDI_KIT","STR_HERBALIST_TRAINING"];
const wanderer="STR_WANDERER_VICTIM",debrief="STR_EXPEDITION_DEBRIEF",expedition="STR_EXPEDITION_RESEARCH";
const recipe=p.recipes.find(r=>r.id===debrief),wandererOutcome=recipe.outcomes.findIndex(o=>o.items[wanderer]>0);
assert(wandererOutcome>=0);
function plan(initial){
 let s=initial;const unresolved=[];
 const safe=(label,fn)=>{try{s=fn(s);}catch(e){unresolved.push({label,reason:e.message});}};
 const direct=(id)=>safe(id,s=>acq.direct(s,id));
 function obtain(id){
  if(active(s.world,id))return;
  safe(id,s=>acq.obtain(s,id,{maxActions:5,sourceOrder:[wanderer,"STR_DATA_DISK_B","STR_SOCIALIZING","STR_CIVILIAN_TRIBAL"]}).state);
 }
 function sample(id){
  if(active(s.world,id))return;
  obtain(id);
  if(active(s.world,id))return;
  safe(id+" expedition",s=>adapter.expedition(s,id));direct(id);
 }
 function interrogate(id){
  if(active(s.world,id))return;
  obtain(id);if(active(s.world,id))return;
  if(!qty(s.world,wanderer)){
   if(!qty(s.world,expedition))safe("expedition purchase",s=>adapter.advance(s,{type:"conditionalExpeditionPurchase",id:expedition,count:1}));
   safe("expedition rescue",s=>adapter.advance(s,{type:"conditionalExpeditionManufacture",id:debrief,outcome:wandererOutcome}));
  }
  const rule=data.researchRules[wanderer];
  assert(rule.getOneFree.includes(id));
  if(qty(s.world,wanderer))safe(id+" reward",s=>acq.direct(s,wanderer,active(s.world,wanderer)?"repeatResearch":"research",[id]));
 }
 direct("STR_SKINNING");
 for(const id of ["STR_MUTANT_EGG","STR_MEGASCORPION_POISON","STR_MONSTER_EYE"])interrogate(id);
 direct("STR_CUISINE");direct("STR_POISONED_WEAPONS");
 for(const id of ["STR_APPLE","STR_BIG_BONE","STR_ORE","STR_SILVER_BAR","STR_SHROOM_RED"])sample(id);
 direct("STR_ALCHEMY");direct("STR_WINE");direct("STR_PHARMACOLOGY");
 obtain("STR_COCONUT");direct("STR_MEDI_KIT");direct("STR_HERBALIST_TRAINING");
 return {s,unresolved};
}
const plans=new Map(),runs=[];
for(const old of prior.runs){
 const w=JSON.parse(JSON.stringify(old.checkpoint.world),revive),hash=exactStateHash(w);assert.equal(hash,old.checkpoint.worldHash);
 const member=w.soldiers.find(m=>m.id==="v433-cat");assert(member);
 let s=engine.resume(w,old.root),unresolved=[],reused=null;
 const variant=old.index%2;
 if(plans.has(variant)){
  const actions=plans.get(variant);let applied=0,stop=null;
  for(const a of actions){try{s=a.type.startsWith("conditional")?adapter.advance(s,a):engine.advance(s,a);applied++;}catch(e){stop=e.message;break;}}
  reused={planned:actions.length,applied,stop};
  if(stop){const r=plan(acq.settle(s,goals));s=r.s;unresolved=r.unresolved;}
 }else{const r=plan(s);s=r.s;unresolved=r.unresolved;plans.set(variant,s.steps.map(x=>x.action));}
 assert(!s.world.pendingFree&&!s.world.forwardDeliveries?.length);assert.equal(exactStateHash(w),hash);assert.deepEqual(s.world.soldiers.find(m=>m.id===member.id),member);
 const added=[...s.world.researched].filter(k=>!w.researched.has(k)),hits=goals.filter(k=>active(s.world,k));
 const gaps=goals.filter(k=>!active(s.world,k)).map(id=>({id,blockers:guide.blockers(s.world,id).filter(x=>x.depth===0),eventSources:(data.eventResearchSources[id]||[]).map(e=>({event:e.event,scripts:e.scripts.map(x=>({script:x.script,positive:x.researchPositive,negative:x.researchNegative,regions:x.regionPositive,countries:x.countryNegative,other:x.otherConditions}))}))}));
 runs.push({root:old.root,index:old.index,sourceWorldHash:hash,steps:s.steps,added,hits,unresolved,reused,gaps,checkpoint:{worldHash:exactStateHash(s.world),world:encode(s.world)}});
 console.log(JSON.stringify({root:old.root,index:old.index,steps:s.steps.length,added:added.length,hits,unresolved,reused}));
}
const summary={campaigns:runs.length,edges:runs.reduce((n,r)=>n+r.steps.length,0),uniqueResearch:new Set(runs.flatMap(r=>r.added)).size,researchOccurrences:runs.reduce((n,r)=>n+r.added.length,0),targetCoverage:Object.fromEntries(goals.map(id=>[id,runs.filter(r=>r.hits.includes(id)).length]))};
const out={schema:"ATLAS_FORWARD_ALCHEMY_V4_36",actualGameCertified:false,normalizationComplete:false,scope:"Forward research-only continuation. Explicit expedition purchase, weighted loot and captive free reward selection; all recipe inputs consumed. No forced research, geography, or stock. Prior conditional assumptions retained.",inputs,goals,runs,summary};
fs.writeFileSync("tools/data/overcap-forward-alchemy-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
