// V15: exact conditional manufacture outcome production, preserve V3-V14.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {bindRegisteredPack,buildRegisteredCoverage,registeredRouteHash,shaJSON} from '../public/research-v2/forward/registered-routes.js';
import {baseRouteFingerprint,mergeForwardExtensions} from '../public/research-v2/forward/extension-core.js';
import {mergeResourceExtensions,replayResourceSuffix} from '../public/research-v2/forward/resource-extension-core.js';
import {mergeEventExtensions,replayEventSuffix} from '../public/research-v2/forward/event-extension-core.js';
import {bindResearchGrantIndex} from '../public/research-v2/forward/research-grant-core.js';
import {mergeSpawnExtensions} from '../public/research-v2/forward/spawn-extension-core.js';
import {mergeManufactureExtensions} from '../public/research-v2/forward/manufacture-extension-core.js';
import {mergeBranchExtensions} from '../public/research-v2/forward/branch-extension-core.js';
import {makeTargetPlanner,parentStates,classifyResearchGaps,targetSourceHash,mergeTargetExtensions} from '../public/research-v2/forward/target-extension-core.js';
import {mergeAdaptiveExtensions} from '../public/research-v2/forward/adaptive-extension-core.js';
import {mergeRewardExtensions} from '../public/research-v2/forward/reward-extension-core.js';
import {bindSpecimenSupply,specimenSourceInventory} from '../public/research-v2/forward/specimen-source-core.js';
import {mapRecoverySources} from '../public/research-v2/forward/map-recovery-core.js';
import {mergeSpecimenExtensions} from '../public/research-v2/forward/specimen-extension-core.js';
import {bindRandomSpecimenRecipes} from '../public/soldiers/modern/random-specimen-manufacture.js';
import {RANDOM_SCHEMA,randomTargetQueue,randomParents,planRandomTarget,randomSourceHash,randomHash,mergeRandomExtensions} from '../public/research-v2/forward/random-extension-core.js';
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
base=await mergeTargetExtensions(base,read(dir+'target-expansions.json'),raw);
base=await mergeAdaptiveExtensions(base,read(dir+'adaptive-expansions.json'),raw);
base=await mergeRewardExtensions(base,read(dir+'reward-expansions.json'),raw);
const enriched=bindSpecimenSupply(raw,read('public/data/items-v2-index.json'),read('public/data/manufacture-v2-index.json'));
base=await mergeSpecimenExtensions(base,read(dir+'specimen-expansions.json'),enriched);
const randomData=bindRandomSpecimenRecipes(enriched,read('public/data/manufacture-v2-index.json'));
const data=await bindRegisteredPack(randomData,catalog,base),planner=makeTargetPlanner(data);
const targets=num('targets',160,500),parentsPerTarget=num('parents',6,12),maxRoutes=num('max-routes',64,150),followRounds=num('follow-rounds',4,12);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const gaps=classifyResearchGaps(planner,base),queue=randomTargetQueue(planner,gaps,targets),parents=parentStates(base.routes),byId=new Map(base.routes.map(r=>[r.candidateId,r]));
const inventory=specimenSourceInventory(data,covered),result={schema:RANDOM_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,
 baseHash,randomSourceHash:await randomSourceHash(data),policy:'Exact v.o2 randomProducedItems row; one conditional draw per recipe; debit source cost and ingredients; no reroll guarantee; preserve all previous routes',
 budget:{targets,parentsPerTarget,maxRoutes,followRounds},routes:[],attempts:[],actualGameCertified:false};
