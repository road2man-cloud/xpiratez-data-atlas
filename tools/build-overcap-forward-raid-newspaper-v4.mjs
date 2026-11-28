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







const parentPath="tools/data/overcap-forward-captain-score-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_CAPTAIN_SCORE_V4_20");
const rankPath="tools/data/overcap-forward-library-sample-v4.json",rankBytes=fs.readFileSync(rankPath),rankParent=JSON.parse(rankBytes);
const KATA="STR_GUN_KATA_TRAINING",GUNS="STR_GUNS_N_AMMO_FINISHED",NEWS="STR_NEWSPAPER",C1="STR_CASINO_KUPON_1_RECLAIM",C2="STR_CASINO_KUPON_2_RECLAIM",C4="STR_CASINO_KUPON_4_RECLAIM",C5="STR_CASINO_KUPON_5_RECLAIM",PACK="STR_LOOTBOX_PREPPER_EX",BOX="STR_LOOTBOX_PREPPER";
for(const [id,cost,days,upkeep,labs,workshops] of [["STR_LIBRARY",1050000,18,40000,1,0],["STR_WORKSHOP",800000,32,75000,0,30]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops)));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
}
const ranks=rankParent.events.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id)),rankScripts=rankParent.scripts.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id));
for(const a of [...ranks.map(e=>e.anchor),...rankScripts.map(e=>e.anchor)]){assert.equal(sha(anchored(a)),a.blockSha256);rawSources.push(a);}
const source={...persuasionSource,events:[...persuasionSource.events,...ranks],scripts:[...persuasionSource.scripts,...rankScripts]};
const extraRecipes=[C2,C4,C5,PACK];
for(const id of [...new Set([...ADVANCED_RECIPES,...extraRecipes])]){const f=manufactureFields[id];rawSources.push(rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k))));}
const F="Piratez_Factions.rul",P="Piratez_Planet.rul";
const anchors={
 script:rawBlock(F,"  - type: recurringTerrorNoPenalty1",b=>b.includes("STR_MUTANT_POGROM_DISTRESS_NO_PENALTY: 100")&&b.includes("REGION_CITIES: 100")&&b.includes("executionOdds: 15")&&b.includes("firstMonth: 1")&&b.includes("startDelay: 1000")&&b.includes("randomDelay: 40000")&&b.includes("useTable: false")),
 mission:rawBlock(F,"  - type: STR_MUTANT_POGROM_DISTRESS_NO_PENALTY",b=>b.includes("spawnZone: 3")&&b.includes("objective: 3")&&b.includes("STR_RAIDER: 10")&&b.includes("trajectory: P_COMM")&&b.includes("timer: 20010")&&b.includes("objective: true")),
 vessel:rawBlock(F,"  - type: STR_VESSEL_PROBE_DISTRESS",b=>b.includes("STR_RAIDER:")&&b.includes("missionCustomDeploy: STR_ATTACK_RAIDER_RAID")),
 race:rawBlock(F,"  - id: STR_RAIDER",b=>b.includes("members:")&&b.includes("STR_RAIDER_BOSS")),
 deployment:rawBlock(F,"  - type: STR_TERROR_MISSION_NO_PENALTY",b=>b.includes("duration: [4, 10]")),
 custom:rawBlock(F,"  - type: STR_ATTACK_RAIDER_RAID",b=>b.includes("alienRank: 1")&&b.includes(NEWS)&&b.includes("STR_FLAMETHROWER_LR")&&b.includes("STR_ROCKET_LAUNCHER")),
 region:rawBlock(P,"  - type: REGION_CITIES",b=>b.includes("STR_LONDON")&&b.includes("-2, STR_LONDON]")),
 trajectory:rawBlock(F,"  - id: P_COMM",b=>b.includes("waypoints:")&&b.includes("[3, 0, 100]")),
 craft:rawBlock("Piratez.rul","  - type: STR_AIRBUS",b=>b.includes("pilots: 1")&&b.includes("soldiers: 6")&&b.includes("speedMax: 1000")),
 newspaper:rawBlock("Piratez.rul","  - type: "+NEWS,b=>b.includes("recover: true")&&b.includes("size: 0.02")),
 newsResearch:rawBlock("Piratez.rul","  - name: "+NEWS,b=>b.includes("needItem: true")&&b.includes("destroyItem: true")&&b.includes("points: 100")&&b.includes("getOneFree:"))
};
function rawSpan(file,needle){
 const b=fs.readFileSync(rulesDir+"/"+file),lines=b.toString("utf8").split(/\r?\n/),seq=needle.split("\n"),matches=[];
 for(let i=0;i<lines.length;i++)if(seq.every((l,j)=>lines[i+j]===l))matches.push(i);
 assert.equal(matches.length,1,needle);
 const i=matches[0];return {file,sha256:sha(b),startLine:i+1,endLine:i+seq.length,blockSha256:sha(needle)};
}
anchors.texture=rawSpan(P,"    - id: -2\n      deployments:\n        STR_TERROR_MISSION_NO_PENALTY: 100");
anchors.levels=rawSpan(F,"alienItemLevels:\n  - [0, 0, 0, 1, 1, 1, 2, 2, 3, 4]");
for(const a of Object.values(anchors)){assert.equal(sha(anchored(a)),a.blockSha256);rawSources.push(a);}
const sb=anchored(anchors.script);assert(!/Triggers:|maxRuns:|minScore:|maxScore:|lastMonth:|counterMin:|minFunds:|minDifficulty:|maxDifficulty:|conditionals:/.test(sb));
const mb=anchored(anchors.mission),raceWeights=mb.split("      8:\n")[1].split("    waves:")[0];
const raceList=Object.fromEntries([...raceWeights.matchAll(/^        (STR_\w+): (\d+)$/gm)].map(m=>[m[1],Number(m[2])]));
assert.equal(raceList.STR_RAIDER,10);assert.equal(Object.values(raceList).reduce((a,b)=>a+b,0),100);
const memberNames=[...anchored(anchors.race).matchAll(/^      - (STR_\w+)/gm)].map(m=>m[1]);
const levels=[...new Set(JSON.parse(anchored(anchors.levels).split("\n")[1].trim().slice(2)))];
assert.deepEqual(levels,[0,1,2,3,4]);
function recovery(rank,item,possibleLevels){
 const raw=anchored(anchors.custom),part=raw.split("\n      - alienRank: ").slice(1).find(x=>x.startsWith(rank+"\n"));assert(part);
 const lowQty=Number(part.match(/^        lowQty: (\d+)$/m)?.[1]);assert(lowQty>=1);
 const itemSets=part.split("          -\n").slice(1).map(x=>[...x.matchAll(/^            - (STR_\w+)$/gm)].map(m=>m[1]));
 assert.equal(itemSets.length,5);
 assert(possibleLevels.every(l=>levels.includes(l)&&itemSets[Math.min(l,itemSets.length-1)].includes(item)));
 const itemAnchor=rawBlock("Piratez.rul","  - type: "+item,b=>b.includes("size: "+itemFields[item].size)&&!b.includes("recover: false")&&!b.includes("recoverable: false"));
 rawSources.push(itemAnchor);
 return {rank,member:memberNames[rank],lowQty,item,count:1,itemSets,possibleLevels,itemAnchor,anchor:anchors.custom};
}
const loot=[recovery(1,NEWS,levels),recovery(3,"STR_FLAMETHROWER_LR",[3]),recovery(2,"STR_ROCKET_LAUNCHER",[2])];
const nativeArchive="tools/headless-simulator/native/oxce-source.tar.gz";
function nativeAnchor(path,needle){
 const b=execFileSync("tar",["-xOf",nativeArchive,path],{maxBuffer:20000000});
 const lines=b.toString("utf8").split(/\r?\n/),i=lines.findIndex(x=>x.includes(needle));assert(i>=0,needle);
 return {path,line:i+1,sha256:sha(b),excerpt:lines[i]};
}
const native={
 customDeploy:nativeAnchor("./src/Savegame/AlienMission.cpp","getCraftStats().missionCustomDeploy"),
 waveDelay:nativeAnchor("./src/Savegame/AlienMission.cpp","_spawnCountdown = (spawnTimer/2 + RNG::generate(0, spawnTimer)) * 30;"),
 siteDuration:nativeAnchor("./src/Savegame/AlienMission.cpp","getDurationMin(), deployment->getDurationMax()"),
 itemLevel:nativeAnchor("./src/Battlescape/BattlescapeGenerator.cpp","dd.itemSets.at(itemLevel).items"),
 recoveryScore:nativeAnchor("./src/Battlescape/DebriefingState.cpp","only add recovery points for unresearched items")
};
const plan={id:"V4_21_RAIDER_DISTRESS_NEWSPAPER",month:38,script:{id:"recurringTerrorNoPenalty1",firstMonth:1,startDelay:1000,randomDelay:40000,odds:15,missionWeight:100,regionWeight:100,positive:[],negative:[],anchor:anchors.script},race:"STR_RAIDER",raceWeight:10,raceTotal:100,region:"REGION_CITIES",city:"STR_LONDON",deployment:"STR_TERROR_MISSION_NO_PENALTY",customDeployment:"STR_ATTACK_RAIDER_RAID",initialDelayMinutes:1020,objectiveWaveTimer:20010,objectiveDelayMinutes:9990,assumedTrajectoryMinutes:150,appearHours:186,durationMin:4,durationMax:10,durationHours:10,craft:"STR_AIRBUS",craftCrew:7,arrivalHours:2,returnHours:5,recovery:loot,assumptions:["Selected monthly script roll and weighted race/region outcome; source timing uses selected delay, next wave RNG and assumed trajectory transit.","Selected city within craft range; base coordinates, fuel and actual flight not simulated.","Conditional successful battle, surviving craft and crew, selected NPC item levels, each listed item intact and recovered. No combat, kill, casualty or full debrief simulation.","Only three selected recoverable items recorded; omitted stock, mission effects and combat score are unknown. No combat score credited."]};
const repeat=(n,p)=>Array.from({length:n},()=>p);
const couponPlan=[
 [C5,"STR_CASINO_KUPON_5",7],...repeat(6,[C5,"STR_TREASURE_CHEST",1]),
 [C1,"STR_CASINO_KUPON_2",1],[C2,"STR_CASINO_KUPON_2",7],...repeat(5,[C2,BOX,1]),
 [C4,"STR_AUTO_CANNON",1],
 [PACK,"STR_OLD_MAGNUM",1],[PACK,"STR_OLD_RIFLE",4],[PACK,"STR_MACHINEGUN_LIGHT",2],[PACK,"STR_ATG_RIFLE",2],[PACK,"STR_AT_RIFLE",2]
];
assert(couponPlan.every(([id,k,n])=>manufactureFields[id].randomProducedItems.some(z=>(z[1][k]||0)+(manufactureFields[id].producedItems?.[k]||0)===n)));
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const rules=data.researchRules,scoreOf=id=>Number.isInteger(score.research[id]?.points)?score.research[id].points:0;
const targets=new Set([BOX,...rules[GUNS].dependencies,"STR_TINY_DRILL_INVESTIGATION","STR_CONTACT_DR_WANG",NEWS]);
const excluded=/^(?:STR_CAPTAIN_|STR_CHOOSE_|STR_CODEX_|STR_REJECT_THE_POWER|STR_ACCEPT_THE_POWER|STR_GDX_|STR_GODS_|STR_DATING_|STR_ONE_TROPHY_|STR_ANY_BASIC_TROPHY)/;
const runs=[];
for(const old of parent.runs.slice(0,process.env.XPZ_PILOT==="1"?1:4)){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);
 assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];
 const priorResearch=new Set(s.world.researched),priorMonths=s.monthlyLedger.length,startFunds=s.world.funds;
 const monthlyInput=Object.fromEntries(Array.from({length:10},(_,i)=>[38+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const rankSelections=rankScripts.map(x=>[x.id,x.event,null]);
 const extraMonthlySelections=Object.fromEntries(Array.from({length:9},(_,i)=>[38+i,rankSelections]));
 const clock=createAdvancedCareerClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource:source,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:47,extraMonthlySelections,additionalRecipes:extraRecipes,raidRecoveryPlans:[plan]});
 const startDate=clock.stamp(s),productions=[],allocations=[];
 let idx=0,reason="HORIZON",idle=0;
 for(let day=0;day<85;day++){
  try{
   clock.flush(s);
   if((s.elapsedHours+12)%24===0){
    if((s.world.items.STR_TREASURE_CHEST||0)>0)clock.sell(s,"STR_TREASURE_CHEST",s.world.items.STR_TREASURE_CHEST);
    if(!s.industry.length&&idx<couponPlan.length){
     const p=couponPlan[idx],f=manufactureFields[p[0]];
     if(f.requires.every(k=>active(s,k))&&(f.requiresBaseFunc||[]).every(k=>s.world.baseFunctions.has(k))&&Object.entries(f.requiredItems).every(([k,n])=>(s.world.items[k]||0)>=n)){productions.push(clock.produce(s,...p));idx++;}
    }
   }
   // Preserve live sample research, do not select mutually exclusive choices,
   // and explicitly wait for the newspaper receipt before consuming the final sample.
   for(const p of s.projects){if(clock.available(s)<=0)break;const n=Math.min(clock.available(s),Math.max(0,p.cost-p.spent-p.assigned));if(n)clock.assign(s,p.id,p.assigned+n);}
   if(clock.available(s)>0){
    const choices=clock.options(s).filter(o=>{
     if(o.action.type!=="research")return false;
     const id=o.action.id,r=rules[id];
     return r.cost>0&&!excluded.test(id)&&!r.disables?.length&&!r.reenables?.length&&(scoreOf(id)>0||targets.has(id));
    }).map(o=>o.action.id);
    choices.sort((a,b)=>(targets.has(b)?1000:0)+scoreOf(b)/Math.max(1,rules[b].cost)-(targets.has(a)?1000:0)-scoreOf(a)/Math.max(1,rules[a].cost)||a.localeCompare(b));
    for(const id of choices){
     if(clock.available(s)<=0)break;
     const r=rules[id],freeSet=new Set([...(r.getOneFree||[]),...Object.values(r.getOneFreeProtected||{}).flat()]);
     if(s.projects.some(p=>freeSet.has(p.id)||(rules[p.id].getOneFree||[]).includes(id)||Object.values(rules[p.id].getOneFreeProtected||{}).flat().includes(id)))continue;
     const n=Math.min(clock.available(s),Math.max(1,Math.floor(r.cost/2)));
     clock.begin(s,id,n,50);allocations.push({date:clock.stamp(s),id,assigned:n,points:scoreOf(id)});
    }
   }
   if(active(s,NEWS)&&active(s,"STR_FLAMETHROWER_LR")&&active(s,"STR_ROCKET_LAUNCHER")&&idx===couponPlan.length&&!s.industry.length&&!s.projects.length&&s.world.month>=39){reason="NEWSPAPER_AND_SAMPLE_CONTINUATION_COMPLETE";break;}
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
 const collection=rules[GUNS].dependencies.map(id=>({id,before:priorResearch.has(id),after:active(s,id)}));
 const completedNew=[...s.world.researched].filter(k=>!priorResearch.has(k)).sort(),rankEvidence=s.trace.filter(t=>/^persuasionEvent/.test(t.type)&&/^STR_CAPTAINS_RANK_/.test(t.id));
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,productions,couponDone:idx,couponTotal:couponPlan.length,allocations,income,spend,completedNew,frontier,collection,newspaper:active(s,NEWS),rank:active(s,"STR_CAPTAINS_RANK_05")?5:active(s,"STR_CAPTAINS_RANK_04")?4:3,rankEvidence,raidReceipts:s.raidReceipts||[],kata:clock.verdict(s,KATA),snapshot:clock.snapshot(s),monthly,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);
 console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,idx,newspaper:report.newspaper,rank:report.rank,raidReceipts:report.raidReceipts.length,newResearch:completedNew.length,collection:collection.filter(x=>x.after).length,frontier:frontier.filter(x=>x.complete).length,monthly:monthly.map(m=>[m.month,m.researchPoints,m.rating,m.after])}));
}
const out={schema:"ATLAS_FORWARD_RAID_NEWSPAPER_V4_21",actualGameCertified:false,normalizationComplete:false,scope:"Conditional continuation of V4.20 with source-constrained recurring raid partial loot and selected coupon/sample outputs. Native flight, actual tactical victory, full debrief, score, and storage are not certified. No fabricated combat score. Rank 4/5 are only awarded if modeled research/event score and research gates suffice.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes),[rankPath]:sha(rankBytes)},rawSources,native,raidPlan:plan,couponPlan,runs,summary:{runs:runs.length,newspaper:runs.filter(r=>r.newspaper).length,raidRecovered:runs.filter(r=>r.raidReceipts.length===1).length,rank4:runs.filter(r=>r.rank>=4).length,distinctNewResearch:new Set(runs.flatMap(r=>r.completedNew)).size}};
fs.writeFileSync(process.env.XPZ_PILOT==="1"?"tools/data/overcap-forward-raid-newspaper-v4-pilot.json":"tools/data/overcap-forward-raid-newspaper-v4.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(out.summary));
