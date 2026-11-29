// V180: explicit conditional repeat-research rewards; preserve prior candidates.
export function buildRepeatAwareRoutes(conditions,data,{baseline=null,maxAttempts=14000,maxDepth=130,maxActions=1500,maxVariants=12}={}){
 const arr=v=>Array.isArray(v)?v:typeof v==="string"&&v?[v]:[],uniq=a=>[...new Set(a)];
 const rules=data.researchRules, trans=new Map(data.transformations.map(t=>[t.id,t]));
 if(conditions.sourceFingerprint!==data.meta.source.metadataSha256)throw Error("source fingerprint mismatch");
 const incoming=new Map(),add=(id,m)=>{if(typeof id!=="string"||!id)return;if(!incoming.has(id))incoming.set(id,[]);incoming.get(id).push(m);};
 for(const [source,r] of Object.entries(rules)){
  for(const target of arr(r.unlocks))add(target,{kind:"unlock",source});
  for(const target of arr(r.lookup))add(target,{kind:"lookup",source});
  for(const target of arr(r.getOneFree))add(target,{kind:"free",source});
  for(const [guard,ids] of Object.entries(r.getOneFreeProtected||{}))for(const target of arr(ids))add(target,{kind:"protected",source,guard});
  for(const target of arr(r.reenables))add(target,{kind:"reenable",source});
 }
 const methods=new Map();
 function choices(id){
  if(methods.has(id))return methods.get(id);
  const r=rules[id],result=[];
  if(r&&id!=="STR_UNAVAILABLE"){
   const hard=arr(r.requires),deps=arr(r.dependencies);
   result.push({kind:"lab",source:id,needs:uniq([...hard,...deps])});
   for(const m of incoming.get(id)||[]){
    if(m.kind==="unlock")result.push({...m,needs:uniq([...hard,m.source])});
    if(m.kind==="lookup"||m.kind==="free"||m.kind==="protected")result.push({...m,needs:uniq([...(m.guard?[m.guard]:[]),m.source])});
   }
  }
  methods.set(id,result);return result;
 }
 // Fixed-point lower-bound-style ranking, NOT an exact cost or an admissible optimizer.
 const estimate=new Map();
 for(let i=0;i<40;i++){
  let changed=false;
  for(const id of Object.keys(rules)){
   let best=estimate.get(id)??Infinity;
   for(const m of choices(id)){
    if(m.needs.includes(id)||m.needs.some(x=>x==="STR_UNAVAILABLE"))continue;
    const vals=m.needs.map(x=>estimate.get(x)??Infinity);
    if(vals.some(x=>!Number.isFinite(x)))continue;
    const cost=1+(m.kind==="free"||m.kind==="protected"?3:m.kind==="unlock"||m.kind==="lookup"?1:0)+vals.reduce((a,b)=>a+b,0);
    if(cost<best)best=cost;
   }
   if(best<(estimate.get(id)??Infinity)){estimate.set(id,best);changed=true;}
  }
  if(!changed)break;
 }
 const records={},summary={paths:0,uses:0,byKind:{},usesByKind:{},completedSteps:0,actionCount:0,assumedFree:0,zeroCost:0,recovered:0,recoveredUses:0,advanced:0,advancedUses:0,preserved:0,attempted:0,repeatAssumed:0};
 function mandatoryClosure(path){
  const roots=uniq(path.flatMap(id=>arr(trans.get(id)?.requires))),seen=new Set(),queue=roots.slice();
  for(let i=0;i<queue.length;i++){
   const id=queue[i];if(seen.has(id)||id==="STR_UNAVAILABLE")continue;seen.add(id);
   const methods=choices(id).filter(m=>!m.needs.includes(id)&&!m.needs.includes("STR_UNAVAILABLE"));
   if(!methods.length)continue;
   // A topic common to all indexed acquisition methods is a nominal mandatory gate.
   // External event/mission methods are not modeled.
   for(const need of methods[0].needs)if(methods.every(m=>m.needs.includes(need))&&!seen.has(need))queue.push(need);
  }
  return seen;
 }
 const active=(s,id)=>s.active.has(id)&&!s.closed.has(id);
 function clone(s){return {active:new Set(s.active),closed:new Set(s.closed),ever:new Set(s.ever),actions:s.actions.slice()};}
 function plan(path,protectedIds=new Set(),strategy='unprotected'){
  let attempts=0,limited=false,stage=0,last=null;const issues=new Map();
  function note(code,id){const key=stage+"|"+code+"|"+id;if(!issues.has(key)&&issues.size<160)issues.set(key,{beforeStep:stage,code,id});}
  function finish(s,id,kind,source=null,guard=null,lookupStack=new Set()){
   if(active(s,id))return true;
   if(!rules[id]||id==="STR_UNAVAILABLE"||s.closed.has(id)||s.actions.length>=maxActions||lookupStack.has(id)){if(s.actions.length>=maxActions)limited=true;return false;}
   // Completion of an already removed flag is not assumed to repeat its effects.
   if(s.ever.has(id)){note("repeat-after-closure-unproven",id);return false;}
   const r=rules[id];
   const harmful=arr(r.disables).find(x=>protectedIds.has(x)&&x!==id);
   if(harmful){note("future-required-research-protected",harmful);return false;}
   s.active.add(id);s.ever.add(id);
   for(const x of arr(r.disables)){s.active.delete(x);s.closed.add(x);}
   for(const x of arr(r.reenables))s.closed.delete(x);
   s.actions.push([id,kind,source,guard]);
   const next=new Set([...lookupStack,id]);
   // Record compulsory lookup results, where the target can be newly completed.
   for(const target of arr(r.lookup)){
    if(active(s,target))continue;
    if(!finish(s,target,"lookup",id,null,next)){note("lookup-not-resolved",target);return false;}
   }
   return true;
  }
  function acquire(id,s,stack=[],depth=0){
   if(active(s,id))return s;
   if(++attempts>maxAttempts||depth>maxDepth||s.actions.length>=maxActions){limited=true;note("bounded-search",id);return null;}
   if(id==="STR_UNAVAILABLE"||!rules[id]){note("missing-or-internal-rule",id);return null;}
   if(stack.includes(id)){note("dependency-cycle",id);return null;}
   const next=[...stack,id],r=rules[id];
   if(s.closed.has(id)){
    const recovery=(incoming.get(id)||[]).filter(m=>m.kind==="reenable"&&m.source!==id&&!s.ever.has(m.source)&&!next.includes(m.source));
    for(const m of recovery.slice(0,maxVariants)){
     const recovered=acquire(m.source,clone(s),next,depth+1);
     if(recovered&&!recovered.closed.has(id)){
      const found=acquire(id,recovered,stack,depth+1);if(found)return found;
     }
     if(attempts>maxAttempts)break;
    }
    note("closed-research",id);return null;
   }
   const order=choices(id).map((m,i)=>{
    let n=1+(m.kind==="free"||m.kind==="protected"?4:m.kind==="unlock"||m.kind==="lookup"?1:0);
    for(const x of m.needs){if(active(s,x))continue;n+=estimate.get(x)??1e8;if(next.includes(x))n+=1e10;if(s.closed.has(x))n+=1e6;if(arr(rules[x]?.disables).includes(id))n+=1e7;}
    if(m.kind==="lookup"&&s.ever.has(m.source))n+=1e9;
    if((m.kind==="free"||m.kind==="protected")&&s.ever.has(m.source))n+=8;
    for(const x of uniq([m.source,...m.needs]))if(arr(rules[x]?.disables).some(y=>protectedIds.has(y)&&y!==x))n+=1e10;
    return {m,n,i};
   }).sort((a,b)=>a.n-b.n||a.i-b.i);
   for(const {m} of order.slice(0,maxVariants)){
    if(attempts>maxAttempts)break;
    let state=clone(s),ok=true;
    // Acquire protected guard before its source. Do not invent a retroactive reward.
    const grant=["lookup","free","protected"].includes(m.kind);
    if(m.kind==="lookup"&&state.ever.has(m.source)){note("source-already-used",m.source);continue;}
    for(const need of m.needs){
     if(active(state,id))return state;
     if(active(state,need))continue;
     const result=acquire(need,state,next,depth+1);
     if(!result){ok=false;break;}
     state=result;
    }
    if(!ok)continue;
    if(active(state,id))return state;
    if(state.closed.has(id)||!m.needs.every(n=>active(state,n))){note("prerequisite-closed-during-acquisition",id);continue;}
    if(m.kind==="lookup"){note("lookup-source-did-not-award",id);continue;}
    if(grant){
     // A newly completed source may supply one candidate. If the source
     // was used earlier, model an explicit conditional repeat research action.
     // Do NOT replay the original disables, reenables or lookup on repeat.
     const sourceRule=rules[m.source];
     if(!sourceRule||!active(state,m.source)||(m.guard&&!active(state,m.guard)))continue;
     const recent=state.actions.slice(s.actions.length);
     const fresh=recent.some(a=>a[0]===m.source)&&!recent.some(a=>["free","protected"].includes(a[1])&&a[2]===m.source);
     const candidates=uniq([...arr(sourceRule.getOneFree),...Object.entries(sourceRule.getOneFreeProtected||{}).flatMap(([guard,ids])=>active(state,guard)?arr(ids):[])]).filter(x=>!state.ever.has(x)&&!state.closed.has(x)&&x!=="STR_UNAVAILABLE");
     if(!candidates.includes(id)){note("free-candidate-unavailable",id);continue;}
     // Conservative handling: sequential grants are not selectable.
     if(sourceRule.sequentialGetOneFree&&candidates[0]!==id){note("sequential-free-not-next",id);continue;}
     if(!fresh){
      const labGate=arr(sourceRule.requires).every(x=>active(state,x))&&(arr(sourceRule.dependencies).every(x=>active(state,x))||(incoming.get(m.source)||[]).some(x=>x.kind==="unlock"&&active(state,x.source)));
      if(!(sourceRule.cost>0)||!labGate||state.actions.length+2>maxActions){note("repeat-source-lab-access-unproven",m.source);continue;}
      state.actions.push([m.source,"repeat-free-assumed",null,null]);
     }
    }
    const kind=m.kind==="lab"?(r.cost===0?"auto-assumed":"lab"):m.kind==="unlock"?(r.cost===0?"unlock-auto-assumed":"unlock"):m.kind;
    if(finish(state,id,kind,m.source===id?null:m.source,m.guard||null)&&active(state,id))return state;
   }
   note("no-selected-method",id);return null;
  }
  let s={active:new Set(),closed:new Set(),ever:new Set(),actions:[]},segments=[],completed=0;
  for(let i=0;i<path.length;i++){
   stage=i+1;const t=trans.get(path[i]);if(!t)throw Error("unknown transformation "+path[i]);
   const goals=uniq(arr(t.requires)),start=s.actions.length;
   // Try the listed order and its reverse from the same pre-training state.
   const permutations=[goals,...(goals.length>1?[goals.slice().reverse()]:[])];
   let found=null;
   for(const seq of permutations){
    let trial=clone(s),ok=true;
    for(const id of seq){const next=acquire(id,trial);if(!next){ok=false;last=id;break;}trial=next;}
    if(ok&&goals.every(id=>active(trial,id))){found=trial;break;}
    if(ok){last=goals.find(id=>!active(trial,id));note("simultaneous-requirements-not-retained",last);}
    if(attempts>maxAttempts)break;
   }
   if(!found)break;
   s=found;completed++;
   segments.push({beforeStep:stage,actions:s.actions.slice(start),required:goals});
  }
  const kind=completed===path.length?"nominal-expanded":limited?"search-limit":"unresolved";
  return {kind,completedSteps:completed,attempts,strategy,protectedIds:[...protectedIds].sort(),segments,failedTarget:kind==="nominal-expanded"?null:last,issues:kind==="nominal-expanded"?[]:[...issues.values()].filter(x=>x.beforeStep===stage).slice(-20),actionCount:s.actions.length,assumedFree:s.actions.filter(a=>a[1]==="free"||a[1]==="protected").length,zeroCost:s.actions.filter(a=>a[1]==="auto-assumed"||a[1]==="unlock-auto-assumed").length,repeatAssumed:s.actions.filter(a=>a[1]==="repeat-free-assumed").length};
 }
 for(const [key,row] of Object.entries(conditions.records)){
  const old=baseline?.records?.[key];
  if(old&&(old.path.join("|")!==key||old.uses!==row.uses))throw Error("baseline route mismatch "+key);
  let result=old,repair=[];
  if(!old||old.kind!=="nominal-expanded"){
   summary.attempted++;
   const mandatory=mandatoryClosure(row.path);
   const diagnostic=new Set(arr(old?.issues).filter(x=>x.code==="closed-research").map(x=>x.id));
   const direct=new Set(row.path.flatMap(id=>arr(trans.get(id)?.requires)));
   const plans=[["mandatory-protected",mandatory],["diagnostic-protected",new Set([...direct,...diagnostic])],["unprotected-expanded",new Set()]];
   const seen=new Set();
   for(const [strategy,protect] of plans){
    const signature=[...protect].sort().join("|");
    if(seen.has(signature))continue;seen.add(signature);
    const candidate=plan(row.path,protect,strategy);
    repair.push({strategy,kind:candidate.kind,completedSteps:candidate.completedSteps,attempts:candidate.attempts,failedTarget:candidate.failedTarget});
    // Never demote a saved baseline or replace an equally advanced partial result just for a shorter action list.
    if(!result||candidate.completedSteps>result.completedSteps||candidate.kind==="nominal-expanded"&&result.kind!=="nominal-expanded")result=candidate;
    if(result.kind==="nominal-expanded")break;
   }
   if(old&&result.kind==="nominal-expanded"){summary.recovered++;summary.recoveredUses+=row.uses;}
   else if(old&&result.completedSteps>old.completedSteps){summary.advanced++;summary.advancedUses+=row.uses;}
  }
  if(result===old)summary.preserved++;
  records[key]={...result,path:row.path,uses:row.uses,baselineKind:old?.kind??null,baselineCompletedSteps:old?.completedSteps??null,repair};
  summary.paths++;summary.uses+=row.uses;summary.byKind[result.kind]=(summary.byKind[result.kind]||0)+1;summary.usesByKind[result.kind]=(summary.usesByKind[result.kind]||0)+row.uses;summary.completedSteps+=result.completedSteps;summary.actionCount+=result.actionCount;summary.assumedFree+=result.assumedFree;summary.zeroCost+=result.zeroCost;summary.repeatAssumed+=result.repeatAssumed||0;
 }
 return {schema:"xpz-indirect-route-candidates-v180",sourceFingerprint:conditions.sourceFingerprint,sourceFileSha256:conditions.sourceFileSha256,gameCertified:false,actionColumns:["researchId","method","sourceId","guardId"],scope:"Bounded, empty-research-state nominal candidates. V180 preserves complete V179 candidates, expands bounded search, and permits explicit conditional repeats for still-available free research candidates. Repeat research does not replay original side effects. Research-lab visibility and actual random awards remain unverified. Enforces selected lab prerequisites and direct disables/reenables; free grants, zero-cost activation, facility/specimen availability and timing are assumptions. No event/mission acquisition, native engine, campaign starting research, origin acquisition, material or score simulation. Unresolved does not mean impossible.",limits:{maxAttempts,maxDepth,maxActions,maxVariants},summary,records};
}
