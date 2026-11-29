// V14: use the supplemented fixed manufacturing sources and conditional
// map recovery only after a real source-linked victory action.
import {applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js';
import {planManufactureContinuation} from './manufacture-extension-core.js';
import {planEventContinuation} from './event-extension-core.js';
import {expandAdaptiveFrontier} from './adaptive-extension-core.js';
import {planMapRecovery,mapRecoverySources} from './map-recovery-core.js';
import {targetSourceHash,rankTargetParents} from './target-extension-core.js';
import {baseRouteFingerprint,extensionHash} from './extension-core.js';
import {buildRegisteredCoverage,registeredRouteHash,shaJSON,REGISTERED_SCHEMA} from './registered-routes.js';
import {fundedManufactureMatches,validateResourceEvidence} from './resource-core.js';
export const SPECIMEN_SCHEMA='XPZ_VO2_SPECIMEN_FORWARD_V1';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const key=x=>JSON.stringify(x);
const uniq=x=>[...new Set(x)].sort();
const actions=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch','externalInputs','manufacture','advanceMonth']);
export function isNewSpecimenAction(data,s){
 return s.type==='externalInputs'&&s.resourceEvidence?.kind==='mapRecovery'||
  s.type==='manufacture'&&arr(data.specimenSupplement?.items?.[s.item]?.manufacture).some(r=>r.id===s.recipe);
}
export function specimenTargetQueue(planner,gaps,limit){
 return gaps.rows.filter(r=>r.item&&r.cost>0&&r.rankedParents.length&&
  (arr(planner.data.specimenSupplement?.items?.[r.item]?.manufacture).length||mapRecoverySources(planner.data,r.item).length))
  .sort((a,b)=>a.rankedParents[0].score-b.rankedParents[0].score||
    Number(!arr(planner.data.specimenSupplement?.items?.[a.item]?.manufacture).length)-Number(!arr(planner.data.specimenSupplement?.items?.[b.item]?.manufacture).length)||
    a.id.localeCompare(b.id,'en')).slice(0,limit);
}
export function specimenParents(planner,row,parents,limit){
 const sources=mapRecoverySources(planner.data,row.item),byId=new Map(parents.map(p=>[p.route.candidateId,p.route]));
 const missionHit=id=>sources.some(s=>byId.get(id).steps.some(a=>a.type==='missionResearch'&&a.research===s.research&&a.deployment===s.deployment&&a.script===s.script));
 return rankTargetParents(planner,row,parents,{limit:parents.length}).sort((a,b)=>Number(missionHit(b.candidateId))-Number(missionHit(a.candidateId))||
  a.score-b.score||a.steps-b.steps||a.candidateId.localeCompare(b.candidateId,'en')).slice(0,limit);
}
export function planSpecimenTarget(planner,world,prefix,row,covered,{followRounds=3}={}){
 const data=planner.data,protect=[...world.researched].filter(id=>active(world,id)),plans=[];
 if(world.pendingFree||active(world,row.id)||world.disabled.has(row.id))return null;
 const lab=(w,h)=>planManufactureContinuation(planner.lab,w,h,{id:row.id,item:row.item},covered,
  {forceManufacture:false,maxDepth:10,maxAttempts:160,maxBridgeSteps:60});
 const direct=lab(world,prefix);
 if(direct&&direct.steps.some(s=>isNewSpecimenAction(data,s))&&active(direct.world,row.id))plans.push({world:direct.world,steps:direct.steps,lane:'SUPPLEMENTED_SUPPLY'});
 // If a target needs a map specimen, try recovery from an already
 // witnessed victory; otherwise try the exact source's mission reward.
 const recover=(w,steps)=>{
  if(active(w,row.id)||Number(w.items?.[row.item]||0)>0)return;
  const h=[...prefix,...steps],grant=planMapRecovery(data,w,h,row.item,1);
  if(!grant||!validateResourceEvidence(data,w,grant,h))return;
  const got=applyOriginWitnessStep(w,grant,data);if(!got.ok)return;
  const p=lab(got.world,[...h,grant]);
  if(p&&active(p.world,row.id)&&protect.every(id=>active(p.world,id)))
    plans.push({world:p.world,steps:[...steps,grant,...p.steps],lane:'MAP_RECOVERY'});
 };
 recover(world,[]);
 for(const s of mapRecoverySources(data,row.item).slice(0,4)){
  const target=(planner.awards.get(s.research)||[]).find(x=>x.kind==='mission'&&x.origin===s.deployment&&x.script.script===s.script);
  if(!target)continue;
  const p=planEventContinuation(planner.events,world,prefix,target,covered,{maxDepth:7,maxAttempts:90,maxBridgeSteps:44});
  if(p)recover(p.world,p.steps);
 }
 if(!plans.length)return null;
 plans.sort((a,b)=>a.steps.length-b.steps.length||a.lane.localeCompare(b.lane,'en'));
 const p=plans[0],follow=expandAdaptiveFrontier(data,p.world,[...prefix,...p.steps],
  new Set([...covered,...p.world.researched]),{rounds:followRounds,trials:5,scanLimit:40});
 return {world:follow.world,suffix:[...p.steps,...follow.suffix],lane:p.lane,targetReachedAfter:p.steps.length};
}
export async function specimenSourceHash(data){
 if(!data.specimenSupplement)throw Error('Missing specimen supplement');
 return shaJSON([await targetSourceHash(data),data.specimenSupplement]);
}
export async function specimenHash(baseHash,route){
 return shaJSON([await extensionHash(baseHash,route),route.target,route.lane,route.targetReachedAfter]);
}
export async function mergeSpecimenExtensions(base,extra,data){
 if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==SPECIMEN_SCHEMA||extra.sourceVersion!==base.sourceVersion||
   extra.sourceHash!==base.sourceHash||extra.baseHash!==await baseRouteFingerprint(base)||
   extra.specimenSourceHash!==await specimenSourceHash(data)||!Array.isArray(extra.routes))throw Error('표본 확장 출처/부모 묶음 불일치');
 const parents=new Map(base.routes.map(r=>[r.candidateId,r])),seen=new Set(parents.keys()),covered=new Set(buildRegisteredCoverage(base).keys());
 for(const route of extra.routes){
  const p=parents.get(route.parentCandidateId),suffix=route.steps.slice(route.prefixLength);
  if(!p||seen.has(route.candidateId)||route.parentRouteHash!==p.routeHash||route.profileId!==p.profileId||
    route.originalResultHash!==p.originalResultHash||route.prefixLength!==p.steps.length||key(route.steps.slice(0,route.prefixLength))!==key(p.steps)||
    !Number.isSafeInteger(route.targetReachedAfter)||route.targetReachedAfter<1||route.targetReachedAfter>suffix.length||
    !suffix.slice(0,route.targetReachedAfter).some(s=>isNewSpecimenAction(data,s))||
    !['SUPPLEMENTED_SUPPLY','MAP_RECOVERY'].includes(route.lane)||!route.finalActive.includes(route.target)||!route.newDiscoveries.includes(route.target)||
    !p.finalActive.every(id=>route.finalActive.includes(id))||
    !route.researchTrace.some(t=>t.index>=route.prefixLength&&t.index<route.prefixLength+route.targetReachedAfter&&t.added.includes(route.target))||
    suffix.some((s,i)=>!actions.has(s.type)||s.type==='externalInputs'&&!s.resourceEvidence||s.type==='advanceMonth'&&!s.calendarEvidence||!fundedManufactureMatches(s,suffix[i+1]))||
    route.routeHash!==await registeredRouteHash(base.sourceHash,route)||route.specimenHash!==await specimenHash(extra.baseHash,route))
    throw Error('표본 확장 단계/부모 지문 불일치');
  const novel=uniq(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
  if(!novel.length||key(novel)!==key(route.newDiscoveries))throw Error('표본 확장 발견 집계 불일치');
  seen.add(route.candidateId);for(const id of novel)covered.add(id);
 }
 if(extra.summary&&(extra.summary.extensionRoutes!==extra.routes.length||extra.summary.totalDiscovered!==covered.size||
  extra.summary.newDiscoveries!==covered.size-buildRegisteredCoverage(base).size))throw Error('표본 확장 요약 불일치');
 return {...base,routes:[...base.routes,...extra.routes],specimenExtensionSummary:extra.summary};
}
