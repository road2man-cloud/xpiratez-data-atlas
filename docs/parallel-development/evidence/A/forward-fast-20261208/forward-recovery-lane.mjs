// Scoped continuation after strict ordinary-lab saturation. Existing lab-only
// ledger is retained, not reused under this different candidate policy.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
export function exploreRecovery({session,engine,index,digest,facility,protectedIds,maxRounds=12,maxTrials=500,maxMs=15000}){
 const started=performance.now(),base=session.actionCount(),initial=session.current(),initialHash=digest(initial);
 const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
 const empty=c=>!Object.keys(c.missing?.items||{}).length&&!c.missing?.functions?.length;
 const getCandidates=()=>{
   const w=session.current();
   if(w.pendingFree)return engine.forwardCandidates(index,w).map(c=>({step:c.step,kind:'free'}));
   const lab=engine.forwardLabCandidates(index,w);
   const direct=lab.filter(engine.directlyReady).map(c=>({step:c.step,kind:'lab'}));
   const repeats=lab.filter(c=>c.kind==='repeat'&&empty(c)).map(c=>({step:c.step,kind:'repeat',conditions:c.conditions??[]}));
   const funcs=[...new Set(lab.flatMap(c=>c.missing?.functions??[]))].sort();
   const plans=funcs.map(func=>({func,steps:facility.readyFacilityCapabilityRoute(index.data,w,func)}));
   const unique=new Map();
   for(const p of plans)if(p.steps?.length)unique.set(JSON.stringify(p.steps[0]),{step:p.steps[0],kind:'facility',func:p.func});
   return [...direct,...repeats,...unique.values()];
 };
 const inventory=()=>{const w=session.current(),lab=engine.forwardLabCandidates(index,w);return {ordinary:lab.filter(engine.directlyReady).map(c=>c.id),repeatReady:lab.filter(c=>c.kind==='repeat'&&empty(c)).map(c=>c.id),repeatMissing:lab.filter(c=>c.kind==='repeat'&&!empty(c)).map(c=>({id:c.id,missing:c.missing})),functions:[...new Set(lab.flatMap(c=>c.missing?.functions??[]))].sort().map(func=>({func,steps:facility.readyFacilityCapabilityRoute(index.data,w,func)}))}};
 const first=inventory(),rounds=[],suffix=[];let trials=0,repeatTrials=0,facilityTrials=0,freeTrials=0;
 const budget=()=>trials<maxTrials&&performance.now()-started<maxMs;
 for(let round=0;round<maxRounds&&budget();round++){
   const before=session.current(),beforeHash=digest(before),beforeN=session.actionCount(),beforeResearch=new Set(before.researched),candidates=getCandidates(),outcomes=[];
   assert(!before.pendingFree);
   function evaluate(path,depth=0){
     if(!budget())return;
     const w=session.current();
     if(w.pendingFree){
       if(depth>=8){outcomes.push({path,state:digest(w),status:'pending-depth-limit'});return;}
       const free=getCandidates();
       if(!free.length){outcomes.push({path,state:digest(w),status:'unresolved-free'});return;}
       for(const c of free){
         if(!budget())break;
         trials++;freeTrials++;const pre=digest(session.current()),r=session.append(c.step);
         if(r.ok){evaluate([...path,c.step],depth+1);session.undo();}else outcomes.push({path:[...path,c.step],status:'rejected',reason:r.reason});
         assert.equal(digest(session.current()),pre);
       }
       return;
     }
     const lost=protectedIds.filter(id=>!active(w,id)),added=[...w.researched].filter(id=>!beforeResearch.has(id)).sort();
     const functions=[...w.baseFunctions].filter(id=>!before.baseFunctions.has(id)).sort();
     const state=digest(w);
     outcomes.push({path,state,added,functions,lost,status:lost.length?'deferred-loss':added.length||functions.length?'eligible':'no-positive-gain'});
   }
   let attempted=0;
   for(const c of candidates){
     if(!budget())break;
     attempted++;trials++;if(c.kind==='repeat')repeatTrials++;if(c.kind==='facility')facilityTrials++;
     const r=session.append(c.step);
     if(r.ok){evaluate([c.step]);session.undo();}else outcomes.push({path:[c.step],status:'rejected',reason:r.reason});
     assert.equal(session.actionCount(),beforeN);assert.equal(digest(session.current()),beforeHash);
   }
   const eligible=outcomes.filter(o=>o.status==='eligible').sort((a,b)=>b.added.length-a.added.length||b.functions.length-a.functions.length||a.path.length-b.path.length);
   const chosen=eligible[0]??null;
   rounds.push({round,beforeHash,candidates,attempted,outcomes,chosen});
   if(!chosen)break;
   for(const step of chosen.path){
     assert(getCandidates().some(c=>JSON.stringify(c.step)===JSON.stringify(step)),'chosen step not currently offered');
     const r=session.append(step);assert(r.ok,r.reason);suffix.push(step);
   }
   assert.equal(digest(session.current()),chosen.state);assert(!session.current().pendingFree);
 }
 const final=inventory(),end=session.current(),finalHash=digest(end);
 const added=[...end.researched].filter(id=>!initial.researched.has(id)).sort();
 const lost=protectedIds.filter(id=>!active(end,id));assert.deepEqual(lost,[]);
 return {schema:'XPZ_READY_RECOVERY_LANE_V1',initialHash,finalHash,first,final,rounds,suffix,trials,repeatTrials,facilityTrials,freeTrials,added,lost,elapsedMs:performance.now()-started,stopReason:!budget()?'budget':rounds.length>=maxRounds?'round-limit':'no-positive-gain',actualGameCertified:false};
}
