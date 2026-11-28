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






const parentPath="tools/data/overcap-forward-trophy-bounty-procurement-v4.json",parentBytes=fs.readFileSync(parentPath),parent=JSON.parse(parentBytes);
assert.equal(parent.schema,"ATLAS_FORWARD_TROPHY_BOUNTY_PROCUREMENT_V4_19");
const rankPath="tools/data/overcap-forward-library-sample-v4.json",rankBytes=fs.readFileSync(rankPath),rankParent=JSON.parse(rankBytes);
const KATA="STR_GUN_KATA_TRAINING",GUNS="STR_GUNS_N_AMMO_FINISHED",REPORTS="STR_EXPEDITION_REPORTS",INDONESIA="STR_INDONESIA",RANK="STR_CAPTAINS_RANK_03",DEALERS="STR_CONTACT_DEALERS",C3="STR_CASINO_KUPON_3_RECLAIM",C5="STR_CASINO_KUPON_5_RECLAIM";
for(const [id,cost,days,upkeep,labs,workshops] of [["STR_LIBRARY",1050000,18,40000,1,0],["STR_WORKSHOP",800000,32,75000,0,30]]){
 const a=rawBlock("Piratez.rul","  - type: "+id,b=>b.includes("buildCost: "+cost)&&b.includes("buildTime: "+days)&&b.includes("monthlyCost: "+upkeep)&&(!labs||b.includes("labs: "+labs))&&(!workshops||b.includes("workshops: "+workshops)));
 economy.facilities[id]={monthlyCost:upkeep,labs,personnel:0,workshops,blockSha256:a.blockSha256};rawSources.push(a);
}
const ranks=rankParent.events.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id)),rankScripts=rankParent.scripts.filter(e=>/^STR_CAPTAINS_RANK_0[345]$/.test(e.id));
for(const a of [...ranks.map(e=>e.anchor),...rankScripts.map(e=>e.anchor)]){anchored(a);rawSources.push(a);}
const reportAnchor=rawBlock("Piratez.rul","  - name: "+REPORTS,b=>b.includes("cost: 4")&&b.includes("destroyItem: true")&&b.includes(INDONESIA)&&b.includes("getOneFree:"));
assert(data.researchRules[REPORTS].getOneFree.includes(INDONESIA));
rawSources.push(reportAnchor);
const extraRecipes=[C3,C5];
for(const id of extraRecipes){const f=manufactureFields[id];rawSources.push(rawBlock("Piratez.rul","  - name: "+id,b=>b.includes("time: "+f.time)&&Object.keys(f.requiredItems).every(k=>b.includes(k))));}
const eventId="STR_NOGREEN_YESRED_MAJESTY",scriptId="STR_NOGREEN_YESRED_EVENTS #order absolute";
const ea=rawBlock("Piratez_Events.rul","  - name: "+eventId,b=>b.includes("points: 500")&&b.includes("timerRandom: 43400"));
const sa=rawBlock("Piratez_Events.rul","  - type: "+scriptId,b=>b.includes(eventId+": 100")&&b.includes("STR_CAPTAIN_YESRED_NOGREEN: true")&&b.includes("executionOdds: 25"));
const eb=anchored(ea),sb=anchored(sa);
const fixed=Object.fromEntries([...eb.matchAll(/^      (STR_\w+): (\d+)$/gm)].map(m=>[m[1],Number(m[2])]));
assert(!/randomItemList|randomMultiItemList|everyItemList/.test(eb)&&eb.includes("researchList: [STR_ARISTOCRACY]")&&eb.includes("funds: -300000"));assert.deepEqual(fixed,{STR_CULTURAL_WEALTH:25});
const event={id:eventId,fixed,pool:[],research:["STR_ARISTOCRACY"],interrupt:null,points:500,funds:-300000,timer:60,timerRandom:43400,anchor:ea};
const sc={id:scriptId.split(" ")[0],event:eventId,positive:["STR_CAPTAIN_YESRED_NOGREEN"],negative:[],firstMonth:0,lastMonth:-1,executionOdds:25,minScore:null,weight:100,totalWeight:[...sb.matchAll(/^        STR_\w+: (\d+)$/gm)].reduce((n,m)=>n+Number(m[1]),0),anchor:sa,weightsAnchor:sa};
rawSources.push(ea,sa);
const source={...persuasionSource,events:[...persuasionSource.events,...ranks,event],scripts:[...persuasionSource.scripts.filter(x=>x.id!==sc.id),...rankScripts,sc]};
const repeat=(n,p)=>Array.from({length:n},()=>p);
const couponPlan=[
 [C5,"STR_CASINO_KUPON_5",7],...repeat(4,[C5,"STR_TREASURE_CHEST",1]),[C5,"STR_CASINO_KUPON_5",7],...repeat(5,[C5,"STR_TREASURE_CHEST",1]),
 [C3,"STR_CASINO_KUPON_3",7],...["STR_GOVT_MAGNUM","STR_MP","STR_ASMG","STR_TOMMYGUN","STR_INFANTRY_RIFLE","STR_CAWS","STR_DRAGOON_RIFLE","STR_NITRO_EXPRESS","STR_LACC","STR_HEAVY_CANNON","STR_GRENADE_LAUNCHER","STR_RECOILLESS_RIFLE"].map(x=>[C3,x,1]),
];
assert(couponPlan.every(([id,k,n])=>manufactureFields[id].randomProducedItems.some(z=>z[1][k]===n)));
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
const encode=x=>JSON.parse(JSON.stringify(x,(k,v)=>v instanceof Set?{$set:[...v]}:v instanceof Map?{$map:[...v]}:v));
const rules=data.researchRules;
const critical=new Set([...rules[KATA].dependencies,...rankScripts.flatMap(x=>x.positive),INDONESIA,DEALERS,GUNS]);
const explicitPriority=new Set([REPORTS,DEALERS,"STR_CONTACT_DR_WANG",...rules[GUNS].dependencies]);
const scoreOf=id=>Number.isInteger(score.research[id]?.points)?score.research[id].points:0;
const excluded=/^(?:STR_CAPTAIN_|STR_CHOOSE_|STR_CODEX_|STR_REJECT_THE_POWER|STR_ACCEPT_THE_POWER|STR_GDX_|STR_GODS_|STR_DATING_|STR_ONE_TROPHY_|STR_ANY_BASIC_TROPHY)/;
function allowed(s,id){
 const r=rules[id];return !!r&&r.cost>0&&!excluded.test(id)&&!r.reenables?.length&&!r.disables?.length&&!(r.requiresBaseFunc||[]).some(x=>!s.world.baseFunctions.has(x))&&(scoreOf(id)>0||explicitPriority.has(id));
}
const runs=[];
for(const old of parent.runs.slice(0,process.env.XPZ_PILOT==="1"?1:4)){
 const s=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(s.world),old.checkpoint.worldHash);
 assert.equal(sha(JSON.stringify(old.checkpoint.state)),old.checkpoint.fullStateHash);
 s.trace=[];
 const priorResearch=new Set(s.world.researched),priorMonths=s.monthlyLedger.length,startFunds=s.world.funds;
 const monthlyInput=Object.fromEntries(Array.from({length:10},(_,i)=>[36+i,{countryFunding:economy.fundingTarget,regionalNet:0,otherMaintenance:50000+s.career.salary}]));
 const rankSelections=rankScripts.map(x=>[x.id,x.event,null]);
 const extraMonthlySelections=Object.fromEntries(Array.from({length:9},(_,i)=>[36+i,[[sc.id,"STR_ARISTOCRACY",null],...rankSelections]]));
 const clock=createAdvancedCareerClock(data,{facilityFields,itemFields,manufactureFields,economy,monthlyInput,missionSource,bridgeSource,persuasionSource:source,captainSource,orderMode:"strict",hierarchyMode:"control",maxMonth:45,extraMonthlySelections,additionalRecipes:extraRecipes,freeResearchSelections:{[REPORTS]:INDONESIA}});
 const startDate=clock.stamp(s),productions=[],allocations=[];
 let idx=0,hired=0,reason="HORIZON",idle=0;
 for(let day=0;day<105;day++){
  try{
   clock.flush(s);
   if((s.elapsedHours+12)%24===0){
    if((s.world.items.STR_TREASURE_CHEST||0)>0)clock.sell(s,"STR_TREASURE_CHEST",s.world.items.STR_TREASURE_CHEST);
    if(!hired&&s.world.funds>=4200000){clock.hire(s,15);hired=15;}
    if(!s.industry.length&&idx<couponPlan.length){
     const p=couponPlan[idx],f=manufactureFields[p[0]];
     if(Object.entries(f.requiredItems).every(([k,n])=>(s.world.items[k]||0)>=n)){productions.push(clock.produce(s,...p));idx++;}
     else {const k=Object.keys(f.requiredItems)[0];if((s.world.items[k]||0)===0)throw Error("COUPON_PLAN_EXHAUSTED:"+k);}
    }
   }
   // Fill each day using only current engine-provided research choices.
   // Allocate remaining work rather than blindly overstaffing one project.
   for(const p of s.projects){if(clock.available(s)<=0)break;const n=Math.min(clock.available(s),Math.max(0,p.cost-p.spent-p.assigned));if(n)clock.assign(s,p.id,p.assigned+n);}
   if(clock.available(s)>0){
    const choices=clock.options(s).filter(o=>o.action.type==="research"&&allowed(s,o.action.id)).map(o=>o.action.id);
    const weighted=id=>{
     const r=rules[id],work=s.fixedCosts[id]?.cost??Math.max(1,Math.floor(r.cost/2));
     const unlock=(r.unlocks||[]).filter(k=>!active(s,k)&&rules[k]?.cost===0).reduce((n,k)=>n+scoreOf(k),0);
     const priority=id===REPORTS||id===DEALERS?10000:explicitPriority.has(id)?35:0;
     return (scoreOf(id)+unlock+priority)/work;
    };
    choices.sort((a,b)=>weighted(b)-weighted(a)||scoreOf(b)-scoreOf(a)||a.localeCompare(b));
    for(const id of choices){
     if(clock.available(s)<=0)break;
     // Do not allow simultaneous projects to overlap with any possible bonus research.
     const r=rules[id],freeSet=new Set([...(r.getOneFree||[]),...Object.values(r.getOneFreeProtected||{}).flat()]);
     if(s.projects.some(p=>freeSet.has(p.id)||(rules[p.id].getOneFree||[]).includes(id)||Object.values(rules[p.id].getOneFreeProtected||{}).flat().includes(id)||(rules[p.id].disables||[]).includes(id)||(r.disables||[]).includes(p.id)))continue;
     const n=Math.min(clock.available(s),s.fixedCosts[id]?.cost??Math.max(1,Math.floor(r.cost/2)));
     clock.begin(s,id,n,50);
     allocations.push({date:clock.stamp(s),id,assigned:n,points:scoreOf(id),priority:weighted(id)});
    }
   }
   if(active(s,DEALERS)&&active(s,INDONESIA)&&idx===couponPlan.length&&!s.industry.length&&!s.projects.length){reason="RANK3_AND_DEALERS_COMPLETE";break;}
   if(!s.projects.length&&idx===couponPlan.length&&!s.industry.length){if(++idle>=2){reason="AVAILABLE_RESEARCH_EXHAUSTED";break;}}else idle=0;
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
 const completedNew=[...s.world.researched].filter(k=>!priorResearch.has(k)).sort();
 const rankEvidence=s.trace.filter(t=>/^persuasionEvent/.test(t.type)&&/^STR_CAPTAINS_RANK_/.test(t.id));
 const report={root:old.root,sourceFullStateHash:old.checkpoint.fullStateHash,sourceWorldHash:old.checkpoint.worldHash,startDate,startFunds,date:clock.stamp(s),reason,funds:s.world.funds,hired,scientists:s.scientists,productions,couponDone:idx,couponTotal:couponPlan.length,allocations,income,spend,completedNew,frontier,collection,indonesia:active(s,INDONESIA),dealers:active(s,DEALERS),newspaper:active(s,"STR_NEWSPAPER"),rank:active(s,"STR_CAPTAINS_RANK_05")?5:active(s,"STR_CAPTAINS_RANK_04")?4:active(s,RANK)?3:2,rankEvidence,kata:clock.verdict(s,KATA),snapshot:clock.snapshot(s),monthly,checkpoint:{worldHash:exactStateHash(s.world),fullStateHash:sha(JSON.stringify(state)),state},trace:s.trace.filter(t=>t.type!=="researchDay"||t.projects.length)};
 runs.push(report);
 console.log(JSON.stringify({root:old.root,reason,date:report.date,funds:report.funds,hired,scientists:s.scientists,idx,indonesia:report.indonesia,dealers:report.dealers,rank:report.rank,newResearch:completedNew.length,collection:collection.filter(x=>x.after).length,frontier:frontier.filter(x=>x.complete).length,monthly:monthly.map(m=>[m.month,m.researchPoints,m.eventPoints,m.rating,m.after])}));
}
const out={schema:"ATLAS_FORWARD_CAPTAIN_SCORE_V4_20",actualGameCertified:false,normalizationComplete:false,scope:"Conditional high-psi continuation of V4.19; selected coupon rewards and one explicit country-information draw, selected eligible monthly captain event, paid scientist hiring, source-gated score-prioritized projects. No arbitrary research, stock or combat score. Storage and partial scheduler remain conditional.",inputs:{...Object.fromEntries(Object.entries(files).map(([k,p])=>[p,sha(bytes[k])])),[parentPath]:sha(parentBytes),[rankPath]:sha(rankBytes)},rawSources,event,script:sc,couponPlan,freeResearchSelections:{[REPORTS]:INDONESIA},runs,summary:{runs:runs.length,indonesia:runs.filter(r=>r.indonesia).length,rank3:runs.filter(r=>r.rank>=3).length,dealers:runs.filter(r=>r.dealers).length,distinctNewResearch:new Set(runs.flatMap(r=>r.completedNew)).size}};
fs.writeFileSync(process.env.XPZ_PILOT==="1"?"tools/data/overcap-forward-captain-score-v4-pilot.json":"tools/data/overcap-forward-captain-score-v4.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(out.summary));
