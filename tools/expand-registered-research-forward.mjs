// Expand the already-published registered routes with actual next actions.
// No new sample, facility, money or time assumption is introduced in this lane.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {bindRegisteredPack,buildRegisteredCoverage,registeredRouteHash,shaJSON} from '../public/research-v2/forward/registered-routes.js';
import {EXTENSION_SCHEMA,selectExtensionSeeds,expandRegisteredWorld,baseRouteFingerprint,extensionHash,mergeForwardExtensions} from '../public/research-v2/forward/extension-core.js';
import {replayOriginWitness} from '../public/soldiers/modern/origin-witness.js';
const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz')));
const option=(name,fallback)=>process.argv.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3)||fallback;
const num=(name,def,max)=>{const n=Number(option(name,String(def)));if(!Number.isSafeInteger(n)||n<1||n>max)throw Error('Invalid '+name);return n;};
const input=option('input','public/research-v2/forward/registered-routes.json');
const output=option('out','build/research-forward/registered-expansions.json');
const seeds=num('seeds',24,144),rounds=num('rounds',16,60),trials=num('trials',12,40);
const base=read(input),catalog=read('public/data/soldier-source-catalog.json');
const data=await bindRegisteredPack(prepareForwardData(read('public/data/soldiers-modern-index.json'),catalog),catalog,base);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const result={schema:EXTENSION_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,
  policy:'NO_NEW_RESOURCE_OR_MONTH_ASSUMPTIONS; preserve all seed active research; independent conditional campaigns',
  budget:{seeds,rounds,trials},routes:[],attempts:[],actualGameCertified:false};
const traceOf=replay=>replay.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({
  index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort();
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const seed of selectExtensionSeeds(base.routes,seeds)){
  try{
    const replay=replayOriginWitness(seed.steps,data,{requireCompatibleContext:true});
    if(!replay.ok||!equal(active(replay.world),seed.finalActive)||!equal([...replay.world.disabled].sort(),seed.finalDisabled)||
      !equal(traceOf(replay),seed.researchTrace))throw Error('Parent replay mismatch: '+(replay.reason||'state or trace'));
    const expanded=expandRegisteredWorld(data,replay.world,seed.steps,covered,{rounds,trials});
    const receipt={parent:seed.candidateId,attempted:expanded.attempted,accepted:expanded.accepted,suffixSteps:expanded.suffix.length};
    if(!expanded.newIds.length){result.attempts.push({...receipt,status:'NO_NEW_DISCOVERY_IN_BUDGET'});continue;}
    const steps=[...seed.steps,...expanded.suffix],full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
    if(!full.ok||!equal(active(full.world),active(expanded.world))||
      !equal([...full.world.disabled].sort(),[...expanded.world.disabled].sort()))throw Error('Extension replay mismatch: '+(full.reason||'state'));
    const researchTrace=traceOf(full);
    const novelty=[...new Set(researchTrace.filter(t=>t.index>=seed.steps.length).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
    if(!equal(novelty,expanded.newIds))throw Error('Discovery replay mismatch');
    const route={profileId:seed.profileId,name:seed.name+' · 후속 확장',candidateId:(await shaJSON({profile:seed.profileId,steps})).slice(0,20),
      originalResultHash:seed.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
      finalActive:active(full.world),finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
      parentCandidateId:seed.candidateId,parentRouteHash:seed.routeHash,prefixLength:seed.steps.length,newDiscoveries:novelty};
    route.routeHash=await registeredRouteHash(base.sourceHash,route);route.extensionHash=await extensionHash(baseHash,route);
    result.routes.push(route);for(const id of novelty)covered.add(id);
    result.attempts.push({...receipt,status:'PRODUCED',newDiscoveries:novelty.length,candidateId:route.candidateId});
    console.log('EXTENDED '+seed.candidateId+' -> '+route.candidateId+' '+expanded.suffix.length+' steps / '+novelty.length+' new research');
  }catch(error){result.attempts.push({parent:seed.candidateId,status:'REPLAY_OR_SOURCE_REJECTED',reason:error.message});}
}
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,
  newDiscoveries:covered.size-initial,totalDiscovered:covered.size,sourceResearchCount:Object.keys(data.researchRules).length,
  suffixSteps:result.routes.reduce((n,r)=>n+r.steps.length-r.prefixLength,0),seedsExamined:result.attempts.length,
  candidateTransactions:result.attempts.reduce((n,r)=>n+(r.attempted||0),0),
  rejected:result.attempts.filter(r=>r.status==='REPLAY_OR_SOURCE_REJECTED').length};
await bindRegisteredPack(data,catalog,await mergeForwardExtensions(base,result));
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result)+'\n');
console.log('FORWARD_EXTENSION_SUMMARY '+JSON.stringify(result.summary));
if(!result.routes.length){console.error('No productive continuation in this bounded lane');process.exitCode=2;}
