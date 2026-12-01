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
 let substitutions=0;
 for(const step of steps){
  const originalBefore=baseline.current();
  if(!baseline.append(step).ok)return null;
  // A source-conditioned map recovery has its own item, quantity and month
  // proof. Keep the complete action rather than splitting that proof.
  if(step.type!=='externalInputs'||!Object.keys(step.items||{}).length||Object.hasOwn(step,'mapLootEvidence')){
   if(!session.append(step).ok)return null;
   continue;
  }
  const leftovers={...step.items};
  // Reserve the original cash and functions; replacement actions add only
  // their own costs so later authored purchases remain replayable.
  if((step.functions||[]).length||step.funds){
   if(!session.append({...step,items:{}}).ok)return null;
  }
  const credit=(id,n)=>{
   if(!(leftovers[id]>0)||!Number.isSafeInteger(n)||n<=0)return;
   const q=Math.min(n,leftovers[id]);leftovers[id]-=q;substitutions+=q;
   if(leftovers[id]===0)delete leftovers[id];
  };
  // A previous fixed reward or batch may have supplied a later specimen.
  // Compare to the original ledger at this exact boundary; do not count
  // inventory the original route already reserved.
  for(const id of Object.keys(leftovers))credit(id,stock(id)-stock(id,originalBefore));
  for(const reward of session.itemRewards?.()||[]){
   const ids=Object.keys(leftovers).filter(id=>reward.items?.[id]>0);
   if(!ids.length)continue;
   const before=Object.fromEntries(Object.keys(leftovers).map(id=>[id,stock(id)])),n=mark();
   if(!session.append(reward.step).ok||!Object.keys(before).some(id=>stock(id)>before[id])){rollback(n);continue;}
   // The declared reward is not necessarily the amount left after auto
   // research, consumption or other effects of the receipt.
   for(const id of Object.keys(before))credit(id,stock(id)-before[id]);
  }
  for(const id of Object.keys(leftovers)){
   if(!leftovers[id])continue;
   // Prefer a deterministic batch with already available ingredients and
   // active research. No new external material assumptions are introduced.
   for(const recipe of list(data.itemSupply?.[id]?.manufacture).slice(0,6)){
    if(!leftovers[id]||!recipe?.id||!Number.isSafeInteger(recipe.quantity)||recipe.quantity<1||
       !Number.isSafeInteger(recipe.cost)||recipe.cost<0)continue;
    const units=Math.ceil(leftovers[id]/recipe.quantity),cost=recipe.cost*units;
    if(units<1||units>100||!Number.isSafeInteger(cost)||cost>1000000000)continue;
    const ingredients=recipe.requiredItems??{};
    if(typeof ingredients!=='object'||Array.isArray(ingredients))continue;
    const materials=Object.entries(ingredients);
    if(materials.some(([item,q])=>item===id||!Number.isSafeInteger(q)||q<1||q*units>1000000||stock(item)<q*units))continue;
    if(recipe.requires!=null&&!Array.isArray(recipe.requires)||recipe.requiresBaseFunc!=null&&!Array.isArray(recipe.requiresBaseFunc)||!list(recipe.requires).every(active))continue;
    const before=Object.fromEntries(Object.keys(leftovers).map(item=>[item,stock(item)])),n=mark();
    const functions=list(recipe.requiresBaseFunc).filter(f=>!session.current().baseFunctions.has(f));
    const funded=(!functions.length&&!cost)||session.append({type:'externalInputs',items:{},functions,funds:cost,assumption:true,reason:'표본 제조 추가 자금·기지 기능 가정: '+recipe.id}).ok;
    if(!funded||!session.append({type:'manufacture',item:id,recipe:recipe.id,count:units}).ok||stock(id)<=before[id]){rollback(n);continue;}
    for(const item of Object.keys(before))credit(item,stock(item)-before[item]);
   }
   const count=leftovers[id];if(!count)continue;
   const p=purchase(data,id,count);
   if(!p||!p.research.every(active))continue;
   const before=Object.fromEntries(Object.keys(leftovers).map(item=>[item,stock(item)])),n=mark();
   const functions=p.functions.filter(f=>!session.current().baseFunctions.has(f));
   if(session.append({type:'externalInputs',items:{},functions,funds:p.cost,assumption:true,reason:'표본 구매 추가 자금·기지 기능 가정: '+id}).ok&&
      session.append({type:'purchaseSpecimen',item:id,count,assumeAvailability:true}).ok&&stock(id)>before[id]){
    for(const item of Object.keys(before))credit(item,stock(item)-before[item]);
   }else rollback(n);
  }
  if(Object.keys(leftovers).some(id=>finite(data,id)))return null;
  if(Object.keys(leftovers).length&&!session.append({...step,items:leftovers,functions:[],funds:0}).ok)return null;
 }
 // Preserve every original active research flag as well as the target.
 // The upgraded route must finish on the authoritative continuous ledger.
 const original=baseline.current(),world=session.current();
 if(!substitutions||!active(target)||world.pendingFree||original.pendingFree||
    [...original.researched].some(id=>!original.disabled.has(id)&&!active(id)))return null;
 return {kind:'conditional-replayed',target,history:history(),remaining:[],reason:null,
  activeResearch:[...world.researched].filter(id=>!world.disabled.has(id)),
  actualGameCertified:false,finalAdmission:false,precomputed:true,supplySubstitutions:substitutions};
}
