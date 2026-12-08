// Resume a pinned ready-only branch ledger. Distinct histories remain distinct;
// equal world hashes alone are not sufficient proof of interchangeability.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
export function resumeReadyDeep({session,engine,index,digest,prior,protectedGoals,rootActive,maxTrials=1400,maxDepth=400,perVisit=4,maxMs=45000,burst=32}){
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
 const delta=[];const validated=new Set();let maintenanceVisits=0,localVisits=0,backtracked=0;
 const ready=()=>{const w=session.current();return w.pendingFree?engine.forwardCandidates(index,w):engine.forwardLabCandidates(index,w).filter(engine.directlyReady)};
 const priority=c=>{const r=index.rules[c.id]||{};return (r.unlocks?.length||0)+2*(r.getOneFree?.length||0)+2*Object.values(r.getOneFreeProtected||{}).flat().length-4*(r.disables?.length||0)};
 const list=()=>ready().slice().sort((a,b)=>priority(b)-priority(a)||a.id.localeCompare(b.id,'en')).map(c=>c.step);
 function move(n){
   const path=paths.get(n.id);let i=0;while(i<path.length&&i<current.length&&path[i]===current[i])i++;
   while(current.length>i){session.undo();current.pop();backtracked++}
   for(const id of path.slice(i)){const child=nodes[id],r=session.append(child.step);assert(r.ok,'restore '+id+' '+r.reason);current.push(id);replayed++;assert.equal(digest(session.current()),child.state);}
   assert.equal(digest(session.current()),n.state);assert.equal(session.actionCount(),base+n.depth);
 }
 move(best);assert.equal(best.state,prior.summary.finalWorldDigest);assert(!session.current().pendingFree);
 const startingBestReady=list();const startingBestNode=best.id;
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
 // Use contiguous best-prefix bursts, with scheduled maintenance blocks.
 // Preserve all other branch records. Never erase an edge for a locality gain.
 const distance=n=>{const path=paths.get(n.id);let i=0;while(i<current.length&&i<path.length&&current[i]===path[i])i++;return current.length+path.length-2*i;};
 while(trials<maxTrials&&performance.now()-start<maxMs){
   const pool=nodes.filter(eligible);if(!pool.length)break;
   const phase=visits%(burst+4), pending=pool.filter(n=>n.pending),partial=pool.filter(n=>entries.has(n.id));let n;
   if(phase===burst&&pending.length){n=pending.sort((a,b)=>a.id-b.id)[0];maintenanceVisits++;}
   else if(phase===burst+1&&pending.length){n=pending.sort((a,b)=>distance(a)-distance(b)||a.id-b.id)[0];maintenanceVisits++;}
   else if(phase===burst+2&&partial.length){n=partial.sort((a,b)=>a.id-b.id)[0];maintenanceVisits++;}
   else if(phase===burst+3&&partial.length){n=partial.sort((a,b)=>distance(a)-distance(b)||a.id-b.id)[0];maintenanceVisits++;}
   else{
     const bestPath=paths.get(best.id);
     const local=pool.filter(x=>{const p=paths.get(x.id);return p.length>=bestPath.length&&bestPath.every((id,i)=>p[i]===id);});
     const choices=local.length?local:pool;
     n=choices.sort((a,b)=>b.added-a.added||Number(b.pending)-Number(a.pending)||distance(a)-distance(b)||b.depth-a.depth||a.id-b.id)[0];localVisits++;
   }
   visits++;expand(n);
 }
 move(nodes[0]);assert.equal(digest(session.current()),nodes[0].state);
 assert.equal(digest(nodes.slice(0,priorNodeCount).map(({status,...n})=>n)),priorNodesDigest);
 assert.equal(edges.size,priorEdgeCount+trials);
 const path=paths.get(best.id),steps=path.map(id=>nodes[id].step);
 const bestDescendsFromPrior=path.includes(startingBestNode);
 return {startingBestReady,startingBestNode,bestDescendsFromPrior,rootTrials:old.rootTrials,trials:edges.size,priorTrials:priorEdgeCount,newTrials:trials,duplicateTrials:0,replayedEdgesForRestore:replayed,backtracked,maintenanceVisits,localVisits,pendingTrials,partialResumed,newStates,expanded:frontier.length,acceptedNodes:nodes.length-1,unexpanded:nodes.filter(eligible).length,elapsedMs:performance.now()-start,stopReason:trials>=maxTrials?'trial-budget':performance.now()-start>=maxMs?'time-budget':'bounded-frontier',budget:{maxTrials,maxDepth,perVisit,maxMs,burst},nodes,frontier,rejected:rejects,delta,best:{node:best.id,state:best.state,added:best.added,steps,path}};
}
