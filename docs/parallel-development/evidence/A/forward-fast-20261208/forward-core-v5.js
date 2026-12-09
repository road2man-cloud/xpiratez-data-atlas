import {applyPrissBounty} from './priss-bounty-v1.mjs';
import {applyMissionRecovery} from './mission-recovery-v1.mjs';
import {createLabFrontier} from './incremental-lab-frontier.mjs';
import {applyItemOnlyEvent} from '../../soldiers/modern/item-only-event.js?v=20261204-random-one';
// Forward explorer: use the same chronological replay as the soldier atlas.
import {foundationWorld,applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js?v=20261201-coproduct-1';
import {mapSpecimenClaimKey} from '../../soldiers/modern/specimen-supply.js?v=20261201-map-condition-1';
import {eventScriptVerdict,researchAvailability,pendingFreeOutcomes,eventResearchEligibility,eventTriggerState} from '../../soldiers/modern/event-chronology.js';
import {auditOriginCampaignContext} from '../../soldiers/modern/origin-campaign-context.js?v=20261130-item-event-1';
import {availableItemRewards,applyItemReward} from './item-reward-replay.mjs?v=20261204-random-receipt';
import {auditStartGeography,startGeographyIds} from '../../soldiers/modern/start-geography.mjs?v=20261130-item-event-1';
const arr=x=>Array.isArray(x)?x:[];
const unique=xs=>[...new Set(xs)];
const allowed=new Set(['campaignContext','externalInputs','research','repeatResearch','freeResearch','eventResearch','eventItem','missionResearch','advanceMonth','manufacture','collectItemReward','purchaseSpecimen','missionRecovery','prissBounty']);
import {CAREER_CONTEXT_TYPES,applyConditionalCareerStep,applyContextualTransformStep} from '../../soldiers/modern/career-context-step.js?v=20261130-context-transform-1';
const contextTypes=new Set(['recruit','transform','equip',...CAREER_CONTEXT_TYPES]);
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const diff=(a,b)=>[...a].filter(id=>!b.has(id)).sort();
export const FORWARD_SCHEMA='XPZ_VO2_FORWARD_WITNESS_V1';
export function prepareForwardData(data,catalog){
  if(data?.meta?.mod?.version!=='v.o2'||catalog?.sourceVersion!=='v.o2'||
    !data.meta.source?.rules||JSON.stringify(data.meta.source.rules)!==JSON.stringify(catalog.sourceHashes)||
    !data.researchRules||!Array.isArray(catalog.itemIds)||!Array.isArray(data.profiles)||!Array.isArray(data.transformations))
    throw Error('2.1 원본 버전 또는 출처 해시 불일치');
  return {...data,sourceItemIds:new Set(catalog.itemIds)};
}
export function makeForwardIndex(data){
  const rules=data.researchRules,unlockers=new Map();
  for(const [id,r] of Object.entries(rules))for(const target of arr(r.unlocks)){
    const xs=unlockers.get(target)||[];xs.push(id);unlockers.set(target,xs);
  }
  return {data,rules,unlockers};
}
export function forwardCandidates(index,w){
  const {rules,unlockers,data}=index;
  if(w.pendingFree){
    const token=w.pendingFree;
    return pendingFreeOutcomes(token,w).map(award=>({id:award.id,kind:'free',source:token.source,
      conditional:award.conditional,eligibility:{kind:'free',...award,phase:token.phase},
      step:{type:'freeResearch',source:token.source,research:award.id,assumeOutcome:award.conditional}}));
  }
  return [...forwardLabCandidates(index,w),...forwardGrantCandidates(index,w)];
}
// Shared direct grants for both the live frontier and a repeat payout search.
export function forwardGrantCandidates(index,w,{researchId=null,includeMissions=true}={}){
  if(w.pendingFree)return [];
  const {rules,data}=index,result=[];
  function awards(map,kind){
    for(const [id,sources] of Object.entries(map||{})){
      if(researchId&&id!==researchId||!rules[id]||id==='STR_UNAVAILABLE')continue;
      const gate=kind==='event'?eventResearchEligibility(w,id,rules):{eligible:!w.researched.has(id)&&!w.disabled.has(id),repeated:false};
      if(!gate.eligible)continue;
      for(const source of arr(sources))for(const script of arr(source.scripts)){
        if(!script.script||script.executionOdds===0||kind==='mission'&&source.reward!=='mission-success')continue;
        const event=kind==='mission'?'MISSION:'+source.deployment:source.event;
        if(!event||event==='MISSION:undefined'||kind==='mission'&&w.completedMissions?.has(source.deployment))continue;
        const verdict=eventScriptVerdict({...script,...(kind==='mission'?{mode:'fixed'}:{}),eventId:event},kind==='event'?eventTriggerState(w):w,{mode:'current'});
        if(verdict.kind==='blocked')continue;
        const step=kind==='mission'?{type:'missionResearch',deployment:source.deployment,script:script.script,research:id,assumeOutcome:true}:
          {type:'eventResearch',event:source.event,script:script.script,research:id,assumeOutcome:true};
        result.push({id,kind,source:event,script:script.script,conditional:true,
          conditions:[...(gate.repeated?['이미 발견된 연구 · 남은 무료 지급을 위한 이벤트 재실행']:[]),...arr(verdict.pending),...arr(verdict.unknown)],eligibility:{kind,positive:arr(script.researchPositive),negative:arr(script.researchNegative),repeated:gate.repeated},step});
      }
    }
  }
  awards(data.eventResearchSources||data.researchEventSources,'event');
  if(includeMissions)awards(data.missionResearchSources,'mission');
  return result;
}
// Shared with target-route acquisition; no second lab eligibility model.
function evaluateLabCandidate(index,w,id){
  const {rules,unlockers}=index,r=rules[id];
  const gate=researchAvailability(w,id,rules,{mode:'lab',unlockSources:unlockers.get(id)||[]});
  if(gate.reasons.length)return null;
  const {repeated,sources,items,functions,protectedUnlocks}=gate,missing={items,functions};
  return {id,kind:repeated?'repeat':'lab',sources,dependencies:arr(r.dependencies),
    missing,eligibility:gate.eligibility,conditional:!!(Object.keys(items).length||functions.length||repeated),
    ...(protectedUnlocks.length?{conditions:['재연구 시 미완료 보호 해금 재검색: '+protectedUnlocks.join(', ')]}:{}),
    step:repeated?{type:'repeatResearch',id,assumeAvailability:true}:{type:'research',id}};
}
// Full scan remains available for differential diagnostics.
export function forwardLabCandidatesFull(index,w){
  if(w.pendingFree)return [];
  return Object.keys(index.rules).filter(id=>id!=='STR_UNAVAILABLE'&&index.rules[id].cost>0).map(id=>evaluateLabCandidate(index,w,id)).filter(Boolean);
}
// The lab candidate schema is JSON-like with these known nested fields.
function copyLabCandidate(c){
  const deps=c.dependencies.slice(),e=c.eligibility,sources=c.sources.slice();
  return {...c,sources,dependencies:deps,
    missing:{items:{...c.missing.items},functions:c.missing.functions.slice()},
    eligibility:{...e,dependencies:deps,unlockSources:sources,requires:e.requires.slice()},
    ...(c.conditions?{conditions:c.conditions.slice()}:{}),step:{...c.step}};
}
const labFrontiers=new WeakMap();
export function forwardLabCandidates(index,w){
  if(w.pendingFree)return [];
  let frontier=labFrontiers.get(index);
  if(!frontier){frontier=createLabFrontier(index,evaluateLabCandidate,copyLabCandidate);labFrontiers.set(index,frontier);}
  return frontier.update(w);
}
export function invalidateForwardLabCandidates(index){labFrontiers.delete(index);}
export function forwardLabCandidateStats(index){return labFrontiers.get(index)?.stats()??null;}
export function newForwardSession(data,{contextual=false}={}){
  const snapshots=[{world:foundationWorld(),step:null,trace:null,mapClaimKey:null}];
  // Only accepted steps own receipts. Rebuilding the session replays this set;
  // undo releases exactly the popped receipt, not an earlier claim.
  const mapClaims=new Set();
  const current=()=>snapshots.at(-1).world;
  function append(step){
    if(!step||!(allowed.has(step.type)||contextual&&contextTypes.has(step.type))||step.id==='STR_UNAVAILABLE'||step.research==='STR_UNAVAILABLE')
      return {ok:false,reason:'지원하지 않는 연구 전용 단계'};
    if(startGeographyIds(step).length){
      const geography=auditStartGeography([...snapshots.slice(1).map(s=>s.step),step]);
      if(geography.kind==='unresolved')return {ok:false,reason:'시작 국가/지역 양립 미입증: '+geography.events.join(' / ')};
    }
    if(['eventResearch','eventItem','missionResearch','recruit','campaignContext'].includes(step.type)){
      const audit=auditOriginCampaignContext([...snapshots.slice(1).map(s=>s.step),step],data);
      if(audit.kind!=='compatible')return {ok:false,reason:'동일 캠페인 난이도/출처 조건 충돌 또는 미확인: '+JSON.stringify({conflicts:audit.conflicts,unknown:audit.unknown})};
    }
    const hasMapClaim=step.type==='externalInputs'&&Object.hasOwn(step,'mapLootEvidence');
    if(hasMapClaim&&Object.hasOwn(step,'facilityEvidence'))
      return {ok:false,reason:'지도 표본과 시설 증거를 같은 단계에 혼합할 수 없음'};
    const mapClaimKey=hasMapClaim?mapSpecimenClaimKey(step.mapLootEvidence):null;
    if(mapClaimKey!==null&&mapClaims.has(mapClaimKey))
      return {ok:false,reason:'이미 회수한 지도 표본 증거: '+mapClaimKey};
    const contextualTransform=step.type==='transform'&&(step.flatRoll!=null||step.lifecycle!=null);
    const before=current(),result=step.type==='prissBounty'?applyPrissBounty(before,step,data,applyOriginWitnessStep):step.type==='missionRecovery'?applyMissionRecovery(before,step,data):step.type==='eventItem'?applyItemOnlyEvent(before,step,data):contextualTransform?applyContextualTransformStep(before,step,data):CAREER_CONTEXT_TYPES.has(step.type)
      ?applyConditionalCareerStep(before,step,data,{allowDefaultRanks:true})
      :step.type==='collectItemReward'?applyItemReward(data,snapshots.slice(1),before,step,structuredClone):applyOriginWitnessStep(before,step,data);
    if(!result.ok)return result;
    const after=result.world,trace={added:diff(after.researched,before.researched),
      removed:diff(before.researched,after.researched),closed:diff(after.disabled,before.disabled),
      reopened:diff(before.disabled,after.disabled),conditional:result.assumed===true,notes:result.notes||[]};
    snapshots.push({world:after,step:structuredClone(step),trace,chronology:result.chronology||[],mapClaimKey});
    if(mapClaimKey!==null)mapClaims.add(mapClaimKey);
    return {ok:true,trace};
  }
  function undo(){
    if(snapshots.length<=1)return;
    const {mapClaimKey}=snapshots.pop();
    if(mapClaimKey!==null)mapClaims.delete(mapClaimKey);
  }
  function itemRewards(randomItem=null){return availableItemRewards(data,snapshots.slice(1),current(),randomItem);}
  function exportRoute(){return {schema:FORWARD_SCHEMA,sourceVersion:'v.o2',
    sourceHashes:data.meta.source.rules,steps:snapshots.slice(1).map(s=>structuredClone(s.step)),
    ...(contextual?{contextual:true}:{}),actualGameCertified:false};}
  return {current,append,undo,itemRewards,exportRoute,actionCount:()=>snapshots.length-1,history:()=>snapshots.slice(1).map(({step,trace})=>({step,trace})),chronologicalHistory:()=>snapshots.slice(1).map(({step,trace,chronology})=>({step,trace,chronology}))};
}
export function restoreForwardSession(data,record){
  if(record?.schema!==FORWARD_SCHEMA||record.sourceVersion!=='v.o2'||
    JSON.stringify(record.sourceHashes)!==JSON.stringify(data.meta.source.rules)||!Array.isArray(record.steps))
    throw Error('연구 경로 출처 또는 형식 불일치');
  if(record.contextual===true&&!Array.isArray(data.originRows))throw Error('등록 경로 출생 원본이 필요합니다');
  const next=newForwardSession(data,{contextual:record.contextual===true});
  for(const [i,step] of record.steps.entries()){
    const result=next.append(step);
    if(!result.ok)throw Error((i+1)+'단계: '+result.reason);
  }
  return next;
}

// Candidate availability is not the same as a direct research-lab action.
export function directlyReady(c){return c.kind==='free'||c.kind==='lab'&&!c.conditional;}
