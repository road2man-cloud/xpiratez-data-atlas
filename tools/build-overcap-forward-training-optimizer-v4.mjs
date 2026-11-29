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











import {selectedBirth,optimizeTrainingOrders} from "./atlas-overcap-forward-training-optimizer-v4.mjs";
import {STAT_KEYS} from "../public/soldiers/modern/eligibility.js";

const parentPath="tools/data/overcap-forward-gladiator-order-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_GLADIATOR_ORDER_V4_25");
const BASIC="STR_BASIC_FIREARMS_TRAINING",KATA="STR_GUN_KATA_TRAINING",MMA="STR_MMA_TRAINING",GLAD="STR_GLADIATOR_TRAINING",MIL="STR_MILITIA_TRAINING",DEN="STR_BEAST_DEN",C5="STR_CASINO_KUPON_5_RECLAIM";
const candidateIds=[BASIC,KATA,MMA,GLAD,MIL];
for(const [id,cost,days,upkeep,labs,workshops] of [["STR_LIBRARY",1050000,18,40000,1,0],["STR_WORKSHOP",800000,32,75000,0,30],[DEN,225000,14,5000,0,0]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops)));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
}
const nativeArchive="tools/headless-simulator/native/oxce-source.tar.gz";
function nativeAnchor(path,needle){
 const b=execFileSync("tar",["-xOf",nativeArchive,path],{maxBuffer:20000000}),lines=b.toString("utf8").split(/\r?\n/),i=lines.findIndex(x=>x.includes(needle));assert(i>=0,needle);
 return {path,line:i+1,sha256:sha(b),excerpt:lines[i]};
}
const native={birthPsi:nativeAnchor("./src/Savegame/Soldier.cpp","_initialStats.psiStrength = RNG::generate(minStats.psiStrength, maxStats.psiStrength);"),birthBravery:nativeAnchor("./src/Savegame/Soldier.cpp","_initialStats.bravery = RNG::generate(minStats.bravery/10, maxStats.bravery/10)*10;"),birthPsiSkill:nativeAnchor("./src/Savegame/Soldier.cpp","_initialStats.psiSkill = minStats.psiSkill;"),transform:nativeAnchor("./src/Savegame/Soldier.cpp","UnitStats Soldier::calculateStatChanges(")};
const extraRecipes=[C5];
for(const id of [...new Set([...ADVANCED_RECIPES,...extraRecipes])]){
 const f=manufactureFields[id],a=rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k)));rawSources.push(a);
}
const tr=Object.fromEntries(candidateIds.map(id=>[id,data.transformations.find(t=>t.id===id)]));
for(const [id,t] of Object.entries(tr)){
 assert(t);rawSources.push(rawBlock("Piratez_Transformations.rul","  - name: "+id,b=>b.includes("cost: "+t.cost)&&b.includes("recoveryTime: "+t.recoveryTime)&&t.allowedSoldierTypes.every(k=>b.includes("- "+k))));
 if(t.soldierBonusType){const bonus=data.bonuses.find(b=>b.id===t.soldierBonusType);assert(bonus);rawSources.push(rawBlock("Piratez_Bonuses.rul","  - name: "+bonus.id,b=>b.includes("stats:")&&Object.entries(bonus.stats).filter(([k,n])=>n).every(([k,n])=>b.includes(k+": "+n))));}
}
const bodies=["STR_SOLDIER_PEASANT","STR_SOLDIER_LAMIA","STR_SOLDIER_LOKNAR","STR_SOLDIER_S","STR_SOLDIER_M"];
const profilesByBody=Object.fromEntries(bodies.map(id=>[id,data.profiles.find(p=>p.id==="direct:"+id)]));
for(const [id,p] of Object.entries(profilesByBody)){
 assert(p);const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("costBuy: "+p.cost)&&b.includes("costSalary: "+p.salary)&&b.includes("transferTime: "+p.time)&&p.requires.every(k=>b.includes(k)));
 rawSources.push(a);const raw=anchored(a);
 for(const section of ["minStats","maxStats"]){
  const values=raw.split("    "+section+":\n")[1]?.split(/\n    (?!  )/)[0];assert(values,section);
  const parsed=Object.fromEntries([...values.matchAll(/^      (\w+): (-?\d+)$/gm)].map(m=>[m[1],Number(m[2])]));
  const expected=p.initialStatsBeforeTraits[section==="minStats"?"min":"max"];
  for(const k of STAT_KEYS)assert.equal(k==="psiSkill"&&section==="maxStats"?p.initialStatsBeforeTraits.min[k]:parsed[k],expected[k],id+":"+section+":"+k);
 }
}
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const plannedBatches=[...Array.from({length:3},()=>[C5,"STR_CASINO_KUPON_5",7,1]),[C5,"STR_TREASURE_CHEST",1,17]];
const campaign=JSON.parse(JSON.stringify(parent.runs[0].checkpoint.state),revive);
const cases=[];
function searchCase(body,tag,birth){
 const p=profilesByBody[body],m=selectedBirth(data,p.id,birth),search=optimizeTrainingOrders(data,campaign.world,m,candidateIds);
 assert(search.exhaustive);
 cases.push({id:body+":"+tag,body,tag,birth:m.state.initialStats,search});
}
for(const [body,p] of Object.entries(profilesByBody)){
 const lo=p.initialStatsBeforeTraits.min,hi=p.initialStatsBeforeTraits.max;
 const midpoint=Object.fromEntries(STAT_KEYS.map(k=>[k,k==="bravery"?Math.floor((lo[k]+hi[k])/20)*10:Math.floor((lo[k]+hi[k])/2)]));
 searchCase(body,"MIN",lo);searchCase(body,"MID",midpoint);searchCase(body,"MAX",hi);
 // Keep other birth statistics at MAX to isolate the actual psi threshold.
 for(const psi of [40,41,42,43])if(psi>=lo.psiStrength&&psi<=hi.psiStrength)searchCase(body,"PSI_"+psi,{...hi,psiStrength:psi});
}
const existing=campaign.world.soldiers.map(m=>({id:m.id,body:m.state.soldierType,search:optimizeTrainingOrders(data,campaign.world,m,candidateIds)}));
const replayCases=["STR_SOLDIER_PEASANT:MAX","STR_SOLDIER_S:MAX","STR_SOLDIER_M:MAX"].map(id=>cases.find(x=>x.id===id));
assert(replayCases.every(c=>c&&c.search.best.path.length>0));
const plan=replayCases.map((c,i)=>({id:"optimizer-"+i,caseId:c.id,body:c.body,birth:c.birth,expected:c.search.best}));
const runs=[];
for(const old of parent.runs.slice(0,process.env.XPZ_PILOT==="1"?1:4)){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];assert(s.cohort&&s.cohort.training.length===0&&s.cohort.orders.every(o=>o.arrived));
 const priorMembers=Object.fromEntries(s.world.soldiers.map(m=>[m.id,encode(m)])),priorTraining=s.cohort.completed.length,priorMonths=s.monthlyLedger.length,startFunds=s.world.funds,startSoldiers=s.soldiers,priorPayroll=s.cohort.salary;
 const monthlyInput=Object.fromEntries(Array.from({length:10},(_,i)=>[49+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const clock=createCohortClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:58,additionalRecipes:extraRecipes});
 const startDate=clock.stamp(s),batches=[],cursor=Object.fromEntries(plan.map(p=>[p.id,0]));
 let idx=0,reason="HORIZON";
 function batch(id,item,n,count){
  const r=clock.recipes.find(r=>r.id===id),outcome=r.outcomes.findIndex(o=>(Number(o.items[item]||0)+Number(r.fixed[item]||0))===n);
  assert(outcome>=0,id+":"+item);clock.manufactureSelectedBatch(s,id,outcome,count,Math.min(s.engineers,s.workshopCapacity-r.space));
  batches.push({date:clock.stamp(s),id,item,n,count,outcome,weight:r.outcomes[outcome].weight,totalWeight:r.totalWeight});
 }
 for(const p of plan){const {psiStrength,...rest}=p.birth;clock.orderMember(s,p.id,"direct:"+p.body,psiStrength,rest);}
 for(let day=0;day<160;day++){
  try{
   clock.flush(s);
   if((s.elapsedHours+12)%24===0){
    if((s.world.items.STR_TREASURE_CHEST||0)>0)clock.sell(s,"STR_TREASURE_CHEST",s.world.items.STR_TREASURE_CHEST);
    if(!s.industry.length&&idx<plannedBatches.length)batch(...plannedBatches[idx++]);
    for(const p of plan){
     const i=cursor[p.id];if(i>=p.expected.path.length||s.cohort.training.some(t=>t.memberId===p.id))continue;
     const stats=clock.memberStats(s,p.id);if(!stats||stats.status!=="healthy")continue;
     if(i===0){const m=s.world.soldiers.find(m=>m.id===p.id),q=optimizeTrainingOrders(data,s.world,m,candidateIds);assert(q.exhaustive);assert.deepEqual(q.best.path,p.expected.path);assert.deepEqual(q.best.stats,p.expected.stats);}
     const id=p.expected.path[i];assert(clock.trainMember(s,p.id,id),"OPTIMIZED_STEP_REJECTED:"+p.id+":"+id);cursor[p.id]++;
    }
   }
   if(plan.every(p=>cursor[p.id]===p.expected.path.length)&&!s.cohort.training.length&&s.cohort.orders.every(o=>o.arrived)&&!s.industry.length&&idx===plannedBatches.length){reason="OPTIMIZED_COHORT_RECOVERED";break;}
   clock.tick(s);
  }catch(e){reason=e.message;break;}
 }
 const monthly=s.monthlyLedger.slice(priorMonths),state=encode({...s,trace:undefined}),training=s.cohort.completed.slice(priorTraining);
 const spend=s.trace.filter(t=>["cohortHireOrder","cohortTrainingStart","manufactureStart","constructionStart","purchaseOrder","hireOrder"].includes(t.type)).reduce((n,t)=>n+t.cost,0);
 const income=s.trace.filter(t=>t.type==="stockSale").reduce((n,t)=>n+t.income,0);
 const eventFunds=s.trace.filter(t=>t.type==="persuasionEventResolved").reduce((n,t)=>n+t.funds,0);
 assert.equal(startFunds+income-spend+eventFunds+monthly.reduce((n,r)=>n+r.countryFunding-r.maintenance+r.bonus,0),s.world.funds);
 assert(s.trace.every((t,i)=>!i||t.elapsedHours>=s.trace[i-1].elapsedHours));for(const [id,m] of Object.entries(priorMembers))assert.deepEqual(encode(s.world.soldiers.find(x=>x.id===id)),m);
 assert.equal(s.soldiers,startSoldiers+plan.length);
 const members=plan.map(p=>{
  const stats=clock.memberStats(s,p.id),completed=training.filter(t=>t.memberId===p.id),matches=!!stats&&JSON.stringify(stats)===JSON.stringify(p.expected.stats)&&JSON.stringify(completed.map(t=>t.id))===JSON.stringify(p.expected.path);
  if(reason==="OPTIMIZED_COHORT_RECOVERED"){assert(matches,p.id+":OPTIMIZER_REPLAY_MISMATCH");assert.equal(completed.reduce((n,t)=>n+t.recoveryDays,0),p.expected.days);assert.equal(completed.reduce((n,t)=>n+t.cost,0),p.expected.cost);}
  return {id:p.id,caseId:p.caseId,body:p.body,birth:p.birth,expected:p.expected,stats,completed,matches,cursor:cursor[p.id]};
 });
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,income,spend,cohortPayroll:s.cohort.salary,additionalPayroll:s.cohort.salary-priorPayroll,batches,members,monthly,priorMembersPreserved:true,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,members:members.map(m=>[m.id,m.expected.score,m.expected.path,m.matches,m.expected.rawExcess,m.expected.effectiveExcess]),monthly:monthly.map(m=>[m.month,m.cohortPayroll,m.rating,m.after])}));
}
const out={schema:"ATLAS_FORWARD_TRAINING_OPTIMIZER_V4_26",actualGameCertified:false,normalizationComplete:false,scope:"Exhaustive permutations and prefixes of five specified unlocked deterministic one-shot transformations for explicitly selected birth vectors and existing members. Objective excludes mana. Pareto dimensions are score, training recovery days and cost, not birth probability, campaign payroll or combat performance. Three selected MAX cases replayed on shared campaign in four roots with hire, funding, training and recovery. No global optimum claim, no native game certification.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes)},rawSources,native,candidateIds,cases,existing,plan,plannedBatches,runs,summary:{runs:runs.length,complete:runs.filter(r=>r.reason==="OPTIMIZED_COHORT_RECOVERED").length,birthCases:cases.length,existingCases:existing.length,enumeratedOrders:cases.concat(existing).reduce((n,c)=>n+c.search.nodes,0),replayed:runs.reduce((n,r)=>n+r.members.filter(m=>m.matches).length,0),rawOvercapBirthCases:cases.filter(c=>Object.keys(c.search.best.rawExcess).length).length,effectiveOvercapBirthCases:cases.filter(c=>Object.keys(c.search.best.effectiveExcess).length).length}};
fs.writeFileSync(process.env.XPZ_PILOT==="1"?"tools/data/overcap-forward-training-optimizer-v4-pilot.json":"tools/data/overcap-forward-training-optimizer-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(out.summary));
