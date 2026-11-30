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
 // Receipt source indices in a previously authored receipt ledger are immutable.
 // Such a seed is reviewed but not rewritten here.
 if(!Array.isArray(steps)||steps.some(s=>s.type==='collectItemReward'))return null;
 const session=newSession(data),history=()=>session.chronologicalHistory?.()||session.history();
 const rollback=n=>{while(session.history().length>n)session.undo();};
 const active=id=>session.current().researched.has(id)&&!session.current().disabled.has(id);
 let substitutions=0;
 for(const step of steps){
  if(step.type!=='externalInputs'||!Object.keys(step.items||{}).length){
   if(!session.append(step).ok)return null;
   continue;
  }
  // Retain the original resource assumptions; item replacement may never
  // consume cash that the old path reserved for a later action.
  const leftovers={...step.items};
  if((step.functions||[]).length||step.funds){
   if(!session.append({...step,items:{}}).ok)return null;
  }
  const applyCredit=items=>{
   for(const [id,n] of Object.entries(items||{})){
    if(leftovers[id]>0&&Number.isSafeInteger(n)&&n>0){
     const credit=Math.min(n,leftovers[id]);
     leftovers[id]-=credit;substitutions+=credit;
     if(leftovers[id]===0)delete leftovers[id];
    }
   }
  };
  for(const reward of session.itemRewards?.()||[]){
   if(!Object.keys(reward.items||{}).some(id=>leftovers[id]>0))continue;
   const n=session.history().length;
   if(session.append(reward.step).ok)applyCredit(reward.items);else rollback(n);
  }
  for(const [id,count] of Object.entries(leftovers)){
   const p=purchase(data,id,count);
   if(!p||!p.research.every(active))continue;
   const n=session.history().length;
   const functions=p.functions.filter(f=>!session.current().baseFunctions.has(f));
   if(session.append({type:'externalInputs',items:{},functions,funds:p.cost,assumption:true,reason:'표본 구매 추가 자금·기지 기능 가정: '+id}).ok&&
      session.append({type:'purchaseSpecimen',item:id,count,assumeAvailability:true}).ok){
    substitutions+=count;delete leftovers[id];
   }else rollback(n);
  }
  if(Object.keys(leftovers).some(id=>finite(data,id)))return null;
  if(Object.keys(leftovers).length&&!session.append({...step,items:leftovers,functions:[],funds:0}).ok)return null;
 }
 if(!substitutions||!active(target)||session.current().pendingFree)return null;
 return {kind:'conditional-replayed',target,history:history(),remaining:[],reason:null,actualGameCertified:false,finalAdmission:false,precomputed:true,supplySubstitutions:substitutions};
}
