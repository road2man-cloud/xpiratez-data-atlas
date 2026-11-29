// V182: independently extend V181 profiles; only grow the stats needed by a gate.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {restoreV180} from './build-overcap-hybrid-rank3-wave-v1.mjs';
import {createProfileTraining} from './atlas-overcap-forward-profile-training-v1.mjs';
import {createProfileGateGrowth} from './atlas-overcap-forward-profile-gate-growth-v1.mjs';
import {data,rp,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {monthly,repeatCash} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
import {createGrowthReplay} from './population-growth-replay-core.mjs';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
import {STAT_KEYS} from '../public/soldiers/modern/eligibility.js';

const PRIOR='tools/data/overcap-hybrid-profile-training-v1-0e9fa67b4a25f2726326.json.gz';
const UI='public/data/soldier-forward-trait-progress-v181.json';
const OUT='public/data/soldier-forward-trait-progress-v182.json';
const CULTURE='STR_PERSON_OF_CULTURE_TRAINING',MILITIA='STR_MILITIA_TRAINING',GLAD='STR_GLADIATOR_TRAINING';
const hash=s=>exactStateHash(s.world),fileSha=p=>sha(fs.readFileSync(p));
const delta=(a,b)=>b.map((v,i)=>v-a[i]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function context(priorPath=PRIOR){
 const prior=read(priorPath);
 assert.equal(prior.schema,'ATLAS_OVERCAP_HYBRID_PROFILE_TRAINING_V1');
 assert.equal(prior.priorSha256,fileSha(prior.priorPath));
 assert.equal(prior.proofSha256,sha(JSON.stringify(prior.proof)));
 assert.equal(prior.sourceMetadataSha256,data.meta.source.metadataSha256);
 const seed=restoreV180(prior.priorPath).s;
 assert.equal(hash(seed),prior.seed.stateHash);
 const growth=createGrowthReplay(data),ad=createProfileTraining(data,rp,growth,prior.proof,prior.proofSha256);
 const gate=createProfileGateGrowth(data,rp,ad,prior.proof);
 function apply(s,a){
  if(a.type==='sourceMonthlyBoundary')return monthly.advance(s,a);
  if(a.type==='sourceMonthlyFixedReward')return repeatCash.apply(s,a);
  if(a.type==='sourceProfileMaterialPurchase')return ad.purchase(s,a);
  if(a.type==='recruit')return ad.recruit(s,a);
  if(a.type==='transform')return ad.transform(s,a);
  if(a.type==='conditionalProfileGateGrowth')return gate.apply(s,a);
  if(['sourceResearchDelivery','research','repeatResearch','freeResearch'].includes(a.type))return rp.research(s,a);
  throw Error('Unsupported profile replay action '+a.type);
 }
 function replay(s,actions){
  const n=s.actions.length;
  for(const a of actions)s=apply(s,a);
  assert.deepEqual(s.actions.slice(n),actions,'Action chronology mismatch');
  assert(rp.settled(s),'Unsettled replay');
  return s;
 }
 function restore(id){
  const r=prior.routes.find(x=>x.id===id);assert(r,'Missing V181 route '+id);
  const s=replay(seed,r.actions);assert.equal(hash(s),r.stateHash);
  assert.equal(s.world.funds,r.finalBalance);
  assert.deepEqual(ad.finish(s,id).vector,r.effective);
  return {s,r};
 }
 return {prior,seed,ad,gate,replay,restore};
}
export function restoreV182(path,id){
 const r=read(path);assert.equal(r.schema,'ATLAS_OVERCAP_PROFILE_GATE_GROWTH_V1');
 assert.equal(r.priorSha256,fileSha(r.priorPath));
 const c=context(r.priorPath),route=r.routes.find(x=>x.id===id);assert(route,'Missing V182 route');
 const {s:seed}=c.restore(route.parentRoute);
 assert.equal(hash(seed),route.seedHash);
 const s=c.replay(seed,route.actions);assert.equal(hash(s),route.stateHash);
 assert.deepEqual(c.ad.finish(s,route.soldier).vector,route.effective);
 return {s,route,context:c};
}
function build(){
 const c=context(),{prior,ad,gate}=c;
 const ui=read(UI);assert.equal(ui.profileTrainingSourceSha256,fileSha(PRIOR));
 const routes=[];
 function make(parentRoute,targets){
  let {s,r}=c.restore(parentRoute);
  const start=s,n=s.actions.length,t=s.trace.length,initial=ad.finish(s,parentRoute);
  const steps=[];
  for(const target of targets){
   const before=ad.finish(s,parentRoute),next=gate.advance(s,parentRoute,target);
   s=next.s;
   const after=ad.finish(s,parentRoute);
   steps.push({target,growth:next.growth,rawBefore:before.raw,rawAfter:after.raw,effectiveBefore:before.vector,effectiveAfter:after.vector});
  }
  const f=ad.finish(s,parentRoute),actions=s.actions.slice(n),m=s.world.soldiers.find(x=>x.id===parentRoute);
  const replayed=c.replay(start,actions);assert.equal(hash(replayed),hash(s));assert.deepEqual(ad.finish(replayed,parentRoute),f);
  const blocked=ad.blockers(s,parentRoute,r.trainingBlocked.map(x=>x.transform));
  const route={id:parentRoute.replace('v181','v182'),parentRoute,soldier:parentRoute,label:r.label,profileId:r.profileId,soldierType:f.body,rank:m.state.rank,statKeys:STAT_KEYS,seedHash:hash(start),stateHash:hash(s),month:s.world.month,initialBalance:start.world.funds,finalBalance:s.world.funds,careerSpendDelta:s.careerSpend-start.careerSpend,trainingApplied:[...r.trainingApplied,...targets],newTraining:targets,growthSteps:steps.filter(x=>x.growth).map(x=>x.growth),steps,rawBefore:initial.raw,effectiveBefore:initial.vector,raw:f.raw,bonus:f.bonus,effective:f.vector,rawDelta:delta(initial.raw,f.raw),effectiveDelta:delta(initial.vector,f.vector),capRaw:f.capRaw,capEffective:f.capVector,trainingBlocked:blocked,actions,trace:s.trace.slice(t),actualGameCertified:false,finalAdmission:false};
  routes.push(route);
 }
 make('v181-lamia',[CULTURE]);
 make('v181-loknar',[CULTURE]);
 make('v181-peasant',[MILITIA,GLAD]);
 // Preserve the independently replayed V181 Hiver route without injecting a new goal.
 const {s:hiver,r:hr}=c.restore('v181-hiver');
 const preserved={id:hr.id,stateHash:hash(hiver),trainingApplied:hr.trainingApplied,finalBalance:hiver.world.funds};
 assert.equal(routes.length,3);assert.equal(routes.reduce((n,r)=>n+r.newTraining.length,0),4);
 assert.equal(routes.reduce((n,r)=>n+r.growthSteps.length,0),3);
 const summary={preservedGoals:ui.preservedGoals,preservedGroups:ui.groups.length,preservedBranches:ui.branches.length,preservedProfileRoutes:ui.profileTrainingRoutes.length,extendedProfiles:routes.length,newTraining:routes.reduce((n,r)=>n+r.newTraining.length,0),minimumGrowthSteps:routes.reduce((n,r)=>n+r.growthSteps.length,0),psiStrengthConditionalRoutes:routes.filter(r=>r.growthSteps.some(g=>g.changes.some(c=>c.stat==='psiStrength'))).length,finalAdmission:0};
 const report={schema:'ATLAS_OVERCAP_PROFILE_GATE_GROWTH_V1',priorPath:PRIOR,priorSha256:fileSha(PRIOR),sourceMetadataSha256:prior.sourceMetadataSha256,engineArchiveSha256:prior.engineArchiveSha256,proofSha256:prior.proofSha256,routes,preserved,summary,scope:'Independent V181 continuations. Explicit minimum conditional stat targets, not native training or combat XP evidence. No promotion, free resources, or unrelated stat changes; model calendar and salary remain incomplete.',actualGameCertified:false,finalAdmission:false};
 const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-profile-gate-growth-v1-'+sha(bytes).slice(0,20)+'.json.gz';
 if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
 ui.profileGrowthVersion=182;ui.profileGrowthSource=out;ui.profileGrowthSourceSha256=sha(bytes);ui.profileGrowthSummary=summary;
 ui.profileGrowthRoutes=routes.map(({actions,trace,...r})=>r);
 for(const k of ['goals','groups','branches','profileTrainingRoutes'])assert.deepEqual(ui[k],read(UI)[k]);
 const uiBytes=JSON.stringify(ui)+'\n';
 if(fs.existsSync(OUT))assert.equal(fs.readFileSync(OUT,'utf8'),uiBytes,'Existing V182 differs');else fs.writeFileSync(OUT,uiBytes,{flag:'wx'});
 console.log(JSON.stringify({out,output:OUT,summary,routes:routes.map(r=>({id:r.id,training:r.newTraining,growth:r.growthSteps.flatMap(g=>g.changes),before:r.effectiveBefore,after:r.effective,delta:r.effectiveDelta,balance:r.finalBalance,remaining:r.trainingBlocked,hash:r.stateHash})),preserved}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build();
