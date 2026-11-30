// Produce the existing comparison table's pre-replayed rows in the cloud build.
// The source archive is never rewritten; row keys and original action hashes
// bind every replacement to its exact input. Only complete replay successes ship.
import {readFile,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const publicRoot=new URL('../public/',import.meta.url);
const page=new URL('soldiers/modern/',publicRoot);
globalThis.fetch=async input=>{
 const u=new URL(input instanceof Request?input.url:String(input),page);
 if(u.protocol!=='file:'||!u.pathname.startsWith(publicRoot.pathname))throw Error('Unsupported source URL '+u);
 try{return new Response(await readFile(fileURLToPath(u)),{status:200});}catch{return new Response(null,{status:404});}
};
const {loadRuntime}=await import('../public/db-runtime.js');
const {loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js');
const {loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
const {ledgers,loadCareerRows,loadExplorationRows,readResearchWitness,readCanonicalCareerActions}=await import('../public/branch-soldier-atlas-career-core.js');
const {loadHeroCareerRows}=await import('../public/soldiers/modern/hero-career-v171.js');
const {loadOvercapRows,loadOvercapSuccessorRows,loadOvercapEvidence}=await import('../public/branch-soldier-overcap-unified.js');
const {unifyCareerRows}=await import('../public/branch-soldier-unified-career-core.js');
const {tryNormalizedCareer,visibleCareerResult}=await import('../public/soldiers/modern/normalized-career-replay-v11.js');
const {prepareForwardData,repairLogicalResearchRoute,replayLogicalResearchRoute}=await import('../public/soldiers/modern/logical-research-route.js');
const modern=await loadRuntime('../../data/soldiers-modern-index.json');
const catalog=await (await fetch('../../data/soldier-source-catalog.json')).json();
const archive=await loadOriginRows(modern,catalog);
if(!modern.originRows?.length)throw Error('Origin source archive not connected: '+archive.errors.join('; '));
const registry=await loadBranchSoldierResults();
const metadata=modern.meta.source.metadataSha256;
if(registry.sourceMetadataSha256!==metadata)throw Error('Registry source mismatch');
const prepared={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
const errors=[...archive.errors],load=async(fn,label)=>{try{const x=await fn();errors.push(...(x.errors||[]));return x.rows||x;}catch(e){errors.push(label+': '+e.message);return [];}};
const final=await load(()=>loadCareerRows(modern,registry),'final');
const exploration=await load(()=>loadExplorationRows(modern,registry),'exploration');
const production=await load(()=>loadHeroCareerRows(modern),'production');
const overcap=await load(()=>loadOvercapRows(modern),'overcap');
const successor=await load(()=>loadOvercapSuccessorRows(modern),'successor');
const all=unifyCareerRows(final,[...exploration,...production,...overcap,...successor],archive.rows);
const names=new Map(modern.soldiers.map(x=>[x.id,x.koName||x.enName||x.id]));
const priority=r=>/OGRE|오우거/i.test(r.body+' '+names.get(r.body)+' '+r.origin)?0:r.originWitness?1:r.complete?2:3;
const eligible=all.filter(r=>r.hash&&!r.birthOnly&&!r.missing&&(r.originWitness||r.production||r.overcapEvidence||ledgers.some(s=>s.key===r.source)));
eligible.sort((a,b)=>priority(a)-priority(b)||a.key.localeCompare(b.key));
// Fingerprint the actual engine and its local static imports. A changed rule,
// replay implementation or policy invalidates prior successful projections.
const engineHash=createHash('sha256'),visited=new Set();
async function fingerprintModule(url){
 const u=new URL(url);u.search='';u.hash='';
 if(visited.has(u.href))return;visited.add(u.href);
 const source=await readFile(fileURLToPath(u),'utf8');
 engineHash.update(u.pathname.slice(publicRoot.pathname.length)+'\0'+source+'\0');
 const imports=[...source.matchAll(/\b(?:from\s*|import\s*\(\s*|import\s*)['"](\.[^'"]+)['"]/g)].map(m=>new URL(m[1],u)).filter(v=>v.pathname.startsWith(publicRoot.pathname)&&/\.(?:m?js|json)$/.test(v.pathname));
 for(const child of imports.sort((a,b)=>a.href.localeCompare(b.href)))await fingerprintModule(child);
}
await fingerprintModule(new URL('soldiers/modern/logical-research-route.js',publicRoot));
await fingerprintModule(new URL('soldiers/modern/normalized-career-replay-v11.js',publicRoot));
await fingerprintModule(new URL('branch-soldier-atlas-career-core.js',publicRoot));
engineHash.update(JSON.stringify({modern,catalog,policies:{flatRollPolicy:prepared.careerReplayPolicies?.flatRollPolicy,lifecyclePolicy:prepared.careerReplayPolicies?.lifecyclePolicy}}));
const fingerprint=engineHash.digest('hex'),schema='ATLAS_CAREER_NORMALIZED_V2';
const cache=new Map(),rows=Object.create(null),attempts=Object.create(null),carryover=Object.create(null);
const summary={eligible:eligible.length,attempted:0,replayed:0,repaired:0,unresolved:0,unavailable:0,projectionMismatch:0,ogreAttempted:0,ogreAccepted:0,reused:0,reusedFailures:0,revalidated:0,revalidationRejected:0,revalidationDeferred:0};
const match=(r,v)=>v&&r.hash===v.hash&&r.origin===v.origin&&r.body===v.body&&JSON.stringify(r.order)===JSON.stringify(v.order);
// Merge checkpoints from main and recent successful/partially published cloud
// artifacts. A carryover is only a candidate, even if its container's engine
// fingerprint is current. Never promote it without replay.
const prior={rows:Object.create(null),attempts:Object.create(null)},priorRanks=new Map();
const eligibleByKey=new Map(eligible.map(r=>[r.key,r]));
const inputPacks=[];
for(const file of [...new Set(process.argv.slice(3).filter(Boolean))]){
 try{
  const p=JSON.parse(gunzipSync(await readFile(resolve(file))));
  if(p.schema!==schema||p.sourceMetadataSha256!==metadata||JSON.stringify(p.sourceHashes)!==JSON.stringify(modern.meta.source.rules))continue;
  let candidates=0;
  for(const [collection,isAccepted] of [[p.rows,true],[p.carryover,false]]){
   for(const [key,v] of Object.entries(collection||{})){
    const r=eligibleByKey.get(key);
    if(!r||!match(r,v)||!Array.isArray(v.actions)||!Array.isArray(v.repairChanges)||!v.projection||!['replayed','repaired'].includes(v.kind))continue;
    const rank=isAccepted?(p.fingerprint===fingerprint?3:2):1;
    if(rank>(priorRanks.get(key)||0)){prior.rows[key]=v;priorRanks.set(key,rank);candidates++;}
   }
  }
  if(p.fingerprint===fingerprint)for(const [key,v] of Object.entries(p.attempts||{})){
   const r=eligibleByKey.get(key);
   if(r&&match(r,v)&&['unresolved','unavailable','projectionMismatch'].includes(v.kind)&&(v.tries||0)>(prior.attempts[key]?.tries||0))prior.attempts[key]=v;
  }
  inputPacks.push({source:p.sourceCommit||null,candidates});
 }catch(e){console.log('No reusable prior pack:',file,e.message);}
}
summary.priorPacks=inputPacks.length;
summary.priorCandidates=priorRanks.size;
console.log(JSON.stringify({priorPacks:inputPacks,priorCandidates:summary.priorCandidates}));
for(const r of eligible){
 const old=prior.rows[r.key],failure=prior.attempts[r.key];
 if(priorRanks.get(r.key)===3){
  rows[r.key]=old;summary.reused++;if(priority(r)===0)summary.ogreAccepted++;
 }else if(failure){
  attempts[r.key]=failure;summary.reusedFailures++;
 }
}
// Revalidate prior successes separately from the expensive repair budget.
const revalidationStart=Date.now(),maxRevalidateMs=Number(process.env.ATLAS_NORMALIZE_REVALIDATE_MS||90000);
const candidateFor=r=>{
 const v=prior.rows[r.key];
 return match(r,v)&&Array.isArray(v.actions)&&Array.isArray(v.repairChanges)&&['replayed','repaired'].includes(v.kind)?v:null;
};
for(const r of eligible){
 if(rows[r.key])continue;
 const old=candidateFor(r);if(!old)continue;
 if(Date.now()-revalidationStart>=maxRevalidateMs){
  carryover[r.key]=old;delete attempts[r.key];summary.revalidationDeferred++;continue;
 }
 try{
  const original=await input(r);
  const result=Array.isArray(original)?tryNormalizedCareer(old,r,original,prepared,{replay:replayLogicalResearchRoute,contextual:true}):null;
  if(result){
   rows[r.key]={...old,projection:result.careerProjection,actions:result.history.map(x=>x.step)};
   delete attempts[r.key];summary.revalidated++;if(priority(r)===0)summary.ogreAccepted++;continue;
  }
 }catch(e){if(errors.length<80)errors.push(r.key+': archived replay: '+e.message);}
 summary.revalidationRejected++;
}
const queue=[],pending=eligible.filter(r=>!rows[r.key]&&!carryover[r.key]);
const band=r=>priority(r)===0&&!attempts[r.key]?0:!attempts[r.key]?1:2;
for(const n of [0,1,2]){
 const groups=new Map();
 for(const r of pending.filter(r=>band(r)===n).sort((a,b)=>(attempts[a.key]?.tries||0)-(attempts[b.key]?.tries||0)||priority(a)-priority(b)||a.key.localeCompare(b.key))){
  if(!groups.has(r.origin))groups.set(r.origin,[]);groups.get(r.origin).push(r);
 }
 const bins=[...groups.values()];
 for(let i=0;bins.some(bin=>i<bin.length);i++)for(const bin of bins)if(bin[i])queue.push(bin[i]);
}
const maxRows=Number(process.env.ATLAS_NORMALIZE_MAX_ROWS||600),maxMs=Number(process.env.ATLAS_NORMALIZE_MAX_MS||180000);
const start=Date.now();
async function input(r){
 if(r.originWitness){const w=r.originWitness,hash=createHash('sha256').update(JSON.stringify({steps:w.steps,raw:w.raw,stats:w.stats,total:w.total,branches:w.branchChoices})).digest('hex');if(hash!==r.hash)throw Error('Origin witness hash mismatch');return w.steps;}
 if(r.production)return r.production.actions;
 if(r.overcapEvidence)return (await loadOvercapEvidence(modern,r)).actions;
 const src=ledgers.find(s=>s.key===r.source);if(!src)return null;
 const full=await readCanonicalCareerActions(registry,r,metadata);
 if(full){summary.recoveredOriginal=(summary.recoveredOriginal||0)+1;summary.originalBySource??={};summary.originalBySource[r.source]=(summary.originalBySource[r.source]||0)+1;return full;}
 if(!src.index)return null;
 if(!cache.has(src.index)){const res=await fetch(new URL('data/'+src.index+'.json.gz',publicRoot));if(!res.ok)throw Error('Index '+src.index+' unavailable');cache.set(src.index,await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json());}
 return readResearchWitness(cache.get(src.index),r,metadata).fullActions;
}
for(const r of queue){
 if(summary.attempted>=maxRows||Date.now()-start>=maxMs)break;
 summary.attempted++;if(priority(r)===0)summary.ogreAttempted++;
 const fail=(kind,reason)=>{summary[kind]++;attempts[r.key]={hash:r.hash,origin:r.origin,body:r.body,order:r.order,kind,tries:(attempts[r.key]?.tries||0)+1,reason:String(reason||kind).slice(0,500)};};
 try{
  const actions=await input(r);if(!Array.isArray(actions)){fail('unavailable','전체 행동 이력 없음');continue;}
  let result=null;
  const old=prior.rows[r.key];
  if(match(r,old)&&Array.isArray(old.actions)&&Array.isArray(old.repairChanges)){
   result=tryNormalizedCareer(old,r,actions,prepared,{replay:replayLogicalResearchRoute,contextual:true});
  }
  result??=visibleCareerResult(repairLogicalResearchRoute(actions,prepared,{contextual:true}),r);
  if(result.kind!=='conditional-replayed'){fail('unresolved',result.reason);continue;}
  const steps=result.history.map(x=>x.step),projection=result.careerProjection;
  const order=steps.filter(a=>a.type==='transform'&&a.soldier==='origin').map(a=>a.transform);
  if(!projection||projection.origin!==r.origin||projection.body!==r.body||JSON.stringify(order)!==JSON.stringify(r.order)){fail('projectionMismatch','출생처·병종·시술 순서 또는 능력치 재생 불일치');continue;}
  const repairChanges=result.repairChanges||[],kind=repairChanges.length?'repaired':'replayed';
  rows[r.key]={hash:r.hash,origin:r.origin,body:r.body,order,kind,projection,actions:steps,repairChanges};
  delete attempts[r.key];summary[kind]++;if(priority(r)===0)summary.ogreAccepted++;
 }catch(e){fail('unavailable',e.message);if(errors.length<80)errors.push(r.key+': '+e.message);}
 if(summary.attempted%25===0)console.log(JSON.stringify(summary));
}
summary.accepted=Object.keys(rows).length;
summary.failed=Object.keys(attempts).length;
summary.remaining=summary.eligible-summary.accepted-summary.failed;
summary.notNormalized=summary.eligible-summary.accepted;
summary.carryover=Object.keys(carryover).length;
summary.knownCandidates=summary.accepted+summary.carryover;
summary.ogreCarryover=eligible.filter(r=>priority(r)===0&&carryover[r.key]).length;
summary.ogreTotal=eligible.filter(r=>priority(r)===0).length;
const output=resolve(process.argv[2]||'public/data/soldier-career-normalized-v1.json.gz');
const pack={schema,fingerprint,sourceMetadataSha256:metadata,sourceHashes:modern.meta.source.rules,sourceCommit:process.env.GITHUB_SHA||null,summary,errors,rows,attempts,carryover};
await writeFile(output+'.tmp',gzipSync(JSON.stringify(pack),{level:6}));await rename(output+'.tmp',output);
console.log(JSON.stringify({output,summary,errors:errors.slice(0,10)}));
