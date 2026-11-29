// V4.43: source-backed shadow career continuation, no hourly clock.
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {createTargetAcquisition} from "./atlas-overcap-forward-target-acquisition-v4.mjs";
import {createGdxLight} from "./atlas-overcap-forward-gdx-light-v4.mjs";
import {applyOneShotTraining} from "./atlas-overcap-forward-training-apply-v4.mjs";
import {summarizeCareer} from "./atlas-overcap-forward-repeat-v4.mjs";
import {eligibleTransformation} from "../public/soldiers/modern/eligibility.js";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex"),inputs={};
const read=p=>{const b=fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:100*1024*1024});inputs[p]=sha(b);return JSON.parse(b);};
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-neko-ways-v4.json"),raid=read("tools/data/overcap-forward-raid-newspaper-v4.json").raidPlan;
assert.equal(prior.schema,"ATLAS_FORWARD_NEKO_WAYS_V4_42");
const mf=Object.fromEntries(read("public/data/manufacture-v2-index.json").entries.map(x=>[x.id,x.fields]));
const engine=createLightResearch(data,{repeatSampleSources:["STR_DATA_DISK_B"]}),acq=createTargetAcquisition(data,engine);
const gdx=createGdxLight(data,engine,read("tools/data/overcap-forward-persuasion-sources-v3.json"),read("tools/data/overcap-forward-prison-timed-v4.json").prisonSource,mf);
const rawDir=process.env.XPZ_RULES_DIR||"C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset",rawSources={},lines={};
function source(file){if(!lines[file]){const b=fs.readFileSync(rawDir+"/"+file);rawSources[file]=sha(b);assert.equal(rawSources[file],data.meta.source.rules.find(x=>x.file===file)?.sha256);lines[file]=b.toString("utf8").split(/\r?\n/);}return lines[file];}
function anchor(a){const ls=source(a.file);assert.equal(rawSources[a.file],a.sha256);assert.equal(sha(ls.slice(a.startLine-1,a.endLine).join("\n")),a.blockSha256);}
const news=raid.recovery.find(x=>x.item==="STR_NEWSPAPER");
for(const a of [raid.script.anchor,news.anchor,news.itemAnchor])anchor(a);
assert(news.count===1&&news.lowQty>=1&&news.possibleLevels.every(l=>news.itemSets[l].includes(news.item)));
assert(data.forwardStartingBase.crafts.some(c=>c.type===raid.craft));
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const cp=w=>({worldHash:exactStateHash(w),world:encode(w)});
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),qty=(w,id)=>Number(w.items[id]||0);
const member="v433-cat",MAG="STR_MAGICIENNE_TRAINING",TROPHY="STR_ANY_BASIC_TROPHY_UNLOCKED";
const researchTargets=[TROPHY,"STR_CAPTAINS_RANK_03","STR_NEWSPAPER","STR_CAPTAINS_RANK_04","STR_CLOAKING_DEVICE","STR_SHADOWTECH","STR_SHADOW_CHASING","STR_SHADOW_CHASING_DEP","STR_HYPERWAVE_MYSTICISM",MAG];
const recipeAnchors={};
function recipeAnchor(id,f){
 if(recipeAnchors[id])return recipeAnchors[id];
 const ls=source("Piratez.rul");
 const matches=ls.flatMap((l,i)=>l==="  - name: "+id?[i]:[]).map(i=>{let j=i+1;while(j<ls.length&&!/^  - |^[^\s#]/.test(ls[j]))j++;return {i,j,body:ls.slice(i,j).join("\n")};}).filter(x=>x.body.includes("time: "+f.time)&&Object.keys(f.requiredItems||{}).every(k=>x.body.includes(k+":")));
 assert.equal(matches.length,1,"MANUFACTURE_ANCHOR:"+id);
 const {i,j,body}=matches[0];return recipeAnchors[id]={file:"Piratez.rul",sha256:rawSources["Piratez.rul"],startLine:i+1,endLine:j,blockSha256:sha(body)};
}
function record(s,w,action,evidence){assert(!s.world.pendingFree&&!s.world.forwardDeliveries?.length);return {...s,world:w,steps:[...s.steps,{action,evidence,conditional:true,added:[...w.researched].filter(k=>!s.world.researched.has(k)),beforeHash:exactStateHash(s.world),afterHash:exactStateHash(w)}]};}
function produce(s,id,item){
 const f=mf[id],w=s.world;assert(f&&!(f.requiredCrafts||f.spawnedPersonType||f.producedCraft||f.transferTimes));
 assert((f.requires||[]).every(k=>active(w,k))&&(f.requiresBaseFunc||[]).every(k=>w.baseFunctions.has(k)),"RECIPE_GATE:"+id);
 assert(Object.entries(f.requiredItems||{}).every(([k,n])=>qty(w,k)>=n),"RECIPE_STOCK:"+id);
 const fixed=f.producedItems===undefined?{[id]:1}:f.producedItems;
 const variants=f.randomProducedItems||[[1,{}]];
 const choices=variants.map(([weight,random],i)=>({weight,random,i,total:(fixed[item]||0)+(random[item]||0)})).filter(x=>x.weight>0&&x.total>0).sort((a,b)=>b.total-a.total||a.i-b.i);
 assert(choices.length,"RECIPE_OUTPUT:"+id+":"+item);
 const c=choices[0],out={...fixed},next=structuredClone(w);
 for(const [k,n] of Object.entries(c.random))out[k]=(out[k]||0)+n;
 for(const [k,n] of Object.entries(f.requiredItems||{}))next.items[k]=qty(next,k)-n;
 for(const [k,n] of Object.entries(out))next.items[k]=qty(next,k)+n;
 assert(next.funds>=f.cost);next.funds-=f.cost;
 return record(s,next,{type:"conditionalManufacture",id,outcome:c.i},{source:recipeAnchor(id,f),requires:f.requires||[],functions:f.requiresBaseFunc||[],inputs:f.requiredItems||{},outputs:out,weight:c.weight,totalWeight:variants.reduce((n,z)=>n+z[0],0),cost:f.cost,assumption:"Manufacturing duration, funds and workspace abstracted; selected valid weighted output."});
}
function rank(s,id){
 if(active(s.world,id))return s;
 const w=s.world,script=data.eventResearchSources[id].find(e=>e.event===id).scripts.find(x=>x.script===id),score=script.otherConditions.minScore;
 assert(["STR_CAPTAINS_RANK_03","STR_CAPTAINS_RANK_04"].includes(id)&&Number.isInteger(score));
 assert(Object.keys(script.otherConditions).length===1&&w.month>=script.firstMonth&&script.researchPositive.every(k=>active(w,k))&&script.researchNegative.every(k=>!w.researched.has(k))&&!Object.hasOwn(w,"score"),"CAPTAIN_RANK_GATE:"+id);
 const action={type:"eventResearch",research:id,event:id,script:id,assumeOutcome:true};
 const r=engine.advance({...s,world:{...w,score}},action);
 delete r.world.score;
 assert(active(r.world,id));
 return record(s,r.world,{type:"conditionalCaptainScore",id},{source:action,assumedScore:score,actualScore:null,requires:script.researchPositive,firstMonth:script.firstMonth});
}
// A single recurring encounter per explicitly reached month. At a shared
// item level 2, lowQty=5 of rank 4 and lowQty=1 of rank 1 each carry one M chip.
const raidBlock=source(news.anchor.file).slice(news.anchor.startLine-1,news.anchor.endLine).join("\n");
const levelRows=source("Piratez_Factions.rul");
const li=levelRows.indexOf("alienItemLevels:");
assert(li>=0&&JSON.parse(levelRows[li+1].trim().slice(2)).includes(2));
const chipLoot=[4,1].map(rank=>{
 const part=raidBlock.split("\n      - alienRank: ").slice(1).find(x=>x.startsWith(rank+"\n"));
 assert(part);
 const count=Number(part.match(/^        lowQty: (\d+)$/m)?.[1]);
 const sets=part.split("          -\n").slice(1).map(x=>[...x.matchAll(/^            - (STR_\w+)$/gm)].map(m=>m[1]));
 assert(count>0&&sets[2].filter(k=>k==="STR_CREDIT_CHIP_M").length===1);
 return {rank,count,level:2,item:"STR_CREDIT_CHIP_M"};
});
const chips=chipLoot.reduce((n,x)=>n+x.count,0);
assert.equal(chips,6);
function newspaper(s){
 const w=s.world;assert(w.month>=raid.script.firstMonth&&raid.script.positive.every(k=>active(w,k))&&raid.script.negative.every(k=>!w.researched.has(k)),"RAID_GATE");
 assert(!(w.forwardShadowRaidMonths||[]).includes(w.month),"RAID_MONTH_ALREADY_USED");
 const next=structuredClone(w);next.forwardShadowRaidMonths=[...(w.forwardShadowRaidMonths||[]),w.month];
 const outputs={STR_CREDIT_CHIP_M:chips,STR_NEWSPAPER:news.count};
 for(const [id,n] of Object.entries(outputs))next.items[id]=qty(next,id)+n;
 return record(s,next,{type:"conditionalRaidRecovery",id:news.item,month:w.month},{source:raid.id,script:raid.script,mission:raid.deployment,customDeployment:raid.customDeployment,outputs,chipLoot,itemAnchor:news.itemAnchor,sourceAnchor:news.anchor,assumptions:["One eligible recurring encounter per reached month, within range of retained starting craft","Conditional victory, common level 2 and intact selected loot recovery; no combat score or actual native debrief claimed"]});
}
function runCase(old,t){
 const parent=t.mysticism.supplyReserve.checkpoint,w=JSON.parse(JSON.stringify(parent.world),revive);
 assert.equal(exactStateHash(w),parent.worldHash);
 let s=engine.resume(w,old.root);const agenda=[];
 function step(id,fn){const before=s.steps.length;try{s=fn(s);agenda.push({id,status:"APPLIED",edges:s.steps.length-before});}catch(e){agenda.push({id,status:"OPEN",reason:e.message,edges:s.steps.length-before});}}
 function research(id){if(active(s.world,id))return;const before=s.steps.length;try{const r=acq.obtain(s,id,{maxActions:8,sourceOrder:["STR_GNOME","STR_SOCIALIZING","STR_EXPEDITION_REPORTS","STR_DATA_DISK_B"]});s=r.state;agenda.push({id,status:active(s.world,id)?"REACHED":"OPEN",edges:s.steps.length-before,attempts:r.attempts});}catch(e){agenda.push({id,status:"OPEN",reason:e.message,edges:s.steps.length-before});}}
 function stock(item,n,recipe){for(let i=0;i<30&&qty(s.world,item)<n;i++){const before=qty(s.world,item);step(recipe,q=>produce(q,recipe,item));if(qty(s.world,item)<=before)break;}}
 function sourceStock(item,n){
  for(let i=0;i<15&&qty(s.world,item)<n;i++){
   const options=engine.options(s).choices.filter(o=>{const e=o.evidence||{};return Number(e.items?.[item]||e.outputs?.[item]||e.random?.[item]||0)>0||o.action.type==="sourceBuySample"&&o.action.id===item;});
   const o=options[0];if(!o)break;const before=qty(s.world,item);
   step("SOURCE:"+item,q=>acq.settle(engine.advance(q,o.action),[]));if(qty(s.world,item)<=before)break;
  }
 }
 // Recover newspaper and finite chips in distinct month windows. Never credit score.
 step("STR_NEWSPAPER_RECOVERY",newspaper);research("STR_NEWSPAPER");
 if(qty(s.world,"STR_CREDIT_CHIP_M")<12){
  const a=engine.options(s).choices.find(o=>o.action.type==="advanceMonth");
  if(a){step("NEXT_EVENT_MONTH",q=>engine.advance(q,a.action));step("RAID_CHIP_RECOVERY",newspaper);}
 }
 // Try direct trophy routes first; then reuse the source-backed manufacturing chain.
 for(const id of data.researchRules[TROPHY].dependencies){if(active(s.world,TROPHY))break;research(id);}
 research("STR_MONEY_PURSE");research("STR_CASH_BAG");research("STR_GAMBLING");
 if(active(s.world,"STR_GAMBLING")&&!active(s.world,TROPHY)){
  research("STR_TROPHIES");research("STR_TROPHY_TARGET_50_JACK");
  if(qty(s.world,"STR_TROPHY_TARGET_50_JACK")>0)step("STR_TROPHY_TARGET_50_JACK_DA",q=>produce(q,"STR_TROPHY_TARGET_50_JACK_DA","STR_TROPHY_CREDIT_JACK"));
  for(const item of ["STR_EGGPLANT","STR_PUMPKIN","STR_GRAPES"]){stock(item,active(s.world,item)?7:8,"STR_SPIN_THE_WHEEL");research(item);}
  // A selected wheel coupon can be multiplied and upgraded via finite recipes.
  stock("STR_CASINO_KUPON_1",1,"STR_SPIN_THE_WHEEL");
  stock("STR_CASINO_KUPON_1",4,"STR_CASINO_KUPON_1_RECLAIM");
  stock("STR_CHOCOLATE",10,"STR_CASINO_KUPON_1_RECLAIM");research("STR_CHOCOLATE");
  for(let n=1;n<5;n++)stock("STR_CASINO_KUPON_"+(n+1),1,"STR_CASINO_KUPON_"+n+"_RECLAIM");
  stock("STR_GLAMOUR",36,"STR_CASINO_KUPON_5_RECLAIM");
  for(const item of ["STR_MELON","STR_BANANAS","STR_RED_PEPPER","STR_ORANGE","STR_GLAMOUR"])research(item);
  sourceStock("STR_GLAMOUR",36);research("STR_TROPHY_GAMBLER_PREQ");
  if(active(s.world,"STR_TROPHY_GAMBLER_PREQ")){stock("STR_TROPHY_GAMBLER",1,"STR_TROPHY_GAMBLER");research("STR_TROPHY_GAMBLER");}
 }
 if(active(s.world,TROPHY))step("STR_CAPTAINS_RANK_03",q=>rank(q,"STR_CAPTAINS_RANK_03"));
 // Newspaper encounter is independent of rank 3 and already attempted above.
 research("STR_NEWSPAPER");
 if(active(s.world,"STR_CAPTAINS_RANK_03")&&active(s.world,"STR_NEWSPAPER"))step("STR_CAPTAINS_RANK_04",q=>rank(q,"STR_CAPTAINS_RANK_04"));
 research("STR_CLOAKING_DEVICE");
 // Preserve gnome until its protected Shadowtech reward becomes available.
 if(!active(s.world,"STR_GNOME")&&!qty(s.world,"STR_GNOME")){
  research("STR_GNOME_MAD");research("STR_CHOCOLATE");sourceStock("STR_CHOCOLATE",9);
  stock("STR_NOOSE",8,"STR_NOOSE");stock("STR_MOONSHINE",7,"STR_MOONSHINE_XXX");
  sourceStock("STR_COINS",6);
  if(qty(s.world,"STR_COINS")<6)stock("STR_COINS",6,"STR_JUNK_PILE_EX");
  if(qty(s.world,"STR_GNOME_MAD")&&active(s.world,"STR_CHOCOLATE"))stock("STR_GNOME",1,"STR_GNOME_MAD_SALVAGE");
 }
 for(const id of researchTargets.slice(5))research(id);
 const mag=data.transformations.find(r=>r.id===MAG),m=s.world.soldiers.find(x=>x.id===member);
 const verdict=eligibleTransformation(mag,m.state,data,{mode:"current",researched:[...s.world.researched],disabled:[...s.world.disabled],baseFunctions:[...s.world.baseFunctions],items:s.world.items,funds:s.world.funds,commendations:m.commendations||{}});
 const researchCheckpoint=cp(s.world),trained=verdict.kind==="eligible"?applyOneShotTraining(data,s.world,member,MAG):null;
 assert.equal(exactStateHash(w),parent.worldHash);
 assert.deepEqual(w.soldiers.find(x=>x.id===member).state,m.state);
 const final=trained?.world||s.world,summary=summarizeCareer(final.soldiers.find(x=>x.id===member),data);
 const missing=researchTargets.filter(id=>!active(s.world,id)).map(id=>({id,dependencies:data.researchRules[id].dependencies.filter(k=>!active(s.world,k)),requires:data.researchRules[id].requires.filter(k=>!active(s.world,k))}));
 return {birth:t.birth,sourceWorldHash:parent.worldHash,sourceMonth:w.month,steps:s.steps,agenda,missing,verdict,researchCheckpoint,training:trained?{step:trained.step,checkpoint:cp(final)}:null,final:summary,checkpoint:cp(final)};
}
const runs=prior.runs.map(old=>({root:old.root,training:old.training.map(t=>runCase(old,t))}));
const cases=runs.flatMap(r=>r.training),summary={cases:cases.length,steps:cases.reduce((n,t)=>n+t.steps.length,0),researchCoverage:Object.fromEntries(researchTargets.map(id=>[id,cases.filter(t=>!t.missing.some(m=>m.id===id)).length])),gnomeStock:cases.filter(t=>t.checkpoint.world.items.STR_GNOME>0).length,magApplied:cases.filter(t=>t.training).length};
const output={schema:"ATLAS_FORWARD_SHADOW_CAREER_V4_43",actualGameCertified:false,normalizationComplete:false,inputs,rawSources,recipeAnchors,scope:"Continuation of V4.42; source-backed conditional newspaper recovery, finite manufacture and rank gates; no hourly economy or native replay.",researchTargets,runs,summary};
fs.writeFileSync("tools/data/overcap-forward-shadow-career-v4.json",JSON.stringify(output,null,2)+"\n");
console.log(JSON.stringify(summary));
for(const r of runs)for(const t of r.training)console.log(r.root,t.birth,JSON.stringify(t.agenda.filter(a=>a.edges||a.reason)).slice(0,1800));
