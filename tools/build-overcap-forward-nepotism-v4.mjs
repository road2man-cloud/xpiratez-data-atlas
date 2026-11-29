// V4.39: rank-3 herbalist repeat-training witnesses from V4.38.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createPromotionModel} from "./atlas-overcap-forward-promotion-v4.mjs";
import {repeatManaTraining,summarizeCareer} from "./atlas-overcap-forward-repeat-v4.mjs";
import {applyOriginWitnessStep} from "../public/soldiers/modern/origin-witness.js";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex"),inputs={};
const read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024});inputs[p]=sha(b);return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
data.originRows=read("public/data/soldier-acquisition-progression-20261102.json").rows;
const prior=read("tools/data/overcap-forward-herbalist-career-v4.json"),rank=read("tools/data/overcap-forward-promotion-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_HERBALIST_CAREER_V4_38");assert.equal(rank.schema,"ATLAS_FORWARD_PROMOTION_V4_31");
const rawDir=process.env.XPZ_RULES_DIR||"C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset",rawSources={};
function raw(file){
 const b=fs.readFileSync(rawDir+"/"+file);rawSources[file]=sha(b);
 assert.equal(rawSources[file],data.meta.source.rules.find(x=>x.file===file)?.sha256,"SOURCE_VERSION_MISMATCH:"+file);
 return b.toString("utf8").replace(/\r/g,"");
}
const main=raw("Piratez.rul"),trans=raw("Piratez_Transformations.rul"),bonuses=raw("Piratez_Bonuses.rul");
assert.equal(rawSources["Piratez.rul"],rank.ruleHash);
assert.equal(Number(main.match(/^soldiersPerCaptain:\s*(\d+)\s*$/m)[1]),rank.ratios[3]);
function block(s,id){
 const b=s.split(/\n(?=  - name: )/).find(x=>x.startsWith("  - name: "+id+"\n"));assert(b);return b;
}
const ID="v433-cat",RULE="STR_NEPOTISM",BODY="STR_SOLDIER_NEKOMIMI_H";
const rule=data.transformations.find(r=>r.id===RULE),b=block(trans,RULE),bb=block(bonuses,RULE);
assert(b.includes("minRank: 3")&&b.includes("cost: 100000")&&b.includes("mana: 1")&&b.includes("upperBoundAtStatCaps: true"));
assert(!b.split("forbiddenPreviousTransformations:")[1].split("flatOverallStatChange:")[0].includes("- "+RULE));
assert(bb.includes("mana: 15")&&rule.minRank===3&&rule.cost===100000);
const archive="tools/headless-simulator/native/oxce-source.tar.gz",nativePath="./src/Savegame/Soldier.cpp";
const native=execFileSync("tar",["-xOf",archive,nativePath],{maxBuffer:20*1024*1024}),lines=native.toString("utf8").split(/\r?\n/);
const anchors=["if (p == _bonusCache.end() || *p != b)","for (const auto& bonusName : _transformationBonuses)","addSorted(bonusRule);","if (basePsiSkill <= 0 && _tmpStatsWithSoldierBonuses.psiSkill > 0)","_tmpStatsWithSoldierBonuses.psiSkill = basePsiSkill;"].map(text=>{const i=lines.findIndex(l=>l.includes(text));assert(i>=0);return {line:i+1,text};});
const promotion=createPromotionModel(data,rank.ratios),policy={missionExperience:true,manualPromotions:true,automaticPromotions:false};
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const checkpoint=w=>({worldHash:exactStateHash(w),world:encode(w)});
const peasant=data.profiles.find(p=>p.id==="direct:STR_SOLDIER_PEASANT");
assert(peasant.monthlyBuyLimit===null&&data.soldiers.find(s=>s.id===peasant.soldierType).allowPromotion);
const runs=[];
for(const old of prior.runs){
 const training=[];
 for(const t of old.training){
  const source=t.after.checkpoint,w=JSON.parse(JSON.stringify(source.world),revive),hash=exactStateHash(w);assert.equal(hash,source.worldHash);
  const m=w.soldiers.find(x=>x.id===ID);assert(m.state.rank===2&&m.state.soldierType===BODY&&w.researched.has(RULE)&&!w.disabled.has(RULE));
  const baseline=summarizeCareer(m,data);
  const blocked=repeatManaTraining(data,w,ID,RULE,{maxRepeats:1});
  assert.equal(blocked.stop.kind,"BLOCKED");assert.equal(blocked.steps.length,0);
  const originalPopulation=promotion.openings(w),hires=[];let next=structuredClone(w);
  next.funds=1000000000;
  while(promotion.openings(next).available[3]<1){
   assert(hires.length<rank.ratios[3]);
   const action={type:"recruit",soldier:"v439-peasant-"+(hires.length+1),profile:peasant.id,band:"min"};
   const r=applyOriginWitnessStep(next,action,data);assert(r.ok,r.reason);next=r.world;hires.push(action);
  }
  const before=promotion.openings(next),p=promotion.promote(next,ID,3,policy);
  assert(p.member.state.rank===3&&promotion.openings(p.world).available[3]===0);
  const search=repeatManaTraining(data,p.world,ID,RULE,{maxRepeats:100});
  assert(search.exhaustiveToNumericFixedPoint&&search.bestMana.repeat===search.steps.length);
  assert.equal(search.bestMana.stats.raw.mana,search.bestMana.stats.rawStatCaps.mana);
  assert.equal(search.bestMana.stats.permanentBonus.mana,baseline.stats.permanentBonus.mana+15);
  assert.equal(search.bestMana.stats.effective.psiSkill,0);
  assert.equal(search.bestNonMana.score,baseline.score);
  assert.equal(exactStateHash(w),hash);
  const {world,...results}=search;
  training.push({birth:t.birth,sourceWorldHash:hash,inheritedMaterialAssumptions:t.inheritedMaterialAssumptions,sourcePopulation:originalPopulation,hires,hireCost:hires.length*peasant.cost,promotionSteps:p.steps,openingsBefore:before,openingsAfter:promotion.openings(p.world),baseline,legacyScore:t.after.best.score,legacyPsiSkill:t.after.best.stats.effective.psiSkill,preRankBlocked:blocked.stop,results,checkpoint:checkpoint(world)});
  console.log(JSON.stringify({root:old.root,index:old.index,birth:t.birth,hires:hires.length,score:baseline.score,legacyScore:t.after.best.score,beforeMana:baseline.mana,firstMana:search.rows[1].mana,finalMana:search.bestMana.mana,repeats:search.steps.length,cost:search.bestMana.cost,excess:search.bestMana.effectiveExcess,probe:search.probe}));
 }
 runs.push({root:old.root,index:old.index,training,blockedReason:training.length?null:"NO_HERBALIST_CONVERSION_CHECKPOINT"});
}
const all=runs.flatMap(r=>r.training),summary={campaigns:runs.length,eligibleCampaigns:runs.filter(r=>r.training.length).length,birthCases:all.length,rankThreeCases:all.length,repeatTransitions:all.reduce((n,t)=>n+t.results.steps.length,0),numericStates:all.reduce((n,t)=>n+t.results.rows.length,0),fixedPoints:all.filter(t=>t.results.exhaustiveToNumericFixedPoint).length,correctedLegacyScores:all.filter(t=>t.baseline.score!==t.legacyScore).length,highestMana:Math.max(...all.map(t=>t.results.bestMana.mana))};
const out={schema:"ATLAS_FORWARD_NEPOTISM_V4_39",actualGameCertified:false,normalizationComplete:false,scope:"Independent conditional V4.38 career continuations. Rank 3 via source-checked peasant recruitment and manual promotion. Repeatable +1 raw mana until numeric fixed point, +15 permanent bonus once. Non-mana sum and mana objectives are separate. Prior regional/material/birth/mission assumptions retained. Native soldier-only psiSkill unlock guard applied in V4.39; historical outputs not rewritten. No claim about global optimum or arbitrary repeated rules.",inputs,rawSources,sourceBlocks:{transformation:sha(b),bonus:sha(bb)},nativeSource:{archive,path:nativePath,sha256:sha(native),anchors},policy,rule:RULE,runs,summary};
fs.writeFileSync("tools/data/overcap-forward-nepotism-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(summary));
