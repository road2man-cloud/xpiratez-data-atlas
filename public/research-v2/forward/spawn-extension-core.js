// V8: targeted forward routes from fixed laboratory output to the
// research that needs that item. No synthetic research state or stock.
import {applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js';
import {makeForwardIndex} from './forward-core.js';
import {tryExtensionTransaction,baseRouteFingerprint,extensionHash} from './extension-core.js';
import {planResourceInputs,validateResourceEvidence} from './resource-core.js';
import {fixedResearchAllowance,planResearchGrant} from './research-grant-core.js';
import {buildRegisteredCoverage,registeredRouteHash,shaJSON,REGISTERED_SCHEMA} from './registered-routes.js';
export const SPAWN_EXTENSION_SCHEMA='XPZ_VO2_SPAWN_FORWARD_EXTENSIONS_V1';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const uniq=x=>[...new Set(x)].sort();
const key=x=>JSON.stringify(x);
const own=(w,id)=>Number(w.items?.[id]||0);
const actions=new Set(['research','repeatResearch','freeResearch','externalInputs','manufacture']);
const grantStep=s=>s.type==='externalInputs'&&s.resourceEvidence?.kind==='researchGrant';
export function spawnTargets(data){
  return Object.entries(data.researchRules).filter(([id,r])=>id!=='STR_UNAVAILABLE'&&r.cost>0&&!arr(r.requires).length&&
    r.needItem&&data.researchSpawnGrants?.[r.neededItem||id]?.some(g=>g.research!==id))
    .map(([id,r])=>({id,item:r.neededItem||id,dependencies:arr(r.dependencies)}));
}
export function planSpawnContinuation(data,world,prefix,target,covered,{maxDepth=5,maxAttempts=40,maxBridgeSteps=36}={}){
  const index=makeForwardIndex(data),rules=index.rules,protectedIds=new Set([...world.researched].filter(id=>active(world,id)));
  const lookups=new Map();
  for(const [id,r] of Object.entries(rules))if(r.lookup)lookups.set(r.lookup,[...(lookups.get(r.lookup)||[]),id]);
  const first={world,steps:[],added:[],purchases:new Set(prefix.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item))};
  let attempts=0;
  const history=n=>[...prefix,...n.steps];
  function append(n,steps,w,added=[],purchases=n.purchases){
    if(n.steps.length+steps.length>maxBridgeSteps||prefix.length+n.steps.length+steps.length>1200||
      [...protectedIds].some(id=>!active(w,id)))return null;
    return {world:w,steps:[...n.steps,...steps],added:uniq([...n.added,...added]),purchases:new Set(purchases)};
  }
  function labCandidate(w,id){
    const r=rules[id];if(!r||!(r.cost>0)||arr(r.requires).length||w.disabled.has(id)||w.researched.has(id)||w.pendingFree||w.activeResearch?.has(id))return null;
    if(!(index.unlockers.get(id)||[]).some(k=>active(w,k))&&!arr(r.dependencies).every(k=>active(w,k)))return null;
    const item=r.neededItem||id;
    return {id,kind:'lab',step:{type:'research',id},missing:{items:r.needItem&&own(w,item)<1?{[item]:1}:{},
      functions:arr(r.requiresBaseFunc).filter(f=>!w.baseFunctions.has(f))}};
  }
  function complete(n,id,visiting,depth,forceGrant){
    let c=labCandidate(n.world,id);if(!c)return null;
    if(forceGrant){
      const item=rules[id].neededItem||id;
      if(own(n.world,item)>0)return null;
      let candidate=n;
      if(!fixedResearchAllowance(data,n.world,history(n),item).length){
        candidate=null;
        for(const source of arr(data.researchSpawnGrants?.[item]).slice(0,8)){
          const p=ensure(n,source.research,visiting,depth+1,false);
          if(p&&fixedResearchAllowance(data,p.world,history(p),item).length){candidate=p;break;}
        }
      }
      if(!candidate)return null;
      const award=planResearchGrant(data,candidate.world,history(candidate),item,1);
      if(!award||!validateResourceEvidence(data,candidate.world,award,history(candidate)))return null;
      const out=applyOriginWitnessStep(candidate.world,award,data);
      if(!out.ok)return null;
      n=append(candidate,[award],out.world);if(!n)return null;
      c=labCandidate(n.world,id);if(!c)return null;
    }
    const p=planResourceInputs(data,n.world,c,{usedPurchases:n.purchases,history:history(n)});
    if(!p)return null;
    const tx=tryExtensionTransaction(data,index,p.world,[...history(n),...p.steps],{...c,missing:{items:{},functions:[]}},covered,protectedIds);
    return tx?append(n,[...p.steps,...tx.steps],tx.world,tx.added,p.purchases):null;
  }
  function ensure(n,id,seen,depth,forceGrant){
    if(active(n.world,id))return forceGrant?null:n;
    if(++attempts>maxAttempts||depth>maxDepth||seen.has(id)||n.world.disabled.has(id)||id==='STR_UNAVAILABLE'||!rules[id])return null;
    const visiting=new Set([...seen,id]),r=rules[id];
    const direct=complete(n,id,visiting,depth,forceGrant);
    if(direct&&active(direct.world,id))return direct;
    const options=[];
    if(r.cost>0&&!arr(r.requires).length)options.push(arr(r.dependencies));
    for(const source of uniq([...(index.unlockers.get(id)||[]),...(lookups.get(id)||[])]))options.push([source]);
    options.sort((a,b)=>a.filter(x=>!active(n.world,x)).length-b.filter(x=>!active(n.world,x)).length||key(a).localeCompare(key(b),'en'));
    for(const deps of options.slice(0,8)){
      let p=n;
      for(const dep of deps){p=ensure(p,dep,visiting,depth+1,false);if(!p)break;}
      if(!p)continue;
      if(active(p.world,id)){if(!forceGrant)return p;continue;}
      const out=complete(p,id,visiting,depth,forceGrant);
      if(out&&active(out.world,id))return out;
    }
    return null;
  }
  if(world.pendingFree||own(world,target.item)>0)return null;
  const out=ensure(first,target.id,new Set(),0,true);
  return out&&out.steps.some(s=>grantStep(s)&&s.resourceEvidence.item===target.item)&&active(out.world,target.id)?{...out,attempts}:null;
}
export function expandSpawnWorld(data,world,prefix,covered,{rounds=4,trials=12}={}){
  const targets=spawnTargets(data),known=new Set(covered),suffix=[],newIds=new Set(),completedTargets=[];
  let current=world,attempted=0,accepted=0;
  for(let round=0;round<rounds;round++){
    const rows=targets.filter(t=>!active(current,t.id)&&!current.disabled.has(t.id)&&!own(current,t.item));
    const score=t=>Number(!known.has(t.id))*100+Number(fixedResearchAllowance(data,current,[...prefix,...suffix],t.item).length>0)*30-
      5*t.dependencies.filter(d=>!active(current,d)).length;
    rows.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id,'en'));
    let best=null,value=-Infinity,success=0;
    for(const target of rows.slice(0,trials*4)){
      if(success>=trials)break;
      attempted++;
      const p=planSpawnContinuation(data,current,[...prefix,...suffix],target,known);
      if(!p)continue;success++;
      const v=p.added.filter(id=>!known.has(id)).length*100+p.added.length*3-p.steps.length;
      if(v>value){best={p,target};value=v;}
    }
    if(!best)break;
    current=best.p.world;suffix.push(...best.p.steps);accepted++;completedTargets.push(best.target.id);
    for(const id of best.p.added){if(!covered.has(id))newIds.add(id);known.add(id);}
  }
  return {world:current,suffix,newIds:[...newIds].sort(),completedTargets,attempted,accepted};
}
export async function spawnSourceHash(data){
  if(!data.researchSpawnGrants)throw Error('Fixed research output source not bound');
  return shaJSON([data.researchSpawnGrants,data.itemSupply,data.baseFacilityFunctions,data.meta.source.rules]);
}
export async function mergeSpawnExtensions(base,extra,data){
  if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==SPAWN_EXTENSION_SCHEMA||extra.sourceVersion!==base.sourceVersion||
    extra.sourceHash!==base.sourceHash||extra.baseHash!==await baseRouteFingerprint(base)||
    extra.spawnSourceHash!==await spawnSourceHash(data)||!Array.isArray(extra.routes))
    throw Error('연구 생성물 확장 출처/부모 묶음 불일치');
  const parents=new Map(base.routes.map(r=>[r.candidateId,r])),seen=new Set(parents.keys()),covered=new Set(buildRegisteredCoverage(base).keys());
  for(const route of extra.routes){
    const p=parents.get(route.parentCandidateId),suffix=route.steps.slice(route.prefixLength);
    if(!p||seen.has(route.candidateId)||route.parentRouteHash!==p.routeHash||route.profileId!==p.profileId||
      route.originalResultHash!==p.originalResultHash||route.prefixLength!==p.steps.length||
      key(route.steps.slice(0,route.prefixLength))!==key(p.steps)||!suffix.some(grantStep)||
      suffix.some(s=>!actions.has(s.type)||s.type==='externalInputs'&&!s.resourceEvidence)||
      !p.finalActive.every(id=>route.finalActive.includes(id))||route.routeHash!==await registeredRouteHash(base.sourceHash,route)||
      route.extensionHash!==await extensionHash(extra.baseHash,route))throw Error('연구 생성물 확장 경로 지문/접두어 불일치');
    const novel=uniq(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
    if(!novel.length||key(novel)!==key(route.newDiscoveries))throw Error('연구 생성물 신규 발견 집계 불일치');
    seen.add(route.candidateId);for(const t of route.researchTrace)for(const id of t.added)covered.add(id);
  }
  return {...base,routes:[...base.routes,...extra.routes],spawnExtensionSummary:extra.summary};
}
