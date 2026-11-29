// V11: target-first continuation over exact independent registered worlds.
// Classification and ranking are graph heuristics, not proof of impossibility.
import {makeManufacturePlanner,planManufactureContinuation} from './manufacture-extension-core.js';
import {makeEventPlanner,planEventContinuation,earliestEventMonth} from './event-extension-core.js';
import {expandRegisteredWorld,baseRouteFingerprint,extensionHash} from './extension-core.js';
import {buildRegisteredCoverage,registeredRouteHash,shaJSON,REGISTERED_SCHEMA} from './registered-routes.js';
import {simplePurchase,fundedManufactureMatches} from './resource-core.js';
import {mapRecoverySources} from './map-recovery-core.js';
export const TARGET_SCHEMA='XPZ_VO2_TARGET_FORWARD_EXTENSIONS_V1';
const arr=x=>Array.isArray(x)?x:[];
const uniq=x=>[...new Set(x)].sort();
const key=x=>JSON.stringify(x);
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const ordinal=(a,b)=>a<b?-1:a>b?1:0;
const actions=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch','externalInputs','manufacture','advanceMonth']);
export const GAP_LABELS={
 LAB:'일반 연구실 선행조건',AUTO_ZERO:'비용 0 자동 연구',PROTECTED:'보호·직접 해금 연구',
 FREE_LOOKUP:'무료 지급·lookup',EVENT_MISSION:'이벤트·임무 지급',
 SPECIMEN_SOURCE:'표본 공급 연결 필요',SPECIMEN_UNMODELED:'표본 공급 모델 미연결',
 SENTINEL:'사용 불가 표식',OTHER:'현재 모델에서 해금 방식 미확인'
};
export function makeTargetPlanner(data){
 const lab=makeManufacturePlanner(data),events=makeEventPlanner(data),awards=new Map(),reenablers=new Map();
 const push=(map,id,v)=>map.set(id,[...(map.get(id)||[]),v]);
 for(const row of events.all)push(awards,row.id,row);
 for(const [id,r] of Object.entries(data.researchRules))for(const t of arr(r.reenables))push(reenablers,t,id);
 return {data,lab,events,awards,reenablers};
}
export function parentStates(routes){
 return routes.map(route=>({route,active:new Set(route.finalActive),disabled:new Set(route.finalDisabled)}));
}
function sourcesOf(planner,id){
 const {data,lab,awards,reenablers}=planner,r=data.researchRules[id],item=r.needItem?(r.neededItem||id):null,s=data.itemSupply?.[item];
 const supply=[];
 if(item){
  if(simplePurchase(s))supply.push('PURCHASE');
  if((lab.recipes.get(item)||[]).some(r=>!r.randomEvidence))supply.push('FIXED_MANUFACTURE');
  if(data.randomSpecimenRecipes?.[item]?.length)supply.push('CONDITIONAL_RANDOM_MANUFACTURE');
  if(data.researchSpawnGrants?.[item]?.length)supply.push('FIXED_RESEARCH_GRANT');
  if(arr(s?.eventGrants).some(e=>arr(e.grants).some(g=>['every','everyMulti'].includes(g.mode))))supply.push('EVENT_GRANT');
  if(data.specimenSupplement&&mapRecoverySources(data,item).length)supply.push('MAP_RECOVERY_AFTER_WITNESSED_MISSION');
 }
 const unlockers=uniq(lab.index.unlockers.get(id)||[]),lookup=uniq(lab.lookups.get(id)||[]),
  free=(lab.free.get(id)||[]).map(x=>({source:x.id,guards:x.guards})),event=awards.get(id)||[];
 let category;
 if(id==='STR_UNAVAILABLE')category='SENTINEL';
 else if(event.length)category='EVENT_MISSION';
 else if(free.length||lookup.length)category='FREE_LOOKUP';
 else if(arr(r.requires).length)category='PROTECTED';
 else if(Number(r.cost)===0)category='AUTO_ZERO';
 else if(r.cost>0&&item)category=supply.length?'SPECIMEN_SOURCE':'SPECIMEN_UNMODELED';
 else if(r.cost>0)category='LAB';
 else category='OTHER';
 return {id,category,cost:r.cost??null,item,supply,dependencies:arr(r.dependencies),requires:arr(r.requires),
  functions:arr(r.requiresBaseFunc),unlockers,lookup,free,events:event.map(e=>({kind:e.kind,source:e.origin,script:e.script.script,positive:arr(e.script.researchPositive),negative:arr(e.script.researchNegative)})),
  reenablers:uniq(reenablers.get(id)||[])};
}
// Rank AND gates within a single parent; choose the cheapest OR source.
// No aggregation of finalActive from incompatible parent worlds is used.
export function rankTargetParents(planner,row,parents,{limit=3}={}){
 const gates=(p,ids)=>ids.reduce((n,id)=>n+(p.active.has(id)?0:p.disabled.has(id)?1000:1),0);
 const sourceCost=(p,id)=>p.active.has(id)?0:p.disabled.has(id)?1000:1+gates(p,arr(planner.data.researchRules[id]?.dependencies));
 const options=[];
 for(const p of parents){
  if(p.active.has(row.id)||p.disabled.has(row.id))continue;
  const costs=[];
  if(row.cost>0&&!row.requires.length||Number(row.cost)===0&&!row.requires.length)costs.push(gates(p,row.dependencies));
  for(const id of row.unlockers)costs.push(sourceCost(p,id)+gates(p,row.requires));
  for(const id of row.lookup)costs.push(sourceCost(p,id));
  for(const f of row.free)costs.push(sourceCost(p,f.source)+gates(p,f.guards));
  for(const e of row.events)if(!e.negative.some(id=>p.active.has(id)))costs.push(gates(p,e.positive));
  if(!costs.length)continue;
  const score=Math.min(...costs);
  if(score>=1000)continue;
  options.push({candidateId:p.route.candidateId,score,steps:p.route.steps.length});
 }
 return options.sort((a,b)=>a.score-b.score||a.steps-b.steps||ordinal(a.candidateId,b.candidateId)).slice(0,limit);
}
export function classifyResearchGaps(planner,pack){
 const coverage=buildRegisteredCoverage(pack),parents=parentStates(pack.routes),rows=[];
 for(const id of Object.keys(planner.data.researchRules).sort(ordinal)){
  if(coverage.has(id))continue;
  const row=sourcesOf(planner,id),ranked=rankTargetParents(planner,row,parents,{limit:3});
  const disabledParents=parents.filter(p=>p.disabled.has(id)).length;
  rows.push({...row,disabledParents,eligibleParents:parents.length-disabledParents,
    rankedParents:ranked,planningStatus:row.category==='SENTINEL'?'SENTINEL':
     disabledParents===parents.length?'ALL_REGISTERED_END_STATES_CLOSED':ranked.length?'CANDIDATE_PARENT_FOUND':'NO_RANKED_PARENT'});
 }
 const counts={};
 for(const row of rows)counts[row.category]=(counts[row.category]||0)+1;
 return {sourceResearchCount:Object.keys(planner.data.researchRules).length,discovered:coverage.size,remaining:rows.length,counts,rows,
  scope:'Observed registered traces; classifications overlap in source mechanisms; primary category is a search hint, not a hard impossibility verdict'};
}
export function selectTargetQueue(gaps,limit){
 const categories=['LAB','FREE_LOOKUP','AUTO_ZERO','EVENT_MISSION','PROTECTED','SPECIMEN_SOURCE','SPECIMEN_UNMODELED','OTHER'];
 const buckets=categories.map(category=>gaps.rows.filter(r=>r.category===category&&r.rankedParents.length)
  .sort((a,b)=>a.rankedParents[0].score-b.rankedParents[0].score||
   Number(!!a.item)-Number(!!b.item)||a.functions.length-b.functions.length||ordinal(a.id,b.id)));
 const rows=[];
 while(rows.length<limit&&buckets.some(b=>b.length))for(const bucket of buckets)if(bucket.length&&rows.length<limit)rows.push(bucket.shift());
 return rows;
}
export function planTargetContinuation(planner,world,prefix,row,covered,{maxDepth=8,maxAttempts=100,followRounds=3}={}){
 if(world.pendingFree||active(world,row.id)||world.disabled.has(row.id))return null;
 const plans=[];
 const lab=planManufactureContinuation(planner.lab,world,prefix,{id:row.id,item:row.item},covered,
  {forceManufacture:false,maxDepth,maxAttempts,maxBridgeSteps:48});
 if(lab&&active(lab.world,row.id))plans.push({...lab,lane:'LAB_CHAIN'});
 const events=(planner.awards.get(row.id)||[]).filter(e=>earliestEventMonth(e.script,world.month,e.kind)!==null)
  .sort((a,b)=>arr(a.script.researchPositive).filter(id=>!active(world,id)).length-arr(b.script.researchPositive).filter(id=>!active(world,id)).length||
   ordinal(key(a.step),key(b.step)));
 for(const e of events.slice(0,3)){
  const p=planEventContinuation(planner.events,world,prefix,e,covered,{maxDepth:6,maxAttempts:48,maxBridgeSteps:40});
  if(p&&active(p.world,row.id))plans.push({...p,lane:'EVENT_CHAIN'});
 }
 if(!plans.length)return null;
 plans.sort((a,b)=>a.steps.length-b.steps.length||ordinal(a.lane,b.lane));
 const p=plans[0],known=new Set([...covered,...p.added]);
 const follow=expandRegisteredWorld(planner.data,p.world,[...prefix,...p.steps],known,{rounds:followRounds,trials:6});
 return {world:follow.world,suffix:[...p.steps,...follow.suffix],lane:p.lane,target:row.id,
  newIds:uniq([...p.added,...follow.newIds].filter(id=>!covered.has(id))),targetReachedAfter:p.steps.length,
  attempts:p.attempts??0};
}
export async function targetSourceHash(data){
 return shaJSON([data.meta.source.rules,data.researchRules,data.eventResearchSources,data.missionResearchSources,
  data.itemSupply,data.baseFacilityFunctions,data.researchSpawnGrants]);
}
export async function targetHash(baseHash,route){
 return shaJSON([await extensionHash(baseHash,route),route.target,route.category,route.lane,route.targetReachedAfter]);
}
export async function mergeTargetExtensions(base,extra,data){
 if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==TARGET_SCHEMA||extra.sourceVersion!==base.sourceVersion||
  extra.sourceHash!==base.sourceHash||extra.baseHash!==await baseRouteFingerprint(base)||
  extra.targetSourceHash!==await targetSourceHash(data)||!Array.isArray(extra.routes))
  throw Error('집중 연구 확장 출처/부모 묶음 불일치');
 const parents=new Map(base.routes.map(r=>[r.candidateId,r])),seen=new Set(parents.keys()),covered=new Set(buildRegisteredCoverage(base).keys());
 for(const route of extra.routes){
  const p=parents.get(route.parentCandidateId),suffix=route.steps.slice(route.prefixLength);
  if(!p||seen.has(route.candidateId)||route.parentRouteHash!==p.routeHash||route.profileId!==p.profileId||
   route.originalResultHash!==p.originalResultHash||route.prefixLength!==p.steps.length||key(route.steps.slice(0,route.prefixLength))!==key(p.steps)||
   !suffix.length||!['LAB_CHAIN','EVENT_CHAIN'].includes(route.lane)||!Object.hasOwn(GAP_LABELS,route.category)||
   !Number.isSafeInteger(route.targetReachedAfter)||route.targetReachedAfter<1||route.targetReachedAfter>suffix.length||
   !route.finalActive.includes(route.target)||!route.newDiscoveries.includes(route.target)||
   !route.researchTrace.some(t=>t.index>=route.prefixLength&&t.index<route.prefixLength+route.targetReachedAfter&&t.added.includes(route.target))||
   !p.finalActive.every(id=>route.finalActive.includes(id))||
   suffix.some((s,i)=>!actions.has(s.type)||s.type==='externalInputs'&&!s.resourceEvidence||
    s.type==='advanceMonth'&&!s.calendarEvidence||!fundedManufactureMatches(s,suffix[i+1]))||
   route.routeHash!==await registeredRouteHash(base.sourceHash,route)||route.targetHash!==await targetHash(extra.baseHash,route))
   throw Error('집중 연구 확장 단계/부모 지문 불일치');
  const novelty=uniq(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
  if(!novelty.length||key(novelty)!==key(route.newDiscoveries))throw Error('집중 연구 신규 발견 집계 불일치');
  seen.add(route.candidateId);for(const id of novelty)covered.add(id);
 }
 const merged={...base,routes:[...base.routes,...extra.routes],targetExtensionSummary:extra.summary};
 // The diagnostic is derived from the final merged library, never trusted as
 // an independently certified statement about an impossible game state.
 if(extra.gapSummary){
  const actual=classifyResearchGaps(makeTargetPlanner(data),merged);
  if(key(extra.gapSummary)!==key({sourceResearchCount:actual.sourceResearchCount,discovered:actual.discovered,remaining:actual.remaining,counts:actual.counts}))
   throw Error('미발견 연구 집계 불일치');
 }
 return merged;
}
