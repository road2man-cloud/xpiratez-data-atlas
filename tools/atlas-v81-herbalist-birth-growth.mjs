// Source-bounded direct birth and exact-state compressed growth exploration.
// No synthetic training effects; every transition uses the campaign gate.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {produceForwardCareer} from './atlas-v53-career-engine.mjs';
import {applyCampaignStartStep} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {careerStatVectors} from '../public/soldiers/modern/campaign-start-career-actions-v1.js';
import {STAT_KEYS} from '../public/soldiers/modern/eligibility.js';
const ENGINE='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb';
const PROFILE='direct:STR_SOLDIER_NEKOMIMI',BODY='STR_SOLDIER_NEKOMIMI',TARGET='STR_SOLDIER_NEKOMIMI_H',H='STR_HERBALIST_TRAINING';
const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=x=>x instanceof Set?[...x].sort().map(canon):x instanceof Map?Object.fromEntries([...x.entries()].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,v])=>[k,canon(v)])):Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const digest=x=>sha(JSON.stringify(canon(x)));
const eq=(a,b)=>digest(a)===digest(b);
export function buildDirectBirthEvidence({data,game,repo,yaml,files}){
 if(sha(fs.readFileSync(path.join(repo,'tools/headless-simulator/native/oxce-source.tar.gz')))!==ENGINE)throw Error('birth-engine-source-mismatch');
 let rule=null,sourceFile=null;
 for(const {file,sha256} of [...data.meta.source.rules].sort((a,b)=>a.file.localeCompare(b.file,'en'))){
  const bytes=fs.readFileSync(path.join(game,'user/mods/Piratez/Ruleset',file));
  if(sha(bytes)!==sha256||files[file]!==sha256)throw Error('birth-source-mismatch:'+file);
  for(const r of yaml.load(bytes.toString('utf8'),{json:true})?.soldiers||[]){
   if(r.delete===BODY)throw Error('birth-body-deleted');
   if((r.type||r.name)!==BODY)continue;
   if(rule||r.refNode)throw Error('birth-body-inheritance-unmodeled');
   rule=r;sourceFile=file;
  }
 }
 const p=data.profiles.find(p=>p.id===PROFILE),body=data.soldiers.find(b=>b.id===BODY);
 if(!rule||!p||!body||p.sourceType!=='direct'||p.soldierType!==BODY||
  p.initialStatsOverride||p.currentStatsOverride||Object.keys(p.previousTransformations||{}).length||Object.keys(p.traitCounts||{}).length||
  p.cost!==rule.costBuy||!eq(p.requires,rule.requires)||!eq(rule.minStats,body.raw.minStats)||!eq(rule.maxStats,body.raw.maxStats))
  throw Error('birth-profile-source-mismatch');
 const min=rule.minStats,max=rule.maxStats;
 if(!STAT_KEYS.every(k=>Number.isSafeInteger(min[k])&&Number.isSafeInteger(max[k])&&min[k]<=max[k])||min.bravery%10||max.bravery%10)throw Error('birth-stat-bounds-invalid');
 const vectors={min:{...min},mid:{},max:{}};
 for(const k of STAT_KEYS){
  vectors.mid[k]=k==='psiSkill'?min[k]:k==='bravery'?Math.floor((min[k]+max[k])/20)*10:Math.floor((min[k]+max[k])/2);
  vectors.max[k]=k==='psiSkill'?min[k]:max[k];
 }
 if(!eq(p.currentStatsBeforeTraits.min,vectors.min)||!eq(p.initialStatsBeforeTraits.min,vectors.min)||
    !eq(p.currentStatsBeforeTraits.max,vectors.max)||!eq(p.initialStatsBeforeTraits.max,vectors.max))throw Error('birth-index-endpoint-mismatch');
 return {schema:'ATLAS_DIRECT_BIRTH_EVIDENCE_V1',sourceFingerprint:data.meta.source.metadataSha256,engineArchiveSha256:ENGINE,sourceFile,sourceSha256:files[sourceFile],profileId:PROFILE,body:BODY,min,max,vectors,
   semantics:'Soldier.cpp constructor: integer inclusive ranges; bravery in tens; psiSkill always min; mid is floor midpoint on valid lattice, not an expectation.'};
}
export function produceHerbalistBirthGrowth({data,snapshot,graph,graphFile,graphSha256,targetState,maxGrowth=2,maxStates=25000}){
 if(!Number.isSafeInteger(maxGrowth)||maxGrowth<0||maxGrowth>3||!Number.isSafeInteger(maxStates)||maxStates<1||maxStates>50000)throw Error('birth-growth-bounds-invalid');
 const node=graph.nodes.find(n=>n.id===targetState),e=data.campaignAssets.directBirthEvidence;
 if(!node||!graph.herbalistReadyStates?.includes(targetState)||!e||e.sourceFingerprint!==snapshot.sourceFingerprint)throw Error('birth-growth-ready-state-required');
 const p=data.profiles.find(p=>p.id===PROFILE);
 const active=id=>node.completed.includes(id)&&!node.disabled.includes(id);
 const candidates=data.transformations.filter(t=>t.allowedSoldierTypes?.some(k=>k===BODY||k===TARGET)&&t.requires.every(active)&&(!t.producedSoldierType||t.producedSoldierType===TARGET)&&!t.createsClone&&!t.producedItem).sort((a,b)=>a.id.localeCompare(b.id));
 if(candidates.length!==5||!candidates.some(t=>t.id===H)||!p.requires.every(active))throw Error('birth-growth-candidate-scope-changed');
 const cache=new Map();
 const baseline=produceForwardCareer({data,snapshot,graph,graphFile,graphSha256,targetState,profileId:PROFILE,trainingIds:[],includeUntrained:true,prefixCache:cache});
 const prefix=cache.get(JSON.stringify([graphSha256,targetState]));
 if(!prefix||digest(prefix.world)!==node.stateHash||baseline.prefixLength!==prefix.trace.length)throw Error('birth-growth-prefix-mismatch');
 const rows=[],failures=[],counters={},groups=[],groupMap=new Map();
 const member=w=>w.soldiers.find(s=>s.id==='origin');
 const action=(w,a)=>applyCampaignStartStep(w,a,data);
 let total=0;
 for(const band of ['min','mid','max']){
  const count=counters[band]={visited:0,duplicate:0,noOpGrowth:0,successfulGrowthEdges:0,failedGrowth:0,trainingAttempts:0,trainingFailures:0,terminal:0};
  const birth=band==='min'?{type:'recruit',profile:PROFILE,soldier:'origin',band:'min'}:{type:'conditionalDirectBirth',profile:PROFILE,soldier:'origin',band,assumption:true};
  const br=action(prefix.world,birth);
  if(!br.ok||!eq(member(br.world).state.currentStats,e.vectors[band]))throw Error('birth-growth-recruit-failed:'+band+':'+br.reason);
  const seen=new Set();
  function visit(w,ids,slots,suffix,cost,days,receipt){
   const hash=digest(w),key=hash+'|'+slots.length;
   if(seen.has(key)){count.duplicate++;return;}
   seen.add(key);count.visited++;
   if(++total>maxStates)throw Error('birth-growth-state-budget-exhausted:'+maxStates);
   const m=member(w),s=m.state;
   if(s.soldierType===TARGET&&ids.includes(H)){
    if(!receipt||Object.entries(receipt).some(([k,v])=>v.before-v.after!==v.required))throw Error('birth-growth-material-receipt-mismatch');
    const vec=careerStatVectors(m,data),id='BG'+String(rows.length+1).padStart(5,'0');
    const row={id,birthBand:band,trainingIds:ids,growthSlots:slots,growthCount:slots.length,finalRank:s.rank,cost,recoveryDays:days,body:s.soldierType,raw:vec.raw,bonus:vec.bonus,stats:vec.stats,materialReceipt:receipt,history:canon(s.history),suffix,finalStateHash:hash};
    const gkey=JSON.stringify([band,s.rank,slots.length,cost,days,vec.raw,vec.bonus,vec.stats]);
    let g=groupMap.get(gkey);
    if(!g){g={id:'BGG'+String(groups.length+1).padStart(4,'0'),birthBand:band,rank:s.rank,growthCount:slots.length,cost,recoveryDays:days,raw:vec.raw,bonus:vec.bonus,stats:vec.stats,representative:id,rowIds:[]};groupMap.set(gkey,g);groups.push(g);}
    g.rowIds.push(id);row.groupId=g.id;rows.push(row);count.terminal++;
   }
   if(slots.length<maxGrowth&&!slots.includes(ids.length)){
    const a={type:'conditionalCapGrowth',soldier:'origin',assumption:true},r=action(w,a);
    if(!r.ok){count.failedGrowth++;failures.push({band,trainingIds:ids,growthSlots:slots,action:a,reason:r.reason});}
    else if(digest(r.world)===hash)count.noOpGrowth++;
    else{count.successfulGrowthEdges++;visit(r.world,ids,[...slots,ids.length],[...suffix,a],cost,days,receipt);}
   }
   for(const t of candidates){
    if(ids.includes(t.id)||!t.allowedSoldierTypes.includes(s.soldierType))continue;
    count.trainingAttempts++;
    let next=w,actions=[],failure=null;
    for(let rank=s.rank+1;rank<=t.minRank;rank++){
     const a={type:'conditionalPromotion',soldier:'origin',rank,assumption:true},r=action(next,a);
     if(!r.ok){failure=r.reason;break;}next=r.world;actions.push(a);
    }
    const a={type:'transform',soldier:'origin',transform:t.id};
    const prior=next.items;
    const r=failure?{ok:false,reason:failure}:action(next,a);
    if(!r.ok){count.trainingFailures++;failures.push({band,trainingIds:ids,growthSlots:slots,action:a,reason:r.reason});continue;}
    if(!member(r.world)?.state.exactStats||!member(r.world).state.history.has(t.id))throw Error('birth-growth-transform-invariant');
    const tr=t.id===H?Object.fromEntries(Object.entries(t.requiredItems).map(([k,required])=>[k,{required,before:prior[k]||0,after:r.world.items[k]||0}])):receipt;
    if(!Number.isSafeInteger(t.cost)||!Number.isSafeInteger(t.recoveryTime))throw Error('birth-growth-cost-unresolved');
    visit(r.world,[...ids,t.id],slots,[...suffix,...actions,a],cost+t.cost,days+t.recoveryTime,tr);
   }
  }
  visit(br.world,[],[],[birth],p.cost,0,null);
 }
 if(!rows.length)throw Error('birth-growth-no-success');
 const scenarios=[];
 for(const band of ['min','mid','max'])for(const rank of [0,2,3])for(let growth=0;growth<=maxGrowth;growth++){
  const gs=groups.filter(g=>g.birthBand===band&&g.rank===rank&&g.growthCount===growth);
  if(!gs.length)continue;
  const dominates=(a,b)=>a.cost<=b.cost&&a.recoveryDays<=b.recoveryDays&&STAT_KEYS.every(k=>a.stats[k]>=b.stats[k])&&(a.cost<b.cost||a.recoveryDays<b.recoveryDays||STAT_KEYS.some(k=>a.stats[k]>b.stats[k]));
  const maxima=Object.fromEntries(STAT_KEYS.map(k=>[k,Math.max(...gs.map(g=>g.stats[k]))]));
  const cheapest=(a,b)=>a.cost-b.cost||a.recoveryDays-b.recoveryDays||a.id.localeCompare(b.id);
  scenarios.push({birthBand:band,rank,growthCount:growth,groups:gs.length,rows:gs.reduce((n,g)=>n+g.rowIds.length,0),maxima,
    nondominated:gs.filter(g=>!gs.some(h=>g!==h&&dominates(h,g))).map(g=>g.id),
    cheapestMaxMana:gs.filter(g=>g.stats.mana===maxima.mana).sort(cheapest)[0].id,
    jointMax:gs.filter(g=>STAT_KEYS.every(k=>g.stats[k]===maxima[k])).sort(cheapest)[0]?.id??null});
 }
 return {schema:'ATLAS_HERBALIST_BIRTH_GROWTH_V1',sourceCommit:graph.sourceCommit,sourceMetadataSha256:snapshot.sourceFingerprint,graphFile,graphSha256,targetState,targetStateHash:node.stateHash,birthEvidence:e,
 limits:{maxGrowth,maxStates,distinctTrainingIdsOnly:true,trainingCount:candidates.length,financeMode:'unlimited',gameCertified:false,globalMaximum:false,compression:'exact world state hash plus effective growth count; no-op growth excluded; equivalent paths omitted, not counted as failures'},
 summary:{visited:total,rows:rows.length,groups:groups.length,uniqueEffectiveVectors:new Set(rows.map(r=>JSON.stringify(r.stats))).size,failedTransitions:failures.length,duplicateStates:Object.values(counters).reduce((n,c)=>n+c.duplicate,0),noOpGrowth:Object.values(counters).reduce((n,c)=>n+c.noOpGrowth,0),maxMana:Math.max(...rows.map(r=>r.stats.mana)),scenarios:scenarios.length},
 counters,candidates:candidates.map(t=>({id:t.id,koName:t.koName,cost:t.cost,recoveryTime:t.recoveryTime,minRank:t.minRank})),scenarios,groups,rows,failures,prefixTrace:prefix.trace,prefixTraceSha256:sha(JSON.stringify(prefix.trace)),
 limitations:['Three selected birth vectors, not probability samples.','Only current five distinct trainings; repeated bloodline training covered separately in V80.','Growth checkpoints are conditional cap jumps, not actual battle or psi training; no-op checkpoints omitted.','Rank, calendar, economics and campaign prefix remain conditional.']};
}
