// V4.42: source-gated Nekomimi Ways and mysticism continuation.
// Keep research completion separate from individual training eligibility.
// Difficulty-1 branch is an explicit campaign assumption, not observed data.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createTargetAcquisition} from "./atlas-overcap-forward-target-acquisition-v4.mjs";
import {createGoalGuide} from "./atlas-overcap-forward-goal-v4.mjs";
import {createGdxLight} from "./atlas-overcap-forward-gdx-light-v4.mjs";
import {applyOneShotTraining} from "./atlas-overcap-forward-training-apply-v4.mjs";
import {summarizeCareer} from "./atlas-overcap-forward-repeat-v4.mjs";
import {eligibleTransformation} from "../public/soldiers/modern/eligibility.js";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const inputs={},sha=b=>createHash("sha256").update(b).digest("hex");
const read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=sha(b);return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-personal-attention-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_PERSONAL_ATTENTION_V4_41");
const engine=createLightResearch(data,{repeatSampleSources:["STR_DATA_DISK_B"]}),acq=createTargetAcquisition(data,engine),guide=createGoalGuide(data);
const supply=read("tools/data/overcap-forward-persuasion-sources-v3.json"),prison=read("tools/data/overcap-forward-prison-timed-v4.json");
const mf=Object.fromEntries(read("public/data/manufacture-v2-index.json").entries.map(x=>[x.id,x.fields]));
const adapter=createGdxLight(data,engine,supply,prison.prisonSource,mf);
const recipe=supply.recipes.find(r=>r.id==="STR_LOOTBOX_EXPEDITION_EX"),outcome=recipe.outcomes.findIndex(o=>o.items.STR_SECTOWEED===20);
assert(outcome>=0);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const checkpoint=w=>({worldHash:exactStateHash(w),world:encode(w)});
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const ID="v433-cat",ART="STR_ART_OF_TROUNCING",MAG="STR_MAGICIENNE_TRAINING",SOC="STR_SOCIALIZING";
const WAYS=data.researchRules[ART].dependencies.filter(k=>k.startsWith("STR_WAY_"));
assert.equal(WAYS.length,7);
assert.deepEqual(data.researchRules[SOC].getOneFreeProtected.STR_SOLDIER_TYPE_NEKOMIMI.filter(k=>k.startsWith("STR_WAY_")),WAYS);
const mystic=["STR_UK","STR_GODS_E8","STR_SMUGGLER_ENGINEER","STR_ENGINEER_PLUS_PREQ","STR_HYPERWAVES","STR_ANUS","STR_SOULSENSE","STR_DAMSEL_SACRIFICE","STR_DAMSEL_RECRUITMENT","STR_WASTELAND_SORCERESS","STR_ESOTERICA","STR_ESOTERICA_PLUS","STR_SHADOWS","STR_LOKNAR_RECRUITMENT","STR_LOKNAR_ORIGINS","STR_SHADOWTECH","STR_SHADOW_CHASING","STR_SHADOW_CHASING_DEP","STR_HYPERWAVE_MYSTICISM",MAG];
const rawDir=process.env.XPZ_RULES_DIR||"C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset",rawSources={};
function raw(file){const b=fs.readFileSync(rawDir+"/"+file);rawSources[file]=sha(b);assert.equal(rawSources[file],data.meta.source.rules.find(x=>x.file===file)?.sha256);return b.toString("utf8").replace(/\r/g,"");}
const main=raw("Piratez.rul"),trans=raw("Piratez_Transformations.rul"),events=raw("Piratez_Events.rul"),bonuses=raw("Piratez_Bonuses.rul");
function block(s,tag,id,check=()=>true){const matches=s.split(/\n(?=  - (?:type|name): )/).filter(b=>b.startsWith("  - "+tag+": "+id+"\n")&&check(b));assert.equal(matches.length,1,"SOURCE_BLOCK:"+id);return matches[0];}
const art=data.transformations.find(t=>t.id===ART),mag=data.transformations.find(t=>t.id===MAG);
const anchors={
 social:sha(block(main,"name",SOC,b=>b.includes("STR_SOLDIER_TYPE_NEKOMIMI")&&WAYS.every(k=>b.includes(k)))),
 art:sha(block(trans,"name",ART,b=>b.includes("requiredMinStats:")&&b.includes("throwing: 50")&&b.includes("cost: 20000"))),
 artBonus:sha(block(bonuses,"name",art.soldierBonusType,b=>b.includes("tu: 1")&&b.includes("stamina: 1"))),
 mag:sha(block(trans,"name",MAG,b=>b.includes("STR_SECTOWEED: 52")&&b.includes("psiStrength: 52")&&b.includes("mana: 77"))),
 sorceress:sha(block(events,"name","STR_WASTELAND_SORCERESS",b=>b.includes("STR_ESOTERICA"))),
 sorceressScript:sha(block(events,"type","STR_WASTELAND_SORCERESS",b=>b.includes("minDifficulty: 1")))
};
assert(art.includeBonusesForMinStats&&art.requiredMinStats.throwing===50&&art.requiredMinStats.firing===50&&art.requiredMinStats.reactions===50&&art.requiredMinStats.melee===50);
assert(mag.includeBonusesForMinStats&&mag.requiredMinStats.psiStrength===52&&mag.requiredMinStats.mana===77);
function verdict(w,rule){
 const m=w.soldiers.find(x=>x.id===ID);
 return eligibleTransformation(rule,m.state,data,{mode:"current",researched:[...w.researched],disabled:[...w.disabled],baseFunctions:[...w.baseFunctions],items:w.items,funds:w.funds,commendations:m.commendations||{}});
}
function plan(s,targets,sourceOrder){
 const agenda=[];
 for(const id of targets){
  if(active(s.world,id)){agenda.push({id,status:"ALREADY",edges:0});continue;}
  const count=s.steps.length,result=acq.obtain(s,id,{maxActions:5,sourceOrder});
  s=result.state;agenda.push({id,status:result.status,edges:s.steps.length-count,attempts:result.attempts});
 }
 return {s,agenda};
}
function gaps(w,targets){return targets.filter(id=>!active(w,id)).map(id=>({id,missingDependencies:data.researchRules[id].dependencies.filter(k=>!active(w,k)),direct:guide.blockers(w,id).filter(x=>x.depth===0)}));}
const runs=[];let at=0;
for(const old of prior.runs){
 const training=[];
 for(const entry of old.cases){
  const c=prior.cases[at++];assert.equal(c.birth,entry.birth);assert.equal(c.optimized.final.score,entry.finalScore);
  const parent=c.optimized.checkpoint,w=JSON.parse(JSON.stringify(parent.world),revive),hash=exactStateHash(w);
  assert.equal(hash,parent.worldHash);assert(w.soldiers.some(m=>m.id===ID&&m.state.rank===3&&m.state.soldierType==="STR_SOLDIER_NEKOMIMI_H"));
  assert(active(w,SOC)&&active(w,"STR_SOLDIER_TYPE_NEKOMIMI"));
  const before=summarizeCareer(w.soldiers.find(m=>m.id===ID),data);
  const wayPlan=plan(engine.resume(w,old.root),[...WAYS,"STR_CAMOUFLAGE",ART],[SOC]);
  const a=wayPlan.s,artVerdict=verdict(a.world,art);
  assert(WAYS.every(k=>active(a.world,k))&&active(a.world,ART),"WAYS_NOT_REACHED");
  // Keep the honest research-only checkpoint even if stats block training.
  const artResult=artVerdict.kind==="eligible"?applyOneShotTraining(data,a.world,ID,ART):null;
  const strictWorld=artResult?.world||a.world,after=summarizeCareer(strictWorld.soldiers.find(m=>m.id===ID),data);
  const difficulty=Object.hasOwn(strictWorld,"difficulty")?strictWorld.difficulty:1;
  const context={kind:Object.hasOwn(strictWorld,"difficulty")?"INHERITED_DIFFICULTY":"CONDITIONAL_DIFFICULTY",difficulty,sourceWorldHash:exactStateHash(strictWorld),reason:"Sorceress event requires minDifficulty 1; never overwrite observed or inherited difficulty."};
  const mw=structuredClone(strictWorld);
  if(!Object.hasOwn(mw,"difficulty"))mw.difficulty=difficulty;
  context.scenarioWorldHash=exactStateHash(mw);
  let m=engine.resume(mw,old.root);
  const p=plan(m,mystic,["STR_SOCIALIZING","STR_EXPEDITION_REPORTS","STR_JOURNEY_NOTES","STR_DATA_DISK_B","STR_ESOTERICA","STR_GNOME"]);m=p.s;
  assert(!m.world.pendingFree&&!m.world.forwardDeliveries?.length);
  assert.equal(m.world.difficulty,difficulty);
  const researchCheckpoint=checkpoint(m.world),researchVerdict=verdict(m.world,mag),mysticHit=mystic.filter(id=>active(m.world,id)),magMissing=data.researchRules[MAG].dependencies.filter(k=>!active(m.world,k));
  // Reserve materials in an independent finite-supply continuation. Each
  // existing expedition box is consumed and its selected weighted output recorded.
  let reserve=engine.resume(m.world,old.root);const initialStock=m.world.items.STR_SECTOWEED||0,initialBoxes=m.world.items.STR_LOOTBOX_EXPEDITION||0;
  while((reserve.world.items.STR_SECTOWEED||0)<mag.requiredItems.STR_SECTOWEED&&(reserve.world.items.STR_LOOTBOX_EXPEDITION||0)>0&&active(reserve.world,"STR_EXPEDITIONS")){
   reserve=adapter.advance(reserve,{type:"conditionalExpeditionManufacture",id:recipe.id,outcome});
  }
  assert.equal(exactStateHash(m.world),researchCheckpoint.worldHash);
  const supplyReserve={initialStock,initialBoxes,steps:reserve.steps,finalStock:reserve.world.items.STR_SECTOWEED||0,finalBoxes:reserve.world.items.STR_LOOTBOX_EXPEDITION||0,checkpoint:checkpoint(reserve.world)};
  const finalVerdict=verdict(reserve.world,mag);
  // No assumed research or special sample. Only apply if existing stock and all gates are met.
  const magResult=finalVerdict.kind==="eligible"?applyOneShotTraining(data,reserve.world,ID,MAG):null;
  const result={birth:c.birth,sourceWorldHash:hash,inheritedAssumptions:true,baseline:before,ways:{steps:a.steps,agenda:wayPlan.agenda,added:[...a.world.researched].filter(k=>!w.researched.has(k)),researchCheckpoint:checkpoint(a.world),verdict:artVerdict,training:artResult?{step:artResult.step,final:after,checkpoint:checkpoint(artResult.world)}:null,final:after},mysticism:{context,steps:m.steps,agenda:p.agenda,hits:mysticHit,added:[...m.world.researched].filter(k=>!strictWorld.researched.has(k)),magMissing,missing:gaps(m.world,mystic),researchVerdict,verdict:finalVerdict,researchCheckpoint,supplyReserve,training:magResult?{step:magResult.step,final:summarizeCareer(magResult.world.soldiers.find(x=>x.id===ID),data),checkpoint:checkpoint(magResult.world)}:null}};
  assert.equal(exactStateHash(w),hash,"SOURCE_MUTATED");
  assert.deepEqual(m.world.soldiers.find(x=>x.id===ID).state,strictWorld.soldiers.find(x=>x.id===ID).state,"RESEARCH_CHANGED_TARGET_MEMBER");
  training.push(result);
  console.log(JSON.stringify({root:old.root,birth:c.birth,ways:a.steps.length,art:artVerdict.kind,score:[before.score,after.score],mana:after.mana,mystic:mysticHit,magMissing,magVerdict:finalVerdict.kind,magBlockers:finalVerdict.blockers}));
 }
 runs.push({root:old.root,index:old.index,training});
}
assert.equal(at,prior.cases.length);
const all=runs.flatMap(r=>r.training),summary={campaigns:runs.length,cases:all.length,waysResearch:all.filter(t=>t.ways.agenda.every(a=>a.status!=="OPEN")).length,artApplied:all.filter(t=>t.ways.training).length,artBlocked:all.filter(t=>!t.ways.training).length,waysEdges:all.reduce((n,t)=>n+t.ways.steps.length,0),mysticEdges:all.reduce((n,t)=>n+t.mysticism.steps.length,0),uniqueResearch:new Set(all.flatMap(t=>[...t.ways.added,...t.mysticism.added])).size,researchOccurrences:all.reduce((n,t)=>n+t.ways.added.length+t.mysticism.added.length,0),mysticCoverage:Object.fromEntries(mystic.map(id=>[id,all.filter(t=>t.mysticism.hits.includes(id)).length])),magApplied:all.filter(t=>t.mysticism.training).length,materialReady:all.filter(t=>t.mysticism.supplyReserve.finalStock>=mag.requiredItems.STR_SECTOWEED).length,materialEdges:all.reduce((n,t)=>n+t.mysticism.supplyReserve.steps.length,0)};
const out={schema:"ATLAS_FORWARD_NEKO_WAYS_V4_42",actualGameCertified:false,normalizationComplete:false,scope:"Sequential continuation from V4.41 optimized checkpoints. Seven protected Socializing rewards and Art of Trouncing; actual stat gates and material use. Independent mysticism continuation at explicitly assumed difficulty 1 if absent; all event, research and stock requirements still checked. Prior birth, mission, regional and material assumptions retained. No combat growth inserted.",inputs,rawSources,anchors,targets:{ways:WAYS,art:ART,mystic},runs,summary};
fs.writeFileSync("tools/data/overcap-forward-neko-ways-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
