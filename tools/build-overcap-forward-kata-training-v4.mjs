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









const parentPath="tools/data/overcap-forward-gun-freak-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_GUN_FREAK_V4_22");
const rankPath="tools/data/overcap-forward-library-sample-v4.json",rankBytes=fs.readFileSync(rankPath),rankParent=JSON.parse(rankBytes);
const KATA="STR_GUN_KATA_TRAINING",WANG="STR_CONTACT_DR_WANG",R4="STR_CAPTAINS_RANK_04",R5="STR_CAPTAINS_RANK_05",DISK="STR_DATA_DISK_B",RAW="STR_DATA_DISK",BOOK="STR_OLD_BOOKS",ARC="STR_ARCANE_BOOK",PIN="STR_PINUP_MAGAZINE",PACK="STR_WASTELANDER_BACKPACK",UNPACK=PACK+"_EX",C2="STR_CASINO_KUPON_2_RECLAIM",C4="STR_CASINO_KUPON_4_RECLAIM",C5="STR_CASINO_KUPON_5_RECLAIM";
for(const [id,cost,days,upkeep,labs,workshops] of [["STR_LIBRARY",1050000,18,40000,1,0],["STR_WORKSHOP",800000,32,75000,0,30]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops)));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
}
const ranks=rankParent.events.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id)),rankScripts=rankParent.scripts.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id));
for(const a of [...ranks.map(e=>e.anchor),...rankScripts.map(e=>e.anchor)]){assert.equal(sha(anchored(a)),a.blockSha256);rawSources.push(a);}
const oldRound=rankParent.events.find(x=>x.id==="STR_NOGREEN_YESRED_ROUNDUP"),roundScript=rankParent.scripts.find(x=>x.event===oldRound.id);
const roundBody=anchored(oldRound.anchor),groups=roundBody.split("    randomMultiItemList:\n")[1].split("\n    timer:")[0].split("      -\n").slice(1).map(b=>Object.fromEntries([...b.matchAll(/^        (STR_\w+): (\d+)$/gm)].map(m=>[m[1],Number(m[2])])));
assert.deepEqual(groups[3],{STR_SLAVE:8,STR_WASTELANDER_BACKPACK:8});
const roundup={...oldRound,selectedRandomMulti:3,randomMulti:groups[3],fixed:{...oldRound.deterministic,STR_SLAVE:10,STR_WASTELANDER_BACKPACK:11},randomMultiCount:groups.length};
assert.equal(sha(roundBody),oldRound.anchor.blockSha256);assert.equal(sha(anchored(roundScript.anchor)),roundScript.anchor.blockSha256);
rawSources.push(oldRound.anchor,roundScript.anchor);
const oldSource=parent.event,oldScript=parent.script;
assert.equal(sha(anchored(oldSource.anchor)),oldSource.anchor.blockSha256);assert.equal(sha(anchored(oldScript.anchor)),oldScript.anchor.blockSha256);rawSources.push(oldSource.anchor,oldScript.anchor);
const source={...persuasionSource,events:[...persuasionSource.events.filter(e=>![roundup.id,oldSource.id].includes(e.id)),...ranks,roundup,oldSource],scripts:[...persuasionSource.scripts.filter(x=>![roundScript.id,oldScript.id].includes(x.id)),...rankScripts,roundScript,oldScript]};
const nativeArchive="tools/headless-simulator/native/oxce-source.tar.gz";
function nativeAnchor(path,needle){
 const b=execFileSync("tar",["-xOf",nativeArchive,path],{maxBuffer:20000000}),lines=b.toString("utf8").split(/\r?\n/),i=lines.findIndex(x=>x.includes(needle));assert(i>=0,needle);
 return {path,line:i+1,sha256:sha(b),excerpt:lines[i]};
}
const native={implicitOutput:nativeAnchor("./src/Mod/RuleManufacture.cpp","_producedItemsNames[name] = 1;"),firstDiscoveryScore:nativeAnchor("./src/Savegame/SavedGame.cpp","addResearchScore(currentQueueItem->getPoints());")};
const extraRecipes=[C2,C4,C5,UNPACK,DISK];
for(const id of [...new Set([...ADVANCED_RECIPES,...extraRecipes])]){
 const f=manufactureFields[id],a=rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k)));
 rawSources.push(a);
 if(id===DISK){assert(!/^    (?:producedItems|randomProducedItems|spawnedPersonType|producedCraft|refNode):/m.test(anchored(a)));assert(f.producedItems===undefined&&!f.randomProducedItems?.length&&itemFields[id]);manufactureFields[id]={...f,producedItems:{[id]:1}};}
}
const rules=data.researchRules,scoreOf=id=>{assert(Number.isInteger(score.research[id]?.points),"POINTS_UNKNOWN:"+id);return score.research[id].points;};
for(const id of [WANG,KATA,BOOK,ARC,PIN,DISK]){
 const r=rules[id];rawSources.push(rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("cost: "+r.cost)&&(r.needItem?b.includes("needItem: true"):b.includes("dependencies:"))&&(r.getOneFree.length?b.includes("getOneFree:"):r.dependencies.every(k=>b.includes(k)))));
}
rawSources.push(rawBlock("Piratez_Transformations.rul","  - name: "+KATA,b=>b.includes("cost: 40000")&&b.includes("recoveryTime: 20")&&b.includes("psiStrength: 42")&&b.includes("reactions: 6")&&b.includes("firing: 12")&&b.includes("throwing: 6")&&b.includes("STR_BASIC_FIREARMS_TRAINING")));
rawSources.push(rawBlock("Piratez_Bonuses.rul","  - name: "+KATA,b=>b.includes("firing: 3")&&b.includes("mana: -3")));
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const initialResearch=new Set(Object.values(parent.runs[0].checkpoint.state.world.researched)[0]);
const sourceIds=[DISK,BOOK,ARC,PIN];
const freeResearchSelections=Object.fromEntries(sourceIds.map(id=>[id,rules[id].getOneFree.filter(k=>!initialResearch.has(k)&&!rules[k].disables?.length&&!rules[k].reenables?.length&&Number.isInteger(score.research[k]?.points)&&scoreOf(k)>0&&!sourceIds.includes(k)).sort((a,b)=>scoreOf(b)-scoreOf(a)||a.localeCompare(b))]));
const plans=[
 [C2,"STR_CASINO_KUPON_2",7,4],[C2,BOOK,1,12],[DISK,DISK,1,1],[C5,"STR_CASINO_KUPON_5",7,2],[C5,"STR_TREASURE_CHEST",1,15],
 [C4,"STR_CASINO_KUPON_4",7,3],[C4,ARC,1,14],[C2,BOOK,1,15]
];
const runs=[];
for(const old of parent.runs.slice(0,process.env.XPZ_PILOT==="1"?1:4)){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];
 const priorResearch=new Set(s.world.researched),priorMonths=s.monthlyLedger.length,startFunds=s.world.funds;
 const monthlyInput=Object.fromEntries(Array.from({length:10},(_,i)=>[41+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const rankSelections=rankScripts.map(x=>[x.id,x.event,null]);
 const extraMonthlySelections=Object.fromEntries(Array.from({length:9},(_,i)=>[41+i,[[roundScript.id,null,null],[oldScript.id,null,null],...rankSelections]]));
 const clock=createAdvancedCareerClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource:source,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:50,extraMonthlySelections,additionalRecipes:extraRecipes,freeResearchSelections});
 const startDate=clock.stamp(s),batches=[],allocations=[],priorTraining=s.career.completed.length;
 let idx=0,reason="HORIZON";
 function batch(id,item,n,count){
  const r=clock.recipes.find(r=>r.id===id);assert(r,id);
  const outcome=r.outcomes.findIndex(o=>(Number(o.items[item]||0)+Number(r.fixed[item]||0))===n);assert(outcome>=0,id+":"+item);
  const assigned=Math.min(s.engineers,s.workshopCapacity-r.space);
  clock.manufactureSelectedBatch(s,id,outcome,count,assigned);batches.push({date:clock.stamp(s),id,item,n,count,outcome,weight:r.outcomes[outcome].weight,totalWeight:r.totalWeight});
 }
 for(let day=0;day<140;day++){
  try{
   clock.flush(s);
   if((s.elapsedHours+12)%24===0){
    if((s.world.items.STR_TREASURE_CHEST||0)>0)clock.sell(s,"STR_TREASURE_CHEST",s.world.items.STR_TREASURE_CHEST);
    if(!s.industry.length&&!active(s,R5)){
     const packs=s.world.items[PACK]||0,raw=s.world.items[RAW]||0;
     if(idx<5){batch(...plans[idx++]);}
     else if(packs>0){batch(UNPACK,RAW,1,packs);}
     else if(raw>0){batch(DISK,DISK,1,raw);}
     else if(idx<plans.length){batch(...plans[idx++]);}
     else if((s.world.items[BOOK]||0)<3&&(s.world.items.STR_CASINO_KUPON_2||0)>=2){
      const count=Math.min(8,(s.world.items.STR_CASINO_KUPON_2||0)-1);if(count>=2)batch(C2,BOOK,1,count);
     }
    }
    if(active(s,KATA)&&!s.career.training&&s.career.completed.length===priorTraining){
     if(!clock.train(s,KATA)){reason="KATA_TRAINING_GATE";break;}
    }
   }
   if(s.career.completed.length>priorTraining){reason="KATA_TRAINING_RECOVERED";break;}
   const rating=s.monthResearchIds.reduce((n,k)=>n+scoreOf(k),0)+(s.monthEventPoints||0)+400;
   const threshold=active(s,R4)?6000:5000;
   if(clock.available(s)>0&&!active(s,KATA)){
    const choices=clock.options(s);
    const seen=new Set();
    for(const id of [WANG,KATA,...sourceIds]){
     if(clock.available(s)<=0)break;
     if(id!==WANG&&id!==KATA&&(active(s,R5)||rating>=threshold))continue;
     const type=active(s,id)?"repeatResearch":"research";
     const o=choices.find(x=>x.action.type===type&&x.action.id===id);
     if(!o||s.projects.some(p=>p.id===id))continue;
     let expected=null;
     if(sourceIds.includes(id)){
      const eligible=freeResearchSelections[id].filter(k=>!active(s,k)&&!s.world.disabled.has(k)&&!seen.has(k));
      if(!eligible.length)continue;expected=eligible[0];
      if(type==="repeatResearch"&&!o.evidence.targets.includes(expected))continue;
      // A shared free reward can be selected by another source already
      // underway. Avoid that collision rather than claiming both.
      if(s.projects.some(p=>freeResearchSelections[p.id]?.find(k=>!active(s,k)&&!s.world.disabled.has(k))===expected))continue;
      seen.add(expected);
     }
     const n=Math.min(clock.available(s),Math.max(1,Math.floor(rules[id].cost/2)));
     clock.begin(s,id,n,50,type==="repeatResearch");allocations.push({id,type,date:clock.stamp(s),expected});
    }
   }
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
 const completedNew=[...s.world.researched].filter(k=>!priorResearch.has(k)).sort(),training=s.career.completed.slice(priorTraining),rankEvidence=s.trace.filter(t=>/^persuasionEvent/.test(t.type)&&/^STR_CAPTAINS_RANK_/.test(t.id));
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,batches,allocations,income,spend,completedNew,frontier,wang:active(s,WANG),kataResearch:active(s,KATA),rank:active(s,R5)?5:active(s,R4)?4:3,rankEvidence,training,kata:clock.verdict(s,KATA),snapshot:clock.snapshot(s),monthly,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);
 console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,idx,batches:batches.length,rank:report.rank,wang:report.wang,kataResearch:report.kataResearch,training:training.map(t=>({id:t.id,delta:t.delta})),newResearch:completedNew.length,frontier:frontier.filter(x=>x.complete).length,monthly:monthly.map(m=>[m.month,m.researchPoints,m.eventPoints,m.rating,m.after]),remaining:sourceIds.map(k=>[k,s.world.items[k]||0])}));
}
const out={schema:"ATLAS_FORWARD_KATA_TRAINING_V4_23",actualGameCertified:false,normalizationComplete:false,scope:"Conditional continuation of V4.22 with explicit finite selected manufacturing batches, monthly event reward scenarios, timed repeat research, original captain rank score gates and training recovery. No assumed combat score; inherited economy, RNG and earlier recovery remain conditional.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes),[rankPath]:sha(rankBytes)},rawSources,native,roundup,roundScript,oldSource,oldScript,freeResearchSelections,plans,runs,summary:{runs:runs.length,rank5:runs.filter(r=>r.rank>=5).length,wang:runs.filter(r=>r.wang).length,kataResearch:runs.filter(r=>r.kataResearch).length,kataRecovered:runs.filter(r=>r.training.some(t=>t.id===KATA)).length,distinctNewResearch:new Set(runs.flatMap(r=>r.completedNew)).size}};
fs.writeFileSync(process.env.XPZ_PILOT==="1"?"tools/data/overcap-forward-kata-training-v4-pilot.json":"tools/data/overcap-forward-kata-training-v4.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(out.summary));
