// Import existing published chronological witnesses without dropping context.
import {auditOriginCampaignContext} from '../../soldiers/modern/origin-campaign-context.js';
import {newForwardSession,FORWARD_SCHEMA} from './forward-core.js?v=20261130-canonical-chronology-2';
export const REGISTERED_SCHEMA='XPZ_VO2_REGISTERED_FORWARD_V2';
const LEGACY_SCHEMA='XPZ_VO2_REGISTERED_FORWARD_V1';
export async function shaJSON(value){
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
}
export async function bindOriginSources(data,catalog,source){
  if(source?.sourceVersion!=='v.o2'||JSON.stringify(source.sourceHashes)!==JSON.stringify(data.meta.source.rules)||
    !Array.isArray(source.originRows)||source.originRows.length!==data.profiles.length||
    new Set(source.originRows.map(r=>r.id)).size!==data.profiles.length||
    !source.originRows.every(r=>r.kind==='SOURCE_SPAWN'&&data.profiles.some(p=>p.id===r.id)))
    throw Error('등록 출생 원본 버전/프로필 불일치');
  const originSources=[...source.originRows].sort((a,b)=>a.id.localeCompare(b.id,'en'));
  const digest=await shaJSON({rules:data.meta.source.rules,profiles:data.profiles,soldiers:data.soldiers,bonuses:data.bonuses,
    transforms:data.transformations,research:data.researchRules,missionResearch:data.missionResearchSources||{},itemIds:catalog.itemIds,originSources});
  if(digest!==source.sourceHash)throw Error('등록 경로의 원본 전체 해시 불일치');
  return {...data,originRows:originSources};
}
export async function registeredCandidate(data,record,candidate){
  if(candidate?.profileId!==record.profileId||!candidate.startsWithNoResearch||!candidate.researchSequenceComplete||
    candidate.certifiedMaximum!==false||!Array.isArray(candidate.steps)||!candidate.steps.length)
    throw Error('등록 후보의 형식 또는 출발 상태 불일치');
  const id=(await shaJSON({profile:record.profileId,steps:candidate.steps})).slice(0,20);
  if(id!==candidate.id||candidate.resultHash!==await shaJSON({steps:candidate.steps,raw:candidate.raw,stats:candidate.stats,total:candidate.total,branches:candidate.branchChoices}))
    throw Error('등록 후보 지문 불일치');
  const context=auditOriginCampaignContext(candidate.steps,data);
  if(context.kind!=='compatible'||JSON.stringify(context)!==JSON.stringify(candidate.campaignContext))
    throw Error('등록 후보의 캠페인 조건 불일치');
  return {profileId:record.profileId,name:record.name||record.profileId,candidateId:id,
    originalResultHash:candidate.resultHash,allowedDifficulties:context.allowedDifficulties,
    steps:structuredClone(candidate.steps)};
}
export async function registeredRouteHash(sourceHash,route,schema=REGISTERED_SCHEMA){
  const fields=[sourceHash,route.profileId,route.candidateId,route.originalResultHash,route.steps];
  if(schema===REGISTERED_SCHEMA)fields.push(route.researchTrace,route.finalActive,route.finalDisabled,route.conditional);
  return shaJSON(fields);
}
function validTrace(route,rules){
  const known=ids=>Array.isArray(ids)&&ids.every(id=>typeof id==='string'&&Object.hasOwn(rules,id))&&new Set(ids).size===ids.length;
  if(!Array.isArray(route.researchTrace)||!known(route.finalActive)||!known(route.finalDisabled)||typeof route.conditional!=='boolean')return false;
  if(route.finalActive.some(id=>route.finalDisabled.includes(id)))return false;
  let previous=-1;
  for(const t of route.researchTrace){
    if(!Number.isSafeInteger(t.index)||t.index<=previous||t.index>=route.steps.length||
      t.type!==route.steps[t.index].type||!known(t.added)||!known(t.closed)||!known(t.reopened)||
      !(t.added.length||t.closed.length||t.reopened.length))return false;
    previous=t.index;
  }
  return true;
}
export async function bindRegisteredPack(data,catalog,pack){
  if(![REGISTERED_SCHEMA,LEGACY_SCHEMA].includes(pack?.schema)||!Array.isArray(pack.routes)||!pack.routes.length)
    throw Error('등록 경로 묶음 형식 불일치');
  const bound=await bindOriginSources(data,catalog,pack);
  const ids=new Set();
  for(const route of pack.routes){
    if(ids.has(route.candidateId)||!bound.profiles.some(p=>p.id===route.profileId)||
      !Array.isArray(route.steps)||!route.steps.length||
      route.candidateId!==(await shaJSON({profile:route.profileId,steps:route.steps})).slice(0,20)||
      route.routeHash!==await registeredRouteHash(pack.sourceHash,route,pack.schema)||
      pack.schema===REGISTERED_SCHEMA&&!validTrace(route,bound.researchRules))
      throw Error('등록 경로 단계 지문 불일치: '+route.candidateId);
    ids.add(route.candidateId);
    const audit=auditOriginCampaignContext(route.steps,bound);
    if(audit.kind!=='compatible'||JSON.stringify(audit.allowedDifficulties)!==JSON.stringify(route.allowedDifficulties))
      throw Error('등록 경로 캠페인 조건 불일치: '+route.candidateId);
  }
  return bound;
}
export function guideRegisteredRoute(data,route){
  if(!Array.isArray(route.steps)||!route.steps.length||!Array.isArray(data.originRows))throw Error('등록 출생 원본 및 경로 필요');
  const session=newForwardSession(data,{contextual:true});
  let cursor=0;
  const next=()=>route.steps[cursor]||null;
  return {session,route,next,cursor:()=>cursor,advance(){
    const step=next();if(!step)return {ok:false,reason:'등록 경로의 마지막 단계입니다'};
    const result=session.append(step);
    if(result.ok)cursor++;
    return result;
  },undo(){if(cursor>0){session.undo();cursor--;}}};
}
export function toForwardWitness(pack,route){
  return {schema:FORWARD_SCHEMA,sourceVersion:'v.o2',sourceHashes:pack.sourceHashes,
    contextual:true,actualGameCertified:false,steps:route.steps};
}

