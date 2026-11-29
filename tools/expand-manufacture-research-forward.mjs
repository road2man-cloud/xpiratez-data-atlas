// Produce V9 manufacture-linked routes; preserve V3 through V8 data.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {bindRegisteredPack,buildRegisteredCoverage,registeredRouteHash,shaJSON} from '../public/research-v2/forward/registered-routes.js';
import {selectExtensionSeeds,baseRouteFingerprint,extensionHash,mergeForwardExtensions} from '../public/research-v2/forward/extension-core.js';
import {mergeResourceExtensions,replayResourceSuffix} from '../public/research-v2/forward/resource-extension-core.js';
import {mergeEventExtensions} from '../public/research-v2/forward/event-extension-core.js';
import {bindResearchGrantIndex} from '../public/research-v2/forward/research-grant-core.js';
import {mergeSpawnExtensions} from '../public/research-v2/forward/spawn-extension-core.js';
import {MANUFACTURE_EXTENSION_SCHEMA,makeManufacturePlanner,expandManufactureWorld,manufactureSourceHash,mergeManufactureExtensions} from '../public/research-v2/forward/manufacture-extension-core.js';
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
const data=await bindRegisteredPack(raw,catalog,base);
const seeds=num('seeds',24,199),rounds=num('rounds',3,12),trials=num('trials',8,30),scanLimit=num('scan-limit',40,160);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const result={schema:MANUFACTURE_EXTENSION_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,
 manufactureSourceHash:await manufactureSourceHash(data),policy:'Fixed manufacture only; source-linked research, facilities and ingredients; exact recipe shortfall assumed as ordinary effort and immediately consumed; exact parent retained',
 budget:{seeds,rounds,trials,scanLimit},routes:[],attempts:[],actualGameCertified:false};
const traceOf=r=>r.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const seed of selectExtensionSeeds(base.routes,seeds)){
 try{
  const replay=replayOriginWitness(seed.steps,data,{requireCompatibleContext:true});
  if(!replay.ok||!eq(active(replay.world),seed.finalActive)||!eq([...replay.world.disabled].sort(),seed.finalDisabled)||!eq(traceOf(replay),seed.researchTrace))throw Error('Parent replay mismatch');
  const out=expandManufactureWorld(data,replay.world,seed.steps,covered,{rounds,trials,scanLimit});
  const receipt={parent:seed.candidateId,attempted:out.attempted,accepted:out.accepted,suffixSteps:out.suffix.length};
  if(!out.newIds.length){result.attempts.push({...receipt,status:'NO_NEW_DISCOVERY_IN_BUDGET'});continue;}
  const checked=replayResourceSuffix(data,replay.world,out.suffix,seed.steps),steps=[...seed.steps,...out.suffix],full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
  if(!checked.ok||!full.ok||!eq(active(full.world),active(out.world))||!eq(active(checked.world),active(full.world))||
    !eq([...full.world.disabled].sort(),[...out.world.disabled].sort())||!eq(full.world.items,checked.world.items)||full.world.funds!==checked.world.funds||full.world.funds!==out.world.funds)
    throw Error('Independent replay mismatch: '+(checked.reason||full.reason||'state'));
  const researchTrace=traceOf(full),novelty=[...new Set(researchTrace.filter(t=>t.index>=seed.steps.length).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
  if(!eq(novelty,out.newIds))throw Error('Novelty mismatch');
  const route={profileId:seed.profileId,name:seed.name+' · 확정 제조 표본 확장',candidateId:(await shaJSON({profile:seed.profileId,steps})).slice(0,20),
    originalResultHash:seed.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
    finalActive:active(full.world),finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
    parentCandidateId:seed.candidateId,parentRouteHash:seed.routeHash,prefixLength:seed.steps.length,newDiscoveries:novelty,
    completedTargets:out.completedTargets};
  route.routeHash=await registeredRouteHash(base.sourceHash,route);route.extensionHash=await extensionHash(baseHash,route);
  result.routes.push(route);for(const id of novelty)covered.add(id);
  result.attempts.push({...receipt,status:'PRODUCED',candidateId:route.candidateId,newDiscoveries:novelty.length});
  console.log('MANUFACTURE_EXTENDED '+seed.candidateId+' -> '+route.candidateId+' '+novelty.length+' new topics');
 }catch(e){result.attempts.push({parent:seed.candidateId,status:'REPLAY_OR_SOURCE_REJECTED',reason:e.message});}
}
const suffix=result.routes.flatMap(r=>r.steps.slice(r.prefixLength)),grants=suffix.filter(s=>s.resourceEvidence?.kind==='researchGrant'),
  funding=suffix.filter(s=>s.resourceEvidence?.kind==='manufactureFunds'),planner=makeManufacturePlanner(data);
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,
 totalDiscovered:covered.size,targetTopics:planner.targets.length,spawnIngredientTargets:planner.targets.filter(t=>t.spawnIngredient).length,
 completedTargets:[...new Set(result.routes.flatMap(r=>r.completedTargets))].length,manufactureActions:suffix.filter(s=>s.type==='manufacture').length,
 researchGrantActions:grants.length,grantUnits:grants.reduce((n,s)=>n+s.resourceEvidence.quantity,0),fundingActions:funding.length,
 assumedFunds:funding.reduce((n,s)=>n+s.funds,0),suffixSteps:suffix.length,seedsExamined:result.attempts.length,
 rejected:result.attempts.filter(a=>a.status==='REPLAY_OR_SOURCE_REJECTED').length};
await bindRegisteredPack(data,catalog,await mergeManufactureExtensions(base,result,data));
const output=option('out','build/research-forward/manufacture-expansions.json');
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result)+'\n');
console.log('FORWARD_MANUFACTURE_SUMMARY '+JSON.stringify(result.summary));
