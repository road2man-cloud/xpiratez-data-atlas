// V4.35: continue V4.34 checkpoints through GDX prison and library gates.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createTargetAcquisition} from "./atlas-overcap-forward-target-acquisition-v4.mjs";
import {createGdxLight} from "./atlas-overcap-forward-gdx-light-v4.mjs";
import {createGoalGuide} from "./atlas-overcap-forward-goal-v4.mjs";
import {createGdxBridge} from "./atlas-overcap-forward-gdx-bridge-v3.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const inputs={},read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=createHash("sha256").update(b).digest("hex");return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-herbalist-v4.json"),p=read("tools/data/overcap-forward-persuasion-sources-v3.json"),prison=read("tools/data/overcap-forward-prison-timed-v4.json"),bridgeSource=read("tools/data/overcap-forward-gdx-bridge-sources-v3.json");
assert.equal(prior.schema,"ATLAS_FORWARD_HERBALIST_V4_34");assert.equal(prison.schema,"ATLAS_FORWARD_PRISON_TIMED_V4_10");
for(const a of [...prison.prisonSource.anchors,p.purchase.anchor,...p.recipes.map(r=>r.anchor)])assert.equal(a.sha256,data.meta.source.rules.find(x=>x.file===a.file)?.sha256,"SOURCE_VERSION_MISMATCH:"+a.file);
const mf=Object.fromEntries(read("public/data/manufacture-v2-index.json").entries.map(x=>[x.id,x.fields]));
const engine=createLightResearch(data,{repeatSampleSources:["STR_DATA_DISK_B"]}),acq=createTargetAcquisition(data,engine),adapter=createGdxLight(data,engine,p,prison.prisonSource,mf),guide=createGoalGuide(data),bridge=createGdxBridge(data,engine,bridgeSource);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const targets=["STR_CAPTAINS_RANK_01","STR_CAPTAINS_RANK_02","STR_PIRATEZ_HIERARCHY","STR_GDX_002","STR_GDX_003","STR_GLAMOUR","STR_MUTANT_BLESSINGS","STR_RIBBON","STR_OLD_EARTH_VOODOO","CIVILIAN_YOUNG_UBER","STR_YOUNG_UBER_RECRUITMENT","STR_MOST_COMMON_POWER","STR_WENCH_OUTFIT","STR_SALVAGE","STR_BOOK_OF_SERMONS","STR_PERSUASION","STR_SECTOID_LEADER","STR_PSI_LAB","STR_GDX_004","STR_LOC_GDX_PRISON_DONE","STR_GDX_005","STR_SCHOOL_BOOKS","STR_TACTICS","STR_LIBRARY","STR_SCHOOLING_2"];
function bridgeOrder(s,a){
 const opt=bridge.options(s.world,s.firstRoot).find(o=>JSON.stringify(o.action)===JSON.stringify(a));assert(opt,"GDX_ORDER_UNAVAILABLE");
 const r=bridge.apply(s.world,a,s.firstRoot);
 return {world:r.world,firstRoot:s.firstRoot,steps:[...s.steps,{action:a,evidence:opt.evidence,added:[...r.world.researched].filter(k=>!s.world.researched.has(k)),conditional:true}]};
}
function plan(initial){
 let s=initial;const unresolved=[];
 const safe=(label,f)=>{try{s=f(s);}catch(e){unresolved.push({label,reason:e.message});}};
 const direct=(id,preferred=[])=>safe(id,s=>acq.direct(s,id,"research",preferred));
 const obtain=(id)=>safe(id,s=>acq.obtain(s,id,{maxActions:5}).state);
 for(const id of ["STR_CAPTAINS_RANK_01","STR_CAPTAINS_RANK_02"])safe(id,s=>adapter.rank(s,id));
 direct("STR_PIRATEZ_HIERARCHY");
 if(!active(s.world,"STR_GDX_002")){
  const o=bridge.options(s.world,s.firstRoot).find(o=>o.action.research==="STR_GDX_002");
  if(o)s=acq.settle(bridgeOrder(s,o.action));
 }
 direct("STR_MUTANT_ORIGINS");direct("STR_GDX_003");
 for(const id of ["STR_GLAMOUR","STR_MUTANT_BLESSINGS","CIVILIAN_YOUNG_UBER"])if(!active(s.world,id))obtain(id);
 for(const id of ["STR_RIBBON","STR_OLD_EARTH_VOODOO","STR_MOST_COMMON_POWER","STR_WENCH_OUTFIT","STR_SALVAGE"])direct(id);
 if(!active(s.world,"STR_BOOK_OF_SERMONS")){safe("SERMON_BOOK_EXPEDITION",s=>adapter.expedition(s,"STR_BOOK_OF_SERMONS"));direct("STR_BOOK_OF_SERMONS");}
 direct("STR_PERSUASION");direct("STR_SECTOID_LEADER",["STR_MIND_PROBE","STR_OLD_BOOKS"]);direct("STR_PSI_LAB");direct("STR_GDX_004");
 if(active(s.world,"STR_GDX_004")&&!active(s.world,"STR_LOC_GDX_PRISON_DONE"))safe("PRISON_RECOVERY",s=>adapter.advance(s,{type:"conditionalPrisonRecovery",id:prison.prisonSource.id,recover:true}));
 direct("STR_GDX_005");direct("STR_SCHOOL_BOOKS");
 for(const id of ["STR_BOW_H","STR_MELEE_SUMMARY","STR_SMGS_SUMMARY","STR_BOWS_SUMMARY","STR_PRIMITIVE_WEAPONS","STR_TACTICS","STR_LIBRARY"])direct(id);
 if(active(s.world,"STR_LIBRARY")&&!s.world.baseFunctions.has("LIB"))safe("LIB_FACILITY",s=>acq.direct(s,"STR_LIBRARY","sourceBuildFacility"));
 direct("STR_SCHOOLING_2");
 return {s,unresolved};
}
const runs=[],plans=new Map();
for(const old of prior.runs){
 const w=JSON.parse(JSON.stringify(old.checkpoint.world),revive),hash=exactStateHash(w);assert.equal(hash,old.checkpoint.worldHash);
 const member=w.soldiers.find(m=>m.id==="v433-cat");assert(member);
 let s=engine.resume(w,old.root),unresolved=[],reused=null;
 const variant=old.index%2;
 if(plans.has(variant)){
  const actions=plans.get(variant);let applied=0,stop=null;
  for(const a of actions){
   try{s=a.type.startsWith("conditional")?adapter.advance(s,a):a.type==="sourceGdxOrder"?bridgeOrder(s,a):engine.advance(s,a);applied++;}catch(e){stop=e.message;break;}
  }
  reused={planned:actions.length,applied,stop};
  if(stop){const r=plan(acq.settle(s,targets));s=r.s;unresolved=r.unresolved;}
 }else{const r=plan(s);s=r.s;unresolved=r.unresolved;plans.set(variant,s.steps.map(x=>x.action));}
 assert(!s.world.pendingFree&&!s.world.forwardDeliveries?.length);assert.equal(exactStateHash(w),hash);
 assert.deepEqual(s.world.soldiers.find(m=>m.id===member.id),member,"MEMBER_CHANGED");
 const added=[...s.world.researched].filter(k=>!w.researched.has(k)),hits=targets.filter(k=>active(s.world,k));
 const missing=targets.filter(k=>!active(s.world,k)).map(id=>({id,blockers:guide.blockers(s.world,id).filter(x=>x.depth===0)}));
 runs.push({root:old.root,index:old.index,sourceWorldHash:hash,steps:s.steps,added,hits,unresolved,reused,missing,checkpoint:{worldHash:exactStateHash(s.world),world:encode(s.world)}});
 console.log(JSON.stringify({root:old.root,index:old.index,steps:s.steps.length,added:added.length,hits,unresolved,reused,lib:s.world.baseFunctions.has("LIB")}));
}
const summary={campaigns:runs.length,edges:runs.reduce((n,r)=>n+r.steps.length,0),uniqueResearch:new Set(runs.flatMap(r=>r.added)).size,researchOccurrences:runs.reduce((n,r)=>n+r.added.length,0),targetCoverage:Object.fromEntries(targets.map(id=>[id,runs.filter(r=>r.hits.includes(id)).length])),libraries:runs.filter(r=>r.checkpoint.world.baseFunctions.$set.includes("LIB")).length};
const out={schema:"ATLAS_FORWARD_GDX_LIGHT_V4_35",actualGameCertified:false,normalizationComplete:false,scope:"Research-only continuation with source-checked expedition purchase/manufacture and GDX prison victory/document recovery. Captain score threshold is an explicit conditional scenario, not simulated score. Starting transport retained; timing, combat and economic simulation omitted. Independent replay per checkpoint.",inputs,targets,runs,summary};
fs.writeFileSync("tools/data/overcap-forward-gdx-light-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
