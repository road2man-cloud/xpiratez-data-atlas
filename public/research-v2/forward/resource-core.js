// v.o2 ordinary-resource lane. Never grant an unindexed sample, a finite
// event reward, or a facility function before its actual research gates.
// Purchases and construction are conditional ordinary-effort assumptions;
// deterministic manufacture uses the existing stock/funds replay.
import {applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js';
import {planEventGrant,validateEventGrant,fixedEventAllowance} from './event-material-core.js';
import {planResearchGrant,validateResearchGrant,fixedResearchAllowance} from './research-grant-core.js';
import {planMapRecovery,validateMapRecovery,mapRecoveryAllowance} from './map-recovery-core.js';
import {randomRecipeForStep,randomRecipeUnused} from '../../soldiers/modern/random-specimen-manufacture.js';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const own=(w,id)=>Number(w.items?.[id]||0);
const empty=x=>x==null||x===''||Array.isArray(x)&&!x.length||typeof x==='object'&&!Object.keys(x).length;
const hasResearch=(w,x)=>arr(x).every(id=>active(w,id));
const hasFunctions=(w,x)=>arr(x).every(id=>w.baseFunctions.has(id));
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const safePositive=x=>Number.isSafeInteger(x)&&x>0;
export function simplePurchase(s){
  return !!s?.exists&&safePositive(s.buyCost)&&Array.isArray(s.buyRequires)&&
    Array.isArray(s.buyRequiresBaseFunc)&&empty(s.buyRequirements)&&empty(s.buyRequiresCountry);
}
export function fixedRecipe(data,item,id){
  const matches=arr(data.itemSupply?.[item]?.manufacture).filter(r=>r.id===id);
  const r=matches.length===1?matches[0]:null;
  return r&&safePositive(r.quantity)&&Number.isSafeInteger(r.cost)&&r.cost>=0&&
    Array.isArray(r.requires)&&Array.isArray(r.requiresBaseFunc)&&plain(r.requiredItems)&&
    Object.values(r.requiredItems).every(safePositive)?r:null;
}
export function validateResourceEvidence(data,w,step,history=[]){
  const e=step.resourceEvidence;
  if(step.type!=='externalInputs'||step.assumption!==true||!step.reason||!plain(e)||
    !plain(step.items)||!Array.isArray(step.functions)||w.pendingFree)return false;
  if(e.kind==='manufactureFunds')return validateManufactureFunding(data,w,step,history);
  if(step.funds!=null)return false;
  if(e.kind==='eventGrant')return validateEventGrant(data,w,step,history);
  if(e.kind==='researchGrant')return validateResearchGrant(data,w,step,history);
  if(e.kind==='mapRecovery')return !!data.specimenSupplement&&validateMapRecovery(data,w,step,history);
  if(e.kind==='purchase'){
    const s=data.itemSupply?.[e.item];
    return simplePurchase(s)&&e.cost===s.buyCost&&hasResearch(w,s.buyRequires)&&hasFunctions(w,s.buyRequiresBaseFunc)&&
      Object.keys(step.items).length===1&&step.items[e.item]===1&&step.functions.length===0;
  }
  if(e.kind==='facility'){
    const f=data.baseFacilityFunctions?.[e.facility];
    return !!f&&Array.isArray(f.research)&&Array.isArray(f.requires)&&Array.isArray(f.provides)&&
      hasResearch(w,f.research)&&hasFunctions(w,f.requires)&&f.provides.includes(e.function)&&
      !w.baseFunctions.has(e.function)&&Object.keys(step.items).length===0&&
      step.functions.length===1&&step.functions[0]===e.function;
  }
  return false;
}
export function validateFixedManufacture(data,w,step){
  const r=step.type==='manufacture'&&!step.randomEvidence&&fixedRecipe(data,step.item,step.recipe);
  return !!r&&safePositive(step.count)&&step.count<=3&&!step.assumeOutcome&&
    hasResearch(w,r.requires)&&hasFunctions(w,r.requiresBaseFunc)&&
    Number(w.funds)>=r.cost*step.count&&
    Object.entries(r.requiredItems).every(([id,n])=>own(w,id)>=n*step.count);
}
export function validateRouteManufacture(data,w,step,history=[]){
  if(!step?.randomEvidence)return validateFixedManufacture(data,w,step);
  const r=randomRecipeForStep(data,step);
  return !!r&&randomRecipeUnused(w,step,history)&&!w.pendingFree&&hasResearch(w,r.requires)&&hasFunctions(w,r.requiresBaseFunc)&&
    Number.isSafeInteger(w.funds)&&w.funds>=r.cost&&Object.entries(r.requiredItems).every(([id,n])=>own(w,id)>=n);
}
// Pure proposal: unsuccessful alternatives cannot leak resources or funds
// into the parent world. At most one shop sample per item per new suffix.
// No recipe time, new cash, country selection, or event reward is invented.
export function planResourceInputs(data,world,candidate,{usedPurchases=new Set(),history=[],maxDepth=4,maxActions=12}={}){
  if(world.pendingFree||!['lab','repeat'].includes(candidate.kind))return null;
  const initial={world,steps:[],purchases:new Set(usedPurchases)};
  const facilities=Object.entries(data.baseFacilityFunctions||{}).sort(([a],[b])=>a.localeCompare(b,'en'));
  function apply(n,step){
    if(n.steps.length>=maxActions)return null;
    if(step.type==='externalInputs'&&!validateResourceEvidence(data,n.world,step,[...history,...n.steps]))return null;
    if(step.type==='manufacture'&&!validateFixedManufacture(data,n.world,step))return null;
    const out=applyOriginWitnessStep(n.world,step,data);
    if(!out.ok)return null;
    const purchases=new Set(n.purchases);
    if(step.resourceEvidence?.kind==='purchase')purchases.add(step.resourceEvidence.item);
    return {world:out.world,steps:[...n.steps,step],purchases};
  }
  function ensureFunction(n,id,seen,depth){
    if(n.world.baseFunctions.has(id))return n;
    if(depth>maxDepth||seen.has(id))return null;
    const visiting=new Set([...seen,id]);
    for(const [facility,f] of facilities){
      if(!arr(f.provides).includes(id)||!Array.isArray(f.research)||!Array.isArray(f.requires)||!hasResearch(n.world,f.research))continue;
      let trial=n;
      for(const required of f.requires){trial=ensureFunction(trial,required,visiting,depth+1);if(!trial)break;}
      if(!trial)continue;
      const next=apply(trial,{type:'externalInputs',items:{},functions:[id],assumption:true,
        reason:'조건부 건설 기능: '+facility+' / '+id,resourceEvidence:{kind:'facility',facility,function:id}});
      if(next)return next;
    }
    return null;
  }
  function ensureFunctions(n,list){
    for(const id of arr(list)){n=ensureFunction(n,id,new Set(),0);if(!n)return null;}return n;
  }
  function ensureItem(n,id,qty,seen,depth){
    if(own(n.world,id)>=qty)return n;
    if(!safePositive(qty)||depth>maxDepth||seen.has(id))return null;
    const s=data.itemSupply?.[id];if(!s?.exists)return null;
    const award=planResearchGrant(data,n.world,[...history,...n.steps],id,qty-own(n.world,id))||planEventGrant(data,n.world,[...history,...n.steps],id,qty-own(n.world,id))||(data.specimenSupplement?planMapRecovery(data,n.world,[...history,...n.steps],id,qty-own(n.world,id)):null);
    if(award){const next=apply(n,award);if(next)return next;}
    if(simplePurchase(s)&&!n.purchases.has(id)&&qty-own(n.world,id)===1&&hasResearch(n.world,s.buyRequires)){
      const trial=ensureFunctions(n,s.buyRequiresBaseFunc);
      const next=trial&&apply(trial,{type:'externalInputs',items:{[id]:1},functions:[],assumption:true,
        reason:'조건부 상점 구매 (일반 자금 노력 추상화): '+id+' / '+s.buyCost,
        resourceEvidence:{kind:'purchase',item:id,cost:s.buyCost}});
      if(next)return next;
    }
    const visiting=new Set([...seen,id]);
    for(const entry of arr(s.manufacture).slice().sort((a,b)=>a.id.localeCompare(b.id,'en'))){
      const r=fixedRecipe(data,id,entry.id);if(!r||!hasResearch(n.world,r.requires))continue;
      const count=Math.ceil((qty-own(n.world,id))/r.quantity);
      if(count>3||Number(n.world.funds)<r.cost*count)continue;
      let trial=ensureFunctions(n,r.requiresBaseFunc);if(!trial)continue;
      for(const [ingredient,amount] of Object.entries(r.requiredItems)){
        trial=ensureItem(trial,ingredient,amount*count,visiting,depth+1);if(!trial)break;
      }
      if(!trial)continue;
      const next=apply(trial,{type:'manufacture',item:id,recipe:r.id,count});
      if(next&&own(next.world,id)>=qty)return next;
    }
    return null;
  }
  let n=ensureFunctions(initial,candidate.missing?.functions||[]);
  if(!n)return null;
  for(const [id,qty] of Object.entries(candidate.missing?.items||{})){
    n=ensureItem(n,id,qty,new Set(),0);if(!n)return null;
  }
  return n;
}

// Cheap availability classification to avoid spending replay budget on
// obviously impossible samples. It is a shortlist hint, not admission.
export function sourcePotential(data,w,candidate,history=[]){
  for(const id of Object.keys(candidate.missing?.items||{})){
    const s=data.itemSupply?.[id];if(!s?.exists)return false;
    if(fixedResearchAllowance(data,w,history,id).length||fixedEventAllowance(data,w,history,id).length||data.specimenSupplement&&mapRecoveryAllowance(data,w,history,id).length)continue;
    if(simplePurchase(s)&&hasResearch(w,s.buyRequires))continue;
    if(arr(s.manufacture).some(r=>fixedRecipe(data,id,r.id)&&hasResearch(w,r.requires)))continue;
    return false;
  }
  for(const fn of candidate.missing?.functions||[]){
    if(!Object.values(data.baseFacilityFunctions||{}).some(f=>arr(f.provides).includes(fn)&&hasResearch(w,f.research)))return false;
  }
  return true;
}

// Ordinary-effort funding is NOT an economy simulation. Only the exact
// current shortfall of an already-ready fixed recipe may be assumed.
// The very next action must consume that funding in the indicated recipe.
export function validateManufactureFunding(data,w,step,history=[]){
  const e=step.resourceEvidence,action={type:'manufacture',item:e?.item,recipe:e?.recipe,count:e?.count,...(e?.randomEvidence?{assumeOutcome:true,randomEvidence:e.randomEvidence}:{})};
  const r=e?.randomEvidence?randomRecipeForStep(data,action):fixedRecipe(data,e?.item,e?.recipe);
  if(e?.randomEvidence&&!randomRecipeUnused(w,action,history))return false;
  if(!r||e.kind!=='manufactureFunds'||!safePositive(e.count)||e.count>3||
    !Number.isSafeInteger(w.funds)||w.funds<0||!safePositive(step.funds)||step.funds>1000000000||
    Object.keys(step.items||{}).length||step.functions?.length!==0||
    e.total!==r.cost*e.count||step.funds!==e.total-w.funds||
    !hasResearch(w,r.requires)||!hasFunctions(w,r.requiresBaseFunc))return false;
  return Object.entries(r.requiredItems).every(([id,n])=>own(w,id)>=n*e.count);
}
export function fundedManufactureMatches(funding,step){
  const e=funding?.resourceEvidence;
  return e?.kind!=='manufactureFunds'||step?.type==='manufacture'&&step.item===e.item&&
    step.recipe===e.recipe&&step.count===e.count&&(e.randomEvidence?step.assumeOutcome===true&&JSON.stringify(step.randomEvidence)===JSON.stringify(e.randomEvidence):!step.assumeOutcome&&!step.randomEvidence);
}
export function planManufactureFunding(data,w,step,history=[]){
  const r=step.randomEvidence?randomRecipeForStep(data,step):fixedRecipe(data,step.item,step.recipe);
  if(!r||!safePositive(step.count)||step.count>3)return null;
  const total=r.cost*step.count,deficit=total-w.funds;
  const funding={type:'externalInputs',items:{},functions:[],funds:deficit,assumption:true,
    reason:'확정 제조의 정확한 부족액만 일반 노력으로 확보: '+step.recipe,
    resourceEvidence:{kind:'manufactureFunds',item:step.item,recipe:step.recipe,count:step.count,total,...(step.randomEvidence?{randomEvidence:step.randomEvidence}:{})}};
  return validateResourceEvidence(data,w,funding,history)?funding:null;
}
