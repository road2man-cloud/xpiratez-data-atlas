// Bounded forward-only lab exploration. Never mark unvisited alternatives impossible.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
export function exploreReadyResearch({session,engine,index,digest,protectedGoals,rootActive,rootTrials=Infinity,maxDepth=24,perStateTrials=12,maxTrials=340,maxMs=45000}){
 const base=session.actionCount(),initial=session.current(),start=performance.now(),rootResearch=new Set(initial.researched),active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
 const initialDigest=digest(initial);
 const nodes=[{id:0,parent:null,depth:0,state:initialDigest,step:null,added:0,lost:[],pending:false,goalLoss:[],status:'open'}];
 const expanded=[],rejected=[],visitedPaths=new Map([[0,[]]]);let currentPath=[],trials=0,rootAttempted=0,best=nodes[0],stopReason='frontier-exhausted';
 const stateSteps=n=>visitedPaths.get(n.id);
 function move(n){
  const path=stateSteps(n);let common=0;
  while(common<path.length&&common<currentPath.length&&path[common]===currentPath[common])common++;
  while(currentPath.length>common){session.undo();currentPath.pop();}
  for(const id of path.slice(common)){const r=session.append(nodes[id].step);assert(r.ok,'saved branch replay: '+r.reason);currentPath.push(id);}
  assert.equal(digest(session.current()),n.state,'branch replay state mismatch '+n.id);
 }
 const rank=(a,b)=>b.added-a.added||Number(a.pending)-Number(b.pending)||b.depth-a.depth||a.id-b.id;
 function ready(){
  const w=session.current();return w.pendingFree?engine.forwardCandidates(index,w):engine.forwardLabCandidates(index,w).filter(engine.directlyReady);
 }
 function priority(c){
  const r=index.rules[c.id]||{};
  return (r.unlocks?.length||0)+(r.getOneFree?.length||0)*2+Object.values(r.getOneFreeProtected||{}).flat().length*2-(r.disables?.length||0)*4;
 }
 function expand(n,limit){
  move(n);
  const candidates=ready().slice().sort((a,b)=>priority(b)-priority(a)||a.id.localeCompare(b.id,'en'));
  const entry={node:n.id,state:n.state,candidates:candidates.map(c=>c.step),attempted:0,children:[],rejected:[]};
  expanded.push(entry);n.status='expanded';
  for(const c of candidates){
   if(entry.attempted>=limit||trials>=maxTrials||performance.now()-start>=maxMs)break;
   entry.attempted++;trials++;if(n.id===0)rootAttempted++;
   const r=session.append(c.step);
   if(!r.ok){
    assert.equal(session.actionCount(),base+n.depth);assert.equal(digest(session.current()),n.state);
    const failure={step:c.step,reason:r.reason};entry.rejected.push(failure);rejected.push({node:n.id,...failure});continue;
   }
   const w=session.current(),lost=rootActive.filter(id=>!active(w,id)),goalLoss=protectedGoals.filter(id=>!active(w,id));
   const added=[...w.researched].filter(id=>!rootResearch.has(id)).length;
   const node={id:nodes.length,parent:n.id,depth:n.depth+1,step:structuredClone(c.step),state:digest(w),added,lost,pending:!!w.pendingFree,goalLoss,status:lost.length||goalLoss.length?'deferred-closure':n.depth+1>=maxDepth?'depth-limit':'open',trace:r.trace};
   nodes.push(node);visitedPaths.set(node.id,[...stateSteps(n),node.id]);entry.children.push(node.id);
   if(!node.pending&&!lost.length&&!goalLoss.length&&added>0&&(best.id===0||rank(node,best)<0))best=node;
   session.undo();assert.equal(session.actionCount(),base+n.depth);
  }
  entry.untried=candidates.length-entry.attempted;
  if(entry.untried)n.status='partially-expanded';
 }
 expand(nodes[0],rootTrials);
 while(trials<maxTrials&&performance.now()-start<maxMs){
  const n=nodes.filter(n=>n.status==='open').sort(rank)[0];if(!n)break;
  expand(n,perStateTrials);
 }
 if(trials>=maxTrials)stopReason='trial-budget';else if(performance.now()-start>=maxMs)stopReason='time-budget';else if(nodes.some(n=>n.status==='depth-limit'||n.status==='partially-expanded'||n.status==='deferred-closure'))stopReason='bounded-frontier';
 move(nodes[0]);assert.equal(session.actionCount(),base);assert.equal(digest(session.current()),initialDigest);
 const path=stateSteps(best),steps=path.map(id=>nodes[id].step);
 return {rootTrials:rootAttempted,trials,expanded:expanded.length,acceptedNodes:nodes.length-1,unexpanded:nodes.filter(n=>n.status==='open'||n.status==='depth-limit'||n.status==='deferred-closure').length,elapsedMs:performance.now()-start,stopReason,budget:{rootTrials,maxDepth,perStateTrials,maxTrials,maxMs},nodes,frontier:expanded,rejected,best:{node:best.id,state:best.state,added:best.added,steps,path}};
}
