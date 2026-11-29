// Produce V6 source-linked routes from V3+V4, preserving both packs.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {bindRegisteredPack,buildRegisteredCoverage,registeredRouteHash,shaJSON} from '../public/research-v2/forward/registered-routes.js';
import {selectExtensionSeeds,baseRouteFingerprint,extensionHash,mergeForwardExtensions} from '../public/research-v2/forward/extension-core.js';
import {RESOURCE_EXTENSION_SCHEMA,expandResourceWorld,replayResourceSuffix,resourceSourceHash,mergeResourceExtensions} from '../public/research-v2/forward/resource-extension-core.js';
import {replayOriginWitness} from '../public/soldiers/modern/origin-witness.js';
const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz')));
const option=(name,fallback)=>process.argv.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3)||fallback;
const num=(name,def,max)=>{const n=Number(option(name,String(def)));if(!Number.isSafeInteger(n)||n<1||n>max)throw Error('Invalid '+name);return n;};
const dir='public/research-v2/forward/';
const base=await mergeForwardExtensions(read(dir+'registered-routes.json'),read(dir+'registered-expansions.json'));
const catalog=read('public/data/soldier-source-catalog.json');
const data=await bindRegisteredPack(prepareForwardData(read('public/data/soldiers-modern-index.json'),catalog),catalog,base);
const seeds=num('seeds',20,168),rounds=num('rounds',12,60),trials=num('trials',10,40),scanLimit=num('scan-limit',96,240);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const result={schema:RESOURCE_EXTENSION_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,
  resourceSourceHash:await resourceSourceHash(data),policy:'Fixed item awards from witnessed event occurrences with conservative cumulative cap; source-gated purchases/facilities and fixed manufacture; bridge-only paths reported separately',
  budget:{seeds,rounds,trials,scanLimit},routes:[],attempts:[],actualGameCertified:false};
const traceOf=r=>r.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort();
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const seed of selectExtensionSeeds(base.routes,seeds)){
  try{
    const replay=replayOriginWitness(seed.steps,data,{requireCompatibleContext:true});
    if(!replay.ok||!eq(active(replay.world),seed.finalActive)||!eq([...replay.world.disabled].sort(),seed.finalDisabled)||!eq(traceOf(replay),seed.researchTrace))throw Error('Parent replay mismatch');
    const out=expandResourceWorld(data,replay.world,seed.steps,covered,{rounds,trials,scanLimit});
    const receipt={parent:seed.candidateId,attempted:out.attempted,accepted:out.accepted,resourceTransactions:out.resourceTransactions,suffixSteps:out.suffix.length};
    if(!out.newIds.length){result.attempts.push({...receipt,status:'NO_NEW_DISCOVERY_IN_BUDGET'});continue;}
    const checked=replayResourceSuffix(data,replay.world,out.suffix,seed.steps);
    const steps=[...seed.steps,...out.suffix],full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
    if(!checked.ok||!full.ok||!eq(active(full.world),active(out.world))||!eq([...full.world.disabled].sort(),[...out.world.disabled].sort())||
      !eq(active(full.world),active(checked.world)))throw Error('Independent resource/full replay mismatch: '+(checked.reason||full.reason||'state'));
    const researchTrace=traceOf(full),novelty=[...new Set(researchTrace.filter(t=>t.index>=seed.steps.length).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
    if(!eq(novelty,out.newIds))throw Error('Novelty trace mismatch');
    const resourceMode=out.resourceTransactions?'RESOURCE_LINKED':'BRIDGE_ONLY';
    const route={resourceMode,profileId:seed.profileId,name:seed.name+(out.resourceTransactions?' · 자원 연결 확장':' · 일반 후속 확장'),candidateId:(await shaJSON({profile:seed.profileId,steps})).slice(0,20),
      originalResultHash:seed.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
      finalActive:active(full.world),finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
      parentCandidateId:seed.candidateId,parentRouteHash:seed.routeHash,prefixLength:seed.steps.length,newDiscoveries:novelty};
    route.routeHash=await registeredRouteHash(base.sourceHash,route);route.extensionHash=await extensionHash(baseHash,route);
    result.routes.push(route);for(const id of novelty)covered.add(id);
    result.attempts.push({...receipt,status:'PRODUCED',resourceMode,candidateId:route.candidateId,newDiscoveries:novelty.length});
    console.log(resourceMode+' '+seed.candidateId+' -> '+route.candidateId+' '+novelty.length+' discoveries');
  }catch(e){result.attempts.push({parent:seed.candidateId,status:'REPLAY_OR_SOURCE_REJECTED',reason:e.message});}
}
const suffix=result.routes.flatMap(r=>r.steps.slice(r.prefixLength));
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,totalDiscovered:covered.size,
  resourceRoutes:result.routes.filter(r=>r.resourceMode==='RESOURCE_LINKED').length,bridgeRoutes:result.routes.filter(r=>r.resourceMode==='BRIDGE_ONLY').length,
  resourceRouteDiscoveries:result.routes.filter(r=>r.resourceMode==='RESOURCE_LINKED').reduce((n,r)=>n+r.newDiscoveries.length,0),
  eventGrantActions:suffix.filter(s=>s.resourceEvidence?.kind==='eventGrant').length,eventGrantUnits:suffix.filter(s=>s.resourceEvidence?.kind==='eventGrant').reduce((n,s)=>n+s.resourceEvidence.quantity,0),
  suffixSteps:suffix.length,purchases:suffix.filter(s=>s.resourceEvidence?.kind==='purchase').length,
  facilities:suffix.filter(s=>s.resourceEvidence?.kind==='facility').length,manufactures:suffix.filter(s=>s.type==='manufacture').length,
  seedsExamined:result.attempts.length,rejected:result.attempts.filter(a=>a.status==='REPLAY_OR_SOURCE_REJECTED').length};
await bindRegisteredPack(data,catalog,await mergeResourceExtensions(base,result,data));
const output=option('out','build/research-forward/resource-expansions.json');
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result)+'\n');
console.log('FORWARD_RESOURCE_SUMMARY '+JSON.stringify(result.summary));
// A zero-result batch is preserved as a diagnostic, never described as a new route.
if(!result.routes.length)console.log('NO_NEW_DISCOVERY_IN_BOUNDED_LANE');
