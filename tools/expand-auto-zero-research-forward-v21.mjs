// V21: solve complete auto-zero dependency sets from exact V20 campaign worlds.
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
import {makeTargetPlanner,parentStates,rankTargetParents,classifyResearchGaps,targetSourceHash} from '../public/research-v2/forward/target-extension-core.js';
import {mergeAdaptiveExtensions} from '../public/research-v2/forward/adaptive-extension-core.js';
import {REWARD_SCHEMA,mergeRewardExtensions,rewardHash} from '../public/research-v2/forward/reward-extension-core.js';
import {bindSpecimenSupply} from '../public/research-v2/forward/specimen-source-core.js';
import {mergeSpecimenExtensions} from '../public/research-v2/forward/specimen-extension-core.js';
import {bindRandomSpecimenRecipes} from '../public/soldiers/modern/random-specimen-manufacture.js';
import {mergeRandomExtensions} from '../public/research-v2/forward/random-extension-core.js';
import {planAutoZeroTarget} from './auto-zero-chain-core.mjs';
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
base=await mergeRewardExtensions(base,read(dir+'reward-expansions.json'),raw);
const recipes=read('public/data/manufacture-v2-index.json');
const enriched=bindSpecimenSupply(raw,read('public/data/items-v2-index.json'),recipes);
base=await mergeSpecimenExtensions(base,read(dir+'specimen-expansions.json'),enriched);
const randomData=bindRandomSpecimenRecipes(enriched,recipes);
base=await mergeRandomExtensions(base,read(dir+'random-expansions.json'),randomData);
base=await mergeAdaptiveExtensions(base,read(dir+'adaptive-expansions-v16.json'),randomData);
base=await mergeRewardExtensions(base,read(dir+'reward-expansions-v17.json'),randomData);
base=await mergeRewardExtensions(base,read(dir+'reward-expansions-v20.json'),randomData);
const data=await bindRegisteredPack(randomData,catalog,base),planner=makeTargetPlanner(data);
const targets=num('targets',160,800),parentsPerTarget=num('parents',5,12),maxRoutes=num('max-routes',60,120),seconds=num('seconds',420,1200);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const gaps=classifyResearchGaps(planner,base),parents=parentStates(base.routes),parentById=new Map(base.routes.map(r=>[r.candidateId,r]));
const previousV20=read(dir+'reward-expansions-v20.json'),previousMisses=new Map(previousV20.attempts.filter(a=>a.status!=='PRODUCED').map((a,i)=>[a.target,i]));
const queue=gaps.rows.filter(r=>r.category==='AUTO_ZERO'&&r.rankedParents.length)
 .sort((a,b)=>(previousMisses.has(a.id)?0:1)-(previousMisses.has(b.id)?0:1)||
  a.rankedParents[0].score-b.rankedParents[0].score||
  a.dependencies.length-b.dependencies.length||Number(!!a.item)-Number(!!b.item)||a.id.localeCompare(b.id,'en')).slice(0,targets);
const deadline=Date.now()+seconds*1000;
const result={schema:REWARD_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,
 targetSourceHash:await targetSourceHash(data),
 policy:'V21: auto-zero is never an independent lab action; satisfy full AND dependencies or one real direct unlocker, prepare same-base item/function gates, then rely on the existing OXCE zero-cascade replay. Each accepted route is independently replayed.',
 budget:{targets,parentsPerTarget,maxRoutes,seconds},routes:[],attempts:[],actualGameCertified:false};
