import {projectCandidateGrowthLimit} from './score-growth-12.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {sameRouteStatVector} from './origin-route-tiebreak.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
const sha=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x))))].map(n=>n.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const key=x=>JSON.stringify([x.id,x.target,x.sourceCandidate,x.removedStepIndex]);
const fail=message=>{throw Error(message)};
export async function validatePruningEvidence(report,DATA,PRUNING,DEPENDENCIES,ITERATIVE){
 if(!report?.sourceHash||report.sourceVersion!=='v.o2'||!Array.isArray(report.records))fail('출생 원장 검증 정보 없음');
 if(![PRUNING,DEPENDENCIES,ITERATIVE].every(x=>Array.isArray(x?.findings)))fail('훈련 생략 감사 형식 오류');
 if(PRUNING.findings.some(x=>!['origin','chort'].includes(x.target))||new Set(PRUNING.findings.map(key)).size!==PRUNING.findings.length)fail('훈련 생략 원본 중복 또는 분류 오류');
 if(new Set(DEPENDENCIES.findings.map(key)).size!==DEPENDENCIES.findings.length)fail('연구·재료 증거 중복');
 if(!Array.isArray(ITERATIVE.third)||ITERATIVE.third.length)fail('3단계 이상 증거는 별도 검증 필요');
 // Project the original ceiling only for the actual referenced archived candidates.
 // Do not mutate the signed candidate objects used by the comparison.
 const wanted=new Map();
 for(const x of PRUNING.findings){if(!wanted.has(x.id))wanted.set(x.id,new Set());wanted.get(x.id).add(x.sourceCandidate);}
 const REPORT={...report,records:report.records.filter(r=>wanted.has(r.profileId)).map(r=>({...r,candidates:r.candidates.filter(c=>wanted.get(r.profileId).has(c.id)).map(c=>({...c,growth:projectCandidateGrowthLimit(r,c,DATA)}))}))};
  if(PRUNING?.kind!=='soldier-route-pruning-proof-v1'||PRUNING.sourceHash!==REPORT.sourceHash||
    PRUNING.sourceVersion!==REPORT.sourceVersion||
    PRUNING.stats.valid!==PRUNING.findings.length)
    throw Error('훈련 생략 감사 파일이 현재 원본 연구 기록과 불일치');
  for(const claim of PRUNING.findings){
    const record=REPORT.records.find(r=>r.profileId===claim.id);
    const source=record?.candidates.find(c=>c.id===claim.sourceCandidate);
    const at=claim.removedStepIndex;
    if(!source||!Number.isInteger(at)||source.steps[at]?.type!=='transform'||
      source.steps[at].transform!==claim.removed||
      (claim.target==='chort')!==(source.finalSoldierType==='STR_SOLDIER_CHORT'))
      throw Error('훈련 생략 감사의 출발 후보가 원본과 다름');
    const steps=source.steps.filter((_,i)=>i!==at);
    const transforms=steps.filter(s=>s.type==='transform').map(s=>s.transform);
    const reduced={...source,steps,transforms};
    reduced.growth=projectCandidateGrowthLimit(record,reduced,DATA);
    if(JSON.stringify(transforms)!==JSON.stringify(claim.proposedTransforms)||
      JSON.stringify(source.transforms)!==JSON.stringify(claim.priorTransforms)||
      reduced.growth.finalSoldierType!==source.finalSoldierType||
      reduced.growth.total!==claim.originalGrowth||!sameRouteStatVector(reduced,source))
      throw Error('훈련 생략 후 12종 성장 상한 또는 최종 병종이 바뀜');
  }
  if(DEPENDENCIES?.kind!=='soldier-route-dependency-pruning-v1'||
    DEPENDENCIES.sourceHash!==REPORT.sourceHash||
    DEPENDENCIES.sourceVersion!==REPORT.sourceVersion||
    DEPENDENCIES.priorAuditHash!==await sha(PRUNING)||
    DEPENDENCIES.stats.claims!==PRUNING.findings.length||
    DEPENDENCIES.findings.length!==PRUNING.findings.length)
    throw Error('연구·재료 단축 검증이 최신 훈련 생략 자료와 불일치');
  const stepResearchId=s=>s?.type==='research'||s?.type==='repeatResearch'?s.id:
    ['eventResearch','missionResearch','freeResearch'].includes(s?.type)?s.research:null;
  for(const proof of DEPENDENCIES.findings){
    const original=PRUNING.findings.find(x=>x.id===proof.id&&x.target===proof.target&&
      x.sourceCandidate===proof.sourceCandidate&&x.removedStepIndex===proof.removedStepIndex);
    const record=REPORT.records.find(r=>r.profileId===proof.id);
    const source=record?.candidates.find(c=>c.id===proof.sourceCandidate);
    const indices=proof.removedIndices;
    if(!original||!source||original.removed!==proof.removed||
      !Array.isArray(indices)||!indices.includes(proof.removedStepIndex)||
      JSON.stringify(indices)!==JSON.stringify([...new Set(indices)].sort((a,b)=>a-b))||
      indices.some(i=>!Number.isInteger(i)||i<0||i>=source.steps.length))
      throw Error('연구·재료 단축 경로의 원본 단계 무결성 오류');
    const dropped=indices.filter(i=>i!==proof.removedStepIndex);
    const removedResearch=dropped.filter(i=>stepResearchId(source.steps[i]));
    const removedInputs=dropped.filter(i=>source.steps[i].type==='externalInputs');
    if(JSON.stringify(removedResearch)!==JSON.stringify(proof.removedResearch.map(x=>x.stepIndex))||
      JSON.stringify(removedInputs)!==JSON.stringify(proof.removedInputs.map(x=>x.stepIndex))||
      proof.removedResearch.some(x=>x.id!==stepResearchId(source.steps[x.stepIndex]))||
      proof.removedInputs.some(x=>JSON.stringify(x.items)!==
        JSON.stringify(source.steps[x.stepIndex].items||{})))
      throw Error('연구·재료 생략 항목과 원본의 종류·수량이 불일치');
    const steps=source.steps.filter((_,i)=>!indices.includes(i));
    const transforms=steps.filter(s=>s.type==='transform').map(s=>s.transform);
    const proposed={...source,steps,transforms};
    proposed.growth=projectCandidateGrowthLimit(record,proposed,DATA);
    if(await sha(source.steps)!==proof.originalStepsHash||
      await sha(steps)!==proof.reducedStepsHash||
      !sameRouteStatVector(proposed,source)||
      proposed.growth.finalSoldierType!==source.finalSoldierType||
      proposed.growth.total!==proof.conditionalCeiling||
      proof.remainingTransforms!==transforms.length)
      throw Error('연구·재료 생략 이후 출생처 최종 성장상한·해시 불일치');
  }
  if(DEPENDENCIES.stats.withResearchRemoved!==
    DEPENDENCIES.findings.filter(x=>x.removedResearch.length).length||
    DEPENDENCIES.stats.withInputAssumptionsRemoved!==
    DEPENDENCIES.findings.filter(x=>x.removedInputs.length).length)
    throw Error('연구·재료 단축 집계 오류');
  if(ITERATIVE?.kind!=='soldier-route-iterative-pruning-v1'||
    ITERATIVE.sourceHash!==REPORT.sourceHash||
    ITERATIVE.sourceVersion!==REPORT.sourceVersion||
    ITERATIVE.priorAuditHash!==await sha(DEPENDENCIES)||
    ITERATIVE.stats.priorClaims!==DEPENDENCIES.findings.length||
    ITERATIVE.stats.secondTransformValidated!==ITERATIVE.findings.length||
    ITERATIVE.stats.thirdTransformValidated!==ITERATIVE.third.length)
    throw Error('추가 2단계 훈련 생략 감사가 최신 원본과 불일치');
  for(const proof of ITERATIVE.findings){
    const record=REPORT.records.find(r=>r.profileId===proof.profileId);
    const source=record?.candidates.find(c=>c.id===proof.sourceCandidate);
    const first=DEPENDENCIES.findings.find(x=>x.id===proof.profileId&&
      x.sourceCandidate===proof.sourceCandidate&&x.target===proof.target&&
      x.removedStepIndex===proof.firstTransformIndex);
    const indices=proof.removedIndices;
    if(!source||!first||first.removed!==proof.firstTransform||
      !Array.isArray(indices)||!indices.includes(proof.secondTransformIndex)||
      source.steps[proof.secondTransformIndex]?.type!=='transform'||
      source.steps[proof.secondTransformIndex].transform!==proof.secondTransform||
      JSON.stringify(indices)!==JSON.stringify([...new Set(indices)].sort((a,b)=>a-b))||
      !first.removedIndices.every(i=>indices.includes(i))||
      indices.some(i=>!Number.isInteger(i)||i<0||i>=source.steps.length)||
      proof.certifiedMaximum!==false)
      throw Error('추가 훈련 생략의 출발 후보 또는 단계 인덱스 무결성 오류');
    const extra=indices.filter(i=>!first.removedIndices.includes(i));
    const research=extra.filter(i=>stepResearchId(source.steps[i]));
    const inputs=extra.filter(i=>source.steps[i].type==='externalInputs');
    if(JSON.stringify(extra)!==JSON.stringify(proof.newRemovedIndices)||
      JSON.stringify(research)!==JSON.stringify(proof.newResearch.map(x=>x.index))||
      JSON.stringify(inputs)!==JSON.stringify(proof.newInputs.map(x=>x.index))||
      proof.newResearch.some(x=>x.researchId!==stepResearchId(source.steps[x.index]))||
      proof.newInputs.some(x=>JSON.stringify(x.items)!==
        JSON.stringify(source.steps[x.index].items||{})))
      throw Error('연속 훈련 생략의 연구·자원 단계 기록이 원본과 불일치');
    const steps=source.steps.filter((_,i)=>!indices.includes(i));
    const transforms=steps.filter(s=>s.type==='transform').map(s=>s.transform);
    const proposed={...source,steps,transforms};
    proposed.growth=projectCandidateGrowthLimit(record,proposed,DATA);
    if(await sha(source.steps)!==proof.originalStepsHash||
      await sha(steps)!==proof.reducedStepsHash||
      JSON.stringify(transforms)!==JSON.stringify(proof.remainingTransforms)||
      !sameRouteStatVector(proposed,source)||
      proposed.growth.finalSoldierType!==source.finalSoldierType||
      proposed.growth.total!==proof.conditionalCeiling)
      throw Error('연속 훈련 생략의 12종 상한·최종 병종·해시 불일치');
  }
  if(ITERATIVE.stats.withNewResearchRemoved!==
    ITERATIVE.findings.filter(x=>x.newResearch.length).length||
    ITERATIVE.stats.withNewInputRemoved!==
    ITERATIVE.findings.filter(x=>x.newInputs.length).length)
    throw Error('연속 훈련 생략 감사 집계 오류');
 // Validate the displayed fund/base-function assumptions too, not only item counts.
 const sourceFor=(id,candidate)=>REPORT.records.find(r=>r.profileId===id)?.candidates.find(c=>c.id===candidate);
 const inputMatches=(step,x)=>step?.type==='externalInputs'&&x.type==='externalInputs'&&same(step.items||{},x.items||{})&&Number(step.funds||0)===Number(x.funds||0)&&same(step.functions||[],x.functions||[])&&String(step.reason||'')===String(x.reason||'');
 for(const p of DEPENDENCIES.findings){
  const c=sourceFor(p.id,p.sourceCandidate);
  if(p.certifiedMaximum!==false||p.removedResearch.some(x=>c.steps[x.stepIndex].type!==x.type)||p.removedInputs.some(x=>!inputMatches(c.steps[x.stepIndex],x))||p.removedOther?.length||p.removedIndices.length!==1+p.removedResearch.length+p.removedInputs.length)fail('연구·재료 생략 상세 가정 불일치');
 }
 for(const p of ITERATIVE.findings){
  const c=sourceFor(p.profileId,p.sourceCandidate);
  if(p.newResearch.some(x=>c.steps[x.index].type!==x.type)||p.newInputs.some(x=>!inputMatches(c.steps[x.index],x))||p.newRemovedIndices.length!==1+p.newResearch.length+p.newInputs.length)fail('연속 훈련 생략 상세 가정 불일치');
 }
 return {claims:PRUNING.findings.map(claim=>({claim,source:sourceFor(claim.id,claim.sourceCandidate),dependency:DEPENDENCIES.findings.find(x=>key(x)===key(claim)),iterative:ITERATIVE.findings.filter(x=>x.profileId===claim.id&&x.target===claim.target&&x.sourceCandidate===claim.sourceCandidate&&x.firstTransformIndex===claim.removedStepIndex)})),stats:{single:PRUNING.findings.length,research:DEPENDENCIES.stats.withResearchRemoved,inputs:DEPENDENCIES.stats.withInputAssumptionsRemoved,double:ITERATIVE.findings.length,triple:ITERATIVE.third.length}};
}
function add(parent,tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);parent.append(e);return e;}
const fmt=n=>Number(n).toLocaleString('ko-KR');
export function renderPruningEvidence(host,evidence,{modern,catalog,rows}){
 const profile=new Map(modern.profiles.map(x=>[x.id,x]));
 const names={...(catalog.names||{})};
 for(const x of [...modern.soldiers,...modern.transformations,...modern.bonuses])names[x.id]=x.koName||x.enName||x.id;
 const name=id=>names[id]||id;
 const fragment=document.createDocumentFragment();
 const stats=evidence.stats,summary=add(fragment,'p','훈련 1회 생략 '+stats.single+'건 · 연구·지급 추가 생략 '+stats.research+'건 · 외부 자원 가정 생략 '+stats.inputs+'건 · 2개 훈련 동시 생략 '+stats.double+'건 · 3개 동시 생략 검증 '+stats.triple+'건');
 summary.id='routePruningScope';
 for(const [k,v] of Object.entries(stats))summary.dataset[k]=String(v);
 add(fragment,'p','과거 시간순 재생 기록이며 현재 원본 지문, 단계 및 12종 조건부 성장 상한을 재검증했습니다. 현재 엔진 전체 재생, 실제 자원 절감액, 게임 실행 및 전역 최적성은 미인증입니다.');
 const keys=new Set(rows.filter(r=>r.originWitness).map(r=>r.key));
 const groups=new Map();
 for(const entry of evidence.claims){const x=entry.claim,k=x.target+'|'+x.id;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(entry);}
 for(const entries of groups.values()){
  const first=entries[0].claim,group=add(fragment,'details');group.dataset.pruningOrigin=first.id;group.dataset.pruningTarget=first.target;
  add(group,'summary',(profile.get(first.id)?.sourceKoName||first.id)+' · '+(first.target==='chort'?'코르트 별도 종결 경로':'일반 출생 경로')+' · '+entries.length+'건');
  const list=add(group,'ol');
  for(const {claim:x,source,dependency:d,iterative} of entries){
   const li=add(list,'li');li.dataset.pruningProof='true';li.dataset.sourceCandidate=x.sourceCandidate;li.dataset.pruningTarget=x.target;
   add(li,'strong','생략: '+name(x.removed)+' · 시술 '+x.priorTransforms.length+' → '+x.proposedTransforms.length+'단계 · 조건부 상한 '+fmt(x.originalGrowth));
   add(li,'p','남긴 훈련: '+(x.proposedTransforms.map(name).join(' → ')||'없음'));
   const v=add(li,'details');add(v,'summary','같은 최종 병종 및 12종 상한 확인');add(v,'p',name(source.finalSoldierType)+' · '+Object.entries(source.growth.stats).map(([k,n])=>k+' '+fmt(n)).join(' / '));
   const dep=add(li,'div');dep.dataset.dependencyProof='true';dep.dataset.researchRemoved=String(d.removedResearch.length);dep.dataset.inputRemoved=String(d.removedInputs.length);
   add(dep,'p','연구·지급 '+d.removedResearch.length+'건 및 외부 확보 가정 '+d.removedInputs.length+'건 추가 생략');
   if(d.removedResearch.length)add(dep,'p',d.removedResearch.map(r=>name(r.id)+' ('+r.type+')').join(' · '));
   const inputText=arr=>arr.flatMap(r=>[...Object.entries(r.items||{}).map(([id,n])=>name(id)+' ×'+fmt(n)),...(r.funds?['자금 '+fmt(r.funds)]:[]),...(r.functions||[]).map(id=>'기지 기능 '+name(id))]).join(' · ');
   if(d.removedInputs.length)add(dep,'p','외부 확보 가정: '+(inputText(d.removedInputs)||'수치 없음'));
   for(const p of iterative){
    const more=add(li,'details');more.dataset.iterativeProof='true';
    add(more,'summary','2개 훈련을 함께 생략: '+name(p.firstTransform)+' + '+name(p.secondTransform));
    add(more,'p','원래 시술 '+(p.remainingTransforms.length+2)+' → '+p.remainingTransforms.length+'단계 · 조건부 상한 '+fmt(p.conditionalCeiling));
    add(more,'p','남긴 훈련: '+(p.remainingTransforms.map(name).join(' → ')||'없음'));
    add(more,'p','추가 연구·지급 '+p.newResearch.length+'건'+(p.newResearch.length?' · '+p.newResearch.map(r=>name(r.researchId)).join(' · '):'')+' · 외부 확보 가정 '+p.newInputs.length+'건'+(p.newInputs.length?' · '+inputText(p.newInputs):''));
   }
   const routeKey='origin-archive:'+x.id+':'+x.sourceCandidate;
   if(!keys.has(routeKey))fail('생략 증거의 원본 비교표 행 미연결: '+routeKey);
   const link=add(li,'a','생략 전 원본 후보 · 현재 시간순 경로 확인');
   const params=new URLSearchParams({routeStatus:'all',q:routeKey,origin:x.id,careerClass:x.target==='chort'?'chort':'ordinary'});
   link.href='?'+params+'#originMaxima';link.dataset.pruningSource=routeKey;
  }
 }
 host.replaceChildren(fragment);
}
export async function loadPruningEvidence(panel,context){
 const host=panel.querySelector('#routePruningEvidenceContent');
 host.textContent='훈련 생략 감사 원본 검증 중…';
 try{
  const kinds=['pruning','dependency','iterative'];
  const audits=await Promise.all(kinds.map(async kind=>{const url=new URL('../../data/soldier-route-'+kind+'-audit.json',import.meta.url),res=await fetch(url);if(!res.ok)fail('감사 HTTP '+res.status);return res.json()}));
  const evidence=await validatePruningEvidence(context.report,context.modern,...audits);
  renderPruningEvidence(host,evidence,context);panel.dataset.pruningStatus='validated';
  return evidence.stats;
 }catch(e){host.textContent='훈련 생략 근거 표시 중단: '+e.message;panel.dataset.pruningStatus='rejected';return null;}
}
