// V4.34: medical and herbal research continuation from V4.33 hire states.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createGoalGuide} from "./atlas-overcap-forward-goal-v4.mjs";
import {createTargetAcquisition} from "./atlas-overcap-forward-target-acquisition-v4.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const inputs={},read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=createHash("sha256").update(b).digest("hex");return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-cat-career-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_CAT_CAREER_V4_33");
const repeatSampleSources=["STR_DATA_DISK_B"];
const engine=createLightResearch(data,{repeatSampleSources}),acq=createTargetAcquisition(data,engine),guide=createGoalGuide(data);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const targets=["STR_MEDICAL_SUPPLIES","STR_SECTOWEED","STR_CRACK","STR_MEDICINE","STR_CANTEEN_WEED","STR_SMALL_MEDIPACK","STR_SECFLOWER","STR_SHROOM_BROWN","STR_SHROOM_RED","STR_SHROOM_WHITE","STR_SHROOM_BAG","STR_APPLE","STR_BASIC_INCENDIARIES","STR_MUTANT_ABILITIES","STR_HELLERIUM_CHARM","STR_WINE","STR_HEALER_PLUS","STR_PSI_LAB_PREQ","STR_PSI_LAB","STR_LIBRARY","STR_SCHOOLING_2","STR_ALCHEMY","STR_COCONUT","STR_MEDI_KIT","STR_PHARMACOLOGY","STR_HERBALIST_TRAINING"];
const rareTargets=["STR_GDX_002","STR_GDX_003","STR_GDX_004","STR_GDX_005","STR_SCHOOL_BOOKS","STR_LIBRARY"];
function plan(initial){
 let s=initial;const agenda=[];
 for(const target of targets){
  if(active(s.world,target))continue;
  const old=s.steps.length;
  const q=acq.obtain(s,target,{maxActions:5,sourceOrder:["STR_SOCIALIZING","STR_DATA_DISK_B","STR_WANDERER_VICTIM","STR_ACADEMY_NURSE","STR_HUMAN_SHARP_GUY","STR_HUMAN_SHARP_GIRL"]});
  s=q.state;agenda.push({target,status:q.status,edges:s.steps.length-old,attempts:q.attempts});
 }
 // Close all directly available target labs after new free rewards.
 for(let i=0;i<3;i++)for(const id of targets)s=acq.direct(s,id);
 return {s,agenda};
}
const runs=[],plans=new Map();
for(const old of prior.runs){
 assert.equal(old.hireStatus.status,"REACHED_CONDITIONAL_BIRTH");
 const parent=old.hireStatus.checkpoint,w=JSON.parse(JSON.stringify(parent.world),revive),hash=exactStateHash(w);
 assert.equal(hash,parent.worldHash);
 const original=w.soldiers.find(m=>m.id==="v433-cat");assert(original&&original.state.soldierType==="STR_SOLDIER_NEKOMIMI");
 let s=engine.resume(w,old.root),agenda=[],reused=null;
 const variant=old.index%2;
 if(plans.has(variant)){
  const actions=plans.get(variant);let applied=0,stop=null;
  for(const a of actions){try{s=engine.advance(s,a);applied++;}catch(e){stop=e.message;break;}}
  reused={planned:actions.length,applied,stop};
  if(stop){s=acq.settle(s,targets);const p=plan(s);s=p.s;agenda=p.agenda;}
 }else{
  const p=plan(s);s=p.s;agenda=p.agenda;plans.set(variant,s.steps.map(x=>x.action));
 }
 assert(!s.world.pendingFree&&!s.world.forwardDeliveries?.length);
 assert.equal(exactStateHash(w),hash,"SOURCE_WORLD_MUTATED");
 const member=s.world.soldiers.find(m=>m.id==="v433-cat");
 // The shared verifier initializes absent optional per-soldier research sets.
 const normalizeMember=m=>({...m,state:{...m.state,researchCompleted:m.state.researchCompleted??new Set(),researchDisabled:m.state.researchDisabled??new Set()}});
 assert.deepEqual(normalizeMember(member),normalizeMember(original),"CAT_MEMBER_CHANGED_DURING_RESEARCH");
 const added=[...s.world.researched].filter(k=>!w.researched.has(k)),hits=targets.filter(k=>active(s.world,k));
 const gaps=[...new Set([...targets,...rareTargets])].filter(k=>!active(s.world,k)).map(id=>({id,blockers:guide.blockers(s.world,id).filter(x=>x.depth===0),sampleSources:(()=>{const r=data.researchRules[id];if(!r?.needItem)return null;const key=r.neededItem||id,z=data.itemSupply[key];return {id:key,stock:s.world.items[key]||0,map:z?.mapLoot?.sources?.slice(0,3).map(m=>({terrain:m.terrain,block:m.block,placement:m.placement,count:m.count,missionPaths:m.missionPaths})),events:z?.eventGrants?.map(e=>e.event),manufacture:z?.manufacture?.map(x=>x.id),purchaseRequires:z?.buyRequires};})()}));
 runs.push({root:old.root,index:old.index,sourceWorldHash:hash,sourceMemberPreserved:true,steps:s.steps,added,hits,agenda,reused,gaps,checkpoint:{worldHash:exactStateHash(s.world),world:encode(s.world)}});
 console.log(JSON.stringify({root:old.root,index:old.index,added:added.length,steps:s.steps.length,hits,reused,rejected:agenda.reduce((n,a)=>n+a.attempts.filter(t=>t.result==="REJECTED").length,0)}));
}
const summary={campaigns:runs.length,edges:runs.reduce((n,r)=>n+r.steps.length,0),researchOccurrences:runs.reduce((n,r)=>n+r.added.length,0),uniqueResearch:new Set(runs.flatMap(r=>r.added)).size,targetCoverage:Object.fromEntries(targets.map(id=>[id,runs.filter(r=>r.hits.includes(id)).length]))};
const out={schema:"ATLAS_FORWARD_HERBALIST_V4_34",actualGameCertified:false,normalizationComplete:false,scope:"Resumable research from cat hire checkpoints. Targeted conditional free reward/sample actions; no forced research, no speculative stock, no economic or hourly simulation. Rare GDX specimen remains source-gated. Replay plans are independently checked per world.",inputs,targets,rareTargets,repeatSampleSources,runs,summary};
fs.writeFileSync("tools/data/overcap-forward-herbalist-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
