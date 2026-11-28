// V155: controlled replays of training order, with no edits to soldier history.
// One growth action is moved, not duplicated, on the main comparison lanes.
// The separate post-Dreamlink recovery lane explicitly assumes a second
// opportunity to grow in battle and is not part of the single-growth comparison.
import assert from 'node:assert/strict';
const sum=v=>Object.values(v).reduce((a,b)=>a+b,0);
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const delta=(a,b)=>Object.fromEntries(Object.keys(b).map(k=>[k,b[k]-a[k]]));
export function continueDreamlinkOrder({entries,step,priorGraph,supply,data,stats}){
 assert.equal(priorGraph.convergence.policy,'branch-local-trophy-v154');
 const p=priorGraph.convergence,byId=new Map(priorGraph.nodes.map(n=>[n.id,n])),byWorld=new Map(entries.map(e=>[e.n.id,e]));
 const ancestry=[];let node=byId.get(p.end);assert(node);
 while(node.parent){assert(node.parentAction);ancestry.push({from:node.parent,to:node.id,action:node.parentAction});node=byId.get(node.parent);assert(node);}
 ancestry.reverse();
 const growthAt=ancestry.findIndex(x=>x.action.type==='conditionalCapGrowth'&&x.action.soldier==='origin');
 assert(growthAt>=0);assert.equal(ancestry.filter(x=>x.action.type==='conditionalCapGrowth').length,1);
 const training=ancestry.filter(x=>x.action.type==='transform'&&x.action.soldier==='origin').map(x=>x.action.transform);
 assert.equal(new Set(training).size,training.length);assert.equal(training.at(-1),'STR_DREAMLINK_TRAINING');
 const terminal=byWorld.get(p.end);assert(terminal);
 assert.deepEqual(stats(terminal.w).permanentStats,p.finalVector);
 const dream='STR_DREAMLINK_TRAINING',pariah='STR_PARIAH_TRAINING',culture='STR_PERSON_OF_CULTURE_TRAINING',sun='STR_SUN_WARRIORS_TRAINING',holy='STR_HOLY_WARRIOR_TRAINING';
 const growth=ancestry[growthAt].action,traces=[],rejected=[],blocked=[],lanes=[],replays=[];
 let entry=terminal,phase='baseline';
 const history=()=>entry.w.soldiers.find(s=>s.id==='origin').state.history;
 function attempt(action){
  const {w,n}=entry,r=step(w,n,action);
  if(!r.ok){rejected.push({lane:phase,from:n.id,action,reason:r.reason});return false;}
  if(r.n.id!==n.id)traces.push({lane:phase,from:n.id,to:r.n.id,action,added:r.n.researched.filter(k=>!n.researched.includes(k))});
  entry={w:r.w,n:r.n};return true;
 }
 function material(item,n=1){
  if((entry.w.items[item]||0)>=n)return true;
  const a=supply.action(entry.w,item,n);
  if(!a){blocked.push({lane:phase,item,minimum:n,reason:'no reachable source'});return false;}
  return attempt(a);
 }
 function train(id){
  if(history().has(id))return false;
  const t=data.transformations.find(x=>x.id===id);assert(t);
  if(!t.requires.every(k=>active(entry.w,k))||t.forbiddenPreviousTransformations.some(k=>history().has(k)))return false;
  if(!Object.entries(t.requiredItems||{}).every(([k,n])=>material(k,n)))return false;
  return attempt({type:'transform',soldier:'origin',transform:id});
 }
 function replay(deferGrowth){
  const first=deferGrowth?growthAt:ancestry.findIndex(t=>t.action.type==='transform');
  assert(first>=0);entry=byWorld.get(ancestry[first].from);assert(entry);
  const fork=entry.n.id,omitted=[],skippedSupply=[],replacement=[],begin=traces.length;
  phase=deferGrowth?'defer-growth-and-training':'defer-training-only';
  let replayed=0,failed=null;
  for(const t of ancestry.slice(first)){
   const a=t.action;
   if(a.type==='transform'||deferGrowth&&a.type==='conditionalCapGrowth'){omitted.push(a);continue;}
   // Reuse the actual action first. Extra inventory from deferred training
   // may make a historical supply unnecessary or change its proof.
   const isSupply=Number.isSafeInteger(a.minimum)&&typeof a.item==='string';
   if(isSupply&&(entry.w.items[a.item]||0)>=a.minimum){skippedSupply.push({item:a.item,minimum:a.minimum});replayed++;continue;}
   if(attempt(a)){replayed++;continue;}
   if(isSupply){
    const b=supply.action(entry.w,a.item,a.minimum);
    if(b&&JSON.stringify(a)!==JSON.stringify(b)&&attempt(b)){replacement.push({old:a,replacement:b});replayed++;continue;}
   }
   failed={originalFrom:t.from,action:a,reason:rejected.at(-1)?.reason};break;
  }
  const expected=byId.get(p.end),missingResearch=expected.researched.filter(k=>!entry.w.researched.has(k)),extraResearch=[...entry.w.researched].filter(k=>!expected.researched.includes(k));
  const disabledMatch=JSON.stringify([...entry.w.disabled].sort())===JSON.stringify(expected.disabled);
  const ok=!failed&&!missingResearch.length&&!extraResearch.length&&disabledMatch&&!entry.w.pendingFree;
  const rec={lane:phase,fork,end:entry.n.id,replayed,omitted,skippedSupply,replacement,accepted:traces.length-begin,failed,missingResearch,extraResearch,disabledMatch,ok,raw:stats(entry.w).raw,vector:stats(entry.w).permanentStats};
  replays.push(rec);return ok?entry:null;
 }
 const without=replay(true);
 const capFirst=without?null:replay(false);
 const ordinary=training.filter(x=>![dream,pariah,culture,sun,holy].includes(x));
 const original=training.filter(x=>x!==dream);
 const growthToken='@growth';
 function lane(name,common,order,{growthCount,expectedAll=true,optionalSecondGrowth=false}={}){
  if(!common)return;
  phase=name;entry=common;
  const initial=stats(entry.w),begin=traces.length,results=[];
  for(const id of order){
   const before=stats(entry.w);
   const ok=id===growthToken?attempt(growth):train(id);
   const after=stats(entry.w);
   results.push({id,ok,rawBefore:before.raw,rawAfter:after.raw,delta:delta(before.permanentStats,after.permanentStats)});
   if(!ok)break;
  }
  const final=stats(entry.w),missingTraining=training.filter(k=>!history().has(k)),count=order.filter(k=>k===growthToken).length;
  const complete=results.length===order.length&&results.every(r=>r.ok)&&(!expectedAll||missingTraining.length===0);
  lanes.push({lane:name,start:common.n.id,end:entry.n.id,initialVector:initial.permanentStats,initialSum:sum(initial.permanentStats),finalVector:final.permanentStats,finalRaw:final.raw,finalSum:sum(final.permanentStats),accepted:traces.length-begin,order,results,history:[...history()],missingTraining,complete,growthCount:complete?growthCount:null,plannedGrowthActions:count,optionalSecondGrowth,gameCertified:false,registered:false});
 }
 // Same research flags and same training list, exactly one conditional growth.
 lane('dream-first-growth-next',without,[dream,growthToken,...original],{growthCount:1});
 lane('dream-ordinary-before-growth',without,[dream,...ordinary,growthToken,culture,pariah,sun,holy],{growthCount:1});
 lane('dream-growth-ordinary-sun-holy-pariah',without,[dream,growthToken,...ordinary,sun,holy,culture,pariah],{growthCount:1});
 lane('ordinary-dream-growth-traits',without,[...ordinary,dream,growthToken,sun,holy,culture,pariah],{growthCount:1});
 lane('cap-first-dream-before-training',without||capFirst,[...(without?[growthToken]:[]),dream,...original],{growthCount:1});
 lane('cap-first-dream-traits-last',without||capFirst,[...(without?[growthToken]:[]),dream,...ordinary,sun,holy,culture,pariah],{growthCount:1});
 // Keep the prior path as a control. Do not remove or reapply Dreamlink.
 const priorBeforeDream=byWorld.get(ancestry.at(-1).from);assert(priorBeforeDream);
 const control={end:p.end,vector:p.finalVector,sum:p.finalSum,preDreamVector:stats(priorBeforeDream.w).permanentStats,preDreamSum:sum(stats(priorBeforeDream.w).permanentStats),growthCount:1};
 lane('late-dream-then-recovery',terminal,[growthToken],{growthCount:2,optionalSecondGrowth:true});
 const complete=lanes.filter(l=>l.complete&&!l.optionalSecondGrowth).sort((a,b)=>b.finalSum-a.finalSum||b.finalVector.tu-a.finalVector.tu);
 const best=complete[0]||null;
 return {policy:'branch-local-dreamlink-order-v155',control,training,common:without?.n.id??null,capCommon:capFirst?.n.id??null,replays,lanes,bestLane:best?.lane??null,end:best?.end??terminal.n.id,finalVector:best?.finalVector??p.finalVector,finalSum:best?.finalSum??p.finalSum,traces,rejected,blocked,accepted:traces.length,gameCertified:false,registered:false,scope:'conditional source reachability, one-growth controlled order comparison; second-growth recovery separately labeled'};
}
