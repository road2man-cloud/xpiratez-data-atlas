// Produce the existing comparison table's pre-replayed rows in the cloud build.
// The source archive is never rewritten; row keys and original action hashes
// bind every replacement to its exact input. Only complete replay successes ship.
import {readFile,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {readCareerArchiveBytes,writeCareerArchiveFile} from './normalized-career-archive-io.mjs';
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
const {tryNormalizedCareer,visibleCareerResult,acceptsCareerRepair}=await import('../public/soldiers/modern/normalized-career-replay-v11.js');
const {prepareForwardData,repairLogicalResearchRoute,replayLogicalResearchRoute,projectReplayedCareer}=await import('../public/soldiers/modern/logical-research-route.js');
const {newForwardSession}=await import('../public/research-v2/forward/forward-core.js');
const {completionEvidence}=await import('../public/soldiers/modern/research-completion-view-v6.js');
function completionFields(history){
 const evidence=completionEvidence(history);
 return {completionIds:evidence.rows.flatMap(row=>row.events.filter(e=>e.ordinal!==null).map(e=>e.id)),completionUncertain:evidence.uncertain};
}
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
engineHash.update(JSON.stringify({modern,catalog,effectiveAcquisitionInputs:{itemSupply:prepared.itemSupply,missionResearchSources:prepared.missionResearchSources,b35Residence:prepared.b35Residence??null,sourceItemIds:[...prepared.sourceItemIds].sort()},policies:{flatRollPolicy:prepared.careerReplayPolicies?.flatRollPolicy,lifecyclePolicy:prepared.careerReplayPolicies?.lifecyclePolicy}}));
const fingerprint=engineHash.digest('hex'),schema='ATLAS_CAREER_NORMALIZED_V2';
const cache=new Map(),rows=Object.create(null),attempts=Object.create(null),carryover=Object.create(null);
const summary={eligible:eligible.length,attempted:0,replayed:0,repaired:0,unresolved:0,unavailable:0,projectionMismatch:0,ogreAttempted:0,ogreAccepted:0,reused:0,reusedFailures:0,revalidated:0,revalidationRejected:0,revalidationDeferred:0};
// Exact-prefix reuse is a production acceleration, not a second research model.
// Every distinct action still goes through the same forward session. The
// sessions keep their complete chronological history (events, draws, context,
// item receipts and soldier lifecycle). A prefix is shared only by byte-equal
// serialized action sequences, never by a similar research set or final stats.
const prefixSessions=[];
const maxPrefixSessions=1;
summary.prefixReusedActions=0;summary.forwardAppends=0;summary.prefixHits=0;
function replayWithPrefix(actions,data,{contextual=true}={}){
 if(data!==prepared||!contextual||!Array.isArray(actions))return replayLogicalResearchRoute(actions,data,{contextual});
 const keys=actions.map(a=>JSON.stringify(a));
 let chosen=null,common=0;
 for(const entry of prefixSessions){
  let n=0;
  while(n<keys.length&&n<entry.keys.length&&keys[n]===entry.keys[n])n++;
  if(n>common){chosen=entry;common=n;}
 }
 if(chosen){
  prefixSessions.splice(prefixSessions.indexOf(chosen),1);
  while(chosen.keys.length>common){chosen.session.undo();chosen.keys.pop();}
  summary.prefixHits++;summary.prefixReusedActions+=common;
 }else{
  chosen={session:newForwardSession(data,{contextual:true}),keys:[]};
 }
 const s=chosen.session;
 let failedAt=null,reason=null;
 try{
  for(let j=common;j<actions.length;j++){
   summary.forwardAppends++;
   const result=s.append(actions[j]);
   if(!result.ok){failedAt=j+1;reason=result.reason;break;}
   chosen.keys.push(keys[j]);
  }
  if(failedAt===null&&s.current().pendingFree){failedAt=actions.length+1;reason='마지막 무료 연구 지급 미해결: '+s.current().pendingFree.source;}
  const result={kind:failedAt===null?'conditional-replayed':'unresolved',history:s.chronologicalHistory?.()||s.history(),failedAt,reason,careerProjection:failedAt===null?projectReplayedCareer(s.current(),data):null,actualGameCertified:false,finalAdmission:false};
  prefixSessions.push(chosen);
  while(prefixSessions.length>maxPrefixSessions)prefixSessions.shift();
  return result;
 }catch(e){
  // Never reuse a session after an exception. Fall back to a cold authoritative replay.
  return replayLogicalResearchRoute(actions,data,{contextual});
 }
}
const match=(r,v)=>v&&r.hash===v.hash&&r.origin===v.origin&&r.body===v.body&&JSON.stringify(r.order)===JSON.stringify(v.order);
// Recover completed output artifacts even when a concurrent source change
// prevented their commit. A different engine fingerprint is only a proposal.
const packs=[],archiveDigests=new Set(),archiveActions=new Map(),archiveRecords=new Map();
summary.duplicateArchiveFiles=0;summary.sharedArchiveActions=0;summary.sharedArchiveRecords=0;
// Keep every distinct action sequence and its original row identity. Prior
// cumulative artifacts often contain thousands of byte-equal rows. Sharing
// their immutable JSON objects avoids retaining a full heap copy per pack.
// Intern identical action objects across row identities during streamed
// decoding, not after an entire extra archive has been allocated. The
// original order, every distinct record and all alternate ledgers survive.
const actionObjects=new Map();
const maxSharedActionObjects=150000;
summary.sharedActionObjects=0;
function shareActionObject(action){
 if(!action||typeof action!=='object')return action;
 const key=JSON.stringify(action),old=actionObjects.get(key);
 if(old!==undefined){summary.sharedActionObjects++;return old;}
 if(actionObjects.size<maxSharedActionObjects)actionObjects.set(key,action);
 return action;
}
function shareArchiveRecord(section,key,record){
 if(section==='attempts'||!record||!Array.isArray(record.actions)||!Array.isArray(record.repairChanges))return record;
 record.actions=record.actions.map(shareActionObject);
 record.repairChanges=record.repairChanges.map(shareActionObject);
 const signature=JSON.stringify([record.actions,record.repairChanges]);
 const digest=createHash('sha256').update(signature).digest('hex');
 const candidates=archiveActions.get(key)||new Map(),shared=candidates.get(digest);
 if(shared&&JSON.stringify([shared.actions,shared.repairChanges])===signature){
  record.actions=shared.actions;record.repairChanges=shared.repairChanges;summary.sharedArchiveActions++;
 }else if(!shared){candidates.set(digest,record);archiveActions.set(key,candidates);}
 const recordJson=JSON.stringify(record),recordDigest=createHash('sha256').update(recordJson).digest('hex');
 const known=archiveRecords.get(key)||new Map(),old=known.get(recordDigest);
 if(old&&JSON.stringify(old)===recordJson){summary.sharedArchiveRecords++;return old;}
 if(!old){known.set(recordDigest,record);archiveRecords.set(key,known);}
 return record;
}
console.log(JSON.stringify({phase:'archive-import',heapMB:Math.round(process.memoryUsage().heapUsed/1048576)}));
for(const file of process.argv.slice(3))try{
 const bytes=await readFile(resolve(file)),digest=createHash('sha256').update(bytes).digest('hex');
 if(archiveDigests.has(digest)){summary.duplicateArchiveFiles++;continue;}
 const p=await readCareerArchiveBytes(bytes,{project:shareArchiveRecord});
 if(p.schema===schema&&p.sourceMetadataSha256===metadata&&JSON.stringify(p.sourceHashes)===JSON.stringify(modern.meta.source.rules)){
  packs.push(p);archiveDigests.add(digest);
 }
 console.log(JSON.stringify({phase:'archive-import-progress',packs:packs.length,heapMB:Math.round(process.memoryUsage().heapUsed/1048576),sharedActionObjects:summary.sharedActionObjects}));
}catch(e){console.log('No reusable prior pack:',file,e.message);}
// The immutable archive records retain references; the indices are temporary.
archiveActions.clear();archiveRecords.clear();actionObjects.clear();
const prior=packs[0]||null,currentPacks=packs.filter(p=>p.fingerprint===fingerprint);
summary.importedPacks=packs.length;
const validCandidate=(r,v)=>match(r,v)&&Array.isArray(v.actions)&&Array.isArray(v.repairChanges)&&v.projection&&['replayed','repaired'].includes(v.kind);
// Older V2 packs can contain successful action sequences but no completion
// index. Reuse those actions as candidates, not as completed index entries.
const hasCompletionFields=v=>Array.isArray(v?.completionIds)&&v.completionIds.every(id=>typeof id==='string'&&id.length>0)&&typeof v.completionUncertain==='boolean';
// A failed candidate from the first pack must not shadow a different
// sequence recovered from a successful or interrupted production run.
const candidateCache=new Map();
function candidatesFor(r){
 if(candidateCache.has(r.key))return candidateCache.get(r.key);
 const seen=new Set(),out=[];
 for(const p of [...currentPacks,...packs.filter(x=>x.fingerprint!==fingerprint)]){
  for(const v of [p.rows?.[r.key],p.carryover?.[r.key]]){
   if(!validCandidate(r,v))continue;
   const key=JSON.stringify([v.kind,v.actions,v.repairChanges]);
   if(seen.has(key))continue;seen.add(key);out.push(v);
  }
 }
 candidateCache.set(r.key,out);
 while(candidateCache.size>256)candidateCache.delete(candidateCache.keys().next().value);
 return out;
}
const candidateFor=r=>candidatesFor(r)[0]||null;
summary.archivedAlternativesTried=0;summary.archivedAlternativesAccepted=0;
function replayArchived(r,original,expired=()=>false){
 const candidates=candidatesFor(r);
 for(const [i,old] of candidates.entries()){
  if(expired())return {deferred:old};
  if(i)summary.archivedAlternativesTried++;
  const result=tryNormalizedCareer(old,r,original,prepared,{replay:replayWithPrefix,contextual:true});
  if(result){if(i)summary.archivedAlternativesAccepted++;return {old,result};}
 }
 return {};
}
for(const r of eligible){
 const old=currentPacks.map(p=>p.rows?.[r.key]).find(v=>validCandidate(r,v)&&hasCompletionFields(v));
 const failure=currentPacks.map(p=>p.attempts?.[r.key]).filter(v=>match(r,v)&&['unresolved','unavailable','projectionMismatch'].includes(v.kind)).sort((a,b)=>(b.tries||0)-(a.tries||0))[0];
 if(old){
  rows[r.key]=old;summary.reused++;if(priority(r)===0)summary.ogreAccepted++;
 }else if(failure){
  attempts[r.key]=failure;summary.reusedFailures++;
 }
}
// Revalidate prior successes separately from the expensive repair budget.
// A rejected archived witness is a real candidate for repair, not a fresh easy row.
console.log(JSON.stringify({phase:'archive-revalidation',packs:packs.length,heapMB:Math.round(process.memoryUsage().heapUsed/1048576)}));
const rejectedArchiveKeys=new Set();
const revalidationStart=Date.now(),maxRevalidateMs=Number(process.env.ATLAS_NORMALIZE_REVALIDATE_MS||90000);
for(const r of eligible){
 if(rows[r.key])continue;
 const old=candidateFor(r);if(!old)continue;
 if(Date.now()-revalidationStart>=maxRevalidateMs){
  carryover[r.key]=old;delete attempts[r.key];summary.revalidationDeferred++;continue;
 }
 try{
  const original=await input(r);
  const archived=Array.isArray(original)?replayArchived(r,original,()=>Date.now()-revalidationStart>=maxRevalidateMs):{};
  if(archived.deferred){carryover[r.key]=archived.deferred;delete attempts[r.key];summary.revalidationDeferred++;continue;}
  const result=archived.result;
 if(Array.isArray(original)&&!result)rejectedArchiveKeys.add(r.key);
  if(result){
   rows[r.key]={...archived.old,projection:result.careerProjection,actions:result.history.map(x=>x.step),...completionFields(result.history)};
   delete attempts[r.key];summary.revalidated++;if(priority(r)===0)summary.ogreAccepted++;continue;
  }
 }catch(e){if(errors.length<80)errors.push(r.key+': archived replay: '+e.message);}
 summary.revalidationRejected++;
}
// A deterministic research failure is not a fresh route on the same engine.
 // Retry it after a changed fingerprint; allow explicit retry for investigation.
 const retryFailed=process.env.ATLAS_NORMALIZE_RETRY_FAILED==='1';
 // Revisit each standard chronology failure once with a deeper search.
 // A standard-search failure is not proof of impossibility for any body.
 // The finite retry limit prevents exhausted searches starving fresh rows.
 const isChronologyFailure=a=>!!a&&['unresolved','projectionMismatch'].includes(a.kind);
 const boundedRetry=r=>{
  const a=attempts[r.key];
  if(!a||(a.tries||0)>=2)return false;
  return a.kind==='unavailable'||a.searchProfile!=='extended'&&isChronologyFailure(a);
 };
 const queue=[],pending=eligible.filter(r=>!rows[r.key]&&!carryover[r.key]&&(!attempts[r.key]||retryFailed||boundedRetry(r)));
 summary.sameEngineDeferred=eligible.length-Object.keys(rows).length-Object.keys(carryover).length-pending.length;
// Prioritize representatives that players actually compare, across every
// origin/final-body pair, rather than exhausting hundreds of Ogre variants.
// Recorded scores are scheduling hints only; published scores require replay.
const score=r=>Array.isArray(r.cap)?r.cap.reduce((n,x)=>n+(Number.isFinite(x)?x:0),0):0;
const pair=r=>JSON.stringify([r.origin,r.body]);
const covered=new Set(eligible.filter(r=>rows[r.key]).map(pair));
// Old-engine failures are not proof of impossibility. Reserve a repair
// lane for them rather than spending every batch on already-valid candidates.
const priorRepairKeys=new Set(pending.filter(r=>rejectedArchiveKeys.has(r.key)||packs.some(p=>{
 const a=p.attempts?.[r.key];return match(r,a)&&['unresolved','projectionMismatch'].includes(a.kind);
})).map(r=>r.key));
summary.archivedRepairCandidates=rejectedArchiveKeys.size;summary.priorRepairCandidates=priorRepairKeys.size;summary.priorRepairAttempted=0;summary.priorRepairAccepted=0;
const fresh=pending.filter(r=>!attempts[r.key]&&!priorRepairKeys.has(r.key)),retry=pending.filter(r=>attempts[r.key]&&!priorRepairKeys.has(r.key));
function grouped(list){
 const groups=new Map();
 for(const r of list){
  const k=pair(r);
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(r);
 }
 for(const bin of groups.values())bin.sort((a,b)=>Number(!!b.complete)-Number(!!a.complete)||score(b)-score(a)||a.key.localeCompare(b.key));
 const bins=[...groups.values()].sort((a,b)=>Number(covered.has(pair(a[0])))-Number(covered.has(pair(b[0])))||score(b[0])-score(a[0])||a[0].key.localeCompare(b[0].key));
 // Interleave small batches of related routes for exact prefix reuse while
 // preventing one very large origin from starving other final bodies.
 const out=[];
 for(let i=0;bins.some(bin=>i<bin.length);i+=2)for(const bin of bins)out.push(...bin.slice(i,i+2));
 return out;
}
const ogre=grouped(fresh.filter(r=>priority(r)===0)),other=grouped(fresh.filter(r=>priority(r)!==0));
const retryQueue=grouped(retry),repairQueue=grouped(pending.filter(r=>priorRepairKeys.has(r.key)&&priority(r)!==0));
const ogreRepairQueue=grouped(pending.filter(r=>priorRepairKeys.has(r.key)&&priority(r)===0));
summary.ogreRepairCandidates=ogreRepairQueue.length;summary.ogreRepairAttempted=0;summary.ogreRepairAccepted=0;
summary.extendedRepairAttempted=0;summary.extendedRepairAccepted=0;
summary.extendedOtherAttempted=0;summary.extendedOtherAccepted=0;
// A previously broken Ogre must receive actual repair time, not just
// compete in the broad historical-failure lane. Retain cross-body coverage.
let oi=0,ni=0,ri=0,pi=0,gi=0,cycle=0;
while(gi<ogreRepairQueue.length||pi<repairQueue.length||oi<ogre.length||ni<other.length||ri<retryQueue.length){
 if(gi<ogreRepairQueue.length)queue.push(ogreRepairQueue[gi++]);
 if(pi<repairQueue.length)queue.push(repairQueue[pi++]);
 if(oi<ogre.length)queue.push(ogre[oi++]);
 for(let n=0;n<2&&ni<other.length;n++)queue.push(other[ni++]);
 if(ri<retryQueue.length&&(++cycle%8===0||gi>=ogreRepairQueue.length&&pi>=repairQueue.length&&oi>=ogre.length&&ni>=other.length))queue.push(retryQueue[ri++]);
}
summary.initialCoveredPairs=covered.size;
summary.totalPairs=new Set(eligible.map(pair)).size;
const maxRows=Number(process.env.ATLAS_NORMALIZE_MAX_ROWS||600),maxMs=Number(process.env.ATLAS_NORMALIZE_MAX_MS||180000);
const start=Date.now();
console.log(JSON.stringify({phase:'career-production',queue:queue.length,heapMB:Math.round(process.memoryUsage().heapUsed/1048576)}));
async function input(r){
 if(r.originWitness){const w=r.originWitness,hash=createHash('sha256').update(JSON.stringify({steps:w.steps,raw:w.raw,stats:w.stats,total:w.total,branches:w.branchChoices})).digest('hex');if(hash!==r.hash)throw Error('Origin witness hash mismatch');return w.steps;}
 if(r.production)return r.production.actions;
 if(r.overcapEvidence)return (await loadOvercapEvidence(modern,r)).actions;
 const src=ledgers.find(s=>s.key===r.source);if(!src)return null;
 const full=await readCanonicalCareerActions(registry,r,metadata);
 if(full){summary.recoveredOriginal=(summary.recoveredOriginal||0)+1;summary.originalBySource??={};summary.originalBySource[r.source]=(summary.originalBySource[r.source]||0)+1;return full;}
 if(!src.index)return null;
 if(!cache.has(src.index)){cache.clear();const res=await fetch(new URL('data/'+src.index+'.json.gz',publicRoot));if(!res.ok)throw Error('Index '+src.index+' unavailable');cache.set(src.index,await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json());}
 return readResearchWitness(cache.get(src.index),r,metadata).fullActions;
}
// Keep successful cheap forward replays from being starved by the first
// expensive repair. Both lanes publish the same canonical record format.
// A failed direct scan is not a failed repair and is never counted as one.
summary.directScanned=0;summary.directAccepted=0;summary.directDeferred=0;summary.directAdmissionRejected=0;
const started=new Set(),directInputs=new Map(),directMisses=new Set();
function begin(r){
 if(started.has(r.key))return true;
 if(started.size>=maxRows)return false;
 started.add(r.key);return true;
}
function accept(r,result,original){
 result=visibleCareerResult(result,r,{original,rules:prepared.researchRules});
 if(result.kind!=='conditional-replayed')return false;
 const steps=result.history.map(x=>x.step),projection=result.careerProjection;
 const order=steps.filter(a=>a.type==='transform'&&a.soldier==='origin').map(a=>a.transform);
 if(!projection||projection.origin!==r.origin||projection.body!==r.body||JSON.stringify(order)!==JSON.stringify(r.order))return false;
 const repairChanges=result.repairChanges||[],kind=repairChanges.length?'repaired':'replayed';
 rows[r.key]={hash:r.hash,origin:r.origin,body:r.body,order,kind,projection,actions:steps,repairChanges,...completionFields(result.history)};
 delete attempts[r.key];summary[kind]++;if(priority(r)===0)summary.ogreAccepted++;
 if(priorRepairKeys.has(r.key)&&kind==='repaired'){summary.priorRepairAccepted++;if(priority(r)===0)summary.ogreRepairAccepted++;}
 return true;
}
function counted(r){summary.attempted++;if(priority(r)===0)summary.ogreAttempted++;}
const scanMs=Math.min(60000,Math.floor(maxMs/5)),scanRows=Math.floor(maxRows/2);
for(const r of queue){
 if(summary.directScanned>=scanRows||Date.now()-start>=scanMs)break;
 if(priorRepairKeys.has(r.key)||candidateFor(r)||attempts[r.key]||!begin(r))continue;
 summary.directScanned++;
 try{
  const actions=await input(r);if(!Array.isArray(actions))continue;
  const direct=replayWithPrefix(actions,prepared,{contextual:true});
  if(accept(r,direct,actions)){counted(r);summary.directAccepted++;continue;}
  if(direct.kind==='conditional-replayed')summary.directAdmissionRejected++;
  directMisses.add(r.key);
  // Cache only a small number of original ledgers, not large world snapshots.
  if(directInputs.size<32)directInputs.set(r.key,actions);
 }catch(e){if(errors.length<80)errors.push(r.key+': direct scan: '+e.message);}
}
// A failed direct scan has already identified a concrete broken chronology.
// Give these rows real repair time before untouched, likely-valid candidates.
// Prior Ogre failures retain the lead; do not count a scan miss as a repair.
// Interleave the real repair lanes with untouched rows. The former global
// repair-first partition could consume the entire batch on old failures,
// even though fresh Ogre rows or another final body had never been tried.
const brokenOgre=queue.filter(r=>priority(r)===0&&(priorRepairKeys.has(r.key)||directMisses.has(r.key)));
const brokenOther=queue.filter(r=>priority(r)!==0&&(priorRepairKeys.has(r.key)||directMisses.has(r.key)));
const untouchedOgre=queue.filter(r=>priority(r)===0&&!priorRepairKeys.has(r.key)&&!directMisses.has(r.key));
const untouchedOther=queue.filter(r=>priority(r)!==0&&!priorRepairKeys.has(r.key)&&!directMisses.has(r.key));
const repairOrder=[],lanes=[brokenOgre,brokenOther,untouchedOgre,untouchedOther],offsets=[0,0,0,0];
const schedule=[0,0,2,1,3];
while(lanes.some((lane,i)=>offsets[i]<lane.length)){
 for(const i of schedule)if(offsets[i]<lanes[i].length)repairOrder.push(lanes[i][offsets[i]++]);
}
summary.repairLaneSizes={brokenOgre:brokenOgre.length,brokenOther:brokenOther.length,untouchedOgre:untouchedOgre.length,untouchedOther:untouchedOther.length};
summary.directRepairCandidates=directMisses.size;summary.directRepairAttempted=0;summary.directRepairAccepted=0;
for(const r of repairOrder){
 if(Date.now()-start>=maxMs)break;
 if(rows[r.key])continue;
 if(!begin(r))continue;
 counted(r);if(directMisses.has(r.key))summary.directRepairAttempted++;
 if(priorRepairKeys.has(r.key)){summary.priorRepairAttempted++;if(priority(r)===0)summary.ogreRepairAttempted++;}
 let searchProfile='input';
 const fail=(kind,reason)=>{
  summary[kind]++;
  const previous=attempts[r.key];
  attempts[r.key]={hash:r.hash,origin:r.origin,body:r.body,order:r.order,kind,tries:(previous?.tries||0)+1,
   searchProfile:kind==='unavailable'&&previous?.searchProfile==='extended'?'extended':searchProfile,reason:String(reason||kind).slice(0,500)};
 };
 try{
  const actions=directInputs.get(r.key)??await input(r);directInputs.delete(r.key);
  if(!Array.isArray(actions)){fail('unavailable','전체 행동 이력 없음');continue;}
  let result=null;
  if(!rejectedArchiveKeys.has(r.key)&&candidateFor(r)){
   const archived=replayArchived(r,actions,()=>Date.now()-start>=maxMs);
   if(archived.deferred){carryover[r.key]=archived.deferred;delete attempts[r.key];break;}
   result=archived.result||null;
  }
  if(!result&&!directMisses.has(r.key)){
   const direct=replayWithPrefix(actions,prepared,{contextual:true});
   if(direct.kind==='conditional-replayed'){
    if(acceptsCareerRepair(direct,r,actions,prepared.researchRules))result=direct;
    else summary.directAdmissionRejected++;
   }
  }
  // Keep the earlier Ogre deep-search priority. Other bodies receive one
  // actual extended retry after a standard chronology failure.
  const previous=attempts[r.key],isOgre=priority(r)===0;
  const wantsExtended=!result&&priorRepairKeys.has(r.key)&&previous?.searchProfile!=='extended'&&(isOgre||isChronologyFailure(previous));
  const extended=wantsExtended&&maxMs-(Date.now()-start)>=45000;
  // Near the deadline, preserve escalation for the next production batch.
  if(wantsExtended&&isChronologyFailure(previous)&&!extended){
   summary.extendedRepairDeferred=(summary.extendedRepairDeferred||0)+1;
   summary.attempted--;if(isOgre)summary.ogreAttempted--;
   if(directMisses.has(r.key))summary.directRepairAttempted--;
   if(priorRepairKeys.has(r.key)){summary.priorRepairAttempted--;if(isOgre)summary.ogreRepairAttempted--;}
   continue;
  }
  if(!result){
   searchProfile=extended?'extended':'standard';
   if(extended){summary.extendedRepairAttempted++;if(!isOgre)summary.extendedOtherAttempted++;}
   // Do not keep a full unrelated forward snapshot chain alive during a deep repair.
   prefixSessions.length=0;
   result=repairLogicalResearchRoute(actions,prepared,{contextual:true,extended,acceptRepair:candidate=>acceptsCareerRepair(candidate,r,actions,prepared.researchRules)});
  }
  result=visibleCareerResult(result,r,{original:actions,rules:prepared.researchRules});
  if(result.kind!=='conditional-replayed'){fail('unresolved',[result.reason,result.repairReason].filter(Boolean).join(' · '));continue;}
  if(!accept(r,result,actions)){fail('projectionMismatch','출생처·병종·시술 순서 또는 능력치 재생 불일치');continue;}
  if(extended){summary.extendedRepairAccepted++;if(!isOgre)summary.extendedOtherAccepted++;}
  if(directMisses.has(r.key)&&rows[r.key]?.kind==='repaired')summary.directRepairAccepted++;
 }catch(e){fail('unavailable',e.message);if(errors.length<80)errors.push(r.key+': '+e.message);}
 if(summary.attempted%25===0)console.log(JSON.stringify(summary));
}
summary.directDeferred=Math.max(0,started.size-summary.attempted);
summary.accepted=Object.keys(rows).length;
summary.completionIndexed=Object.values(rows).filter(hasCompletionFields).length;
summary.completionUncertain=Object.values(rows).filter(v=>v.completionUncertain===true).length;
summary.coveredPairs=new Set(eligible.filter(r=>rows[r.key]).map(pair)).size;
summary.repairedTotal=Object.values(rows).filter(r=>r.kind==='repaired').length;
summary.replayedTotal=summary.accepted-summary.repairedTotal;
summary.failed=Object.keys(attempts).length;
summary.remaining=summary.eligible-summary.accepted-summary.failed;
summary.notNormalized=summary.eligible-summary.accepted;
summary.carryover=Object.keys(carryover).length;
summary.ogreTotal=eligible.filter(r=>priority(r)===0).length;
summary.knownCandidates=summary.accepted+summary.carryover;
summary.ogreCarryover=eligible.filter(r=>priority(r)===0&&carryover[r.key]).length;
summary.ogreFailed=eligible.filter(r=>priority(r)===0&&attempts[r.key]).length;
summary.ogreRemaining=summary.ogreTotal-summary.ogreAccepted-summary.ogreFailed;
summary.retryableRemaining=eligible.filter(r=>!rows[r.key]&&!carryover[r.key]&&boundedRetry(r)).length;
summary.ogreRetryableRemaining=eligible.filter(r=>priority(r)===0&&!rows[r.key]&&!carryover[r.key]&&boundedRetry(r)).length;
summary.unattempted=eligible.filter(r=>!rows[r.key]&&!attempts[r.key]&&!carryover[r.key]).length;
summary.ogreUnattempted=eligible.filter(r=>priority(r)===0&&!rows[r.key]&&!attempts[r.key]&&!carryover[r.key]).length;
const output=resolve(process.argv[2]||'public/data/soldier-career-normalized-v1.json.gz');
const pack={schema,fingerprint,sourceMetadataSha256:metadata,sourceHashes:modern.meta.source.rules,sourceCommit:process.env.ATLAS_PRODUCTION_SOURCE||process.env.GITHUB_SHA||null,summary,errors,rows,attempts,carryover};
await writeCareerArchiveFile(output+'.tmp',pack);await rename(output+'.tmp',output);
console.log(JSON.stringify({output,summary,errors:errors.slice(0,10)}));
