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




const parentPath="tools/data/overcap-forward-engineering-gym-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_ENGINEERING_GYM_CONTINUATION_V4_17");
const KATA="STR_GUN_KATA_TRAINING",CYBER="STR_CYBERDISC_CORPSE",DIS="STR_CYBERDISC_CORPSE_DISASSEMBLY",GRAV="STR_GRAV_CORPSE",GYRO="STR_SAW_GYRO",GUNS="STR_GUNS_N_AMMO_FINISHED",SHOP="STR_CONTACT_GUN_EMPORIUM",C1="STR_CASINO_KUPON_1_RECLAIM",C2="STR_CASINO_KUPON_2_RECLAIM",C3="STR_CASINO_KUPON_3_RECLAIM";
for(const [id,cost,days,upkeep,labs,workshops] of [["STR_LIBRARY",1050000,18,40000,1,0],["STR_WORKSHOP",800000,32,75000,0,30]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops)));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
}
const id="STR_AXCRAZY_VIOLENT_SPREE",scriptId="STR_CAPTAIN_JACKSORE_EVENTS_1";
const a=rawBlock("Piratez_Events.rul","  - name: "+id,b=>b.includes("timerRandom: 43400")&&b.includes("STR_CYBERDISC_CORPSE")&&b.includes("points: 10"));
const b=rawBlock("Piratez_Events.rul","  - type: "+scriptId,x=>x.includes(id+": 100")&&x.includes("STR_CAPTAIN_JACKSORE: true")&&x.includes("executionOdds: 20"));
const pool=anchored(a).match(/randomItemList: \[([^\]]+)\]/)[1].split(",").map(x=>x.trim());
assert.equal(pool.length,16);assert.equal(pool.filter(x=>x===CYBER).length,1);
const totalWeight=[...anchored(b).matchAll(/^        STR_\w+: (\d+)$/gm)].reduce((n,m)=>n+Number(m[1]),0);
const event={id,fixed:{},pool,research:[],interrupt:null,points:10,funds:0,timer:60,timerRandom:43400,anchor:a};
const script={id:scriptId,event:id,positive:["STR_CAPTAIN_JACKSORE"],negative:[],firstMonth:0,lastMonth:-1,executionOdds:20,minScore:null,weight:100,totalWeight,anchor:b,weightsAnchor:b};
rawSources.push(a,b);
const source={...persuasionSource,events:[...persuasionSource.events,event],scripts:[...persuasionSource.scripts.filter(x=>x.id!==scriptId),script]};
const additionalRecipes=[DIS,C2,C3];
for(const id of [...ADVANCED_RECIPES,...additionalRecipes]){
 const f=manufactureFields[id];rawSources.push(rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k))));
}
assert.equal(manufactureFields[DIS].requiredItems[CYBER],1);
assert.equal(manufactureFields[DIS].producedItems[GRAV],4);
assert.equal(manufactureFields[DIS].cost,200);assert.equal(manufactureFields[DIS].time,200);
assert(data.researchRules[CYBER].destroyItem&&data.researchRules[GRAV].destroyItem);
rawSources.push(rawBlock("Piratez.rul","  - name: "+CYBER,x=>x.includes("destroyItem: true")&&x.includes("needItem: true")),rawBlock("Piratez.rul","  - name: "+GRAV,x=>x.includes("destroyItem: true")&&x.includes("needItem: true")),rawBlock("Piratez.rul","  - name: "+GYRO,x=>x.includes(GRAV)&&x.includes("dependencies:")&&x.includes("cost: 20")));
const junk=data.forwardJunk.recipe,uranium="STR_NUCLEAR_MATERIALS",junkIndex=junk.outcomes.findIndex(o=>o.items[uranium]===1);assert(junkIndex>=0);
const couponPlan=[
 [C1,"STR_CASINO_KUPON_1",7],[C1,"STR_PISTOL",1],[C1,"STR_PISTOL_BM",1],[C1,"STR_COLT45",1],[C1,"STR_REVOLVER",2],[C1,"STR_SHOTGUN",1],[C1,"STR_DB_SHOTGUN",1],[C1,"STR_WINCHESTER",1],[C1,"STR_UAC_CARBINE",1],[C1,"STR_OLD_PISTOL",2],[C1,"STR_CHOCOLATE",6],[C1,"STR_TEC9",1],
 [C2,"STR_CASINO_KUPON_2",7],[C2,"STR_RIFLE",1],[C2,"STR_RIFLE_M16",1],[C2,"STR_OLD_SNIPER_RIFLE",1],[C2,"STR_RIFLE_SA80",1],[C2,"STR_AUTO_RIFLE",1],[C2,"STR_SCOUT_RIFLE",1],[C2,"STR_BATTLE_RIFLE",1],[C2,"STR_SMG_10MM",1],[C2,"STR_ACID_GRENADE",6],[C2,"STR_GAS_GRENADE",6],
 [C3,"STR_CASINO_KUPON_3",7],[C3,"STR_GOLD_BAR",3],[C3,"STR_GOLD_BAR",3],[C3,"STR_UAC_SHOTGUN",1],[C3,"STR_UAC_RIFLE",1],[C3,"STR_OMEGA_RIFLE",1],[C3,"STR_SPARTAN_MG",1],[C3,"STR_SNIPER_RIFLE",1],[C3,"STR_INFANTRY_LASER",1],[C3,"STR_HYDRA_LASER",1],[C3,"STR_HUNTING_LASER",1]
];
for(const [recipe,item,count] of couponPlan)assert(manufactureFields[recipe].randomProducedItems.some(z=>z[1][item]===count),recipe+":"+item);
const targets=[CYBER,GRAV,GYRO,...data.researchRules[SHOP].dependencies,"STR_OLD_PISTOL","STR_OLD_PISTOL_2",SHOP,"STR_MELON","STR_CHOCOLATE","STR_TROPHY_GAMBLER_PREQ",...data.researchRules[GUNS].dependencies,GUNS,KATA];
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const runs=[];
for(const old of parent.runs){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);
 assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];
 const priorResearch=new Set(s.world.researched),priorMonths=s.monthlyLedger.length,startFunds=s.world.funds;
 const monthlyInput=Object.fromEntries(Array.from({length:10},(_,i)=>[30+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const extraMonthlySelections={30:[[scriptId,null,CYBER]],31:[[scriptId,null,CYBER]]};
 const clock=createAdvancedCareerClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource:source,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:40,extraMonthlySelections,additionalRecipes});
 const startDate=clock.stamp(s),productions=[];
 let j=0,c=0,disassembled=false,reason="HORIZON",selectionKey=null,stalled=0;
 for(let day=0;day<120;day++){
  try{
   clock.flush(s);
   const midnight=(s.elapsedHours+12)%24===0;
   if(midnight){
    for(const item of [uranium,"STR_GOLD_BAR"])if((s.world.items[item]||0)>0)clock.sell(s,item,s.world.items[item]);
    if(!s.industry.length){
     if(!disassembled&&active(s,CYBER)&&s.world.items[CYBER]>0){productions.push(clock.produce(s,DIS,GRAV,4));disassembled=true;}
     else if(j<2){clock.extract(s,junkIndex,s.engineers);j++;}
     else if(c<couponPlan.length){productions.push(clock.produce(s,...couponPlan[c++]));}
    }
   }
   const key=JSON.stringify([[...s.world.researched].sort(),[...s.world.disabled].sort(),[...s.world.baseFunctions].sort(),s.world.items,s.projects.map(p=>p.id),s.world.month,s.deliveryDue]);
   if(clock.available(s)>0&&key!==selectionKey){
    const choices=clock.options(s).filter(o=>o.action.type==="research"&&targets.includes(o.action.id)).map(o=>o.action.id).sort((a,b)=>targets.indexOf(a)-targets.indexOf(b));
    for(const id of choices){if(!clock.available(s))break;clock.begin(s,id,1,50);}
    selectionKey=key;
   }
   if(s.projects.length&&clock.available(s))clock.assign(s,s.projects[0].id,s.projects[0].assigned+clock.available(s));
   if(active(s,GYRO)&&c===couponPlan.length&&!s.industry.length&&!s.projects.length){if(++stalled>=2){reason="GYRO_AND_GUN_COLLECTION_COMPLETE";break;}}else stalled=0;
   if(s.elapsedHours+24>=(Date.UTC(2603,10,1)-Date.UTC(2601,0,1,12))/3600000){reason="OCTOBER_LIMIT";break;}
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
 const collection=data.researchRules[GUNS].dependencies.map(id=>({id,before:priorResearch.has(id),after:active(s,id)}));
 const emporium=data.researchRules[SHOP].dependencies.map(id=>({id,complete:active(s,id)}));
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,productions,income,spend,completedNew,frontier,collection,emporium,gyro:active(s,GYRO),gunShop:active(s,SHOP),kata:clock.verdict(s,KATA),snapshot:clock.snapshot(s),monthly,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);
 console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,gyro:report.gyro,gunShop:report.gunShop,collectionBefore:collection.filter(x=>x.before).length,collectionAfter:collection.filter(x=>x.after).length,collectionTotal:collection.length,emporium:emporium.filter(x=>x.complete).length,emporiumTotal:emporium.length,completedNew,frontier:frontier.filter(x=>x.complete).length}));
}
assert.equal(runs.length,4);
assert(runs.every(r=>r.gyro&&r.reason==="GYRO_AND_GUN_COLLECTION_COMPLETE"));
const out={schema:"ATLAS_FORWARD_GYRO_GUN_COLLECTION_V4_18",actualGameCertified:false,normalizationComplete:false,scope:"Conditional continuation of V4.17. Two selected captain monthly events, two selected junk outcomes and selected coupon results. No external cash, items, scores or forced research. Inherited partial scheduler, storage assumptions, conditional economy. Two separate corpses are required for destructive research and manufacturing.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes)},rawSources,event,script,junkOutcome:{index:junkIndex,weight:junk.outcomes[junkIndex].weight,totalWeight:junk.totalWeight,count:2},couponPlan,targets,runs,summary:{runs:runs.length,gyro:runs.filter(r=>r.gyro).length,gunShop:runs.filter(r=>r.gunShop).length,distinctNewResearch:new Set(runs.flatMap(r=>r.completedNew)).size}};
fs.writeFileSync("tools/data/overcap-forward-gyro-gun-collection-v4.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(out.summary));
