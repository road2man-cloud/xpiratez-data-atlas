// Reuse a valid precomputed research route without retaining avoidable external item assumptions.
// Only the display candidate is rewritten; stored seeds and career ledgers stay intact.
export function reviewSeedSupply(history,data,finite){
 let externalUnits=0,firstFiniteAt=null,upgradeableUnits=0;
 for(const [i,row] of history.entries()){
  if(row.step?.type!=='externalInputs')continue;
  for(const [id,n] of Object.entries(row.step.items||{})){
   if(!Number.isSafeInteger(n)||n<=0)continue;
   externalUnits+=n;
   const s=data.itemSupply?.[id];
   if(finite(data,id)){
    if(firstFiniteAt===null)firstFiniteAt=i;
    upgradeableUnits+=n;
   }else if(s?.exists&&(s.buyCost>0||s.manufacture?.length||s.researchGrants?.length||s.eventGrants?.length))upgradeableUnits+=n;
  }
 }
 return {externalUnits,upgradeableUnits,firstFiniteAt};
}

// Shared acceptance gate for both the canonical retry and its caller.
export function seedStockConflict(session,id,goal,start,preserved,keepUndiscovered=[]){
 const mark=session.actionCount?.()??session.history().length,w=session.current();
 if(mark<start||Number(w.items?.[id]||0)<goal)return '목표 표본 재고 미충족';
 if(w.pendingFree)return '무료 연구 지급 미처리';
 const closed=preserved.filter(x=>!w.researched.has(x)||w.disabled.has(x));
 if(closed.length)return '기존 활성 연구 폐쇄 충돌: '+closed.join(', ');
 const premature=keepUndiscovered.filter(x=>w.researched.has(x));
 if(premature.length)return '후속 원장 연구의 조기 완료 충돌: '+premature.join(', ');
 if(session.history().slice(start).some(({step})=>step?.type==='externalInputs'&&Object.keys(step.items||{}).length))
  return '새 외부 표본 확보 가정 금지';
 return null;
}

// Use the canonical stock planner transactionally; the old prefix remains untouched.
export function tryCanonicalSeedStock(session,id,goal,acquireStock,hints={}){
 const mark=()=>session.actionCount?.()??session.history().length;
 const start=mark(),w=session.current(),active=x=>session.current().researched.has(x)&&!session.current().disabled.has(x);
 if(typeof acquireStock!=='function'||!Number.isSafeInteger(goal)||goal<1||goal>1000000||w.pendingFree)return false;
 const preserved=[...w.researched].filter(active);
 let accepted=false;
 try{
  const result=acquireStock(session,id,goal,{...hints,preferOpen:[...new Set([...preserved,...(hints.preferOpen||[])])]});
  accepted=result?.kind==='conditional-replayed'&&!seedStockConflict(session,id,goal,start,preserved,hints.keepUndiscovered||[]);
  return accepted;
 }catch{return false;}
 finally{if(!accepted)while(mark()>start)session.undo();}
}

// A moved laboratory completion must be an exact, independently replayed
// direct action, not an active flag acquired by a different method.
export function reusableSeedResearchIndex(rows,step,trace,claimed,canReuse){
 if(typeof canReuse!=='function'||step?.type!=='research'||!canReuse(step)||!trace?.added?.includes(step.id))return -1;
 const sameEffects=(a,b)=>['added','removed','closed','reopened'].every(key=>{
  const x=a?.[key],y=b?.[key];return Array.isArray(x)&&Array.isArray(y)&&JSON.stringify([...x].sort())===JSON.stringify([...y].sort());
 });
 const candidates=[];
 for(const [i,row] of rows.entries()){
  const a=row.step;
  if(claimed.has(i)||a?.type!=='research'||a.id!==step.id||!canReuse(a)||
     !row.trace?.added?.includes(step.id)||!sameEffects(row.trace,trace)||
     !!row.trace.conditional!==!!trace.conditional||
     !row.chronology?.some(e=>e.kind==='complete'&&e.id===step.id&&e.method==='research'))continue;
  candidates.push(i);
 }
 return candidates.length===1?candidates[0]:-1;
}

