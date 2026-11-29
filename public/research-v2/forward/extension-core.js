// Exact chronological extension of registered worlds; no new external inputs.
// All proposed completions use the existing replay engine. Never combine
// distinct campaign worlds or set a research flag directly.
import {applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js';
import {auditOriginCampaignContext} from '../../soldiers/modern/origin-campaign-context.js';
import {makeForwardIndex,forwardCandidates} from './forward-core.js';
import {shaJSON,registeredRouteHash,buildRegisteredCoverage,REGISTERED_SCHEMA} from './registered-routes.js';
export const EXTENSION_SCHEMA='XPZ_VO2_FORWARD_EXTENSIONS_V1';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const ids=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort();
const unique=xs=>[...new Set(xs)];
const stable=x=>JSON.stringify(x);
const ordinal=(a,b)=>a<b?-1:a>b?1:0;
const allowed=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch']);
export function selectExtensionSeeds(routes,limit){
  const left=[...routes],picked=[],seen=new Set();
  while(left.length&&picked.length<limit){
    let best=-1,score=-1;
    for(let i=0;i<left.length;i++){
      const route=left[i],n=route.finalActive.filter(id=>!seen.has(id)).length;
      if(n>score||n===score&&(best<0||route.steps.length<left[best].steps.length||
        route.steps.length===left[best].steps.length&&ordinal(route.candidateId,left[best].candidateId)<0)){
        best=i;score=n;
      }
    }
    const [route]=left.splice(best,1);picked.push(route);
    for(const id of route.finalActive)seen.add(id);
  }
  return picked;
}
function estimate(index,c,w,covered){
  const r=index.rules[c.id]||{};
  const free=[...arr(r.getOneFree),...Object.entries(r.getOneFreeProtected||{}).flatMap(([guard,v])=>active(w,guard)?arr(v):[])];
  const possible=unique([c.id,r.lookup,...arr(r.unlocks),...free].filter(id=>id&&index.rules[id]&&!w.disabled.has(id)&&!active(w,id)));
  const fresh=possible.filter(id=>!covered.has(id)).length;
  return Number(!covered.has(c.id))*30+Math.min(fresh,20)*5+Math.min(possible.length,20)+(c.kind==='lab'?3:c.kind==='repeat'?1:0);
}
// One complete transaction includes immediate free rewards, not an illegal
// intermediate world with a pending lottery. The caller's world is untouched.
export function tryExtensionTransaction(data,index,world,prefix,candidate,covered,protectedIds,{freeLimit=8,preferredFree=null}={}){
  if(world.pendingFree||!allowed.has(candidate.step?.type)||candidate.step.type==='freeResearch'||
    Object.keys(candidate.missing?.items||{}).length||candidate.missing?.functions?.length)return null;
  const history=[],added=new Set();
  function apply(w,step){
    if(!allowed.has(step.type)||step.id==='STR_UNAVAILABLE'||step.research==='STR_UNAVAILABLE')return null;
    if(['eventResearch','missionResearch'].includes(step.type)&&auditOriginCampaignContext([...prefix,...history,step],data).kind!=='compatible')return null;
    const result=applyOriginWitnessStep(w,step,data);
    if(!result.ok||active(result.world,'STR_UNAVAILABLE'))return null;
    for(const id of result.world.researched)if(!w.researched.has(id))added.add(id);
    history.push(step);
    return result.world;
  }
  let w=apply(world,candidate.step);if(!w)return null;
  for(let i=0;w.pendingFree&&i<freeLimit;i++){
    const choices=forwardCandidates(index,w).filter(c=>c.kind==='free')
      .sort((a,b)=>Number(b.id===preferredFree)-Number(a.id===preferredFree)||estimate(index,b,w,covered)-estimate(index,a,w,covered)||ordinal(a.id,b.id));
    let next=null;
    for(const c of choices){
      const trial=apply(w,c.step);
      if(trial){next=trial;break;}
    }
    if(!next)return null;
    w=next;
  }
  if(w.pendingFree||[...protectedIds].some(id=>!active(w,id)))return null;
  const net=ids(w).filter(id=>!active(world,id));
  const novel=[...added].filter(id=>!covered.has(id));
  if(!net.length&&!novel.length)return null;
  return {world:w,steps:history,added:[...added].sort(),net,novel};
}
export function expandRegisteredWorld(data,world,prefix,covered,{rounds=16,trials=12,maxSteps=1200}={}){
  const index=makeForwardIndex(data),protectedIds=new Set(ids(world)),discovered=new Set(covered),suffix=[],newIds=new Set();
  let current=world,attempted=0,accepted=0;
  if(current.pendingFree)throw Error('Seed has unresolved free research');
  for(let round=0;round<rounds;round++){
    const choices=forwardCandidates(index,current).filter(c=>c.kind!=='free'&&!Object.keys(c.missing?.items||{}).length&&!c.missing?.functions?.length);
    choices.sort((a,b)=>estimate(index,b,current,discovered)-estimate(index,a,current,discovered)||
      ordinal(a.id,b.id)||ordinal(stable(a.step),stable(b.step)));
    let best=null,score=-Infinity;
    for(const c of choices.slice(0,trials)){
      attempted++;
      const tx=tryExtensionTransaction(data,index,current,[...prefix,...suffix],c,discovered,protectedIds);
      if(!tx||prefix.length+suffix.length+tx.steps.length>maxSteps)continue;
      const value=tx.novel.length*100+tx.net.length*3-tx.steps.length;
      if(value>score){best=tx;score=value;}
    }
    if(!best)break;
    accepted++;current=best.world;suffix.push(...best.steps);
    for(const id of best.added){if(!covered.has(id))newIds.add(id);discovered.add(id);}
  }
  return {world:current,suffix,newIds:[...newIds].sort(),attempted,accepted};
}
export async function baseRouteFingerprint(base){
  return shaJSON([base.sourceHash,base.routes.map(r=>r.routeHash)]);
}
export async function extensionHash(baseHash,route){
  return shaJSON([baseHash,route.routeHash,route.parentCandidateId,route.parentRouteHash,route.prefixLength,route.newDiscoveries]);
}
// Keep original pack and suffix production separate; verify that each child
// is an exact continuation of ONE registered route, not a fabricated union.
export async function mergeForwardExtensions(base,extra){
  if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==EXTENSION_SCHEMA||
    extra.sourceHash!==base.sourceHash||extra.sourceVersion!==base.sourceVersion||
    extra.baseHash!==await baseRouteFingerprint(base)||!Array.isArray(extra.routes))
    throw Error('후속 경로와 기존 등록 묶음의 출처/지문 불일치');
  const parents=new Map(base.routes.map(r=>[r.candidateId,r])),seen=new Set(parents.keys());
  const covered=new Set(buildRegisteredCoverage(base).keys());
  for(const route of extra.routes){
    const parent=parents.get(route.parentCandidateId);
    if(!parent||seen.has(route.candidateId)||route.parentRouteHash!==parent.routeHash||
      route.profileId!==parent.profileId||route.originalResultHash!==parent.originalResultHash||
      route.prefixLength!==parent.steps.length||route.steps.length<=route.prefixLength||
      stable(route.steps.slice(0,route.prefixLength))!==stable(parent.steps)||
      route.steps.slice(route.prefixLength).some(step=>!allowed.has(step.type))||
      !parent.finalActive.every(id=>route.finalActive.includes(id))||
      route.routeHash!==await registeredRouteHash(base.sourceHash,route)||
      route.extensionHash!==await extensionHash(extra.baseHash,route))
      throw Error('후속 경로 부모·순서·지문 불일치: '+route.candidateId);
    const actual=unique(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id))).sort();
    if(!actual.length||stable(actual)!==stable(route.newDiscoveries))throw Error('신규 연구 발견 집계 불일치: '+route.candidateId);
    seen.add(route.candidateId);
    for(const t of route.researchTrace)for(const id of t.added)covered.add(id);
  }
  return {...base,routes:[...base.routes,...extra.routes],extensionSummary:extra.summary};
}
