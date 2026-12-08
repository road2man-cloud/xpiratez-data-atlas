// Resume a pinned ready-only branch ledger. Distinct histories remain distinct;
// equal world hashes alone are not sufficient proof of interchangeability.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
export function resumeReady({session,engine,index,digest,prior,protectedGoals,rootActive,maxTrials=720,maxDepth=64,perVisit=8,maxMs=30000}){
 const base=session.actionCount(),initial=session.current(),start=performance.now(),rootResearch=new Set(initial.researched),active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
 const old=prior.search, nodes=structuredClone(old.nodes),frontier=structuredClone(old.frontier),rejects=structuredClone(old.rejected);
 assert.equal(nodes[0].state,digest(initial));assert.equal(nodes.length-1,old.acceptedNodes);
 const paths=new Map([[0,[]]]),entries=new Map(),edges=new Set();
 const actionKey=s=>JSON.stringify(s),edgeKey=(n,s)=>n+':'+actionKey(s);
 for(const n of nodes.slice(1)){assert(n.parent<n.id&&nodes[n.id]===n);paths.set(n.id,[...paths.get(n.parent),n.id]);assert.equal(paths.get(n.id).length,n.depth);}
 for(const e of frontier){
   assert(!entries.has(e.node));entries.set(e.node,e);
   assert.equal(e.state,nodes[e.node].state);assert(e.attempted>=0&&e.attempted<=e.candidates.length);assert.equal(e.children.length+e.rejected.length,e.attempted);
   const outcomes=[...e.children.map(id=>{assert.equal(nodes[id].parent,e.node);return nodes[id].step}),...e.rejected.map(x=>x.step)];
   assert.deepEqual(outcomes.map(actionKey).sort(),e.candidates.slice(0,e.attempted).map(actionKey).sort());
   for(const step of e.candidates.slice(0,e.attempted)){const k=edgeKey(e.node,step);assert(!edges.has(k));edges.add(k);}
 }
 assert.equal(edges.size,old.trials);
 const priorEdgeCount=edges.size,priorNodeCount=nodes.length,priorNodesDigest=digest(nodes.map(({status,...n})=>n));
 let current=[],best=nodes[old.best.node],trials=0,replayed=0,pendingTrials=0,newStates=0,partialResumed=0,visits=0;
 const delta=[];const validated=new Set();
 const ready=()=>{const w=session.current();return w.pendingFree?engine.forwardCandidates(index,w):engine.forwardLabCandidates(index,w).filter(engine.directlyReady)};
 const priority=c=>{const r=index.rules[c.id]||{};return (r.unlocks?.length||0)+2*(r.getOneFree?.length||0)+2*Object.values(r.getOneFreeProtected||{}).flat().length-4*(r.disables?.length||0)};
 const list=()=>ready().slice().sort((a,b)=>priority(b)-priority(a)||a.id.localeCompare(b.id,'en')).map(c=>c.step);
 function move(n){
   const path=paths.get(n.id);let i=0;while(i<path.length&&i<current.length&&path[i]===current[i])i++;
   while(current.length>i){session.undo();current.pop()}
   for(const id of path.slice(i)){const child=nodes[id],r=session.append(child.step);assert(r.ok,'restore '+id+' '+r.reason);current.push(id);replayed++;assert.equal(digest(session.current()),child.state);}
   assert.equal(digest(session.current()),n.state);assert.equal(session.actionCount(),base+n.depth);
 }
 move(best);assert.equal(best.state,prior.summary.finalWorldDigest);assert(!session.current().pendingFree);move(nodes[0]);
 const rank=(a,b)=>b.added-a.added||Number(a.pending)-Number(b.pending)||b.depth-a.depth||a.id-b.id;
 const eligible=n=>!n.lost.length&&!n.goalLoss.length&&n.depth<maxDepth&&(!entries.has(n.id)||entries.get(n.id).attempted<entries.get(n.id).candidates.length);
 function expand(n){
   move(n);const oldEntry=entries.get(n.id);let e=oldEntry;
   if(!e){e={node:n.id,state:n.state,candidates:list(),attempted:0,children:[],rejected:[]};frontier.push(e);entries.set(n.id,e);newStates++;}
   else if(!validated.has(n.id)){assert.deepEqual(list(),e.candidates,'stale saved candidates '+n.id);partialResumed++;}
   validated.add(n.id);const from=e.attempted;
   const limit=n.pending?e.candidates.length:Math.min(e.candidates.length,from+perVisit);
   while(e.attempted<limit&&trials<maxTrials&&performance.now()-start<maxMs){
     const step=e.candidates[e.attempted],key=edgeKey(n.id,step);assert(!edges.has(key),'duplicate attempted edge '+key);
     edges.add(key);e.attempted++;trials++;if(n.pending)pendingTrials++;
     const r=session.append(step);
     if(!r.ok){assert.equal(digest(session.current()),n.state);const failure={step,reason:r.reason};e.rejected.push(failure);rejects.push({node:n.id,...failure});continue;}
     const w=session.current(),lost=rootActive.filter(id=>!active(w,id)),goalLoss=protectedGoals.filter(id=>!active(w,id)),added=[...w.researched].filter(id=>!rootResearch.has(id)).length;
     const child={id:nodes.length,parent:n.id,depth:n.depth+1,step:structuredClone(step),state:digest(w),added,lost,pending:!!w.pendingFree,goalLoss,status:lost.length||goalLoss.length?'deferred-closure':n.depth+1>=maxDepth?'depth-limit':'open',trace:r.trace};
     nodes.push(child);paths.set(child.id,[...paths.get(n.id),child.id]);e.children.push(child.id);
     if(!child.pending&&!lost.length&&!goalLoss.length&&rank(child,best)<0)best=child;
     session.undo();assert.equal(session.actionCount(),base+n.depth);
   }
   e.untried=e.candidates.length-e.attempted;n.status=e.untried?'partially-expanded':'expanded';
   delta.push({node:n.id,from,to:e.attempted,pending:n.pending});
 }
 // Every fourth visit selects the oldest pending award; every fifth visit
 // selects the oldest partially expanded node; otherwise extend high gain.
 while(trials<maxTrials&&performance.now()-start<maxMs){
   const pool=nodes.filter(eligible);if(!pool.length)break;
   const pending=pool.filter(n=>n.pending).sort((a,b)=>a.id-b.id),partial=pool.filter(n=>entries.has(n.id)).sort((a,b)=>a.id-b.id);
   const n=visits%4===0&&pending.length?pending[0]:visits%5===0&&partial.length?partial[0]:pool.sort(rank)[0];
   visits++;expand(n);
 }
 move(nodes[0]);assert.equal(digest(session.current()),nodes[0].state);
 assert.equal(digest(nodes.slice(0,priorNodeCount).map(({status,...n})=>n)),priorNodesDigest);
 assert.equal(edges.size,priorEdgeCount+trials);
 const path=paths.get(best.id),steps=path.map(id=>nodes[id].step);
 return {rootTrials:old.rootTrials,trials:edges.size,priorTrials:priorEdgeCount,newTrials:trials,duplicateTrials:0,replayedEdgesForRestore:replayed,pendingTrials,partialResumed,newStates,expanded:frontier.length,acceptedNodes:nodes.length-1,unexpanded:nodes.filter(eligible).length,elapsedMs:performance.now()-start,stopReason:trials>=maxTrials?'trial-budget':performance.now()-start>=maxMs?'time-budget':'bounded-frontier',budget:{maxTrials,maxDepth,perVisit,maxMs},nodes,frontier,rejected:rejects,delta,best:{node:best.id,state:best.state,added:best.added,steps,path}};
}
