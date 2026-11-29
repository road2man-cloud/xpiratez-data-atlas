// Produce V8 routes, retaining all already published V3/V4/V6/V7 bytes.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {bindRegisteredPack,buildRegisteredCoverage,registeredRouteHash,shaJSON} from '../public/research-v2/forward/registered-routes.js';
import {selectExtensionSeeds,baseRouteFingerprint,extensionHash,mergeForwardExtensions} from '../public/research-v2/forward/extension-core.js';
import {mergeResourceExtensions,replayResourceSuffix} from '../public/research-v2/forward/resource-extension-core.js';
import {mergeEventExtensions} from '../public/research-v2/forward/event-extension-core.js';
import {bindResearchGrantIndex} from '../public/research-v2/forward/research-grant-core.js';
import {SPAWN_EXTENSION_SCHEMA,spawnTargets,expandSpawnWorld,spawnSourceHash,mergeSpawnExtensions} from '../public/research-v2/forward/spawn-extension-core.js';
import {replayOriginWitness} from '../public/soldiers/modern/origin-witness.js';
const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz')));
const option=(name,fallback)=>process.argv.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3)||fallback;
const num=(name,def,max)=>{const n=Number(option(name,String(def)));if(!Number.isSafeInteger(n)||n<1||n>max)throw Error('Invalid '+name);return n;};
const dir='public/research-v2/forward/',catalog=read('public/data/soldier-source-catalog.json');
const raw=bindResearchGrantIndex(prepareForwardData(read('public/data/soldiers-modern-index.json'),catalog),read('public/data/research-v2-index.json'));
let base=await mergeForwardExtensions(read(dir+'registered-routes.json'),read(dir+'registered-expansions.json'));
base=await mergeResourceExtensions(base,read(dir+'resource-expansions.json'),raw);
base=await mergeEventExtensions(base,read(dir+'event-expansions.json'),raw);
const data=await bindRegisteredPack(raw,catalog,base);
const seeds=num('seeds',24,198),rounds=num('rounds',4,12),trials=num('trials',10,30);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const result={schema:SPAWN_EXTENSION_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,
 spawnSourceHash:await spawnSourceHash(data),policy:'Fixed spawnedItem confirmed by research-v2 and itemSupply; direct lab completion only; conservative cumulative award caps; exact parent retained',
 budget:{seeds,rounds,trials},routes:[],attempts:[],actualGameCertified:false};
const traceOf=r=>r.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const seed of selectExtensionSeeds(base.routes,seeds)){
 try{
  const replay=replayOriginWitness(seed.steps,data,{requireCompatibleContext:true});
  if(!replay.ok||!eq(active(replay.world),seed.finalActive)||!eq([...replay.world.disabled].sort(),seed.finalDisabled)||!eq(traceOf(replay),seed.researchTrace))throw Error('Parent replay mismatch');
  const out=expandSpawnWorld(data,replay.world,seed.steps,covered,{rounds,trials});
  const receipt={parent:seed.candidateId,attempted:out.attempted,accepted:out.accepted,suffixSteps:out.suffix.length};
  if(!out.newIds.length){result.attempts.push({...receipt,status:'NO_NEW_DISCOVERY_IN_BUDGET'});continue;}
  const checked=replayResourceSuffix(data,replay.world,out.suffix,seed.steps),steps=[...seed.steps,...out.suffix],full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
  if(!checked.ok||!full.ok||!eq(active(full.world),active(out.world))||!eq(active(checked.world),active(full.world))||
    !eq([...full.world.disabled].sort(),[...out.world.disabled].sort())||!eq(full.world.items,checked.world.items))
    throw Error('Independent replay mismatch: '+(checked.reason||full.reason||'state'));
  const researchTrace=traceOf(full),novelty=[...new Set(researchTrace.filter(t=>t.index>=seed.steps.length).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
  if(!eq(novelty,out.newIds))throw Error('Novelty mismatch');
  const route={profileId:seed.profileId,name:seed.name+' · 연구 생성물 확장',candidateId:(await shaJSON({profile:seed.profileId,steps})).slice(0,20),
    originalResultHash:seed.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
    finalActive:active(full.world),finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
    parentCandidateId:seed.candidateId,parentRouteHash:seed.routeHash,prefixLength:seed.steps.length,newDiscoveries:novelty,
    completedTargets:out.completedTargets};
  route.routeHash=await registeredRouteHash(base.sourceHash,route);route.extensionHash=await extensionHash(baseHash,route);
  result.routes.push(route);for(const id of novelty)covered.add(id);
  result.attempts.push({...receipt,status:'PRODUCED',candidateId:route.candidateId,newDiscoveries:novelty.length});
  console.log('SPAWN_EXTENDED '+seed.candidateId+' -> '+route.candidateId+' '+novelty.length+' new topics');
 }catch(e){result.attempts.push({parent:seed.candidateId,status:'REPLAY_OR_SOURCE_REJECTED',reason:e.message});}
}
const suffix=result.routes.flatMap(r=>r.steps.slice(r.prefixLength)),grants=suffix.filter(s=>s.resourceEvidence?.kind==='researchGrant');
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,
 totalDiscovered:covered.size,fixedSourceItems:Object.keys(data.researchSpawnGrants).length,
 fixedSourceResearch:Object.values(data.researchSpawnGrants).flat().length,targetTopics:spawnTargets(data).length,
 completedTargets:[...new Set(result.routes.flatMap(r=>r.completedTargets))].length,grantActions:grants.length,grantUnits:grants.reduce((n,s)=>n+s.resourceEvidence.quantity,0),
 suffixSteps:suffix.length,seedsExamined:result.attempts.length,rejected:result.attempts.filter(a=>a.status==='REPLAY_OR_SOURCE_REJECTED').length};
await bindRegisteredPack(data,catalog,await mergeSpawnExtensions(base,result,data));
const output=option('out','build/research-forward/spawn-expansions.json');
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result)+'\n');
console.log('FORWARD_SPAWN_SUMMARY '+JSON.stringify(result.summary));
