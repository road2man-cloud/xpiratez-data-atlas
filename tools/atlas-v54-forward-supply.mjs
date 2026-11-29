// Bounded recursive supply candidates. Only emit currently executable single
// actions; no hypothetical stock, funds, or research is injected into the graph.
import {purchaseVerdict} from '../public/soldiers/modern/campaign-start-reachability-v1.js';
export function createSupplyPlanner(recipes,data,targets,{maxMaterialDepth=6,financeMode='funded'}={}){
 if(!['funded','unlimited'].includes(financeMode))throw Error('invalid-finance-mode');
 const unlimited=financeMode==='unlimited';
 const byId=new Map(recipes),byOutput=new Map();
 if(!Number.isInteger(maxMaterialDepth)||maxMaterialDepth<1||maxMaterialDepth>12)throw Error('invalid-supply-depth');
 for(const [id,r] of recipes)for(const item of Object.keys(r.outputs)){
  if(!byOutput.has(item))byOutput.set(item,[]);
  byOutput.get(item).push(id);
 }
 // Legacy targets are recipe IDs; explicit stock targets are item:ID:quantity.
 const stockTargets=new Map(),recipeTargets=[];
 for(const id of targets){
  if(byId.has(id)){recipeTargets.push(id);continue;}
  const match=/^item:(STR_[A-Z0-9_]+):([1-9][0-9]*)$/.exec(id);
  const qty=match?Number(match[2]):0;
  if(!match||!Number.isSafeInteger(qty)||!data.campaignAssets?.items?.[match[1]])throw Error('unknown-supply-target:'+id);
  stockTargets.set(match[1],Math.max(stockTargets.get(match[1])||0,qty));
 }
 return function candidates(w){
  const actions=new Map();
  const add=a=>actions.set(JSON.stringify(a),a);
  const eligible=r=>r.requires.every(k=>w.researched.has(k)&&!w.disabled.has(k))&&r.functions.every(k=>w.baseFunctions.has(k))&&(unlimited||w.funds>=r.cost);
  function recipe(id,path,depth){
   if(depth>maxMaterialDepth||path.has(id)||w.forwardManufactureCounts?.[id])return;
   const r=byId.get(id);
   if(!r||!eligible(r))return;
   const missing=Object.entries(r.materials).filter(([k,n])=>(w.items[k]||0)<n);
   if(!missing.length){add({type:'manufactureBundle',recipe:id,count:1});return;}
   const next=new Set([...path,id]);
   for(const [item,qty] of missing){
    const count=qty-(w.items[item]||0);
    const raw=data.campaignAssets?.items?.[item];
    if(Number.isSafeInteger(raw?.costBuy)&&raw.costBuy>0&&Number.isSafeInteger(raw.costBuy*count)&&(unlimited||raw.costBuy*count<=w.funds)){
     try{purchaseVerdict(w,item,count,data);add({type:'acquireFundedPurchase',item,count});}catch{}
    }
    for(const producer of byOutput.get(item)||[])recipe(producer,next,depth+1);
   }
  }
  // Stock demand is evaluated against the current world, never hypothetical
  // inventory. Each candidate remains a single gate-checked action.
  function stock(item,qty,path,depth){
   if(depth>maxMaterialDepth||(w.items[item]||0)>=qty)return;
   const count=qty-(w.items[item]||0),raw=data.campaignAssets?.items?.[item];
   if(Number.isSafeInteger(raw?.costBuy)&&raw.costBuy>0&&Number.isSafeInteger(raw.costBuy*count)&&(unlimited||raw.costBuy*count<=w.funds)){
    try{purchaseVerdict(w,item,count,data);add({type:'acquireFundedPurchase',item,count});}catch{}
   }
   for(const id of byOutput.get(item)||[]){
    const r=byId.get(id),used=w.forwardManufactureCounts?.[id]||0;
    const cap=data.campaignAssets?.repeatManufactureLimits?.[id]??1;
    if(path.has(id)||!eligible(r)||r.recruitment||!Number.isSafeInteger(used)||used<0||!Number.isSafeInteger(cap)||used>=cap)continue;
    if((r.outputs[item]||0)<=(r.materials[item]||0))continue;
    const missing=Object.entries(r.materials).filter(([k,n])=>(w.items[k]||0)<n);
    if(!missing.length){
     add({type:'manufactureBundle',recipe:id,count:1,...(used?{batchOrdinal:used+1}:{})});
    }else{
     const next=new Set([...path,id]);
     for(const [k,n] of missing)stock(k,n,next,depth+1);
    }
   }
  }
  for(const id of recipeTargets)recipe(id,new Set(),0);
  for(const [item,qty] of stockTargets)stock(item,qty,new Set(),0);
  return [...actions.values()];
 };
}
