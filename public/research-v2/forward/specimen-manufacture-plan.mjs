// Bounded deterministic manufacturing planner for research specimens.
// The caller MUST replay every returned step through the campaign verifier.
// Other outputs of a recipe are deliberately not credited: the shared verifier
// currently indexes only the selected product. No random manufacture is assumed.
const arr=x=>Array.isArray(x)?x:[];
const count=n=>Number.isSafeInteger(n)&&n>=0;
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const have=(w,ids)=>arr(ids).every(id=>active(w,id));
const stock=(s,id)=>Number(s.items[id]||0);
const clone=s=>({items:{...s.items},external:{...s.external},functions:new Set(s.functions),cost:s.cost,steps:[...s.steps],sources:{...s.sources}});
function supplyEvidence(data,w,id){
  const x=data.itemSupply?.[id];
  if(!x?.exists)return null;
  if(Number(x.buyCost)>0&&have(w,x.buyRequires)&&have(w,x.generalRequires)&&
    !arr(x.buyRequirements).length&&!x.buyRequiresCountry&&arr(x.buyRequiresBaseFunc).every(f=>w.baseFunctions.has(f)))
    return {kind:'purchase-index',buyCost:x.buyCost,buyRequires:arr(x.buyRequires)};
  if(Number(x.mapLoot?.sourceCount)>0)return {kind:'map-loot-index',sourceCount:x.mapLoot.sourceCount};
  if(arr(x.researchGrants).length)return {kind:'research-grant-index',count:x.researchGrants.length};
  if(arr(x.eventGrants).length)return {kind:'event-grant-index',count:x.eventGrants.length};
  return null;
}
const validRecipe=r=>r?.id&&count(r.cost)&&Number.isSafeInteger(r.quantity??r.count)&&
  (r.quantity??r.count)>0&&Object.values(r.requiredItems||{}).every(n=>count(n));
const extUnits=s=>Object.values(s.external).reduce((a,b)=>a+b,0);
const compare=(a,b)=>Object.keys(a.external).length-Object.keys(b.external).length||
  extUnits(a)-extUnits(b)||a.functions.size-b.functions.size||a.cost-b.cost||a.steps.length-b.steps.length||
  JSON.stringify(a.steps).localeCompare(JSON.stringify(b.steps));

