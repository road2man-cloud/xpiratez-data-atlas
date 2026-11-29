// V7: event/mission-oriented chronological continuation of ONE exact world.
// Prerequisite search is a proposal mechanism only. Every resulting action
// is actually replayed, including immediate free payouts and source gates.
import {applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js';
import {makeForwardIndex,forwardCandidates} from './forward-core.js';
import {tryExtensionTransaction,baseRouteFingerprint,extensionHash} from './extension-core.js';
import {planResourceInputs,validateResourceEvidence,validateFixedManufacture,validateRouteManufacture,fundedManufactureMatches} from './resource-core.js';
import {buildRegisteredCoverage,registeredRouteHash,shaJSON,REGISTERED_SCHEMA} from './registered-routes.js';
import {auditOriginCampaignContext} from '../../soldiers/modern/origin-campaign-context.js';
export const EVENT_EXTENSION_SCHEMA='XPZ_VO2_EVENT_FORWARD_EXTENSIONS_V1';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const uniq=x=>[...new Set(x)].sort();
const key=x=>JSON.stringify(x);
const actions=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch','externalInputs','manufacture','advanceMonth']);
const ordinal=(a,b)=>a<b?-1:a>b?1:0;
export function earliestEventMonth(script,current,kind='event'){
  const first=script.firstMonth==null?0:Number(script.firstMonth),last=script.lastMonth==null?-1:Number(script.lastMonth);
  if(!Number.isSafeInteger(current)||!Number.isSafeInteger(first)||!Number.isSafeInteger(last)||Number(script.executionOdds)===0)return null;
  let month=Math.max(current,first,0);
  if(kind==='event'&&script.mode==='weighted'){
    const rows=arr(script.monthWeights).filter(x=>Number.isSafeInteger(Number(x.month))).slice().sort((a,b)=>Number(a.month)-Number(b.month));
    const prior=rows.filter(x=>Number(x.month)<=month).at(-1);
    if(!prior||!(Number(prior.weight)>0)){
      const later=rows.find(x=>Number(x.month)>month&&Number(x.weight)>0);
      if(!later)return null;month=Number(later.month);
    }
  }
  if(last>=0&&month>last||month>1200)return null;
  return month;
}
export function makeEventPlanner(data){
  const index=makeForwardIndex(data),byEvent=new Map(),lookupSources=new Map(),freeSources=new Map(),all=[];
  function push(map,id,row){const xs=map.get(id)||[];xs.push(row);map.set(id,xs);}
  for(const [id,r] of Object.entries(index.rules)){
    if(r.lookup)push(lookupSources,r.lookup,id);
    for(const target of arr(r.getOneFree))push(freeSources,target,{source:id,guards:[]});
    for(const [guard,targets] of Object.entries(r.getOneFreeProtected||{}))
      for(const target of arr(targets))push(freeSources,target,{source:id,guards:[guard]});
  }
  for(const [kind,map] of [['event',data.eventResearchSources],['mission',data.missionResearchSources]]){
    for(const [id,sources] of Object.entries(map||{}))for(const source of arr(sources))for(const script of arr(source.scripts)){
      if(!index.rules[id]||id==='STR_UNAVAILABLE'||!script.script||Number(script.executionOdds)===0||
        kind==='mission'&&source.reward!=='mission-success')continue;
      const origin=kind==='event'?source.event:source.deployment;if(!origin)continue;
      const row={id,kind,origin,script,step:kind==='event'?{type:'eventResearch',event:origin,script:script.script,research:id,assumeOutcome:true}:
        {type:'missionResearch',deployment:origin,script:script.script,research:id,assumeOutcome:true}};
      all.push(row);if(kind==='event')push(byEvent,origin,row);
    }
  }
  return {data,index,all,byEvent,lookupSources,freeSources};
}
function canTry(row,w){
  return !active(w,row.id)&&!w.disabled.has(row.id)&&
    !(row.kind==='mission'&&w.completedMissions?.has(row.origin))&&
    !(row.kind==='event'&&w.generatedEvents?.[row.origin]&&['oneTimeSequential','oneTimeRandom'].includes(row.script.mode))&&
    earliestEventMonth(row.script,w.month,row.kind)!==null&&
    !arr(row.script.researchPositive).some(id=>w.disabled.has(id))&&
    !arr(row.script.researchNegative).some(id=>active(w,id));
}
// Deliberately bounded. We do not invent unavailable samples, grant a topic
// directly, change the starting choices, or treat missing proof as impossible.
export function planEventContinuation(planner,world,prefix,target,covered,{maxDepth=5,maxAttempts=36,maxBridgeSteps=28,preferredFree=null}={}){
  const {data,index,byEvent,lookupSources,freeSources}=planner;
  const protectedIds=new Set([...world.researched].filter(id=>active(world,id)));
  const first={world,steps:[],added:[],purchases:new Set(prefix.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item))};
  let attempts=0;
  const history=n=>[...prefix,...n.steps];
  function append(n,steps,w,added=[],purchases=n.purchases){
    if(n.steps.length+steps.length>maxBridgeSteps||prefix.length+n.steps.length+steps.length>1200||
      [...protectedIds].some(id=>!active(w,id)))return null;
    return {world:w,steps:[...n.steps,...steps],added:uniq([...n.added,...added]),purchases:new Set(purchases)};
  }
  function lab(n,id,prefer=id){
    const c=forwardCandidates(index,n.world).find(c=>c.id===id&&['lab','repeat'].includes(c.kind));
    if(!c)return null;
    const p=planResourceInputs(data,n.world,c,{usedPurchases:n.purchases,history:history(n)});
    if(!p)return null;
    // Give the desired free topic priority without changing original RNG rules.
    const avoid=new Set(covered);
    if(prefer!==id){for(const k of Object.keys(index.rules))if(k!==prefer)avoid.add(k);avoid.delete(prefer);}
    const tx=tryExtensionTransaction(data,index,p.world,[...history(n),...p.steps],{...c,missing:{items:{},functions:[]}},avoid,protectedIds,{preferredFree:prefer!==id?prefer:null});
    return tx?append(n,[...p.steps,...tx.steps],tx.world,tx.added,p.purchases):null;
  }
  function ensure(n,id,seen,depth){
    if(active(n.world,id))return n;
    if(++attempts>maxAttempts||depth>maxDepth||seen.has(id)||n.world.disabled.has(id)||id==='STR_UNAVAILABLE'||!index.rules[id])return null;
    const visiting=new Set([...seen,id]),r=index.rules[id];
    const direct=lab(n,id);if(direct&&active(direct.world,id))return direct;
    // All dependencies or a direct unlock source, never a fabricated AND
    // merge of alternatives. Lookup/free sources are alternative transactions.
    const choices=[];
    if(r.cost>0&&!arr(r.requires).length)choices.push({deps:arr(r.dependencies),finish:id});
    for(const source of uniq([...(index.unlockers.get(id)||[]),...(lookupSources.get(id)||[])]))choices.push({deps:[source],finish:id});
    for(const f of freeSources.get(id)||[])choices.push({deps:f.guards,finish:f.source,prefer:id});
    choices.sort((a,b)=>a.deps.filter(x=>!active(n.world,x)).length-b.deps.filter(x=>!active(n.world,x)).length||ordinal(key(a),key(b)));
    for(const option of choices.slice(0,10)){
      let next=n;
      for(const dep of option.deps){next=ensure(next,dep,visiting,depth+1);if(!next)break;}
      if(!next)continue;
      if(active(next.world,id))return next;
      const done=lab(next,option.finish,option.prefer||id);
      if(done&&active(done.world,id))return done;
    }
    return null;
  }
  function occurrence(n,row,seen,depth){
    if(++attempts>maxAttempts||depth>maxDepth||!canTry(row,n.world))return null;
    const lock=row.kind+'|'+row.origin;if(seen.has(lock))return null;
    const visiting=new Set([...seen,lock]);
    for(const earlier of arr(row.script.oneTimeEarlier)){
      if(n.world.generatedEvents?.[earlier])continue;
      let next=null;
      for(const p of (byEvent.get(earlier)||[]).slice(0,8)){
        next=occurrence(n,p,visiting,depth+1);if(next?.world.generatedEvents?.[earlier])break;next=null;
      }
      if(!next)return null;n=next;
    }
    for(const id of arr(row.script.researchPositive)){
      n=ensure(n,id,new Set(),depth+1);if(!n)return null;
    }
    if(!canTry(row,n.world))return null;
    const month=earliestEventMonth(row.script,n.world.month,row.kind);
    if(month===null)return null;
    if(month>n.world.month){
      const step={type:'advanceMonth',month,assumeContinuity:true,calendarEvidence:{kind:row.kind,origin:row.origin,research:row.id,script:row.script.script}};
      const moved=applyOriginWitnessStep(n.world,step,data);
      if(!moved.ok)return null;
      n=append(n,[step],moved.world);if(!n)return null;
    }
    const tx=tryExtensionTransaction(data,index,n.world,history(n),row,covered,protectedIds,{preferredFree:row===target?preferredFree:null});
    return tx?append(n,tx.steps,tx.world,tx.added):null;
  }
  const out=occurrence(first,target,new Set(),0);
  return out&&active(out.world,target.id)?{...out,attempts}:null;
}
export function expandEventWorld(data,world,prefix,covered,{rounds=4,trials=18,maxDepth=5,maxAttempts=36}={}){
  const planner=makeEventPlanner(data),known=new Set(covered),suffix=[],newIds=new Set();
  let current=world,attempted=0,accepted=0;
  for(let round=0;round<rounds;round++){
    const candidates=planner.all.filter(row=>canTry(row,current));
    const value=row=>Number(!known.has(row.id))*100-12*arr(row.script.researchPositive).filter(id=>!active(current,id)).length-
      3*(earliestEventMonth(row.script,current.month,row.kind)-current.month)-
      5*arr(row.script.oneTimeEarlier).filter(id=>!current.generatedEvents?.[id]).length;
    candidates.sort((a,b)=>value(b)-value(a)||ordinal(a.id,b.id)||ordinal(key(a.step),key(b.step)));
    let best=null,score=-Infinity,success=0;
    for(const row of candidates.slice(0,trials*3)){
      if(success>=trials)break;
      attempted++;
      const p=planEventContinuation(planner,current,[...prefix,...suffix],row,known,{maxDepth,maxAttempts});
      if(!p)continue;success++;
      const novelty=p.added.filter(id=>!known.has(id));
      const v=novelty.length*100+p.added.length*2-p.steps.length-2*(p.world.month-current.month);
      if(v>score){best=p;score=v;}
    }
    if(!best)break;
    current=best.world;suffix.push(...best.steps);accepted++;
    for(const id of best.added){if(!covered.has(id))newIds.add(id);known.add(id);}
  }
  return {world:current,suffix,newIds:[...newIds].sort(),attempted,accepted};
}
function sourceRow(planner,e){
  return planner.all.find(row=>row.kind===e?.kind&&row.origin===e.origin&&row.id===e.research&&row.script.script===e.script);
}
export function replayEventSuffix(data,world,suffix,prefix=[]){
  const planner=makeEventPlanner(data),history=[...prefix],purchases=new Set(prefix.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item));
  let current=world;
  for(const [i,step] of suffix.entries()){
    if(!actions.has(step.type)||!fundedManufactureMatches(history.at(-1),step))return {ok:false,reason:'Unsupported event suffix action or unsettled manufacture funding'};
    if(step.type==='externalInputs'){
      if(!validateResourceEvidence(data,current,step,history))return {ok:false,reason:'Invalid resource evidence'};
      if(step.resourceEvidence.kind==='purchase'){
        if(purchases.has(step.resourceEvidence.item))return {ok:false,reason:'Duplicate purchase assumption'};
        purchases.add(step.resourceEvidence.item);
      }
    }
    if(step.type==='manufacture'&&!validateRouteManufacture(data,current,step,history))return {ok:false,reason:'Invalid source-bound manufacture'};
    if(step.type==='advanceMonth'){
      const row=sourceRow(planner,step.calendarEvidence);
      if(!row||step.assumeContinuity!==true||step.month<=current.month||
        step.month!==earliestEventMonth(row.script,current.month,row.kind)||key(suffix[i+1])!==key(row.step))
        return {ok:false,reason:'Calendar move lacks exact next event or mission source'};
    }
    if(['eventResearch','missionResearch'].includes(step.type)&&auditOriginCampaignContext([...history,step],data).kind!=='compatible')
      return {ok:false,reason:'Event campaign context mismatch'};
    const out=applyOriginWitnessStep(current,step,data);
    if(!out.ok)return out;current=out.world;history.push(step);
  }
  return current.pendingFree||history.at(-1)?.resourceEvidence?.kind==='manufactureFunds'?{ok:false,reason:'Pending free reward or manufacture funding'}:{ok:true,world:current};
}
export async function eventSourceHash(data){return shaJSON([data.eventResearchSources,data.missionResearchSources,data.itemSupply,data.baseFacilityFunctions]);}
export async function mergeEventExtensions(base,extra,data){
  if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==EVENT_EXTENSION_SCHEMA||extra.sourceVersion!==base.sourceVersion||
    extra.sourceHash!==base.sourceHash||extra.baseHash!==await baseRouteFingerprint(base)||extra.eventSourceHash!==await eventSourceHash(data)||!Array.isArray(extra.routes))
    throw Error('이벤트 확장 출처/부모 묶음 불일치');
  const seen=new Set(base.routes.map(r=>r.candidateId)),parents=new Map(base.routes.map(r=>[r.candidateId,r])),covered=new Set(buildRegisteredCoverage(base).keys());
  for(const route of extra.routes){
    const p=parents.get(route.parentCandidateId),suffix=route.steps.slice(route.prefixLength);
    if(!p||seen.has(route.candidateId)||route.parentRouteHash!==p.routeHash||route.profileId!==p.profileId||
      route.originalResultHash!==p.originalResultHash||route.prefixLength!==p.steps.length||key(route.steps.slice(0,route.prefixLength))!==key(p.steps)||
      !suffix.some(s=>['eventResearch','missionResearch'].includes(s.type))||suffix.some(s=>!actions.has(s.type)||
        s.type==='advanceMonth'&&!s.calendarEvidence||s.type==='externalInputs'&&!s.resourceEvidence)||
      !p.finalActive.every(id=>route.finalActive.includes(id))||route.routeHash!==await registeredRouteHash(base.sourceHash,route)||
      route.extensionHash!==await extensionHash(extra.baseHash,route))throw Error('이벤트 확장 경로 지문/접두어 불일치');
    const novel=uniq(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
    if(!novel.length||key(novel)!==key(route.newDiscoveries))throw Error('이벤트 확장 발견 집계 불일치');
    seen.add(route.candidateId);for(const t of route.researchTrace)for(const id of t.added)covered.add(id);
  }
  return {...base,routes:[...base.routes,...extra.routes],eventExtensionSummary:extra.summary};
}