// Preserve original reward occurrences across inserted supply actions.
export function createSeedReceiptLedger(steps,session,{canReuseResearch=null}={}){
 const mapped=new Map(),reserved=new Map(),claimed=new Set();
 let reused=0;
 const identity=s=>JSON.stringify([s.sourceType,s.source,s.script??null]);
 for(const [i,s] of steps.entries()){
  if(s?.type!=='collectItemReward')continue;
  const at=s.sourceIndex;
  if(!Number.isSafeInteger(at)||at<0||at>=i||steps[at]?.type==='collectItemReward'||s.assumeDelivery!==true||
     !['research','event'].includes(s.sourceType)||typeof s.source!=='string'||!s.source||typeof s.receiptKey!=='string'||!s.receiptKey)return null;
  if(!reserved.has(at))reserved.set(at,new Set());
  const key=identity(s);
  if(reserved.get(at).has(key))return null;
  reserved.get(at).add(key);
 }
 const protectedReceipt=s=>{
  if(s?.type!=='collectItemReward')return false;
  for(const [old,now] of mapped)if(now===s.sourceIndex&&reserved.get(old)?.has(identity(s)))return true;
  return false;
 };
 const itemRewards=()=>session.itemRewards?.()||[];
 const guarded={...session,
  itemRewards:()=>itemRewards().filter(r=>!protectedReceipt(r.step)),
  append:step=>protectedReceipt(step)?{ok:false,reason:'기존 원장의 예정된 보상 수령 출처 보존'}:session.append(step)
 };
 function appendOriginal(step,i,trace=null){
  const now=session.actionCount?.()??session.history().length;
  if(step.type==='research'&&trace?.added?.includes(step.id)&&canReuseResearch?.(step)&&session.current().researched.has(step.id)&&!session.current().disabled.has(step.id)){
   if(session.current().pendingFree)return false;
   const rows=session.chronologicalHistory?.()||session.history();
   const at=reusableSeedResearchIndex(rows,step,trace,claimed,canReuseResearch);
   if(at<0)return false;
   // A reserved receipt cannot be silently replaced by an earlier draw or
   // by a receipt that the supply expansion has already consumed.
   const available=itemRewards();
   if([...(reserved.get(i)||[])].some(key=>available.filter(r=>r.step?.sourceIndex===at&&identity(r.step)===key).length!==1))return false;
   claimed.add(at);if(reserved.has(i))mapped.set(i,at);reused++;return true;
  }
  if(step.type==='collectItemReward'){
   const source=mapped.get(step.sourceIndex);
   if(source===undefined||source>=now)return false;
   // Bind to the exact preserved original source action, never a different
   // earlier payout. Receipt keys can change when occurrences are inserted.
   const options=itemRewards().filter(r=>r.step?.sourceIndex===source&&identity(r.step)===identity(step));
   if(options.length!==1||!session.append(options[0].step).ok)return false;
  }else if(!session.append(step).ok)return false;
  claimed.add(now);if(reserved.has(i))mapped.set(i,now);
  return true;
 }
 return {guarded,appendOriginal,reusedResearch:()=>reused};
}

