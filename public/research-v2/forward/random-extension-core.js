// V15: target missing specimens with exact random-manufacture outcomes.
// Preserve every earlier route and count only independently replayed novelty.
import {planManufactureContinuation} from './manufacture-extension-core.js';
import {expandAdaptiveFrontier} from './adaptive-extension-core.js';
import {rankTargetParents} from './target-extension-core.js';
import {baseRouteFingerprint,extensionHash} from './extension-core.js';
import {buildRegisteredCoverage,registeredRouteHash,shaJSON,REGISTERED_SCHEMA} from './registered-routes.js';
import {fundedManufactureMatches} from './resource-core.js';
import {randomRecipeForStep} from '../../soldiers/modern/random-specimen-manufacture.js';
import {specimenSourceHash} from './specimen-extension-core.js';
export const RANDOM_SCHEMA='XPZ_VO2_RANDOM_FORWARD_V1';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const key=x=>JSON.stringify(x);
const uniq=x=>[...new Set(x)].sort();
const actions=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch','externalInputs','manufacture','advanceMonth']);
export function randomIngredientRoutes(planner,item,depth=0,seen=new Set()){
 if(depth>4||seen.has(item))return [];
 const visit=new Set([...seen,item]),out=[];
 for(const r of arr(planner.lab.recipes.get(item))){
  if(r.randomEvidence)out.push(r);
  else for(const id of Object.keys(r.requiredItems))out.push(...randomIngredientRoutes(planner,id,depth+1,visit));
 }
 return [...new Map(out.map(r=>[key([r.id,r.randomEvidence]),r])).values()];
}
export function randomTargetQueue(planner,gaps,limit){
 return gaps.rows.filter(row=>row.item&&row.cost>0&&row.rankedParents.length)
  .map(row=>({...row,randomSources:randomIngredientRoutes(planner,row.item)}))
  .filter(row=>row.randomSources.length)
  .sort((a,b)=>Number(!planner.data.randomSpecimenRecipes[a.item]?.length)-Number(!planner.data.randomSpecimenRecipes[b.item]?.length)||
    a.rankedParents[0].score-b.rankedParents[0].score||a.id.localeCompare(b.id,'en')).slice(0,limit);
}
export function randomParents(planner,row,parents,limit){
 const byId=new Map(parents.map(p=>[p.route.candidateId,p])),sources=row.randomSources||randomIngredientRoutes(planner,row.item);
 const cost=hit=>Math.min(...sources.map(r=>r.requires.reduce((n,id)=>n+(byId.get(hit.candidateId).active.has(id)?0:byId.get(hit.candidateId).disabled.has(id)?1000:1),0)));
 return rankTargetParents(planner,row,parents,{limit:parents.length}).sort((a,b)=>
  a.score+cost(a)-b.score-cost(b)||a.steps-b.steps||a.candidateId.localeCompare(b.candidateId,'en')).slice(0,limit);
}
export function planRandomTarget(planner,world,prefix,row,covered,{followRounds=4}={}){
 if(world.pendingFree||active(world,row.id)||world.disabled.has(row.id))return null;
 const data=planner.data,protect=[...world.researched].filter(id=>active(world,id));
 for(const forceManufacture of [true,false]){
  const p=planManufactureContinuation(planner.lab,world,prefix,{id:row.id,item:row.item},covered,
   {forceManufacture,preferRandom:true,maxDepth:11,maxAttempts:180,maxBridgeSteps:60});
  if(!p||!p.steps.some(s=>randomRecipeForStep(data,s))||!active(p.world,row.id))continue;
  const follow=expandAdaptiveFrontier(data,p.world,[...prefix,...p.steps],new Set([...covered,...p.world.researched]),{rounds:followRounds,trials:5,scanLimit:48});
  if(!protect.every(id=>active(follow.world,id))||!active(follow.world,row.id))continue;
  return {world:follow.world,suffix:[...p.steps,...follow.suffix],lane:'RANDOM_MANUFACTURE',targetReachedAfter:p.steps.length};
 }
 return null;
}
export async function randomSourceHash(data){
 if(!data.randomSpecimenRecipes)throw Error('Missing conditional manufacture source');
 return shaJSON([await specimenSourceHash(data),data.randomSpecimenRecipes]);
}
export async function randomHash(baseHash,route){
 return shaJSON([await extensionHash(baseHash,route),route.target,route.lane,route.targetReachedAfter]);
}
export async function mergeRandomExtensions(base,extra,data){
 if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==RANDOM_SCHEMA||extra.sourceVersion!==base.sourceVersion||
  extra.sourceHash!==base.sourceHash||extra.baseHash!==await baseRouteFingerprint(base)||
  extra.randomSourceHash!==await randomSourceHash(data)||!Array.isArray(extra.routes))throw Error('확률 제조 확장 출처/부모 불일치');
 const parents=new Map(base.routes.map(r=>[r.candidateId,r])),seen=new Set(parents.keys()),covered=new Set(buildRegisteredCoverage(base).keys());
 for(const route of extra.routes){
  const p=parents.get(route.parentCandidateId),suffix=route.steps.slice(route.prefixLength);
  if(!p||seen.has(route.candidateId)||route.parentRouteHash!==p.routeHash||route.profileId!==p.profileId||
   route.originalResultHash!==p.originalResultHash||route.prefixLength!==p.steps.length||key(route.steps.slice(0,route.prefixLength))!==key(p.steps)||
   route.lane!=='RANDOM_MANUFACTURE'||!Number.isSafeInteger(route.targetReachedAfter)||route.targetReachedAfter<1||route.targetReachedAfter>suffix.length||
   !suffix.slice(0,route.targetReachedAfter).some(s=>randomRecipeForStep(data,s))||
   !route.finalActive.includes(route.target)||!route.newDiscoveries.includes(route.target)||!p.finalActive.every(id=>route.finalActive.includes(id))||
   !route.researchTrace.some(t=>t.index>=route.prefixLength&&t.index<route.prefixLength+route.targetReachedAfter&&t.added.includes(route.target))||
   suffix.some((s,i)=>!actions.has(s.type)||s.type==='externalInputs'&&!s.resourceEvidence||s.type==='advanceMonth'&&!s.calendarEvidence||
     s.randomEvidence&&!randomRecipeForStep(data,s)||!fundedManufactureMatches(s,suffix[i+1]))||
   route.routeHash!==await registeredRouteHash(base.sourceHash,route)||route.randomHash!==await randomHash(extra.baseHash,route))
   throw Error('확률 제조 확장 단계/부모 지문 불일치');
  const used=new Set(p.steps.filter(s=>s.type==='manufacture').map(s=>s.recipe));
  for(const s of suffix.filter(s=>s.type==='manufacture')){
   if(s.randomEvidence&&used.has(s.recipe))throw Error('중복 확률 제조 추첨');
   used.add(s.recipe);
  }
  const novel=uniq(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
  if(!novel.length||key(novel)!==key(route.newDiscoveries))throw Error('확률 제조 발견 집계 불일치');
  seen.add(route.candidateId);for(const id of novel)covered.add(id);
 }
 if(extra.summary&&(extra.summary.extensionRoutes!==extra.routes.length||extra.summary.totalDiscovered!==covered.size||
  extra.summary.newDiscoveries!==covered.size-buildRegisteredCoverage(base).size))throw Error('확률 제조 요약 불일치');
 return {...base,routes:[...base.routes,...extra.routes],randomExtensionSummary:extra.summary};
}
