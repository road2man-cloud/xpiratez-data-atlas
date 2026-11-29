// V12: adaptive target scheduling and exact forward continuation.
// Prior failures are pair-specific observations, never a global impossibility.
import {makeForwardIndex,forwardCandidates} from './forward-core.js';
import {tryExtensionTransaction,baseRouteFingerprint,extensionHash} from './extension-core.js';
import {planResourceInputs,sourcePotential,fundedManufactureMatches} from './resource-core.js';
import {planTargetContinuation,rankTargetParents,targetSourceHash,GAP_LABELS} from './target-extension-core.js';
import {buildRegisteredCoverage,registeredRouteHash,shaJSON,REGISTERED_SCHEMA} from './registered-routes.js';
export const ADAPTIVE_SCHEMA='XPZ_VO2_ADAPTIVE_FORWARD_V1';
const arr=x=>Array.isArray(x)?x:[];
const uniq=x=>[...new Set(x)].sort();
const key=x=>JSON.stringify(x);
const ordinal=(a,b)=>a<b?-1:a>b?1:0;
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const actions=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch','externalInputs','manufacture','advanceMonth']);
export function priorTargetHistory(pack){
 const byCategory={},pairs=new Set(),attemptedTargets=new Set();
 for(const a of arr(pack?.attempts)){
  const c=byCategory[a.category]??={attempts:0,successes:0,discoveries:0};
  c.attempts++;attemptedTargets.add(a.target);
  if(a.status==='PRODUCED')c.successes++;
  for(const p of arr(a.parents)){
   if(p.status==='PRODUCED')c.discoveries+=Number(p.newDiscoveries)||0;
   else if(p.status==='NO_PATH_IN_BUDGET')pairs.add(key([a.target,p.id]));
  }
 }
 return {byCategory,pairs,attemptedTargets};
}
// Laplace-smoothed discoveries per attempted target. Even unproductive
// categories keep a bounded exploration turn; never permanently blacklist.
export function categoryWeight(stats){
 return Math.max(1,Math.min(8,Math.round(1+5*(Number(stats?.discoveries||0)+2)/(Number(stats?.attempts||0)+8))));
}
export function adaptiveTargetQueue(gaps,history,{limit=224}={}){
 const groups=new Map(),result=[],selected=new Set();
 for(const row of gaps.rows){
  if(row.category==='SENTINEL'||!row.rankedParents.length)continue;
  const xs=groups.get(row.category)||[];xs.push(row);groups.set(row.category,xs);
 }
 const priority=(a,b)=>Number(history.attemptedTargets.has(a.id))-Number(history.attemptedTargets.has(b.id))||
  a.rankedParents[0].score-b.rankedParents[0].score||Number(!!a.item)-Number(!!b.item)||
  a.functions.length-b.functions.length||ordinal(a.id,b.id);
 const cats=[...groups.keys()].sort((a,b)=>categoryWeight(history.byCategory[b])-categoryWeight(history.byCategory[a])||ordinal(a,b));
 for(const rows of groups.values())rows.sort(priority);
 // Weighted fair rounds: exploitation proportional to empirical yield, but
 // every nonempty lane receives one slot in each round.
 while(result.length<limit&&[...groups.values()].some(xs=>xs.length)){
  for(const c of cats){
   const xs=groups.get(c),quota=categoryWeight(history.byCategory[c]);
   for(let i=0;i<quota&&xs.length&&result.length<limit;i++){
    const row=xs.shift();if(selected.has(row.id))continue;selected.add(row.id);result.push(row);
   }
  }
 }
 return result;
}
// Use a bounded target-specific signature to diversify equivalent-looking
// parents. Same research signature does not establish identical inventory:
// reserve a second pass through duplicate signatures if slots remain.
export function targetSignature(planner,row,p){
 const related=new Set([row.id,...row.dependencies,...row.requires,...row.unlockers,...row.lookup,...row.reenablers]);
 for(const f of row.free){related.add(f.source);for(const g of f.guards)related.add(g);}
 for(const e of row.events)for(const id of [...e.positive,...e.negative])related.add(id);
 if(row.item){
  const s=planner.data.itemSupply?.[row.item];
  for(const id of arr(s?.buyRequires))related.add(id);
  for(const rec of arr(s?.manufacture))for(const id of arr(rec.requires))related.add(id);
  for(const g of arr(planner.data.researchSpawnGrants?.[row.item]))related.add(g.research);
 }
 for(let depth=0;depth<2;depth++)for(const id of [...related]){
  const r=planner.data.researchRules[id];
  for(const dep of [...arr(r?.dependencies),...arr(r?.requires)])related.add(dep);
 }
 return key([...related].sort(ordinal).map(id=>[id,p.active.has(id)?1:p.disabled.has(id)?-1:0]));
}
export function chooseAdaptiveParents(planner,row,parents,history,{limit=4}={}){
 const byId=new Map(parents.map(p=>[p.route.candidateId,p]));
 const rows=rankTargetParents(planner,row,parents,{limit:parents.length})
  .filter(p=>!history.pairs.has(key([row.id,p.candidateId])));
 // Prefer newly produced routes only when their original gate score is
 // competitive. Avoid selecting many copies of the same relevant state.
 rows.sort((a,b)=>a.score-b.score||
  Number(!byId.get(a.candidateId).route.adaptiveDepth)-Number(!byId.get(b.candidateId).route.adaptiveDepth)||
  a.steps-b.steps||ordinal(a.candidateId,b.candidateId));
 const picked=[],seen=new Set(),deferred=[];
 for(const hit of rows){
  const p=byId.get(hit.candidateId),signature=targetSignature(planner,row,p);
  if(seen.has(signature)){deferred.push(hit);continue;}
  seen.add(signature);picked.push(hit);
  if(picked.length>=limit)return picked;
 }
 return [...picked,...deferred].slice(0,limit);
}
function estimate(index,c,w,covered){
 const r=index.rules[c.id]||{};
 const next=uniq([c.id,r.lookup,...arr(r.unlocks),...arr(r.getOneFree),
  ...Object.entries(r.getOneFreeProtected||{}).flatMap(([g,ids])=>active(w,g)?arr(ids):[])].filter(id=>id&&index.rules[id]&&!active(w,id)&&!w.disabled.has(id)));
 return Number(!covered.has(c.id))*80+next.filter(id=>!covered.has(id)).length*8+Math.min(12,next.length);
}
export function expandAdaptiveFrontier(data,world,prefix,covered,{rounds=10,trials=6,scanLimit=64,maxSteps=1200}={}){
 const index=makeForwardIndex(data),protect=new Set([...world.researched].filter(id=>active(world,id)));
 const known=new Set(covered),suffix=[],newIds=new Set(),purchases=new Set(prefix.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item));
 let current=world,attempted=0,accepted=0,bridgeRounds=0;
 if(world.pendingFree)return {world,suffix,newIds:[],attempted,accepted};
 for(let round=0;round<rounds;round++){
  const history=[...prefix,...suffix];
  const choices=forwardCandidates(index,current).filter(c=>c.kind!=='free').map(c=>({c,score:estimate(index,c,current,known)}))
   .sort((a,b)=>b.score-a.score||ordinal(a.c.id,b.c.id)||ordinal(key(a.c.step),key(b.c.step)));
  let best=null,value=-Infinity,successful=0,scanned=0;
  for(const {c,score} of choices){
   if(scanned++>=scanLimit||successful>=trials)break;
   const need=Object.keys(c.missing?.items||{}).length||c.missing?.functions?.length;
   if(need&&!sourcePotential(data,current,c,history))continue;
   const prep=need?planResourceInputs(data,current,c,{usedPurchases:purchases,history}):{world:current,steps:[],purchases};
   if(!prep)continue;
   attempted++;
   const tx=tryExtensionTransaction(data,index,prep.world,[...history,...prep.steps],{...c,missing:{items:{},functions:[]}},known,protect);
   if(!tx||history.length+prep.steps.length+tx.steps.length>maxSteps)continue;
   successful++;
   const rank=tx.novel.length*100+tx.net.length*3+Math.min(20,score/10)-prep.steps.length-tx.steps.length;
   if(rank>value){best={prep,tx};value=rank;}
  }
  if(!best)break;
  if(!best.tx.novel.length){if(++bridgeRounds>2)break;}else bridgeRounds=0;
  accepted++;current=best.tx.world;suffix.push(...best.prep.steps,...best.tx.steps);
  for(const id of best.prep.purchases)purchases.add(id);
  for(const id of best.tx.added){if(!covered.has(id))newIds.add(id);known.add(id);}
 }
 return {world:current,suffix,newIds:[...newIds].sort(),attempted,accepted};
}
export function planAdaptiveTarget(planner,world,prefix,row,covered,{followRounds=10}={}){
 const plan=planTargetContinuation(planner,world,prefix,row,covered,{maxDepth:9,maxAttempts:125,followRounds:0});
 if(!plan||!active(plan.world,row.id)||!plan.newIds.includes(row.id))return null;
 const follow=expandAdaptiveFrontier(planner.data,plan.world,[...prefix,...plan.suffix],new Set([...covered,...plan.newIds]),{rounds:followRounds});
 return {...plan,world:follow.world,suffix:[...plan.suffix,...follow.suffix],
  newIds:uniq([...plan.newIds,...follow.newIds]),followActions:follow.accepted,followAttempts:follow.attempted};
}
export async function adaptiveHash(baseHash,route){
 return shaJSON([await extensionHash(baseHash,route),route.target,route.category,route.lane,route.targetReachedAfter,route.adaptiveDepth]);
}
export async function mergeAdaptiveExtensions(base,extra,data){
 if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==ADAPTIVE_SCHEMA||extra.sourceVersion!==base.sourceVersion||
  extra.sourceHash!==base.sourceHash||extra.baseHash!==await baseRouteFingerprint(base)||
  extra.targetSourceHash!==await targetSourceHash(data)||!Array.isArray(extra.routes))throw Error('적응형 확장 출처/부모 묶음 불일치');
 const parents=new Map(base.routes.map(r=>[r.candidateId,r])),depths=new Map(base.routes.map(r=>[r.candidateId,0]));
 const covered=new Set(buildRegisteredCoverage(base).keys());
 for(const route of extra.routes){
  const p=parents.get(route.parentCandidateId),suffix=route.steps.slice(route.prefixLength);
  if(!p||parents.has(route.candidateId)||route.parentRouteHash!==p.routeHash||route.profileId!==p.profileId||
   route.originalResultHash!==p.originalResultHash||route.prefixLength!==p.steps.length||
   key(route.steps.slice(0,route.prefixLength))!==key(p.steps)||!suffix.length||
   route.adaptiveDepth!==depths.get(p.candidateId)+1||!Object.hasOwn(GAP_LABELS,route.category)||
   !['LAB_CHAIN','EVENT_CHAIN'].includes(route.lane)||!Number.isSafeInteger(route.targetReachedAfter)||
   route.targetReachedAfter<1||route.targetReachedAfter>suffix.length||
   !route.finalActive.includes(route.target)||!route.newDiscoveries.includes(route.target)||
   !route.researchTrace.some(t=>t.index>=route.prefixLength&&t.index<route.prefixLength+route.targetReachedAfter&&t.added.includes(route.target))||
   !p.finalActive.every(id=>route.finalActive.includes(id))||
   suffix.some((s,i)=>!actions.has(s.type)||s.type==='externalInputs'&&!s.resourceEvidence||
    s.type==='advanceMonth'&&!s.calendarEvidence||!fundedManufactureMatches(s,suffix[i+1]))||
   route.routeHash!==await registeredRouteHash(base.sourceHash,route)||route.adaptiveHash!==await adaptiveHash(extra.baseHash,route))
   throw Error('적응형 확장 단계/부모 지문 불일치: '+route.candidateId);
  const novel=uniq(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
  if(!novel.length||key(novel)!==key(route.newDiscoveries))throw Error('적응형 확장 신규 발견 집계 불일치');
  parents.set(route.candidateId,route);depths.set(route.candidateId,route.adaptiveDepth);
  for(const id of novel)covered.add(id);
 }
 if(extra.summary&&(extra.summary.extensionRoutes!==extra.routes.length||extra.summary.totalDiscovered!==covered.size||
  extra.summary.newDiscoveries!==covered.size-buildRegisteredCoverage(base).size))
  throw Error('적응형 확장 요약 집계 불일치');
 return {...base,routes:[...base.routes,...extra.routes],adaptiveExtensionSummary:extra.summary};
}