export function upgradeSeedSupply(steps,data,target,newSession,purchase,finite,{acquireStock=null,maxCanonicalCalls=4,canReuseResearch=null}={}){
 if(!Array.isArray(steps))return null;
 const session=newSession(data),baseline=newSession(data),history=()=>session.chronologicalHistory?.()||session.history();
 const receipts=createSeedReceiptLedger(steps,session,{canReuseResearch});if(!receipts)return null;
 const mark=()=>session.actionCount?.()??session.history().length;
 const rollback=n=>{while(mark()>n)session.undo();};
 const active=id=>session.current().researched.has(id)&&!session.current().disabled.has(id);
 const stock=(id,w=session.current())=>Number(w.items?.[id]||0);
 const list=x=>Array.isArray(x)?x:[];
 const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
 let substitutions=0,canonicalCalls=0,canonicalExpansions=0;
 const callLimit=Math.min(8,Math.max(0,Number.isSafeInteger(maxCanonicalCalls)?maxCanonicalCalls:4));
 for(const [stepIndex,step] of steps.entries()){
  const originalBefore=baseline.current();
  const originalResult=baseline.append(step);if(!originalResult.ok)return null;
  // Source-conditioned map recovery is indivisible evidence.
  if(step.type!=='externalInputs'||!Object.keys(step.items||{}).length||Object.hasOwn(step,'mapLootEvidence')){
   if(!receipts.appendOriginal(step,stepIndex,originalResult.trace))return null;
   continue;
  }
  const entries=Object.entries(step.items);
  if(entries.some(([,n])=>!valid(n)))return null;
  // Preserve the original inventory boundary, including quantities already
  // reserved by the old route. Recompute deficits after each material use.
  const wanted=Object.fromEntries(entries.map(([id,n])=>[id,stock(id,originalBefore)+n]));
  if(Object.values(wanted).some(n=>!Number.isSafeInteger(n)||n<1))return null;
  if((step.functions||[]).length||step.funds){
   if(!session.append({...step,items:{}}).ok)return null;
  }
  let visits=0;
  const visiting=new Set(),canonicalTried=new Set();
  // Bounded, transactional acquisition on the SAME forward session. Nested
  // attempts never inject unproven items. Failed recipes roll back receipts,
  // money, functions, intermediate batches and their consumed ingredients.
  function acquire(id,goal,depth=0,allowPartial=false){
   if(stock(id)>=goal)return true;
   if(!Number.isSafeInteger(goal)||depth>5||visits++>=96||visiting.has(id)||session.current().pendingFree)return false;
   const start=mark(),initial=stock(id);
   visiting.add(id);
   try{
    for(const reward of receipts.guarded.itemRewards()){
     if(stock(id)>=goal)break;
     if(!(reward.items?.[id]>0))continue;
     const n=mark(),before=stock(id);
     if(!receipts.guarded.append(reward.step).ok||stock(id)<=before)rollback(n);
    }
    for(const recipe of list(data.itemSupply?.[id]?.manufacture).slice(0,6)){
     if(stock(id)>=goal)break;
     if(visits++>=96)break;
     if(!recipe?.id||!valid(recipe.quantity)||!Number.isSafeInteger(recipe.cost)||recipe.cost<0||
        recipe.requires!=null&&!Array.isArray(recipe.requires)||
        recipe.requiresBaseFunc!=null&&!Array.isArray(recipe.requiresBaseFunc)||!list(recipe.requires).every(active))continue;
     const ingredients=recipe.requiredItems??{};
     if(typeof ingredients!=='object'||Array.isArray(ingredients))continue;
     const materials=Object.entries(ingredients);
     if(materials.some(([item,q])=>visiting.has(item)||!valid(q)))continue;
     const n=mark(),before=stock(id),seen=new Set();
     let ok=true;
     for(let pass=0;stock(id)<goal;pass++){
      const units=Math.ceil((goal-stock(id))/recipe.quantity);
      if(!valid(units)||units>100||materials.some(([,q])=>!valid(q*units))){ok=false;break;}
      const missing=materials.find(([item,q])=>stock(item)<q*units);
      if(!missing)break;
      const state=JSON.stringify([units,materials.map(([item])=>stock(item))]);
      if(pass>=Math.min(24,Math.max(4,materials.length*3))||seen.has(state)||visits>=96){ok=false;break;}
      seen.add(state);
      if(!acquire(missing[0],missing[1]*units,depth+1)){ok=false;break;}
     }
     if(ok&&stock(id)>=goal)break;
     const units=Math.ceil((goal-stock(id))/recipe.quantity),cost=recipe.cost*units;
     if(!ok||!valid(units)||units>100||!Number.isSafeInteger(cost)||cost>1000000000||
        materials.some(([item,q])=>!valid(q*units)||stock(item)<q*units)||!list(recipe.requires).every(active)){
      rollback(n);continue;
     }
     const functions=list(recipe.requiresBaseFunc).filter(f=>!session.current().baseFunctions.has(f));
     const funded=(!functions.length&&!cost)||session.append({type:'externalInputs',items:{},functions,funds:cost,assumption:true,reason:'표본 제조 추가 자금·기지 기능 가정: '+recipe.id}).ok;
     if(!funded||!session.append({type:'manufacture',item:id,recipe:recipe.id,count:units}).ok||stock(id)<=before){rollback(n);continue;}
    }
    if(stock(id)<goal){
     const p=purchase(data,id,goal-stock(id));
     if(p&&p.research.every(active)){
      const n=mark(),before=stock(id),functions=p.functions.filter(f=>!session.current().baseFunctions.has(f));
      if(!session.append({type:'externalInputs',items:{},functions,funds:p.cost,assumption:true,reason:'표본 구매 추가 자금·기지 기능 가정: '+id}).ok||
         !session.append({type:'purchaseSpecimen',item:id,count:p.count,assumeAvailability:true}).ok||stock(id)<=before)rollback(n);
     }
    }
    // The cheap stock path is exhausted. Let the SAME canonical planner
    // used by research/manufacture details unlock prerequisites and settle
    // their free awards, events and intermediate material consumption.
    if(stock(id)<goal&&depth===0&&valid(goal)&&acquireStock&&canonicalCalls<callLimit&&!canonicalTried.has(id)){
     canonicalTried.add(id);canonicalCalls++;
     const suffix=steps.slice(stepIndex+1);
     const later=suffix.filter(a=>a.type==='research'||a.type==='repeatResearch').map(a=>a.id).filter(Boolean);
     // A non-movable original lab must still be executable at its authored
     // position. Do not select an early free/lookup/other completion instead.
     const keepUndiscovered=[...new Set(suffix.filter(a=>a.type==='research'&&a.id&&!canReuseResearch?.(a)&&!session.current().researched.has(a.id)).map(a=>a.id))].slice(0,64);
     if(tryCanonicalSeedStock(receipts.guarded,id,goal,acquireStock,{preferOpen:[...new Set([target,...later])].slice(0,64),avoidActive:[...new Set(later.filter(x=>!active(x)))].slice(0,64),keepUndiscovered}))canonicalExpansions++;
    }
    if(stock(id)>=goal||allowPartial&&stock(id)>initial)return true;
    rollback(start);return false;
   }finally{visiting.delete(id);}
  }
  // A later recipe may consume an earlier credited specimen. Revisit the
  // whole boundary, then charge only the actual remaining external units.
  const states=new Set();
  for(let pass=0;pass<4&&visits<96;pass++){
   const state=JSON.stringify(entries.map(([id])=>stock(id)));
   if(states.has(state))break;
   states.add(state);
   for(const [id] of entries)if(stock(id)<wanted[id])acquire(id,wanted[id],0,true);
   if(entries.every(([id])=>stock(id)>=wanted[id]))break;
  }
  const leftovers={};
  for(const [id,originalCount] of entries){
   const missing=Math.max(0,wanted[id]-stock(id));
   // Never hide a prior stock loss by injecting MORE than the original
   // external action, and never invent additional finite event stock.
   if(!Number.isSafeInteger(missing)||missing>originalCount||missing&&finite(data,id))return null;
   if(missing)leftovers[id]=missing;
   substitutions+=originalCount-missing;
  }
  if(Object.keys(leftovers).length&&!session.append({...step,items:leftovers,functions:[],funds:0}).ok)return null;
  if(entries.some(([id])=>stock(id)<wanted[id]))return null;
 }
 const original=baseline.current(),world=session.current();
 if(!substitutions||!active(target)||world.pendingFree||original.pendingFree||
    [...original.researched].some(id=>!original.disabled.has(id)&&!active(id)))return null;
 return {kind:'conditional-replayed',target,history:history(),remaining:[],reason:null,
  activeResearch:[...world.researched].filter(id=>!world.disabled.has(id)),
  actualGameCertified:false,finalAdmission:false,precomputed:true,supplySubstitutions:substitutions,supplyResearchExpansions:canonicalExpansions,reusedResearchCompletions:receipts.reusedResearch()};
}