export function planSpecimenManufacture(data,w,c,{maxDepth=4,maxVisits=180,maxRecipes=12,allowExternalIngredients=false}={}){
  const wanted=Object.entries(c.missing?.items||{});
  if(w.pendingFree||wanted.length!==1||wanted[0][1]!==1)return null;
  if(![maxDepth,maxVisits,maxRecipes].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Invalid manufacture search bounds');
  const [target]=wanted[0];let visits=0,truncated=false;
  const initial={items:{...w.items},external:{},functions:new Set(arr(c.missing.functions)),cost:0,steps:[],sources:{}};
  function acquire(input,id,needed,depth,ancestors){
    if(stock(input,id)>=needed)return input;
    if(++visits>maxVisits){truncated=true;return null;}
    if(ancestors.has(id))return null; // no circular recipe bootstrap
    const deficit=needed-stock(input,id);
    const outcomes=[];
    if(depth<maxDepth){
      // Match the same first recipe ID as campaign-proof.js; never select
      // a later duplicate index entry that the replay engine would ignore.
      const seen=new Set(),recipes=[];
      for(const r of arr(data.itemSupply?.[id]?.manufacture)){
        if(seen.has(r.id))continue;seen.add(r.id);
        if(validRecipe(r)&&have(w,r.requires)&&!Object.hasOwn(r.requiredItems||{},id))
          recipes.push(r);
      }
      recipes.sort((a,b)=>Object.keys(a.requiredItems||{}).length-Object.keys(b.requiredItems||{}).length||
        a.cost-b.cost||a.id.localeCompare(b.id));
      if(recipes.length>maxRecipes)truncated=true;
      for(const r of recipes.slice(0,maxRecipes)){
        const qty=Math.ceil(deficit/(r.quantity??r.count));
        if(!Number.isSafeInteger(qty)||qty<1||qty>10000)continue;
        let trial=clone(input);
        const next=new Set([...ancestors,id]);
        // Reserve each consumed ingredient before solving the next one.
        // This prevents two ingredient branches from spending the same stock.
        let ok=true;
        for(const [ingredient,n] of Object.entries(r.requiredItems||{}).sort(([a],[b])=>a.localeCompare(b))){
          const amount=n*qty;
          if(!count(amount)||amount>1000000){ok=false;break;}
          if(!amount)continue;
          trial=acquire(trial,ingredient,amount,depth+1,next);
          if(!trial){ok=false;break;}
          trial.items[ingredient]=stock(trial,ingredient)-amount;
        }
        if(!ok)continue;
        // Never accept a plan that acquired the target as an external leaf.
        const cost=trial.cost+r.cost*qty;
        if(!count(cost)||cost>1000000000||trial.steps.length>=40)continue;
        trial.cost=cost;
        for(const f of arr(r.requiresBaseFunc))if(!w.baseFunctions.has(f))trial.functions.add(f);
        trial.items[id]=stock(trial,id)+(r.quantity??r.count)*qty;
        trial.steps.push({type:'manufacture',item:id,recipe:r.id,count:qty});
        outcomes.push(trial);
      }
    }else truncated=true;
    if(allowExternalIngredients&&depth>0&&id!==target){
      const evidence=supplyEvidence(data,w,id);
      if(evidence&&count(deficit)&&deficit>0&&deficit<=1000000){
        const trial=clone(input),total=Number(trial.external[id]||0)+deficit;
        if(total<=1000000){
          trial.external[id]=total;trial.sources[id]=evidence;
          trial.items[id]=stock(trial,id)+deficit;
          outcomes.push(trial);
        }
      }
    }
    return outcomes.sort(compare)[0]||null;
  }
  const result=acquire(initial,target,1,0,new Set());
  if(!result?.steps.length||stock(result,target)<1||result.external[target])return null;
  const funds=Math.max(0,result.cost-Number(w.funds||0)),functions=[...result.functions].sort();
  const external=Object.keys(result.external).length>0;
  const steps=[];
  if(functions.length||funds||external)steps.push({type:'externalInputs',items:result.external,functions,
    ...(funds?{funds}:{}),assumption:true,reason:'Manufacture prerequisites; external ingredient acquisition NOT established for '+c.id});
  steps.push(...result.steps);
  const last=result.steps.at(-1),r=arr(data.itemSupply[target].manufacture).find(x=>x.id===last.recipe);
  const recipeChain=result.steps.map(s=>{
    const rule=arr(data.itemSupply[s.item].manufacture).find(x=>x.id===s.recipe);
    return {item:s.item,recipe:s.recipe,batches:s.count,quantity:(rule.quantity??rule.count)*s.count,cost:rule.cost*s.count,
      requiredItems:Object.fromEntries(Object.entries(rule.requiredItems||{}).map(([id,n])=>[id,n*s.count]))};
  });
  return {kind:external?'manufacture-with-external-ingredients':'manufacture',item:target,steps,
    score:external?85-Object.keys(result.external).length*5-Math.min(15,extUnits(result)):120-functions.length*3-Math.min(15,funds/1000),
    evidence:{recipe:last.recipe,requires:arr(r.requires),requiresBaseFunc:arr(r.requiresBaseFunc),
      requiredItems:r.requiredItems||{},cost:result.cost,quantity:(r.quantity??r.count)*last.count,fundsAssumed:funds,
      functionsAssumed:functions,recipeChain,materialsAssumed:result.external,ingredientSources:result.sources,
      search:{maxDepth,maxVisits,maxRecipes,visits,truncated,optimal:false},stockAfterManufacture:stock(result,target)}};
}