const traceOf=r=>r.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const cache=new Map(),seen=new Set(base.routes.map(r=>r.candidateId));
const output=option('out',dir+'reward-expansions-v21.json'),gapOut=option('gaps-out',dir+'research-gaps-v21.json');
function atomicWrite(file,value){fs.mkdirSync(path.dirname(file),{recursive:true});const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(value)+'\n');fs.renameSync(tmp,file);}
function worldFor(route){
 if(cache.has(route.candidateId))return cache.get(route.candidateId);
 const replay=replayOriginWitness(route.steps,data,{requireCompatibleContext:true});
 if(!replay.ok||!eq(active(replay.world),route.finalActive)||!eq([...replay.world.disabled].sort(),route.finalDisabled)||
  !eq(traceOf(replay),route.researchTrace))throw Error('Parent replay mismatch');
 cache.set(route.candidateId,replay.world);return replay.world;
}
async function saveSnapshot(){
 const merged={...base,routes:[...base.routes,...result.routes]},remaining=classifyResearchGaps(planner,merged),categories={};
 for(const r of result.routes)categories[r.category]=(categories[r.category]||0)+1;
 result.gapSummary={sourceResearchCount:remaining.sourceResearchCount,discovered:remaining.discovered,remaining:remaining.remaining,counts:remaining.counts};
 result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,
  totalDiscovered:covered.size,remaining:remaining.remaining,targetsExamined:result.attempts.length,parentAttempts:result.attempts.reduce((n,a)=>n+a.parents.length,0),
  categories,budgetStop,queuedTargets:queue.length,unexaminedTargets:queue.filter(r=>!covered.has(r.id)&&!result.attempts.some(a=>a.target===r.id)).length,
  suffixSteps:result.routes.reduce((n,r)=>n+r.steps.length-r.prefixLength,0),
  rejected:result.attempts.flatMap(a=>a.parents).filter(p=>p.status==='REPLAY_OR_SOURCE_REJECTED').length};
 const mergedExtra=await mergeRewardExtensions(base,result,data);
 await bindRegisteredPack(data,catalog,mergedExtra);
 const fingerprint=await baseRouteFingerprint(merged);
 atomicWrite(gapOut,{schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:base.sourceHash,libraryHash:fingerprint,...remaining});
 atomicWrite(output,{...result,libraryHash:fingerprint});
}
let budgetStop=false,visited=0;
for(const row of queue){
 if(Date.now()>=deadline){budgetStop=true;break;}
 if(covered.has(row.id))continue;
 visited++;
 const receipt={target:row.id,category:row.category,status:'NO_AUTO_ZERO_CHAIN',parents:[]};
 const ranked=rankTargetParents(planner,row,parents,{limit:parents.length}).slice(0,parentsPerTarget);
 for(const hit of ranked){
  if(Date.now()>=deadline){budgetStop=true;receipt.status='TIME_BUDGET';break;}
  const parent=parentById.get(hit.candidateId);if(!parent)continue;
  try{
   const world=worldFor(parent),out=planAutoZeroTarget(planner,world,parent.steps,row,covered,
    {maxDepth:8,maxAttempts:90,maxPlanDepth:7,maxPlanAttempts:70,resourceDepth:3,resourceActions:10});
   if(!out){receipt.parents.push({id:parent.candidateId,status:'NO_AUTO_ZERO_CHAIN'});continue;}
   const steps=[...parent.steps,...out.suffix],checked=replayEventSuffix(data,world,out.suffix,parent.steps),
    full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
   if(!checked.ok||!full.ok||!eq(active(full.world),active(out.world))||!eq(active(checked.world),active(full.world))||
    !eq([...full.world.disabled].sort(),[...out.world.disabled].sort())||!eq(full.world.items,checked.world.items)||
    full.world.funds!==checked.world.funds||full.world.month!==checked.world.month)
    throw Error('Independent replay mismatch: '+(checked.reason||full.reason||'state'));
   const researchTrace=traceOf(full),novelty=[...new Set(researchTrace.filter(t=>t.index>=parent.steps.length).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
   const targetTrace=researchTrace.find(t=>t.index>=parent.steps.length&&t.added.includes(row.id));
   if(!targetTrace||!novelty.includes(row.id)||!active(full.world).includes(row.id))throw Error('Auto-zero target was not added by a witnessed source completion');
   const targetReachedAfter=targetTrace.index-parent.steps.length+1;
   const candidateId=(await shaJSON({profile:parent.profileId,steps})).slice(0,20);
   if(seen.has(candidateId))continue;
   const route={profileId:parent.profileId,name:parent.name+' · 자동 연구 연쇄 '+row.id,candidateId,
    originalResultHash:parent.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
    finalActive:active(full.world),finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
    parentCandidateId:parent.candidateId,parentRouteHash:parent.routeHash,prefixLength:parent.steps.length,newDiscoveries:novelty,
    target:row.id,category:'AUTO_ZERO',targetReachedAfter,prefixActive:active(world),
    checkpoint:{kind:'END_STATE',source:null,originalStep:null,mode:'SOURCE_CHAIN'},
    autoZeroGatePath:out.gatePath};
   route.routeHash=await registeredRouteHash(base.sourceHash,route);route.rewardHash=await rewardHash(baseHash,route);
   result.routes.push(route);seen.add(candidateId);for(const id of novelty)covered.add(id);
   receipt.status='PRODUCED';receipt.parents.push({id:parent.candidateId,status:'PRODUCED',candidateId,newDiscoveries:novelty.length,
    targetReachedAfter,gatePath:out.gatePath,plannerAttempts:out.attempts});
   console.log('AUTO_ZERO_V21_PRODUCED '+row.id+' / '+novelty.length+' new topics / '+out.gatePath.join(' -> '));
   break;
  }catch(e){receipt.parents.push({id:parent.candidateId,status:'REPLAY_OR_SOURCE_REJECTED',reason:e.message});}
 }
 result.attempts.push(receipt);
 if(receipt.status==='PRODUCED')await saveSnapshot();
 if(visited%20===0)console.log('AUTO_ZERO_V21_PROGRESS '+JSON.stringify({visited,targets:queue.length,routes:result.routes.length,newDiscoveries:covered.size-initial}));
}
await saveSnapshot();
console.log('AUTO_ZERO_V21_SUMMARY '+JSON.stringify(result.summary));
console.log('AUTO_ZERO_V21_GAPS '+JSON.stringify(result.gapSummary));
