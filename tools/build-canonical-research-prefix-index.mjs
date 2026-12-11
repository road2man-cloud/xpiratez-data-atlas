// Produce the existing canonical research seed pack from the shared forward
// replay. No independent availability model or inferred completion flags.
import {readFileSync,writeFileSync,renameSync,readdirSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {iterateCareerArchiveFile} from './normalized-career-archive-io.mjs';
import {createHash} from 'node:crypto';
import {canonicalSeedAttemptIdentity,migrateSeedAttemptState} from './canonical-seed-attempt-identity.mjs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {appendNativeResearch} from './oxce-native/bridge.mjs';
import {RESEARCH_SEED_PACK} from '../public/soldiers/modern/precomputed-research-seeds-v10.js';
import {newForwardSession,prepareForwardData,makeForwardIndex,forwardGrantCandidates} from '../public/research-v2/forward/forward-core.js';
import {pendingFreeOutcomes} from '../public/soldiers/modern/event-chronology.js';
import {indexedFiniteSupply,specimenPurchase} from '../public/soldiers/modern/specimen-supply.js';
import {reviewSeedSupply,upgradeSeedSupply} from '../public/soldiers/modern/seed-supply-upgrade.js';
import {researchMethodIndex,researchMethods} from '../public/research-methods-v173.js';
import {produceLogicalResearchRoute,replayLogicalResearchRoute,indexedResearchPrefixes,extendSeedStock} from '../public/soldiers/modern/logical-research-route.js';

// One shared capacity for every producer stage. This is a serialized JSON
// character budget, not the compressed transfer size or a research limit.
export const CANONICAL_RESEARCH_PACK_CHAR_BUDGET=4_000_000;
// Retry bounded searches on the same real campaign prefix at larger budgets.
const NATIVE_SEARCH_TIERS=[
 {limit:2400,depth:24,timeoutMs:3500},
 {limit:7200,depth:48,timeoutMs:8000},
 {limit:16000,depth:80,timeoutMs:16000}
];
export function nextNativeResearchTier(keys,key){
 if(keys.includes(key+':done'))return -1;
 if(keys.includes(key+':2'))return 2;
 if(keys.includes(key))return 1;
 return 0;
}
export function rememberNativeResearchAttempt(keys,key,tier,result){
 const retained=keys.filter(k=>k!==key&&!k.startsWith(key+':'));
 const retryable=result?.reason==='bounded-unresolved'||/ETIMEDOUT|timed?\s*out|timeout/i.test(result?.reason||'');
 // Successful prerequisites must remain callable from the same prefix.
 const completed=result?.ok?tier:retryable?tier+1:3;
 if(completed===1)retained.push(key);
 else if(completed===2)retained.push(key+':2');
 else if(completed>=3)retained.push(key+':done');
 return retained.slice(-12);
}

export function produceResearchPrefixIndex(pack,data,{newSession=newForwardSession,finite=indexedFiniteSupply,maxCandidates=3,maxActions=512}={}){
 if(pack?.schema!=='ATLAS_CANONICAL_RESEARCH_SEEDS_V10'||pack.sourceVersion!=='v.o2'||
    pack.sourceMetadataSha256!==data.meta?.source?.metadataSha256)throw Error('Canonical seed source mismatch');
 const rows=new Map(),sources=[],rules=data.researchRules;
 const add=(id,source,end,externalUnits)=>{
  if(id===source||id==='STR_UNAVAILABLE'||!rules[id])return;
  let list=rows.get(id);if(!list){list=[];rows.set(id,list);}
  if(!list.some(x=>x.source===source&&x.end===end))list.push({source,end,externalUnits});
 };
 // Adjacent ledgers are ordered by their exact serialized actions, not by
 // final research sets. Reuse only the common accepted chronological prefix.
 // The forward session retains the full world, reward indices and undo history.
 const entries=Object.entries(pack.rows||{}).filter(([,row])=>Array.isArray(row?.steps)).map(([source,row])=>({
  source,row,keys:row.steps.slice(0,maxActions).map(step=>JSON.stringify(step))
 }));
 entries.sort((a,b)=>{
  for(let i=0;i<Math.min(a.keys.length,b.keys.length);i++){
   if(a.keys[i]!==b.keys[i])return a.keys[i]<b.keys[i]?-1:1;
  }
  return a.keys.length-b.keys.length||a.source.localeCompare(b.source,'en');
 });
 const replayStats={appendCalls:0,reusedActions:0,sessions:0};
 let session=null,frames=[],acceptedKeys=[];
 for(const {source,row,keys} of entries){
  let common=0;
  if(session&&typeof session.undo==='function'){
   while(common<keys.length&&common<acceptedKeys.length&&keys[common]===acceptedKeys[common])common++;
   while(frames.length>common){session.undo();frames.pop();acceptedKeys.pop();}
  }else{
   session=newSession(data);replayStats.sessions++;frames=[];acceptedKeys=[];
  }
  replayStats.reusedActions+=common;
  let end=common,externalUnits=frames.at(-1)?.externalUnits||0,stopped=null;
  const pending=new Set(frames.at(-1)?.pending||[]);
  // Emit per-source references for reused actions too. Pending award state
  // is restored from the exact checkpoint, not inferred from final flags.
  for(let i=0;i<common;i++)for(const id of frames[i].observed)add(id,source,i+1,frames[i].externalUnits);
  for(let i=common;i<keys.length;i++){
   const step=row.steps[i];
   let extra=0;
   if(step.type==='externalInputs'){
    const inputs=Object.entries(step.items||{});
    if(inputs.some(([id,n])=>Number.isSafeInteger(n)&&n>0&&finite(data,id))){stopped='finite-external-input';break;}
    extra=inputs.reduce((sum,[,n])=>sum+(Number.isSafeInteger(n)&&n>0?n:0),0);
   }
   replayStats.appendCalls++;
   const result=session.append(step);
   if(!result.ok){stopped='forward-rejected';break;}
   end++;externalUnits+=extra;
   for(const id of [...(result.trace?.added||[]),...(result.trace?.reopened||[])])pending.add(id);
   const world=session.current(),observed=[];
   if(!world.pendingFree){
    for(const id of pending)if(world.researched.has(id)&&!world.disabled.has(id)){
     observed.push(id);add(id,source,end,externalUnits);
    }
    pending.clear();
   }
   frames.push({externalUnits,pending:[...pending],observed});
   acceptedKeys.push(keys[i]);
  }
  if(!stopped&&row.steps.length>maxActions)stopped='action-cap';
  if(!stopped&&session.current().pendingFree)stopped='pending-free';
  const world=session.current();
  const targetActive=!stopped&&world.researched.has(source)&&!world.disabled.has(source)&&!world.pendingFree;
  sources.push({source,actions:end,targetActive,...(stopped?{stopped}:{})});
 }
 sources.sort((a,b)=>a.source.localeCompare(b.source,'en'));
 const ranked=Object.fromEntries([...rows].sort(([a],[b])=>a.localeCompare(b,'en')).map(([id,list])=>{
  list.sort((a,b)=>a.externalUnits-b.externalUnits||a.end-b.end||a.source.localeCompare(b.source,'en'));
  // Keep diverse source routes instead of filling all slots with later
  // reactivations of the same topic in a single original ledger.
  const seen=new Set(),unique=list.filter(row=>{if(seen.has(row.source))return false;seen.add(row.source);return true;});
  return [id,unique.slice(0,maxCandidates)];
 }));
 return {schema:'ATLAS_RESEARCH_PREFIX_INDEX_V1',sourceVersion:pack.sourceVersion,
  sourceMetadataSha256:pack.sourceMetadataSha256,requiresCurrentReplay:true,
  method:'shared-forward-session',sourceRows:Object.keys(pack.rows||{}).length,sources,rows:ranked,replayStats};
}

// Bind native evidence to the exact full ledger and source metadata. A
// recovered or rewritten JS ledger is never implicitly a native witness.
const nativeLedgerHash=steps=>createHash('sha256').update(JSON.stringify(steps)).digest('hex');
const nativePin='f0134ef8065799c7723953d64b565f7832bfd782';
const isNativeLab=s=>['research','repeatResearch'].includes(s?.type);
function nativeSegmentMatches(steps,segment){
 const actions=steps.slice(segment.start,segment.end);
 return actions.length>0&&isNativeLab(actions[0])&&actions.every(x=>['research','repeatResearch','freeResearch','collectItemReward'].includes(x?.type))&&
  actions.filter(isNativeLab).length===segment.nativeActions;
}
function boundNativeEvidence(row,pack){
 const e=row?.nativeEvidence,steps=row?.steps;

 if(!(e&&Array.isArray(steps)&&e.engineCommit===nativePin&&
  e.actualGameCertified===false&&e.sourceMetadataSha256===pack.sourceMetadataSha256&&
  e.ledgerSha256===nativeLedgerHash(steps)&&Number.isSafeInteger(e.prefixActions)&&e.prefixActions>=0&&
  Number.isSafeInteger(e.nativeActions)&&e.nativeActions>0&&e.prefixActions+e.nativeActions<=steps.length))return false;
 if(e.scope==='native-lab-suffix')return nativeSegmentMatches(steps,{start:e.prefixActions,end:steps.length,nativeActions:e.nativeActions});
 if(e.scope!=='native-lab-segments'||!Array.isArray(e.segments)||!e.segments.length)return false;
 let end=0,total=0;
 for(const segment of e.segments){
  if(!Number.isSafeInteger(segment.start)||!Number.isSafeInteger(segment.end)||segment.start<end||
     segment.end<=segment.start||segment.end>steps.length||!Number.isSafeInteger(segment.nativeActions)||segment.nativeActions<1)return false;
  if(!nativeSegmentMatches(steps,segment))return false;
  end=segment.end;total+=segment.nativeActions;
 }
 return e.prefixActions===e.segments[0].start&&e.nativeActions===total;

}
function bindNativeCandidate(steps,route,pack){
 const candidate={steps,actions:steps.length};
 if(route.nativeEvidence){
  candidate.nativeEvidence={...route.nativeEvidence,sourceMetadataSha256:pack.sourceMetadataSha256,ledgerSha256:nativeLedgerHash(steps)};
  if(!boundNativeEvidence(candidate,pack))delete candidate.nativeEvidence;
 }
 return candidate;
}

// Complete original-engine segments can be reused only on an identical
// chronological prefix, including all preceding event and receipt actions.
// The union of overlapping witnesses represents coverage, not a new run.
function nativeSegments(row,pack){
 if(!boundNativeEvidence(row,pack))return [];
 const e=row.nativeEvidence;
 return e.scope==='native-lab-segments'?e.segments.map(x=>({...x})):[{
  start:e.prefixActions,end:row.steps.length,nativeActions:e.nativeActions,attempts:e.attempts||0,
  deliveryAssumptions:e.deliveryAssumptions||0,...(e.mode?{mode:e.mode}:{})
 }];
}
function unionNativeSegments(steps,segments){
 const sorted=segments.filter(s=>nativeSegmentMatches(steps,s)).map(s=>({...s})).sort((a,b)=>a.start-b.start||b.end-a.end);
 const result=[];
 for(const s of sorted){
  const last=result.at(-1);
  if(!last||s.start>=last.end){result.push(s);continue;}
  if(s.end<=last.end)continue;
  // Both overlapping ranges have independently executed evidence. Do not
  // sum attempts/assumptions or suggest that this was a single engine call.
  result[result.length-1]={start:last.start,end:s.end,nativeActions:steps.slice(last.start,s.end).filter(isNativeLab).length,mode:'combined-evidence'};
 }
 return result;
}
function enrichNativeRow(row,extra,pack){
 const old=nativeSegments(row,pack),segments=unionNativeSegments(row.steps,[...old,...extra]);
 const count=segments.reduce((n,s)=>n+s.nativeActions,0),before=old.reduce((n,s)=>n+s.nativeActions,0);
 if(count<=before)return null;
 const candidate={...row,...bindNativeCandidate(row.steps,{nativeEvidence:{engineCommit:nativePin,scope:'native-lab-segments',
  prefixActions:segments[0].start,nativeActions:count,segments,actualGameCertified:false}},pack)};
 return boundNativeEvidence(candidate,pack)?{candidate,gain:count-before}:null;
}
export function mergeIdenticalNativeLedgers(row,other,pack){
 if(!Array.isArray(row?.steps)||!Array.isArray(other?.steps)||nativeLedgerHash(row.steps)!==nativeLedgerHash(other.steps))return null;
 return enrichNativeRow(row,nativeSegments(other,pack),pack);
}
// Use the existing canonical action trie concept: exact step identities
// are the edges, complete engine sections are attached at their end node.
// No separate route database or inferred research state is introduced.
export function propagateNativeResearchPrefixes(pack,index,{maxPackChars=CANONICAL_RESEARCH_PACK_CHAR_BUDGET}={}){
 const stats={sources:0,enriched:0,newNativeActions:0};
 const valid=new Set((index.sources||[]).filter(x=>x.targetActive).map(x=>x.source));
 const rows={...pack.rows},root={children:new Map(),segments:[]};
 for(const id of valid){
  const row=rows[id],segments=nativeSegments(row,pack);
  if(!segments.length)continue;
  stats.sources++;
  const ends=new Map();
  for(const segment of segments){const list=ends.get(segment.end)||[];list.push(segment);ends.set(segment.end,list);}
  let node=root;
  for(let i=0;i<Math.max(...ends.keys());i++){
   const key=JSON.stringify(row.steps[i]);
   if(!node.children.has(key))node.children.set(key,{children:new Map(),segments:[]});
   node=node.children.get(key);
   if(ends.has(i+1))node.segments.push(...ends.get(i+1));
  }
 }
 if(!stats.sources)return {pack,stats};
 let chars=JSON.stringify(pack).length;
 const priority=new Set(pack.priorityTargets||[]);
 const queue=[...valid].sort((a,b)=>Number(b==='STR_OGRE_RECRUITMENT')-Number(a==='STR_OGRE_RECRUITMENT')||Number(priority.has(b))-Number(priority.has(a))||a.localeCompare(b,'en'));
 for(const id of queue){
  const row=rows[id];if(!Array.isArray(row?.steps))continue;
  let node=root;const inherited=[];
  for(const step of row.steps){
   node=node.children.get(JSON.stringify(step));if(!node)break;
   inherited.push(...node.segments);
  }
  if(!inherited.length)continue;
  const merged=enrichNativeRow(row,inherited,pack);
  if(!merged)continue;
  const delta=JSON.stringify(merged.candidate).length-JSON.stringify(row).length;
  if(chars+delta>maxPackChars&&delta>0)continue;
  rows[id]=merged.candidate;chars+=delta;stats.enriched++;stats.newNativeActions+=merged.gain;
 }
 return {pack:{...pack,rows},stats};
}

// Reproduce an already-covered canonical ledger's laboratory tail using
// the original OXCE research functions, rather than leaving all existing
// seeds permanently on the JS-only producer. Preserve the exact prefix
// (including event, acquisition and reward receipts); never inject state.
// Reproduce existing chronological research sections without changing their
// actions. Each section starts from the same forward-replayed campaign and
// uses the native frontier + completion functions, including selected free
// awards. Event, manufacture, acquisition and time steps remain conditional
// shared-session actions; never count them as native laboratory execution.
export function migrateExactNativeResearchSegments(pack,data,index,{
 binary=null,runNative=appendNativeResearch,newSession=newForwardSession,
 now=Date.now,maxMs=45000,maxTargets=24,maxTrials=48,maxActions=512,
 maxPackChars=CANONICAL_RESEARCH_PACK_CHAR_BUDGET
}={}){
 const stats={eligible:0,tried:0,executions:0,replaced:0,newNativeActions:0,rejected:0};
 if(!binary)return {pack,stats};
 const rows={...pack.rows},start=now(),expired=()=>now()-start>=maxMs;
 const lab=s=>['research','repeatResearch'].includes(s?.type);
 const valid=new Set((index.sources||[]).filter(x=>x.targetActive).map(x=>x.source));
 const priority=new Set(pack.priorityTargets||[]);
 const revision=createHash('sha256').update('native-exact-v1:'+pack.sourceMetadataSha256)
  .update(readFileSync(new URL('./oxce-native/research.cpp',import.meta.url)))
  .update(readFileSync(new URL('./oxce-native/bridge.mjs',import.meta.url)))
  .update(readFileSync(new URL('./oxce-native/savedgame-research.inc',import.meta.url)))
  .update(readFileSync(new URL('./oxce-native/geoscape-research.inc',import.meta.url))).digest('hex');
 const previous=pack.seedExpansion?.nativeExact;
 const attempts=previous?.revision===revision?{...previous.attempts}:{};
 const existingSegments=row=>nativeSegments(row,pack);
 const queue=[...valid].filter(id=>{
  const r=rows[id],steps=r?.steps;
  return Array.isArray(steps)&&steps.length<=maxActions&&steps.filter(lab).length>existingSegments(r).reduce((n,s)=>n+s.nativeActions,0)&&
   attempts[id]!==nativeLedgerHash(steps).slice(0,24);
 }).sort((a,b)=>Number(b==='STR_OGRE_RECRUITMENT')-Number(a==='STR_OGRE_RECRUITMENT')||
  Number(priority.has(b))-Number(priority.has(a))||rows[b].steps.length-rows[a].steps.length||a.localeCompare(b,'en'));
 stats.eligible=queue.length;
 let chars=JSON.stringify(pack).length;
 for(const id of queue){
  if(expired()||stats.tried>=maxTargets||stats.executions>=maxTrials)break;
  const old=rows[id],steps=old.steps,segments=existingSegments(old);
  const covered=i=>segments.some(s=>i>=s.start&&i<s.end);
  const before=segments.reduce((n,s)=>n+s.nativeActions,0);
  const session=newSession(data);
  let i=0,interrupted=false,invalid=false;
  stats.tried++;
  while(i<steps.length){
   if(expired()||stats.executions>=maxTrials){interrupted=true;break;}
   if(lab(steps[i])&&!covered(i)&&!session.current().pendingFree){
    // Consecutive complete lab actions, their immediate free award and
    // immediate indexed receipts. Exact comparison rejects any extra or
    // differently ordered receipt; delayed delivery remains outside.
    let end=i,trace=[];
    while(end<steps.length&&lab(steps[end])&&!covered(end)&&trace.length<64){
     const action=steps[end++];let bonus='';
     if(steps[end]?.type==='freeResearch'&&steps[end].source===action.id&&!covered(end))bonus=steps[end++].research;
     while(steps[end]?.type==='collectItemReward'&&steps[end].sourceType==='research'&&!covered(end))end++;
     trace.push({id:action.id,bonus});
    }
    if(trace.length){
     stats.executions++;
     const out=runNative(binary,null,data,session,{trace,expectedSteps:steps.slice(i,end),timeoutMs:Math.max(1,Math.min(3500,maxMs-(now()-start)))});
     if(out?.ok&&out.nativeEvidence?.prefixActions===i&&session.history().length===end){
      segments.push({start:i,end,nativeActions:out.nativeEvidence.nativeActions,attempts:out.nativeEvidence.attempts||0,
       deliveryAssumptions:out.nativeEvidence.deliveryAssumptions||0,mode:'exact-trace'});
      i=end;continue;
     }
     // A long segment may include an unsupported side effect. Salvage the
     // first complete lab rather than losing the entire native section.
     while(session.history().length>i)session.undo();
     if(trace.length>1&&!expired()&&stats.executions<maxTrials){
      let next=i+1;
      if(steps[next]?.type==='freeResearch'&&steps[next].source===steps[i].id&&!covered(next))next++;
      while(steps[next]?.type==='collectItemReward'&&steps[next].sourceType==='research'&&!covered(next))next++;
      stats.executions++;
      const one=runNative(binary,null,data,session,{trace:trace.slice(0,1),expectedSteps:steps.slice(i,next),timeoutMs:Math.max(1,Math.min(3500,maxMs-(now()-start)))});
      if(one?.ok&&one.nativeEvidence?.prefixActions===i&&session.history().length===next){
       segments.push({start:i,end:next,nativeActions:one.nativeEvidence.nativeActions,attempts:one.nativeEvidence.attempts||0,
        deliveryAssumptions:one.nativeEvidence.deliveryAssumptions||0,mode:'exact-trace'});
       i=next;continue;
      }
      while(session.history().length>i)session.undo();
     }
    }
   }
   if(!session.append(steps[i]).ok){invalid=true;break;}
   i++;
  }
  // The unchanged full ledger must still be accepted, even if the native
  // budget ended midway. Its exact existing prefix references stay valid.
  if(!invalid&&interrupted)for(;i<steps.length;i++)if(!session.append(steps[i]).ok){invalid=true;break;}
  const w=session.current();
  if(invalid||w.pendingFree||!w.researched.has(id)||w.disabled.has(id)){stats.rejected++;continue;}
  if(!interrupted)attempts[id]=nativeLedgerHash(steps).slice(0,24);
  segments.sort((a,b)=>a.start-b.start);
  const total=segments.reduce((n,s)=>n+s.nativeActions,0);
  if(total<=before)continue;
  const candidate=bindNativeCandidate(steps,{nativeEvidence:{engineCommit:nativePin,scope:'native-lab-segments',
   prefixActions:segments[0].start,nativeActions:total,segments,actualGameCertified:false}},pack);
  if(!boundNativeEvidence(candidate,pack)){stats.rejected++;continue;}
  const delta=JSON.stringify(candidate).length-JSON.stringify(old).length;
  if(chars+delta>maxPackChars&&delta>0)continue;
  rows[id]=candidate;chars+=delta;stats.replaced++;stats.newNativeActions+=total-before;
 }
 return {pack:{...pack,rows,seedExpansion:{...pack.seedExpansion,nativeExact:{revision,attempts}}},stats};
}

export function migrateNativeResearchSeeds(pack,data,index,{
 binary=null,runNative=appendNativeResearch,newSession=newForwardSession,replay=replayLogicalResearchRoute,
 finite=indexedFiniteSupply,now=Date.now,maxMs=30000,maxTargets=8,maxTrials=12,maxActions=512,
 maxPackChars=CANONICAL_RESEARCH_PACK_CHAR_BUDGET
}={}){
 const stats={eligible:0,tried:0,executions:0,replaced:0,rejected:0,retainedPrefixes:0,boundBefore:0,boundAfter:0};
 const rows={...pack.rows},valid=new Set((index.sources||[]).filter(x=>x.targetActive).map(x=>x.source));
 stats.boundBefore=[...valid].filter(id=>boundNativeEvidence(rows[id],pack)).length;
 stats.boundAfter=stats.boundBefore;
 if(!binary)return {pack,stats};
 const lab=s=>['research','repeatResearch','freeResearch'].includes(s?.type);
 const priority=new Set(pack.priorityTargets||[]);
 const queue=[...valid].filter(id=>Array.isArray(rows[id]?.steps)&&rows[id].steps.length<=maxActions&&
  rows[id].steps.some(lab)&&!boundNativeEvidence(rows[id],pack))
  .sort((a,b)=>Number(b==='STR_OGRE_RECRUITMENT')-Number(a==='STR_OGRE_RECRUITMENT')||
   Number(priority.has(b))-Number(priority.has(a))||a.localeCompare(b,'en'));
 stats.eligible=queue.length;
 if(!queue.length)return {pack,stats};
 const previous=pack.seedExpansion?.nativeMigrationNext;
 let offset=queue.indexOf(previous);
 if(offset<0)offset=0;
 const started=now(),expired=()=>now()-started>=maxMs;
 const units=steps=>steps.reduce((n,s)=>n+(s?.type==='externalInputs'?Object.values(s.items||{}).reduce((m,v)=>m+(Number.isSafeInteger(v)&&v>0?v:0),0):0),0);
 const refsBySource=new Map();
 for(const [topic,refs] of Object.entries(index.rows||{}))for(const ref of refs){
  const list=refsBySource.get(ref.source)||[];list.push({topic,externalUnits:ref.externalUnits});refsBySource.set(ref.source,list);
 }
 let chars=JSON.stringify(pack).length;
 let visited=0;
 for(;visited<queue.length&&stats.tried<maxTargets&&stats.executions<maxTrials&&!expired();visited++){
  const id=queue[(offset+visited)%queue.length],old=rows[id],steps=old.steps;
  stats.tried++;
  try{
   // Locate the first stable activation and the contiguous laboratory
   // segment preceding it. The late cut can rescue a long native search.
   const probe=newSession(data);
   let segmentStart=0,lastLab=-1,endsAt=-1;
   for(let i=0;i<steps.length;i++){
    if(expired())break;
    const before=probe.current();
    if(lab(steps[i])){
     if(!before.pendingFree&&steps[i].type!=='freeResearch')lastLab=i;
    }else if(!before.pendingFree){segmentStart=i+1;lastLab=-1;}
    if(!probe.append(steps[i]).ok)break;
    const w=probe.current();
    if(!w.pendingFree&&w.researched.has(id)&&!w.disabled.has(id)){endsAt=i+1;break;}
   }
   if(endsAt<0||lastLab<segmentStart){stats.rejected++;continue;}
   for(const cut of [...new Set([segmentStart,lastLab])]){
    if(expired()||stats.executions>=maxTrials)break;
    const prefix=steps.slice(0,cut),session=newSession(data);
    if(!prefix.every(step=>session.append(step).ok))continue;
    const w=session.current();if(w.pendingFree||w.researched.has(id)&&!w.disabled.has(id))continue;
    stats.executions++;
    const route=runNative(binary,id,data,session,{limit:4800,depth:32,timeoutMs:Math.max(1,Math.min(3500,maxMs-(now()-started)))});
    if(!route.ok||route.kind!=='conditional-replayed')continue;
    const next=route.history?.map(x=>x.step);
    if(!Array.isArray(next)||next.length<=cut||next.length>maxActions||
       !prefix.every((step,i)=>JSON.stringify(step)===JSON.stringify(next[i]))||
       units(next)>units(steps)||next.length>steps.length||
       next.some(step=>step?.type==='externalInputs'&&Object.entries(step.items||{}).some(([item,n])=>Number(n)>0&&finite(data,item))))continue;
    const candidate=bindNativeCandidate(next,route,pack);
    if(!boundNativeEvidence(candidate,pack)||candidate.nativeEvidence.prefixActions!==cut)continue;
    const checked=replay(next,data,{contextual:false});
    if(checked.kind!=='conditional-replayed'||!checked.activeResearch?.includes(id))continue;
    const delta=JSON.stringify(candidate).length-JSON.stringify(old).length;
    if(chars+delta>maxPackChars&&delta>0)continue;
    const replacement=produceResearchPrefixIndex({...pack,rows:{[id]:candidate}},data,{newSession,finite,maxActions});
    if(!replacement.sources[0]?.targetActive||
     (refsBySource.get(id)||[]).some(ref=>!(replacement.rows[ref.topic]||[]).some(n=>n.externalUnits<=ref.externalUnits))){
     stats.retainedPrefixes++;continue;
    }
    rows[id]=candidate;chars+=delta;stats.replaced++;break;
   }
  }catch(e){stats.rejected++;}
 }
 stats.boundAfter=stats.boundBefore+stats.replaced;
 const nextId=queue[(offset+visited)%queue.length];
 return {pack:{...pack,rows,seedExpansion:{...pack.seedExpansion,schema:'ATLAS_RESEARCH_SEED_EXPANSION_V1',nativeMigrationNext:nextId}},stats};
}

// A conditional prefix is not safe to graft onto an unrelated live state.
// Start a new campaign, replay every recorded action (including its declared
// external assumptions), then continue with the same planner. The caller
// still replays the complete result before publishing it to the canonical DB.
// Track exact attempted prefix identities rather than retrying the shortest
// prefix every time. A changed action sequence is a new candidate.
const blockerMethodCache=new WeakMap();
// Prefer actual failure hints, then source-declared acquisition gates.
// No reverse relation is treated as a completed research or a valid route.
function blockerPrefixCandidates(target,reason,pack,data,maxPrefixActions=512){
 const metadata=data.meta?.source?.metadataSha256,rules=data.researchRules;
 if(!metadata||pack.sourceMetadataSha256!==metadata||!rules)return [];
 let reverse=blockerMethodCache.get(rules);
 if(!reverse){reverse=researchMethodIndex(rules);blockerMethodCache.set(rules,reverse);}
 const known=id=>typeof id==='string'&&id!==target&&id!=='STR_UNAVAILABLE'&&Object.hasOwn(rules,id);
 const hints=[...new Set(String(reason||'').match(/STR_[A-Z0-9_]+/g)||[])].filter(known).slice(0,4);
 const declared=researchMethods(target,rules,reverse).flatMap(m=>m.requires||[]);
 const arr=x=>Array.isArray(x)?x:[];
 for(const routes of [data.eventResearchSources?.[target]||data.researchEventSources?.[target],data.missionResearchSources?.[target]])
  for(const route of arr(routes))for(const script of arr(route.scripts))declared.push(...arr(script.researchPositive));
 const hasWitness=id=>Array.isArray(pack.rows?.[id]?.steps)||Array.isArray(pack.prefixIndex?.rows?.[id])&&pack.prefixIndex.rows[id].length>0;
 // A blocked immediate prerequisite may itself have an indexed upstream
 // acquisition. Explore just one more source-backed level, not an unbounded
 // recursive ancestor set. Later replay is still mandatory.
 const direct=[...new Set(declared.filter(known))];
 const upstream=[...new Set([...hints,...direct].slice(0,16).flatMap(id=>researchMethods(id,rules,reverse).flatMap(m=>m.requires||[])))].filter(known);
 const ids=[...new Set([...hints,...direct,...upstream])].filter(hasWitness).slice(0,10);
 const result=[],seen=new Map();
 for(const id of ids){
  const rows=[...indexedResearchPrefixes(pack,id,metadata,{maxActions:maxPrefixActions,maxCandidates:3,maxTotalActions:1536}),pack.rows?.[id]].filter(Boolean);
  for(const row of rows){
   const steps=row.steps;
   if(!Array.isArray(steps)||!steps.length||steps.length>maxPrefixActions)continue;
   const key=createHash('sha256').update(JSON.stringify(steps)).digest('hex');
   const previous=seen.get(key);
   if(previous){if(!previous.ids.includes(id))previous.ids.push(id);continue;}
   const candidate={id,ids:[id],steps,key};
   seen.set(key,candidate);result.push(candidate);
  }
 }
 return result;
}

// Continue a single campaign through an indexed event/mission grant.
// Original C++ lab execution can unlock the script and/or continue after
// its award. The grant itself is the existing conditional browser replay,
// NOT native simulation of time, RNG, event scheduling or mission combat.
export function produceNativeGrantContinuation(target,data,session,runLab,{
 expired=()=>false,maxTrials=3,maxGates=2,maxActions=512
}={}){
 const start=session.history().length,arr=x=>Array.isArray(x)?x:[],active=id=>session.current().researched.has(id)&&!session.current().disabled.has(id);
 const rules=data.researchRules;
 let reverse=blockerMethodCache.get(rules);
 if(!reverse){reverse=researchMethodIndex(rules);blockerMethodCache.set(rules,reverse);}
 const nearby=[...new Set([target,...researchMethods(target,rules,reverse).flatMap(m=>arr(m.requires))])].filter(id=>rules[id]&&!active(id));
 const routes=[];
 for(const [kind,map] of [['event',data.eventResearchSources||data.researchEventSources],['mission',data.missionResearchSources]])
  for(const id of nearby)for(const source of arr(map?.[id]))for(const script of arr(source.scripts)){
   const sourceId=kind==='event'?source.event:source.deployment;
   if(!sourceId||!script.script||script.executionOdds===0||kind==='mission'&&source.reward!=='mission-success')continue;
   const missing=[...new Set(arr(script.researchPositive).filter(g=>!active(g)))];
   if(missing.length>maxGates||missing.includes(id)||arr(script.researchNegative).some(active))continue;
   routes.push({kind,id,sourceId,script,missing});
  }
 routes.sort((a,b)=>Number(b.id===target)-Number(a.id===target)||a.missing.length-b.missing.length||
  Number(a.kind==='mission')-Number(b.kind==='mission')||a.id.localeCompare(b.id,'en'));
 const ix=makeForwardIndex(data);
 let accepted=false,trials=0;
 const rollback=n=>{while(session.history().length>n)session.undo();};
 const room=()=>!expired()&&session.history().length<maxActions;
 try{
  for(const route of routes){
   if(trials>=maxTrials||!room())break;
   trials++;rollback(start);
   const segments=[];
   const lab=id=>{
    if(active(id))return true;
    if(!room())return false;
    const before=session.history().length,out=runLab(id,session),after=session.history().length,e=out?.nativeEvidence;
    if(!out?.ok||!e||e.engineCommit!==nativePin||e.prefixActions!==before||after<=before||!active(id))return false;
    segments.push({start:before,end:after,nativeActions:e.nativeActions,attempts:e.attempts||0,deliveryAssumptions:e.deliveryAssumptions||0});
    return true;
   };
   if(!route.missing.every(lab)||!room())continue;
   if(active(target)&&segments.length){
    accepted=true;
   }else{
    const grant=forwardGrantCandidates(ix,session.current(),{researchId:route.id}).find(c=>c.kind===route.kind&&c.script===route.script.script&&
     (route.kind==='event'?c.step.event:c.step.deployment)===route.sourceId);
    if(!grant)continue;
    const eventStart=session.history().length;
    if(!session.append(grant.step).ok)continue;
    let draws=0,failed=false;
    while(session.current().pendingFree){
     if(++draws>8||!room()){failed=true;break;}
     const w=session.current(),token=w.pendingFree;
     const outcomes=pendingFreeOutcomes(token,w).sort((a,b)=>Number(b.id===target)-Number(a.id===target)||
      Number(nearby.includes(b.id))-Number(nearby.includes(a.id)));
     const choice=outcomes[0];
     if(!choice||!session.append({type:'freeResearch',source:token.source,research:choice.id,assumeOutcome:choice.conditional}).ok){failed=true;break;}
    }
    if(failed)continue;
    if(!active(target)){
     // The existing receipt producer supplies exact source indices and
     // quantities; collecting rewards is an explicit delivery assumption.
     for(const receipt of (session.itemRewards?.()||[]).filter(x=>x.sourceIndex>=eventStart).slice(0,4)){
      if(!room()||!session.append(receipt.step).ok){failed=true;break;}
     }
     if(failed||!lab(target))continue;
    }
    accepted=segments.length>0&&active(target)&&!session.current().pendingFree&&session.history().length<=maxActions;
   }
   if(accepted)return {ok:true,kind:'conditional-replayed',history:session.chronologicalHistory?.()||session.history(),
    nativeEvidence:{engineCommit:nativePin,scope:'native-lab-segments',prefixActions:segments[0].start,
     nativeActions:segments.reduce((n,x)=>n+x.nativeActions,0),segments,
     grantReplay:'existing-conditional-forward-session',actualGameCertified:false}};
  }
  return null;
 }finally{if(!accepted)rollback(start);}
}

export function continueFromKnownBlocker(target,reason,pack,data,{
 produce=produceLogicalResearchRoute,newSession=newForwardSession,
 finite=indexedFiniteSupply,limits={},expired=()=>false,seen=new Set(),
 maxPrefixActions=512,maxTrials=2,onAttempt=()=>{},onProgress=()=>{}
}={}){
 let trials=0;
 for(const {ids,steps,key} of blockerPrefixCandidates(target,reason,pack,data,maxPrefixActions)){
   if(expired())return null;
   if(seen.has(key))continue;
   if(steps.some(step=>step?.type==='externalInputs'&&Object.entries(step.items||{}).some(([item,n])=>Number(n)>0&&finite(data,item)))){seen.add(key);continue;}
   try{
    const session=newSession(data);
    if(!steps.every(step=>session.append(step).ok)){seen.add(key);continue;}
    const w=session.current(),id=ids.find(id=>w.researched.has(id)&&!w.disabled.has(id));
    if(w.pendingFree||!id){seen.add(key);continue;}
    if(expired())return null;
    seen.add(key);trials++;onAttempt(id,steps.length,key);
    const route=produce(target,data,{...limits,seedPack:pack,newSession:()=>session,trustedForwardSession:true,
     maxAttempts:Math.min(limits.maxAttempts??700,350),maxVisits:Math.min(limits.maxVisits??2400,1200),maxChoiceRetries:1});
    const end=session.current();
    // Only accept a whole continuous history, not an incremental suffix.
    const history=route.history||[];
    const intact=history.length>=steps.length&&steps.every((step,i)=>JSON.stringify(history[i]?.step)===JSON.stringify(step));
    if(route.kind==='conditional-replayed'&&intact&&!end.pendingFree&&end.researched.has(target)&&!end.disabled.has(target))
     return {...route,blockerContinuation:{id,prefixActions:steps.length}};
    // Keep productive failed continuations as independent replay candidates.
    if(intact&&history.length>steps.length)onProgress(history);
    // Keep the batch bounded, but try a genuinely different campaign next.
    if(trials>=maxTrials)return null;
   }catch(e){seen.add(key);if(trials>=maxTrials)return null;continue;}
 }
 return null;
}

// Extend the canonical pack itself, not a parallel candidate database.
// Previously replayed prefixes already answer their target; spend fresh
// search on the missing targets. Preserve old source rows and never splice
// paths or promote a result from completion flags without replaying actions.
// A failed final goal can still contain newly acquired research. Retain an
// exact, settled prefix as a normal canonical seed for a DIFFERENT topic.
// Replay from the initial state, and stop at the first unsupported action.
export function salvageResearchProgress(history,data,{covered=new Set(),existing={},excluded=null,priority=new Set(),newSession=newForwardSession,finite=indexedFiniteSupply,maxActions=512,expired=()=>false}={}){
 if(!Array.isArray(history)||!history.length||expired())return null;
 const session=newSession(data),steps=[],observed=new Set(),pending=new Set();
 let best=null,units=0;
 for(const record of history.slice(0,maxActions)){
  if(expired())break;
  const step=record?.step;
  if(!step)break;
  const inputs=step.type==='externalInputs'?Object.entries(step.items||{}):[];
  if(inputs.some(([id,n])=>Number(n)>0&&finite(data,id)))break;
  const accepted=session.append(step);if(!accepted.ok)break;
  steps.push(step);
  units+=inputs.reduce((n,[,v])=>n+(Number.isSafeInteger(v)&&v>0?v:0),0);
  for(const id of [...(accepted.trace?.added||[]),...(accepted.trace?.reopened||[])])pending.add(id);
  const world=session.current();
  if(world.pendingFree)continue;
  const previous=observed.size;
  for(const id of pending)if(id!==excluded&&id!=='STR_UNAVAILABLE'&&Object.hasOwn(data.researchRules,id)&&!covered.has(id)&&world.researched.has(id)&&!world.disabled.has(id))observed.add(id);
  pending.clear();
  if(observed.size===previous)continue;
  const eligible=[...observed].filter(id=>!Object.hasOwn(existing,id)&&world.researched.has(id)&&!world.disabled.has(id));
  if(!eligible.length)continue;
  eligible.sort((a,b)=>Number(priority.has(b))-Number(priority.has(a))||a.localeCompare(b,'en'));
  const gain=observed.size,id=eligible[0];
  if(!best||gain>best.gain||gain===best.gain&&units<best.units)best={id,steps:steps.slice(),actions:steps.length,gain,units};
 }
 return best;
}

export function expandCanonicalResearchSeeds(pack,data,index,{
 produce=produceLogicalResearchRoute,replay=replayLogicalResearchRoute,
 finite=indexedFiniteSupply,newSession=newForwardSession,maxTargets=6,maxMs=45000,maxActions=512,
 maxPackChars=CANONICAL_RESEARCH_PACK_CHAR_BUDGET,now=Date.now,nativeBinary=null
}={}){
 const started=now();
 const identity=canonicalSeedAttemptIdentity(pack,data,'research',{maxTargets,maxMs,maxActions,maxPackChars,nativeEnabled:!!nativeBinary});
 const migration=migrateSeedAttemptState(pack.seedExpansion,'research',identity);
 pack={...pack,seedExpansion:migration.expansion};
 const rows={...pack.rows},attempts={...migration.attempts};
 // Native search has its own retry history. An exhausted historical JS
 // search does not exhaust a new engine or a new replayed campaign prefix.
 // This is scheduling metadata only, never completion evidence.
 const nativeRevision=nativeBinary?createHash('sha256').update('native-retry-v1:'+pack.sourceMetadataSha256)
  .update(readFileSync(new URL('./oxce-native/research.cpp',import.meta.url)))
  .update(readFileSync(new URL('./oxce-native/bridge.mjs',import.meta.url)))
  .update(readFileSync(new URL('./oxce-native/savedgame-research.inc',import.meta.url)))
  .update(readFileSync(new URL('./oxce-native/geoscape-research.inc',import.meta.url))).digest('hex'):null;
 const priorNativeSearch=pack.seedExpansion?.nativeSearch;
 const nativeAttempts=nativeRevision&&priorNativeSearch?.revision===nativeRevision?{...priorNativeSearch.attempts}:{};
 const attemptKeys=id=>Array.isArray(nativeAttempts[id])?nativeAttempts[id]:[];
 const nativeKey=steps=>nativeLedgerHash(steps).slice(0,24);
 const untried=(id,steps)=>nextNativeResearchTier(attemptKeys(id),nativeKey(steps))>=0;
 const priority=new Set((pack.attempts||[]).filter(x=>x.kind==='unresolved').map(x=>x.id));
 // Stored rows are not proof that the current engine still accepts them.
 // Repair an invalid existing direct seed only if no alternate prefix already
 // establishes that target. Retain the old row unless replacement replay succeeds.
 const sourceStates=new Map((index.sources||[]).map(x=>[x.source,x.targetActive]));
 const covered=new Set([...Object.keys(index.rows||{}),...[...sourceStates].filter(([,active])=>active).map(([id])=>id)]);
 // The loaded module is frozen at process startup. Feed each search a live
 // view of the same canonical pack, including recovered/imported rows.
 const liveIndex={...index,rows:{...index.rows}};
 const livePack={...pack,rows,prefixIndex:liveIndex};
 let liveRefs=0;
 function refreshLiveReferences(source,replacement){
  // Only a current forward replay may create references. Keep stable
  // checkpoints at the exact step where mandatory free awards have settled,
  // including research that a later action disables.
  for(const [topic,refs] of Object.entries(liveIndex.rows)){
   if(!refs.some(ref=>ref.source===source))continue;
   const retained=refs.filter(ref=>ref.source!==source);
   if(retained.length)liveIndex.rows[topic]=retained;
   else {delete liveIndex.rows[topic];if(!sourceStates.get(topic))covered.delete(topic);}
  }
  sourceStates.set(source,true);covered.add(source);
  for(const [topic,entries] of Object.entries(replacement.rows)){
   const refs=[...(liveIndex.rows[topic]||[]),...entries];
   refs.sort((a,b)=>a.externalUnits-b.externalUnits||a.end-b.end||a.source.localeCompare(b.source,'en'));
   const seen=new Set();
   liveIndex.rows[topic]=refs.filter(ref=>{if(seen.has(ref.source))return false;seen.add(ref.source);return true;}).slice(0,3);
   covered.add(topic);
   if(liveIndex.rows[topic].some(ref=>ref.source===source))liveRefs++;
  }
  liveIndex.sources=[...(liveIndex.sources||[]).filter(x=>x.source!==source),...replacement.sources];
  liveIndex.sourceRows=Object.keys(rows).length;
 }

 const missing=[...new Set(pack.targets||[])].filter(id=>typeof id==='string'&&
  id!=='STR_UNAVAILABLE'&&data.researchRules[id]&&(!rows[id]||sourceStates.get(id)===false)&&!index.rows[id]?.length);
 const searchTiers=[
  {maxAttempts:700,maxVisits:2400,maxChoiceRetries:2},
  {maxAttempts:1400,maxVisits:4800,maxChoiceRetries:3,maxDepth:48,maxMethods:30,maxDependencyOrders:20},
  {maxAttempts:2600,maxVisits:8500,maxChoiceRetries:4,maxDepth:60,maxMethods:40,maxDependencyOrders:32}
 ];
 // Reserve a lane for gameplay-critical goals, without starving the full DB.
 const priorityIds=new Set(pack.priorityTargets||[]),rank=(a,b)=>(attempts[a]?.tries||0)-(attempts[b]?.tries||0)||Number(priority.has(b))-Number(priority.has(a))||a.localeCompare(b,'en');
 const urgent=missing.filter(id=>priorityIds.has(id)).sort((a,b)=>Number(/OGRE/.test(b))-Number(/OGRE/.test(a))||rank(a,b));
 const general=missing.filter(id=>!priorityIds.has(id)).sort(rank),queue=[];
 const nativeRetry=nativeBinary?missing.filter(id=>(attempts[id]?.tries||0)>=3).sort((a,b)=>
  Number(b==='STR_OGRE_RECRUITMENT')-Number(a==='STR_OGRE_RECRUITMENT')||
  attemptKeys(a).length-attemptKeys(b).length||Number(priorityIds.has(b))-Number(priorityIds.has(a))||rank(a,b)):[];
 const queued=new Set(),enqueue=id=>{if(!queued.has(id)){queued.add(id);queue.push(id);}};
 for(let i=0,j=0,k=0;i<urgent.length||j<general.length||k<nativeRetry.length;){
  if(i<urgent.length)enqueue(urgent[i++]);
  if(k<nativeRetry.length)enqueue(nativeRetry[k++]);
  for(let n=0;n<3&&j<general.length;n++)enqueue(general[j++]);
 }
 let nativeTried=0,nativeAccepted=0,nativeGrantAccepted=0,nativeSalvaged=0,nativeRetried=0,nativeDuplicateSkipped=0;
 let nativeProgress=[];
 const nativeFailures={};
 const nativeBudget=64;
 const nativeTierCalls=[0,0,0];
 function tryNative(id,session){
  if(!nativeBinary||nativeTried>=nativeBudget||now()-started>=maxMs)return null;
  const prefix=session.history().map(row=>row.step),key=nativeKey(prefix),tier=nextNativeResearchTier(attemptKeys(id),key);
  if(tier<0){nativeDuplicateSkipped++;return null;}
  const budget=NATIVE_SEARCH_TIERS[tier];
  if(maxMs-(now()-started)<budget.timeoutMs)return null;
  nativeTried++;nativeTierCalls[tier]++;
  const result=appendNativeResearch(nativeBinary,id,data,session,budget);
  nativeAttempts[id]=rememberNativeResearchAttempt(attemptKeys(id),key,tier,result);
  const progress=result.ok?result:result.progress;
  if(progress?.nativeEvidence&&progress.newlyActive?.length&&nativeProgress.length<8)nativeProgress.push(progress);
  if(!result.ok){const reason=result.reason||'unknown';nativeFailures[reason]=(nativeFailures[reason]||0)+1;return null;}
  return result;
 }
 function nativeFromPrefix(id,hints){
  for(const {steps} of blockerPrefixCandidates(id,hints,livePack,data,maxActions).filter(x=>untried(id,x.steps)).slice(0,3)){
   if(nativeTried>=nativeBudget||now()-started>=maxMs)return null;
   if(steps.some(step=>step?.type==='externalInputs'&&Object.entries(step.items||{}).some(([item,n])=>Number(n)>0&&finite(data,item))))continue;
   const session=newSession(data);
   if(!steps.every(step=>session.append(step).ok))continue;
   const w=session.current();if(w.pendingFree||w.researched.has(id)&&!w.disabled.has(id))continue;
   const result=produceNativeGrantContinuation(id,data,session,tryNative,{expired:()=>nativeTried>=nativeBudget||now()-started>=maxMs,maxTrials:1,maxActions})||tryNative(id,session);if(result)return result;
  }
  return null;
 }
 let tried=0,added=0,skippedCovered=0,blockerTrials=0,blockerAccepted=0,retainedPrefixes=0,salvaged=0,chars=JSON.stringify(pack).length;
 // Preserve full native-replayed ledgers under an actual newly active
 // research. Never truncate a native witness or relabel the failed goal.
 function saveNativeIntermediate(excluded){
  for(const route of nativeProgress){
   const steps=route.history?.map(r=>r.step);
   if(!Array.isArray(steps)||!steps.length||steps.length>maxActions)continue;
   if(steps.some(step=>step.type==='externalInputs'&&Object.entries(step.items||{}).some(([item,n])=>Number(n)>0&&finite(data,item))))continue;
   const ids=route.newlyActive.filter(id=>id!==excluded&&id!=='STR_UNAVAILABLE'&&data.researchRules[id]&&!covered.has(id)&&!Object.hasOwn(rows,id));
   ids.sort((a,b)=>Number(priorityIds.has(b))-Number(priorityIds.has(a))||a.localeCompare(b,'en'));
   if(!ids.length)continue;
   const id=ids[0],candidate=bindNativeCandidate(steps,route,pack);
   if(!boundNativeEvidence(candidate,pack))continue;
   const delta=JSON.stringify([id,candidate]).length+2;
   if(chars+delta>maxPackChars)continue;
   const replacement=produceResearchPrefixIndex({...pack,rows:{[id]:candidate}},data,{newSession,finite,maxActions});
   if(!replacement.sources[0]?.targetActive)continue;
   rows[id]=candidate;chars+=delta;added++;salvaged++;nativeSalvaged++;
   refreshLiveReferences(id,replacement);
  }
  nativeProgress=[];
 }
 function saveIntermediate(histories,excluded){
  for(const history of histories){
   if(now()-started>=maxMs||chars>=maxPackChars)break;
   const saved=salvageResearchProgress(history,data,{covered,existing:rows,excluded,priority:priorityIds,newSession,finite,maxActions,expired:()=>now()-started>=maxMs});
   if(!saved)continue;
   const candidate={steps:saved.steps,actions:saved.actions};
   const delta=JSON.stringify([saved.id,candidate]).length+2;
   if(chars+delta>maxPackChars)continue;
   const replacement=produceResearchPrefixIndex({...pack,rows:{[saved.id]:candidate}},data,{newSession,finite,maxActions});
   if(!replacement.sources[0]?.targetActive)continue;
   rows[saved.id]=candidate;chars+=delta;added++;salvaged++;
   refreshLiveReferences(saved.id,replacement);
  }
 }
 for(const id of queue){
  if(tried>=maxTargets||now()-started>=maxMs)break;
  if(chars>=maxPackChars&&!Object.hasOwn(rows,id))continue;
  if(covered.has(id)){skippedCovered++;continue;}
  const prior=attempts[id]||{},priorTries=prior.tries||0;
  const triedPrefixes=new Set(Array.isArray(prior.triedPrefixes)?prior.triedPrefixes:[]);
  const reasons=[...new Set([prior.reason,...(Array.isArray(prior.blockerReasons)?prior.blockerReasons:[])].filter(x=>typeof x==='string'&&x))].slice(0,4);
  const hints=reasons.join(' / ');
  const prefixes=priorTries>=3?blockerPrefixCandidates(id,hints,livePack,data,maxActions):[];
  const novel=prefixes.some(x=>!triedPrefixes.has(x.key));
  const nativeNovel=!!(nativeBinary&&nativeTried<nativeBudget&&(untried(id,[])||prefixes.some(x=>untried(id,x.steps))));
  // A changed engine or a new prefix can retry a previously exhausted
  // target without repeatedly running the same cold JS search.
  if(priorTries>=3&&!novel&&!nativeNovel)continue;
  tried++;
  const nativeOnly=priorTries>=3&&!novel;
  const tries=priorTries+(nativeOnly?0:1);
  if(nativeOnly)nativeRetried++;
  const remember=(reason)=>({tries,kind:'unresolved',reason:String(reason||'bounded-search').slice(0,240),
   blockerReasons:[...new Set([String(reason||'bounded-search').slice(0,240),...reasons])].slice(0,4),
   triedPrefixes:[...triedPrefixes].slice(-48)});
  let result;
  nativeProgress=[];
  const progress=[];
  const rememberProgress=history=>{if(Array.isArray(history)&&history.length&&progress.length<6)progress.push(history);};
  try{
   const limits=searchTiers[Math.min(tries-1,searchTiers.length-1)];
   const seen=triedPrefixes,expired=()=>now()-started>=maxMs;
   const continueBlocker=(reason,maxTrials=2)=>continueFromKnownBlocker(id,reason,livePack,data,{
    produce,newSession,finite,limits,expired,seen,maxTrials,onAttempt:()=>blockerTrials++,onProgress:rememberProgress
   });
   // A failed target whose blocking research is already in the canonical
   // index gets a bounded continuation before another expensive cold search.
   let route=null;
   // Native production is first choice, with the old JS planner retained
   // for unsupported event/mission/specimen acquisition during migration.
   if(nativeBinary&&!expired()&&nativeTried<nativeBudget){
    route=nativeFromPrefix(id,hints)||produceNativeGrantContinuation(id,data,newSession(data),tryNative,{expired:()=>nativeTried>=nativeBudget||expired(),maxTrials:2,maxActions})||tryNative(id,newSession(data));
   }
   // Publish native progress before JS fallback so the same batch can reuse it.
   saveNativeIntermediate(id);
   if(!route&&nativeOnly){attempts[id]=remember(prior.reason);continue;}
   if(!route&&prior.kind==='unresolved')route=continueBlocker(hints);
   // Fresh targets can also reuse an existing source-declared gate; reserve
   // the main cold search budget by trying only one continuation first.
   if(!route&&!priorTries)route=continueBlocker('',1);
   if(!route&&priorTries>=3){attempts[id]=remember(prior.reason);saveIntermediate(progress,id);continue;}
   if(!route)route=produce(id,data,{...limits,seedPack:livePack});
   if(route.kind!=='conditional-replayed'){
    rememberProgress(route.history);
    if(!expired())route=continueBlocker(route.reason)||route;
   }

   const steps=route.history?.map(row=>row.step);
   if(route.kind!=='conditional-replayed'||!Array.isArray(steps)||!steps.length||steps.length>maxActions){
    attempts[id]=remember(route.reason);
    saveIntermediate([route.history,...progress],id);
    continue;
   }
   if(steps.some(step=>step.type==='externalInputs'&&Object.entries(step.items||{}).some(([item,n])=>Number(n)>0&&finite(data,item)))){
    attempts[id]=remember('finite-external-input');saveIntermediate([route.history,...progress],id);continue;
   }
   result=replay(steps,data,{contextual:false});
   if(result.kind!=='conditional-replayed'||!result.activeResearch?.includes(id)){
    attempts[id]=remember(result.reason||'target-not-active');saveIntermediate([result.history,route.history,...progress],id);continue;
   }
   // Keep action indices unchanged (receipts refer to their original prefix).
   const candidate=bindNativeCandidate(steps,route,pack);
   const bytes=JSON.stringify([id,candidate]).length-(rows[id]?JSON.stringify([id,rows[id]]).length:0);
   if(chars+bytes>maxPackChars&&bytes>0)continue;
   // Use the same index producer as the final publication. Replacing a
   // stale direct seed must retain every previously indexed prefix from it.
   const replacement=produceResearchPrefixIndex({...pack,rows:{[id]:candidate}},data,{newSession,finite,maxActions});
   if(!replacement.sources[0]?.targetActive){attempts[id]=remember('target-prefix-replay-rejected');saveIntermediate([route.history,...progress],id);continue;}
   const lost=Object.entries(liveIndex.rows).some(([topic,refs])=>refs.some(ref=>ref.source===id&&
    !(replacement.rows[topic]||[]).some(next=>next.externalUnits<=ref.externalUnits)));
   if(lost){retainedPrefixes++;attempts[id]=remember('replacement-would-lose-existing-prefix');saveIntermediate([route.history,...progress],id);continue;}
   chars+=bytes;rows[id]=candidate;added++;
   refreshLiveReferences(id,replacement);
   if(route.blockerContinuation)blockerAccepted++;
   if(boundNativeEvidence(candidate,pack)){nativeAccepted++;if(candidate.nativeEvidence.scope==='native-lab-segments')nativeGrantAccepted++;}
   attempts[id]={tries,kind:'replayable',actions:steps.length};
  }catch(e){attempts[id]=remember(e?.message||e);}
 }
 return {pack:{...pack,rows,seedExpansion:{...pack.seedExpansion,schema:'ATLAS_RESEARCH_SEED_EXPANSION_V1',attempts,...(nativeRevision?{nativeSearch:{revision:nativeRevision,attempts:nativeAttempts}}:{})}},tried,added,skippedCovered,liveRefs,blockerTrials,blockerAccepted,retainedPrefixes,salvaged,nativeTried,nativeAccepted,nativeGrantAccepted,nativeSalvaged,nativeRetried,nativeDuplicateSkipped,nativeTierCalls,nativeFailures,missing:missing.length};
}

// Import existing forward-producer results into the same canonical site pack.
// Rebuild each tree from its prelude; never join sibling campaign states.
// Bounded chronological tree traversal; resume by replaying only the required ancestors.
export function scanForwardTree(children,{maxDepth,resumeAt=0,expired,append,undo,observe,capture,initial,waiting}){
 const order=[],open=[],seen=new Set(),stack=(children.get(null)||[]).slice().reverse().map(node=>({node,depth:0}));
 // Stable preorder with subtree boundaries: a resumed scan can skip
 // completed subtrees without replaying them, but must replay its ancestors.
 while(stack.length&&maxDepth>0){
  const {node,depth}=stack.pop();
  if(seen.has(node.id))continue;seen.add(node.id);
  while(open.length>depth)order[open.pop()].end=order.length;
  open.push(order.length);order.push({node,end:0});
  if(depth+1<maxDepth){
   const xs=children.get(node.id)||[];
   for(let i=xs.length-1;i>=0;i--)stack.push({node:xs[i],depth:depth+1});
  }
 }
 while(open.length)order[open.pop()].end=order.length;
 const start=Number.isSafeInteger(resumeAt)&&resumeAt>=0&&resumeAt<=order.length?resumeAt:0;
 let next=start,paused=false,visited=0;
 if(start===0)capture(initial);
 function visit(i,prior,pending){
  const entry=order[i];
  if(paused||entry.end<=start)return;
  if(expired()){paused=true;return;}
  if(i>=start)visited++;
  const a=append(entry.node.step);
  // All descendants require this exact action; reject the subtree together.
  if(!a){next=Math.max(next,entry.end);return;}
  try{
   const observed=new Map(prior),wait=new Set(pending);observe(a,observed,wait);
   if(i>=start){
    if(observed.size>prior.size||a.trace?.reopened?.length)capture(observed);
    next=i+1;
   }
   for(let child=i+1;child<entry.end&&!paused;child=order[child].end)visit(child,observed,wait);
  }finally{undo();}
 }
 for(let i=0;i<order.length&&!paused;i=order[i].end)visit(i,initial,waiting);
 return {next,done:!paused,visited,total:order.length};
}

export function ingestGeneratedResearchRoutes(pack,data,generated,index,{
 newSession=newForwardSession,finite=indexedFiniteSupply,maxActions=512,maxRows=160,maxBytes=CANONICAL_RESEARCH_PACK_CHAR_BUDGET,
 maxMs=120000,now=Date.now,scanKey='generatedRoots'
}={}){
 const rows={...pack.rows},covered=new Set([...Object.keys(index.rows||{}),
  ...(index.sources||[]).filter(r=>r.targetActive).map(r=>r.source)]);
 const initial=covered.size,started=now(),candidates=[];
 const stats={packs:0,accepted:0,rejected:0,added:0,replaced:0,upgraded:0,newCoverage:0};
 const rules=data.researchRules,expired=()=>now()-started>=maxMs;
 // Reserve time to select and persist the paths already replayed. A large
 // tree scan must not consume the entire batch and discard every candidate.
 const scanMs=Math.max(0,maxMs-Math.min(15000,Math.floor(maxMs/5)));
 const scanExpired=()=>now()-started>=scanMs;
 // Keep the existing pack's usable prefixes when replacing a stale source.
 // A cheaper route to one topic must not erase another topic's only witness.
 const sourceRefs=new Map(),bestUnits=new Map(),written=new Set();
 const improveCost=(id,n)=>{if(Number.isFinite(n)&&n>=0&&n<(bestUnits.get(id)??Infinity))bestUnits.set(id,n);};
 for(const [topic,refs] of Object.entries(index.rows||{}))for(const ref of refs){
  const list=sourceRefs.get(ref.source)||[];list.push({topic,units:ref.externalUnits});sourceRefs.set(ref.source,list);
  improveCost(topic,ref.externalUnits);
 }
 const countInputs=step=>step?.type==='externalInputs'?Object.values(step.items||{}).reduce((n,v)=>n+(Number.isSafeInteger(v)&&v>0?v:0),0):0;
 for(const state of index.sources||[])if(state.targetActive&&Array.isArray(rows[state.source]?.steps))
  improveCost(state.source,rows[state.source].steps.reduce((n,a)=>n+countInputs(a),0));
 const nativeProtected=new Set((index.sources||[]).filter(x=>x.targetActive&&boundNativeEvidence(rows[x.source],pack)).map(x=>x.source));
 const useful=(id,units)=>!nativeProtected.has(id)&&(!covered.has(id)||Object.hasOwn(rows,id)&&units<(bestUnits.get(id)??Infinity));
 const preserves=(id,costs)=>!Object.hasOwn(rows,id)||(sourceRefs.get(id)||[]).every(ref=>costs.has(ref.topic)&&costs.get(ref.topic)<=ref.units);
 // Rotate bounded scans across batches, independently for generated and
 // career sources. The cursor is a scheduling hint, never replay evidence.
 const jobs=[];
 for(const [packIndex,g] of generated.entries()){
  if(!['XPZ_VO2_ROOT_FORWARD_V1','XPZ_VO2_ROOT_FORWARD_V2'].includes(g?.schema)||
   g.sourceVersion!=='v.o2'||JSON.stringify(g.sourceHashes)!==JSON.stringify(data.meta?.source?.rules)||
   !Array.isArray(g.roots))continue;
  for(const tree of g.roots)if(Array.isArray(tree?.nodes)&&tree.nodes.length)jobs.push({packIndex,tree});
 }
 const cursors={...pack.importedForwardScan?.cursors};
 const cursor=Number.isSafeInteger(cursors[scanKey])&&cursors[scanKey]>=0?cursors[scanKey]:0;
 const rootProgress={...pack.importedForwardScan?.rootProgress};
 const checkpoint=rootProgress[scanKey];delete rootProgress[scanKey];
 const offset=jobs.length?cursor%jobs.length:0,scannedPacks=new Set();
 let scannedRoots=0,completedRoots=0,scannedNodes=0,paused=false;
 for(let n=0;n<jobs.length;n++){
   if(scanExpired())break;
   const root=(offset+n)%jobs.length,{packIndex,tree}=jobs[root];
   const fingerprint=createHash('sha256').update(JSON.stringify([maxActions,tree.prelude||[],tree.nodes])).digest('hex');
   const resumeAt=checkpoint?.root===root&&checkpoint.fingerprint===fingerprint?checkpoint.nextNode:0;
   scannedRoots++;scannedPacks.add(packIndex);
   const session=newSession(data),path=[],children=new Map();
   let units=0;
   const itemUnits=step=>step?.type==='externalInputs'?Object.entries(step.items||{}):[];
   const countUnits=step=>itemUnits(step).reduce((n,[,v])=>n+(Number(v)>0?Number(v):0),0);
   function append(step){
    if(!step||path.length>=maxActions||itemUnits(step).some(([id,n])=>Number(n)>0&&finite(data,id)))return null;
    const a=session.append(step);if(!a.ok){stats.rejected++;return null;}
    stats.accepted++;path.push(step);units+=countUnits(step);return a;
   }
   function undo(){units-=countUnits(path.pop());session.undo();}
   function observe(a,observed,pending){
    for(const id of [...(a.trace?.added||[]),...(a.trace?.reopened||[])])pending.add(id);
    const w=session.current();
    if(!w.pendingFree){
     for(const id of pending)if(w.researched.has(id)&&!w.disabled.has(id)&&rules[id]&&id!=='STR_UNAVAILABLE'&&!observed.has(id))observed.set(id,units);
     pending.clear();
    }
   }
   function capture(observed){
    const w=session.current();if(w.pendingFree||!observed.size||!path.length)return;
    const live=[...observed.keys()].filter(id=>w.researched.has(id)&&!w.disabled.has(id)&&useful(id,units)&&preserves(id,observed));
    if(!live.length)return;
    const steps=path.slice(),candidate={steps,actions:steps.length};
    const size=JSON.stringify(candidate).length;
    candidates.push({steps,live,costs:new Map(observed),units,candidate,size});
   }
   const start=new Map(),waiting=new Set();let valid=true;
   for(const p of tree.prelude||[]){const a=append(p?.step||p);if(!a){valid=false;break;}observe(a,start,waiting);}
   if(!valid){completedRoots++;continue;}
   for(const node of tree.nodes){
    if(!Number.isSafeInteger(node.id)||node.parent!==null&&(!Number.isSafeInteger(node.parent)||node.parent>=node.id))continue;
    const list=children.get(node.parent)||[];list.push(node);children.set(node.parent,list);
   }
   const progress=scanForwardTree(children,{maxDepth:maxActions-path.length,resumeAt,expired:scanExpired,
    append,undo,observe,capture,initial:start,waiting});
   scannedNodes+=progress.visited;
   if(!progress.done){
    paused=true;rootProgress[scanKey]={root,fingerprint,nextNode:progress.next};
    break;
   }
   completedRoots++;
 }
 stats.packs=scannedPacks.size;
 stats.scannedRoots=scannedRoots;stats.completedRoots=completedRoots;stats.availableRoots=jobs.length;
 stats.scannedNodes=scannedNodes;stats.scanPaused=paused;stats.nextNode=rootProgress[scanKey]?.nextNode??0;
 stats.nextRoot=jobs.length?(offset+completedRoots)%jobs.length:0;
 // If the deadline hit before a root was entered, retain its existing
 // checkpoint rather than silently returning it to its first node.
 if(!scannedRoots&&checkpoint?.root===stats.nextRoot)rootProgress[scanKey]=checkpoint;
 cursors[scanKey]=stats.nextRoot;
 const importedForwardScan={schema:'ATLAS_FORWARD_IMPORT_SCAN_V1',cursors,rootProgress};
 let bytes=JSON.stringify({...pack,rows,importedForwardScan}).length;
 const oldSizes=new Map(Object.entries(rows).map(([id,row])=>[id,JSON.stringify(row).length]));
 while(stats.added+stats.replaced<maxRows&&(!expired()||stats.added+stats.replaced===0)){
  let best=null;
  for(const c of candidates){
   const gain=[...c.costs.keys()].reduce((n,id)=>n+Number(!covered.has(id)),0);
   for(const id of c.live){
    if(written.has(id)||!useful(id,c.units))continue;
    const candidate=c.candidate;
    const delta=oldSizes.has(id)?c.size-oldSizes.get(id):c.size+JSON.stringify(id).length+3;
    if(bytes+delta>maxBytes)continue;
    const upgrade=covered.has(id),saving=upgrade?(bestUnits.get(id)??0)-c.units:0;
    // New coverage takes priority; when no new topic is available, reuse
    // a produced route to reduce external specimen assumptions in-place.
    const rank=[Number(gain===0),c.units,-gain/Math.max(1,delta),-saving,c.steps.length];
    const better=!best||rank.some((v,i)=>v<best.rank[i]&&rank.slice(0,i).every((x,j)=>x===best.rank[j]));
    if(better)best={id,c,delta,candidate,upgrade,rank};
   }
  }
  if(!best)break;
  if(Object.hasOwn(rows,best.id))stats.replaced++;else stats.added++;
  if(best.upgrade)stats.upgraded++;
  rows[best.id]=best.candidate;written.add(best.id);bytes+=best.delta;
  for(const [id,n] of best.c.costs){covered.add(id);improveCost(id,n);}
  improveCost(best.id,best.c.units);
 }
 stats.newCoverage=covered.size-initial;
 return {pack:{...pack,rows,importedForwardScan},stats};
}


// Recover already-produced paths from earlier runs into the existing pack.
// Never trust an archived index, completion flag, or failed-attempt counter.
export function recoverCanonicalResearchSeeds(pack,data,archives,index,{
 replay=replayLogicalResearchRoute,finite=indexedFiniteSupply,newSession=newForwardSession,maxActions=512,
 maxRows=160,maxPackChars=CANONICAL_RESEARCH_PACK_CHAR_BUDGET
}={}){
 const rows={...pack.rows},valid=new Set((index.sources||[]).filter(s=>s.targetActive).map(s=>s.source));
 const seen=new Set(),written=new Set(),stats={archives:0,added:0,replaced:0,upgraded:0,rejected:0,retainedPrefixes:0,nativeRecovered:0,nativeMerged:0,nativeActionsMerged:0};
 let chars=JSON.stringify(pack).length;
 const units=steps=>steps.reduce((n,a)=>n+(a?.type==='externalInputs'?Object.values(a.items||{}).reduce((m,v)=>m+(Number.isSafeInteger(v)&&v>0?v:0),0):0),0);
 const refsBySource=new Map();
 for(const [topic,refs] of Object.entries(index.rows||{}))for(const ref of refs){
  const list=refsBySource.get(ref.source)||[];list.push({topic,externalUnits:ref.externalUnits});refsBySource.set(ref.source,list);
 }
 const acceptedArchives=archives.filter(archived=>archived?.schema===pack.schema&&archived.sourceVersion===pack.sourceVersion&&
  archived.sourceMetadataSha256===pack.sourceMetadataSha256&&archived.rows&&typeof archived.rows==='object');
 stats.archives=acceptedArchives.length;
 // Reconcile independent completed sections of the SAME current valid
 // ledger before considering path replacement. Archive ordering must not
 // erase native actions from another producer. Every merged row is still
 // backed by the already current-replayed unchanged ledger.
 const mergedIds=new Set();
 for(const archived of acceptedArchives)for(const [id,row] of Object.entries(archived.rows)){
  if(!valid.has(id)||!rows[id]||(!mergedIds.has(id)&&mergedIds.size>=maxRows))continue;
  const merged=mergeIdenticalNativeLedgers(rows[id],row,pack);
  if(!merged)continue;
  const delta=JSON.stringify(merged.candidate).length-JSON.stringify(rows[id]).length;
  if(chars+delta>maxPackChars&&delta>0)continue;
  rows[id]=merged.candidate;chars+=delta;mergedIds.add(id);stats.nativeActionsMerged+=merged.gain;
 }
 for(const id of mergedIds){written.add(id);stats.replaced++;stats.upgraded++;stats.nativeRecovered++;stats.nativeMerged++;}
 // Recover new and invalid targets before optional quality upgrades.
 // A different but replayable ledger is not a reason to overwrite a good one.
 for(const upgrades of [false,true])for(const archived of acceptedArchives){
  for(const [id,row] of Object.entries(archived.rows)){
   if(stats.added+stats.replaced>=maxRows)break;
   if(written.has(id)||valid.has(id)!==upgrades||id==='STR_UNAVAILABLE'||!Object.hasOwn(data.researchRules,id)||
      !Array.isArray(row?.steps)||!row.steps.length||row.steps.length>maxActions)continue;
   const steps=row.steps,previous=rows[id];
   const native=boundNativeEvidence(row,pack),priorNative=boundNativeEvidence(previous,pack);
   // A compacted non-priority row is already present as an exact prefix.
   // Do not restore an identical old ledger merely because its key vanished.
   if(!previous&&!native&&!(pack.priorityTargets||pack.targets||[]).includes(id)&&
      !(pack.attempts||[]).some(x=>x.id===id)&&!(pack.importedForwardCandidates?.targets||[]).includes(id)&&
      (index.rows?.[id]||[]).some(ref=>ref.end===steps.length&&
       JSON.stringify(rows[ref.source]?.steps?.slice(0,ref.end))===JSON.stringify(steps)))continue;
   const sameLedger=Array.isArray(previous?.steps)&&nativeLedgerHash(previous.steps)===nativeLedgerHash(steps);
   if(priorNative&&(!native||row.nativeEvidence.nativeActions<previous.nativeEvidence.nativeActions))continue;
   if(upgrades&&!(native&&!priorNative&&sameLedger)){
    if(!Array.isArray(previous?.steps))continue;
    const before=units(previous.steps),after=units(steps);
    if(after>before||after===before&&steps.length>=previous.steps.length)continue;
   }
   const key=JSON.stringify([id,steps]);if(seen.has(key))continue;seen.add(key);
   if(sameLedger&&!(native&&!priorNative))continue;
   if(steps.some(step=>step?.type==='externalInputs'&&Object.entries(step.items||{}).some(([item,n])=>Number(n)>0&&finite(data,item)))){stats.rejected++;continue;}
   const candidate={steps,actions:steps.length,...(native?{nativeEvidence:{...row.nativeEvidence}}:{})};
   const delta=JSON.stringify([id,candidate]).length-(Object.hasOwn(rows,id)?JSON.stringify([id,rows[id]]).length:0);
   if(chars+delta>maxPackChars)continue;
   try{
    const checked=replay(steps,data,{contextual:false});
    if(checked.kind!=='conditional-replayed'||!checked.activeResearch?.includes(id)){stats.rejected++;continue;}
    // Reconciliation uses current rules, including mandatory award windows.
    // Never drop another topic's accepted prefix in order to replace this
    // source, even if its previous final target was not active.
    const oldRefs=refsBySource.get(id)||[];
    if(oldRefs.length){
     const replacement=produceResearchPrefixIndex({...pack,rows:{[id]:candidate}},data,{newSession,finite,maxActions});
     if(!replacement.sources[0]?.targetActive||oldRefs.some(ref=>!(replacement.rows[ref.topic]||[]).some(next=>next.source===id&&next.externalUnits<=ref.externalUnits))){
      stats.retainedPrefixes++;continue;
     }
    }
    if(Object.hasOwn(rows,id))stats.replaced++;else stats.added++;
    if(upgrades)stats.upgraded++;
    if(native)stats.nativeRecovered++;
    rows[id]=candidate;valid.add(id);written.add(id);chars+=delta;
   }catch(e){stats.rejected++;}
  }
 }
 return {pack:{...pack,rows},stats};
}



 // Persist the same stock acquisition improvements that the research detail
 // can already produce on demand. Do not create an independent research DB.
export function upgradeCanonicalResearchSupply(pack,data,index,{
 produce=produceLogicalResearchRoute,replay=replayLogicalResearchRoute,upgrade=upgradeSeedSupply,
 newSession=newForwardSession,finite=indexedFiniteSupply,purchase=specimenPurchase,
 maxTargets=4,maxMs=25000,maxActions=512,maxPackChars=CANONICAL_RESEARCH_PACK_CHAR_BUDGET,now=Date.now
}={}){
 const start=now(),expired=()=>now()-start>=maxMs;
 const identity=canonicalSeedAttemptIdentity(pack,data,'supply',{maxTargets,maxMs,maxActions,maxPackChars});
 const migration=migrateSeedAttemptState(pack.seedExpansion,'supply',identity);
 pack={...pack,seedExpansion:migration.expansion};
 const rows={...pack.rows},attempts={...migration.attempts};
 const stats={eligible:0,tried:0,replaced:0,savedExternalUnits:0,prefixRejected:0};
 const valid=new Set((index.sources||[]).filter(x=>x.targetActive).map(x=>x.source));
 const coverage=new Set([...valid,...Object.keys(index.rows||{})]).size;
 const refsBySource=new Map();
 for(const [topic,refs] of Object.entries(index.rows||{}))for(const ref of refs){
  const list=refsBySource.get(ref.source)||[];list.push({topic,externalUnits:ref.externalUnits});refsBySource.set(ref.source,list);
 }
 const review=steps=>reviewSeedSupply(steps.map(step=>({step})),data,finite);
 const hash=steps=>createHash('sha256').update(JSON.stringify(steps)).digest('hex');
 const priority=new Set(pack.priorityTargets||[]);
 const queue=[];
 for(const id of valid){
  const row=rows[id],steps=row?.steps;
  if(!Array.isArray(steps)||!steps.length||steps.length>maxActions){delete attempts[id];continue;}
  // A JS-only supply rewrite would discard actual engine execution. Keep
  // the existing route until a native-backed replacement is available.
  if(boundNativeEvidence(row,pack))continue;
  const initial=review(steps);
  if(!initial.externalUnits){delete attempts[id];continue;}
  const key=hash(steps),previous=attempts[id];
  // A changed path or substantial new canonical coverage warrants another
  // supply search, but the same failed search must not starve other seeds.
  const tries=previous?.key===key&&coverage-(previous.coverage||0)<50?(previous.tries||0):0;
  if(tries>=2)continue;
  queue.push({id,steps,initial,key,tries});
 }
 for(const id of Object.keys(attempts))if(!valid.has(id))delete attempts[id];
 stats.eligible=queue.length;
 queue.sort((a,b)=>a.tries-b.tries||Number(/OGRE/.test(b.id))-Number(/OGRE/.test(a.id))||
  Number(priority.has(b.id))-Number(priority.has(a.id))||
  Number(b.initial.upgradeableUnits>0)-Number(a.initial.upgradeableUnits>0)||
  a.steps.length-b.steps.length||a.id.localeCompare(b.id,'en'));
 let chars=JSON.stringify(pack).length;
 for(const job of queue){
  if(stats.tried>=maxTargets||expired())break;
  const {id,steps,initial,key,tries}=job;stats.tried++;
  attempts[id]={key,tries:tries+1,coverage};
  const consider=route=>{
   if(route?.kind!=='conditional-replayed')return false;
   const next=route.history?.map(x=>x.step);
   if(!Array.isArray(next)||!next.length||next.length>maxActions)return false;
   const score=review(next);
   if(score.firstFiniteAt!==null||score.externalUnits>=initial.externalUnits)return false;
   const checked=replay(next,data,{contextual:false});
   if(checked.kind!=='conditional-replayed'||!checked.activeResearch?.includes(id))return false;
   const candidate={steps:next,actions:next.length};
   const delta=JSON.stringify(candidate).length-JSON.stringify(rows[id]).length;
   if(chars+delta>maxPackChars)return false;
   // Rebuild real prefix checkpoints, including closed topics and awards.
   // A cheaper target route cannot delete another research's saved witness.
   const oldRefs=refsBySource.get(id)||[];
   if(oldRefs.length){
    const indexed=produceResearchPrefixIndex({...pack,rows:{[id]:candidate}},data,{newSession,finite,maxActions});
    if(!indexed.sources[0]?.targetActive||oldRefs.some(ref=>!(indexed.rows[ref.topic]||[]).some(next=>next.source===id&&next.externalUnits<=ref.externalUnits))){
     stats.prefixRejected++;return false;
    }
   }
   rows[id]=candidate;chars+=delta;delete attempts[id];stats.replaced++;
   stats.savedExternalUnits+=initial.externalUnits-score.externalUnits;
   return true;
  };
  // First try to preserve the exact original sequence and reward receipts.
  if(initial.upgradeableUnits)try{
   const route=upgrade(steps,data,id,newSession,purchase,finite,{
    maxCanonicalCalls:2,acquireStock:(session,item,count,hints)=>expired()?null:extendSeedStock(session,data,item,count,hints)
   });
   if(consider(route))continue;
  }catch(e){/* optional supply rewrite; retain the original path */}
  if(expired())continue;
  // A clean alternate campaign may be necessary when the old chronology
  // cannot acquire a specimen without prematurely completing a later step.
  try{
   const route=produce(id,data,{seedPack:{...pack,prefixIndex:index},requireAcquiredSpecimens:true,maxExternalUnits:0,
    maxAttempts:350,maxVisits:1200,maxChoiceRetries:2});
   if(consider(route))continue;
   if(!expired()&&initial.externalUnits>1)consider(produce(id,data,{seedPack:{...pack,prefixIndex:index},
    maxExternalUnits:initial.externalUnits-1,maxAttempts:200,maxVisits:700,maxChoiceRetries:1}));
  }catch(e){/* preserve the accepted old route */}
 }
 return {pack:{...pack,rows,seedExpansion:{...pack.seedExpansion,schema:'ATLAS_RESEARCH_SEED_EXPANSION_V1',supplyAttempts:attempts}},stats};
}



 // Exact action prefixes only: retain priority/native witnesses, then
 // require the same or better best route score for every old covered topic.
export function compactCanonicalResearchPack(pack,data,index,{
 newSession=newForwardSession,finite=indexedFiniteSupply,maxActions=512
}={}){
 const rows={...pack.rows},stats={removed:0,savedChars:0,retained:0};
 const protectedIds=new Set([...(pack.priorityTargets||pack.targets||[]),
  ...(pack.attempts||[]).map(x=>x.id),...(pack.importedForwardCandidates?.targets||[])]);
 const valid=new Map((index.sources||[]).filter(x=>x.targetActive).map(x=>[x.source,x.actions]));
 const entries=Object.entries(rows).filter(([id,row])=>Array.isArray(row?.steps)&&row.steps.length>0&&
  row.steps.length<=maxActions&&valid.get(id)===row.steps.length).map(([id,row])=>({id,row,keys:row.steps.map(s=>JSON.stringify(s))}));
 entries.sort((a,b)=>{
  for(let i=0;i<Math.min(a.keys.length,b.keys.length);i++){
   if(a.keys[i]!==b.keys[i])return a.keys[i]<b.keys[i]?-1:1;
  }
  return a.keys.length-b.keys.length||a.id.localeCompare(b.id,'en');
 });
 // Lexicographic prefix groups always retain a maximal ledger. Removing
 // intermediate members does not alter action order or reward indices.
 for(let i=0;i+1<entries.length;i++){
  const a=entries[i],b=entries[i+1];
  if(protectedIds.has(a.id)||a.row.nativeEvidence||a.keys.length>b.keys.length||!a.keys.every((key,j)=>key===b.keys[j]))continue;
  delete rows[a.id];stats.removed++;
 }
 if(!stats.removed)return {pack,index,stats};
 const fresh=produceResearchPrefixIndex({...pack,rows},data,{newSession,finite,maxActions});
 function bestScores(input,idx){
  const best=new Map(),offer=(id,units,end)=>{
   const old=best.get(id);
   if(!old||units<old[0]||units===old[0]&&end<old[1])best.set(id,[units,end]);
  };
  for(const [id,refs] of Object.entries(idx.rows||{}))for(const ref of refs)offer(id,ref.externalUnits,ref.end);
  for(const item of idx.sources||[]){
   if(!item.targetActive)continue;
   const steps=input[item.source]?.steps;
   if(!Array.isArray(steps)||steps.length!==item.actions)continue;
   const units=steps.reduce((n,step)=>n+(step?.type==='externalInputs'?
    Object.values(step.items||{}).reduce((m,v)=>m+(Number.isSafeInteger(v)&&v>0?v:0),0):0),0);
   offer(item.source,units,item.actions);
  }
  return best;
 }
 const before=bestScores(pack.rows,index),after=bestScores(rows,fresh);
 for(const [id,[units,end]] of before){
  const next=after.get(id);
  if(!next||next[0]>units||next[0]===units&&next[1]>end)
   return {pack,index,stats:{removed:0,savedChars:0,retained:stats.removed,reason:'coverage-or-best-score-regression',target:id}};
 }
 const result={...pack,rows,prefixIndex:fresh};
 stats.savedChars=JSON.stringify({...pack,prefixIndex:index}).length-JSON.stringify(result).length;
 if(stats.savedChars<=0)return {pack,index,stats:{removed:0,savedChars:0,retained:stats.removed}};
 return {pack:result,index:fresh,stats};
}


function readArchivedSeedPack(path){
 const raw=readFileSync(path,'utf8').trim();
 const marker='export const RESEARCH_SEED_PACK=';
 const start=raw.indexOf(marker);
 if(start<0||!raw.endsWith(';'))throw Error('Invalid canonical seed artifact');
 // Parse JSON only. Never execute code from an artifact.
 return JSON.parse(raw.slice(start+marker.length,-1));
}

// Read the same normalized archive codec used by the browser and publisher.
// Carryover rows are only candidates; every projected action is replayed.
async function* streamCareerRows(file,data,{section='rows',startRow=0,onSkip=()=>{}}={}){
 const meta=Object.create(null);
 for await(const entry of iterateCareerArchiveFile(file,{includeRow:(s,_id,ordinal)=>s===section&&ordinal>=startRow})){
  if(entry.kind==='field'){meta[entry.key]=entry.value;continue;}
  if(entry.kind==='section'&&entry.section===section){
   if(meta.schema!=='ATLAS_CAREER_NORMALIZED_V2'||meta.sourceMetadataSha256!==data.meta?.source?.metadataSha256||
      JSON.stringify(meta.sourceHashes)!==JSON.stringify(data.meta?.source?.rules))throw Error('Career archive source mismatch');
  }
  if(entry.section!==section)continue;
  if(entry.kind==='sectionEnd')return;
  if(entry.kind==='row'){
   if(!entry.selected){onSkip(entry.ordinal+1);continue;}
   yield {id:entry.id,row:entry.value,ordinal:entry.ordinal};
  }
 }
}

// Project an existing complete career ledger into a research-only candidate.
// Every projected action is subsequently replayed by the SAME forward engine.
// Dropped career actions never contribute their effects to the research world.
export function projectCareerResearchActions(actions,{maxActions=512}={}){
 const keep=new Set(['campaignContext','externalInputs','research','repeatResearch','freeResearch','eventResearch','eventItem','missionResearch','advanceMonth','manufacture','collectItemReward','purchaseSpecimen']);
 const omit=new Set(['recruit','transform','equip','conditionalCapGrowth','conditionalPromotion','conditionalMedal']);
 const mapped=new Map(),steps=[];
 for(const [i,action] of (Array.isArray(actions)?actions:[]).entries()){
  if(omit.has(action?.type))continue;
  if(!keep.has(action?.type)||steps.length>=maxActions)break;
  let step=action;
  if(action.type==='collectItemReward'){
   if(!Number.isSafeInteger(action.sourceIndex)||!mapped.has(action.sourceIndex))break;
   step={...action,sourceIndex:mapped.get(action.sourceIndex)};
  }
  mapped.set(i,steps.length);steps.push(step);
 }
 return steps;
}

export async function importCareerResearchPaths(pack,data,index,file,{
 maxScanRows=4000,maxNodes=16000,maxScanMs=35000,maxMs=45000,now=Date.now
}={}){
 const stats={scanned:0,candidates:0,nodes:0,added:0,newCoverage:0,skippedRows:0,nextRow:0,section:'rows',nextSection:'rows'};
 if(!existsSync(file))return {pack,stats};
 // The ordinal is a rotating scheduling hint, never replay evidence.
 const section=pack.careerResearchScan?.section==='carryover'?'carryover':'rows';
 stats.section=section;
 const priorRow=pack.careerResearchScan?.nextRow;
 const startRow=Number.isSafeInteger(priorRow)&&priorRow>=0?priorRow:0;
 let nextRow=startRow,limited=false,readFailed=false;
 const covered=new Set([...Object.keys(index.rows||{}),...(index.sources||[]).filter(x=>x.targetActive).map(x=>x.source)]);
 const nodes=[],children=new Map();
 let start=null;
 try{
  for await(const {row,ordinal} of streamCareerRows(file,data,{section,startRow,onSkip:n=>{stats.skippedRows=n;}})){
   if(start===null)start=now();
   stats.scanned++;nextRow=ordinal+1;
   if(Array.isArray(row?.actions)&&['repaired','replayed'].includes(row.kind)){
    const steps=projectCareerResearchActions(row.actions);
    // A candidate must contain an actual unrepresented research action.
    // Completion flags in the career file are never used as proof.
    if(steps.some(step=>['research','repeatResearch','freeResearch','eventResearch','missionResearch'].includes(step.type)&&
      Object.hasOwn(data.researchRules,step.research||step.id)&&!covered.has(step.research||step.id))){
     // Keep the cursor on this row if the trie fills partway through it.
     // The already collected prefix is useful; retry its remaining actions next batch.
     let parent=null;
     for(const step of steps){
      const key=JSON.stringify([parent,step]);let id=children.get(key);
      if(id===undefined){
       if(nodes.length>=maxNodes){nextRow=ordinal;break;}
       id=nodes.length+1;children.set(key,id);nodes.push({id,parent,step});
      }
      parent=id;
     }
     stats.candidates++;
    }
   }
   if(stats.scanned>=maxScanRows||nodes.length>=maxNodes||now()-start>=maxScanMs){limited=true;break;}
  }
 }catch(e){readFailed=true;console.warn('Career research import stopped:',String(e?.message||e));}
 stats.nodes=nodes.length;
 // Wrap on EOF; retain the prior offset on a read failure.
 stats.nextRow=readFailed?startRow:limited?nextRow:0;
 stats.nextSection=readFailed||limited?section:section==='rows'?'carryover':'rows';
 const scannedPack={...pack,careerResearchScan:{schema:'ATLAS_CAREER_RESEARCH_SCAN_V1',section:stats.nextSection,nextRow:stats.nextRow}};
 if(!nodes.length)return {pack:scannedPack,stats};
 // The adapter is an in-memory action trie, not a second published DB.
 const generated={schema:'XPZ_VO2_ROOT_FORWARD_V2',sourceVersion:'v.o2',sourceHashes:data.meta.source.rules,roots:[{nodes,prelude:[]}]};
 const imported=ingestGeneratedResearchRoutes(scannedPack,data,[generated],index,{maxRows:64,maxMs,now,maxBytes:CANONICAL_RESEARCH_PACK_CHAR_BUDGET,scanKey:'careerRoots'});
 // An incomplete traversal must not advance the career-row scan past its
 // temporary trie. Rebuild that batch next time, resuming only if the exact
 // projected trie fingerprint still matches; changed data is scanned anew.
 if(imported.stats.scanPaused||imported.stats.completedRoots<imported.stats.availableRoots){
  stats.nextSection=section;stats.nextRow=startRow;
  imported.pack={...imported.pack,careerResearchScan:{schema:'ATLAS_CAREER_RESEARCH_SCAN_V1',section,nextRow:startRow}};
 }
 return {pack:imported.pack,stats:{...stats,...imported.stats}};
}

async function main(){
 const base=new URL('../public/',import.meta.url);
 const modern=JSON.parse(gunzipSync(readFileSync(new URL('data/soldiers-modern-index.json.gz',base))));
 const catalog=JSON.parse(readFileSync(new URL('data/soldier-source-catalog.json',base),'utf8'));
 const data=prepareForwardData(modern,catalog);
 const original=RESEARCH_SEED_PACK;
 const originalIndex=produceResearchPrefixIndex(original,data);
 const archives=[];
 for(const path of process.argv.slice(3))try{archives.push(readArchivedSeedPack(path));}catch(e){console.warn('Archived research pack skipped:',path,e.message);}
 const initialCompaction=compactCanonicalResearchPack(original,data,originalIndex);
 const recovered=recoverCanonicalResearchSeeds(initialCompaction.pack,data,archives,initialCompaction.index);
 const recoveredIndex=recovered.stats.added||recovered.stats.replaced?produceResearchPrefixIndex(recovered.pack,data):initialCompaction.index;
 const recoveredCompaction=compactCanonicalResearchPack(recovered.pack,data,recoveredIndex);
 const seed=recoveredCompaction.pack,initialIndex=recoveredCompaction.index;
 // Reconciliation runs on a fresh checkout of the actual latest main.
 // Recover complete action ledgers only; never run another expensive search.
 if(process.env.ATLAS_RESEARCH_RECOVERY_ONLY==='1'){
  const out=process.argv[2]?resolve(process.argv[2]):null;
  if(!out)throw Error('Recovery-only mode requires an explicit output path');
  const changed=recovered.stats.added+recovered.stats.replaced+initialCompaction.stats.removed+recoveredCompaction.stats.removed>0;
  if(changed&&!Object.keys(initialIndex.rows).length)throw Error('No replayable chronological prefixes');
  const text=changed?'// Canonical seed routes; replay every action before use.\nexport const RESEARCH_SEED_PACK='+JSON.stringify({...seed,prefixIndex:initialIndex})+';\n':
   readFileSync(new URL('soldiers/modern/precomputed-research-seeds-v10.js',base),'utf8');
  writeFileSync(out+'.tmp',text,'utf8');renameSync(out+'.tmp',out);
  console.log(JSON.stringify({recoveryOnly:true,changed,recovered:recovered.stats,compactedBefore:initialCompaction.stats,compactedRecovered:recoveredCompaction.stats,sourceRows:initialIndex.sourceRows,targets:Object.keys(initialIndex.rows).length}));
  return;
 }
 const dir=new URL('research-v2/forward/generated/',base);
 const generated=readdirSync(dir).filter(name=>/^root-routes-.*\.json$/.test(name)).sort()
  .map(name=>JSON.parse(readFileSync(new URL(name,dir),'utf8')));
 const imported=ingestGeneratedResearchRoutes(seed,data,generated,initialIndex);
 const importedIndex=imported.stats.added||imported.stats.replaced?produceResearchPrefixIndex(imported.pack,data):initialIndex;
 const career=await importCareerResearchPaths(imported.pack,data,importedIndex,new URL('data/soldier-career-normalized-v1.json.gz',base));
 const careerIndex=career.stats.added||career.stats.replaced?produceResearchPrefixIndex(career.pack,data):importedIndex;
 const priorityTargets=seed.priorityTargets||seed.targets||[];
 const targets=[...new Set([...priorityTargets,...Object.keys(data.researchRules).filter(id=>id!=='STR_UNAVAILABLE')])];
 const expanded=expandCanonicalResearchSeeds({...career.pack,priorityTargets,targets},data,careerIndex,{
  maxTargets:96,maxMs:180000,maxPackChars:CANONICAL_RESEARCH_PACK_CHAR_BUDGET,nativeBinary:process.env.ATLAS_OXCE_NATIVE_BINARY||null
 });
 const expandedIndex=expanded.added?produceResearchPrefixIndex(expanded.pack,data):careerIndex;
 const quality=upgradeCanonicalResearchSupply(expanded.pack,data,expandedIndex);
 const qualityIndex=quality.stats.replaced?produceResearchPrefixIndex(quality.pack,data):expandedIndex;
 const inherited=propagateNativeResearchPrefixes(quality.pack,qualityIndex);
 const exact=migrateExactNativeResearchSegments(inherited.pack,data,qualityIndex,{binary:process.env.ATLAS_OXCE_NATIVE_BINARY||null});
 const inheritedAfter=propagateNativeResearchPrefixes(exact.pack,qualityIndex);
 const migration=migrateNativeResearchSeeds(inheritedAfter.pack,data,qualityIndex,{binary:process.env.ATLAS_OXCE_NATIVE_BINARY||null,maxTargets:16,maxTrials:24,maxMs:60000});
 const migrationIndex=migration.stats.replaced?produceResearchPrefixIndex(migration.pack,data):qualityIndex;
 const finalCompaction=compactCanonicalResearchPack(migration.pack,data,migrationIndex);
 const pack=finalCompaction.pack,prefixIndex=finalCompaction.index;
 if(!Object.keys(prefixIndex.rows).length)throw Error('No replayable chronological prefixes; preserve existing pack');
 const out=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('soldiers/modern/precomputed-research-seeds-v10.js',base));
 const text='// Canonical seed routes; replay every action before use.\nexport const RESEARCH_SEED_PACK='+JSON.stringify({...pack,prefixIndex})+';\n';
 writeFileSync(out+'.tmp',text,'utf8');renameSync(out+'.tmp',out);
 console.log(JSON.stringify({recovered:recovered.stats,compactedBefore:initialCompaction.stats,compactedRecovered:recoveredCompaction.stats,imported:imported.stats,careerImported:career.stats,supplyImproved:quality.stats,nativeMigration:migration.stats,nativeExact:exact.stats,nativeInheritedBefore:inherited.stats,nativeInheritedAfter:inheritedAfter.stats,compactedAfter:finalCompaction.stats,productionTargets:targets.length,expanded:expanded.added,attempted:expanded.tried,skippedCovered:expanded.skippedCovered,liveRefs:expanded.liveRefs,retainedPrefixes:expanded.retainedPrefixes,salvaged:expanded.salvaged,packCharBudget:CANONICAL_RESEARCH_PACK_CHAR_BUDGET,blockerTrials:expanded.blockerTrials,blockerAccepted:expanded.blockerAccepted,nativeTried:expanded.nativeTried,nativeAccepted:expanded.nativeAccepted,nativeGrantAccepted:expanded.nativeGrantAccepted,nativeSalvaged:expanded.nativeSalvaged,nativeRetried:expanded.nativeRetried,nativeDuplicateSkipped:expanded.nativeDuplicateSkipped,nativeTierCalls:expanded.nativeTierCalls,nativeFailures:expanded.nativeFailures,missingBefore:expanded.missing,sourceRows:prefixIndex.sourceRows,targets:Object.keys(prefixIndex.rows).length,
  references:Object.values(prefixIndex.rows).reduce((n,v)=>n+v.length,0),replayStats:prefixIndex.replayStats,sources:prefixIndex.sources},null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
