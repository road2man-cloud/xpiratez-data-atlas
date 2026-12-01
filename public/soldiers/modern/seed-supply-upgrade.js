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

export function upgradeSeedSupply(steps,data,target,newSession,purchase,finite){
 // Original receipt indices are positional; do not rewrite such a ledger.
 if(!Array.isArray(steps)||steps.some(s=>s.type==='collectItemReward'))return null;
 const session=newSession(data),baseline=newSession(data),history=()=>session.chronologicalHistory?.()||session.history();
 const mark=()=>session.actionCount?.()??session.history().length;
 const rollback=n=>{while(mark()>n)session.undo();};
 const active=id=>session.current().researched.has(id)&&!session.current().disabled.has(id);
 const stock=(id,w=session.current())=>Number(w.items?.[id]||0);
 const list=x=>Array.isArray(x)?x:[];
 const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
 let substitutions=0;
 for(const step of steps){
  const originalBefore=baseline.current();
  if(!baseline.append(step).ok)return null;
  // Source-conditioned map recovery is indivisible evidence.
  if(step.type!=='externalInputs'||!Object.keys(step.items||{}).length||Object.hasOwn(step,'mapLootEvidence')){
   if(!session.append(step).ok)return null;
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
  const visiting=new Set();
  // Bounded, transactional acquisition on the SAME forward session. Nested
  // attempts never inject unproven items. Failed recipes roll back receipts,
  // money, functions, intermediate batches and their consumed ingredients.
  function acquire(id,goal,depth=0,allowPartial=false){
   if(stock(id)>=goal)return true;
   if(!Number.isSafeInteger(goal)||depth>5||visits++>=96||visiting.has(id)||session.current().pendingFree)return false;
   const start=mark(),initial=stock(id);
   visiting.add(id);
   try{
    for(const reward of session.itemRewards?.()||[]){
     if(stock(id)>=goal)break;
     if(!(reward.items?.[id]>0))continue;
     const n=mark(),before=stock(id);
     if(!session.append(reward.step).ok||stock(id)<=before)rollback(n);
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
  actualGameCertified:false,finalAdmission:false,precomputed:true,supplySubstitutions:substitutions};
}
