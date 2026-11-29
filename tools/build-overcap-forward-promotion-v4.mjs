import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createPromotionModel} from "./atlas-overcap-forward-promotion-v4.mjs";
import {selectedBirth,optimizeTrainingOrders} from "./atlas-overcap-forward-training-optimizer-v4.mjs";
import {applyOriginWitnessStep} from "../public/soldiers/modern/origin-witness.js";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex");
const inputs={},read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=sha(b);return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
data.originRows=read("public/data/soldier-acquisition-progression-20261102.json").rows;
const prior=read("tools/data/overcap-forward-training-optimizer-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_TRAINING_OPTIMIZER_V4_26");
const rawPath=process.env.XPZ_RULESET||"C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/Piratez.rul";
const raw=fs.readFileSync(rawPath),ruleHash=sha(raw);
assert.equal(ruleHash,data.meta.source.rules.find(x=>x.file==="Piratez.rul").sha256,"RULESET_VERSION_MISMATCH");
const ratios={},rankNames={2:"Sergeant",3:"Captain",4:"Colonel",5:"Commander"};
for(const [k,name] of Object.entries(rankNames)){
 const found=[...raw.toString("utf8").matchAll(new RegExp("^soldiersPer"+name+":\\s*(\\d+)\\s*$","gm"))];
 assert.equal(found.length,1,"RANK_RATIO_NOT_UNIQUE:"+name);
 ratios[k]=Number(found[0][1]);
}
const archive="tools/headless-simulator/native/oxce-source.tar.gz";
function anchor(path,needles){
 const b=execFileSync("tar",["-xOf",archive,path],{maxBuffer:20*1024*1024}),lines=b.toString("utf8").split(/\r?\n/);
 return {path,sha256:sha(b),anchors:needles.map(text=>{const i=lines.findIndex(s=>s.includes(text));assert(i>=0,"NATIVE_ANCHOR_MISSING:"+text);return {line:i+1,text};})};
}
const sources=[
 anchor("./src/Savegame/RankCount.cpp",["if (soldier->getRules()->getAllowPromotion())","totalSoldiers / mod->getSoldiersPerRank(RANK_SERGEANT)","if (currentRank == RANK_ROOKIE","return _rankCounts[newRank] > 0;"]),
 anchor("./src/Savegame/BattleUnit.cpp",["bool BattleUnit::postMissionProcedures","if (hasGainedAnyExperience())","if (s->getRank() == RANK_ROOKIE)"]),
 anchor("./src/Basescape/SoldierRankState.cpp",["openings.isManualPromotionPossible(soldier, rank)","soldier->setRank(selectedRank.rank)"]),
 anchor("./src/Basescape/SoldierInfoState.cpp",["if (Options::oxceManualPromotions)"]),
 anchor("./src/Engine/Options.cpp",["&oxceManualPromotions, false","&oxceAutomaticPromotions, true"]),
 anchor("./src/Savegame/Soldier.cpp",["void Soldier::promoteRank()","void Soldier::setRank("])
];
const model=createPromotionModel(data,ratios),CHAPLAIN="STR_CHAPLAIN_TRAINING",rule=data.transformations.find(t=>t.id===CHAPLAIN);
assert(rule&&rule.minRank===2&&Object.keys(rule.requiredItems||{}).length===0);
const candidates=[...prior.candidateIds,CHAPLAIN];
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const decode=x=>JSON.parse(JSON.stringify(x),revive);
const policy={missionExperience:true,manualPromotions:true,automaticPromotions:false};
const runs=[];
for(const old of prior.runs){
 const source=decode(old.checkpoint.state.world),hash=exactStateHash(source);
 assert.equal(hash,old.checkpoint.worldHash);
 assert(rule.requires.every(id=>source.researched.has(id)&&!source.disabled.has(id)));
 const base={...source,funds:1000000000},cases=[];
 for(const m of source.soldiers.filter(m=>rule.allowedSoldierTypes.includes(m.state.soldierType)&&m.state.exactStats&&m.state.status==="healthy"))
  cases.push({id:m.id,world:base,member:m,kind:"EXISTING"});
 const unavailable=[];
 for(const body of rule.allowedSoldierTypes){
  const profile="direct:"+body,p=data.profiles.find(x=>x.id===profile);
  if(!p){unavailable.push({body,reason:"NO_DIRECT_PROFILE_IN_CURRENT_INDEX"});continue;}
  if(!p.requires.every(id=>source.researched.has(id)&&!source.disabled.has(id))){unavailable.push({body,reason:"DIRECT_HIRE_RESEARCH_NOT_MET",requires:p.requires});continue;}
  const hire=applyOriginWitnessStep(base,{type:"recruit",soldier:"v431-"+body,profile,band:"min"},data);
  if(!hire.ok){unavailable.push({body,reason:hire.reason});continue;}
  const min=hire.world.soldiers.find(m=>m.id==="v431-"+body);
  assert(min);
  cases.push({id:body+":MIN",world:hire.world,member:min,kind:"CONDITIONAL_MIN_BIRTH"});
  const max=selectedBirth(data,profile,p.initialStatsBeforeTraits.max);
  const maxWorld=structuredClone(hire.world),maxMember=maxWorld.soldiers.find(m=>m.id===min.id);
  maxMember.state=max.state;maxMember.commendations=max.commendations;
  cases.push({id:body+":MAX",world:maxWorld,member:maxMember,kind:"CONDITIONAL_MAX_BIRTH"});
 }
 const training=[];
 for(const c of cases){
  const pre=optimizeTrainingOrders(data,c.world,c.member,candidates);
  assert(pre.exhaustive&&!pre.allOrders.some(r=>r.path.includes(CHAPLAIN)),"UNPROMOTED_CHAPLAIN_ROUTE");
  const p=model.promote(c.world,c.member.id,rule.minRank,policy);
  const post=optimizeTrainingOrders(data,p.world,p.member,candidates);
  assert(post.exhaustive&&post.allOrders.some(r=>r.path.includes(CHAPLAIN)),"PROMOTED_CHAPLAIN_MISSING");
  assert(!c.member.state.rank&&p.member.state.rank===2);
  assert.deepEqual(c.member.state.currentStats,p.member.state.currentStats,"COMBAT_STAT_VECTOR_MUST_REMAIN_FIXED");
  const chosen=post.allOrders.filter(r=>r.path.includes(CHAPLAIN));
  training.push({id:c.id,body:c.member.state.soldierType,kind:c.kind,initialRank:p.initialRank,finalRank:p.member.state.rank,promotionSteps:p.steps,initialStats:c.member.state.initialStats,initialOpenings:model.openings(c.world),baseline:pre.baseline,before:pre.best,after:post.best,gain:post.best.score-pre.best.score,chaplainRoutes:chosen.length,beforeNodes:pre.nodes,afterNodes:post.nodes,pareto:post.pareto,blockedAtRankZero:pre.blocked[CHAPLAIN]});
 }
 assert.equal(exactStateHash(source),hash,"SOURCE_WORLD_MUTATED");
 const probe=cases[0];
 assert.throws(()=>model.promote(probe.world,probe.member.id,2,{...policy,missionExperience:false}),/ROOKIE_NEEDS_MISSION_EXPERIENCE/);
 assert.throws(()=>model.promote(probe.world,probe.member.id,2,{...policy,manualPromotions:false}),/MANUAL_RANK_SCENARIO_REQUIRED/);
 const small={...probe.world,soldiers:[probe.member]};
 assert.throws(()=>model.promote(small,probe.member.id,2,policy),/NO_RANK_OPENING/);
 runs.push({root:old.root,sourceWorldHash:hash,sourceWorldUnchanged:true,openings:model.openings(base),unavailable,training});
 console.log(JSON.stringify({root:old.root,openings:model.openings(base),cases:training.length,improved:training.filter(t=>t.gain>0).length,chaplainRoutes:training.reduce((n,t)=>n+t.chaplainRoutes,0),births:training.filter(t=>t.kind.includes("BIRTH")).map(t=>({id:t.id,before:t.before.score,after:t.after.score,path:t.after.path}))}));
}
const all=runs.flatMap(r=>r.training),summary={campaigns:runs.length,cases:all.length,improved:all.filter(t=>t.gain>0).length,chaplainRoutes:all.reduce((n,t)=>n+t.chaplainRoutes,0),beforeNodes:all.reduce((n,t)=>n+t.beforeNodes,0),afterNodes:all.reduce((n,t)=>n+t.afterNodes,0)};
const out={schema:"ATLAS_FORWARD_PROMOTION_V4_31",actualGameCertified:false,normalizationComplete:false,scope:"Independent conditional promotion scenario per member; victory and experience assumed, growth and commendations omitted; manual promotion enabled, automatic promotion disabled; slots not shared across independent alternatives. No mutation of source checkpoints. Not a native battle result.",ruleHash,ratios,nativeSources:sources,inputs,policy,candidates,rule:{id:rule.id,allowedSoldierTypes:rule.allowedSoldierTypes,minRank:rule.minRank,cost:rule.cost,recoveryTime:rule.recoveryTime},runs,summary};
fs.writeFileSync("tools/data/overcap-forward-promotion-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