const traceOf=r=>r.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const cache=new Map();
function worldFor(parent){
 if(cache.has(parent.candidateId))return cache.get(parent.candidateId);
 const replay=replayOriginWitness(parent.steps,data,{requireCompatibleContext:true});
 if(!replay.ok||!eq(active(replay.world),parent.finalActive)||!eq([...replay.world.disabled].sort(),parent.finalDisabled)||!eq(traceOf(replay),parent.researchTrace))
  throw Error('Parent replay mismatch');
 cache.set(parent.candidateId,replay.world);return replay.world;
}
for(const row of queue){
 if(result.routes.length>=maxRoutes)break;
 if(covered.has(row.id))continue;
 const receipt={target:row.id,category:row.category,status:'NO_PATH_IN_BUDGET',parents:[]};
 const ranked=randomParents(planner,row,parents,parentsPerTarget);
 for(const hit of ranked){
  const seed=byId.get(hit.candidateId);
  try{
   const world=worldFor(seed),out=planRandomTarget(planner,world,seed.steps,row,covered,{followRounds});
   if(!out){receipt.parents.push({id:seed.candidateId,status:'NO_PATH_IN_BUDGET'});continue;}
   const checked=replayEventSuffix(data,world,out.suffix,seed.steps);
   const steps=[...seed.steps,...out.suffix],full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
   if(!checked.ok||!full.ok||!eq(active(full.world),active(out.world))||!eq(active(checked.world),active(full.world))||
    !eq([...full.world.disabled].sort(),[...out.world.disabled].sort())||!eq(full.world.items,checked.world.items)||
    full.world.funds!==checked.world.funds||full.world.month!==checked.world.month)
    throw Error('Independent replay mismatch: '+(checked.reason||full.reason||'state'));
   const researchTrace=traceOf(full),novelty=[...new Set(researchTrace.filter(t=>t.index>=seed.steps.length).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
   if(!novelty.includes(row.id)||!active(full.world).includes(row.id))throw Error('Target novelty mismatch');
   const route={profileId:seed.profileId,name:seed.name+' · 확률 제조 확장 '+row.id,candidateId:(await shaJSON({profile:seed.profileId,steps})).slice(0,20),
    originalResultHash:seed.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
    finalActive:active(full.world),finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
    parentCandidateId:seed.candidateId,parentRouteHash:seed.routeHash,prefixLength:seed.steps.length,newDiscoveries:novelty,
    target:row.id,category:row.category,lane:out.lane,targetReachedAfter:out.targetReachedAfter};
   route.routeHash=await registeredRouteHash(base.sourceHash,route);route.randomHash=await randomHash(baseHash,route);
   result.routes.push(route);for(const id of novelty)covered.add(id);
   receipt.status='PRODUCED';receipt.parents.push({id:seed.candidateId,status:'PRODUCED',candidateId:route.candidateId,newDiscoveries:novelty.length,lane:route.lane});
   console.log('RANDOM_PRODUCED '+row.id+' '+row.category+' / '+novelty.length+' new topics');break;
  }catch(e){receipt.parents.push({id:seed.candidateId,status:'REPLAY_OR_SOURCE_REJECTED',reason:e.message});}
 }
 result.attempts.push(receipt);
}
const merged={...base,routes:[...base.routes,...result.routes]},remaining=classifyResearchGaps(planner,merged);
result.gapSummary={sourceResearchCount:remaining.sourceResearchCount,discovered:remaining.discovered,remaining:remaining.remaining,counts:remaining.counts};
const categories={};for(const r of result.routes)categories[r.category]=(categories[r.category]||0)+1;
const suffix=result.routes.flatMap(r=>r.steps.slice(r.prefixLength)),draws=suffix.filter(s=>s.type==='manufacture'&&s.randomEvidence);
const outcomes=Object.values(data.randomSpecimenRecipes).flat();
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,
 totalDiscovered:covered.size,remaining:remaining.remaining,targetsExamined:result.attempts.length,parentAttempts:result.attempts.reduce((n,a)=>n+a.parents.length,0),
 indexedOutputItems:Object.keys(data.randomSpecimenRecipes).length,indexedOutcomes:outcomes.length,indexedRecipes:new Set(outcomes.map(r=>r.id)).size,
 excluded:data.randomSpecimenExcluded,targetQueue:queue.length,randomActions:draws.length,
 randomFunding:suffix.filter(s=>s.resourceEvidence?.randomEvidence).reduce((n,s)=>n+s.funds,0),
 suffixSteps:suffix.length,rejected:result.attempts.flatMap(a=>a.parents).filter(a=>a.status==='REPLAY_OR_SOURCE_REJECTED').length};
await bindRegisteredPack(data,catalog,await mergeRandomExtensions(base,result,data));
const output=option('out','build/research-forward/random-expansions.json'),gapOut=option('gaps-out','build/research-forward/research-gaps-v15.json'),
 indexOut=option('index-out','build/research-forward/random-specimen-index.json');
for(const [file,value] of [[output,result],[gapOut,{schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:base.sourceHash,libraryHash:await baseRouteFingerprint(merged),...remaining}],
 [indexOut,{schema:'XPZ_VO2_RANDOM_SPECIMEN_INDEX_V1',randomSourceHash:result.randomSourceHash,summary:result.summary,recipes:data.randomSpecimenRecipes,
  targets:queue.map(r=>({id:r.id,item:r.item,recipes:r.randomSources.map(x=>x.id)}))}]]){
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(value)+'\n');
}
console.log('FORWARD_RANDOM_SUMMARY '+JSON.stringify(result.summary));
console.log('FORWARD_GAP_COUNTS '+JSON.stringify(result.gapSummary));
