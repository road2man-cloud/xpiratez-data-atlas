// V11 target-directed production; all prior published packs stay immutable.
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
import {TARGET_SCHEMA,makeTargetPlanner,parentStates,classifyResearchGaps,selectTargetQueue,rankTargetParents,planTargetContinuation,targetSourceHash,targetHash,mergeTargetExtensions} from '../public/research-v2/forward/target-extension-core.js';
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
const data=await bindRegisteredPack(raw,catalog,base),planner=makeTargetPlanner(data);
const targets=num('targets',128,500),parentsPerTarget=num('parents',3,10),maxRoutes=num('max-routes',64,150);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const gaps=classifyResearchGaps(planner,base),queue=selectTargetQueue(gaps,targets),parents=parentStates(base.routes),byId=new Map(base.routes.map(r=>[r.candidateId,r]));
const result={schema:TARGET_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,targetSourceHash:await targetSourceHash(data),
 policy:'Rank single parent worlds by missing original gates; bounded target-first source-linked forward replay; preserve existing active research in selected world',
 budget:{targets,parentsPerTarget,maxRoutes},routes:[],attempts:[],actualGameCertified:false};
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
 const ranked=rankTargetParents(planner,row,parents,{limit:parentsPerTarget});
 for(const hit of ranked){
  const seed=byId.get(hit.candidateId);
  try{
   const world=worldFor(seed),out=planTargetContinuation(planner,world,seed.steps,row,covered);
   if(!out||!out.newIds.includes(row.id)){receipt.parents.push({id:seed.candidateId,status:'NO_PATH_IN_BUDGET'});continue;}
   const checked=out.lane==='EVENT_CHAIN'?replayEventSuffix(data,world,out.suffix,seed.steps):replayResourceSuffix(data,world,out.suffix,seed.steps);
   const steps=[...seed.steps,...out.suffix],full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
   if(!checked.ok||!full.ok||!eq(active(full.world),active(out.world))||!eq(active(checked.world),active(full.world))||
    !eq([...full.world.disabled].sort(),[...out.world.disabled].sort())||!eq(full.world.items,checked.world.items)||
    full.world.funds!==checked.world.funds||full.world.month!==checked.world.month)
    throw Error('Independent replay mismatch: '+(checked.reason||full.reason||'state'));
   const researchTrace=traceOf(full),novelty=[...new Set(researchTrace.filter(t=>t.index>=seed.steps.length).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
   if(!eq(novelty,out.newIds)||!novelty.includes(row.id)||!active(full.world).includes(row.id))throw Error('Target novelty mismatch');
   const route={profileId:seed.profileId,name:seed.name+' · 목표 '+row.id,candidateId:(await shaJSON({profile:seed.profileId,steps})).slice(0,20),
    originalResultHash:seed.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
    finalActive:active(full.world),finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
    parentCandidateId:seed.candidateId,parentRouteHash:seed.routeHash,prefixLength:seed.steps.length,newDiscoveries:novelty,
    target:row.id,category:row.category,lane:out.lane,targetReachedAfter:out.targetReachedAfter};
   route.routeHash=await registeredRouteHash(base.sourceHash,route);route.targetHash=await targetHash(baseHash,route);
   result.routes.push(route);for(const id of novelty)covered.add(id);
   receipt.status='PRODUCED';receipt.parents.push({id:seed.candidateId,status:'PRODUCED',candidateId:route.candidateId,newDiscoveries:novelty.length});
   console.log('TARGET_PRODUCED '+row.id+' '+row.category+' / '+novelty.length+' new topics');break;
  }catch(e){receipt.parents.push({id:seed.candidateId,status:'REPLAY_OR_SOURCE_REJECTED',reason:e.message});}
 }
 result.attempts.push(receipt);
}
const merged={...base,routes:[...base.routes,...result.routes]},remaining=classifyResearchGaps(planner,merged);
result.gapSummary={sourceResearchCount:remaining.sourceResearchCount,discovered:remaining.discovered,remaining:remaining.remaining,counts:remaining.counts};
const categories={};for(const r of result.routes)categories[r.category]=(categories[r.category]||0)+1;
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,
 totalDiscovered:covered.size,remaining:remaining.remaining,targetsExamined:result.attempts.length,
 parentAttempts:result.attempts.reduce((n,a)=>n+a.parents.length,0),categories,
 suffixSteps:result.routes.reduce((n,r)=>n+r.steps.length-r.prefixLength,0),
 rejected:result.attempts.flatMap(a=>a.parents).filter(a=>a.status==='REPLAY_OR_SOURCE_REJECTED').length};
await bindRegisteredPack(data,catalog,await mergeTargetExtensions(base,result,data));
const output=option('out','build/research-forward/target-expansions.json'),gapOut=option('gaps-out','build/research-forward/research-gaps.json');
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result)+'\n');
fs.mkdirSync(path.dirname(gapOut),{recursive:true});fs.writeFileSync(gapOut,JSON.stringify({schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:base.sourceHash,libraryHash:await baseRouteFingerprint(merged),...remaining})+'\n');
console.log('FORWARD_TARGET_SUMMARY '+JSON.stringify(result.summary));
console.log('FORWARD_GAP_COUNTS '+JSON.stringify(result.gapSummary));
