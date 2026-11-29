// V10: fork at an actually replayed research decision, never edit the
// researched/disabled sets or combine different campaign histories.
import {foundationWorld,applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js';
import {makeForwardIndex,forwardCandidates} from './forward-core.js';
import {tryExtensionTransaction,expandRegisteredWorld,baseRouteFingerprint,extensionHash} from './extension-core.js';
import {planResourceInputs,validateResourceEvidence,validateFixedManufacture,fundedManufactureMatches} from './resource-core.js';
import {auditOriginCampaignContext} from '../../soldiers/modern/origin-campaign-context.js';
import {buildRegisteredCoverage,registeredRouteHash,shaJSON,REGISTERED_SCHEMA} from './registered-routes.js';
export const BRANCH_SCHEMA='XPZ_VO2_FORWARD_BRANCHES_V1';
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const unique=xs=>[...new Set(xs)].sort();
const key=x=>JSON.stringify(x);
const idOf=s=>s?.research||s?.id;
const allowed=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch','externalInputs','manufacture']);
const ordinal=(a,b)=>a<b?-1:a>b?1:0;
export function branchOptionKey(step){
  return step?.type==='freeResearch'?'FREE:'+step.source+':'+step.research:null;
}
export function selectBranchParents(routes,limit){
  const remaining=routes.map(r=>({route:r,signals:unique([
    ...r.steps.map(branchOptionKey).filter(Boolean),
    ...r.researchTrace.flatMap(t=>t.closed.map(id=>'CLOSE:'+id))
  ])})).filter(r=>r.signals.length);
  const seen=new Set(),picked=[];
  while(remaining.length&&picked.length<limit){
    remaining.sort((a,b)=>b.signals.filter(x=>!seen.has(x)).length-a.signals.filter(x=>!seen.has(x)).length||
      b.signals.length-a.signals.length||a.route.steps.length-b.route.steps.length||ordinal(a.route.candidateId,b.route.candidateId));
    const {route,signals}=remaining.shift();picked.push(route);for(const s of signals)seen.add(s);
  }
  return picked;
}
export function branchCheckpoints(route,covered,observedFree,{limit=12}={}){
  const rows=[];
  for(const [i,s] of route.steps.entries()){
    if(s.type==='freeResearch')rows.push({at:i,decision:i,kind:'FREE_ALTERNATIVE',closed:[],priority:40});
  }
  for(const t of route.researchTrace){
    if(!t.closed.length||route.steps[t.index]?.type==='freeResearch')continue;
    // Also inspect a few earlier states: the rejected topic may need to be
    // chosen before the original route's prerequisite/decision transaction.
    for(const back of [0,1,4,12]){
      const at=t.index-back;if(at<0)continue;
      rows.push({at,decision:t.index,kind:'CLOSURE_ALTERNATIVE',closed:t.closed,
        priority:55+t.closed.filter(id=>!covered.has(id)).length*10-back});
    }
  }
  // Free checkpoints with a source that has only one observed outcome
  // get priority; actual pending tokens still determine valid choices.
  for(const c of rows)if(c.kind==='FREE_ALTERNATIVE'){
    const prefix='FREE:'+route.steps[c.at].source+':';
    c.priority+=20/Math.max(1,[...observedFree].filter(k=>k.startsWith(prefix)).length);
  }
  return rows.sort((a,b)=>b.priority-a.priority||a.at-b.at||a.decision-b.decision).slice(0,limit);
}
function closureRelated(data,parent,checkpoint,candidate){
  const t=parent.researchTrace.find(t=>t.index===checkpoint.decision);
  return !!t&&t.closed.length>0&&(t.closed.includes(candidate.id)||
    arr(data.researchRules[candidate.id]?.disables).some(id=>t.added.includes(id)));
}
function firstAlternative(data,index,w,parent,checkpoint,c,covered){
  const prefix=parent.steps.slice(0,checkpoint.at);
  if(!fundedManufactureMatches(prefix.at(-1),c.step))return null;
  if(checkpoint.kind==='FREE_ALTERNATIVE'){
    const old=parent.steps[checkpoint.at];
    if(c.kind!=='free'||old?.type!=='freeResearch'||c.step.source!==old.source||c.id===old.research)return null;
    let current=w,steps=[],added=new Set();
    let next=c;
    for(let i=0;i<8&&next;i++){
      const out=applyOriginWitnessStep(current,next.step,data);
      if(!out.ok||active(out.world,'STR_UNAVAILABLE'))return null;
      for(const id of out.world.researched)if(!current.researched.has(id))added.add(id);
      steps.push(next.step);current=out.world;
      if(!current.pendingFree)break;
      next=forwardCandidates(index,current).filter(x=>x.kind==='free').sort((a,b)=>Number(!covered.has(b.id))-Number(!covered.has(a.id))||ordinal(a.id,b.id))[0];
    }
    return !current.pendingFree&&active(current,c.id)?{world:current,steps,added:[...added].sort(),alternativeOffset:0}:null;
  }
  if(w.pendingFree||!closureRelated(data,parent,checkpoint,c)||key(c.step)===key(parent.steps[checkpoint.at]))return null;
  let p={world:w,steps:[]};
  if(c.kind==='lab'||c.kind==='repeat'){
    p=planResourceInputs(data,w,c,{usedPurchases:new Set(prefix.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item)),history:prefix});
    if(!p)return null;
  }
  const tx=tryExtensionTransaction(data,index,p.world,[...prefix,...p.steps],{...c,missing:{items:{},functions:[]}},covered,new Set());
  if(!tx||!active(tx.world,c.id))return null;
  const steps=[...p.steps,...tx.steps];
  if(key(steps[0])===key(parent.steps[checkpoint.at]))return null;
  return {world:tx.world,steps,added:tx.added,alternativeOffset:p.steps.length};
}
export function collectBranchAlternatives(data,parent,covered,observedFree,{checkpoints=12,candidates=5}={}){
  const index=makeForwardIndex(data),selected=branchCheckpoints(parent,covered,observedFree,{limit:checkpoints}),byAt=new Map(),proposals=[];
  for(const c of selected){const xs=byAt.get(c.at)||[];xs.push(c);byAt.set(c.at,xs);}
  const last=Math.max(-1,...byAt.keys());
  let world=foundationWorld(),attempted=0;
  for(let at=0;at<=last;at++){
    for(const checkpoint of byAt.get(at)||[]){
      if(checkpoint.kind==='FREE_ALTERNATIVE'&&!world.pendingFree||checkpoint.kind==='CLOSURE_ALTERNATIVE'&&world.pendingFree)continue;
      if(parent.steps[at-1]?.resourceEvidence?.kind==='manufactureFunds')continue;
      const old=parent.steps[at],frontier=forwardCandidates(index,world);
      const choices=frontier.filter(c=>checkpoint.kind==='FREE_ALTERNATIVE'?
        c.kind==='free'&&c.step.source===old.source&&c.id!==old.research:
        c.kind!=='free'&&closureRelated(data,parent,checkpoint,c));
      choices.sort((a,b)=>Number(!covered.has(b.id))-Number(!covered.has(a.id))||
        Number(!observedFree.has(branchOptionKey(b.step)))-Number(!observedFree.has(branchOptionKey(a.step)))||
        Number(a.conditional)-Number(b.conditional)||ordinal(a.id,b.id)||ordinal(key(a.step),key(b.step)));
      for(const c of choices.slice(0,candidates)){
        attempted++;
        const p=firstAlternative(data,index,world,parent,checkpoint,c,covered);
        if(!p)continue;
        proposals.push({...p,checkpoint,target:c.id,alternativeStep:c.step,
          originalStep:parent.steps[checkpoint.decision],
          prefixActive:[...world.researched].filter(id=>active(world,id)).sort()});
      }
    }
    if(at===last)break;
    const out=applyOriginWitnessStep(world,parent.steps[at],data);
    if(!out.ok)throw Error('Parent prefix replay failed at '+at+': '+out.reason);
    world=out.world;
  }
  return {proposals,attempted,checkpoints:selected.length};
}
export function extendBranch(data,parent,proposal,covered,{rounds=10,trials=8}={}){
  const prefix=parent.steps.slice(0,proposal.checkpoint.at);
  const known=new Set([...covered,...proposal.added]);
  const out=expandRegisteredWorld(data,proposal.world,[...prefix,...proposal.steps],known,{rounds,trials});
  const suffix=[...proposal.steps,...out.suffix];
  return {...proposal,world:out.world,suffix,newIds:unique([...proposal.added,...out.newIds].filter(id=>!covered.has(id)))};
}
export function replayBranchSuffix(data,w,suffix,prefix){
  const history=[...prefix],purchases=new Set(prefix.filter(s=>s.resourceEvidence?.kind==='purchase').map(s=>s.resourceEvidence.item));
  let world=w;
  for(const step of suffix){
    if(!allowed.has(step.type)||!fundedManufactureMatches(history.at(-1),step))return {ok:false,reason:'Invalid branch action'};
    if(step.type==='externalInputs'){
      if(!validateResourceEvidence(data,world,step,history))return {ok:false,reason:'Invalid branch resource source'};
      if(step.resourceEvidence.kind==='purchase'){
        if(purchases.has(step.resourceEvidence.item))return {ok:false,reason:'Repeated branch purchase'};
        purchases.add(step.resourceEvidence.item);
      }
    }
    if(step.type==='manufacture'&&!validateFixedManufacture(data,world,step))return {ok:false,reason:'Invalid branch manufacture'};
    if(['eventResearch','missionResearch'].includes(step.type)&&auditOriginCampaignContext([...history,step],data).kind!=='compatible')return {ok:false,reason:'Incompatible branch campaign context'};
    const out=applyOriginWitnessStep(world,step,data);if(!out.ok)return out;
    world=out.world;history.push(step);
  }
  return world.pendingFree||history.at(-1)?.resourceEvidence?.kind==='manufactureFunds'?{ok:false,reason:'Unsettled branch transaction'}:{ok:true,world};
}
export function replayBranchPrefix(data,steps){
  let world=foundationWorld();
  for(const step of steps){
    const out=applyOriginWitnessStep(world,step,data);if(!out.ok)return out;world=out.world;
  }
  return {ok:true,world};
}
export async function branchSourceHash(data){
  return shaJSON([data.meta.source.rules,data.researchRules,data.eventResearchSources,data.missionResearchSources,data.itemSupply,data.baseFacilityFunctions,data.researchSpawnGrants]);
}
export async function branchHash(baseHash,route){
  return shaJSON([await extensionHash(baseHash,route),route.branchChoice,route.parentActiveLost,route.prefixActiveLost]);
}
export async function mergeBranchExtensions(base,extra,data){
  if(base?.schema!==REGISTERED_SCHEMA||extra?.schema!==BRANCH_SCHEMA||extra.sourceVersion!==base.sourceVersion||
    extra.sourceHash!==base.sourceHash||extra.baseHash!==await baseRouteFingerprint(base)||
    extra.branchSourceHash!==await branchSourceHash(data)||!Array.isArray(extra.routes))throw Error('대체 분기 출처/부모 묶음 불일치');
  const parents=new Map(base.routes.map(r=>[r.candidateId,r])),seen=new Set(parents.keys()),covered=new Set(buildRegisteredCoverage(base).keys());
  const observedFree=new Set(base.routes.flatMap(r=>r.steps.map(branchOptionKey).filter(Boolean)));
  const finalSeen=new Set(base.routes.flatMap(r=>r.finalActive));
  for(const route of extra.routes){
    const p=parents.get(route.parentCandidateId),b=route.branchChoice,suffix=route.steps.slice(route.prefixLength);
    const alternative=route.steps[b?.alternativeIndex];
    if(!p||!b||seen.has(route.candidateId)||route.parentRouteHash!==p.routeHash||route.profileId!==p.profileId||
      route.originalResultHash!==p.originalResultHash||!Number.isSafeInteger(route.prefixLength)||route.prefixLength<0||route.prefixLength>=p.steps.length||
      key(route.steps.slice(0,route.prefixLength))!==key(p.steps.slice(0,route.prefixLength))||!suffix.length||
      key(suffix[0])===key(p.steps[route.prefixLength])||!Number.isSafeInteger(b.decisionIndex)||b.decisionIndex<route.prefixLength||
      b.decisionIndex>=p.steps.length||key(b.originalStep)!==key(p.steps[b.decisionIndex])||
      !Number.isSafeInteger(b.alternativeIndex)||b.alternativeIndex<route.prefixLength||b.alternativeIndex>=route.steps.length||
      key(b.alternativeStep)!==key(alternative)||idOf(alternative)!==b.target||!route.finalActive.includes(b.target)||
      suffix.some(s=>!allowed.has(s.type)||s.type==='externalInputs'&&!s.resourceEvidence)||
      key(route.parentActiveLost)!==key(p.finalActive.filter(id=>!route.finalActive.includes(id)).sort())||
      route.routeHash!==await registeredRouteHash(base.sourceHash,route)||route.branchHash!==await branchHash(extra.baseHash,route))
      throw Error('대체 분기 단계/부모 지문 불일치');
    const related=b.kind==='FREE_ALTERNATIVE'?b.decisionIndex===route.prefixLength&&b.alternativeIndex===route.prefixLength&&
      b.originalStep.type==='freeResearch'&&alternative.type==='freeResearch'&&b.originalStep.source===alternative.source&&
      b.originalStep.research!==alternative.research:
      b.kind==='CLOSURE_ALTERNATIVE'&&closureRelated(data,p,{decision:b.decisionIndex},{id:b.target});
    if(!related)throw Error('원본 선택/폐쇄 근거 없는 분기');
    const novel=unique(route.researchTrace.filter(t=>t.index>=route.prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)));
    const option=branchOptionKey(alternative);
    if(key(novel)!==key(route.newDiscoveries)||!novel.length&&!(option&&!observedFree.has(option))&&finalSeen.has(b.target))
      throw Error('대체 분기 신규 발견/선택 집계 불일치');
    seen.add(route.candidateId);
    for(const t of route.researchTrace)for(const id of t.added)covered.add(id);
    for(const s of route.steps){const k=branchOptionKey(s);if(k)observedFree.add(k);}
    for(const id of route.finalActive)finalSeen.add(id);
  }
  return {...base,routes:[...base.routes,...extra.routes],branchExtensionSummary:extra.summary};
}
