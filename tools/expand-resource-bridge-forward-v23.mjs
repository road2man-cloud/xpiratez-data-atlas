// V23: bridge existing specimen resources from independently replayed V22 worlds.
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
import {mergeBranchExtensions} from '../public/research-v2/forward/branch-extension-core.js';
import {makeTargetPlanner,parentStates,classifyResearchGaps,targetSourceHash,mergeTargetExtensions} from '../public/research-v2/forward/target-extension-core.js';
import {ADAPTIVE_SCHEMA,priorTargetHistory,categoryWeight,adaptiveHash,mergeAdaptiveExtensions} from '../public/research-v2/forward/adaptive-extension-core.js';
import {mergeRewardExtensions} from '../public/research-v2/forward/reward-extension-core.js';
import {bindSpecimenSupply} from '../public/research-v2/forward/specimen-source-core.js';
import {mergeSpecimenExtensions} from '../public/research-v2/forward/specimen-extension-core.js';
import {bindRandomSpecimenRecipes} from '../public/soldiers/modern/random-specimen-manufacture.js';
import {mergeRandomExtensions} from '../public/research-v2/forward/random-extension-core.js';
import {buildGatePriority} from './research-gate-priority-v22.mjs';
import {buildBridgeQueue} from './research-bridge-queue-v23.mjs';
import {selectResourceParents,planResourceBridgeV23} from './research-resource-bridge-v23.mjs';
import {replayOriginWitness} from '../public/soldiers/modern/origin-witness.js';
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
const previous=read(dir+'target-expansions.json');
base=await mergeTargetExtensions(base,previous,raw);
const previousAdaptive=read(dir+'adaptive-expansions.json');
base=await mergeAdaptiveExtensions(base,previousAdaptive,raw);
base=await mergeRewardExtensions(base,read(dir+'reward-expansions.json'),raw);
const recipes=read('public/data/manufacture-v2-index.json');
const enriched=bindSpecimenSupply(raw,read('public/data/items-v2-index.json'),recipes);
base=await mergeSpecimenExtensions(base,read(dir+'specimen-expansions.json'),enriched);
const randomData=bindRandomSpecimenRecipes(enriched,recipes);
base=await mergeRandomExtensions(base,read(dir+'random-expansions.json'),randomData);
const priorV16=read(dir+'adaptive-expansions-v16.json');
base=await mergeAdaptiveExtensions(base,priorV16,randomData);
for(const version of [17,20,21])base=await mergeRewardExtensions(base,read(dir+'reward-expansions-v'+version+'.json'),randomData);
const previousV22=read(dir+'adaptive-expansions-v22.json');
base=await mergeAdaptiveExtensions(base,previousV22,randomData);
const freshIds=new Set(previousV22.routes.map(r=>r.candidateId));
const data=await bindRegisteredPack(randomData,catalog,base),planner=makeTargetPlanner(data);
const targets=num('targets',220,800),parentsPerTarget=num('parents',5,12),maxRoutes=num('max-routes',80,150),followRounds=num('follow-rounds',1,24),seconds=num('seconds',600,1200);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const prior={attempts:[...previous.attempts,...previousAdaptive.attempts,...priorV16.attempts,...previousV22.attempts]};
const history=priorTargetHistory(prior),gaps=classifyResearchGaps(planner,base);
const gateIndex=buildGatePriority({schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:base.sourceHash,libraryHash:baseHash,...gaps});
const priorityById=new Map(gateIndex.rows.map(r=>[r.id,r]));
const queue=buildBridgeQueue(gaps,gateIndex,previousV22).slice(0,targets),parents=parentStates(base.routes),byId=new Map(base.routes.map(r=>[r.candidateId,r]));
const deadline=Date.now()+seconds*1000;let budgetStop=false;
const depths=new Map(base.routes.map(r=>[r.candidateId,0]));
const weights=Object.fromEntries(Object.keys(gaps.counts).map(k=>[k,categoryWeight(history.byCategory[k])]));
const result={schema:ADAPTIVE_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,targetSourceHash:await targetSourceHash(data),
 policy:'V23: source-aware parent shortlist from independently replayed worlds; existing supported resource targets, bounded ingredient replenishment and partial finite grants; alternative input order; no new source admission or arbitrary inventory; keep all older packs',
 budget:{targets,parentsPerTarget,maxRoutes,followRounds,seconds,weights},gateSummary:gateIndex.summary,routes:[],attempts:[],actualGameCertified:false};
