// Import existing published chronological witnesses without dropping context.
import {auditOriginCampaignContext} from '../../soldiers/modern/origin-campaign-context.js';
import {newForwardSession,FORWARD_SCHEMA} from './forward-core.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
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

// Only actual replay products may supply first-discovery and end-state claims.
// Imported trace fields remain lookup hints, never semantic certification.
const replayEvidence=new WeakMap();
const setOrder=xs=>[...xs].sort();
const sameJSON=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const normalizedTrace=trace=>trace.map(t=>({index:t.index,type:t.type,id:t.id??null,added:setOrder(t.added),closed:setOrder(t.closed),reopened:setOrder(t.reopened)}));
export function buildRegisteredHints(pack){
 const index=new Map();
 if(pack?.schema!==REGISTERED_SCHEMA)return index;
 for(const route of pack.routes){
  const ids=new Set(route.researchTrace.flatMap(t=>t.added));
  for(const id of ids){
   const rows=index.get(id)||[];rows.push(route);index.set(id,rows);
  }
 }
 for(const rows of index.values())rows.sort((a,b)=>a.steps.length-b.steps.length||a.candidateId.localeCompare(b.candidateId,'en'));
 return index;
}
export async function auditRegisteredRoute(data,route,{yieldEvery=8,shouldContinue=()=>true,onProgress=()=>{}}={}){
 // Full independent replay of ONE selected route, without changing live user session.
 const guide=guideRegisteredRoute(data,route),researchTrace=[];
 let conditional=false;
 const unresolved=(reason,failedAt)=>({kind:'unresolved',reason,failedAt,actions:guide.cursor()});
 for(let i=0;i<route.steps.length;i++){
  if(!shouldContinue())return {kind:'cancelled',actions:guide.cursor()};
  const step=route.steps[i],r=guide.advance();
  if(!r.ok)return unresolved(r.reason,i+1);
  const t=r.trace;
  conditional ||= t.conditional===true;
  if(t.added.length||t.closed.length||t.reopened.length)researchTrace.push({index:i,type:step.type,id:step.id||step.research||step.profile||step.transform||null,added:[...t.added],closed:[...t.closed],reopened:[...t.reopened]});
  if((i+1)%yieldEvery===0){onProgress(i+1,route.steps.length);await new Promise(resolve=>setTimeout(resolve,0));}
 }
 if(!shouldContinue())return {kind:'cancelled',actions:guide.cursor()};
 const world=guide.session.current();
 if(world.pendingFree)return unresolved('경로 끝에 미처리 무료 연구 지급이 남아 있습니다',route.steps.length);
 const finalDisabled=setOrder(world.disabled),finalActive=setOrder([...world.researched].filter(id=>!world.disabled.has(id)));
 const claimed=validTrace(route,data.researchRules),mismatches=[];
 if(!claimed)mismatches.push('저장 V2 증거 없음 또는 형식 불일치');
 else{
  if(!sameJSON(normalizedTrace(route.researchTrace),normalizedTrace(researchTrace)))mismatches.push('연구 발견·폐쇄·재개방 시점');
  if(!sameJSON(setOrder(route.finalActive),finalActive))mismatches.push('종료 활성 연구');
  if(!sameJSON(setOrder(route.finalDisabled),finalDisabled))mismatches.push('종료 폐쇄 연구');
  if(route.conditional!==conditional)mismatches.push('조건부 가정');
 }
 // Recomputed facts may be used even when historical claims fail.
 // Keep them in memory only for the exact route object and prepared data.
 const evidence={kind:mismatches.length?'recomputed':'matched',mismatches,actions:guide.cursor()};
 const frozenTrace=researchTrace.map(t=>Object.freeze({...t,added:Object.freeze(t.added),closed:Object.freeze(t.closed),reopened:Object.freeze(t.reopened)}));
 replayEvidence.set(evidence,{route,data,routeHash:route.routeHash,researchTrace:frozenTrace,finalActive,finalDisabled,conditional});
 return Object.freeze(evidence);
}
export function buildRegisteredCoverage(pack,audits=new Map(),data){
 const byResearch=new Map();
 for(const route of pack?.routes||[]){
  const audit=audits.get(route.candidateId),actual=replayEvidence.get(audit);
  if(!actual||actual.route!==route||actual.data!==data||actual.routeHash!==route.routeHash)continue;
  const first=new Map(),activeAtEnd=new Set(actual.finalActive);
  for(const t of actual.researchTrace)for(const id of t.added)if(!first.has(id))first.set(id,t.index+1);
  for(const [id,step] of first){
   const rows=byResearch.get(id)||[];
   rows.push({candidateId:route.candidateId,profileId:route.profileId,name:route.name,step,totalSteps:route.steps.length,activeAtEnd:activeAtEnd.has(id),allowedDifficulties:route.allowedDifficulties,proof:audit.kind});
   byResearch.set(id,rows);
  }
 }
 for(const rows of byResearch.values())rows.sort((a,b)=>a.step-b.step||Number(b.activeAtEnd)-Number(a.activeAtEnd)||a.totalSteps-b.totalSteps||a.candidateId.localeCompare(b.candidateId,'en'));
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
