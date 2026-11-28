// Produce a usable, source-bound route library from the existing v.o2 archive.
// Default: one representative from each resolved origin. The representative
// maximizes recorded research coverage, not stat score or global optimality.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {decodeOriginReport} from './origin-report-codec.mjs';
import {prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources,registeredCandidate,shaJSON,REGISTERED_SCHEMA} from '../public/research-v2/forward/registered-routes.js';
import {replayOriginWitness} from '../public/soldiers/modern/origin-witness.js';
const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz')));
const raw=read('public/data/soldiers-modern-index.json'),catalog=read('public/data/soldier-source-catalog.json');
const report=decodeOriginReport(fs.readFileSync('public/data/soldier-origin-candidates.json','utf8'));
if(report.kind!=='origin-provisional-witnesses'||!Array.isArray(report.records))throw Error('Invalid source archive');
const source={sourceVersion:report.sourceVersion,sourceHashes:report.sourceHashes,sourceHash:report.sourceHash,
  originRows:report.records.map(r=>r.sourceProof)};
const data=await bindOriginSources(prepareForwardData(raw,catalog),catalog,source);
const option=(name,fallback)=>process.argv.find(x=>x.startsWith('--'+name+'='))?.split('=').slice(1).join('=')||fallback;
const offset=Number(option('offset','0')),limit=Number(option('limit','72')),perOrigin=Number(option('per-origin','1'));
if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||
  !Number.isSafeInteger(perOrigin)||perOrigin<1||perOrigin>12)throw Error('Invalid producer batch');
const out=option('out','build/research-forward/registered-routes.json');
const resolved=report.records.filter(r=>r.candidates?.length).sort((a,b)=>a.profileId.localeCompare(b.profileId,'en'));
const selections=resolved.slice(offset,offset+limit);
const pack={schema:REGISTERED_SCHEMA,...source,policy:'registered witness, maximum recorded research coverage within each origin; not global optimum',
  batch:{offset,limit,perOrigin,availableOrigins:resolved.length,totalOrigins:report.records.length},routes:[],rejected:[],actualGameCertified:false};
for(const record of selections){
  const candidates=[...record.candidates].sort((a,b)=>(b.researchCount||0)-(a.researchCount||0)||a.steps.length-b.steps.length||a.id.localeCompare(b.id,'en'));
  let produced=0;
  for(const c of candidates){
    if(produced>=perOrigin)break;
    try{
      const route=await registeredCandidate(data,record,c);
      const replay=replayOriginWitness(route.steps,data,{requireCompatibleContext:true});
      if(!replay.ok)throw Error('replay: '+replay.reason);
      const researchTrace=replay.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({
        index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
      if(!researchTrace.length)throw Error('no research progression');
      route.researchTrace=researchTrace;
      route.finalActive=[...replay.world.researched].sort();
      route.finalDisabled=[...replay.world.disabled].sort();
      route.conditional=replay.conditional;
      route.routeHash=await shaJSON([source.sourceHash,route.profileId,route.candidateId,route.originalResultHash,route.steps]);
      pack.routes.push(route);produced++;
      console.log('PRODUCED '+route.profileId+' '+route.candidateId+' '+route.steps.length+' steps / '+route.finalActive.length+' active research');
    }catch(e){pack.rejected.push({profileId:record.profileId,candidateId:c.id,reason:e.message});}
  }
}
pack.summary={selectedOrigins:selections.length,producedOrigins:new Set(pack.routes.map(r=>r.profileId)).size,
  routes:pack.routes.length,rejected:pack.rejected.length,steps:pack.routes.reduce((n,r)=>n+r.steps.length,0),
  researchTransitions:pack.routes.reduce((n,r)=>n+r.researchTrace.length,0),
  distinctDiscovered:new Set(pack.routes.flatMap(r=>r.researchTrace.flatMap(t=>t.added))).size};
if(!pack.routes.length)throw Error('No route produced: '+JSON.stringify(pack.rejected.slice(0,5)));
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(pack)+'\n');
console.log('FORWARD_PRODUCTION_SUMMARY '+JSON.stringify(pack.summary));
