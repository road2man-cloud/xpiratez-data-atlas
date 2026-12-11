import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
// Keep per-parent cursors and exact world keys. Never equate different route
// histories, and never re-use an exhaustion result from a changed state.
export function fairRecovery({session,engine,index,digest,protectedIds,maxRounds=20,maxTrials=800,maxMs=16000,rootQuota=5}){
 const started=performance.now(),base=session.actionCount(),initial=session.current(),initialHash=digest(initial);
 const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
 const empty=c=>!Object.keys(c.missing?.items||{}).length&&!c.missing?.functions?.length;
 const candidates=()=>{const w=session.current();return w.pendingFree?engine.forwardCandidates(index,w):engine.forwardLabCandidates(index,w).filter(c=>engine.directlyReady(c)||c.kind==='repeat'&&empty(c));};
 const suffix=[],rounds=[],tested=new Set();let trials=0,freeTrials=0,repeatTrials=0,labTrials=0,rejected=0,stopReason='round-limit';
 const budget=()=>trials<maxTrials&&performance.now()-started<maxMs;
 for(let round=0;round<maxRounds&&budget();round++){
   const before=session.current(),beforeHash=digest(before),beforeN=session.actionCount();
   assert(!before.pendingFree);
   const direct=candidates().filter(c=>c.kind!=='repeat'),roots=direct.length?direct:candidates().filter(c=>c.kind==='repeat');
   if(!roots.length){stopReason='no-ready';break;}
   const ledger=roots.map(c=>({root:c.step,kind:c.kind,attempted:false,queue:[{path:[c.step],parentHash:beforeHash}],cursor:0,outcomes:[],attempts:[]}));
   const outcomes=[];
   function inspect(q,entry){
     const startN=session.actionCount(),path=q.path,step=path.at(-1);
     for(const prev of path.slice(0,-1)){const r=session.append(prev);assert(r.ok,r.reason);}
     const pre=session.current(),preHash=digest(pre);assert.equal(preHash,q.parentHash);
     assert(candidates().some(c=>JSON.stringify(c.step)===JSON.stringify(step)),'stale action');
     const key=JSON.stringify([beforeN,beforeHash,path]);assert(!tested.has(key),'duplicate action in same route');tested.add(key);
     trials++;if(step.type==='repeatResearch')repeatTrials++;else if(step.type==='freeResearch')freeTrials++;else labTrials++;
     const r=session.append(step);
     const rec={path,parentHash:preHash,accepted:r.ok};
     if(!r.ok){rec.reason=r.reason;rejected++;}
     else {
       const w=session.current();rec.state=digest(w);rec.trace=r.trace;
       if(w.pendingFree){
         const choices=candidates();rec.freeChoices=choices.map(c=>c.step);
         if(path.length<10)for(const c of choices)entry.queue.push({path:[...path,c.step],parentHash:rec.state});
         else rec.depthLimit=true;
       }else{
         const lost=protectedIds.filter(id=>!active(w,id)),added=[...w.researched].filter(id=>!before.researched.has(id)).sort();
         const out={path,state:rec.state,added,lost,status:lost.length?'deferred-loss':added.length?'eligible':'no-positive-gain'};
         entry.outcomes.push(out);outcomes.push(out);
       }
     }
     entry.attempts.push(rec);while(session.actionCount()>startN)session.undo();assert.equal(session.actionCount(),beforeN);assert.equal(digest(session.current()),beforeHash);
   }
   // First pass tests every offered root, then round robin its free branches.
   for(const entry of ledger){if(!budget())break;inspect(entry.queue[entry.cursor++],entry);entry.attempted=true;}
   for(let k=0;k<rootQuota&&budget();k++){
     let more=false;
     for(const entry of ledger){if(!budget())break;if(entry.cursor>=entry.queue.length)continue;more=true;inspect(entry.queue[entry.cursor++],entry);}
     if(!more)break;
   }
   const eligible=outcomes.filter(o=>o.status==='eligible').sort((a,b)=>b.added.length-a.added.length||a.path.length-b.path.length);
   const chosen=eligible[0]??null;
   rounds.push({round,beforeHash,beforeN,policy:direct.length?'ordinary-first':'fair-repeat',ledger,chosen});
   if(!chosen){stopReason='no-positive-gain-within-budget';break;}
   for(const step of chosen.path){assert(candidates().some(c=>JSON.stringify(c.step)===JSON.stringify(step)));const r=session.append(step);assert(r.ok,r.reason);suffix.push(step);}
   assert.equal(digest(session.current()),chosen.state);assert(!session.current().pendingFree);
 }
 if(!budget())stopReason='budget';
 const end=session.current(),added=[...end.researched].filter(id=>!initial.researched.has(id)).sort(),lost=protectedIds.filter(id=>!active(end,id));assert.deepEqual(lost,[]);
 const final=candidates();
 return {schema:'XPZ_FAIR_RECOVERY_V2',initialHash,finalHash:digest(end),base,rounds,suffix,trials,freeTrials,repeatTrials,labTrials,rejected,duplicateTrials:0,added,lost,elapsedMs:performance.now()-started,stopReason,finalOrdinary:final.filter(c=>c.kind!=='repeat').map(c=>c.id),finalRepeat:final.filter(c=>c.kind==='repeat').map(c=>c.id),untriedQueued:rounds.reduce((a,r)=>a+r.ledger.reduce((b,x)=>b+x.queue.length-x.cursor,0),0),actualGameCertified:false};
}
