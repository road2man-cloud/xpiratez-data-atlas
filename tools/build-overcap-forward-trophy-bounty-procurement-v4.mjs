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





const parentPath="tools/data/overcap-forward-gyro-gun-collection-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_GYRO_GUN_COLLECTION_V4_18");
const rankPath="tools/data/overcap-forward-library-sample-v4.json",rankBytes=fs.readFileSync(rankPath),rankParent=JSON.parse(rankBytes);
const KATA="STR_GUN_KATA_TRAINING",GUNS="STR_GUNS_N_AMMO_FINISHED",GAMBLER="STR_TROPHY_GAMBLER",JACK="STR_TROPHY_CREDIT_JACK",BANK="STR_TROPHY_CREDIT_GOBLIN_ZAXX",TARGET="STR_TROPHY_TARGET_50_JACK",CHEST="STR_COIN_CHEST",C1="STR_CASINO_KUPON_1_RECLAIM",C2="STR_CASINO_KUPON_2_RECLAIM",C3="STR_CASINO_KUPON_3_RECLAIM",C4="STR_CASINO_KUPON_4_RECLAIM",C5="STR_CASINO_KUPON_5_RECLAIM",SPIN="STR_SPIN_THE_WHEEL",PACK="STR_WASTELANDER_BACKPACK_EX";
for(const [id,cost,days,upkeep,labs,workshops] of [["STR_LIBRARY",1050000,18,40000,1,0],["STR_WORKSHOP",800000,32,75000,0,30]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops)));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
}
const nativeArchive="tools/headless-simulator/native/oxce-source.tar.gz";
function nativeAnchor(path,needle){
 const b=execFileSync("tar",["-xOf",nativeArchive,path],{maxBuffer:20000000});
 const lines=b.toString("utf8").split(/\r?\n/),i=lines.findIndex(x=>x.includes(needle));assert(i>=0,needle);
 return {path,line:i+1,sha256:sha(b),excerpt:lines[i]};
}
const native={implicitOutput:nativeAnchor("./src/Mod/RuleManufacture.cpp","_producedItemsNames[name] = 1;"),transferDefault:nativeAnchor("./src/Mod/RuleItem.cpp","_transferTime(24)")};
const bankRewards=["MINI_SHOTGUN","BLACK_ADDER","HARPOON_CARBINE","OGRE_SHOTGUN","BANK_FAVORS","MAGNUM"].map(x=>"STR_BOUNTY_HUNTING_PRIZE_"+x),jackRewards=["PEACEMAKER","EAGLE","JACK_FAVOR"].map(x=>"STR_BOUNTY_HUNTING_PRIZE_"+x),rewards=[...bankRewards,...jackRewards];
const implicit=[GAMBLER,...rewards],extraRecipes=[PACK,"STR_CASH_BAG_XXX",C2,C3,C4,C5,"STR_COIN_CHEST_BOUNTY",...implicit];
const recipeAnchors={};
for(const id of [...new Set([...ADVANCED_RECIPES,...extraRecipes])]){
 const f=manufactureFields[id];assert(f&&f.time>0);
 const a=rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k)));
 rawSources.push(a);recipeAnchors[id]=a;
 if(implicit.includes(id)){
  const text=anchored(a);assert(!/^[ ]{4}(?:producedItems|randomProducedItems|spawnedPersonType|producedCraft|refNode):/m.test(text));
  assert(itemFields[id]&&f.producedItems===undefined&&!f.randomProducedItems?.length);
  manufactureFields[id]={...f,producedItems:{[id]:1}};
 }
}
const stockOrders=[["STR_RED_PEPPER",8],["STR_MINI_SHOTGUN",1],["STR_BLACK_ADDER",1],["STR_HARPOON_CARBINE",1],["STR_OGRE_SHOTGUN",1],["STR_MAGNUM",1]];
const stockPurchaseCatalog={};
for(const [id,count] of stockOrders){
 const f=itemFields[id];assert(f&&f.costBuy>0&&f.requiresBuy?.length&&Number.isFinite(f.size));
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("costBuy: "+f.costBuy)&&b.includes("size: "+f.size)&&f.requiresBuy.every(k=>b.includes(k)));
 const body=anchored(a);
 assert(!/^    (?:refNode|requires|requiresBuyCountry|requiresBuyBaseFunc|buyRequirements|monthlyBuyLimit|transferTime):/m.test(body),id+" unsupported purchase field");
 assert(!f.requires&&!f.requiresBuyCountry&&!f.requiresBuyBaseFunc&&!f.monthlyBuyLimit);
 const fields={exists:true,buyCost:f.costBuy,generalRequires:[],buyRequires:f.requiresBuy,buyRequirements:[],buyRequiresBaseFunc:[],buyRequiresCountry:null};
 if(data.itemSupply[id])for(const [k,v] of Object.entries(fields))assert.deepEqual(data.itemSupply[id][k],v,id+":"+k);
 else data.itemSupply[id]=fields;
 stockPurchaseCatalog[id]={cost:f.costBuy,size:f.size,hours:24,anchor:a,count};
 rawSources.push(a);
}
const ranks=rankParent.events.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id)),rankScripts=rankParent.scripts.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id));
for(const a of [...ranks.map(e=>e.anchor),...rankScripts.map(e=>e.anchor)]){anchored(a);rawSources.push(a);}
const source={...persuasionSource,events:[...persuasionSource.events,...ranks],scripts:[...persuasionSource.scripts,...rankScripts]};
const repeat=(n,op)=>Array.from({length:n},()=>op);
const seedPlan=[
 [PACK,"STR_CASH_BAG",1],["STR_CASH_BAG_XXX","STR_CREDIT_CHIP_M",25],
 [C3,"STR_CASINO_KUPON_3",7],[C3,"STR_CASINO_KUPON_4",1],[C4,"STR_CASINO_KUPON_4",7],[C4,"STR_CASINO_KUPON_5",1],
 ...repeat(4,[C5,"STR_CASINO_KUPON_5",7]),[C5,"STR_GLAMOUR",36],
 ...repeat(4,[C5,"STR_TREASURE_CHEST",1]),...repeat(11,[C5,CHEST,1]),...repeat(7,[C5,TARGET,5]),
 ...["STR_EGGPLANT","STR_BANANAS","STR_PUMPKIN","STR_GRAPES","STR_ORANGE"].flatMap(x=>repeat(3,[SPIN,x,3])),
 [C1,"STR_CASINO_KUPON_1",7],[C1,"STR_REVOLVER_POLICE",1],[C1,"STR_SMG_RAMSH",1],[C1,"STR_SNUBBY",1],[C1,"STR_MAUSER",1],[C1,"STR_SKORPION",1],[C1,"STR_SHOTGUN_POLICE",1]
];
for(const [id,k,n] of seedPlan){const f=manufactureFields[id];assert((f.producedItems?.[k]||0)===n||f.randomProducedItems?.some(z=>(z[1][k]||0)+(f.producedItems?.[k]||0)===n),id+":"+k);}
const targets=[...new Set(["STR_BOUNTY_HUNTING","STR_TROPHIES",CHEST,"STR_EGGPLANT","STR_BANANAS","STR_PUMPKIN","STR_RED_PEPPER","STR_GRAPES","STR_ORANGE","STR_TROPHY_GAMBLER_PREQ",GAMBLER,"STR_ANY_BASIC_TROPHY_UNLOCKED",...rewards.map(x=>x+"_PREQ"),...rewards,"STR_CONTACT_DEALERS","STR_CONTACT_DR_WANG","STR_MAGNUM","STR_NEWSPAPER",...data.researchRules[GUNS].dependencies,GUNS,KATA])];
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const runs=[];
for(const old of parent.runs){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);
 assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];
 const priorResearch=new Set(s.world.researched),priorMonths=s.monthlyLedger.length,startFunds=s.world.funds;
 const monthlyInput=Object.fromEntries(Array.from({length:12},(_,i)=>[32+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const rankSelections=rankScripts.map(x=>[x.id,x.event,null]);
 const extraMonthlySelections=Object.fromEntries(Array.from({length:10},(_,i)=>[32+i,rankSelections]));
 const clock=createAdvancedCareerClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource:source,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:44,extraMonthlySelections,additionalRecipes:extraRecipes,stockPurchaseCatalog});
 const startDate=clock.stamp(s),productions=[],purchases=[],ordered=new Set();
 const need=([id])=>{const f=manufactureFields[id];return f.requires.every(k=>active(s,k))&&(f.requiresBaseFunc||[]).every(k=>s.world.baseFunctions.has(k))&&Object.entries(f.requiredItems).every(([k,n])=>(s.world.items[k]||0)>=n)&&s.world.funds>=(f.cost||0);};
 const produce=(p)=>productions.push(clock.produce(s,...p));
 let idx=0,chests=0,jackTokens=0,reason="HORIZON",selectionKey=null,stalled=0;
 const finishedRewards=new Set();
 for(let day=0;day<190;day++){
  try{
   clock.flush(s);
   if((s.elapsedHours+12)%24===0){
    if((s.world.items.STR_TREASURE_CHEST||0)>0)clock.sell(s,"STR_TREASURE_CHEST",s.world.items.STR_TREASURE_CHEST);
    for(const [id,count] of stockOrders){
     if(ordered.has(id))continue;
     const gate=stockPurchaseCatalog[id],req=data.itemSupply[id].buyRequires;
     if(req.every(k=>active(s,k))&&s.world.funds>=gate.cost*count){clock.buyStock(s,id,count);ordered.add(id);purchases.push({id,count,cost:gate.cost*count});}
    }
    if(!s.industry.length){
     const pendingReward=rewards.find(id=>!active(s,id)&&!finishedRewards.has(id)&&need([id]));
     if(!active(s,GAMBLER)&&!finishedRewards.has(GAMBLER)&&need([GAMBLER])){produce([GAMBLER,GAMBLER,1]);finishedRewards.add(GAMBLER);}
     else if(pendingReward){produce([pendingReward,pendingReward,1]);finishedRewards.add(pendingReward);}
     else if(chests<10&&need(["STR_COIN_CHEST_BOUNTY"])){produce(["STR_COIN_CHEST_BOUNTY",BANK,300]);chests++;}
     else if(jackTokens<31&&need(["STR_TROPHY_TARGET_50_JACK_DA"])&&(s.world.items[JACK]||0)<1700){produce(["STR_TROPHY_TARGET_50_JACK_DA",JACK,50]);jackTokens++;}
     else if(idx<seedPlan.length&&need(seedPlan[idx])){produce(seedPlan[idx++]);}
    }
   }
   const key=JSON.stringify([[...s.world.researched].sort(),[...s.world.disabled].sort(),[...s.world.baseFunctions].sort(),s.world.items,s.projects.map(p=>p.id),s.world.month,s.deliveryDue]);
   if(clock.available(s)>0&&key!==selectionKey){
    const choices=clock.options(s).filter(o=>o.action.type==="research"&&targets.includes(o.action.id)).map(o=>o.action.id).sort((a,b)=>targets.indexOf(a)-targets.indexOf(b));
    for(const id of choices){if(!clock.available(s))break;clock.begin(s,id,1,50);}
    selectionKey=key;
   }
   if(s.projects.length&&clock.available(s))clock.assign(s,s.projects[0].id,s.projects[0].assigned+clock.available(s));
   if(idx===seedPlan.length&&active(s,GAMBLER)&&rewards.every(k=>active(s,k))&&ordered.size===stockOrders.length&&!s.industry.length&&!s.projects.length&&!s.transfers.length){
    if(++stalled>=2){reason="TROPHY_BOUNTY_PROCUREMENT_COMPLETE";break;}
   }else stalled=0;
   if(s.elapsedHours+24>=(Date.UTC(2604,3,1)-Date.UTC(2601,0,1,12))/3600000){reason="MARCH_LIMIT";break;}
   clock.tick(s);
  }catch(e){reason=e.message;break;}
 }
 const monthly=s.monthlyLedger.slice(priorMonths),state=encode({...s,trace:undefined});
 const spend=s.trace.filter(t=>["careerTrainingStart","manufactureStart","constructionStart","purchaseOrder"].includes(t.type)).reduce((n,t)=>n+t.cost,0);
 const income=s.trace.filter(t=>t.type==="stockSale").reduce((n,t)=>n+t.income,0);
 assert.equal(startFunds+income-spend+monthly.reduce((n,r)=>n+r.countryFunding-r.maintenance+r.bonus,0),s.world.funds);
 assert(s.trace.every((t,i)=>!i||t.elapsedHours>=s.trace[i-1].elapsedHours));
 const frontier=data.researchRules[KATA].dependencies.map(id=>({id,complete:active(s,id),missingResearch:(data.researchRules[id]?.dependencies||[]).filter(k=>!active(s,k))}));
 const collection=data.researchRules[GUNS].dependencies.map(id=>({id,before:priorResearch.has(id),after:active(s,id)}));
 const completedNew=[...s.world.researched].filter(k=>!priorResearch.has(k)).sort(),rankBlocks=s.trace.filter(t=>t.type==="persuasionEventBlocked"&&/^STR_CAPTAINS_RANK_/.test(t.id));
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,seedDone:idx,seedTotal:seedPlan.length,chests,jackTokens,productions,purchases,income,spend,completedNew,frontier,collection,gambler:active(s,GAMBLER),basicTrophy:active(s,"STR_ANY_BASIC_TROPHY_UNLOCKED"),rewards:rewards.map(id=>({id,complete:active(s,id)})),rankBlocks,credits:{jack:s.world.items[JACK]||0,bank:s.world.items[BANK]||0},kata:clock.verdict(s,KATA),snapshot:clock.snapshot(s),monthly,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);
 console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,seedDone:idx,seedTotal:seedPlan.length,chests,jackTokens,gambler:report.gambler,basicTrophy:report.basicTrophy,rewards:report.rewards,purchases:ordered.size,credits:report.credits,collection:collection.filter(x=>x.after).length,completedNew,frontier:frontier.filter(x=>x.complete).length,rankBlocks:rankBlocks.slice(-3)}));
}
assert.equal(runs.length,4);
const out={schema:"ATLAS_FORWARD_TROPHY_BOUNTY_PROCUREMENT_V4_19",actualGameCertified:false,normalizationComplete:false,scope:"Conditional continuation of V4.18 with selected casino results, finite real inventory conversion, implicit manufactured rewards validated against original native defaults, item purchases with exact research gates and conditional storage, and unmodified captain score gates. No fabricated cash, stock, combat scores or mission success. Partial scheduler and inherited economy.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes),[rankPath]:sha(rankBytes)},rawSources,native,stockPurchaseCatalog,recipeAnchors,seedPlan,targets,rewards,runs,summary:{runs:runs.length,gambler:runs.filter(r=>r.gambler).length,basicTrophy:runs.filter(r=>r.basicTrophy).length,allRewards:runs.filter(r=>r.rewards.every(x=>x.complete)).length,distinctNewResearch:new Set(runs.flatMap(r=>r.completedNew)).size}};
fs.writeFileSync("tools/data/overcap-forward-trophy-bounty-procurement-v4.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(out.summary));
