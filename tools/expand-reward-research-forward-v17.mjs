// V17: second reward/automatic batch on the complete V16 library, with exact-prefix failure memory.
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
import {REWARD_SCHEMA,makeRewardCheckpointIndex,planRewardAtCheckpoint,rewardHash,mergeRewardExtensions} from '../public/research-v2/forward/reward-extension-core.js';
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
const data=await bindRegisteredPack(randomData,catalog,base),planner=makeTargetPlanner(data);
const targets=num('targets',300,800),checkpoints=num('checkpoints',10,20),maxRoutes=num('max-routes',90,150),followRounds=num('follow-rounds',6,12);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const bySource=makeRewardCheckpointIndex(base.routes),parents=new Map(base.routes.map(r=>[r.candidateId,r]));
const states=parentStates(base.routes),history=previousRewardFailures(previousReward,parents);
const gaps=classifyResearchGaps(planner,base),queue=queueV17Rewards(planner,gaps,bySource,history,{limit:targets});
const result={schema:REWARD_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,targetSourceHash:await targetSourceHash(data),
 policy:'V17: exact independent checkpoints after V16; fresh target and prefix priority; bounded retries of old observations after supply enrichment; preserve prefix active research; replay every accepted route',
 budget:{targets,checkpoints,maxRoutes,followRounds},routes:[],attempts:[],actualGameCertified:false};
const traceOf=r=>r.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const cache=new Map(),seen=new Set(parents.keys());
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
 if(result.routes.length>=maxRoutes)break;if(covered.has(row.id))continue;
 const receipt={target:row.id,category:row.category,status:'NO_PATH_IN_BUDGET',checkpoints:[]};
 for(const hit of selectV17Checkpoints(planner,row,bySource,parents,states,history,{limit:checkpoints})){
  try{
   const {prefix,world}=prefixWorld(hit);
   const out=planRewardAtCheckpoint(planner,world,prefix,row,covered,{followRounds});
   if(!out){receipt.checkpoints.push({parent:hit.route.candidateId,at:hit.at,kind:hit.kind,retry:hit.retry,status:'NO_PATH_IN_BUDGET'});continue;}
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
   const route={profileId:hit.route.profileId,name:hit.route.name+' · V17 지급/자동 '+row.id,candidateId,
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
}
const merged={...base,routes:[...base.routes,...result.routes]},remaining=classifyResearchGaps(planner,merged),categories={};
for(const r of result.routes)categories[r.category]=(categories[r.category]||0)+1;
result.gapSummary={sourceResearchCount:remaining.sourceResearchCount,discovered:remaining.discovered,remaining:remaining.remaining,counts:remaining.counts};
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,
 totalDiscovered:covered.size,remaining:remaining.remaining,categories,targetsExamined:result.attempts.length,
 checkpointAttempts:result.attempts.reduce((n,r)=>n+r.checkpoints.length,0),
 freshTargets:result.attempts.filter(a=>!history.attemptedTargets.has(a.target)).length,
 oldPrefixRetries:result.attempts.flatMap(a=>a.checkpoints).filter(c=>c.retry).length,
 priorFailedPrefixes:[...history.failed.values()].reduce((n,s)=>n+s.size,0),
 historicalRoutes:result.routes.filter(r=>r.checkpoint.kind!=='END_STATE').length,
 pendingFreeRoutes:result.routes.filter(r=>r.checkpoint.mode==='PENDING_FREE').length,
 suffixSteps:result.routes.reduce((n,r)=>n+r.steps.length-r.prefixLength,0),
 rejected:result.attempts.flatMap(r=>r.checkpoints).filter(c=>c.status==='REPLAY_OR_SOURCE_REJECTED').length};
await bindRegisteredPack(data,catalog,await mergeRewardExtensions(base,result,data));
const output=option('out','build/research-forward/reward-expansions-v17.json'),gapOut=option('gaps-out','build/research-forward/research-gaps-v17.json');
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result)+'\n');
fs.mkdirSync(path.dirname(gapOut),{recursive:true});fs.writeFileSync(gapOut,JSON.stringify({schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:base.sourceHash,libraryHash:await baseRouteFingerprint(merged),...remaining})+'\n');
console.log('FORWARD_REWARD_V17_SUMMARY '+JSON.stringify(result.summary));
console.log('FORWARD_GAP_COUNTS '+JSON.stringify(result.gapSummary));