const traceOf=r=>r.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const cache=new Map();
const output=option('out','build/research-forward/adaptive-expansions-v23.json'),gapOut=option('gaps-out','build/research-forward/research-gaps-v23.json');
const atomicWrite=(file,value)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(value)+'\n');fs.renameSync(file+'.tmp',file);};
function worldFor(parent){
 if(cache.has(parent.candidateId))return cache.get(parent.candidateId);
 const replay=replayOriginWitness(parent.steps,data,{requireCompatibleContext:true});
 if(!replay.ok||!eq(active(replay.world),parent.finalActive)||!eq([...replay.world.disabled].sort(),parent.finalDisabled)||!eq(traceOf(replay),parent.researchTrace))
  throw Error('Parent replay mismatch');
 cache.set(parent.candidateId,replay.world);return replay.world;
}
for(const row of queue){
 if(Date.now()>=deadline){budgetStop=true;break;}
 if(result.routes.length>=maxRoutes)break;
 if(covered.has(row.id))continue;
 const g=priorityById.get(row.id);
 const receipt={target:row.id,category:row.category,status:'NO_PATH_IN_BUDGET',directDependents:g.directDependents,withinThreeHops:g.withinThreeHops,parents:[]};
 const ranked=selectResourceParents(planner,row,parents,history,worldFor,freshIds,{limit:parentsPerTarget,shortlist:12});
 for(const hit of ranked){
  if(Date.now()>=deadline){budgetStop=true;receipt.status='TIME_BUDGET';break;}
  const seed=byId.get(hit.candidateId);
  try{
   const world=worldFor(seed),out=planResourceBridgeV23(planner,world,seed.steps,row,covered,{followRounds,deadline,resourceFirst:!!row.item&&row.supply.length>0});
   if(!out||!out.newIds.includes(row.id)){history.pairs.add(JSON.stringify([row.id,seed.candidateId]));receipt.parents.push({id:seed.candidateId,status:'NO_PATH_IN_BUDGET'});continue;}
   const checked=replayEventSuffix(data,world,out.suffix,seed.steps);
   const steps=[...seed.steps,...out.suffix],full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
   if(!checked.ok||!full.ok||!eq(active(full.world),active(out.world))||!eq(active(checked.world),active(full.world))||
    !eq([...full.world.disabled].sort(),[...out.world.disabled].sort())||!eq(full.world.items,checked.world.items)||
    full.world.funds!==checked.world.funds||full.world.month!==checked.world.month)
    throw Error('Independent replay mismatch: '+(checked.reason||full.reason||'state'));
   const researchTrace=traceOf(full),novelty=[...new Set(researchTrace.filter(t=>t.index>=seed.steps.length).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
   if(!eq(novelty,out.newIds)||!novelty.includes(row.id)||!active(full.world).includes(row.id))throw Error('Target novelty mismatch');
   const route={profileId:seed.profileId,name:seed.name+' · V23 자원 연계 연구 '+row.id,candidateId:(await shaJSON({profile:seed.profileId,steps})).slice(0,20),
    originalResultHash:seed.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
    finalActive:active(full.world),finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
    parentCandidateId:seed.candidateId,parentRouteHash:seed.routeHash,prefixLength:seed.steps.length,newDiscoveries:novelty,
    target:row.id,category:row.category,lane:out.lane,targetReachedAfter:out.targetReachedAfter,adaptiveDepth:depths.get(seed.candidateId)+1};
   route.routeHash=await registeredRouteHash(base.sourceHash,route);route.adaptiveHash=await adaptiveHash(baseHash,route);
   result.routes.push(route);for(const id of novelty)covered.add(id);
   // Only independently replayed accepted worlds can become new parents.
   byId.set(route.candidateId,route);depths.set(route.candidateId,route.adaptiveDepth);
   parents.push(...parentStates([route]));cache.set(route.candidateId,full.world);freshIds.add(route.candidateId);
   receipt.status='PRODUCED';receipt.parents.push({id:seed.candidateId,status:'PRODUCED',candidateId:route.candidateId,newDiscoveries:novelty.length,adaptiveDepth:route.adaptiveDepth,followActions:out.followActions,bridgeMode:out.bridgeMode,resourceScore:hit.resourceScore});
   console.log('V23_RESOURCE_PRODUCED '+row.id+' '+row.category+' / '+novelty.length+' new topics / '+g.directDependents+' direct dependents');break;
  }catch(e){receipt.parents.push({id:seed.candidateId,status:'REPLAY_OR_SOURCE_REJECTED',reason:e.message});}
 }
 result.attempts.push(receipt);
 if(receipt.status==='PRODUCED'&&result.routes.length%8===0)await saveSnapshot();
 if(result.attempts.length%20===0)console.log('V23_PROGRESS '+JSON.stringify({targets:result.attempts.length,routes:result.routes.length,newDiscoveries:covered.size-initial}));
}
async function saveSnapshot(){
const merged={...base,routes:[...base.routes,...result.routes]},remaining=classifyResearchGaps(planner,merged);
result.gapSummary={sourceResearchCount:remaining.sourceResearchCount,discovered:remaining.discovered,remaining:remaining.remaining,counts:remaining.counts};
const categories={};for(const r of result.routes)categories[r.category]=(categories[r.category]||0)+1;
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,
 totalDiscovered:covered.size,remaining:remaining.remaining,targetsExamined:result.attempts.length,
 budgetStop,queuedTargets:queue.length,resourceTargets:queue.filter(r=>r.item&&r.supply.length).length,resourceRoutes:result.routes.filter(r=>r.steps.slice(r.prefixLength).some(s=>s.type==='manufacture'||s.resourceEvidence)).length,bridgeModes:result.attempts.flatMap(a=>a.parents).filter(x=>x.status==='PRODUCED').reduce((m,x)=>(m[x.bridgeMode]=(m[x.bridgeMode]||0)+1,m),{}),sharedGateRoutes:result.routes.filter(r=>priorityById.get(r.target)?.directDependents>1).length,
 parentAttempts:result.attempts.reduce((n,a)=>n+a.parents.length,0),categories,
 chainedRoutes:result.routes.filter(r=>r.adaptiveDepth>1).length,maxDepth:Math.max(0,...result.routes.map(r=>r.adaptiveDepth)),
 followActions:result.attempts.flatMap(a=>a.parents).reduce((n,a)=>n+(a.followActions||0),0),
 previousFailedPairs:priorTargetHistory(prior).pairs.size,
 suffixSteps:result.routes.reduce((n,r)=>n+r.steps.length-r.prefixLength,0),
 rejected:result.attempts.flatMap(a=>a.parents).filter(a=>a.status==='REPLAY_OR_SOURCE_REJECTED').length};
await bindRegisteredPack(data,catalog,await mergeAdaptiveExtensions(base,result,data));
const fingerprint=await baseRouteFingerprint(merged);
atomicWrite(gapOut,{schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:base.sourceHash,libraryHash:fingerprint,...remaining});
atomicWrite(output,{...result,libraryHash:fingerprint});
}
await saveSnapshot();
console.log('FORWARD_ADAPTIVE_V23_SUMMARY '+JSON.stringify(result.summary));
console.log('FORWARD_GAP_COUNTS '+JSON.stringify(result.gapSummary));
