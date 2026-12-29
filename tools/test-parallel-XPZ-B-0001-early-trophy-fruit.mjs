// B-owned source-bound follow-up from verified month-30 ALT4 GDX candidate.
// Isolated conditional supply continuation with retroactive receipt accounting. No production changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession as legacySession} from '../public/research-v2/forward/forward-core.js';
import {newForwardSession as proposalSession} from '../public/research-v2/forward/forward-core-b-proposal.js';
import {availableItemRewards,applyItemReward} from '../public/research-v2/forward/item-reward-replay-b-proposal.mjs';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const p=read('XPZ-B-0001-gdx-rejoin-month30-report.json'),early=read('XPZ-B-0001-gdx-early-continuation-report.json'),pers=read('XPZ-B-0001-gdx-persuasion-probe-report.json'),school=read('XPZ-B-0001-gdx-pupil-school-rejoin-report.json');
for(const [k,h] of Object.entries(p.source.pin))assert.equal(blob(k),h,k);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
globalThis.fetch=async u=>{const k=String(u).split('?')[0];return fs.existsSync(k)?new Response(fs.readFileSync(k)):new Response(null,{status:404});};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const t=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),m='export const directCareerRows = ';
const row=JSON.parse(t.slice(t.indexOf(m)+m.length).trim().replace(/;$/,''))[p.source.id];
const actions=[...row.actions.slice(0,188),...early.newActions,...pers.suffix,...school.suffix,...p.rejoinedActions];
assert.equal(actions.length,2129);

// The prior branch actions are already verified. Reconstruct them once to
// insert the missing original receipt and validate every later action anew.
const earlier=read('XPZ-B-0001-gdx-month30-followup-report.json'),hostage=read('XPZ-B-0001-gdx-hostage-reward-report.json'),free=read('XPZ-B-0001-gdx-free-research-report.json'),stone=read('XPZ-B-0001-gdx-sivalinga-offering-report.json');
const original=[...actions,...earlier.suffix,...hostage.suffix,...free.suffix,...stone.suffix.slice(0,4)];
assert.equal(original.length,2137);
const ev='STR_SACRIFICES',bless='STR_MUTANT_BLESSINGS',offering='STR_OFFERING_TO_PURPLE_BLOOM';
const originalIndex=835;
assert.equal(original[originalIndex].event,ev);assert.equal(original[originalIndex].type,'eventItem');
assert.equal(original.filter(a=>a.type==='collectItemReward'&&a.sourceIndex===originalIndex).length,0);


