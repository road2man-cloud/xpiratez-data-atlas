// V176: produce the culture prerequisites on the V175 hybrid campaign.
// Keep the power decision in a separate replayable fork until its effect
// on the other targets has been resolved. No research/state union.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {restoreV175,createGladiatorSupport} from './build-overcap-hybrid-gladiator-wave-v1.mjs';
import {createMonthlyResearchReward} from './atlas-overcap-forward-monthly-research-reward-v1.mjs';
import {data,rp,receipt,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {monthly,repeatEnemy,repeatCash,settle,lab,lock} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
import {member} from './population-growth-replay-core.mjs';
import {STAT_KEYS} from '../public/soldiers/modern/eligibility.js';
const PRIOR='tools/data/overcap-hybrid-gladiator-wave-v1-dd2b940019804fbd5627.json.gz';
const BULK='tools/data/overcap-forward-bulk-normalization-v3-f332fe05e2e4b74e9eff.json.gz';
const UI='public/data/soldier-forward-trait-progress-v175.json';
const WORK='STR_WORKSHOP',CULT='STR_PERSON_OF_CULTURE_TRAINING',MUSEUM='STR_CONTACT_GNOME_MUSEUM',CIND='STR_CINDERELLA_PROJECT_PREQ';
const PROFILE='manufacture:STR_RAIDER_SCOUT_RECRUITMENT';
const TOME=[3,5,6,9,13].map(i=>'STR_GNOME_TOME_'+i);
const ARCH='STR_SECRET_DOOR_OLD_ARCHIVE',ALLOY='STR_SECRET_DOOR_EMPTY',SORC='STR_WASTELAND_SORCERESS',STOCK='STR_JACKDUMB_KNOW_WHEN_TO_HOLD_EM_NAKED_PARTY';
const prior=read(PRIOR),base=createGladiatorSupport(prior.proof);
const arr=x=>Array.isArray(x)?x:[];
const active=(s,k)=>s.world.researched.has(k)&&!s.world.disabled.has(k);
const qty=(s,k)=>Number(s.world.items[k]||0);
const hash=s=>receipt(s).stateHash,fileSha=p=>sha(fs.readFileSync(p));
function source(){
 const root=process.env.XPZ_RULESET_DIR||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const y=createRequire(import.meta.url)(process.env.XPZ_YAML_MODULE||'D:/xpiratez-data-atlas/node_modules/js-yaml'),sourceFiles={};
 function load(file){const bytes=fs.readFileSync(root+'/'+file),h=sha(bytes);assert.equal(h,data.meta.source.rules.find(x=>x.file===file).sha256);sourceFiles[file]=h;return y.load(bytes.toString('utf8'),{json:true});}
 const p=load('Piratez.rul'),e=load('Piratez_Events.rul'),f=p.facilities.find(x=>x.type===WORK);assert(f);
 const pairs=[[ARCH,'STR_SECRET_DOOR_LATE'],[ALLOY,'STR_SECRET_DOOR_LATE'],[SORC,'STR_WASTELAND_SORCERESS_ACCEL'],[STOCK,'STR_CAPTAIN_JACKDUMB_EVENTS_1']];
 const ids=[CULT,MUSEUM,CIND,...TOME,'STR_REJECT_THE_POWER','STR_EMBRACE_THE_POWER','STR_NO_CIVILIAN_TRAFFIC','STR_METAL_ARMOR','STR_ALIEN_ALLOYS','STR_OLD_BOOKS','STR_ESOTERICA','STR_AMPHORE','STR_NEWSPAPER'];
 const rows=p.research.filter(r=>ids.includes(r.name)).map(r=>({id:r.name,dependencies:arr(r.dependencies),requires:arr(r.requires),functions:arr(r.requiresBaseFunc),disables:arr(r.disables),unlocks:arr(r.unlocks),getOneFree:arr(r.getOneFree),needItem:!!r.needItem,destroyItem:!!r.destroyItem}));
 assert.equal(rows.length,ids.length);
 return {schema:'ATLAS_OVERCAP_CULTURE_SOURCE_V1',sourceMetadataSha256:data.meta.source.metadataSha256,sourceFiles,engineArchiveSha256:lock.archiveSha256,facility:{id:f.type,research:arr(f.requires),functions:arr(f.requiresBaseFunc),provides:arr(f.provideBaseFunc),cost:f.buildCost,days:f.buildTime,materials:f.buildCostItems||{},maintenance:f.monthlyCost,maxAllowedPerBase:f.maxAllowedPerBase??null},research:rows,events:pairs.map(([id,sid])=>{const raw=e.events.find(x=>x.name===id),script=e.eventScripts.find(x=>x.type===sid);assert(raw&&script);return {id,raw,script};})};
}
function indexedEvent(row,raw=row.raw){
 const s=row.script,cond={};
 for(const k of ['firstMonth','lastMonth','executionOdds','minDifficulty','maxDifficulty'])if(s[k]!==undefined)cond[k]=s[k];
 return {id:row.id,raw,scripts:[{id:s.type,conditions:cond,triggerMaps:{researchTriggers:Object.entries(s.researchTriggers||{}).map(([id,value])=>({id,value}))},eventWeights:Object.entries(s.eventWeights).map(([bucket,v])=>({bucket,entries:Object.entries(v).map(([eventId,weight])=>({eventId,weight})),totalWeight:Object.values(v).reduce((a,b)=>a+b,0)}))}]};
}
export function createCultureSupport(proof){
 assert.equal(proof.schema,'ATLAS_OVERCAP_CULTURE_SOURCE_V1');assert.equal(proof.sourceMetadataSha256,data.meta.source.metadataSha256);assert.equal(proof.engineArchiveSha256,lock.archiveSha256);
 for(const [k,h] of Object.entries(proof.sourceFiles))assert.equal(h,data.meta.source.rules.find(x=>x.file===k).sha256);
 for(const row of proof.research){const r=data.researchRules[row.id];assert(r);for(const key of ['dependencies','requires','disables','unlocks','getOneFree','needItem','destroyItem'])assert.deepEqual(row[key],r[key],row.id+':'+key);assert.deepEqual(row.functions,r.requiresBaseFunc);}
 const f=proof.facility,c=data.forwardSupply.facilities[WORK];assert.equal(f.id,WORK);assert.equal(f.cost,c.cost);assert.equal(f.days,c.days);assert.deepEqual(f.research,c.research);assert.deepEqual(f.functions,c.requires);assert.deepEqual(f.provides,c.provides);assert.deepEqual(f.materials,{});
 const sourceRef={kind:'RAW_RULESET_SHA256_BOUND',files:proof.sourceFiles,proofSha256:sha(JSON.stringify(proof))};
 const byEvent=new Map();
 for(const e of proof.events){
  assert.equal(e.raw.name,e.id);assert(Object.keys(e.script).every(k=>['type','eventWeights','researchTriggers','firstMonth','lastMonth','executionOdds','minDifficulty','maxDifficulty'].includes(k)));
  assert(Object.values(e.script.eventWeights).some(w=>w[e.id]>0));
  if(e.id===ARCH||e.id===ALLOY)byEvent.set(e.id,monthly.adapter(indexedEvent(e),sourceRef));
 }
 const sorc=proof.events.find(e=>e.id===SORC),{interruptResearch,...reward}=sorc.raw;
 assert.equal(interruptResearch,SORC);assert.deepEqual(reward.researchList,[SORC]);assert(reward.everyItemList.includes('STR_ESOTERICA'));
 const sorcBase=createMonthlyResearchReward(data,rp,monthly,indexedEvent(sorc,reward),sourceRef);
 const stock=proof.events.find(e=>e.id===STOCK),raw=stock.raw,sc=stock.script;
 assert(Object.keys(raw).every(k=>['name','description','background','music','everyItemList','everyMultiItemList','funds','points','timer','timerRandom'].includes(k)));
 const fixed={};for(const id of arr(raw.everyItemList))fixed[id]=(fixed[id]||0)+1;for(const [id,n] of Object.entries(raw.everyMultiItemList||{})){assert(Number.isSafeInteger(n)&&n>0);fixed[id]=(fixed[id]||0)+n;}
 assert.deepEqual(fixed,data.forwardSupply.events[STOCK].fixed);assert.equal(raw.funds,data.forwardSupply.events[STOCK].funds);assert.equal(raw.points??0,data.forwardSupply.events[STOCK].points);
 function stockOption(s){
  const w=s.world;if(!rp.settled(s)||s.actions.at(-1)?.type!=='sourceMonthlyBoundary'||s.actions.at(-1).month!==w.month)return null;
  if(w.month<(sc.firstMonth??0)||(sc.lastMonth!=null&&sc.lastMonth>=0&&w.month>sc.lastMonth)||w.difficulty<(sc.minDifficulty??0)||w.difficulty>(sc.maxDifficulty??4)||Object.entries(sc.researchTriggers||{}).some(([k,v])=>active(s,k)!==v))return null;
  const b=Object.keys(sc.eventWeights).map(Number).filter(k=>k<=w.month).sort((a,b)=>b-a)[0],weights=sc.eventWeights[b];if(!weights?.[STOCK]||!(sc.executionOdds??100)||w.funds+(raw.funds??0)<0)return null;
  return {type:'sourceCultureStockEvent',event:STOCK,script:sc.type,month:w.month,occurrence:Number(w.generatedEvents[STOCK]||0)+1,assumeOutcome:true};
 }
 function stockApply(s,a){
  assert.deepEqual(a,stockOption(s));const w=structuredClone(s.world),delta=raw.funds??0;
  w.generatedEvents[STOCK]=a.occurrence;w.funds+=delta;w.forwardEventFunds=Number(w.forwardEventFunds||0)+delta;w.forwardEventPoints=Number(w.forwardEventPoints||0)+(raw.points??0);
  for(const [item,count] of Object.entries(fixed))w.forwardDeliveries=[...arr(w.forwardDeliveries),{kind:'event',source:STOCK,item,count}];
  const income=s.income+Math.max(delta,0),procurement=s.procurement+Math.max(-delta,0);assert.equal(w.funds,income-procurement-s.careerSpend);
  return {...s,world:w,income,procurement,actions:[...s.actions,a],trace:[...s.trace,{action:a,stateHash:exactStateHash(w),balance:w.funds,conditional:true,evidence:{kind:'SOURCE_BOUND_FIXED_STOCK_AND_CASH_EVENT',source:sourceRef,rewards:fixed,delta,points:raw.points??0,timer:raw.timer,timerRandom:raw.timerRandom,deliveryWithinMonthConditional:true,otherEventsUnmodeled:true}}]};
 }
 function sorcOption(s){
  if(s.world.activeResearchProjects?.length||s.world.pendingResearchProjects?.length)return null;
  const a=sorcBase.options(s,SORC)[0]?.action;return a?{...a,type:'sourceCultureSorceressEvent',interruptResearch,assumeNoActiveProject:true}:null;
 }
 function sorcApply(s,a){
  assert.deepEqual(a,sorcOption(s));const {interruptResearch:_,assumeNoActiveProject:__,...rest}=a;
  const n=sorcBase.apply(s,{...rest,type:'sourceMonthlyResearchReward'});
  return {...n,actions:[...s.actions,a],trace:[...s.trace,{...n.trace.at(-1),action:a,evidence:{...n.trace.at(-1).evidence,rawInterruptResearch:interruptResearch,activeProjectAbsenceConditional:true}}]};
 }
 function start(s){
  const w=s.world;if(!rp.settled(s)||w.facilities.has(WORK)||w.forwardCultureWorkshop||w.funds<f.cost||!f.research.every(k=>active(s,k))||!f.functions.every(k=>w.baseFunctions.has(k)))return null;
  return {type:'sourceCultureWorkshopStart',id:WORK,month:w.month,cost:f.cost,days:f.days,assumeFreeBuildableTile:true};
 }
 function complete(s){
  const w=s.world,b=w.forwardCultureWorkshop;
  if(!rp.settled(s)||!b||s.actions.at(-1)?.type!=='sourceMonthlyBoundary'||w.month!==b.month+Math.ceil(f.days/28))return null;
  return {type:'sourceCultureWorkshopComplete',id:WORK,month:w.month,days:f.days,assumeElapsedConstructionDays:true};
 }
 function facility(s,a){
  const w=structuredClone(s.world);let cost=0;
  if(a.type==='sourceCultureWorkshopStart'){assert.deepEqual(a,start(s));cost=a.cost;w.forwardCultureWorkshop={month:a.month,days:a.days};}
  else{assert.equal(a.type,'sourceCultureWorkshopComplete');assert.deepEqual(a,complete(s));delete w.forwardCultureWorkshop;w.facilities.add(WORK);for(const k of f.provides)w.baseFunctions.add(k);}
  w.funds-=cost;w.forwardProcurementSpend=Number(w.forwardProcurementSpend||0)+cost;const procurement=s.procurement+cost;assert.equal(w.funds,s.income-procurement-s.careerSpend);
  return {...s,world:w,procurement,actions:[...s.actions,a],trace:[...s.trace,{action:a,stateHash:exactStateHash(w),balance:w.funds,conditional:true,evidence:{kind:'SOURCE_BOUND_WORKSHOP_CONSTRUCTION',source:sourceRef,rule:f,maintenanceAndBaseSpaceUnmodeled:true}}]};
 }
 function step(s,a){
  if(a.type==='sourceMonthlyItemEvent'&&byEvent.has(a.event))return byEvent.get(a.event).apply(s,a);
  if(a.type==='sourceCultureStockEvent')return stockApply(s,a);
  if(a.type==='sourceCultureSorceressEvent')return sorcApply(s,a);
  if(a.type.startsWith('sourceCultureWorkshop'))return facility(s,a);
  return base.step(s,a);
 }
 return {byEvent,stockOption,stockApply,sorcOption,sorcApply,start,complete,facility,step};
}
function snap(s){return {month:s.world.month,difficulty:s.world.difficulty,stateHash:hash(s),funds:s.world.funds,actions:s.actions.length,activeResearch:[...s.world.researched].filter(k=>active(s,k)).sort(),disabled:[...s.world.disabled].sort(),stock:{...s.world.items},facilities:[...s.world.facilities].sort(),functions:[...s.world.baseFunctions].sort()};}
function careerSnap(s){const m=member(s.world),f=rp.finish(s);return {body:f.body,statKeys:STAT_KEYS,raw:f.raw,bonus:f.bonus,effective:f.vector,traits:[...m.state.bonusCounts],history:[...m.state.history],stateHash:hash(s),month:s.world.month,balance:s.world.funds};}
export function restoreV176(path,branch='common',route=null){
 const r=read(path);assert.equal(r.priorSha256,fileSha(PRIOR));assert.equal(r.proofSha256,sha(JSON.stringify(r.proof)));for(const [p,h] of Object.entries(r.sources))assert.equal(fileSha(p),h);
 const ad=createCultureSupport(r.proof);let s=restoreV175(PRIOR);assert.equal(hash(s),r.seed.stateHash);
 for(const a of r.actions)s=ad.step(s,a);assert.equal(hash(s),r.continuation.stateHash);
 if(branch==='culture'){assert(r.cultureFork);for(const a of r.cultureFork.actions)s=ad.step(s,a);assert.equal(hash(s),r.cultureFork.state.stateHash);}else assert.equal(branch,'common');
 if(route){const row=(branch==='culture'?r.cultureFork.routes:r.routes).find(x=>x.id===route);assert(row);for(const a of row.applied)s=rp.career(s,a);assert.equal(hash(s),row.actual.stateHash);}return s;
}
function build(){
 const proof=source(),ad=createCultureSupport(proof),seed=restoreV175(PRIOR),bulk=read(BULK);assert.equal(bulk.sourceMetadataSha256,data.meta.source.metadataSha256);
 let s=seed;const milestones=[],errors=[];
 function advance(label,fn){const before=s;try{const n=fn(before);assert.deepEqual(n.actions.slice(0,before.actions.length),before.actions);assert(n.world.funds>=0);if(n.actions.length>before.actions.length){s=n;milestones.push({label,month:s.world.month,actions:s.actions.slice(before.actions.length),newResearch:[...s.world.researched].filter(k=>active(s,k)&&!active(before,k)),stateHash:hash(s)});}}catch(e){errors.push({label,reason:String(e.message)});}}
 function research(id,bonus=null){advance(id,st=>active(st,id)?st:lab(st,id,bonus));}
 function event(st,adapter,id=null){let n=monthly.advance(st);const o=adapter.options(n,id)[0];assert(o,'Event unavailable '+adapter.id+' '+id);return settle(adapter.apply(n,o.action));}
 function sample(st,id,sources){if(active(st,id))return st;const failed=[];for(const src of sources){try{assert(data.researchRules[src].getOneFree.includes(id));let n=st;const type=active(n,src)?'repeatResearch':'research';if(!rp.options(n).some(o=>o.action.type===type&&o.action.id===src))n=event(n,repeatEnemy,src);const o=rp.options(n).find(o=>o.action.type===type&&o.action.id===src);assert(o,'No sample research '+src);n=settle(rp.research(n,o.action),id);assert(active(n,id),'Reward missing '+id);return n;}catch(e){failed.push(src+': '+e.message);}}throw Error(failed.join('; '));}
 function fund(st,amount){let n=st;for(let i=0;n.world.funds<amount;i++){assert(i<20);n=event(n,repeatCash);}return n;}
 advance('Construct workshop',st=>{if(st.world.facilities.has(WORK))return st;let n=fund(st,proof.facility.cost+35000);const a=ad.start(n);assert(a);n=ad.facility(n,a);for(let i=0;i<Math.ceil(a.days/28);i++)n=monthly.advance(n);const d=ad.complete(n);assert(d);return ad.facility(n,d);});
 advance('Alien alloy recovery and study',st=>{if(active(st,'STR_ALIEN_ALLOYS'))return st;let n=st;if(!qty(n,'STR_ALIEN_ALLOYS'))n=event(n,ad.byEvent.get(ALLOY));return lab(n,'STR_ALIEN_ALLOYS');});
 research('STR_METAL_ARMOR');
 for(const [id,sources] of [['STR_HUMAN_MALE_3',['STR_SOCIALIZING']],['STR_HUMAN_FEMALE_4',['STR_SOCIALIZING','STR_RET_SECTOGRE']],['STR_UFO_POWER_SOURCE_SMALL',['STR_SECTOID_ENGINEER','STR_GUILD_ENGINEER']],['STR_AMPHORE',['STR_BANDIT_TOMB_RUNNER']],['STR_STUN_BATON',['STR_GUILD_SOLDIER','STR_SECTOID_ENGINEER']]])advance(id,st=>sample(st,id,sources));
 research('STR_NO_CIVILIAN_TRAFFIC');research('STR_BASIC_ELECTRONICS');
 for(const id of TOME.filter(x=>x!=='STR_GNOME_TOME_9'))advance(id,st=>{
  if(active(st,id))return st;let n=st;if(!qty(n,'STR_OLD_BOOKS'))n=event(n,ad.byEvent.get(ARCH));
  const type=active(n,'STR_OLD_BOOKS')?'repeatResearch':'research',o=rp.options(n).find(x=>x.action.id==='STR_OLD_BOOKS'&&x.action.type===type);assert(o,'Old books not researchable');
  n=settle(rp.research(n,o.action),id);assert(active(n,id));return n;
 });
 advance('Sorceress esoteric book',st=>{if(active(st,'STR_GNOME_TOME_9'))return st;let n=st;if(!qty(n,'STR_ESOTERICA')){n=monthly.advance(n);const a=ad.sorcOption(n);assert(a,'Sorceress event unavailable');n=settle(ad.sorcApply(n,a));}
  return lab(n,'STR_ESOTERICA','STR_GNOME_TOME_9');
 });
 // Stock separate from already-researched item: keep enough for the future
 // culture training, including repeatable selected event and actual delivery.
 for(let i=0;i<20&&qty(s,'STR_PORN')<25;i++){
  const before=s;advance('Culture material stock '+(i+1),st=>{let n=monthly.advance(st);const a=ad.stockOption(n);assert(a);return settle(ad.stockApply(n,a));});if(s===before)break;
 }
 // Close other available ordinary prerequisite projects without selecting
 // mutually exclusive research in the common checkpoint.
 const target=['STR_MUTANT_PHYSIOLOGY','STR_XENO_TAMING','STR_PSI_COMMUNION','STR_PLOTTING','STR_CAPTAINS_LOG_02','STR_PERSON_OF_CULTURE_TRAINING'];
 const wanted=new Set();
 function walk(id){if(wanted.has(id)||active(s,id))return;wanted.add(id);const r=data.researchRules[id];for(const k of [...arr(r?.requires),...arr(r?.dependencies)])walk(k);}
 for(const id of target)walk(id);
 for(let i=0;i<50;i++){const o=rp.options(s).find(o=>{const r=data.researchRules[o.action.id];return o.action.type==='research'&&wanted.has(o.action.id)&&r&&!r.disables.length&&!r.reenables.length&&!r.getOneFree.length&&!Object.keys(r.getOneFreeProtected||{}).length;});if(!o)break;const before=s;research(o.action.id);if(s===before)break;}
 const actions=s.actions.slice(seed.actions.length);let replay=restoreV175(PRIOR);for(const a of actions)replay=ad.step(replay,a);assert.deepEqual(receipt(replay),receipt(s));
 // Produce a separate power-rejection path only from the common state.
 // No mutation of the common campaign or transplant of its alternative.
 let fork=s;const forkErrors=[];
 try{if(!active(fork,'STR_REJECT_THE_POWER'))fork=lab(fork,'STR_REJECT_THE_POWER');assert(fork.world.disabled.has('STR_EMBRACE_THE_POWER'));if(!active(fork,CIND)&&TOME.every(k=>active(fork,k)))fork=lab(fork,CIND);if(!active(fork,MUSEUM)&&rp.options(fork).some(o=>o.action.type==='research'&&o.action.id===MUSEUM))fork=lab(fork,MUSEUM);if(!active(fork,CULT)&&rp.options(fork).some(o=>o.action.type==='research'&&o.action.id===CULT))fork=lab(fork,CULT);}catch(e){forkErrors.push(String(e.message));}
 const forkActions=fork.actions.slice(s.actions.length);let rr=s;for(const a of forkActions)rr=ad.step(rr,a);assert.deepEqual(receipt(rr),receipt(fork));
 const acq=bulk.acquisitions.find(x=>x.profile===PROFILE);
 function routesFor(st,branch){
  const selected=['STR_BASIC_FIREARMS_TRAINING','STR_PERSONAL_ATTENTION','STR_GLADIATOR_TRAINING',...(active(st,CULT)?[CULT]:[])],map=new Map(),links=[];
  for(const g of bulk.groups.filter(g=>g.acquisition===acq.id)){
   const requested=g.stages.filter(t=>selected.includes(t.action.transform)).map(t=>t.action),key=JSON.stringify(requested);
   if(!map.has(key)){let n=st;const applied=[],blocked=[];for(const a of requested){try{n=rp.career(n,a);applied.push(a);}catch(e){blocked.push({action:a,reason:String(e.message)});}}
    let t=st;for(const a of applied)t=rp.career(t,a);assert.deepEqual(receipt(t),receipt(n));
    const id=sha(JSON.stringify(['v176',branch,hash(st),requested,applied])).slice(0,24);map.set(key,{id,requested,applied,blocked,actual:careerSnap(n),finalAdmission:false});
   }
   const r=map.get(key);if(r.applied.length)for(const goal of g.goalIds)links.push({goal,group:g.id,partialRoute:r.id,status:'CONDITIONAL_REORDERED_TRAIT_PREFIX',finalAdmission:false});
  }
  return {routes:[...map.values()].filter(x=>x.applied.length),links};
 }
 const commonRoutes=routesFor(s,'common'),forkRoutes=routesFor(fork,'culture');
 const deps=id=>arr(data.researchRules[id]?.dependencies),count=(st,id)=>deps(id).filter(k=>active(st,k)).length;
 const topics=[CULT,MUSEUM,CIND,'STR_METAL_ARMOR','STR_PSI_COMMUNION','STR_ZOMBIE','STR_ZOMBIE_SUSTENANCE','STR_CAPTAINS_LOG_02','STR_ACADEMY_MED_KNOWHOW'];
 const blockers=st=>Object.fromEntries(topics.map(id=>[id,{active:active(st,id),dependencies:deps(id).filter(k=>!active(st,k)),functions:arr(data.researchRules[id]?.requiresBaseFunc).filter(k=>!st.world.baseFunctions.has(k)),disabled:st.world.disabled.has(id)}]));
 const summary={preservedGoals:bulk.goals.length,newActions:actions.length,newResearch:[...s.world.researched].filter(k=>active(s,k)&&!active(seed,k)),newFacilities:[...s.world.facilities].filter(k=>!seed.world.facilities.has(k)),metalArmor:active(s,'STR_METAL_ARMOR'),tomes:TOME.filter(k=>active(s,k)),museumBefore:count(seed,MUSEUM),museumCommon:count(s,MUSEUM),museumFork:count(fork,MUSEUM),museumTotal:deps(MUSEUM).length,cultureBefore:count(seed,CULT),cultureCommon:count(s,CULT),cultureFork:count(fork,CULT),cultureTotal:deps(CULT).length,stockBefore:qty(seed,'STR_PORN'),stockAfter:qty(s,'STR_PORN'),forkActions:forkActions.length,forkNewResearch:[...fork.world.researched].filter(k=>active(fork,k)&&!active(s,k)),commonRoutes:commonRoutes.routes.length,forkRoutes:forkRoutes.routes.length,cultureApplications:forkRoutes.routes.filter(r=>r.applied.some(a=>a.transform===CULT)).length,finalAdmission:0};
 const report={schema:'ATLAS_OVERCAP_HYBRID_CULTURE_WAVE_V1',sourceMetadataSha256:data.meta.source.metadataSha256,priorPath:PRIOR,priorSha256:fileSha(PRIOR),sources:Object.fromEntries([BULK,UI].map(p=>[p,fileSha(p)])),proof,proofSha256:sha(JSON.stringify(proof)),scope:'Conditional monthly selected events, facility construction and independent exact modeled partial trait paths. Power rejection is a separate fork; no state union. Native calendar, score, economy and final maxima remain unverified.',seed:snap(seed),continuation:snap(s),actions,trace:s.trace.slice(seed.trace.length),milestones,errors,...commonRoutes,blockers:blockers(s),cultureFork:{decision:'STR_REJECT_THE_POWER',seedHash:hash(s),state:snap(fork),actions:forkActions,trace:fork.trace.slice(s.trace.length),errors:forkErrors,...forkRoutes,blockers:blockers(fork)},summary,actualGameCertified:false,finalAdmission:false,normalizationComplete:false};
 const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-hybrid-culture-wave-v1-'+sha(bytes).slice(0,20)+'.json.gz';if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
 // Preserve the existing public comparison, update common hybrid and add
 // the explicit culture fork as an independent selectable campaign.
 const ui=read(UI),b=ui.branches.find(x=>x.id==='hybrid');assert.equal(b.stateHash,hash(seed));assert.equal(ui.sourceMetadataSha256,data.meta.source.metadataSha256);
 const cp={...b.checkpoint,version:176,newActions:summary.newActions,newResearch:summary.newResearch.length,facilities:summary.newFacilities,partialRoutes:commonRoutes.routes.length,linkedGoals:commonRoutes.links.length,metalArmor:summary.metalArmor,tomes:summary.tomes.length,museumDone:summary.museumCommon,museumTotal:summary.museumTotal,cultureDone:summary.cultureCommon,cultureTotal:summary.cultureTotal,cultureStock:summary.stockAfter,conditional:true};
 const branch=(st,id,checkpoint)=>({id,month:st.world.month,difficulty:st.world.difficulty,stateHash:hash(st),actionCount:st.actions.length,checkpoint});
 Object.assign(b,branch(s,'hybrid',cp));
 const hasFork=forkActions.length>0&&active(fork,'STR_REJECT_THE_POWER');
 if(hasFork)ui.branches.push(branch(fork,'culture',{...cp,newActions:forkActions.length,newResearch:summary.forkNewResearch.length,partialRoutes:forkRoutes.routes.length,linkedGoals:forkRoutes.links.length,museumDone:summary.museumFork,cultureDone:summary.cultureFork,decision:'STR_REJECT_THE_POWER'}));
 for(const g of ui.groups){const q=st=>({missing:g.required.filter(k=>!active(st,k)),disabled:g.required.filter(k=>st.world.disabled.has(k))});Object.assign(g.branches.find(x=>x.id==='hybrid'),q(s));if(hasFork)g.branches.push({id:'culture',...q(fork)});}
 for(const a of ui.acquisitions){const q=bulk.acquisitions.find(x=>x.id===a.id);assert(q);const row=st=>({missing:rp.missing(st,q.requirements),originAlreadyRecruited:st.actions.some(x=>x.type==='recruit'&&x.profile===q.profile)});Object.assign(a.branches.find(x=>x.id==='hybrid'),row(s));if(hasFork)a.branches.push({id:'culture',...row(fork)});}
 const uiRoutes=rows=>rows.map(r=>({id:r.id,body:r.actual.body,traits:r.actual.traits,statKeys:r.actual.statKeys,effective:r.actual.effective,applied:r.applied.map(a=>a.transform),finalAdmission:false}));
 const cm=new Map(commonRoutes.links.map(x=>[x.goal,x.partialRoute])),fm=new Map(forkRoutes.links.map(x=>[x.goal,x.partialRoute]));
 for(const g of ui.goals){delete g.hybridPartialRoute;if(cm.has(g.id))g.hybridPartialRoute=cm.get(g.id);if(hasFork&&fm.has(g.id))g.culturePartialRoute=fm.get(g.id);}
 ui.hybridPartialRoutes=uiRoutes(commonRoutes.routes);ui.culturePartialRoutes=hasFork?uiRoutes(forkRoutes.routes):[];ui.hybridPartialSource=out;ui.hybridPartialSourceSha256=sha(bytes);ui.previousProducer=ui.producer;ui.producer=out;ui.producerSha256=sha(bytes);
 assert.equal(ui.finalAdmission,0);assert.deepEqual(ui.goals.map(g=>g.id),read(UI).goals.map(g=>g.id));
 const uiPath='public/data/soldier-forward-trait-progress-v176.json',uiBytes=JSON.stringify(ui)+'\n';fs.writeFileSync(uiPath,uiBytes);
 console.log(JSON.stringify({out,bytes:bytes.length,uiPath,uiBytes:Buffer.byteLength(uiBytes),summary:{...summary,newResearchCount:summary.newResearch.length,newResearch:undefined},month:s.world.month,balance:s.world.funds,errors,blockers:report.blockers,fork:{month:fork.world.month,errors:forkErrors,blockers:report.cultureFork.blockers},hash:hash(s)}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build();
