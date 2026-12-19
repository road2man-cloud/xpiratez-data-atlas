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



import {restoreGrapeForestProjection} from '../docs/parallel-development/evidence/B/proposals/grape-forest-projection.mjs';
import {facilityCapabilityStep} from '../public/soldiers/modern/facility-capability.js';
const restoredGrapes=restoreGrapeForestProjection(data);assert(restoredGrapes.ok);
const gp='XPZ-B-0001-grape-forest-prefix-result.json';
assert.equal(sha(fs.readFileSync(gp)),'7cc1724efe49bc201a464aba092a5aff99a53d34fede4292ee6986b778561088');
const grape=read(gp),checkpoint=read('XPZ-B-0001-early-trophy-fruit-result.json');
assert.equal(grape.end.actions,583);
const added=new Map(grape.inserted.map(x=>[x.index,x.step])),prefixSteps=[],map=[];
let cursor=0;
for(let i=0;i<582;i++){
 if(added.has(i)){prefixSteps.push(added.get(i));continue;}
 let a=steps[cursor];map.push(i);
 if(a.type==='collectItemReward'){assert(Number.isInteger(map[a.sourceIndex]));a={...a,sourceIndex:map[a.sourceIndex]};}
 prefixSteps.push(a);cursor++;
}
assert.equal(cursor,575);
prefixSteps.push(checkpoint.probes.find(x=>x.tag==='pepper purchase'&&x.ok).step);
const facilities=['STR_WELL','STR_STILL','STR_MESS_HALL','STR_DRUG_DEN'];
const rawFacilities=Object.fromEntries(facilities.map(id=>{
 const b=block('type',id),r=data.baseFacilityFunctions[id];
 const cost=Number(b.match(/buildCost: (\d+)/)[1]),days=Number(b.match(/buildTime: (\d+)/)[1]),monthly=Number(b.match(/monthlyCost: (-?\d+)/)[1]);
 const list=key=>(b.match(new RegExp(key+': \\[([^\\]]+)\\]'))?.[1]||'').split(',').map(x=>x.trim()).filter(Boolean);
 assert.deepEqual(list('provideBaseFunc'),r.provides);assert.deepEqual(list('requiresBaseFunc'),r.requires);
 return [id,{cost,days,monthly,provides:r.provides,requires:r.requires,research:r.research}];
}));
assert.deepEqual(facilities.map(id=>rawFacilities[id].cost),[425000,625000,225000,300000]);
const targets=['STR_POISONED_WEAPONS','STR_ALCHEMY','STR_CIGAR','STR_DRUG_DEN','STR_SECTOWEED','STR_MEGASCORPION_POISON'];
const make=()=>{const s=proposalSession(data,{contextual:true});for(const [i,a] of prefixSteps.entries()){const r=s.append(a);assert(r.ok,JSON.stringify({i,reason:r.reason}));}assert.equal(s.current().researched.size,642);assert.equal(s.current().funds,37200);return s;};
const snap=s=>{const w=s.current(),active=id=>w.researched.has(id)&&!w.disabled.has(id);return {actions:s.actionCount(),month:w.month,funds:w.funds,research:w.researched.size,functions:[...w.baseFunctions],gates:Object.fromEntries(targets.map(id=>[id,{active:active(id),missing:(data.researchRules[id]?.dependencies||[]).filter(x=>!active(x)),needItem:data.researchRules[id]?.needItem??false,stock:w.items[id]??0}])),ingredients:Object.fromEntries(Object.entries(data.itemSupply.STR_TROPHY_GAMBLER.manufacture[0].requiredItems).map(([id,n])=>[id,{need:n,stock:w.items[id]??0}]))};};
const s=make(),start=snap(s),baseline=new Set(s.current().researched);
const candidates=facilityProviders(data,'GAMB').map(([id,r])=>({id,requires:r.requires,research:r.research}));
function branch(name,ids,chain){
 const startAt=s.actionCount(),attempts=[];
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 const attempt=(a,tag)=>{const before=s.actionCount(),r=s.append(a);attempts.push({tag,step:a,ok:r.ok,reason:r.reason??null});if(!r.ok)assert.equal(s.actionCount(),before);return r.ok;};
 function research(id,seen=new Set()){
  if(active(id))return true;
  if(seen.has(id))return false;
  const r=data.researchRules[id];if(!r)return false;
  const visited=new Set([...seen,id]);
  for(const k of [...r.requires,...r.dependencies])if(!active(k)&&!research(k,visited))return false;
  return attempt({type:'research',id},'research '+id);
 }
 for(const id of ids)if(!research(id))break;
 for(const id of chain){
  const r=data.baseFacilityFunctions[id];
  if(r.provides.every(x=>s.current().baseFunctions.has(x)))continue;
  if(!attempt(facilityCapabilityStep(id,r),'logical facility '+id))break;
 }
 const ready=s.current().baseFunctions.has('GAMB'),beforeTrophy=snap(s);
 let manufactured=false,researched=false;
 if(ready){
  manufactured=attempt({type:'manufacture',item:'STR_TROPHY_GAMBLER',recipe:'STR_TROPHY_GAMBLER',count:1},'manufacture trophy');
  if(manufactured)researched=attempt({type:'research',id:'STR_TROPHY_GAMBLER'},'research trophy');
 }
 const end=snap(s),lost=[...baseline].filter(id=>!s.current().researched.has(id));const closed=lost.filter(id=>s.current().disabled.has(id));assert.deepEqual(lost,researched?['STR_TROPHY_GAMBLER_PREQ']:[]);assert.deepEqual(closed,lost);
 const added=[...s.current().researched].filter(id=>!baseline.has(id));
 const cost=chain.reduce((n,id)=>n+rawFacilities[id].cost,0),days=chain.reduce((n,id)=>n+rawFacilities[id].days,0);
 while(s.actionCount()>startAt)s.undo();assert.deepEqual(snap(s),start);
 return {name,attempts,ready,manufactured,researched,beforeTrophy,end,added,lost,closed,nominalConstruction:{cost,days,shortfall:Math.max(0,cost-start.funds),monthlyCost:chain.reduce((n,id)=>n+rawFacilities[id].monthly,0)},logicalCapabilityOnly:true};
}
const den=branch('drug-den',['STR_CIGAR','STR_DRUG_DEN'],['STR_DRUG_DEN']);
const still=branch('well-still-mess-hall',['STR_POISONED_WEAPONS','STR_ALCHEMY'],['STR_WELL','STR_STILL','STR_MESS_HALL']);
const report={schema:'XPZ_B_GAMB_TROPHY_PREFIX_V1',priorCommit:'a696e44e13bf893aa0d377e4e00666c6ea7e5a6d',provenance:p.source,grapeResultSha256:sha(fs.readFileSync(gp)),ruleSha256:sha(rules),start,candidates,rawFacilities,branches:[den,still],actualGameCertified:false,productionChanged:false,limitations:['logical facility capability is not construction or cash settlement','no arbitrary money injection','no rank/difficulty replan','existing 583-action checkpoint reconstructed for new branch probes only']};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