import {restoreSacrificeFixedProjection} from '../docs/parallel-development/evidence/B/proposals/sacrifice-fixed-projection.mjs';
import {readyFacilityCapabilityRoute,facilityProviders} from '../public/soldiers/modern/facility-capability.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rules=fs.readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez.rul');
assert.equal(sha(rules),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
const rt=rules.toString('utf8'),block=(tag,id)=>{const start=rt.indexOf('  - '+tag+': '+id+'\r\n')>=0?rt.indexOf('  - '+tag+': '+id+'\r\n'):rt.indexOf('  - '+tag+': '+id+'\n');assert(start>=0,id);return rt.slice(start).split(/\r?\n  - (?:name|type|id): /)[0];};
const pepper=block('type','STR_RED_PEPPER'),grapes=block('type','STR_GRAPES'),wheel=block('name','STR_SPIN_THE_WHEEL');
assert.match(pepper,/requiresBuy:\s*- STR_CUISINE/);assert.match(pepper,/costBuy: 400/);assert(!/costBuy:/.test(grapes));assert.match(wheel,/\[7, \{STR_GRAPES: 3\}\]/);assert.match(wheel,/\[7, \{STR_RED_PEPPER: 3\}\]/);assert.equal([...wheel.matchAll(/- \[(\d+), \{/g)].reduce((n,m)=>n+Number(m[1]),0),666);
const restored=restoreSacrificeFixedProjection(data);assert(restored.ok);
const prior=read('XPZ-B-0001-sacrifice-early-monthly-result.json');
assert.equal(sha(fs.readFileSync('XPZ-B-0001-sacrifice-early-monthly-result.json')),'121047a62e43265f92874840f9145724b0e267eb288d1d47145a3a9bc23f4e10');
assert.equal(prior.end.actions,2196);
const inserts=new Map(prior.log.map(r=>[r.index,r.step])),mapping=[],steps=[],rebind=[];
let j=0;
for(let i=0;i<prior.end.actions;i++){
 if(inserts.has(i)){steps.push(inserts.get(i));continue;}
 let a=original[j];assert(a);mapping.push(i);
 if(a.type==='collectItemReward'){
  const sourceIndex=mapping[a.sourceIndex];assert(Number.isInteger(sourceIndex));
  if(sourceIndex!==a.sourceIndex)rebind.push({oldIndex:j,newIndex:i,oldSource:a.sourceIndex,newSource:sourceIndex,key:a.receiptKey});
  a={...a,sourceIndex};
 }
 steps.push(a);j++;
}
assert.equal(j,2137);assert.deepEqual(rebind,prior.rebind);

const s=proposalSession(data,{contextual:true}),stock=id=>s.current().items[id]??0,has=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
const at=steps.findIndex(a=>a.event==='STR_ENJOYING_THE_DREAM'&&a.research==='STR_CLOAKING_DEVICE');assert.equal(at,575);
const probes=[],fundsHistory=[],later=[];
for(let i=0;i<at;i++){
 const a=steps[i],r=s.append(a);assert(r.ok,JSON.stringify({i,a,reason:r.reason}));
 if(a.type==='advanceMonth')fundsHistory.push({i,month:s.current().month,funds:s.current().funds,cuisine:has('STR_CUISINE'),gambling:has('STR_GAMBLING')});
}
const ids=['STR_CUISINE','STR_GAMBLING','STR_MESS_HALL','STR_ALCHEMY','STR_HELLERIUM_PLANT','STR_MESS_HALL_ADV','STR_DRUG_DEN','STR_MONSTER_HUNTS_PRIMAL','STR_WASTELAND_PRIESTESS_4','STR_EXPEDITIONS','STR_MUTANT_EGG'];
const items=['STR_RED_PEPPER','STR_GRAPES','STR_CREDIT_CHIP_M','STR_TROPHY_CREDIT_JACK','STR_LOOTBOX_EXPEDITION','STR_MUTANT_EGG'];
const snap=()=>({actions:s.actionCount(),month:s.current().month,funds:s.current().funds,research:s.current().researched.size,functions:[...s.current().baseFunctions],gates:Object.fromEntries(ids.map(id=>[id,{active:has(id),missing:(data.researchRules[id]?.dependencies||[]).filter(x=>!has(x))}])),items:Object.fromEntries(items.map(id=>[id,stock(id)]))});
const start=snap(),baseline=new Set(s.current().researched),providers=facilityProviders(data,'GAMB').map(([id,r])=>({id,research:r.research,requires:r.requires,missingResearch:r.research.filter(id=>!has(id)),missingFunctions:r.requires.filter(id=>!s.current().baseFunctions.has(id))}));
function attempt(step,tag){const before=s.actionCount(),r=s.append(step);probes.push({tag,step,ok:r.ok,reason:r.reason??null,index:before,added:r.trace?.added??[],notes:r.trace?.notes??[]});return r.ok;}
const buy={type:'purchaseSpecimen',item:'STR_RED_PEPPER',count:7,assumeAvailability:true};
if(!has('STR_CUISINE')){
 if(!has('STR_MUTANT_EGG')&&stock('STR_MUTANT_EGG')>0)attempt({type:'research',id:'STR_MUTANT_EGG'},'source-provided egg research');
 if(!has('STR_CUISINE'))attempt({type:'research',id:'STR_CUISINE'},'cuisine research');
}
const costBefore=s.current().funds,pepperBefore=stock('STR_RED_PEPPER');
const bought=attempt(buy,'pepper purchase');if(bought){assert.equal(stock('STR_RED_PEPPER'),pepperBefore+7);assert.equal(s.current().funds,costBefore-2800);}
const noGrapes=attempt({type:'purchaseSpecimen',item:'STR_GRAPES',count:7,assumeAvailability:true},'grapes purchase must reject');assert(!noGrapes);
const gRoute=readyFacilityCapabilityRoute(data,s.current(),'GAMB');
if(gRoute)for(const a of gRoute)assert(attempt(a,'conditional facility capability'));
if(!has('STR_GAMBLING')){const ok=attempt({type:'research',id:'STR_GAMBLING'},'gambling research');if(ok&&s.current().pendingFree?.source==='STR_GAMBLING')attempt({type:'freeResearch',source:'STR_GAMBLING',research:'STR_TROPHY_TARGET_50_JACK',assumeOutcome:false},'required free research');}
const recipe=data.itemSupply.STR_GRAPES.randomManufacture.find(r=>r.id==='STR_SPIN_THE_WHEEL');
assert.equal(recipe.quantity,3);assert.equal(recipe.weight,7);assert.equal(recipe.weightTotal,666);
const spin={type:'manufacture',item:'STR_GRAPES',recipe:'STR_SPIN_THE_WHEEL',count:3,assumeOutcome:true};
assert(!attempt({...spin,assumeOutcome:false},'no outcome assumption must reject'));
const gBefore=stock('STR_GRAPES'),chipBefore=stock('STR_CREDIT_CHIP_M'),jackBefore=stock('STR_TROPHY_CREDIT_JACK');
const spun=attempt(spin,'conditional three grape outcomes');if(spun){assert.equal(stock('STR_GRAPES'),gBefore+9);assert.equal(stock('STR_CREDIT_CHIP_M'),chipBefore-3);assert.equal(stock('STR_TROPHY_CREDIT_JACK'),jackBefore-3);}
const end=snap(),lost=[...baseline].filter(id=>!s.current().researched.has(id));assert.equal(lost.length,0);
const report={schema:'XPZ_B_EARLY_TROPHY_FRUIT_SUPPLY_V1',priorCommit:'b7041b2d32395671b5ec3643bb15f065987a3a08',source:p.source,ruleSha256:sha(rules),prefixAt:at,start,end,fundsHistory,providers,gRoute,probes,bought,spun,lost,actualGameCertified:false,productionChanged:false,limitations:['conditional shop price and delivery','logical facility acquisition does not settle construction cash/time','random manufacture only selected indexed outputs','not a rank or difficulty replan']};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
