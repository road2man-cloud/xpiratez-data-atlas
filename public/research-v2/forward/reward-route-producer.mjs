// Produce research branches using earned fixed rewards, without injecting specimens.
import {validateRootPack,replayRootNode} from './root-route-browser.mjs?v=xpz-c-whole-candidate-54-10-b35-effective1';
const copy=x=>JSON.parse(JSON.stringify(x));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const stock=(w,id)=>Number(w.items[id]||0);
const key=c=>JSON.stringify([c.kind,c.id,c.source??null,c.script??null]);
// No country/region co-location model exists. Conservatively decline seeds
// that combine distinct starting-geography events; this is not a claim that
// every such combination is impossible in the game.
export function hasUnresolvedStartGeography(history){
  const ids=new Set(history.map(h=>h.step?.event).filter(x=>typeof x==='string'&&/^STR_START_(?:COUNTRY|LOCATION)_/.test(x)));
  return ids.size>1;
}
export function produceRewardRoutes(data,adapter,base,{maxTargets=24,maxSeeds=20,excludedIds=[],sourceFile=null}={}){
  validateRootPack(base,data);
  if(!Number.isSafeInteger(maxTargets)||maxTargets<1||maxTargets>200||!Number.isSafeInteger(maxSeeds)||maxSeeds<1||maxSeeds>100)throw Error('Invalid reward budget');
  const pack=copy(base),index=adapter.makeForwardIndex(data),known=new Set([...excludedIds,...base.roots.flatMap(r=>r.nodes.flatMap(n=>n.trace.added))]);
  const results=[],rejected=[],sources=new Map(),targets=new Map();let geographyDeferred=0;
  for(const tree of base.roots){
    const seeds=tree.nodes.filter(n=>!n.pendingFree).sort((a,b)=>b.activeCount-a.activeCount||a.depth-b.depth||a.id-b.id).slice(0,maxSeeds);
    for(const seed of seeds){
      const session=replayRootNode(data,adapter.newForwardSession,tree,seed.id);
      if(hasUnresolvedStartGeography(session.history())){geographyDeferred++;continue;}
      const w=session.current(),rewards=session.itemRewards();
      const candidates=adapter.forwardCandidates(index,w);
      for(const reward of rewards){
        sources.set(reward.receiptKey,{source:reward.source,sourceType:reward.sourceType,items:reward.items});
        for(const c of candidates){
          if(c.kind!=='lab'||known.has(c.id))continue;
          const missing=Object.entries(c.missing?.items||{});
          if(missing.length!==1||!Object.hasOwn(reward.items,missing[0][0])||reward.items[missing[0][0]]<missing[0][1])continue;
          const t={root:tree.root.id,seed:seed.id,reward,c,item:missing[0][0],score:100-3*(c.missing.functions?.length||0)-seed.depth*.1};
          if(!targets.has(c.id)||targets.get(c.id).score<t.score)targets.set(c.id,t);
        }
      }
    }
  }
  for(const t of [...targets.values()].sort((a,b)=>b.score-a.score||a.c.id.localeCompare(b.c.id))){
    if(results.length>=maxTargets)break;
    if(known.has(t.c.id))continue;
    const tree=pack.roots.find(r=>r.root.id===t.root),original=base.roots.find(r=>r.root.id===t.root);
    const session=replayRootNode(data,adapter.newForwardSession,original,t.seed),staged=[];
    function append(step){
      const a=session.append(step);if(!a.ok)throw Error(a.reason);
      const w=session.current(),cs=adapter.forwardCandidates(index,w);
      const counts={};for(const c of cs)counts[c.kind]=(counts[c.kind]||0)+1;
      staged.push({step:copy(step),trace:copy(a.trace),activeCount:[...w.researched].filter(id=>!w.disabled.has(id)).length,
        pendingFree:!!w.pendingFree,frontierCounts:counts,newlyOpened:[],choices:cs.filter(c=>c.kind==='free'||c.kind==='lab'&&!c.conditional).map(c=>({key:key(c),step:copy(c.step),conditional:!!c.conditional,status:'pending'}))});
    }
    try{
      const initial=stock(session.current(),t.item);
      append(t.reward.step);
      const received=stock(session.current(),t.item);
      if(received!==initial+t.reward.items[t.item])throw Error('Receipt quantity mismatch');
      const functions=t.c.missing.functions||[];
      if(functions.length)append({type:'externalInputs',items:{},functions,assumption:true,reason:'Required laboratory functions for '+t.c.id});
      const c=adapter.forwardCandidates(index,session.current()).find(c=>c.id===t.c.id&&c.kind==='lab'&&!c.conditional);
      if(!c)throw Error('Target unavailable after receipt');
      append(c.step);
      const after=stock(session.current(),t.item);
      const destroy=data.researchRules[t.c.id].destroyItem===true;
      if(after!==received-Number(destroy))throw Error('Specimen consumption mismatch');
      for(let i=0;session.current().pendingFree&&i<12;i++){
        const free=adapter.forwardCandidates(index,session.current()).find(c=>c.kind==='free');if(!free)throw Error('No free outcome');append(free.step);
      }
      if(session.current().pendingFree||!active(session.current(),t.c.id))throw Error('Target not active');
      let parent=t.seed;
      for(const n of staged){
        const p=tree.nodes[parent],id=tree.nodes.length;
        const edge=p.choices.find(c=>c.status==='pending'&&JSON.stringify(c.step)===JSON.stringify(n.step))||{key:'reward:'+JSON.stringify(n.step),step:n.step,conditional:!!n.trace.conditional,status:'pending'};
        if(!p.choices.includes(edge))p.choices.push(edge);
        edge.status='produced';edge.child=id;
        tree.nodes.push({...n,id,parent,depth:p.depth+1,conditional:!!(p.conditional||n.trace.conditional)});parent=id;
        for(const x of n.trace.added)known.add(x);
      }
      results.push({research:t.c.id,root:t.root,seed:t.seed,end:parent,item:t.item,source:t.reward.source,sourceType:t.reward.sourceType,received:received-initial,before:received,after,destroyItem:destroy,functionsAssumed:functions,addedNodes:staged.length});
    }catch(e){rejected.push({research:t.c.id,source:t.reward.source,reason:e.message});}
  }
  pack.engineRevision='item-reward-v1.1';pack.policy={...pack.policy,rewardRoutes:true};
  pack.derivedFrom={sourceFile,baseNodes:base.roots.reduce((a,r)=>a+r.nodes.length,0),engineRevision:base.engineRevision};
  pack.rewardRoutes=results;pack.rewardSources=[...sources.values()];pack.rewardRejected=rejected;
  for(const r of pack.roots)r.summary={...r.summary,nodes:r.nodes.length,deepest:r.nodes.reduce((a,n)=>Math.max(a,n.depth),0),pending:r.nodes.flatMap(n=>n.choices).filter(c=>c.status==='pending').length,discovered:new Set(r.nodes.flatMap(n=>n.trace.added)).size};
  pack.summary={...pack.summary,nodes:pack.roots.reduce((a,r)=>a+r.nodes.length,0),pending:pack.roots.reduce((a,r)=>a+r.summary.pending,0),distinctDiscovered:new Set(pack.roots.flatMap(r=>r.nodes.flatMap(n=>n.trace.added))).size,newNodes:results.reduce((a,r)=>a+r.addedNodes,0),rewardTargets:results.length,rewardSources:sources.size,consideredTargets:targets.size,rejectedTargets:rejected.length,geographyDeferred};
  validateRootPack(pack,data);return pack;
}
