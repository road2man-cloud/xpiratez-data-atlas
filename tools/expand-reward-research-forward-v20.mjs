// V20: bounded deep recovery on the published V17 library. Never overwrite V17.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {bindRegisteredPack,buildRegisteredCoverage,registeredRouteHash,shaJSON} from '../public/research-v2/forward/registered-routes.js';
import {baseRouteFingerprint,mergeForwardExtensions} from '../public/research-v2/forward/extension-core.js';
import {mergeResourceExtensions} from '../public/research-v2/forward/resource-extension-core.js';
import {mergeEventExtensions,replayEventSuffix} from '../public/research-v2/forward/event-extension-core.js';
import {bindResearchGrantIndex} from '../public/research-v2/forward/research-grant-core.js';
import {mergeSpawnExtensions} from '../public/research-v2/forward/spawn-extension-core.js';
import {mergeManufactureExtensions} from '../public/research-v2/forward/manufacture-extension-core.js';
import {mergeBranchExtensions,replayBranchPrefix} from '../public/research-v2/forward/branch-extension-core.js';
import {makeTargetPlanner,parentStates,classifyResearchGaps,targetSourceHash,mergeTargetExtensions} from '../public/research-v2/forward/target-extension-core.js';
import {mergeAdaptiveExtensions} from '../public/research-v2/forward/adaptive-extension-core.js';
import {REWARD_SCHEMA,makeRewardCheckpointIndex,planRewardAtCheckpoint,planDirectRewardAtCheckpoint,rewardHash,mergeRewardExtensions} from '../public/research-v2/forward/reward-extension-core.js';
import {bindSpecimenSupply} from '../public/research-v2/forward/specimen-source-core.js';
import {mergeSpecimenExtensions} from '../public/research-v2/forward/specimen-extension-core.js';
import {bindRandomSpecimenRecipes} from '../public/soldiers/modern/random-specimen-manufacture.js';
import {mergeRandomExtensions} from '../public/research-v2/forward/random-extension-core.js';
import {previousRewardFailures,queueV17Rewards,selectV17Checkpoints} from './reward-v17-schedule.mjs';
import {replayOriginWitness} from '../public/soldiers/modern/origin-witness.js';
import {auditOriginCampaignContext} from '../public/soldiers/modern/origin-campaign-context.js';
const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz')));
const option=(name,fallback)=>process.argv.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3)||fallback;
const num=(name,def,max)=>{const n=Number(option(name,String(def)));if(!Number.isSafeInteger(n)||n<1||n>max)throw Error('Invalid '+name);return n;};
const dir='public/research-v2/forward/',catalog=read('public/data/soldier-source-catalog.json');
const raw=bindResearchGrantIndex(prepareForwardData(read('public/data/soldiers-modern-index.json'),catalog),read('public/data/research-v2-index.json'));
let base=await mergeForwardExtensions(read(dir+'registered-routes.json'),read(dir+'registered-expansions.json'));
base=await mergeResourceExtensions(base,read(dir+'resource-expansions.json'),raw);
base=await mergeEventExtensions(base,read(dir+'event-expansions.json'),raw);
base=await mergeSpawnExtensions(base,read(dir+'spawn-expansions.json'),raw);
base=await mergeManufactureExtensions(base,read(dir+'manufacture-expansions.json'),raw);
base=await mergeBranchExtensions(base,read(dir+'branch-expansions.json'),raw);
base=await mergeTargetExtensions(base,read(dir+'target-expansions.json'),raw);
base=await mergeAdaptiveExtensions(base,read(dir+'adaptive-expansions.json'),raw);
const previousReward=read(dir+'reward-expansions.json');
base=await mergeRewardExtensions(base,previousReward,raw);
const recipes=read('public/data/manufacture-v2-index.json');
const enriched=bindSpecimenSupply(raw,read('public/data/items-v2-index.json'),recipes);
base=await mergeSpecimenExtensions(base,read(dir+'specimen-expansions.json'),enriched);
const randomData=bindRandomSpecimenRecipes(enriched,recipes);
base=await mergeRandomExtensions(base,read(dir+'random-expansions.json'),randomData);
base=await mergeAdaptiveExtensions(base,read(dir+'adaptive-expansions-v16.json'),randomData);
const previousV17=read(dir+'reward-expansions-v17.json');
base=await mergeRewardExtensions(base,previousV17,randomData);
const data=await bindRegisteredPack(randomData,catalog,base),planner=makeTargetPlanner(data);
const targets=num('targets',120,800),checkpoints=num('checkpoints',3,20),maxRoutes=num('max-routes',48,150);
const mode=option('mode','deep'),seconds=num('seconds',360,1200),followRounds=Number(option('follow-rounds','0'));
if(!['direct','deep'].includes(mode)||!Number.isSafeInteger(followRounds)||followRounds<0||followRounds>12)throw Error('Invalid production mode or follow-rounds');
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const bySource=makeRewardCheckpointIndex(base.routes),parents=new Map(base.routes.map(r=>[r.candidateId,r]));
const states=parentStates(base.routes),history=previousRewardFailures({attempts:[...previousReward.attempts,...previousV17.attempts]},parents);
const gaps=classifyResearchGaps(planner,base),allQueue=queueV17Rewards(planner,gaps,bySource,history,{limit:gaps.rows.length});
const priorLogTargets=["STR_SECTOID_SOLDIER","STR_SILACOID_CORPSE","STR_SLICER","STR_SNEAKY_NINJAS_MISSION","STR_SPARTAN_SCOUT","STR_SUCCUBUS_TERRORIST","STR_TECHNOCRACY_TERMINATOR_TERRORIST","STR_THE_SEA_OF_SHADOWS","STR_THE_YIG","STR_TRADERS_ENG_KNOWHOW","STR_VAMPIRE_CORPSE","STR_VESSEL_AMBULANCE","STR_VESSEL_GHOUL_CRAWLER_BLUEPRINT","STR_VESSEL_RUFF_RAIDERS","STR_VESSEL_SNAKEBOAT","STR_WOLFGUN","STR_ZOMBIE_SENTINEL","STR_SCOURGE_SMG_CLIP_EMP","STR_GNOME_TECH_EVENT_FINISHED","STR_ALL_GODS_KNOWN"];
// Prior canceled-run receipts are only scheduling hints, never admitted data.
const priority=new Map(priorLogTargets.map((id,i)=>[id,i]));
// Prioritize unregistered logged successes, then zero-cost targets with
// an actual historical source. Retain a fair share of remaining reward targets.
const knownHints=allQueue.filter(r=>priority.has(r.id)).sort((a,b)=>priority.get(a.id)-priority.get(b.id));
const hinted=new Set(knownHints.map(r=>r.id));
const rest=allQueue.filter(r=>!hinted.has(r.id));
const auto=rest.filter(r=>r.category==='AUTO_ZERO'),other=rest.filter(r=>r.category!=='AUTO_ZERO');
const queue=knownHints.slice(0,targets);
while(queue.length<targets&&(auto.length||other.length)){
 for(let i=0;i<2&&auto.length&&queue.length<targets;i++)queue.push(auto.shift());
 if(other.length&&queue.length<targets)queue.push(other.shift());
}
const deadline=Date.now()+seconds*1000;let budgetStop=false,visitedTargets=0,attemptedCheckpoints=0;
const result={schema:REWARD_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,targetSourceHash:await targetSourceHash(data),
 policy:'V20: preserve V17; prioritize missed canceled-run targets and automatic topics; bounded source-first bridge search; independent replay of every accepted path; incremental durable snapshots',
 budget:{targets,checkpoints,maxRoutes,followRounds,mode,seconds},priorRunHint:{runId:46295594530,observedTargets:priorLogTargets,admitted:false},routes:[],attempts:[],actualGameCertified:false};
