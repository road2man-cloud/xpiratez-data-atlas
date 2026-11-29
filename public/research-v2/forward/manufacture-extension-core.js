// V9: ordinary-effort deterministic supply chains, chronological replay.
// Targets are real missing laboratory specimens, not completed flags.
// Force a fixed manufacturing action for the target; recursively unlock
// recipes, facilities, research-generated inputs and purchased ingredients.
import {applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js';
import {makeForwardIndex,forwardCandidates} from './forward-core.js';
import {tryExtensionTransaction,baseRouteFingerprint,extensionHash} from './extension-core.js';
import {simplePurchase,fixedRecipe,validateResourceEvidence,validateFixedManufacture,validateRouteManufacture,planManufactureFunding,fundedManufactureMatches} from './resource-core.js';
import {planResearchGrant,fixedResearchAllowance} from './research-grant-core.js';
import {planEventGrant,fixedEventAllowance} from './event-material-core.js';
import {planMapRecovery,mapRecoveryAllowance} from './map-recovery-core.js';
import {randomStep,randomRecipeUnused} from '../../soldiers/modern/random-specimen-manufacture.js';
import {buildRegisteredCoverage,registeredRouteHash,shaJSON,REGISTERED_SCHEMA} from './registered-routes.js';
export const MANUFACTURE_EXTENSION_SCHEMA='XPZ_VO2_MANUFACTURE_FORWARD_EXTENSIONS_V1';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const own=(w,id)=>Number(w.items?.[id]||0);
const uniq=x=>[...new Set(x)].sort();
const key=x=>JSON.stringify(x);
const ordinal=(a,b)=>a<b?-1:a>b?1:0;
const actions=new Set(['research','repeatResearch','freeResearch','externalInputs','manufacture']);
const finitePositive=x=>Number.isSafeInteger(x)&&x>0;
export function makeManufacturePlanner(data){
  const index=makeForwardIndex(data),lookups=new Map(),free=new Map(),recipes=new Map(),facilities=new Map();
  function push(map,k,v){const xs=map.get(k)||[];xs.push(v);map.set(k,xs);}
  for(const [id,r] of Object.entries(index.rules)){
    if(r.lookup)push(lookups,r.lookup,id);
    for(const t of arr(r.getOneFree))push(free,t,{id,guards:[]});
    for(const [g,ts] of Object.entries(r.getOneFreeProtected||{}))for(const t of arr(ts))push(free,t,{id,guards:[g]});
  }
  for(const [item,s] of Object.entries(data.itemSupply||{})){
    if(!s.exists)continue;
    for(const row of arr(s.manufacture)){
      const recipe=fixedRecipe(data,item,row.id);
      if(recipe)push(recipes,item,recipe);
    }
  }
  for(const [item,rows] of Object.entries(data.randomSpecimenRecipes||{}))for(const r of rows)push(recipes,item,r);
  for(const [id,f] of Object.entries(data.baseFacilityFunctions||{}))
    if(Array.isArray(f.research)&&Array.isArray(f.requires))for(const fn of arr(f.provides))push(facilities,fn,{id,...f});
  const targets=Object.entries(index.rules).filter(([id,r])=>id!=='STR_UNAVAILABLE'&&r.cost>0&&!arr(r.requires).length&&
    r.needItem&&recipes.has(r.neededItem||id)).map(([id,r])=>({id,item:r.neededItem||id,dependencies:arr(r.dependencies)}));
  // Graph-only hint for ranking, not evidence of availability.
  function spawnInput(item,seen=new Set(),depth=0){
    if(data.researchSpawnGrants?.[item]?.length)return true;
    if(depth>=4||seen.has(item))return false;
    const visit=new Set([...seen,item]);
    return (recipes.get(item)||[]).some(r=>Object.keys(r.requiredItems).some(k=>spawnInput(k,visit,depth+1)));
  }
  for(const t of targets)t.spawnIngredient=(recipes.get(t.item)||[]).some(r=>Object.keys(r.requiredItems).some(k=>spawnInput(k)));
  return {data,index,lookups,free,recipes,facilities,targets};
}
export function planManufactureContinuation(planner,world,prefix,target,covered,{maxDepth=8,maxAttempts=90,maxBridgeSteps=48,forceManufacture=true,preferRandom=false,partialGrants=false,restockPasses=0,reverseInputs=false,deadline=Infinity}={}){
  const {data,index,lookups,free,recipes,facilities}=planner,rules=index.rules;
  const protect=new Set([...world.researched].filter(id=>active(world,id)));
  const first={world,steps:[],added:[],purchases:new Set(prefix.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item))};
  let attempts=0;
  const history=n=>[...prefix,...n.steps];
  function append(n,steps,w,added=[],purchases=n.purchases){
    if(n.steps.length+steps.length>maxBridgeSteps||prefix.length+n.steps.length+steps.length>1200||
      [...protect].some(id=>!active(w,id)))return null;
    return {world:w,steps:[...n.steps,...steps],added:uniq([...n.added,...added]),purchases:new Set(purchases)};
  }
  function apply(n,step){
    if(!fundedManufactureMatches(history(n).at(-1),step))return null;
    if(step.type==='externalInputs'&&!validateResourceEvidence(data,n.world,step,history(n)))return null;
    if(step.type==='manufacture'&&!validateRouteManufacture(data,n.world,step,history(n)))return null;
    const out=applyOriginWitnessStep(n.world,step,data);
    if(!out.ok)return null;
    const purchases=new Set(n.purchases);
    if(step.resourceEvidence?.kind==='purchase')purchases.add(step.resourceEvidence.item);
    return append(n,[step],out.world,[],purchases);
  }
  function enter(seen,id,depth){
    if(Date.now()>=deadline||++attempts>maxAttempts||depth>maxDepth||seen.has(id))return null;
    return new Set([...seen,id]);
  }
  function needResearch(n,ids,seen,depth){
    for(const id of arr(ids)){n=ensureResearch(n,id,seen,depth,false);if(!n)return null;}
    return n;
  }
  function needFunctions(n,ids,seen,depth){
    for(const id of arr(ids)){n=ensureFunction(n,id,seen,depth);if(!n)return null;}
    return n;
  }
  function ensureFunction(n,fn,seen,depth){
    if(n.world.baseFunctions.has(fn))return n;
    const visit=enter(seen,'F:'+fn,depth);if(!visit)return null;
    const options=(facilities.get(fn)||[]).slice().sort((a,b)=>a.research.filter(k=>!active(n.world,k)).length-b.research.filter(k=>!active(n.world,k)).length||ordinal(a.id,b.id));
    for(const f of options.slice(0,6)){
      let p=needResearch(n,f.research,visit,depth+1);if(!p)continue;
      p=needFunctions(p,f.requires,visit,depth+1);if(!p)continue;
      if(p.world.baseFunctions.has(fn))return p;
      const result=apply(p,{type:'externalInputs',items:{},functions:[fn],assumption:true,
        reason:'조건부 건설 기능: '+f.id+' / '+fn,resourceEvidence:{kind:'facility',facility:f.id,function:fn}});
      if(result)return result;
    }
    return null;
  }
  function grant(n,item,qty){
    const count=qty-own(n.world,item);
    if(count<=0)return n;
    const h=history(n),steps=[planResearchGrant(data,n.world,h,item,count),planEventGrant(data,n.world,h,item,count),
      data.specimenSupplement?planMapRecovery(data,n.world,h,item,count):null];
    if(!partialGrants){const step=steps.find(Boolean);return step?apply(n,step):null;}
    // Try independently validated full awards first. A smaller award can be
    // followed by an ordinary source; never sum or invent source allowances.
    for(const step of steps){if(!step)continue;const p=apply(n,step);if(p&&own(p.world,item)>=qty)return p;}
    const providers=[[fixedResearchAllowance,planResearchGrant],[fixedEventAllowance,planEventGrant],
      ...(data.specimenSupplement?[[mapRecoveryAllowance,planMapRecovery]]:[])];
    const options=providers.flatMap(([allow,plan])=>{
      const q=Math.min(count,Math.max(0,...allow(data,n.world,h,item).map(a=>a.remaining)));
      return q>0&&q<count?[{q,step:plan(data,n.world,h,item,q)}]:[];
    }).sort((a,b)=>b.q-a.q);
    for(const option of options){if(!option.step)continue;const next=apply(n,option.step);
      if(next&&own(next.world,item)>own(n.world,item))return next;}
    return null;
  }
  function ensureItem(n,item,qty,seen,depth,forceMake=false){
    if(own(n.world,item)>=qty)return forceMake?null:n;
    const visit=enter(seen,'I:'+item,depth),s=data.itemSupply?.[item];
    if(!visit||!s?.exists||!finitePositive(qty)||qty>1000)return null;
    if(!forceMake){
      const granted=grant(n,item,qty);if(granted){if(!partialGrants||own(granted.world,item)>=qty)return granted;n=granted;}
      if(simplePurchase(s)&&!n.purchases.has(item)&&qty-own(n.world,item)===1){
        let p=needResearch(n,s.buyRequires,visit,depth+1);
        if(p)p=needFunctions(p,s.buyRequiresBaseFunc,visit,depth+1);
        if(p&&own(p.world,item)>=qty)return p;
        if(p){
          const result=apply(p,{type:'externalInputs',items:{[item]:1},functions:[],assumption:true,
            reason:'조건부 상점 구매: '+item+' / '+s.buyCost,
            resourceEvidence:{kind:'purchase',item,cost:s.buyCost}});
          if(result&&own(result.world,item)>=qty)return result;
        }
      }
      for(const source of arr(data.researchSpawnGrants?.[item]).slice(0,6)){
        const p=ensureResearch(n,source.research,visit,depth+1,false);
        const result=p&&grant(p,item,qty);if(result){if(!partialGrants||own(result.world,item)>=qty)return result;if(own(result.world,item)>own(n.world,item))n=result;}
      }
    }
    const options=(recipes.get(item)||[]).slice().sort((a,b)=>
      (preferRandom?Number(!!b.randomEvidence)-Number(!!a.randomEvidence):Number(!!a.randomEvidence)-Number(!!b.randomEvidence))||a.requires.filter(k=>!active(n.world,k)).length-b.requires.filter(k=>!active(n.world,k)).length||
      Object.keys(a.requiredItems).filter(k=>!own(n.world,k)).length-Object.keys(b.requiredItems).filter(k=>!own(n.world,k)).length||
      a.cost-b.cost||ordinal(a.id,b.id));
    for(const recipe of options.slice(0,6)){
      let p=needResearch(n,recipe.requires,visit,depth+1);if(!p)continue;
      p=needFunctions(p,recipe.requiresBaseFunc,visit,depth+1);if(!p)continue;
      const count=Math.ceil((qty-own(p.world,item))/recipe.quantity);
      if(recipe.randomEvidence&&(count!==1||!randomRecipeUnused(p.world,randomStep(item,recipe),history(p))))continue;
      if(count<=0){if(!forceMake)return p;continue;}
      if(count>3)continue;
      const inputs=Object.entries(recipe.requiredItems);
      if(reverseInputs)inputs.reverse();
      for(const [ingredient,amount] of inputs){
        p=ensureItem(p,ingredient,amount*count,visit,depth+1);if(!p)break;
      }
      if(!p)continue;
      // Producing a later ingredient may consume an earlier ingredient.
      // Replenish only an actual deficit, using the same evidence-bound
      // recursion, and stop after a bounded number of passes.
      for(let pass=0;pass<restockPasses&&p;pass++){
        const deficits=inputs.filter(([id,n])=>own(p.world,id)<n*count);
        if(!deficits.length)break;
        for(const [id,n] of deficits){
          if(own(p.world,id)>=n*count)continue;
          p=ensureItem(p,id,n*count,visit,depth+1);if(!p)break;
        }
      }
      if(!p||inputs.some(([id,n])=>own(p.world,id)<n*count))continue;
      const step=recipe.randomEvidence?randomStep(item,recipe):{type:'manufacture',item,recipe:recipe.id,count};
      if(!validateRouteManufacture(data,p.world,step,history(p))){
        const funding=planManufactureFunding(data,p.world,step,history(p));if(!funding)continue;
        p=apply(p,funding);if(!p)continue;
      }
      const result=apply(p,step);
      if(result&&own(result.world,item)>=qty)return result;
    }
    return null;
  }
  function complete(n,id,prefer,seen,depth,forceMake){
    const r=rules[id],w=n.world;
    if(!r||!(r.cost>0)||arr(r.requires).length||w.disabled.has(id)||w.pendingFree||w.activeResearch?.has(id))return null;
    if(!(index.unlockers.get(id)||[]).some(k=>active(w,k))&&!arr(r.dependencies).every(k=>active(w,k)))return null;
    if(w.researched.has(id)&&prefer===id)return null;
    if(w.researched.has(id)&&!forwardCandidates(index,w).some(c=>c.id===id&&c.kind==='repeat'))return null;
    let p=needFunctions(n,r.requiresBaseFunc,seen,depth+1);if(!p)return null;
    if(r.needItem){
      p=ensureItem(p,r.neededItem||id,1,seen,depth+1,forceMake);if(!p)return null;
    }else if(forceMake)return null;
    if(active(p.world,id)&&!w.researched.has(id))return forceMake?null:p;
    const repeat=p.world.researched.has(id),step=repeat?{type:'repeatResearch',id,assumeAvailability:true}:{type:'research',id};
    const avoid=new Set(covered);
    if(prefer!==id){for(const k of Object.keys(rules))if(k!==prefer)avoid.add(k);avoid.delete(prefer);}
    const tx=tryExtensionTransaction(data,index,p.world,history(p),{id,kind:repeat?'repeat':'lab',step,missing:{items:{},functions:[]}},avoid,protect,{preferredFree:prefer!==id?prefer:null});
    return tx?append(p,tx.steps,tx.world,tx.added):null;
  }
  function ensureResearch(n,id,seen,depth,forceMake){
    if(active(n.world,id))return forceMake?null:n;
    const visit=enter(seen,'R:'+id,depth),r=rules[id];
    if(!visit||!r||n.world.disabled.has(id)||id==='STR_UNAVAILABLE')return null;
    const direct=complete(n,id,id,visit,depth,forceMake);
    if(direct&&active(direct.world,id))return direct;
    const options=[];
    if(r.cost>0&&!arr(r.requires).length)options.push({deps:arr(r.dependencies),finish:id});
    if(!forceMake&&Number(r.cost)===0){
      // Zero-cost topics must be observed in an actual completion cascade.
      // Prepare the original gates before triggering a direct unlock.
      if(!arr(r.requires).length)options.push({deps:arr(r.dependencies),finish:id,auto:true});
      for(const src of index.unlockers.get(id)||[])options.push({deps:arr(r.requires),finish:src,auto:true});
    }
    for(const src of uniq([...(index.unlockers.get(id)||[]),...(lookups.get(id)||[])]))options.push({deps:[src],finish:id});
    if(!forceMake)for(const src of free.get(id)||[]){
      options.push({deps:src.guards,finish:src.id,prefer:id});
      // A protected lottery needs its guard AND the source's actual lab gates
      // before completion; the previous planner attempted only the guard.
      const source=rules[src.id];
      if(source?.cost>0&&!arr(source.requires).length){
        options.push({deps:uniq([...src.guards,...arr(source.dependencies)]),finish:src.id,prefer:id});
        for(const unlocker of index.unlockers.get(src.id)||[])
          options.push({deps:uniq([...src.guards,unlocker]),finish:src.id,prefer:id});
      }
    }
    options.sort((a,b)=>a.deps.filter(k=>!active(n.world,k)).length-b.deps.filter(k=>!active(n.world,k)).length||ordinal(key(a),key(b)));
    for(const opt of options.slice(0,10)){
      let p=n;
      if(opt.auto){
        p=needFunctions(p,r.requiresBaseFunc,visit,depth+1);if(!p)continue;
        if(r.needItem){p=ensureItem(p,r.neededItem||id,1,visit,depth+1);if(!p)continue;}
      }
      p=needResearch(p,opt.deps,visit,depth+1);if(!p)continue;
      if(active(p.world,id)){if(!forceMake)return p;continue;}
      // For an unprotected zero topic whose prerequisites are already active,
      // one further real lab completion may trigger the queue. Never grant it
      // directly; limit the number of trigger attempts and require the result.
      if(opt.auto&&opt.finish===id){
        const choices=forwardCandidates(index,p.world).filter(c=>c.kind==='lab'&&!Object.keys(c.missing.items).length&&!c.missing.functions.length)
          .sort((a,b)=>Number(!covered.has(b.id))-Number(!covered.has(a.id))||ordinal(a.id,b.id));
        for(const c of choices.slice(0,4)){
          const out=complete(p,c.id,c.id,visit,depth+1,false);
          if(out&&active(out.world,id))return out;
        }
        continue;
      }
      const out=complete(p,opt.finish,opt.prefer||id,visit,depth,forceMake);
      if(out&&active(out.world,id))return out;
    }
    return null;
  }
  if(world.pendingFree||forceManufacture&&own(world,target.item)>0)return null;
  const out=ensureResearch(first,target.id,new Set(),0,forceManufacture);
  return out&&out.steps.length&&active(out.world,target.id)&&(!forceManufacture||out.steps.some(s=>s.type==='manufacture'&&s.item===target.item))?{...out,attempts}:null;
}
export function expandManufactureWorld(data,world,prefix,covered,{rounds=3,trials=8,scanLimit=40}={}){
  const planner=makeManufacturePlanner(data),known=new Set(covered),suffix=[],newIds=new Set(),targets=[];
  let current=world,attempted=0,accepted=0;
  for(let round=0;round<rounds;round++){
    const rows=planner.targets.filter(t=>!active(current,t.id)&&!current.disabled.has(t.id)&&!own(current,t.item));
    const value=t=>Number(!known.has(t.id))*100+Number(t.spawnIngredient)*18-8*t.dependencies.filter(id=>!active(current,id)).length-
      3*Math.min(...(planner.recipes.get(t.item)||[]).map(r=>r.requires.filter(id=>!active(current,id)).length));
    rows.sort((a,b)=>value(b)-value(a)||ordinal(a.id,b.id));
    let best=null,score=-Infinity,success=0;
    for(const target of rows.slice(0,scanLimit)){
      if(success>=trials)break;
      attempted++;
      const p=planManufactureContinuation(planner,current,[...prefix,...suffix],target,known);
      if(!p)continue;success++;
      const novelty=p.added.filter(id=>!known.has(id));
      const v=novelty.length*100+p.added.length*3-p.steps.length+Number(p.steps.some(s=>s.resourceEvidence?.kind==='researchGrant'))*6;
      if(v>score){best={p,target};score=v;}
    }
    if(!best)break;
    current=best.p.world;suffix.push(...best.p.steps);accepted++;targets.push(best.target.id);
    for(const id of best.p.added){if(!covered.has(id))newIds.add(id);known.add(id);}
  }
  return {world:current,suffix,newIds:[...newIds].sort(),completedTargets:targets,attempted,accepted};
}
export async function manufactureSourceHash(data){
  return shaJSON([data.researchSpawnGrants,data.itemSupply,data.baseFacilityFunctions,data.meta.source.rules]);
}
export async function mergeManufactureExtensions(base,extra,data){
  if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==MANUFACTURE_EXTENSION_SCHEMA||extra.sourceVersion!==base.sourceVersion||
    extra.sourceHash!==base.sourceHash||extra.baseHash!==await baseRouteFingerprint(base)||
    extra.manufactureSourceHash!==await manufactureSourceHash(data)||!Array.isArray(extra.routes))throw Error('제조 확장 출처/부모 묶음 불일치');
  const parents=new Map(base.routes.map(r=>[r.candidateId,r])),seen=new Set(parents.keys()),covered=new Set(buildRegisteredCoverage(base).keys());
  for(const route of extra.routes){
    const p=parents.get(route.parentCandidateId),suffix=route.steps.slice(route.prefixLength);
    if(!p||seen.has(route.candidateId)||route.parentRouteHash!==p.routeHash||route.profileId!==p.profileId||
      route.originalResultHash!==p.originalResultHash||route.prefixLength!==p.steps.length||key(route.steps.slice(0,route.prefixLength))!==key(p.steps)||
      !suffix.some(s=>s.type==='manufacture')||suffix.some((s,i)=>!actions.has(s.type)||
        s.type==='externalInputs'&&!s.resourceEvidence||!fundedManufactureMatches(s,suffix[i+1]))||
      !p.finalActive.every(id=>route.finalActive.includes(id))||route.routeHash!==await registeredRouteHash(base.sourceHash,route)||
      route.extensionHash!==await extensionHash(extra.baseHash,route))throw Error('제조 확장 경로 지문/접두어 불일치');
    const novel=uniq(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
    if(!novel.length||key(novel)!==key(route.newDiscoveries))throw Error('제조 확장 신규 발견 집계 불일치');
    seen.add(route.candidateId);for(const t of route.researchTrace)for(const id of t.added)covered.add(id);
  }
  return {...base,routes:[...base.routes,...extra.routes],manufactureExtensionSummary:extra.summary};
}
