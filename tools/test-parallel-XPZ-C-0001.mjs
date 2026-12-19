import test from 'node:test';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {rankResearchCandidatesByCost,createResearchActionFailureMemo} from '../public/soldiers/modern/logical-research-route.js';

const rejected='연구 표본 소모 부족: TEST';
function fixture(length,hasCount=true){
 const snapshots=Array.from({length},(_,i)=>({step:{type:'advanceMonth',month:i+1},trace:{added:[]}}));
 let copies=0,rows=0,appends=0;
 const session={history(){copies++;rows+=snapshots.length;return snapshots.slice().map(({step,trace})=>({step,trace}));},
  append(step){appends++;if(step.type==='fail')return {ok:false,reason:rejected};snapshots.push({step,trace:{added:[]}});return {ok:true};},
  undo(){snapshots.pop();}};
 if(hasCount)session.actionCount=()=>snapshots.length;
 return {session,counts:()=>({copies,rows,appends})};
}
// Baseline is the same key and rejection policy for this fixture's only
// deterministic rejection; it intentionally materializes history first.
function baselineMemo(limit=256){
 const failures=new Map();let hits=0;
 return {run(session,step){
  const history=session.history();
  const key=history.length<=128?JSON.stringify([history.map(h=>h.step),step]):null;
  if(key!==null&&failures.has(key)){hits++;return {result:{ok:false,reason:failures.get(key)},cached:true};}
  const result=session.append(step);
  if(key!==null&&key.length<=32768&&!result.ok&&result.reason===rejected&&limit>0){
   if(failures.size>=limit)failures.delete(failures.keys().next().value);
   failures.set(key,result.reason);
  }
  return {result,cached:false};
 },get hits(){return hits;}};
}

test('ranking preserves original stable ordering, secondary ties and fresh state',()=>{
 const xs=Array.from({length:256},(_,id)=>({id,score:(id*37)%17,tie:(id*11)%5}));
 xs.push(xs[0]);
 let oldCalls=0,newCalls=0;
 const before=xs.slice().sort((a,b)=>{oldCalls+=2;return a.score-b.score||a.tie-b.tie;});
 const after=rankResearchCandidatesByCost(xs.slice(),x=>{newCalls++;return x.score;},x=>x.tie);
 assert.deepEqual(after,before);assert.equal(newCalls,256);assert(oldCalls>newCalls);
 assert.equal(rankResearchCandidatesByCost([xs[0]],()=>{throw Error('singleton score');})[0],xs[0]);
 const state=new Map(xs.map(x=>[x,x.score]));
 const first=rankResearchCandidatesByCost(xs.slice(),x=>state.get(x));
 state.set(xs[0],-1);
 const second=rankResearchCandidatesByCost(xs.slice(),x=>state.get(x));
 assert.equal(second[0],xs[0]);assert.notDeepEqual(first,second);
 assert.deepEqual(second,xs.slice().sort((a,b)=>state.get(a)-state.get(b)));
 console.log(JSON.stringify({case:'rank_calls',baseline:oldCalls,optimized:newCalls}));
});

test('failure memo preserves cap boundary, rollback, fallback and rejection semantics',()=>{
 const a=fixture(128),b=fixture(128),old=baselineMemo(),next=createResearchActionFailureMemo();
 const compare=step=>assert.deepEqual(next.run(b.session,step),old.run(a.session,step));
 compare({type:'fail'});compare({type:'fail'});
 compare({type:'advanceMonth',month:129});compare({type:'fail'});compare({type:'fail'});
 a.session.undo();b.session.undo();compare({type:'fail'});
 assert.equal(old.hits,next.hits);assert.equal(next.hits,2);
 assert.equal(a.counts().appends,b.counts().appends);
 assert.equal(a.counts().copies-b.counts().copies,2);
 const fallback=fixture(129,false),m=createResearchActionFailureMemo();
 assert.deepEqual(m.run(fallback.session,{type:'fail'}),{result:{ok:false,reason:rejected},cached:false});
 assert.equal(fallback.counts().copies,1);
});

test('bounded 1500-action microbenchmark: same results, fewer ledger allocations',()=>{
 const trials=3000,fail={type:'fail'};
 function run(factory){
  const f=fixture(1500),memo=factory(),t=performance.now();
  let rejectedCount=0;
  for(let i=0;i<trials;i++)if(!memo.run(f.session,fail).result.ok)rejectedCount++;
  return {...f.counts(),rejectedCount,hits:memo.hits,ms:performance.now()-t};
 }
 // Warm up both variants; report medians across five alternating samples.
 run(baselineMemo);run(createResearchActionFailureMemo);
 const old=[],next=[];
 for(let i=0;i<5;i++){
  if(i%2){next.push(run(createResearchActionFailureMemo));old.push(run(baselineMemo));}
  else{old.push(run(baselineMemo));next.push(run(createResearchActionFailureMemo));}
 }
 for(const r of [...old,...next]){assert.equal(r.appends,trials);assert.equal(r.rejectedCount,trials);assert.equal(r.hits,0);}
 assert(old.every(r=>r.rows===4500000&&r.copies===trials));
 assert(next.every(r=>r.rows===0&&r.copies===0));
 const median=rs=>rs.map(r=>r.ms).sort((a,b)=>a-b)[2];
 console.log(JSON.stringify({case:'long_history_microbenchmark',trials,historyRowsBefore:old[0].rows,historyRowsAfter:next[0].rows,medianMsBefore:median(old),medianMsAfter:median(next)}));
});

test('canonical forward session: full replay remains identical above the memo cap',async()=>{
 const {newForwardSession,restoreForwardSession}=await import('../public/research-v2/forward/forward-core.js');
 const data={meta:{source:{rules:{synthetic:'test-only'}}},researchRules:{},profiles:[],transformations:[]};
 const left=newForwardSession(data),right=newForwardSession(data),old=baselineMemo(),next=createResearchActionFailureMemo();
 for(let month=1;month<=140;month++){
  const step={type:'advanceMonth',month};
  assert.deepEqual(next.run(right,step),old.run(left,step));
 }
 const rejectedStep={type:'advanceMonth',month:1};
 assert.equal(next.run(right,rejectedStep).result.ok,false);
 assert.deepEqual(right.exportRoute(),left.exportRoute());
 const replayed=restoreForwardSession(data,right.exportRoute());
 assert.deepEqual(replayed.current(),left.current());
 assert.deepEqual(replayed.history(),left.history());
 assert.equal(replayed.actionCount(),140);
});
