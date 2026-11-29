// Targeted specimen routes: do not grant research or assume unknown supply silently.
import {validateRootPack,replayRootNode} from './root-route-browser.mjs';
const arr=x=>Array.isArray(x)?x:[];
const copy=x=>JSON.parse(JSON.stringify(x));
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const haveAll=(w,ids)=>arr(ids).every(id=>active(w,id));
const stock=(w,id)=>Number(w.items[id]||0);
const typeKey=c=>JSON.stringify([c.kind,c.id,c.source??null,c.script??null]);
const idOf=s=>s.research||s.id;
const knownCount=n=>Number.isSafeInteger(n)&&n>=0;
function plan(data,w,c){
  const items=Object.entries(c.missing?.items||{});
  if(items.length!==1||items[0][1]!==1)return null;
  const [item]=items[0],supply=data.itemSupply?.[item];
  if(!supply?.exists)return null;
  const labFunctions=arr(c.missing.functions);
  const recipes=arr(supply.manufacture).filter(r=>r.id&&haveAll(w,r.requires)&&
    knownCount(r.cost)&&Number.isSafeInteger(r.quantity??r.count)&&Number(r.quantity??r.count)>0&&
    Object.entries(r.requiredItems||{}).every(([id,n])=>knownCount(n)&&stock(w,id)>=n)&&
    !Object.keys(r.requiredItems||{}).includes(item));
  const options=recipes.map(r=>{
    const functions=[...new Set([...labFunctions,...arr(r.requiresBaseFunc).filter(f=>!w.baseFunctions.has(f))])].sort();
    const funds=Math.max(0,r.cost-Number(w.funds||0));
    const steps=[];
    if(functions.length||funds)steps.push({type:'externalInputs',items:{},functions,...(funds?{funds}:{}),assumption:true,
      reason:'Minimum manufacturing/lab prerequisites assumed for '+c.id});
    steps.push({type:'manufacture',item,recipe:r.id,count:1});
    return {kind:'manufacture',item,steps,score:100-functions.length*4-Math.min(10,funds/1000),
      evidence:{recipe:r.id,requires:arr(r.requires),requiresBaseFunc:arr(r.requiresBaseFunc),
        requiredItems:r.requiredItems||{},cost:r.cost,quantity:r.quantity??r.count,fundsAssumed:funds,functionsAssumed:functions}};
  });
  if(options.length)return options.sort((a,b)=>b.score-a.score||a.evidence.recipe.localeCompare(b.evidence.recipe))[0];
  // Purchase/loot/grant records are evidence of possible supply, not an executed acquisition.
  const buy=Number(supply.buyCost)>0&&haveAll(w,supply.buyRequires)&&haveAll(w,supply.generalRequires)&&
    !arr(supply.buyRequirements).length&&!supply.buyRequiresCountry&&
    arr(supply.buyRequiresBaseFunc).every(f=>w.baseFunctions.has(f));
  const loot=Number(supply.mapLoot?.sourceCount||0)>0;
  const grants=arr(supply.researchGrants),events=arr(supply.eventGrants);
  if(!buy&&!loot&&!grants.length&&!events.length)return null;
  const evidence=buy?{kind:'purchase-index',buyCost:supply.buyCost,buyRequires:arr(supply.buyRequires)}:
    loot?{kind:'map-loot-index',sourceCount:supply.mapLoot.sourceCount,examples:arr(supply.mapLoot.sources).slice(0,2)}:
    grants.length?{kind:'research-grant-index',count:grants.length,examples:grants.slice(0,2)}:
    {kind:'event-grant-index',count:events.length,examples:events.slice(0,2).map(e=>({event:e.event,scriptIds:e.scriptIds,grants:e.grants}))};
  return {kind:'external-assumption',item,evidence,score:40+(buy?12:loot?8:0)-labFunctions.length*3,
    steps:[{type:'externalInputs',items:{[item]:1},functions:labFunctions,assumption:true,
      reason:'Specimen acquisition NOT established; '+evidence.kind+' evidence for '+c.id}]};
}
function chooseTargets(data,adapter,base,excluded,maxSeeds){
  const index=adapter.makeForwardIndex(data),byTarget=new Map();
  for(const tree of base.roots){
    const seeds=tree.nodes.filter(n=>!n.pendingFree).sort((a,b)=>b.activeCount-a.activeCount||a.depth-b.depth||a.id-b.id).slice(0,maxSeeds);
    for(const seed of seeds){
      const session=replayRootNode(data,adapter.newForwardSession,tree,seed.id),w=session.current();
      for(const c of adapter.forwardCandidates(index,w)){
        if(c.kind!=='lab'||excluded.has(c.id)||!c.missing||!Object.keys(c.missing.items||{}).length)continue;
        const p=plan(data,w,c);if(!p)continue;
        const priority=p.score+Math.min(12,arr(data.researchRules[c.id]?.unlocks).length)*2-seed.depth*.15;
        const choice={root:tree.root.id,parent:seed.id,c,plan:p,priority};
        const old=byTarget.get(c.id);
        if(!old||priority>old.priority)byTarget.set(c.id,choice);
      }
    }
  }
  return [...byTarget.values()].sort((a,b)=>b.priority-a.priority||a.c.id.localeCompare(b.c.id));
}
export function produceSpecimenRoutes(data,adapter,base,{maxTargets=18,maxSeeds=4,excludedIds=[],sourceFile=null}={}){
  if(!Number.isSafeInteger(maxTargets)||maxTargets<1||maxTargets>200||!Number.isSafeInteger(maxSeeds)||maxSeeds<1||maxSeeds>30)
    throw Error('Invalid specimen route budget');
  validateRootPack(base,data);
  if(base.policy?.specimenRoutes)throw Error('Use an ordinary checkpoint as the seed');
  const pack=copy(base),index=adapter.makeForwardIndex(data),known=new Set([...excludedIds,...base.roots.flatMap(r=>r.nodes.flatMap(n=>n.trace.added))]);
  const targets=chooseTargets(data,adapter,base,known,maxSeeds),results=[],rejected=[];
  for(const t of targets){
    if(results.length>=maxTargets)break;
    if(known.has(t.c.id))continue;
    const tree=pack.roots.find(r=>r.root.id===t.root),seedTree=base.roots.find(r=>r.root.id===t.root);
    const session=replayRootNode(data,adapter.newForwardSession,seedTree,t.parent),staged=[];
    const append=step=>{
      const a=session.append(step);if(!a.ok)throw Error(a.reason);
      const w=session.current(),frontier=adapter.forwardCandidates(index,w);
      const counts={};for(const c of frontier){const k=c.kind==='free'||c.kind==='lab'&&!c.conditional?'executable':c.kind;counts[k]=(counts[k]||0)+1;}
      staged.push({step:copy(step),trace:copy(a.trace),activeCount:[...w.researched].filter(id=>!w.disabled.has(id)).length,
        pendingFree:!!w.pendingFree,frontierCounts:counts,newlyOpened:[],
        choices:frontier.filter(c=>c.kind==='free'||c.kind==='lab'&&!c.conditional).map(c=>({key:typeKey(c),step:copy(c.step),conditional:!!c.conditional,status:'pending'}))});
    };
    try{
      for(const step of t.plan.steps)append(step);
      const before=stock(session.current(),t.plan.item),rule=data.researchRules[t.c.id];
      if(before<1)throw Error('Specimen absent after acquisition');
      const ready=adapter.forwardCandidates(index,session.current()).find(c=>c.kind==='lab'&&c.id===t.c.id&&!c.conditional);
      if(!ready)throw Error('Laboratory requirements still not satisfied');
      append(ready.step);
      const after=stock(session.current(),t.plan.item);
      if(after!==before-Number(rule.destroyItem===true))throw Error('Specimen consumption mismatch');
      for(let i=0;session.current().pendingFree&&i<12;i++){
        const c=adapter.forwardCandidates(index,session.current()).find(c=>c.kind==='free');
        if(!c)throw Error('Pending free research has no valid outcome');
        append(c.step);
      }
      if(session.current().pendingFree||!active(session.current(),t.c.id))throw Error('Target not active after award resolution');
      let parent=t.parent;
      for(const n of staged){
        const p=tree.nodes[parent],existing=p.choices.find(c=>c.status==='pending'&&JSON.stringify(c.step)===JSON.stringify(n.step));
        const id=tree.nodes.length;
        tree.nodes.push({...n,id,parent,depth:p.depth+1,conditional:!!(p.conditional||n.trace.conditional)});
        const edge=existing||{key:'specimen:'+JSON.stringify(n.step),step:n.step,conditional:!!n.trace.conditional,status:'pending'};
        if(!existing)p.choices.push(edge);edge.status='produced';edge.child=id;parent=id;
      }
      for(const n of staged)for(const id of n.trace.added)known.add(id);
      results.push({research:t.c.id,root:t.root,seed:t.parent,end:parent,kind:t.plan.kind,item:t.plan.item,
        before,after,destroyItem:rule.destroyItem===true,evidence:t.plan.evidence,addedNodes:staged.length});
    }catch(e){rejected.push({research:t.c.id,root:t.root,seed:t.parent,reason:e.message});}
  }
  const baseNodes=base.roots.reduce((a,r)=>a+r.nodes.length,0);
  pack.policy={...pack.policy,specimenRoutes:true,externalAcquisition:'explicit targeted assumptions only; purchase/loot/grant not executed'};
  pack.derivedFrom={sourceFile,baseNodes,engineRevision:base.engineRevision};
  pack.engineRevision='specimen-route-v1';pack.specimenRoutes=results;pack.specimenRejected=rejected;
  pack.presentationNote='Derived checkpoint: original seed nodes preserved. New specimen paths replay manufacture or explicit externalInputs; no gameplay certification.';
  for(const r of pack.roots){
    const counts=r.nodes.flatMap(n=>n.choices);
    r.summary={...r.summary,nodes:r.nodes.length,addedThisBatch:r.nodes.length-(base.roots.find(t=>t.root.id===r.root.id)?.nodes.length||0),
      deepest:r.nodes.reduce((d,n)=>Math.max(d,n.depth),0),pending:counts.filter(c=>c.status==='pending').length,
      discovered:new Set(r.nodes.flatMap(n=>n.trace.added)).size};
  }
  const ids=new Set(pack.roots.flatMap(r=>r.nodes.flatMap(n=>n.trace.added)));
  pack.summary={...pack.summary,nodes:pack.roots.reduce((a,r)=>a+r.nodes.length,0),
    pending:pack.roots.reduce((a,r)=>a+(r.summary?.pending||0),0),distinctDiscovered:ids.size,
    newNodes:results.reduce((a,r)=>a+r.addedNodes,0),specimenTargets:results.length,
    manufactureTargets:results.filter(r=>r.kind==='manufacture').length,externalTargets:results.filter(r=>r.kind==='external-assumption').length,
    consideredTargets:targets.length,rejectedTargets:rejected.length};
  return pack;
}