// Reverse index of observed discoveries in independently replayed FORWARD traces.
// This is a lookup over registered witnesses, not reverse prerequisite planning.
export function buildRegisteredCoverage(pack){
  const byResearch=new Map();
  if(pack?.schema!==REGISTERED_SCHEMA)return byResearch;
  for(const route of pack.routes){
    const first=new Map(),activeAtEnd=new Set(route.finalActive);
    for(const t of route.researchTrace)for(const id of t.added)if(!first.has(id))first.set(id,t.index+1);
    for(const [id,step] of first){
      const rows=byResearch.get(id)||[];
      rows.push({candidateId:route.candidateId,profileId:route.profileId,name:route.name,step,
        totalSteps:route.steps.length,activeAtEnd:activeAtEnd.has(id),allowedDifficulties:route.allowedDifficulties});
      byResearch.set(id,rows);
    }
  }
  for(const rows of byResearch.values())rows.sort((a,b)=>a.step-b.step||Number(b.activeAtEnd)-Number(a.activeAtEnd)||
    a.totalSteps-b.totalSteps||a.candidateId.localeCompare(b.candidateId,'en'));
  return byResearch;
}
// Replay actual steps, never set a completed-research flag by hand.
export function advanceGuideToResearch(guide,id){
  const active=()=>guide.session.current().researched.has(id)&&!guide.session.current().disabled.has(id);
  while(!active()&&guide.next()){
    const result=guide.advance();
    if(!result.ok)return {ok:false,step:guide.cursor()+1,reason:result.reason};
  }
  return active()?{ok:true,step:guide.cursor(),pendingFree:!!guide.session.current().pendingFree}:
    {ok:false,step:guide.cursor(),reason:'등록 경로에서 목표 연구의 활성 상태에 도달하지 못했습니다'};
}
