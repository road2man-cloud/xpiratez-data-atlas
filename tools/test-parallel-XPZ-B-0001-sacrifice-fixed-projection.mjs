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

import {restoreSacrificeFixedProjection,sacrificeFixedCounts} from '../docs/parallel-development/evidence/B/proposals/sacrifice-fixed-projection.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rawBytes=fs.readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez_Events.rul');
assert.equal(sha(rawBytes),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const text=rawBytes.toString('utf8').split(/  - name: STR_SACRIFICES\r?\n/)[1].split('# Omnivender')[0];
const every=text.match(/everyItemList: \[([^\]]+)\]/)[1].split(',').map(x=>x.trim());
const multi=Object.fromEntries([...text.split('everyMultiItemList:')[1].split('randomMultiItemList:')[0].matchAll(/(STR_\w+): (\d+)/g)].map(m=>[m[1],+m[2]]));
const fixed=Object.fromEntries(every.map(id=>[id,1+(multi[id]??0)]));
assert.deepEqual(fixed,sacrificeFixedCounts);assert.equal(every.length,17);
const engine=fs.readFileSync((process.env.XPZ_ENGINE_ROOT||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src')+'/Geoscape/GeoscapeEventState.cpp');
assert.equal(sha(engine),'403a2eaf47c3404847b56e69e01b28da746bd6e2e2cde71b6bda86b9db4c7b90');
assert.match(engine.toString('utf8'),/rule.getEveryMultiItemList\(\)[\s\S]{0,300}itemsToTransfer\[itemRule->getType\(\)\] \+= pair.second;[\s\S]{0,400}rule.getEveryItemList\(\)[\s\S]{0,300}itemsToTransfer\[itemRule->getType\(\)\] \+= 1;/);
const before=Object.fromEntries(Object.keys(fixed).map(id=>[id,(data.itemSupply[id]?.eventGrants||[]).filter(g=>g.event===ev).flatMap(g=>g.grants).reduce((n,g)=>n+g.count,0)]));
const fixture={meta:structuredClone(data.meta),sourceItemIds:new Set(data.sourceItemIds),researchRules:{STR_CROWNING_UC:data.researchRules.STR_CROWNING_UC},itemSupply:Object.fromEntries(Object.entries(data.itemSupply).filter(([id,v])=>Object.hasOwn(fixed,id)||v.eventGrants?.some(g=>g.event===ev)).map(([id,v])=>[id,structuredClone(v)]))};
const negative=[];
for(const [name,change] of [
 ['wrong version',d=>d.meta.mod.version='bad'],
 ['wrong source hash',d=>d.meta.source.rules.find(x=>x.file==='Piratez_Events.rul').sha256='bad'],
 ['missing source item',d=>d.sourceItemIds.delete('STR_GARLIC')],
 ['conflicting fixed quantity',d=>d.itemSupply.STR_APPLE.eventGrants.find(g=>g.event===ev).grants[0].count=2],
 ['wrong trigger',d=>d.itemSupply.STR_APPLE.eventGrants.find(g=>g.event===ev).scriptRoutes[0].researchPositive=[]],
 ['extra event grant',d=>{d.itemSupply.STR_UNEXPECTED={exists:true,eventGrants:[{event:ev,grants:[{mode:'every',count:1}],scriptIds:[ev]}]};}],
 ['invalid catalog supply',d=>{d.itemSupply.STR_GARLIC={exists:false};}],
 ['missing bundle witness',d=>{delete d.itemSupply.STR_CREDIT_CHIP_M;}],
 ['unexpected research award',d=>{d.eventResearchSources={STR_CROWNING_UC:[{event:ev}]};}]
]){
 const d=structuredClone(fixture);change(d);const snapshot=JSON.stringify(d.itemSupply);const r=restoreSacrificeFixedProjection(d);assert(!r.ok,name);assert.equal(JSON.stringify(d.itemSupply),snapshot,name);negative.push(name);
}
const restored=restoreSacrificeFixedProjection(data);assert(restored.ok,JSON.stringify(restored));assert.equal(restored.added.length,8);assert.equal(restored.fixedUnits,44);
assert.deepEqual(restoreSacrificeFixedProjection(data).added,[]);
const after=Object.fromEntries(Object.keys(fixed).map(id=>[id,(data.itemSupply[id]?.eventGrants||[]).filter(g=>g.event===ev).flatMap(g=>g.grants).reduce((n,g)=>n+g.count,0)]));
assert.deepEqual(after,fixed);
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
const s=proposalSession(data,{contextual:true}),stock=id=>s.current().items[id]??0,has=id=>s.current().researched.has(id);
const inv=()=>Object.fromEntries(Object.keys(fixed).map(id=>[id,stock(id)]));
const recipe=data.itemSupply.STR_TROPHY_GAMBLER.manufacture[0],receipts=[];
const beforeDreamIndex=steps.findIndex(a=>a.event==='STR_ENJOYING_THE_DREAM'&&a.research==='STR_CLOAKING_DEVICE');
assert(beforeDreamIndex>0);
let beforeDream;
for(const [i,a] of steps.entries()){
 if(i===beforeDreamIndex){beforeDream={index:i,month:s.current().month,receipts:receipts.length,ingredients:Object.entries(recipe.requiredItems).map(([id,need])=>({id,need,stock:stock(id),missing:Math.max(0,need-stock(id))})),functions:recipe.requiresBaseFunc.map(id=>({id,available:s.current().baseFunctions.has(id)})),research:recipe.requires.map(id=>({id,done:has(id)}))};}
 const sacrifice=a.type==='collectItemReward'&&a.source===ev;
 const old=sacrifice?inv():null;
 if(sacrifice){const r=s.itemRewards(a.randomItem).find(r=>r.receiptKey===a.receiptKey&&r.sourceIndex===a.sourceIndex);assert(r);for(const [id,n] of Object.entries(fixed))assert.equal(r.items[id],n,id);}
 const r=s.append(a);assert(r.ok,JSON.stringify({i,a,reason:r.reason}));
 if(sacrifice){for(const [id,n] of Object.entries(fixed))assert.equal(stock(id)-old[id],n,id);const n=s.actionCount();assert(!s.append(a).ok);assert.equal(s.actionCount(),n);receipts.push({i,month:s.current().month,key:a.receiptKey,units:44});}
}
const expected=new Set([...row.extensionReplay.incrementalCheckpoint.state.researched,...p.addedOverOriginalFinal,'STR_GDX_009','STR_SLAVE_MAGICAL','STR_SIVALINGA',offering]);
assert.equal(expected.size,1427);assert.deepEqual([...s.current().researched].sort(),[...expected].sort());assert.equal(s.current().month,30);assert.equal(stock(bless),5);assert.equal(stock(offering),1);assert.equal(s.current().funds,0);assert.equal(receipts.length,24);
const report={schema:'XPZ_B_SACRIFICE_FIXED_PROJECTION_V1',priorCommit:'8c9f5776c116d41a501052734b2f42c3463b272d',source:p.source,sourceRuleSha256:sha(rawBytes),engineSourceSha256:sha(engine),before,after,restored,negative,idempotent:true,receipts,allActionsPreserved:true,end:{actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,blessings:stock(bless),offering:stock(offering),funds:s.current().funds,food:inv()},beforeDream,originalResearchLoss:0,actualGameCertified:false,conditionalDelivery:true,productionChanged:false};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,source:undefined,receipts:undefined}));
