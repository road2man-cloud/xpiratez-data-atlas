// V4.41: unlock Personal Attention and optimize its ordering against repeatable
// Nepotism mana training. The same rank-3 campaign is compared in two orders.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createGoalGuide} from "./atlas-overcap-forward-goal-v4.mjs";
import {applyOneShotTraining} from "./atlas-overcap-forward-training-apply-v4.mjs";
import {repeatManaTraining,summarizeCareer} from "./atlas-overcap-forward-repeat-v4.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex"),inputs={};
const read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=sha(b);return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const firearms=read("tools/data/overcap-forward-herbalist-firearms-v4.json"),preCareer=read("tools/data/overcap-forward-herbalist-career-v4.json");
assert.equal(firearms.schema,"ATLAS_FORWARD_HERBALIST_FIREARMS_V4_40");
assert.equal(preCareer.schema,"ATLAS_FORWARD_HERBALIST_CAREER_V4_38");
const ID="v433-cat",BASIC="STR_BASIC_FIREARMS_TRAINING",PERSONAL="STR_PERSONAL_ATTENTION",NEPOTISM="STR_NEPOTISM";
const targets=["STR_SOLDIER_TYPE_BASIC","STR_GYM_ADVANCE","STR_BOUNTY_HUNTING","STR_EXCAVATION","STR_PRIMITIVE_WEAPONS_2","STR_CLOCKWORK_GUN_PRODUCTION","STR_CAPTAINS_LOG_01",PERSONAL];
const engine=createLightResearch(data,{repeatSampleSources:["STR_DATA_DISK_B"]}),guide=createGoalGuide(data);
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const checkpoint=w=>({worldHash:exactStateHash(w),world:encode(w)});
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const baseRaw=process.env.XPZ_RULES_DIR||"C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset";
const rawSources={};
function anchor(file,id,header,check){
 const b=fs.readFileSync(baseRaw+"/"+file),raw=b.toString("utf8").replace(/\r/g,"");
 const block=raw.split(/\n(?=  - (?:name|type): )/).find(x=>x.startsWith("  - "+header+": "+id+"\n")&&check(x));
 assert(block,"RAW_RULE_ANCHOR:"+id);
 const hash=sha(b);assert.equal(hash,data.meta.source.rules.find(x=>x.file===file)?.sha256,"RAW_RULE_VERSION:"+file);
 rawSources[file]=hash;return {file,sha256:hash,blockSha256:sha(block)};
}
const personal=data.transformations.find(t=>t.id===PERSONAL),basic=data.transformations.find(t=>t.id===BASIC),nepotism=data.transformations.find(t=>t.id===NEPOTISM);
assert(personal&&basic&&nepotism);
const anchors={
 personal:anchor("Piratez_Transformations.rul",PERSONAL,"name",b=>b.includes("cost: 5000")&&b.includes("upperBoundAtStatCaps: true")&&b.includes("mana: 3")&&b.includes("STR_GLAMOUR: 6")),
 basic:anchor("Piratez_Transformations.rul",BASIC,"name",b=>b.includes("cost: 5000")&&b.includes("firing: 10")&&b.includes("reactions: 3")),
 nepotism:anchor("Piratez_Transformations.rul",NEPOTISM,"name",b=>b.includes("minRank: 3")&&b.includes("cost: 100000")&&b.includes("mana: 1")),
 personalBonus:anchor("Piratez_Bonuses.rul",PERSONAL,"name",b=>b.includes("mana: 1")),
 basicBonus:anchor("Piratez_Bonuses.rul",basic.soldierBonusType,"name",b=>b.includes("mana: 1")),
 nepotismBonus:anchor("Piratez_Bonuses.rul",nepotism.soldierBonusType,"name",b=>b.includes("mana: 15"))
};
const eventSource=data.eventResearchSources.STR_CAPTAINS_LOG_01.find(e=>e.event==="STR_CAP_LOG_1_POOR");
assert(eventSource);
const poorScript=eventSource.scripts.find(s=>s.script==="STR_CAP_LOG_1_POOR");
assert(poorScript&&poorScript.firstMonth===8&&poorScript.lastMonth===11&&poorScript.executionOdds===100);
anchors.captainLogEvent=anchor("Piratez_Events.rul","STR_CAP_LOG_1_POOR","name",b=>b.includes("STR_CAPTAINS_LOG_01"));
anchors.captainLogScript=anchor("Piratez_Events.rul","STR_CAP_LOG_1_POOR","type",b=>b.includes("researchTriggers: *SectionResearchTriggersLog01")&&b.includes("executionOdds: 100"));
const rawMain=fs.readFileSync(baseRaw+"/Piratez.rul");rawSources["Piratez.rul"]=sha(rawMain);assert.equal(rawSources["Piratez.rul"],data.meta.source.rules.find(x=>x.file==="Piratez.rul")?.sha256);
const firearmRule=data.researchRules[BASIC],personalResearch=data.researchRules[PERSONAL];
assert(firearmRule&&personalResearch.dependencies.includes(NEPOTISM)&&personalResearch.dependencies.includes("STR_CAPTAINS_LOG_01"));
assert(personal.allowedSoldierTypes.includes("STR_SOLDIER_NEKOMIMI_H")&&basic.allowedSoldierTypes.includes("STR_SOLDIER_NEKOMIMI_H"));
assert(personal.minRank===0&&personal.requiredItems.STR_GLAMOUR===6&&personal.requiresBaseFunc.includes("CULT"));
assert(personal.upperBoundAtStatCaps&&personal.flatOverallStatChange.mana===3);
assert(nepotism.minRank===3&&nepotism.flatOverallStatChange.mana===1&&nepotism.cost===100000);
const cases=[],runs=[];
for(const run of firearms.runs.filter(r=>r.training.length)){
 const priorRun=preCareer.runs.find(r=>r.index===run.index&&r.root===run.root);
 assert(priorRun,"MISSING_PRE_NEPOTISM_BRANCH:"+run.root);
 const branchCases=[];
 for(const f of run.training){
  const priorCase=priorRun.training.find(t=>t.birth===f.birth);assert(priorCase);
  const parentResearch=JSON.parse(JSON.stringify(f.researchCheckpoint.world),revive);
  const parentResearchHash=exactStateHash(parentResearch);
  const preState=JSON.parse(JSON.stringify(priorCase.after.checkpoint.world),revive);
  const preMember=preState.soldiers.find(m=>m.id===ID),worldMember=parentResearch.soldiers.find(m=>m.id===ID);
  assert(preMember&&worldMember&&preMember.state.soldierType==="STR_SOLDIER_NEKOMIMI_H"&&preMember.state.rank===2);
  assert(parentResearch.soldiers.length===16&&worldMember.state.rank===3);
  assert.equal(preMember.state.history.get(NEPOTISM)||0,0);
  assert.equal(worldMember.state.history.get(NEPOTISM),10);
  // Retain the already-produced rank-3 population/research campaign while
  // restoring this member's pre-Nepotism vector for a different training order.
  worldMember.state=structuredClone(preMember.state);worldMember.state.rank=3;
  worldMember.commendations=structuredClone(preMember.commendations||{});
  const derivedHash=exactStateHash(parentResearch);
  let s=engine.resume(parentResearch,run.root),route=[],routeStatus=[];
  for(const goal of targets){
   if(active(s.world,goal)){routeStatus.push({goal,status:"ALREADY"});continue;}
   const before=s.steps.length,answer=guide.search(engine,s,goal,{maxExpanded:100,beam:6});
   s=answer.state;routeStatus.push({goal,status:answer.status,expanded:answer.expanded,generated:answer.generated,steps:s.steps.length-before});
   if(answer.status!=="REACHED")break;
  }
  route=s.steps;
  const reached=targets.every(id=>active(s.world,id));
  assert(reached,"PERSONAL_ATTENTION_RESEARCH_NOT_REACHED:"+JSON.stringify({root:run.root,birth:f.birth,routeStatus}));
  assert.equal(s.world.month,10);
  assert.equal(exactStateHash(parentResearch),derivedHash,"RESEARCH_MUTATED_DERIVED_SOURCE");
  const researchWorld=s.world,sourceMember=researchWorld.soldiers.find(m=>m.id===ID);
  assert.equal(sourceMember.state.rank,3);
  const initial=summarizeCareer(sourceMember,data);
  const basicApplied=applyOneShotTraining(data,researchWorld,ID,BASIC);
  const baselineRepeat=repeatManaTraining(data,basicApplied.world,ID,NEPOTISM,{maxRepeats:100});
  const baselinePersonal=applyOneShotTraining(data,baselineRepeat.world,ID,PERSONAL);
  const baselineMember=baselinePersonal.world.soldiers.find(m=>m.id===ID),baselineFinal=summarizeCareer(baselineMember,data);
  const optimizedBasic=applyOneShotTraining(data,researchWorld,ID,BASIC);
  const optimizedPersonal=applyOneShotTraining(data,optimizedBasic.world,ID,PERSONAL,{ordinaryItems:["STR_GLAMOUR"]});
  const optimizedRepeat=repeatManaTraining(data,optimizedPersonal.world,ID,NEPOTISM,{maxRepeats:100});
  const optimizedMember=optimizedRepeat.world.soldiers.find(m=>m.id===ID),optimizedFinal=summarizeCareer(optimizedMember,data);
  assert(baselineRepeat.exhaustiveToNumericFixedPoint&&optimizedRepeat.exhaustiveToNumericFixedPoint);
  assert.equal(baselineRepeat.steps.length,10,"BASELINE_REPEAT_COUNT");
  assert.equal(optimizedRepeat.steps.length,7,"OPTIMIZED_REPEAT_COUNT");
  assert.equal(baselineFinal.mana,optimizedFinal.mana);
  assert.equal(baselineFinal.score,optimizedFinal.score);
  assert.deepEqual(baselineFinal.stats.effective,optimizedFinal.stats.effective,"ORDER_FINAL_STATS_MUST_MATCH");
  assert.equal(baselineMember.state.currentStats.mana,50);
  assert.equal(optimizedMember.state.currentStats.mana,50);
  const baselineSpend=basic.cost+baselineRepeat.steps.length*nepotism.cost+personal.cost;
  const optimizedSpend=basic.cost+personal.cost+optimizedRepeat.steps.length*nepotism.cost;
  assert.equal(baselineSpend-optimizedSpend,300000);
  const training={birth:f.birth,sourceWorldHash:parentResearchHash,preNepotismSourceHash:priorCase.after.checkpoint.worldHash,derivedPreNepotismHash:derivedHash,memberId:ID,body:sourceMember.state.soldierType,rank:sourceMember.state.rank,population:researchWorld.soldiers.length,researchRoute:route.map(x=>({action:x.action,evidence:x.evidence,added:x.added})),routeStatus,initial,baseline:{order:[BASIC,NEPOTISM+" x10",PERSONAL],basic:basicApplied.step,repeatCount:baselineRepeat.steps.length,repeat:baselineRepeat.steps,personal:baselinePersonal.step,spend:baselineSpend,final:baselineFinal,checkpoint:checkpoint(baselinePersonal.world)},optimized:{order:[BASIC,PERSONAL,NEPOTISM+" x7"],basic:optimizedBasic.step,personal:optimizedPersonal.step,repeatCount:optimizedRepeat.steps.length,repeat:optimizedRepeat.steps,spend:optimizedSpend,final:optimizedFinal,checkpoint:checkpoint(optimizedRepeat.world)},improvement:{repeatSavings:baselineRepeat.steps.length-optimizedRepeat.steps.length,cashSavings:baselineSpend-optimizedSpend,rawManaBeforePersonal:initial.stats.raw.mana,rawManaAfterPersonal:optimizedPersonal.world.soldiers.find(m=>m.id===ID).state.currentStats.mana,finalRawMana:optimizedMember.state.currentStats.mana,finalEffectiveMana:optimizedFinal.mana,finalNonManaScore:optimizedFinal.score,finalEffectiveExcess:optimizedFinal.effectiveExcess}};
  cases.push(training);branchCases.push({birth:f.birth,repeats:[baselineRepeat.steps.length,optimizedRepeat.steps.length],spend:[baselineSpend,optimizedSpend],finalScore:optimizedFinal.score,finalMana:optimizedFinal.mana});
  console.log(JSON.stringify({root:run.root,birth:f.birth,researchSteps:route.length,repeats:[baselineRepeat.steps.length,optimizedRepeat.steps.length],saved:baselineSpend-optimizedSpend,score:optimizedFinal.score,mana:optimizedFinal.mana,stats:optimizedFinal.stats.effective}));
 }
 runs.push({root:run.root,index:run.index,cases:branchCases});
}
const summary={campaigns:runs.length,birthCases:cases.length,researchReached:cases.length,personalAttentionApplied:cases.length,basicFirearmsApplied:cases.length,baselineNepotismRepeats:cases.reduce((n,c)=>n+c.baseline.repeatCount,0),optimizedNepotismRepeats:cases.reduce((n,c)=>n+c.optimized.repeatCount,0),repeatSavingsPerCase:3,cashSavingsPerCase:300000,allFinalStatsEquivalent:cases.every(c=>JSON.stringify(c.baseline.final.stats.effective)===JSON.stringify(c.optimized.final.stats.effective)),finalMana:[...new Set(cases.map(c=>c.optimized.final.mana))],finalScoreRange:[Math.min(...cases.map(c=>c.optimized.final.score)),Math.max(...cases.map(c=>c.optimized.final.score))]};
const out={schema:"ATLAS_FORWARD_PERSONAL_ATTENTION_V4_41",actualGameCertified:false,normalizationComplete:false,scope:"Personal Attention research reached via current-month Captain Log 1 POOR event branch. Same rank-3 16-soldier campaign preserved; target member restored to pre-Nepotism stat vector from V4.38. Deterministic comparison: Basic Firearms then Nepotism x10 then Personal Attention vs Basic Firearms then Personal Attention then Nepotism x7. User-authorized ordinary supplies and inherited conditional battle/event outcomes remain assumptions. No time, economy, housing or combat simulation.",inputs,rawSources,anchors,targets,summary,runs,cases};
fs.writeFileSync("tools/data/overcap-forward-personal-attention-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