const traceOf=r=>r.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const cache=new Map(),seen=new Set(parents.keys());
const output=option('out','build/research-forward/reward-expansions-v20.json'),gapOut=option('gaps-out','build/research-forward/research-gaps-v20.json');
function atomicWrite(p,value){fs.mkdirSync(path.dirname(p),{recursive:true});const tmp=p+'.tmp';fs.writeFileSync(tmp,JSON.stringify(value)+'\n');fs.renameSync(tmp,p);}
function prefixWorld(hit){
 const k=hit.route.candidateId+':'+hit.at;
 if(cache.has(k))return cache.get(k);
 const prefix=hit.route.steps.slice(0,hit.at);
 const replay=replayBranchPrefix(data,prefix);
 if(!replay.ok||auditOriginCampaignContext(prefix,data).kind!=='compatible')throw Error('Checkpoint prefix replay/context mismatch');
 if(hit.at===hit.route.steps.length&&(!eq(active(replay.world),hit.route.finalActive)||!eq([...replay.world.disabled].sort(),hit.route.finalDisabled)))throw Error('End-state mismatch');
 const value={prefix,world:replay.world};cache.set(k,value);
 if(cache.size>64)cache.delete(cache.keys().next().value);
 return value;
}
for(const row of queue){
 if(Date.now()>=deadline){budgetStop=true;break;}
 if(result.routes.length>=maxRoutes)break;if(covered.has(row.id))continue;visitedTargets++;
 const receipt={target:row.id,category:row.category,status:mode==='direct'?'NO_DIRECT_PATH':'NO_PATH_IN_BUDGET',checkpoints:[]};
 const hits=selectV17Checkpoints(planner,row,bySource,parents,states,history,{limit:checkpoints});
 if(mode==='direct')hits.sort((a,b)=>({FREE_TOKEN:0,BEFORE_SOURCE:1,END_STATE:2}[a.kind]??3)-({FREE_TOKEN:0,BEFORE_SOURCE:1,END_STATE:2}[b.kind]??3));
 for(const hit of hits){
  if(Date.now()>=deadline){budgetStop=true;receipt.status='TIME_BUDGET';break;}
  attemptedCheckpoints++;
  try{
   const {prefix,world}=prefixWorld(hit);
   const out=mode==='direct'?planDirectRewardAtCheckpoint(planner,world,prefix,row,covered,{sourceHint:hit.source,followRounds}):
    (planDirectRewardAtCheckpoint(planner,world,prefix,row,covered,{sourceHint:hit.source,followRounds:0})||planRewardAtCheckpoint(planner,world,prefix,row,covered,{followRounds,sourceHint:hit.source,maxLinks:3,allowFallback:hit.kind==='END_STATE'||priority.has(row.id),fallbackAttempts:65}));
   if(!out){receipt.checkpoints.push({parent:hit.route.candidateId,at:hit.at,kind:hit.kind,retry:hit.retry,status:mode==='direct'?'NO_DIRECT_PATH':'NO_PATH_IN_BUDGET'});continue;}
   const checked=replayEventSuffix(data,world,out.suffix,prefix),steps=[...prefix,...out.suffix],
    full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
   if(!checked.ok||!full.ok||!eq(active(full.world),active(out.world))||!eq(active(checked.world),active(full.world))||
    !eq([...full.world.disabled].sort(),[...out.world.disabled].sort())||!eq(full.world.items,checked.world.items)||
    full.world.funds!==checked.world.funds||full.world.month!==checked.world.month)
    throw Error('Independent replay mismatch: '+(checked.reason||full.reason||'state'));
   const researchTrace=traceOf(full),novelty=[...new Set(researchTrace.filter(t=>t.index>=hit.at).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
   if(!novelty.includes(row.id)||!active(full.world).includes(row.id))throw Error('Target novelty mismatch');
   const candidateId=(await shaJSON({profile:hit.route.profileId,steps})).slice(0,20);
   if(seen.has(candidateId))continue;
   const route={profileId:hit.route.profileId,name:hit.route.name+' · V20 지급/자동 '+row.id,candidateId,
    originalResultHash:hit.route.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
    finalActive:active(full.world),finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
    parentCandidateId:hit.route.candidateId,parentRouteHash:hit.route.routeHash,prefixLength:hit.at,newDiscoveries:novelty,
    target:row.id,category:row.category,targetReachedAfter:out.targetReachedAfter,prefixActive:out.prefixActive,
    checkpoint:{kind:hit.kind,source:hit.source,originalStep:hit.route.steps[hit.at]||null,mode:out.mode}};
   route.routeHash=await registeredRouteHash(base.sourceHash,route);route.rewardHash=await rewardHash(baseHash,route);
   result.routes.push(route);seen.add(candidateId);for(const id of novelty)covered.add(id);
   receipt.status='PRODUCED';receipt.checkpoints.push({parent:hit.route.candidateId,at:hit.at,kind:hit.kind,retry:hit.retry,status:'PRODUCED',candidateId,newDiscoveries:novelty.length});
   console.log('REWARD_PRODUCED '+row.id+' '+row.category+' '+hit.kind+' / '+novelty.length+' new topics');break;
  }catch(e){receipt.checkpoints.push({parent:hit.route.candidateId,at:hit.at,kind:hit.kind,retry:hit.retry,status:'REPLAY_OR_SOURCE_REJECTED',reason:e.message});}
 }
 result.attempts.push(receipt);
 // Checkpoint each accepted route: an interrupted later search cannot erase it.
 if(receipt.status==='PRODUCED'){await saveSnapshot();}
 if(visitedTargets%20===0)console.log('REWARD_V20_PROGRESS '+JSON.stringify({visitedTargets,attemptedCheckpoints,routes:result.routes.length,newDiscoveries:covered.size-initial}));
}
async function saveSnapshot(){
const merged={...base,routes:[...base.routes,...result.routes]},remaining=classifyResearchGaps(planner,merged),categories={};
for(const r of result.routes)categories[r.category]=(categories[r.category]||0)+1;
result.gapSummary={sourceResearchCount:remaining.sourceResearchCount,discovered:remaining.discovered,remaining:remaining.remaining,counts:remaining.counts};
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,
 totalDiscovered:covered.size,remaining:remaining.remaining,categories,targetsExamined:result.attempts.length,
 mode,budgetStop,queuedTargets:queue.length,attemptedCheckpoints,unexaminedTargets:queue.filter(r=>!covered.has(r.id)&&!result.attempts.some(a=>a.target===r.id)).length,
 checkpointAttempts:result.attempts.reduce((n,r)=>n+r.checkpoints.length,0),
 freshTargets:result.attempts.filter(a=>!history.attemptedTargets.has(a.target)).length,
 oldPrefixRetries:result.attempts.flatMap(a=>a.checkpoints).filter(c=>c.retry).length,
 priorFailedPrefixes:[...history.failed.values()].reduce((n,s)=>n+s.size,0),
 historicalRoutes:result.routes.filter(r=>r.checkpoint.kind!=='END_STATE').length,
 pendingFreeRoutes:result.routes.filter(r=>r.checkpoint.mode==='PENDING_FREE').length,
 suffixSteps:result.routes.reduce((n,r)=>n+r.steps.length-r.prefixLength,0),
 rejected:result.attempts.flatMap(r=>r.checkpoints).filter(c=>c.status==='REPLAY_OR_SOURCE_REJECTED').length};
await bindRegisteredPack(data,catalog,await mergeRewardExtensions(base,result,data));
const fingerprint=await baseRouteFingerprint(merged);
atomicWrite(gapOut,{schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:base.sourceHash,libraryHash:fingerprint,...remaining});
atomicWrite(output,{...result,libraryHash:fingerprint});
}
await saveSnapshot();
console.log('FORWARD_REWARD_V20_SUMMARY '+JSON.stringify(result.summary));
console.log('FORWARD_GAP_COUNTS '+JSON.stringify(result.gapSummary));
