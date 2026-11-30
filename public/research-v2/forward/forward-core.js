import {applyItemOnlyEvent} from '../../soldiers/modern/item-only-event.js?v=20261130-item-event-1';
// Forward explorer: use the same chronological replay as the soldier atlas.
import {foundationWorld,applyOriginWitnessStep} from '../../soldiers/modern/origin-witness.js?v=20261130-supply-2';
import {eventScriptVerdict} from '../../soldiers/modern/event-chronology.js';
import {auditOriginCampaignContext} from '../../soldiers/modern/origin-campaign-context.js?v=20261130-item-event-1';
import {availableItemRewards,applyItemReward} from './item-reward-replay.mjs?v=20261130-item-event-1';
import {auditStartGeography,startGeographyIds} from '../../soldiers/modern/start-geography.mjs?v=20261130-item-event-1';
const arr=x=>Array.isArray(x)?x:[];
const unique=xs=>[...new Set(xs)];
const allowed=new Set(['campaignContext','externalInputs','research','repeatResearch','freeResearch','eventResearch','eventItem','missionResearch','advanceMonth','manufacture','collectItemReward','purchaseSpecimen']);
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
function material(rule,id,w){
  const item=rule.needItem?(rule.neededItem||id):null;
  const items=item&&!(Number(w.items[item])>=1)?{[item]:1}:{};
  const functions=arr(rule.requiresBaseFunc).filter(f=>!w.baseFunctions.has(f));
  return {items,functions};
}
function freeCandidates(rule,w){
  return unique([...arr(rule.getOneFree),...Object.entries(rule.getOneFreeProtected||{}).flatMap(([guard,ids])=>
    active(w,guard)?arr(ids):[])]).filter(id=>!w.researched.has(id)&&!w.disabled.has(id));
}
export function forwardCandidates(index,w){
  const {rules,unlockers,data}=index;
  if(w.pendingFree){
    const token=w.pendingFree;
    const choices=token.choices.filter(id=>!w.researched.has(id)&&!w.disabled.has(id));
    return choices.filter((id,i)=>!token.sequential||i===0).map(id=>({id,kind:'free',source:token.source,
      conditional:!token.sequential&&choices.length>1,
      step:{type:'freeResearch',source:token.source,research:id,assumeOutcome:!token.sequential&&choices.length>1}}));
  }
  const result=[];
  for(const [id,r] of Object.entries(rules)){
    if(id==='STR_UNAVAILABLE'||w.disabled.has(id)||!(r.cost>0)||arr(r.requires).length)continue;
    const repeated=w.researched.has(id);
    if(repeated&&!freeCandidates(r,w).length)continue;
    const sources=(unlockers.get(id)||[]).filter(s=>active(w,s));
    if(!sources.length&&!arr(r.dependencies).every(d=>active(w,d)))continue;
    if(w.activeResearch?.has(id))continue;
    const missing=material(r,id,w);
    result.push({id,kind:repeated?'repeat':'lab',sources,dependencies:arr(r.dependencies),
      missing,conditional:!!(Object.keys(missing.items).length||missing.functions.length||repeated),
      step:repeated?{type:'repeatResearch',id,assumeAvailability:true}:{type:'research',id}});
  }
  // Do not insert cost-zero flags as laboratory research. Automatic queues are
  // evaluated only by the existing verifier after a completion.
  function awards(map,kind){
    for(const [id,sources] of Object.entries(map||{})){
      if(!rules[id]||id==='STR_UNAVAILABLE'||w.researched.has(id)||w.disabled.has(id))continue;
      for(const source of arr(sources))for(const script of arr(source.scripts)){
        if(!script.script||script.executionOdds===0||kind==='mission'&&source.reward!=='mission-success')continue;
        const event=kind==='mission'?'MISSION:'+source.deployment:source.event;
        if(!event||event==='MISSION:undefined'||kind==='mission'&&w.completedMissions?.has(source.deployment))continue;
        const verdict=eventScriptVerdict({...script,...(kind==='mission'?{mode:'fixed'}:{}),eventId:event},w,{mode:'current'});
        if(verdict.kind==='blocked')continue;
        const step=kind==='mission'?{type:'missionResearch',deployment:source.deployment,script:script.script,research:id,assumeOutcome:true}:
          {type:'eventResearch',event:source.event,script:script.script,research:id,assumeOutcome:true};
        result.push({id,kind,source:event,script:script.script,conditional:true,
          conditions:[...arr(verdict.pending),...arr(verdict.unknown)],step});
      }
    }
  }
  awards(data.eventResearchSources||data.researchEventSources,'event');
  awards(data.missionResearchSources,'mission');
  return result;
}
export function newForwardSession(data,{contextual=false}={}){
  const snapshots=[{world:foundationWorld(),step:null,trace:null}];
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
    const contextualTransform=step.type==='transform'&&(step.flatRoll!=null||step.lifecycle!=null);
    const before=current(),result=step.type==='eventItem'?applyItemOnlyEvent(before,step,data):contextualTransform?applyContextualTransformStep(before,step,data):CAREER_CONTEXT_TYPES.has(step.type)
      ?applyConditionalCareerStep(before,step,data,{allowDefaultRanks:true})
      :step.type==='collectItemReward'?applyItemReward(data,snapshots.slice(1),before,step,structuredClone):applyOriginWitnessStep(before,step,data);
    if(!result.ok)return result;
    const after=result.world,trace={added:diff(after.researched,before.researched),
      removed:diff(before.researched,after.researched),closed:diff(after.disabled,before.disabled),
      reopened:diff(before.disabled,after.disabled),conditional:result.assumed===true,notes:result.notes||[]};
    snapshots.push({world:after,step:structuredClone(step),trace,chronology:result.chronology||[]});
    return {ok:true,trace};
  }
  function undo(){if(snapshots.length>1)snapshots.pop();}
  function itemRewards(){return availableItemRewards(data,snapshots.slice(1),current());}
  function exportRoute(){return {schema:FORWARD_SCHEMA,sourceVersion:'v.o2',
    sourceHashes:data.meta.source.rules,steps:snapshots.slice(1).map(s=>structuredClone(s.step)),
    ...(contextual?{contextual:true}:{}),actualGameCertified:false};}
  return {current,append,undo,itemRewards,exportRoute,history:()=>snapshots.slice(1).map(({step,trace})=>({step,trace})),chronologicalHistory:()=>snapshots.slice(1).map(({step,trace,chronology})=>({step,trace,chronology}))};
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
