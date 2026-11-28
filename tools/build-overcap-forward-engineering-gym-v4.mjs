import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createAdvancedCareerClock,ADVANCED_RECIPES} from "./atlas-overcap-forward-clock-v4-advanced-career.mjs";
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



const parentPath="tools/data/overcap-forward-library-sample-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_LIBRARY_SAMPLE_CONTINUATION_V4_16");
const KATA="STR_GUN_KATA_TRAINING",WORK="STR_WORKSHOP",LIB="STR_LIBRARY",BOX="STR_LOOTBOX_SCAVENGING_EUROPE",MAD="STR_MAD_SCRIBBLINGS",STAPLER="STR_SUPER_STAPLER",C1="STR_CASINO_KUPON_1_RECLAIM",C2="STR_CASINO_KUPON_2_RECLAIM",C3="STR_CASINO_KUPON_3_RECLAIM",SCRIB="STR_USE_MAD_SCRIBBLINGS";
for(const [id,cost,days,upkeep,labs,workshops] of [[LIB,1050000,18,40000,1,0],[WORK,800000,32,75000,0,30]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops)));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
 assert.equal(facilityFields[id].workshops??0,workshops);
}
const events=[],scripts=[];
function addEvent(id,scriptId,positive,odds,fixed,pool,points,research=[]){
 const a=rawBlock("Piratez_Events.rul","  - name: "+id,b=>b.includes("timerRandom: 43400")&&Object.keys(fixed).every(k=>b.includes(k+": "+fixed[k]))&&pool.every(k=>b.includes(k)));
 const b=rawBlock("Piratez_Events.rul","  - type: "+scriptId,x=>x.includes(id+": 100")&&x.includes(positive+": true")&&x.includes("executionOdds: "+odds));
 const text=anchored(b),body=anchored(a);
 const totalWeight=[...text.matchAll(/^        STR_\w+: (\d+)$/gm)].reduce((n,m)=>n+Number(m[1]),0);
 const rawPool=body.match(/randomItemList: \[([^\]]+)\]/)?.[1].split(",").map(x=>x.trim())||[];
 assert.deepEqual(pool,rawPool);assert(points===0||body.includes("points: "+points));
 assert(research.every(k=>body.includes("researchList: ["+k+"]")));
 events.push({id,fixed,pool,research,interrupt:null,points,funds:0,timer:60,timerRandom:43400,anchor:a});
 scripts.push({id:scriptId,event:id,positive:[positive],negative:[],firstMonth:0,lastMonth:-1,executionOdds:odds,minScore:null,weight:100,totalWeight,anchor:b,weightsAnchor:b});
 rawSources.push(a,b);
}
addEvent("STR_JACKLAZY_PIRATEZ","STR_CAPTAIN_JACKLAZY_EVENTS_1","STR_CAPTAIN_JACKLAZY",20,{STR_MAD_SCRIBBLINGS:1,STR_PORN:3,STR_GLAMOUR:3},[],-70);
const caveId="STR_GOLD_MYSTERIOUS_CAVE_STORAGE",caveAnchor=rawBlock("Piratez_Events.rul","  - name: "+caveId,b=>b.includes("STR_LOOTBOX_SCAVENGING_EUROPE")&&b.includes("researchList: [STR_LOOTBOX_SCAVENGING]"));
const cavePool=anchored(caveAnchor).match(/randomItemList: \[([^\]]+)\]/)[1].split(",").map(x=>x.trim());
addEvent(caveId,"STR_CAPTAIN_GOLD_EVENTS_1","STR_CAPTAIN_GOLD",15,{},cavePool,0,["STR_LOOTBOX_SCAVENGING"]);
const replacementIds=new Set(scripts.map(s=>s.id));
const source={...persuasionSource,events:[...persuasionSource.events,...parent.events,...events],scripts:[...persuasionSource.scripts.filter(s=>!replacementIds.has(s.id)),...parent.scripts,...scripts]};
const extraRecipes=[SCRIB,BOX,C2,C3];
for(const id of [...ADVANCED_RECIPES,...extraRecipes]){
 const f=manufactureFields[id];rawSources.push(rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k))));
}
const junk=data.forwardJunk.recipe,uranium="STR_NUCLEAR_MATERIALS";
const junkPlan=[[uranium,1],[uranium,1],["STR_GUILD_CORPSE",3],["STR_ALIEN_ALLOYS",3],[uranium,1]].map(([id,n])=>{const index=junk.outcomes.findIndex(o=>o.items[id]===n);assert(index>=0);return {id,n,index,weight:junk.outcomes[index].weight,totalWeight:junk.totalWeight};});
const couponPlan=[[C1,"STR_CASINO_KUPON_1",7],[C1,"STR_CONSUMER_GOODS",1],[C1,"STR_CASINO_KUPON_2",1],[C2,"STR_CASINO_KUPON_2",7],[C2,"STR_SAW",1],[C2,"STR_LMG",1],[C2,"STR_CASINO_KUPON_3",1],[C3,"STR_CASINO_KUPON_3",7],[C3,"STR_MINIGUN",1],[C3,"STR_CHAINGUN",1]];
const targets=["STR_TREASURE_HUNTING",MAD,STAPLER,"STR_GUILD_CORPSE","STR_DURATHREAD_WORKING",WORK,"STR_ENGINEER_PLUS","STR_OPTRONICS_BASICS","STR_ALIEN_ALLOYS","STR_TINKERING","STR_ALIEN_ENTERTAINMENT","STR_MUTANT_EGG","STR_CUISINE","STR_GYM_ADVANCE","STR_SAW","STR_LMG","STR_HEAVY_WEAPONS_SUMMARY","STR_MINIGUN","STR_CHAINGUN","STR_AMMO_MANUFACTURING_1","STR_AMMO_MANUFACTURING_2","STR_SAW_GYRO",KATA];
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const runs=[];
for(const old of parent.runs){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);
 assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];
 const priorResearch=new Set(s.world.researched),priorMonths=s.monthlyLedger.length,startFunds=s.world.funds;
 const monthlyInput=Object.fromEntries(Array.from({length:8},(_,i)=>[27+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const extraMonthlySelections={27:[["STR_CAPTAIN_JACKLAZY_EVENTS_1",null,null],["STR_CAPTAIN_GOLD_EVENTS_1","STR_LOOTBOX_SCAVENGING",BOX]],28:[],29:[]};
 const clock=createAdvancedCareerClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource:source,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:34,extraMonthlySelections,additionalRecipes:extraRecipes});
 const startDate=clock.stamp(s),productions=[];
 let j=0,c=0,stapler=false,egg=false,reason="HORIZON",selectionKey=null;
 for(let day=0;day<145;day++){
  try{
   clock.flush(s);
   const midnight=(s.elapsedHours+12)%24===0;
   if(midnight){
    if((s.world.items[uranium]||0)>0)clock.sell(s,uranium,s.world.items[uranium]);
    if(!s.industry.length){
     if(!stapler&&active(s,MAD)&&s.world.items[MAD]>0&&s.world.items.STR_CONSUMER_GOODS>0){productions.push(clock.produce(s,SCRIB,STAPLER,1));stapler=true;}
     else if(!egg&&active(s,"STR_LOOTBOX_SCAVENGING")&&s.world.items[BOX]>0){productions.push(clock.produce(s,BOX,"STR_MUTANT_EGG",30));egg=true;}
     else if(j<junkPlan.length){clock.extract(s,junkPlan[j++].index,s.engineers);}
     else if(c<couponPlan.length){productions.push(clock.produce(s,...couponPlan[c++]));}
    }
    if(active(s,WORK)&&!s.world.facilities.has(WORK)&&!s.construction.some(p=>p.id===WORK)&&s.world.funds>=data.forwardSupply.facilities[WORK].cost)clock.build(s,WORK);
   }
   if(active(s,"STR_ALIEN_ENTERTAINMENT")&&active(s,"STR_GYM_ADVANCE")&&active(s,"STR_AMMO_MANUFACTURING_2")&&active(s,"STR_HEAVY_WEAPONS_SUMMARY")&&c===couponPlan.length&&!s.industry.length){reason="ENGINEERING_AND_GYM_COMPLETE";break;}
   const key=JSON.stringify([[...s.world.researched].sort(),[...s.world.disabled].sort(),[...s.world.baseFunctions].sort(),s.world.items,s.projects.map(p=>p.id),s.world.month,s.deliveryDue]);
   if(clock.available(s)>0&&key!==selectionKey){
    const choices=clock.options(s).filter(o=>o.action.type==="research"&&targets.includes(o.action.id)).map(o=>o.action.id).sort((a,b)=>targets.indexOf(a)-targets.indexOf(b));
    for(const id of choices){if(!clock.available(s))break;clock.begin(s,id,1,50);}
    selectionKey=key;
   }
   if(s.projects.length&&clock.available(s))clock.assign(s,s.projects[0].id,s.projects[0].assigned+clock.available(s));
   if(s.elapsedHours+24>=(Date.UTC(2603,7,1)-Date.UTC(2601,0,1,12))/3600000){reason="JULY_LIMIT";break;}
   clock.tick(s);
  }catch(e){reason=e.message;break;}
 }
 const monthly=s.monthlyLedger.slice(priorMonths),state=encode({...s,trace:undefined});
 const spend=s.trace.filter(t=>["careerTrainingStart","manufactureStart","constructionStart","purchaseOrder"].includes(t.type)).reduce((n,t)=>n+t.cost,0);
 const income=s.trace.filter(t=>t.type==="stockSale").reduce((n,t)=>n+t.income,0);
 assert.equal(startFunds+income-spend+monthly.reduce((n,r)=>n+r.countryFunding-r.maintenance+r.bonus,0),s.world.funds);
 assert(s.trace.every((t,i)=>!i||t.elapsedHours>=s.trace[i-1].elapsedHours));
 const frontier=data.researchRules[KATA].dependencies.map(id=>({id,complete:active(s,id),missingResearch:(data.researchRules[id]?.dependencies||[]).filter(k=>!active(s,k))}));
 const completedNew=[...s.world.researched].filter(k=>!priorResearch.has(k)).sort();
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,draws:j,productions,income,spend,completedNew,frontier,workshop:s.world.facilities.has(WORK),workshopCapacity:s.workshopCapacity,engineering:active(s,"STR_ALIEN_ENTERTAINMENT"),gym:active(s,"STR_GYM_ADVANCE"),ammo:active(s,"STR_AMMO_MANUFACTURING_2"),heavy:active(s,"STR_HEAVY_WEAPONS_SUMMARY"),kata:clock.verdict(s,KATA),snapshot:clock.snapshot(s),monthly,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);
 console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,workshop:report.workshop,workshopCapacity:report.workshopCapacity,engineering:report.engineering,gym:report.gym,ammo:report.ammo,heavy:report.heavy,completedNew,frontier:frontier.filter(x=>x.complete).length}));
}
assert.equal(runs.length,4);
const out={schema:"ATLAS_FORWARD_ENGINEERING_GYM_CONTINUATION_V4_17",actualGameCertified:false,normalizationComplete:false,scope:"Conditional continuation of V4.16. Selected junk draws, monthly events, coupon and scavenging outputs. No external funds, items, scores, or forced research. Inherited storage, partial event scheduler and conditional economy.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes)},rawSources,events,scripts,junkPlan,couponPlan,targets,runs,summary:{runs:runs.length,workshops:runs.filter(r=>r.workshop).length,engineering:runs.filter(r=>r.engineering).length,gym:runs.filter(r=>r.gym).length,ammo:runs.filter(r=>r.ammo).length,heavy:runs.filter(r=>r.heavy).length,distinctNewResearch:new Set(runs.flatMap(r=>r.completedNew)).size}};
fs.writeFileSync("tools/data/overcap-forward-engineering-gym-v4.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(out.summary));
