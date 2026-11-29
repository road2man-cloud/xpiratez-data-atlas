// Resource-backed branch continuation, retaining all existing active
// seed research and the actual chronology of the selected parent.
import {applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js';
import {makeForwardIndex,forwardCandidates} from './forward-core.js';
import {tryExtensionTransaction,baseRouteFingerprint,extensionHash} from './extension-core.js';
import {shaJSON,registeredRouteHash,buildRegisteredCoverage,REGISTERED_SCHEMA} from './registered-routes.js';
import {planResourceInputs,validateResourceEvidence,validateFixedManufacture} from './resource-core.js';
export const RESOURCE_EXTENSION_SCHEMA='XPZ_VO2_RESOURCE_FORWARD_EXTENSIONS_V1';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const ids=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort();
const key=x=>JSON.stringify(x);
const uniq=x=>[...new Set(x)].sort();
const allowed=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch','externalInputs','manufacture']);
const resourceAction=s=>s.type==='manufacture'||s.type==='externalInputs';
const gap=c=>Object.keys(c.missing?.items||{}).length>0||!!c.missing?.functions?.length;
function score(index,c,w,covered){
  const r=index.rules[c.id]||{},targets=uniq([c.id,...arr(r.unlocks),...arr(r.getOneFree),r.lookup].filter(id=>id&&index.rules[id]&&!w.disabled.has(id)&&!active(w,id)));
  return Number(!covered.has(c.id))*60+targets.filter(id=>!covered.has(id)).length*4+Number(gap(c))*12;
}
export function expandResourceWorld(data,world,prefix,covered,{rounds=10,trials=10,maxSteps=1200}={}){
  const index=makeForwardIndex(data),protect=new Set(ids(world)),discovered=new Set(covered),suffix=[],purchases=new Set(),newIds=new Set();
  let current=world,attempted=0,accepted=0,resourceTransactions=0;
  if(current.pendingFree)throw Error('Seed has pending free reward');
  for(let round=0;round<rounds;round++){
    const choices=forwardCandidates(index,current).filter(c=>['lab','repeat'].includes(c.kind))
      .sort((a,b)=>score(index,b,current,discovered)-score(index,a,current,discovered)||a.id.localeCompare(b.id,'en'));
    const shortlist=[...choices.filter(gap).slice(0,Math.ceil(trials*0.7)),...choices.filter(c=>!gap(c)).slice(0,Math.floor(trials*0.3))];
    let best=null,value=-Infinity;
    for(const c of shortlist){
      attempted++;
      const prep=planResourceInputs(data,current,c,{usedPurchases:purchases});
      if(!prep)continue;
      const tx=tryExtensionTransaction(data,index,prep.world,[...prefix,...suffix,...prep.steps],
        {...c,missing:{items:{},functions:[]}},discovered,protect);
      if(!tx||prefix.length+suffix.length+prep.steps.length+tx.steps.length>maxSteps)continue;
      const v=tx.novel.length*100+tx.net.length*3+(prep.steps.length?8:0)-prep.steps.length-tx.steps.length;
      if(v>value){best={prep,tx};value=v;}
    }
    if(!best)break;
    accepted++;if(best.prep.steps.length)resourceTransactions++;
    for(const id of best.prep.purchases)purchases.add(id);
    current=best.tx.world;suffix.push(...best.prep.steps,...best.tx.steps);
    for(const id of best.tx.added){if(!covered.has(id))newIds.add(id);discovered.add(id);}
  }
  return {world:current,suffix,newIds:[...newIds].sort(),attempted,accepted,resourceTransactions};
}
// Independently reapply every new suffix action with the source guards.
export function replayResourceSuffix(data,world,suffix){
  const purchases=new Set();let current=world;
  for(const step of suffix){
    if(!allowed.has(step.type))return {ok:false,reason:'Unsupported resource suffix action'};
    if(step.type==='externalInputs'){
      if(!validateResourceEvidence(data,current,step))return {ok:false,reason:'Missing/invalid resource source evidence'};
      const e=step.resourceEvidence;
      if(e.kind==='purchase'){if(purchases.has(e.item))return {ok:false,reason:'Duplicate conditional purchase'};purchases.add(e.item);}
    }
    if(step.type==='manufacture'&&!validateFixedManufacture(data,current,step))return {ok:false,reason:'Unsupported fixed manufacture'};
    const result=applyOriginWitnessStep(current,step,data);
    if(!result.ok)return result;current=result.world;
  }
  return current.pendingFree?{ok:false,reason:'Unresolved free reward'}:{ok:true,world:current};
}
export async function resourceSourceHash(data){return shaJSON([data.itemSupply,data.baseFacilityFunctions]);}
export async function mergeResourceExtensions(base,extra,data){
  if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==RESOURCE_EXTENSION_SCHEMA||
    extra.sourceHash!==base.sourceHash||extra.sourceVersion!==base.sourceVersion||
    extra.baseHash!==await baseRouteFingerprint(base)||extra.resourceSourceHash!==await resourceSourceHash(data)||!Array.isArray(extra.routes))
    throw Error('자원 확장 원본/부모 묶음 불일치');
  const parents=new Map(base.routes.map(r=>[r.candidateId,r])),seen=new Set(parents.keys()),covered=new Set(buildRegisteredCoverage(base).keys());
  for(const route of extra.routes){
    const parent=parents.get(route.parentCandidateId),suffix=route.steps.slice(route.prefixLength);
    if(!parent||seen.has(route.candidateId)||route.parentRouteHash!==parent.routeHash||
      route.profileId!==parent.profileId||route.originalResultHash!==parent.originalResultHash||
      route.prefixLength!==parent.steps.length||!suffix.length||
      key(route.steps.slice(0,route.prefixLength))!==key(parent.steps)||
      !suffix.some(resourceAction)||suffix.some(s=>!allowed.has(s.type)||s.type==='externalInputs'&&
        (!s.resourceEvidence||!['purchase','facility'].includes(s.resourceEvidence.kind)))||
      !parent.finalActive.every(id=>route.finalActive.includes(id))||
      route.routeHash!==await registeredRouteHash(base.sourceHash,route)||
      route.extensionHash!==await extensionHash(extra.baseHash,route))throw Error('자원 확장 경로 부모·순서·지문 불일치');
    const novel=uniq(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
    if(!novel.length||key(novel)!==key(route.newDiscoveries))throw Error('자원 확장 발견 연구 불일치');
    seen.add(route.candidateId);for(const t of route.researchTrace)for(const id of t.added)covered.add(id);
  }
  return {...base,routes:[...base.routes,...extra.routes],resourceExtensionSummary:extra.summary};
}
