// V13: exact historical checkpoints and explicit reward/zero sources.
import {applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js';
import {makeForwardIndex,forwardCandidates} from './forward-core.js';
import {tryExtensionTransaction,baseRouteFingerprint,extensionHash} from './extension-core.js';
import {planResourceInputs,fundedManufactureMatches} from './resource-core.js';
import {planManufactureContinuation} from './manufacture-extension-core.js';
import {planEventContinuation} from './event-extension-core.js';
import {planTargetContinuation,targetSourceHash} from './target-extension-core.js';
import {expandAdaptiveFrontier} from './adaptive-extension-core.js';
import {buildRegisteredCoverage,registeredRouteHash,shaJSON,REGISTERED_SCHEMA} from './registered-routes.js';
export const REWARD_SCHEMA='XPZ_VO2_REWARD_FORWARD_V1';
const arr=x=>Array.isArray(x)?x:[];
const uniq=x=>[...new Set(x)].sort();
const key=x=>JSON.stringify(x);
const ordinal=(a,b)=>a<b?-1:a>b?1:0;
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const activeIds=w=>[...w.researched].filter(id=>active(w,id)).sort();
const allowed=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch','externalInputs','manufacture','advanceMonth']);
export function rewardLinks(planner,id){
 const {data,lab}=planner,r=data.researchRules[id];if(!r)return [];
 const result=[];
 for(const f of lab.free.get(id)||[])result.push({kind:'FREE',source:f.id,guards:f.guards});
 for(const source of lab.lookups.get(id)||[])result.push({kind:'LOOKUP',source,guards:[]});
 if(Number(r.cost)===0){
  for(const source of lab.index.unlockers.get(id)||[])result.push({kind:'ZERO_UNLOCK',source,guards:arr(r.requires)});
  if(!arr(r.requires).length)for(const source of arr(r.dependencies))result.push({kind:'ZERO_DEPENDENCY',source,guards:arr(r.dependencies).filter(d=>d!==source)});
 }
 const seen=new Set();
 return result.filter(x=>x.source!==id&&data.researchRules[x.source]&&x.source!=='STR_UNAVAILABLE'&&
  !seen.has(key(x))&&seen.add(key(x)));
}
function triggers(step){
 if(!step)return [];
 if(step.type==='freeResearch')return uniq([step.source,step.research].filter(Boolean));
 if(['research','repeatResearch'].includes(step.type))return [step.id];
 if(['eventResearch','missionResearch'].includes(step.type))return [step.research];
 return [];
}
// Store only actual action boundaries, not fictitious snapshots derived from
// a union of research flags. Dedup identical prefixes when picking targets.
export function makeRewardCheckpointIndex(routes){
 const bySource=new Map();
 for(const route of routes)for(const [at,step] of route.steps.entries()){
  if(route.steps[at-1]?.resourceEvidence?.kind==='manufactureFunds')continue;
  for(const source of triggers(step)){
   const xs=bySource.get(source)||[];
   xs.push({route,at,source,kind:step.type==='freeResearch'?'FREE_TOKEN':'BEFORE_SOURCE'});
   bySource.set(source,xs);
  }
 }
 return bySource;
}
export function selectRewardCheckpoints(planner,row,bySource,parents,{limit=8}={}){
 const links=rewardLinks(planner,row.id),sources=new Set(links.map(l=>l.source));
 // A lookup/auto source may itself have been a free reward. The actual
 // payout step is indexed by BOTH its source and its rewarded topic.
 const historical=[];
 for(const source of sources)for(const hit of bySource.get(source)||[]){
  const s=hit.route.steps[hit.at];
  const relevant=links.filter(l=>l.source===source);
  const directFree=hit.kind==='FREE_TOKEN'&&s.source===source&&relevant.some(l=>l.kind==='FREE');
  const score=(directFree?0:hit.kind==='FREE_TOKEN'?2:3)+
    Math.min(...relevant.map(l=>l.guards.filter(id=>!hit.route.finalActive.includes(id)).length));
  historical.push({...hit,score});
 }
 historical.sort((a,b)=>a.score-b.score||a.at-b.at||ordinal(a.route.candidateId,b.route.candidateId));
 const out=[],seen=new Set(),profiles=new Set(),deferred=[];
 for(const hit of historical){
  const signature=key([hit.source,hit.route.steps.slice(0,hit.at)]);
  if(seen.has(signature))continue;seen.add(signature);
  const profile=hit.route.profileId+'|'+hit.source+'|'+hit.kind;
  if(profiles.has(profile)){deferred.push(hit);continue;}
  profiles.add(profile);out.push(hit);if(out.length>=Math.max(1,limit-2))break;
 }
 for(const hit of deferred){if(out.length>=Math.max(1,limit-2))break;out.push(hit);}
 // Reserve two current-world attempts: late protected guards may already
 // be active and a legitimate repeat lab completion can still pay the reward.
 for(const ranked of row.rankedParents||[]){
  const route=parents.get(ranked.candidateId);if(!route)continue;
  if(out.length>=limit)break;
  out.push({route,at:route.steps.length,source:null,kind:'END_STATE',score:ranked.score});
 }
 return out.slice(0,limit);
}
export function rewardQueue(planner,gaps,bySource,{limit=240}={}){
 const groups=['FREE_LOOKUP','AUTO_ZERO','PROTECTED'].map(category=>gaps.rows.filter(r=>r.category===category)
  .map(row=>({row,links:rewardLinks(planner,row.id)})).filter(x=>x.links.length||x.row.rankedParents.length)
  .sort((a,b)=>Number(!a.links.some(l=>bySource.has(l.source)))-Number(!b.links.some(l=>bySource.has(l.source)))||
   (a.row.rankedParents[0]?.score??999)-(b.row.rankedParents[0]?.score??999)||
   Number(!!a.row.item)-Number(!!b.row.item)||ordinal(a.row.id,b.row.id)));
 const out=[];
 while(out.length<limit&&groups.some(g=>g.length))for(const g of groups)if(g.length&&out.length<limit)out.push(g.shift().row);
 return out;
}
function settlePending(planner,world,prefix,id,covered){
 const index=planner.lab.index,links=rewardLinks(planner,id),protect=activeIds(world);
 const relevant=new Set(links.map(l=>l.source));
 const candidates=forwardCandidates(index,world).filter(c=>c.kind==='free').sort((a,b)=>
  Number(b.id===id)-Number(a.id===id)||Number(relevant.has(b.id))-Number(relevant.has(a.id))||
  Number(!covered.has(b.id))-Number(!covered.has(a.id))||ordinal(a.id,b.id));
 const plans=[];
 for(const first of candidates.slice(0,8)){
  let current=world,next=first;const steps=[];
  for(let n=0;n<8&&next;n++){
   const out=applyOriginWitnessStep(current,next.step,planner.data);
   if(!out.ok||active(out.world,'STR_UNAVAILABLE')){current=null;break;}
   steps.push(next.step);current=out.world;
   if(!current.pendingFree)break;
   next=forwardCandidates(index,current).filter(c=>c.kind==='free').sort((a,b)=>Number(b.id===id)-Number(a.id===id)||
    Number(relevant.has(b.id))-Number(relevant.has(a.id))||ordinal(a.id,b.id))[0];
  }
  if(!current||current.pendingFree||protect.some(k=>!active(current,k)))continue;
  if(active(current,id))plans.push({world:current,steps});
  else if(relevant.has(first.id)||relevant.has(first.step.source))plans.push({world:current,steps});
 }
 return plans.sort((a,b)=>Number(active(b.world,id))-Number(active(a.world,id))||a.steps.length-b.steps.length);
}
function explicitSource(planner,world,prefix,row,link,covered){
 const {data,lab,events,awards}=planner,protect=activeIds(world);
 let current=world,steps=[];
 const append=(more,w)=>{if(!w||protect.some(id=>!active(w,id))||steps.length+more.length>56)return false;
  current=w;steps.push(...more);return true;};
 const ensure=id=>{
  if(active(current,id))return true;
  const p=planTargetContinuation(planner,current,[...prefix,...steps],{id,item:data.researchRules[id]?.neededItem||id},covered,
   {maxDepth:7,maxAttempts:90,followRounds:0});
  return !!p&&append(p.suffix,p.world)&&active(current,id);
 };
 const rule=data.researchRules[row.id];
 // Protected free gates are needed BEFORE the source lottery. Protected
 // zero gates and same-base resources are needed BEFORE source completion.
 if(link.kind.startsWith('ZERO')){
  const missing={items:rule.needItem&&!(Number(current.items?.[rule.neededItem||row.id])>=1)?{[rule.neededItem||row.id]:1}:{},
   functions:arr(rule.requiresBaseFunc).filter(f=>!current.baseFunctions.has(f))};
  if(Object.keys(missing.items).length||missing.functions.length){
   const prep=planResourceInputs(data,current,{id:row.id,kind:'lab',missing},
    {usedPurchases:new Set([...prefix,...steps].filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item)),history:[...prefix,...steps]});
   if(!prep||!append(prep.steps,prep.world))return null;
  }
 }
 for(const id of link.guards)if(!ensure(id))return null;
 if(active(current,row.id))return {world:current,steps};
 const source=data.researchRules[link.source];
 const direct=()=>{
  const candidate=forwardCandidates(lab.index,current).find(c=>c.id===link.source&&['lab','repeat'].includes(c.kind));
  if(!candidate)return null;
  const history=[...prefix,...steps];
  const p=planResourceInputs(data,current,candidate,{usedPurchases:new Set(history.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item)),history});
  if(!p)return null;
  const tx=tryExtensionTransaction(data,lab.index,p.world,[...history,...p.steps],{...candidate,missing:{items:{},functions:[]}},covered,new Set(protect),
   {preferredFree:link.kind==='FREE'?row.id:null});
  return tx?{world:tx.world,steps:[...p.steps,...tx.steps]}:null;
 };
 let next=direct();
 // Try each actual AND/OR lab gate set. Do not carry failed alternatives
 // into another attempt; all resource and research preparation is local.
 if(!next&&source?.cost>0&&!arr(source.requires).length){
  const checkpoint={world:current,steps:[...steps]};
  const gateSets=[arr(source.dependencies),...(lab.index.unlockers.get(link.source)||[]).map(id=>[id])];
  gateSets.sort((a,b)=>a.filter(id=>!active(current,id)).length-b.filter(id=>!active(current,id)).length||ordinal(key(a),key(b)));
  for(const gates of gateSets.slice(0,4)){
   current=checkpoint.world;steps=[...checkpoint.steps];
   if(!gates.every(ensure))continue;
   if(active(current,row.id))return {world:current,steps};
   next=direct();if(next)break;
  }
  if(!next){current=checkpoint.world;steps=checkpoint.steps;}
 }
 if(next&&append(next.steps,next.world)&&active(current,row.id))return {world:current,steps};
 // Direct event/mission payout can itself be a free or lookup source.
 // Try the original scripts, including their real positive/month gates.
 for(const e of (awards.get(link.source)||[]).slice(0,4)){
  const p=planEventContinuation(events,current,[...prefix,...steps],e,covered,
   {maxDepth:6,maxAttempts:60,maxBridgeSteps:40,preferredFree:link.kind==='FREE'?row.id:null});
  if(p&&active(p.world,row.id)&&append(p.steps,p.world))return {world:current,steps};
 }
 // Zero/lookup sources may be discovered by another actual completion.
 if(link.kind!=='FREE'&&!active(current,link.source)){
  const p=planManufactureContinuation(lab,current,[...prefix,...steps],{id:link.source,item:source?.neededItem||link.source},covered,
   {forceManufacture:false,maxDepth:8,maxAttempts:100,maxBridgeSteps:36});
  if(p&&active(p.world,row.id)&&append(p.steps,p.world))return {world:current,steps};
 }
 return null;
}
// Fast lane: reuse only the real pending lottery or an immediately available
// source action. No recursive gate planning, no synthetic sample, no union
// of parent worlds. It is intentionally incomplete and safe to stop early.
export function planDirectRewardAtCheckpoint(planner,world,prefix,row,covered,{sourceHint=null,followRounds=0}={}){
 if(active(world,row.id)||world.disabled.has(row.id)||prefix.at(-1)?.resourceEvidence?.kind==='manufactureFunds')return null;
 const data=planner.data,index=planner.lab.index,protect=activeIds(world);
 let resolved=null;
 if(world.pendingFree){
  resolved=settlePending(planner,world,prefix,row.id,covered).find(p=>active(p.world,row.id))||null;
 }else{
  const links=rewardLinks(planner,row.id).slice().sort((a,b)=>Number(b.source===sourceHint)-Number(a.source===sourceHint));
  const available=forwardCandidates(index,world);
  for(const link of links.slice(0,6)){
   if(link.guards.some(id=>!active(world,id)))continue;
   const candidates=available.filter(c=>c.id===link.source&&['research','repeatResearch','eventResearch','missionResearch'].includes(c.step?.type));
   for(const c of candidates.slice(0,2)){
    const prep=planResourceInputs(data,world,c,{history:prefix,usedPurchases:new Set(prefix.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item)),maxDepth:2,maxActions:5});
    if(!prep)continue;
    const tx=tryExtensionTransaction(data,index,prep.world,[...prefix,...prep.steps],{...c,missing:{items:{},functions:[]}},covered,new Set(protect),{preferredFree:link.kind==='FREE'?row.id:null});
    if(tx&&active(tx.world,row.id)){resolved={world:tx.world,steps:[...prep.steps,...tx.steps]};break;}
   }
   if(resolved)break;
  }
 }
 if(!resolved||!resolved.steps.length||resolved.world.pendingFree||protect.some(id=>!active(resolved.world,id))||prefix.length+resolved.steps.length>1200)return null;
 const follow=followRounds>0?expandAdaptiveFrontier(data,resolved.world,[...prefix,...resolved.steps],new Set([...covered,...activeIds(resolved.world)]),{rounds:followRounds,trials:3,scanLimit:24}):{world:resolved.world,suffix:[]};
 if(!active(follow.world,row.id)||protect.some(id=>!active(follow.world,id)))return null;
 return {world:follow.world,suffix:[...resolved.steps,...follow.suffix],targetReachedAfter:resolved.steps.length,prefixActive:protect,mode:world.pendingFree?'PENDING_FREE':'SOURCE_CHAIN'};
}
export function planRewardAtCheckpoint(planner,world,prefix,row,covered,{followRounds=4,sourceHint=null,maxLinks=8,allowFallback=true,fallbackAttempts=125}={}){
 if(active(world,row.id)||world.disabled.has(row.id)||prefix.at(-1)?.resourceEvidence?.kind==='manufactureFunds')return null;
 const protectedIds=activeIds(world),links=rewardLinks(planner,row.id).slice().sort((a,b)=>Number(b.source===sourceHint)-Number(a.source===sourceHint));
 const start=world.pendingFree?settlePending(planner,world,prefix,row.id,covered):[{world,steps:[]}];
 for(const p of start){
  let resolved=active(p.world,row.id)?{world:p.world,steps:[]}:null;
  if(!resolved){
   for(const link of links.slice(0,maxLinks)){
    resolved=explicitSource(planner,p.world,[...prefix,...p.steps],row,link,covered);
    if(resolved)break;
   }
  }
  if(!resolved&&allowFallback){
   const q=planTargetContinuation(planner,p.world,[...prefix,...p.steps],row,covered,{maxDepth:9,maxAttempts:fallbackAttempts,followRounds:0});
   if(q)resolved={world:q.world,steps:q.suffix};
  }
  if(!resolved||!active(resolved.world,row.id)||protectedIds.some(id=>!active(resolved.world,id)))continue;
  const goalSteps=[...p.steps,...resolved.steps];if(!goalSteps.length||prefix.length+goalSteps.length>1200)continue;
  const known=new Set([...covered,...activeIds(resolved.world)]);
  const follow=expandAdaptiveFrontier(planner.data,resolved.world,[...prefix,...goalSteps],known,{rounds:followRounds,trials:5,scanLimit:48});
  return {world:follow.world,suffix:[...goalSteps,...follow.suffix],targetReachedAfter:goalSteps.length,
   prefixActive:protectedIds,mode:world.pendingFree?'PENDING_FREE':'SOURCE_CHAIN'};
 }
 return null;
}
export async function rewardHash(baseHash,route){
 return shaJSON([await extensionHash(baseHash,route),route.target,route.category,route.checkpoint,route.targetReachedAfter,route.prefixActive]);
}
export async function mergeRewardExtensions(base,extra,data){
 if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==REWARD_SCHEMA||extra.sourceVersion!==base.sourceVersion||
  extra.sourceHash!==base.sourceHash||extra.baseHash!==await baseRouteFingerprint(base)||
  extra.targetSourceHash!==await targetSourceHash(data)||!Array.isArray(extra.routes))throw Error('보상/자동 연구 확장 출처 불일치');
 const parents=new Map(base.routes.map(r=>[r.candidateId,r])),seen=new Set(parents.keys()),covered=new Set(buildRegisteredCoverage(base).keys());
 const planner={data,lab:{free:new Map(),lookups:new Map(),index:makeForwardIndex(data)}};
 for(const [id,r] of Object.entries(data.researchRules)){
  if(r.lookup)planner.lab.lookups.set(r.lookup,[...(planner.lab.lookups.get(r.lookup)||[]),id]);
  for(const target of arr(r.getOneFree))planner.lab.free.set(target,[...(planner.lab.free.get(target)||[]),{id,guards:[]}]);
  for(const [guard,targets] of Object.entries(r.getOneFreeProtected||{}))for(const target of arr(targets))
   planner.lab.free.set(target,[...(planner.lab.free.get(target)||[]),{id,guards:[guard]}]);
 }
 for(const route of extra.routes){
  const p=parents.get(route.parentCandidateId),c=route.checkpoint,suffix=route.steps.slice(route.prefixLength);
  const historical=c?.kind==='FREE_TOKEN'||c?.kind==='BEFORE_SOURCE';
  if(!p||!c||seen.has(route.candidateId)||route.parentRouteHash!==p.routeHash||route.profileId!==p.profileId||
   route.originalResultHash!==p.originalResultHash||!Number.isSafeInteger(route.prefixLength)||route.prefixLength<0||route.prefixLength>p.steps.length||
   key(route.steps.slice(0,route.prefixLength))!==key(p.steps.slice(0,route.prefixLength))||
   !(historical?route.prefixLength<p.steps.length&&triggers(p.steps[route.prefixLength]).includes(c.source)&&
     rewardLinks(planner,route.target).some(l=>l.source===c.source)&&key(c.originalStep)===key(p.steps[route.prefixLength])&&
     (c.kind==='FREE_TOKEN')===(c.originalStep.type==='freeResearch'):
     c.kind==='END_STATE'&&route.prefixLength===p.steps.length&&c.source===null&&c.originalStep===null)||
   !['AUTO_ZERO','FREE_LOOKUP','PROTECTED'].includes(route.category)||!['PENDING_FREE','SOURCE_CHAIN'].includes(c.mode)||
   !suffix.length||!Number.isSafeInteger(route.targetReachedAfter)||route.targetReachedAfter<1||route.targetReachedAfter>suffix.length||
   !route.finalActive.includes(route.target)||!route.newDiscoveries.includes(route.target)||
   !Array.isArray(route.prefixActive)||!route.prefixActive.every(id=>route.finalActive.includes(id))||
   !route.researchTrace.some(t=>t.index>=route.prefixLength&&t.index<route.prefixLength+route.targetReachedAfter&&t.added.includes(route.target))||
   suffix.some((s,i)=>!allowed.has(s.type)||s.type==='externalInputs'&&!s.resourceEvidence||
    s.type==='advanceMonth'&&!s.calendarEvidence||!fundedManufactureMatches(s,suffix[i+1]))||
   route.routeHash!==await registeredRouteHash(base.sourceHash,route)||route.rewardHash!==await rewardHash(extra.baseHash,route))
   throw Error('보상 확장 단계/공통 접두어 불일치: '+route.candidateId);
  const novel=uniq(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
  if(!novel.length||key(novel)!==key(route.newDiscoveries))throw Error('보상 확장 신규 발견 집계 불일치');
  seen.add(route.candidateId);for(const id of novel)covered.add(id);
 }
 if(extra.summary&&(extra.summary.extensionRoutes!==extra.routes.length||extra.summary.totalDiscovered!==covered.size||
  extra.summary.newDiscoveries!==covered.size-buildRegisteredCoverage(base).size))throw Error('보상 확장 집계 불일치');
 return {...base,routes:[...base.routes,...extra.routes],rewardExtensionSummary:extra.summary};
}
