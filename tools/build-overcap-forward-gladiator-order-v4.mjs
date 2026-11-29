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











const parentPath="tools/data/overcap-forward-cohort-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_COHORT_V4_24");
const BASIC="STR_BASIC_FIREARMS_TRAINING",KATA="STR_GUN_KATA_TRAINING",MMA="STR_MMA_TRAINING",GLAD="STR_GLADIATOR_TRAINING",DEN="STR_BEAST_DEN",SAMPLE="STR_SLAVE_GLADIATRIX",C4="STR_CASINO_KUPON_4_RECLAIM",C5="STR_CASINO_KUPON_5_RECLAIM";
for(const [id,cost,days,upkeep,labs,workshops] of [["STR_LIBRARY",1050000,18,40000,1,0],["STR_WORKSHOP",800000,32,75000,0,30],[DEN,225000,14,5000,0,0]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops))&&(id!==DEN||b.includes("provideBaseFunc: [DEN]")));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
}
assert.deepEqual(data.forwardSupply.facilities[DEN],{id:DEN,research:[DEN],requires:[],provides:["DEN"],cost:225000,days:14,size:1});
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const extraRecipes=[C4,C5];
for(const id of [...new Set([...ADVANCED_RECIPES,...extraRecipes])]){
 const f=manufactureFields[id],a=rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k)));rawSources.push(a);
}
const rules=data.researchRules;
for(const id of [DEN,SAMPLE,GLAD]){
 const r=rules[id];assert(r);rawSources.push(rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("cost: "+r.cost)&&r.dependencies.every(k=>b.includes(k))&&(!r.needItem||b.includes("needItem: true"))&&(!r.destroyItem||b.includes("destroyItem: true"))));
}
const tr=Object.fromEntries([BASIC,KATA,MMA,GLAD].map(id=>[id,data.transformations.find(t=>t.id===id)]));
for(const [id,t] of Object.entries(tr)){
 assert(t);rawSources.push(rawBlock("Piratez_Transformations.rul","  - name: "+id,b=>b.includes("cost: "+t.cost)&&b.includes("recoveryTime: "+t.recoveryTime)&&t.allowedSoldierTypes.every(k=>b.includes("- "+k))));
}
rawSources.push(rawBlock("Piratez_Bonuses.rul","  - name: "+GLAD,b=>b.includes("psiStrength: -1")&&b.includes("strength: 1")&&b.includes("tu: 1")&&b.includes("mana: -3")));
assert.equal(tr[GLAD].traitStats.psiStrength,-1);assert.equal(tr[MMA].flatOverallStatChange.psiStrength,1);assert.equal(tr[KATA].requiredMinStats.psiStrength,42);
assert.deepEqual(tr[GLAD].requiresBaseFunc,["DEN"]);
const recruits=[
 {id:"s41-kata-first",body:"STR_SOLDIER_S",psi:41,birth:{stamina:44,bravery:20,strength:30},steps:[BASIC,MMA,KATA,GLAD],kata:true},
 {id:"s41-glad-first",body:"STR_SOLDIER_S",psi:41,birth:{stamina:44,bravery:20,strength:30},steps:[BASIC,MMA,GLAD,KATA],kata:false},
 {id:"m41-kata-first",body:"STR_SOLDIER_M",psi:41,birth:{strength:30},steps:[BASIC,MMA,KATA,GLAD],kata:true},
 {id:"m41-glad-first",body:"STR_SOLDIER_M",psi:41,birth:{strength:30},steps:[BASIC,MMA,GLAD,KATA],kata:false}
];
for(const id of [...new Set(recruits.map(p=>p.body))]){
 const p=data.profiles.find(p=>p.id==="direct:"+id);assert(p);
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("costBuy: "+p.cost)&&b.includes("costSalary: "+p.salary)&&b.includes("transferTime: "+p.time)&&p.requires.every(k=>b.includes(k))&&b.includes("monthlyBuyLimit: "+p.monthlyBuyLimit));rawSources.push(a);
}
const plan=[...recruits,{id:"lamia42",existing:true,body:"STR_SOLDIER_LAMIA",steps:[GLAD],kata:false}];
const negativeControls=["origin","pea20","loknar42","s42","m42"];
const plannedBatches=[[C4,SAMPLE,1,1],[C5,"STR_CASINO_KUPON_5",7,2],[C5,"STR_TREASURE_CHEST",1,18]];
const runs=[];
for(const old of parent.runs.slice(0,process.env.XPZ_PILOT==="1"?1:4)){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];assert(s.cohort&&s.cohort.training.length===0&&s.cohort.orders.every(o=>o.arrived));
 const priorMembers=Object.fromEntries(s.world.soldiers.map(m=>[m.id,encode(m)])),priorTraining=s.cohort.completed.length,priorResearch=new Set(s.world.researched),priorMonths=s.monthlyLedger.length,startFunds=s.world.funds,startSoldiers=s.soldiers,priorPayroll=s.cohort.salary;
 const monthlyInput=Object.fromEntries(Array.from({length:10},(_,i)=>[45+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const clock=createCohortClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:54,additionalRecipes:extraRecipes});
 const startDate=clock.stamp(s),batches=[],cursor=Object.fromEntries(plan.map(p=>[p.id,0])),observations=[];
 let idx=0,reason="HORIZON",controlsDone=false;
 function batch(id,item,n,count){
  const r=clock.recipes.find(r=>r.id===id),outcome=r.outcomes.findIndex(o=>(Number(o.items[item]||0)+Number(r.fixed[item]||0))===n);
  assert(outcome>=0,id+":"+item);clock.manufactureSelectedBatch(s,id,outcome,count,Math.min(s.engineers,s.workshopCapacity-r.space));
  batches.push({date:clock.stamp(s),id,item,n,count,outcome,weight:r.outcomes[outcome].weight,totalWeight:r.totalWeight});
 }
 clock.build(s,DEN);
 for(const p of recruits)clock.orderMember(s,p.id,"direct:"+p.body,p.psi,p.birth);
 for(let day=0;day<160;day++){
  try{
   clock.flush(s);
   if((s.elapsedHours+12)%24===0){
    if((s.world.items.STR_TREASURE_CHEST||0)>0)clock.sell(s,"STR_TREASURE_CHEST",s.world.items.STR_TREASURE_CHEST);
    if(!s.industry.length&&idx<plannedBatches.length)batch(...plannedBatches[idx++]);
    if(clock.available(s)>0&&!s.projects.length){
     for(const id of [SAMPLE,GLAD]){
      if(!active(s,id)&&clock.options(s).some(o=>o.action.type==="research"&&o.action.id===id)){
       clock.begin(s,id,Math.min(clock.available(s),Math.max(1,Math.floor(rules[id].cost/2))),50);break;
      }
     }
    }
    const gladReady=active(s,GLAD)&&s.world.baseFunctions.has("DEN");
    if(gladReady&&!controlsDone){
     for(const id of negativeControls){
      const stats=clock.memberStats(s,id),v=clock.verdictMember(s,id,GLAD);
      assert.equal(v.kind,"blocked","GLAD_CONTROL_EXPECT_BLOCKED:"+id);
      const bodyBlocked=!tr[GLAD].allowedSoldierTypes.includes(stats.body),missing=Object.entries(tr[GLAD].requiredMinStats).filter(([k,n])=>stats.effective[k]<n).map(([k,n])=>({stat:k,value:stats.effective[k],required:n}));
      assert(bodyBlocked||missing.length);
      assert.equal(clock.trainMember(s,id,GLAD),false);
      observations.push({memberId:id,training:GLAD,reason:bodyBlocked?"body":"minimumStats",missing,blockers:v.blockers,at:clock.stamp(s)});
     }
     controlsDone=true;
    }
    for(const p of plan){
     const i=cursor[p.id];if(i>=p.steps.length||s.cohort.training.some(t=>t.memberId===p.id))continue;
     const stats=clock.memberStats(s,p.id);if(!stats||stats.status!=="healthy")continue;
     const id=p.steps[i];if(id===GLAD&&!gladReady)continue;
     const blocked=id===KATA&&!p.kata;
     const v=clock.verdictMember(s,p.id,id);const result=clock.trainMember(s,p.id,id);
     assert.equal(result,!blocked,"GLAD_ORDER_GATE:"+p.id+":"+id+":"+JSON.stringify(v.blockers));
     if(blocked){
      assert(stats.effective.psiStrength===41&&tr[KATA].requiredMinStats.psiStrength===42);
      observations.push({memberId:p.id,training:id,reason:"postGladiatorPsi",psi:stats.effective.psiStrength,requiredPsi:42,blockers:v.blockers,at:clock.stamp(s)});
     }
     cursor[p.id]++;
    }
   }
   if(controlsDone&&plan.every(p=>cursor[p.id]===p.steps.length)&&s.cohort.training.length===0&&s.cohort.orders.every(o=>o.arrived)&&active(s,GLAD)&&!s.projects.length&&!s.industry.length&&!s.construction.length&&idx===plannedBatches.length){reason="GLADIATOR_ORDER_PATHS_RECOVERED";break;}
   clock.tick(s);
  }catch(e){reason=e.message;break;}
 }
 const monthly=s.monthlyLedger.slice(priorMonths),state=encode({...s,trace:undefined}),training=s.cohort.completed.slice(priorTraining);
 const spend=s.trace.filter(t=>["cohortHireOrder","cohortTrainingStart","manufactureStart","constructionStart","purchaseOrder","hireOrder"].includes(t.type)).reduce((n,t)=>n+t.cost,0);
 const income=s.trace.filter(t=>t.type==="stockSale").reduce((n,t)=>n+t.income,0);
 const eventFunds=s.trace.filter(t=>t.type==="persuasionEventResolved").reduce((n,t)=>n+t.funds,0);
 assert.equal(startFunds+income-spend+eventFunds+monthly.reduce((n,r)=>n+r.countryFunding-r.maintenance+r.bonus,0),s.world.funds);
 assert(s.trace.every((t,i)=>!i||t.elapsedHours>=s.trace[i-1].elapsedHours));
 for(const [id,m] of Object.entries(priorMembers))if(id!=="lamia42")assert.deepEqual(encode(s.world.soldiers.find(x=>x.id===id)),m);
 assert.equal(s.soldiers,startSoldiers+recruits.length);
 const members=plan.map(p=>{const stats=clock.memberStats(s,p.id),completed=training.filter(t=>t.memberId===p.id);return {id:p.id,body:p.body,existing:!!p.existing,birth:p.birth,psi:p.psi,steps:p.steps,cursor:cursor[p.id],stats,completed,blocked:observations.filter(x=>x.memberId===p.id),kata:completed.some(t=>t.id===KATA),gladiator:completed.some(t=>t.id===GLAD)};});
 const completedNew=[...s.world.researched].filter(k=>!priorResearch.has(k)).sort();
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,income,spend,cohortPayroll:s.cohort.salary,additionalPayroll:s.cohort.salary-priorPayroll,completedNew,facility:s.grid.find(f=>f.id===DEN),research:active(s,GLAD),batches,members,observations,monthly,priorMembersPreservedExceptPlannedLamia:true,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,facility:report.facility,research:report.research,newResearch:completedNew,members:members.map(m=>[m.id,m.stats?.effective.psiStrength,m.completed.map(t=>t.id),m.stats?.status]),observations:observations.map(o=>[o.memberId,o.reason,o.psi]),monthly:monthly.map(m=>[m.month,m.cohortPayroll,m.rating,m.after])}));
}
const out={schema:"ATLAS_FORWARD_GLADIATOR_ORDER_V4_25",actualGameCertified:false,normalizationComplete:false,scope:"Four shared-campaign continuations. Source-anchored specimen lottery, construction, research and deterministic transformation recovery. Four new recruits with selected native in-range birth rolls; paired training-order comparison plus existing Lamia. Other prior soldiers remain unchanged. Native battle, medical recovery modifiers, inventory maintenance and complete campaign simulation are not certified.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes)},rawSources,plan,negativeControls,plannedBatches,runs,summary:{runs:runs.length,complete:runs.filter(r=>r.reason==="GLADIATOR_ORDER_PATHS_RECOVERED").length,memberPaths:runs.reduce((n,r)=>n+r.members.length,0),gladiatorPaths:runs.reduce((n,r)=>n+r.members.filter(m=>m.gladiator).length,0),kataPaths:runs.reduce((n,r)=>n+r.members.filter(m=>m.kata).length,0),blockedOrder:runs.reduce((n,r)=>n+r.observations.filter(o=>o.reason==="postGladiatorPsi").length,0),blockedControls:runs.reduce((n,r)=>n+r.observations.filter(o=>o.reason!=="postGladiatorPsi").length,0),distinctNewResearch:new Set(runs.flatMap(r=>r.completedNew)).size}};
fs.writeFileSync(process.env.XPZ_PILOT==="1"?"tools/data/overcap-forward-gladiator-order-v4-pilot.json":"tools/data/overcap-forward-gladiator-order-v4.json",JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify(out.summary));
