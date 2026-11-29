import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {ADVANCED_RECIPES} from "./atlas-overcap-forward-clock-v4-advanced-career.mjs";
import {createCohortClock} from "./atlas-overcap-forward-cohort-v4.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex");
const files={data:"public/data/soldiers-modern-index.json",forwardSupply:"tools/data/overcap-forward-supply-catalog-v2.json",forwardStartingBase:"tools/data/overcap-forward-starting-base-v3.json",forwardJunk:"tools/data/overcap-forward-junk-extraction-v3.json",facilities:"public/data/facilities-v2-index.json",items:"public/data/items-v2-index.json",manufacture:"public/data/manufacture-v2-index.json",score:"tools/data/overcap-forward-score-sources-v3.json",economy:"tools/data/overcap-forward-monthly-v4.json",prior:"tools/data/overcap-forward-plotting-timed-v4.json",origin:"public/data/soldier-acquisition-progression-20261102.json",sourceCatalog:"public/data/soldier-source-catalog.json",persuasion:"tools/data/overcap-forward-persuasion-sources-v3.json",captain:"tools/data/overcap-forward-captain-monthly-sources-v3.json",missions:"tools/data/overcap-forward-electronics-mission-sources-v3.json",bridge:"tools/data/overcap-forward-gdx-bridge-sources-v3.json"};
const bytes=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,fs.existsSync(p)?fs.readFileSync(p):execFileSync("git",["show","HEAD:"+p],{maxBuffer:80*1024*1024})]));
const data=JSON.parse(bytes.data);for(const k of ["forwardSupply","forwardStartingBase","forwardJunk"])data[k]=JSON.parse(bytes[k]);
const careerPath="tools/data/overcap-forward-career-timed-v4.json",careerBytes=fs.readFileSync(careerPath),careerPrior=JSON.parse(careerBytes);
const score=JSON.parse(bytes.score),prior=JSON.parse(bytes.prior),missionSource=JSON.parse(bytes.missions),bridgeSource=JSON.parse(bytes.bridge),economy={...JSON.parse(bytes.economy).economy,research:score.research};
assert.equal(prior.schema,"ATLAS_FORWARD_PLOTTING_TIMED_V4_12");
assert.equal(bridgeSource.sourceMetadataSha256,data.meta.source.metadataSha256);
const facilityFields=Object.fromEntries(JSON.parse(bytes.facilities).facilities.map(x=>[x.id,x.fields])),itemFields=Object.fromEntries(JSON.parse(bytes.items).items.map(x=>[x.id,x.fields])),manufactureFields=Object.fromEntries(JSON.parse(bytes.manufacture).entries.map(x=>[x.id,x.fields]));
const rulesDir=process.env.XPZ_RULES_DIR||"C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset",sourceCache=new Map();
function anchored(a){
 if(!sourceCache.has(a.file)){const b=fs.readFileSync(rulesDir+"/"+a.file);sourceCache.set(a.file,{sha:sha(b),lines:b.toString("utf8").split(/\r?\n/)});}
 const b=sourceCache.get(a.file);assert.equal(b.sha,a.sha256);return b.lines.slice(a.startLine-1,a.endLine).join("\n");
}
const persuasionSource=JSON.parse(bytes.persuasion);assert.equal(persuasionSource.sourceMetadataSha256,data.meta.source.metadataSha256);
for(const e of persuasionSource.events)anchored(e.anchor);
for(const sc of persuasionSource.scripts){anchored(sc.anchor);anchored(sc.weightsAnchor);}
const rawPurchase=anchored(persuasionSource.purchase.anchor);assert(rawPurchase.includes("transferTime: 960")&&rawPurchase.includes("costBuy: 50000")&&rawPurchase.includes("size: 75"));for(const r of persuasionSource.recipes)anchored(r.anchor);
const rawHall=fs.readFileSync(rulesDir+"/Piratez.rul"),rawHallText=rawHall.toString("utf8").replace(/\r/g,"");
const hall=rawHallText.split(/\n(?=  - type: )/).find(x=>x.startsWith("  - type: STR_MESS_HALL\n")&&x.includes("buildCost: 225000"));
assert(hall&&hall.includes("monthlyCost: 10000")&&hall.includes("labs: 1")&&hall.includes("buildTime: 14"));
economy.facilities.STR_MESS_HALL={monthlyCost:10000,labs:1,personnel:0,blockSha256:sha(hall)};
const catalog=JSON.parse(bytes.sourceCatalog);assert.deepEqual(catalog.sourceHashes,data.meta.source.rules);
data.originRows=JSON.parse(bytes.origin).rows;data.sourceItemIds=new Set(catalog.itemIds);
const captainSource=JSON.parse(bytes.captain);
function rawBlock(file,header,check){
 const b=fs.readFileSync(rulesDir+"/"+file),lines=b.toString("utf8").split(/\r?\n/);sourceCache.set(file,{sha:sha(b),lines});
 const matches=[];for(let i=0;i<lines.length;i++)if(lines[i]===header){let z=i+1;while(z<lines.length&&!/^  - |^[^\s#]/.test(lines[z]))z++;const body=lines.slice(i,z).join("\n");if(check(body))matches.push({file,sha256:sha(b),startLine:i+1,endLine:z,blockSha256:sha(body)});}
 assert.equal(matches.length,1,header);return matches[0];
}
const profiles=["direct:STR_SOLDIER_PEASANT","direct:STR_SOLDIER_S"].map(id=>data.profiles.find(p=>p.id===id));
const rawSources=profiles.map(p=>rawBlock("Piratez.rul","  - type: "+p.soldierType,b=>b.includes("costBuy: "+p.cost)&&b.includes("costSalary: "+p.salary)&&b.includes("transferTime: "+p.time)));
rawSources.push(rawBlock("Piratez_Transformations.rul","  - name: STR_MILITIA_TRAINING",b=>b.includes("cost: 7500")&&b.includes("recoveryTime: 14")&&b.includes("upperBoundAtStatCaps: true")&&b.includes("STR_SOLDIER_PEASANT")&&b.includes("STR_SOLDIER_DAMSEL")));
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;










const parentPath="tools/data/overcap-forward-kata-training-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_KATA_TRAINING_V4_23");
const BASIC="STR_BASIC_FIREARMS_TRAINING",KATA="STR_GUN_KATA_TRAINING",MIL="STR_MILITIA_TRAINING",MMA="STR_MMA_TRAINING",PRIZE="STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS",CREDIT="STR_TROPHY_CREDIT_MUTANT_ALLIANCE",DONATE="STR_BOUNTY_HUNTING_DONATION_MUTANT_ALLIANCE",C5="STR_CASINO_KUPON_5_RECLAIM";
for(const [id,cost,days,upkeep,labs,workshops] of [["STR_LIBRARY",1050000,18,40000,1,0],["STR_WORKSHOP",800000,32,75000,0,30]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops)));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
}
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const nativeArchive="tools/headless-simulator/native/oxce-source.tar.gz";
function nativeAnchor(path,needle){
 const b=execFileSync("tar",["-xOf",nativeArchive,path],{maxBuffer:20000000}),lines=b.toString("utf8").split(/\r?\n/),i=lines.findIndex(x=>x.includes(needle));assert(i>=0,needle);
 return {path,line:i+1,sha256:sha(b),excerpt:lines[i]};
}
const native={implicitOutput:nativeAnchor("./src/Mod/RuleManufacture.cpp","_producedItemsNames[name] = 1;")};
const extraRecipes=[C5,DONATE,PRIZE];
for(const id of [...new Set([...ADVANCED_RECIPES,...extraRecipes])]){
 const f=manufactureFields[id],a=rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k)));rawSources.push(a);
 if(id===PRIZE){
  assert(!/^    (?:producedItems|randomProducedItems|spawnedPersonType|producedCraft|refNode):/m.test(anchored(a)));
  assert(f.producedItems===undefined&&!f.randomProducedItems?.length&&itemFields[id]);
  manufactureFields[id]={...f,producedItems:{[id]:1}};
 }
}
assert.equal(manufactureFields[DONATE].cost,100000);assert.equal(manufactureFields[DONATE].producedItems[CREDIT],10);
assert.equal(manufactureFields[PRIZE].requiredItems[CREDIT],300);
rawSources.push(rawBlock("Piratez.rul","  - name: "+PRIZE,b=>b.includes("cost: 3")&&b.includes("needItem: true")&&b.includes("destroyItem: true")&&b.includes(PRIZE+"_PREQ")));
const rules=data.researchRules;
const trainingRules=Object.fromEntries([BASIC,KATA,MIL,MMA].map(id=>[id,data.transformations.find(t=>t.id===id)]));
for(const [id,t] of Object.entries(trainingRules)){
 assert(t);
 rawSources.push(rawBlock("Piratez_Transformations.rul","  - name: "+id,b=>b.includes("cost: "+t.cost)&&b.includes("recoveryTime: "+t.recoveryTime)&&t.allowedSoldierTypes.every(k=>b.includes("- "+k))));
}
rawSources.push(rawBlock("Piratez_Bonuses.rul","  - name: "+MMA,b=>b.includes("stamina: 1")));
assert.equal(trainingRules[MMA].flatOverallStatChange.psiStrength,1);
assert.equal(trainingRules[KATA].requiredMinStats.psiStrength,42);
const step=id=>({id,expect:"complete"}),reject=(id,reason)=>({id,expect:"blocked",reason});
const plan=[
 {id:"pea20",body:"STR_SOLDIER_PEASANT",psi:20,steps:[step(BASIC),step(MIL),reject(KATA,"psi")]},
 {id:"lamia42",body:"STR_SOLDIER_LAMIA",psi:42,steps:[step(BASIC),reject(KATA,"body")]},
 {id:"loknar42",body:"STR_SOLDIER_LOKNAR",psi:42,steps:[step(BASIC),step(KATA)]},
 {id:"s42",body:"STR_SOLDIER_S",psi:42,steps:[step(BASIC),step(KATA),step(MMA)]},
 {id:"s41",body:"STR_SOLDIER_S",psi:41,steps:[step(BASIC),reject(KATA,"psi"),step(MMA),step(KATA)]},
 {id:"s40",body:"STR_SOLDIER_S",psi:40,steps:[step(BASIC),step(MMA),reject(KATA,"psi")]},
 {id:"m42",body:"STR_SOLDIER_M",psi:42,steps:[step(BASIC),step(KATA),step(MMA)]},
 {id:"m41",body:"STR_SOLDIER_M",psi:41,steps:[step(BASIC),reject(KATA,"psi"),step(MMA),step(KATA)]}
];
for(const id of [...new Set(plan.map(p=>p.body))]){
 const p=data.profiles.find(p=>p.id==="direct:"+id);assert(p);
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("costBuy: "+p.cost)&&b.includes("costSalary: "+p.salary)&&b.includes("transferTime: "+p.time)&&p.requires.every(k=>b.includes(k))&&(p.monthlyBuyLimit===null?!b.includes("monthlyBuyLimit:"):b.includes("monthlyBuyLimit: "+p.monthlyBuyLimit)));
 rawSources.push(a);
}
const plannedBatches=[[C5,"STR_CASINO_KUPON_5",7,2],[C5,"STR_TREASURE_CHEST",1,8],[C5,"STR_GLAMOUR",36,1]];
const runs=[];
for(const old of parent.runs.slice(0,process.env.XPZ_PILOT==="1"?1:4)){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];const originBefore=encode(s.world.soldiers.find(x=>x.id==="origin")),priorResearch=new Set(s.world.researched),priorMonths=s.monthlyLedger.length,startFunds=s.world.funds,startSoldiers=s.soldiers;
 const monthlyInput=Object.fromEntries(Array.from({length:8},(_,i)=>[43+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const clock=createCohortClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:50,additionalRecipes:extraRecipes});
 clock.initializeCohort(s);
 const startDate=clock.stamp(s),batches=[],cursor=Object.fromEntries(plan.map(p=>[p.id,0])),observations=[];
 let idx=0,donated=false,prizeOrdered=false,reason="HORIZON";
 function batch(id,item,n,count){
  const r=clock.recipes.find(r=>r.id===id),outcome=r.outcomes.findIndex(o=>(Number(o.items[item]||0)+Number(r.fixed[item]||0))===n);
  assert(outcome>=0,id+":"+item);
  clock.manufactureSelectedBatch(s,id,outcome,count,Math.min(s.engineers,s.workshopCapacity-r.space));
  batches.push({date:clock.stamp(s),id,item,n,count,outcome,weight:r.outcomes[outcome].weight,totalWeight:r.totalWeight});
 }
 for(const p of plan)clock.orderMember(s,p.id,"direct:"+p.body,p.psi);
 for(let day=0;day<90;day++){
  try{
   clock.flush(s);
   if((s.elapsedHours+12)%24===0){
    if((s.world.items.STR_TREASURE_CHEST||0)>0)clock.sell(s,"STR_TREASURE_CHEST",s.world.items.STR_TREASURE_CHEST);
    if(!s.industry.length){
     if(idx<plannedBatches.length){batch(...plannedBatches[idx++]);}
     else if(!donated){clock.manufactureBatch(s,DONATE,30);donated=true;}
     else if(!prizeOrdered){clock.produce(s,PRIZE,PRIZE,1);prizeOrdered=true;}
    }
    if(prizeOrdered&&!active(s,PRIZE)&&clock.available(s)>0&&!s.projects.length&&clock.options(s).some(o=>o.action.type==="research"&&o.action.id===PRIZE))clock.begin(s,PRIZE,1,50);
    for(const p of plan){
     const i=cursor[p.id];if(i>=p.steps.length||s.cohort.training.some(t=>t.memberId===p.id))continue;
     const stats=clock.memberStats(s,p.id);if(!stats||stats.status!=="healthy")continue;
     const a=p.steps[i];if(a.id===MMA&&!active(s,PRIZE))continue;
     const v=clock.verdictMember(s,p.id,a.id);
     const result=clock.trainMember(s,p.id,a.id);
     assert.equal(result,a.expect==="complete","COHORT_EXPECTED_GATE:"+p.id+":"+a.id+":"+JSON.stringify(v.blockers));
     if(!result){
      const t=trainingRules[a.id];
      assert(a.reason==="body"?!t.allowedSoldierTypes.includes(stats.body):stats.effective.psiStrength<t.requiredMinStats.psiStrength);
      observations.push({memberId:p.id,training:a.id,reason:a.reason,at:clock.stamp(s),psi:stats.effective.psiStrength,body:stats.body,blockers:v.blockers||[]});
     }
     cursor[p.id]++;
    }
   }
   if(plan.every(p=>cursor[p.id]===p.steps.length)&&s.cohort.training.length===0&&s.cohort.orders.every(o=>o.arrived)&&active(s,PRIZE)&&s.projects.length===0&&!s.industry.length){reason="COHORT_TRAINING_RECOVERED";break;}
   clock.tick(s);
  }catch(e){reason=e.message;break;}
 }
 const monthly=s.monthlyLedger.slice(priorMonths),state=encode({...s,trace:undefined});
 const spend=s.trace.filter(t=>["careerTrainingStart","cohortHireOrder","cohortTrainingStart","manufactureStart","constructionStart","purchaseOrder","hireOrder"].includes(t.type)).reduce((n,t)=>n+t.cost,0);
 const income=s.trace.filter(t=>t.type==="stockSale").reduce((n,t)=>n+t.income,0);
 const eventFunds=s.trace.filter(t=>t.type==="persuasionEventResolved").reduce((n,t)=>n+t.funds,0);
 assert.equal(startFunds+income-spend+eventFunds+monthly.reduce((n,r)=>n+r.countryFunding-r.maintenance+r.bonus,0),s.world.funds);
 assert(s.trace.every((t,i)=>!i||t.elapsedHours>=s.trace[i-1].elapsedHours));assert.deepEqual(encode(s.world.soldiers.find(x=>x.id==="origin")),originBefore);
 assert.equal(s.soldiers,startSoldiers+s.cohort.orders.length);
 const members=plan.map(p=>{
  const stats=clock.memberStats(s,p.id),completed=s.cohort.completed.filter(t=>t.memberId===p.id);
  return {id:p.id,body:p.body,birthPsi:p.psi,planned:p.steps,cursor:cursor[p.id],stats,completed,blocked:observations.filter(x=>x.memberId===p.id),kata:completed.some(t=>t.id===KATA),mma:completed.some(t=>t.id===MMA),totalCost:s.cohort.orders.find(x=>x.id===p.id).cost+completed.reduce((n,t)=>n+t.cost,0)};
 });
 const completedNew=[...s.world.researched].filter(k=>!priorResearch.has(k)).sort();
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,income,spend,cohortPayroll:s.cohort.salary,completedNew,prize:active(s,PRIZE),donations:s.trace.filter(t=>t.type==="manufactureComplete"&&t.id===DONATE).length,credits:s.world.items[CREDIT]||0,batches,members,observations,monthly,originUnchanged:true,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);
 console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,prize:report.prize,donations:report.donations,credits:report.credits,cohortPayroll:report.cohortPayroll,members:members.map(m=>[m.id,m.stats?.effective.psiStrength,m.completed.map(t=>t.id),m.stats?.status]),observations:observations.map(o=>[o.memberId,o.reason,o.psi]),monthly:monthly.map(m=>[m.month,m.cohortPayroll,m.rating,m.after])}));
}
const out={schema:"ATLAS_FORWARD_COHORT_V4_24",actualGameCertified:false,normalizationComplete:false,scope:"One shared V4.23 campaign continuation per starting root, eight additionally recruited soldiers. Conditional selected birth psi rolls, source-based donation and reward, exact-model deterministic transformations and recovery. Explicit negative controls for unsupported body and psi. No changes to origin, no ideological branch switch. Purchase limits cover modeled orders only; native tactical/campaign and RNG are unverified.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes)},rawSources,native,plan,plannedBatches,runs,summary:{runs:runs.length,complete:runs.filter(r=>r.reason==="COHORT_TRAINING_RECOVERED").length,memberPaths:runs.reduce((n,r)=>n+r.members.length,0),kataPaths:runs.reduce((n,r)=>n+r.members.filter(m=>m.kata).length,0),mmaPaths:runs.reduce((n,r)=>n+r.members.filter(m=>m.mma).length,0),blockedGates:runs.reduce((n,r)=>n+r.observations.length,0),distinctNewResearch:new Set(runs.flatMap(r=>r.completedNew)).size}};
fs.writeFileSync(process.env.XPZ_PILOT==="1"?"tools/data/overcap-forward-cohort-v4-pilot.json":"tools/data/overcap-forward-cohort-v4.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(out.summary));