// Bounded optimization of existing single-target resource assumptions.
export function compactSeedResources(result,data,newSession,{maxActions=128,maxTrials=8}={}){
 if(result?.kind!=='conditional-replayed'||!Array.isArray(result.history)||result.history.length>maxActions||!result.history.length)return result;
 const original=result.history.map(x=>x.step);
 const valid=n=>Number.isSafeInteger(n)&&n>0;
 const eligible=s=>s?.type==='externalInputs'&&s.assumption===true&&
  Object.keys(s).every(k=>['type','items','functions','funds','assumption','reason'].includes(k))&&
  (s.items==null||typeof s.items==='object'&&!Array.isArray(s.items)&&Object.values(s.items).every(valid))&&
  (s.functions==null||Array.isArray(s.functions))&&(s.funds==null||Number.isSafeInteger(s.funds)&&s.funds>=0);
 // Never resize stochastic outcomes, event receipts or source-conditioned
 // recovery. A fixed recipe is already checked by the authoritative replay.
 function acquisition(s){
  if(!s||!valid(s.count)||s.count<2||typeof s.item!=='string')return null;
  const supply=data.itemSupply?.[s.item];
  if(s.type==='manufacture'&&Object.keys(s).every(k=>['type','item','recipe','count'].includes(k))){
   const recipes=Array.isArray(supply?.manufacture)?supply.manufacture.filter(r=>r.id===s.recipe):[];
   if(recipes.length!==1||recipes[0].weight!==undefined)return null;
   const cost=recipes[0].cost??0;
   return Number.isSafeInteger(cost)&&cost>=0?{kind:'manufacture',cost}:null;
  }
  if(s.type==='purchaseSpecimen'&&s.assumeAvailability===true&&Object.keys(s).every(k=>['type','item','count','assumeAvailability'].includes(k))&&valid(supply?.buyCost))
   return {kind:'purchase',cost:supply.buyCost};
  return null;
 }
 const hasInputs=original.some(s=>eligible(s)&&(Object.keys(s.items||{}).length||s.funds>0));
 const cap=Math.min(16,Math.max(0,Number.isSafeInteger(maxTrials)?maxTrials:8));
 if(!cap||!hasInputs&&!original.some(acquisition))return result;
 const canonical=x=>{
  if(x instanceof Set)return JSON.stringify([...x].map(canonical).sort());
  if(x instanceof Map)return JSON.stringify([...x].map(([k,v])=>[canonical(k),canonical(v)]).sort((a,b)=>a[0].localeCompare(b[0])));
  if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';
  if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
  return JSON.stringify(x);
 };
 const replay=steps=>{
  const session=newSession(data),states=[session.current()];
  for(const s of steps){if(!session.append(s).ok)return null;states.push(session.current());}
  if(session.current().pendingFree)return null;
  const rows=session.chronologicalHistory?.()||session.history();
  return rows.length===steps.length?{steps,states,rows,world:session.current()}:null;
 };
 const value=(w,id)=>Number(w.items?.[id]||0);
 const worldSignature=w=>{const {items,funds,...rest}=w;return canonical(rest);};
 const traceEffects=t=>{if(!t)return t;const {notes,...rest}=t;return rest;};
 let current;
 try{current=replay(original);}catch{return result;}
 if(!current)return result;
 let trials=0,removedUnits=0,fundsReduced=0,removedSteps=0,manufactureBatchesReduced=0,purchaseUnitsReduced=0,indexedCostAvoided=0;
 function tryCandidate(i,next,drop,items,funds,resize=false){
  if(trials>=cap)return false;
  const before=current,positions=new Map(),steps=[],sourceRows=[];
  for(const [j,s] of before.steps.entries()){
   if(j===i&&drop)continue;
   let a=j===i?next:s;
   if(a.type==='collectItemReward'){
    const at=positions.get(a.sourceIndex);
    if(at===undefined)return false;
    if(at!==a.sourceIndex)a={...a,sourceIndex:at};
   }
   positions.set(j,steps.length);steps.push(a);sourceRows.push(j);
  }
  trials++;
  let candidate;
  try{candidate=replay(steps);}catch{return false;}
  if(!candidate||worldSignature(candidate.world)!==worldSignature(before.world))return false;
  // All retained research effects and exact reward occurrences must match.
  // Only the resized deterministic action's quantity-dependent notes may
  // differ (for example the reported coproduct amounts or purchase price).
  if(candidate.rows.some((row,j)=>{
   const prior=before.rows[sourceRows[j]],changed=resize&&sourceRows[j]===i;
   return canonical(changed?traceEffects(row.trace):row.trace)!==canonical(changed?traceEffects(prior.trace):prior.trace)||
    canonical(row.chronology)!==canonical(prior.chronology);
  }))return false;
  const keys=new Set([...Object.keys(before.world.items||{}),...Object.keys(candidate.world.items||{}),...Object.keys(items)]);
  if([...keys].some(id=>value(before.world,id)-value(candidate.world,id)!==Number(items[id]||0))||
    Number(before.world.funds||0)-Number(candidate.world.funds||0)!==funds)return false;
  current=candidate;return true;
 }
 // Share the existing replay budget with resource trimming. Retain at least
 // one original batch/purchase; do not erase acquisition evidence entirely.
 const resizeCap=hasInputs?Math.max(0,Math.floor(cap/2)):cap;
 for(let i=current.steps.length-1;i>=0&&trials<resizeCap;i--){
  const s=current.steps[i],info=acquisition(s);
  if(!info)continue;
  const prior=current.states[i],after=current.states[i+1],tail=current.states.slice(i+1);
  const keys=new Set([...Object.keys(prior.items||{}),...Object.keys(after.items||{})]),net={};
  if(Number(prior.funds||0)-Number(after.funds||0)!==info.cost*s.count)continue;
  let limit=s.count-1,positive=false,ok=true;
  for(const id of keys){
   const delta=(value(after,id)-value(prior,id))/s.count;
   if(!Number.isSafeInteger(delta)){ok=false;break;}
   if(!delta)continue;
   net[id]=delta;
   if(delta>0){
    positive=true;
    limit=Math.min(limit,Math.floor(Math.min(...tail.map(w=>value(w,id)))/delta));
   }
  }
  if(!ok||!positive||!valid(limit))continue;
  // A returned specimen can require positive stock even when never consumed.
  // Full replay rejects such a cut; try one smaller cut within the same cap.
  const cuts=[...new Set([limit,Math.max(1,Math.floor(limit/2))])];
  for(const cut of cuts){
   if(trials>=resizeCap)break;
   const items=Object.fromEntries(Object.entries(net).map(([id,n])=>[id,n*cut]));
   const cost=info.cost*cut;
   if(!Number.isSafeInteger(cost)||Object.values(items).some(n=>!Number.isSafeInteger(n)))continue;
   if(tryCandidate(i,{...s,count:s.count-cut},false,items,-cost,true)){
    if(info.kind==='manufacture')manufactureBatchesReduced+=cut;
    else purchaseUnitsReduced+=cut;
    indexedCostAvoided+=cost;
    break;
   }
  }
 }
 function tryReduction(i,items,funds){
  const old=current.steps[i],nextItems={...old.items};
  for(const [id,n] of Object.entries(items)){nextItems[id]-=n;if(!nextItems[id])delete nextItems[id];}
  const next={...old,items:nextItems,funds:Number(old.funds||0)-funds};
  const drop=!Object.keys(nextItems).length&&!(next.functions||[]).length&&!next.funds;
  if(!tryCandidate(i,next,drop,items,funds))return false;
  removedUnits+=Object.values(items).reduce((a,b)=>a+b,0);fundsReduced+=funds;if(drop)removedSteps++;
  return true;
 }
 for(let i=current.steps.length-1;i>=0&&trials<cap;i--){
  const s=current.steps[i];if(!eligible(s))continue;
  const tail=current.states.slice(i+1),items={};
  for(const [id,n] of Object.entries(s.items||{})){
   const slack=Math.min(n,...tail.map(w=>value(w,id)));
   if(valid(slack))items[id]=slack;
  }
  const funds=Math.min(Number(s.funds||0),...tail.map(w=>Number(w.funds||0)));
  const money=valid(funds)?funds:0;
  if(!money&&!Object.keys(items).length)continue;
  if(tryReduction(i,items,money))continue;
  if(money&&Object.keys(items).length&&tryReduction(i,{},money))continue;
  if(Object.keys(items).length>1||money){
   const [id,n]=Object.entries(items).sort((a,b)=>b[1]-a[1])[0]||[];
   if(id)tryReduction(i,{[id]:n},0);
  }
 }
 if(!removedUnits&&!fundsReduced&&!removedSteps&&!manufactureBatchesReduced&&!purchaseUnitsReduced)return result;
 const remaining=current.steps.reduce((sum,s)=>sum+(s.type==='externalInputs'?Object.values(s.items||{}).reduce((n,q)=>n+q,0):0),0);
 return {...result,history:current.rows,activeResearch:[...current.world.researched].filter(id=>!current.world.disabled.has(id)),
  ...(result.specimenSearch?{specimenSearch:{...result.specimenSearch,remainingUnits:remaining}}:{}),
  resourceCompaction:{removedUnits,fundsReduced,removedSteps,manufactureBatchesReduced,purchaseUnitsReduced,indexedCostAvoided,trials,beforeActions:original.length,afterActions:current.rows.length}};
}
