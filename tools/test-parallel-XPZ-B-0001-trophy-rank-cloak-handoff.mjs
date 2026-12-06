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

import {auditOriginCampaignContext} from '../public/soldiers/modern/origin-campaign-context.js';
const prevPath='XPZ-B-0001-gamb-trophy-prefix-result.json';
assert.equal(sha(fs.readFileSync(prevPath)),'dfc04a16f57a9f4262a2aacbd8744babec9d94176803f97d7a660eb864400ab3');
const prev=read(prevPath),den=prev.branches.find(b=>b.name==='drug-den');
assert(den.researched&&den.attempts.every(a=>a.ok));
const rawEvent=fs.readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez_Events.rul');
assert.equal(sha(rawEvent),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const et=rawEvent.toString('utf8').replace(/\r\n/g,'\n');
const eblock=(tag,id)=>{const at=et.indexOf('\n  - '+tag+': '+id+'\n');assert(at>=0,id);return et.slice(at+1).split(/\n  - (?:name|type): /)[0];};
const r3='STR_CAPTAINS_RANK_03',r4='STR_CAPTAINS_RANK_04',news='STR_NEWSPAPER',cloak='STR_CLOAKING_DEVICE';
const ranks=[r3,r4].map((id,i)=>{
 const b=eblock('type',id),e=eblock('name',id),script=data.eventResearchSources[id].find(x=>x.event===id).scripts.find(x=>x.script===id);
 const gate=[...b.matchAll(/^       (STR_\w+): true$/gm)].map(m=>m[1]),negative=[...b.matchAll(/^       (STR_\w+): false$/gm)].map(m=>m[1]);
 assert.deepEqual(gate,script.researchPositive);assert.deepEqual(negative,[id]);assert.deepEqual(negative,script.researchNegative);
 assert.match(b,new RegExp('firstMonth: '+(i+3)));assert.match(b,new RegExp('minScore: '+(4000+i*1000)));assert.match(b,/executionOdds: 100/);
 assert.match(e,new RegExp('researchList: \\['+id+'\\]'));assert.match(e,/timer: 60\s+timerRandom: 1300/);
 return {id,gate,negative,minScore:4000+i*1000,firstMonth:i+3,timer:[60,1360]};
});
const all=[...prefixSteps,...den.attempts.map(a=>a.step)];
const baselineAudit=auditOriginCampaignContext(all,data);
const s=proposalSession(data,{contextual:true});
const attempts=[],prefixFailures=[];
const snapshot=()=>{const w=s.current(),active=id=>w.researched.has(id)&&!w.disabled.has(id);return {actions:s.actionCount(),month:w.month,research:w.researched.size,score:w.score??null,funds:w.funds,difficulty:w.difficulty??null,rank3:active(r3),rank4:active(r4),newspaper:active(news),cloak:active(cloak),shadows:active('STR_SHADOWS'),pending:w.pendingFree?.source??null,missingRank3:ranks[0].gate.filter(id=>!active(id)),missingRank4:ranks[1].gate.filter(id=>!active(id))};};
for(const [i,a] of all.entries()){const r=s.append(a);assert(r.ok,JSON.stringify({i,reason:r.reason}));}
assert.equal(s.actionCount(),588);assert.equal(s.current().researched.size,646);
const start=snapshot(),baseline=new Set(s.current().researched);
function attempt(a,tag){const before=snapshot(),r=s.append(a),after=snapshot();attempts.push({tag,step:a,ok:r.ok,reason:r.reason??null,notes:r.trace?.notes??[],added:r.trace?.added??[],before,after});if(!r.ok)assert.deepEqual(after,before);return r.ok;}
const grant=id=>({type:'eventResearch',research:id,event:id,script:id,assumeOutcome:true});
const witness=steps.find(a=>a.type==='externalInputs'&&a.mapLootEvidence?.item===news&&a.mapLootEvidence.month===20);
assert(witness,'newspaper source missing');
assert(!all.some(a=>a.mapLootEvidence?.item===news),'newspaper already used');
assert(attempt(witness,'reuse source-bound newspaper supply'));
if(!s.current().researched.has(news))attempt({type:'research',id:news},'newspaper research');
if(s.current().pendingFree?.source===news){
 const preferred='STR_NEWSPAPER_007';
 assert(attempt({type:'freeResearch',source:news,research:preferred,assumeOutcome:true},'settle newspaper award'));
}
const newspaperState=snapshot();
assert(!attempt({type:'research',id:cloak},'negative pre-rank04 cloak test'));
let nextMonth=s.current().month+1;
const rankResults=[];
for(const rank of ranks){
 const before=snapshot(),eligible=rank.gate.every(id=>s.current().researched.has(id)&&!s.current().disabled.has(id))&&!s.current().disabled.has(rank.id);
 if(!eligible){rankResults.push({id:rank.id,ok:false,missing:rank.gate.filter(id=>!s.current().researched.has(id))});break;}
 assert(attempt({type:'advanceMonth',month:nextMonth++},'advance to next monthly rank scheduling opportunity'));
 const monthStart=snapshot();
 const ok=attempt(grant(rank.id),'monthly rank award with score and delivery conditional');
 rankResults.push({id:rank.id,ok,monthStart,scoreRequired:rank.minScore,scoreCertified:false});if(!ok)break;
}
const cloakOk=s.current().researched.has(r4)&&attempt({type:'research',id:cloak},'normal cloak research');
const end=snapshot(),lost=[...baseline].filter(id=>!s.current().researched.has(id)),addedIds=[...s.current().researched].filter(id=>!baseline.has(id));
const actualSteps=s.history().map(x=>x.step),context=auditOriginCampaignContext(actualSteps,data);
const report={schema:'XPZ_B_TROPHY_RANK_CLOAK_HANDOFF_V1',priorCommit:'5f3ee88f642c714c24a96cbe99435a39649168a0',aAudit:{commit:'8b0a94a51ad221eb2451d17dccd110a12db9eb42',workflowRun:47668905322,previousBlocker:'ALKO'},provenance:p.source,ruleSha256:sha(rawEvent),fundingPolicy:{sufficientFundsAssumedByUser:true,economyCertified:false,constructionTimeCertified:false},start,baselineAudit,newspaperState,ranks,rankResults,attempts,cloakOk,end,lost,addedIds,context,actualGameCertified:false,fullSuffixReplayed:false,productionChanged:false,limitations:['Rank score thresholds not certified','Monthly opportunities separated, no simulation of exact delivery clock','Newspaper recovery and random award conditional','Original prefix difficulty may still constrain normal difficulty; no rank replan of A branch']};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,baselineAudit:{kind:baselineAudit.kind,allowedDifficulties:baselineAudit.allowedDifficulties,evidence:baselineAudit.evidence},context:{kind:context.kind,allowedDifficulties:context.allowedDifficulties,evidence:context.evidence},attempts:attempts.map(({tag,ok,reason,notes,after})=>({tag,ok,reason,notes,after}))}));
