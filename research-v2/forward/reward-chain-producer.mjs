// Produce a compact, replayable research witness from a selected existing ancestry.
// Every new step is applied by the same forward session used by the UI.
// No speculative grant of item stock is permitted by the chain builder itself.
import {validateRootPack,rootNodePath,replayRootNode} from './root-route-browser.mjs?v=xpz-c-whole-candidate-54-10-b35-effective1';
const copy=x=>JSON.parse(JSON.stringify(x));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const stock=(w,id)=>Number(w.items[id]||0);
const key=c=>JSON.stringify([c.kind,c.id,c.source??null,c.script??null]);
export function createRewardChain(data,adapter,base,{rootId,seedId,sourceFile,scenario}){
  validateRootPack(base,data);
  const original=base.roots.find(r=>r.root.id===rootId);
  if(!original)throw Error('Unknown seed root');
  const oldPath=rootNodePath(original,seedId),session=adapter.newForwardSession(data),index=adapter.makeForwardIndex(data);
  const tree={root:copy(original.root),prelude:copy(original.prelude),nodes:[],rootStatus:'produced',rejected:[]};
  for(const step of tree.prelude){const a=session.append(step);if(!a.ok)throw Error(a.reason);}
  const chain=[],targets=[];
  const candidates=()=>adapter.forwardCandidates(index,session.current());
  function append(step,expectedTrace){
    const before=session.current(),itemsBefore={...before.items},fundsBefore=before.funds;
    const a=session.append(step);if(!a.ok)throw Error(a.reason);
    if(expectedTrace&&JSON.stringify(expectedTrace)!==JSON.stringify(a.trace))throw Error('Seed replay mismatch');
    const w=session.current(),cs=candidates(),counts={};
    for(const c of cs)counts[c.kind]=(counts[c.kind]||0)+1;
    const parent=tree.nodes.at(-1),id=tree.nodes.length;
    const node={id,parent:parent?.id??null,depth:id+1,step:copy(step),trace:copy(a.trace),
      conditional:!!(tree.prelude.length||parent?.conditional||a.trace.conditional),
      activeCount:[...w.researched].filter(id=>!w.disabled.has(id)).length,pendingFree:!!w.pendingFree,
      frontierCounts:counts,newlyOpened:[],choices:cs.filter(c=>c.kind==='free'||c.kind==='lab'&&!c.conditional).map(c=>({key:key(c),step:copy(c.step),conditional:!!c.conditional,status:'pending'}))};
    if(parent){
      const edge=parent.choices.find(c=>JSON.stringify(c.step)===JSON.stringify(step))||{key:'chain:'+JSON.stringify(step),step:copy(step),conditional:!!a.trace.conditional,status:'pending'};
      if(!parent.choices.includes(edge))parent.choices.push(edge);edge.status='produced';edge.child=id;
    }
    tree.nodes.push(node);
    if(!expectedTrace){
      const delta={};
      for(const item of new Set([...Object.keys(itemsBefore),...Object.keys(w.items)])){
        const n=stock(w,item)-Number(itemsBefore[item]||0);if(n)delta[item]=n;
      }
      chain.push({node:id,step:copy(step),itemDelta:delta,fundsBefore,fundsAfter:w.funds});
    }
    return node;
  }
  for(const n of oldPath)append(n.step,n.trace);
  const startEvents=new Set(session.history().map(h=>h.step.event).filter(x=>typeof x==='string'&&/^STR_START_(?:COUNTRY|LOCATION)_/.test(x)));
  if(startEvents.size>1)throw Error('Unresolved mixed start geography');
  function settleFree(){
    for(let i=0;session.current().pendingFree&&i<12;i++){
      const free=candidates().filter(c=>c.kind==='free').sort((a,b)=>a.id.localeCompare(b.id))[0];
      if(!free)throw Error('No free outcome');append(free.step);
    }
    if(session.current().pendingFree)throw Error('Free outcome budget exceeded');
  }
  function event(source,research){
    if(/^STR_START_(?:COUNTRY|LOCATION)_/.test(source)&&startEvents.size&&!startEvents.has(source))throw Error('Mixed start geography');
    const c=candidates().find(c=>c.kind==='event'&&c.source===source&&c.id===research);
    if(!c)throw Error('Event not available: '+source);
    append(c.step);if(/^STR_START_(?:COUNTRY|LOCATION)_/.test(source))startEvents.add(source);settleFree();
  }
  function receipt(source,item){
    const reward=session.itemRewards().find(r=>r.source===source&&(!item||Number(r.items[item])>0));
    if(!reward)throw Error('Fixed reward not available: '+source);
    const before={...session.current().items};append(reward.step);
    for(const [id,n] of Object.entries(reward.items))if(stock(session.current(),id)!==Number(before[id]||0)+n)throw Error('Receipt mismatch '+id);
    return copy(reward.items);
  }
  function facilities(functions){
    const missing=[...new Set(functions)].filter(f=>!session.current().baseFunctions.has(f)).sort();
    if(missing.length)append({type:'externalInputs',items:{},functions:missing,assumption:true,reason:'Required base functions; no item grant'});
  }
  function manufacture(item,recipe,count=1){
    if(!Number.isSafeInteger(count)||count<1)throw Error('Invalid batch count');
    const r=data.itemSupply?.[item]?.manufacture?.find(x=>x.id===recipe);
    if(!r||r.weight!==undefined||!Number.isSafeInteger(r.cost)||r.cost<0||!Number.isSafeInteger(r.quantity??r.count)||(r.quantity??r.count)<1)throw Error('No deterministic indexed recipe');
    const before={...session.current().items},cost=r.cost*count;
    const funds=session.current().funds;
    if(!Number.isFinite(funds)||funds<cost)throw Error('Manufacturing funds not established');
    append({type:'manufacture',item,recipe,count});
    const expected={...before};for(const [id,n] of Object.entries(r.requiredItems||{}))expected[id]=Number(expected[id]||0)-n*count;
    expected[item]=Number(expected[item]||0)+(r.quantity??r.count)*count;
    for(const [id,n] of Object.entries(expected))if(stock(session.current(),id)!==n)throw Error('Manufacturing stock mismatch '+id);
    if(session.current().funds!==funds-cost)throw Error('Manufacturing funds mismatch');
  }
  function research(id){
    const c=candidates().find(c=>c.kind==='lab'&&c.id===id&&!c.conditional);
    if(!c)throw Error('Laboratory target unavailable: '+id);
    const r=data.researchRules[id],item=r.needItem?(r.neededItem||id):null,before=item?stock(session.current(),item):null;
    append(c.step);const after=item?stock(session.current(),item):null;
    if(item&&after!==before-Number(r.destroyItem===true))throw Error('Specimen consumption mismatch '+id);
    settleFree();if(!active(session.current(),id))throw Error('Target inactive '+id);
    targets.push({research:id,item,before,after,destroyItem:r.destroyItem===true,end:tree.nodes.at(-1).id});
  }
  function finish(){
    if(!chain.length||!targets.length)throw Error('No completed chain targets');
    tree.summary={nodes:tree.nodes.length,addedThisBatch:chain.length,deepest:tree.nodes.length,equivalent:0,
      pending:tree.nodes.flatMap(n=>n.choices).filter(c=>c.status==='pending').length,discovered:new Set(tree.nodes.flatMap(n=>n.trace.added)).size};
    const ids=new Set(tree.nodes.flatMap(n=>n.trace.added));
    const pack={schema:base.schema,sourceVersion:base.sourceVersion,sourceHashes:copy(base.sourceHashes),actualGameCertified:false,exhaustive:false,
      engineRevision:'reward-chain-v1',policy:{...copy(base.policy),rewardRoutes:true,compactSelectedAncestry:true,externalAcquisition:'No new external items injected; seed assumptions retained'},
      derivedFrom:{sourceFile,rootId,seedId,seedNodes:oldPath.length,engineRevision:base.engineRevision},scenario,
      roots:[tree],rewardChain:chain,rewardChainTargets:targets,
      summary:{rootCandidates:1,producedRoots:1,nodes:tree.nodes.length,pending:tree.summary.pending,distinctDiscovered:ids.size,newNodes:chain.length,rewardTargets:targets.length},
      presentationNote:'One selected ancestry, not an exhaustive root catalogue. Actual delivery, geography and facilities remain conditional.'};
    validateRootPack(pack,data);
    const replay=replayRootNode(data,adapter.newForwardSession,tree,tree.nodes.at(-1).id);
    if(JSON.stringify(replay.current().items)!==JSON.stringify(session.current().items)||replay.current().funds!==session.current().funds)throw Error('Final replay mismatch');
    return pack;
  }
  return {event,receipt,facilities,manufacture,research,finish,current:()=>session.current(),candidates};
}
