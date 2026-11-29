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








const parentPath="tools/data/overcap-forward-raid-newspaper-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_RAID_NEWSPAPER_V4_21");
const rankPath="tools/data/overcap-forward-library-sample-v4.json",rankBytes=fs.readFileSync(rankPath),rankParent=JSON.parse(rankBytes);
const KATA="STR_GUN_KATA_TRAINING",FIN="STR_GUNS_N_AMMO_FINISHED",MAG="STR_GUNS_N_AMMO",FREAK="STR_TROPHY_GUN_FREAK",DISK="STR_DATA_DISK_B",ARMOR="STR_HUMAN_CARAPACE_ARMOR",C2="STR_CASINO_KUPON_2_RECLAIM",C5="STR_CASINO_KUPON_5_RECLAIM",PACK="STR_LOOTBOX_PREPPER_EX",BOX="STR_LOOTBOX_PREPPER",DONATE="STR_BOUNTY_HUNTING_DONATION_MUTANT_ALLIANCE",CREDIT="STR_TROPHY_CREDIT_MUTANT_ALLIANCE",SILENT="STR_BOUNTY_HUNTING_PRIZE_SILENCED_PISTOL",ASG="STR_BOUNTY_HUNTING_PRIZE_ASG12";
for(const [id,cost,days,upkeep,labs,workshops] of [["STR_LIBRARY",1050000,18,40000,1,0],["STR_WORKSHOP",800000,32,75000,0,30]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops)));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
}
const ranks=rankParent.events.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id)),rankScripts=rankParent.scripts.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id));
for(const a of [...ranks.map(e=>e.anchor),...rankScripts.map(e=>e.anchor)]){assert.equal(sha(anchored(a)),a.blockSha256);rawSources.push(a);}
const eventId="STR_JACKLAZY_RESEARCH",scriptId="STR_CAPTAIN_JACKLAZY_EVENTS_1";
const ea=rawBlock("Piratez_Events.rul","  - name: "+eventId,b=>b.includes("everyItemList: ["+DISK+"]")&&b.includes("points: 30")&&b.includes("timerRandom: 43400"));
const sa=rawBlock("Piratez_Events.rul","  - type: "+scriptId,b=>b.includes(eventId+": 70")&&b.includes("STR_CAPTAIN_JACKLAZY: true")&&b.includes("executionOdds: 20"));
const event={id:eventId,fixed:{[DISK]:1},pool:[],research:[],interrupt:null,points:30,funds:0,timer:60,timerRandom:43400,anchor:ea};
const sc={id:scriptId,event:eventId,positive:["STR_CAPTAIN_JACKLAZY"],negative:[],firstMonth:0,lastMonth:-1,executionOdds:20,minScore:null,weight:70,totalWeight:[...anchored(sa).matchAll(/^        STR_\w+: (\d+)$/gm)].reduce((n,m)=>n+Number(m[1]),0),anchor:sa,weightsAnchor:sa};
rawSources.push(ea,sa);
const source={...persuasionSource,events:[...persuasionSource.events,...ranks,event],scripts:[...persuasionSource.scripts.filter(x=>x.id!==scriptId),...rankScripts,sc]};
const nativeArchive="tools/headless-simulator/native/oxce-source.tar.gz";
function nativeAnchor(path,needle){
 const b=execFileSync("tar",["-xOf",nativeArchive,path],{maxBuffer:20000000}),lines=b.toString("utf8").split(/\r?\n/),i=lines.findIndex(x=>x.includes(needle));assert(i>=0,needle);
 return {path,line:i+1,sha256:sha(b),excerpt:lines[i]};
}
const native={
 implicitOutput:nativeAnchor("./src/Mod/RuleManufacture.cpp","_producedItemsNames[name] = 1;"),
 freeSelection:nativeAnchor("./src/Savegame/SavedGame.cpp","const RuleResearch* SavedGame::selectGetOneFree("),
 protectedSelection:nativeAnchor("./src/Savegame/SavedGame.cpp","for (auto& pair : research->getGetOneFreeProtected())"),
 automaticResearch:nativeAnchor("./src/Savegame/SavedGame.cpp","void SavedGame::addFinishedResearch("),
 firstDiscoveryScore:nativeAnchor("./src/Savegame/SavedGame.cpp","addResearchScore(currentQueueItem->getPoints());"),
 repeatAvailability:nativeAnchor("./src/Savegame/SavedGame.cpp","void SavedGame::getAvailableResearchProjects(")
};
const extraRecipes=[C2,C5,PACK,DONATE,SILENT,ASG];
for(const id of [...new Set([...ADVANCED_RECIPES,...extraRecipes])]){
 const f=manufactureFields[id],a=rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k)));
 rawSources.push(a);
 if([SILENT,ASG].includes(id)){
  const body=anchored(a);assert(!/^    (?:producedItems|randomProducedItems|spawnedPersonType|producedCraft|refNode):/m.test(body));
  assert(f.producedItems===undefined&&!f.randomProducedItems?.length&&itemFields[id]);manufactureFields[id]={...f,producedItems:{[id]:1}};
 }
}
assert.equal(manufactureFields[DONATE].cost,100000);assert.equal(manufactureFields[DONATE].producedItems[CREDIT],10);assert.equal(manufactureFields[DONATE].requiredItems.STR_GLAMOUR,1);
assert.equal(manufactureFields[SILENT].requiredItems[CREDIT],325);assert.equal(manufactureFields[ASG].requiredItems[CREDIT],450);
const rules=data.researchRules,missing=parent.runs[0].collection.filter(x=>!x.after).map(x=>x.id);
const magazineTargets=missing.filter(k=>rules[MAG].getOneFree.includes(k));
assert.equal(magazineTargets.length,12);assert(rules[DISK].getOneFree.includes(ARMOR));
assert(rules[MAG].getOneFreeProtected[FIN].includes(FREAK));
for(const id of [MAG,DISK,FIN,FREAK,SILENT,ASG]){
 const r=rules[id];rawSources.push(rawBlock("Piratez.rul","  - name: "+id,b=>(id===FIN?b.includes("dependencies:")&&b.includes(ARMOR):id===FREAK?b.includes("needItem: true"):id===MAG?b.includes("cost: 3")&&b.includes(FREAK):id===DISK?b.includes("cost: 2")&&b.includes(ARMOR):b.includes("cost: 3")&&b.includes("destroyItem: true"))));
}
const repeat=(n,p)=>Array.from({length:n},()=>p);
const couponPlan=[
 ...repeat(4,[C5,"STR_CASINO_KUPON_5",7]),...repeat(20,[C5,"STR_TREASURE_CHEST",1]),...repeat(2,[C5,"STR_GLAMOUR",36]),
 [C2,"STR_CASINO_KUPON_2",7],[C2,"STR_CASINO_KUPON_2",7],...repeat(8,[C2,BOX,1]),
 ...repeat(8,[PACK,MAG,1])
];
assert(couponPlan.every(([id,k,n])=>manufactureFields[id].randomProducedItems.some(z=>(z[1][k]||0)+(manufactureFields[id].producedItems?.[k]||0)===n)));
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const runs=[];
for(const old of parent.runs.slice(0,process.env.XPZ_PILOT==="1"?1:4)){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);
 assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];
 const priorResearch=new Set(s.world.researched),priorMonths=s.monthlyLedger.length,startFunds=s.world.funds;
 const monthlyInput=Object.fromEntries(Array.from({length:8},(_,i)=>[40+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const rankSelections=rankScripts.map(x=>[x.id,x.event,null]);
 const extraMonthlySelections=Object.fromEntries(Array.from({length:7},(_,i)=>[40+i,[[sc.id,null,null],...rankSelections]]));
 const clock=createAdvancedCareerClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource:source,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:47,extraMonthlySelections,additionalRecipes:extraRecipes,freeResearchSelections:{[MAG]:[...magazineTargets,FREAK],[DISK]:ARMOR}});
 const startDate=clock.stamp(s),productions=[],allocations=[];
 let idx=0,donated=false,reason="HORIZON",idle=0;
 const producedRewards=new Set();
 for(let day=0;day<70;day++){
  try{
   clock.flush(s);
   if((s.elapsedHours+12)%24===0){
    if((s.world.items.STR_TREASURE_CHEST||0)>0)clock.sell(s,"STR_TREASURE_CHEST",s.world.items.STR_TREASURE_CHEST);
    if(!s.industry.length){
     if(!donated&&(s.world.items.STR_GLAMOUR||0)>=78){clock.manufactureBatch(s,DONATE,78);donated=true;}
     else{
      const reward=[SILENT,ASG].find(id=>!active(s,id)&&!producedRewards.has(id)&&manufactureFields[id].requires.every(k=>active(s,k))&&Object.entries(manufactureFields[id].requiredItems).every(([k,n])=>(s.world.items[k]||0)>=n));
      if(reward){productions.push(clock.produce(s,reward,reward,1));producedRewards.add(reward);}
      else if(idx<couponPlan.length){const p=couponPlan[idx],f=manufactureFields[p[0]];if(f.requires.every(k=>active(s,k))&&Object.entries(f.requiredItems).every(([k,n])=>(s.world.items[k]||0)>=n)){productions.push(clock.produce(s,...p));idx++;}}
     }
    }
   }
   if(clock.available(s)>0&&!s.projects.length){
    const choices=clock.options(s);
    const desired=[SILENT,ASG,DISK];
    const o=choices.find(o=>o.action.type==="research"&&desired.includes(o.action.id)&&(o.action.id!==DISK||!active(s,ARMOR)));
    if(o){const id=o.action.id,n=Math.min(clock.available(s),Math.max(1,Math.floor(rules[id].cost/2)));clock.begin(s,id,n,50);allocations.push({id,repeat:false,date:clock.stamp(s)});}
    else{
     const next=[...magazineTargets,FREAK].find(k=>!active(s,k)&&(k!==FREAK||active(s,FIN)));
     if(next&&choices.some(o=>o.action.type==="repeatResearch"&&o.action.id===MAG&&o.evidence.targets.includes(next))){
      clock.begin(s,MAG,Math.min(clock.available(s),Math.max(1,Math.floor(rules[MAG].cost/2))),50,true);
      allocations.push({id:MAG,repeat:true,expected:next,date:clock.stamp(s)});
     }
    }
   }
   if(active(s,FREAK)&&active(s,FIN)&&rules[FIN].dependencies.every(k=>active(s,k))&&idx===couponPlan.length&&donated&&!s.industry.length&&!s.projects.length){reason="GUN_FREAK_COMPLETE";break;}
   clock.tick(s);
  }catch(e){reason=e.message;break;}
 }
 const monthly=s.monthlyLedger.slice(priorMonths),state=encode({...s,trace:undefined});
 const spend=s.trace.filter(t=>["careerTrainingStart","manufactureStart","constructionStart","purchaseOrder","hireOrder"].includes(t.type)).reduce((n,t)=>n+t.cost,0);
 const income=s.trace.filter(t=>t.type==="stockSale").reduce((n,t)=>n+t.income,0);
 const eventFunds=s.trace.filter(t=>t.type==="persuasionEventResolved").reduce((n,t)=>n+t.funds,0);
 assert.equal(startFunds+income-spend+eventFunds+monthly.reduce((n,r)=>n+r.countryFunding-r.maintenance+r.bonus,0),s.world.funds);
 assert(s.trace.every((t,i)=>!i||t.elapsedHours>=s.trace[i-1].elapsedHours));
 const frontier=rules[KATA].dependencies.map(id=>({id,complete:active(s,id),missingResearch:(rules[id]?.dependencies||[]).filter(k=>!active(s,k))}));
 const collection=rules[FIN].dependencies.map(id=>({id,before:priorResearch.has(id),after:active(s,id)}));
 const completedNew=[...s.world.researched].filter(k=>!priorResearch.has(k)).sort();
 const repeatSettlements=s.trace.filter(t=>t.type==="researchSettlement"&&t.id===MAG&&t.repeat);
 const donationCount=s.trace.filter(t=>t.type==="manufactureComplete"&&t.id===DONATE).length;
 assert.equal(repeatSettlements.length,s.trace.filter(t=>t.type==="repeatResearch"&&t.action.id===MAG).length);
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,productions,couponDone:idx,couponTotal:couponPlan.length,allocations,repeatSettlements,donationCount,credits:s.world.items[CREDIT]||0,income,spend,completedNew,frontier,collection,finished:active(s,FIN),gunFreak:active(s,FREAK),rank:active(s,"STR_CAPTAINS_RANK_05")?5:active(s,"STR_CAPTAINS_RANK_04")?4:3,kata:clock.verdict(s,KATA),snapshot:clock.snapshot(s),monthly,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);
 console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,idx,repeat:repeatSettlements.length,donationCount,credits:report.credits,newResearch:completedNew.length,collection:collection.filter(x=>x.after).length,finished:report.finished,gunFreak:report.gunFreak,frontier:frontier.filter(x=>x.complete).length,monthly:monthly.map(m=>[m.month,m.researchPoints,m.rating,m.after])}));
}
const out={schema:"ATLAS_FORWARD_GUN_FREAK_V4_22",actualGameCertified:false,normalizationComplete:false,scope:"Conditional continuation of V4.21. Finite source-backed donation manufacturing, timed repeat research, explicit eligible free-research outcome selections, selected event and coupon results. Native score awarded only on first discovery. No new combat score or native battle claim.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes),[rankPath]:sha(rankBytes)},rawSources,native,event,script:sc,couponPlan,magazineTargets,runs,summary:{runs:runs.length,finished:runs.filter(r=>r.finished).length,gunFreak:runs.filter(r=>r.gunFreak).length,distinctNewResearch:new Set(runs.flatMap(r=>r.completedNew)).size}};
fs.writeFileSync(process.env.XPZ_PILOT==="1"?"tools/data/overcap-forward-gun-freak-v4-pilot.json":"tools/data/overcap-forward-gun-freak-v4.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(out.summary));
