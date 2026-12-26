import {loadRuntime,yieldToBrowser} from '../../db-runtime.js?v=xpz-c-whole-candidate-54-10';
import {loadBranchSoldierResults} from '../../branch-soldier-catalog.js?v=20261128-economy-codec-108';
import {mountRouteTable} from '../../branch-soldier-atlas-career.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {inflateArchivedGzip} from './origin-gzip-compat.js?v=20261105-legacy-gzip-1';
import {readCareerArchive,decodeCareerBytes} from './normalized-career-archive.js';
import {openCareerTransport} from './normalized-career-browser-transport.js?v=xpz-c-whole-candidate-54-10';
import {mountTerminalCareerDetails} from './terminal-career-details.js?v=xpz-c-whole-candidate-54-10';
import {projectCandidateStats} from './score-12.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {auditOriginCampaignContext} from './origin-campaign-context.js';
import {projectCandidateGrowthLimit} from './score-growth-12.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {statKeys} from '../../branch-soldier-atlas-career-core.js?v=xpz-c-whole-candidate-54-10';
const $=id=>document.getElementById(id);
const vector=s=>statKeys.every(k=>Number.isFinite(s?.[k]))?statKeys.map(k=>s[k]):null;
const hashBytes=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
const hashJSON=x=>hashBytes(new TextEncoder().encode(JSON.stringify(x)));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function baseRow(profile){
 return {origin:profile.id,body:profile.soldierType,branch:null,order:[],traits:null,rank:null,medals:null,difficulties:[],current:null,cap:null,certified:false,complete:false};
}
// Existing signed acquisition/career archive, not an extra table or a new search.
export async function loadOriginRows(modern,catalog,{report:providedReport=null,evidenceOnly=false}={}){
 let sourceVerified=false,archiveIntegrityVerified=false,pruningSource=null,archiveCandidateCount=0,archiveStatVerified=0;
 const unresolvedByOrigin=new Map();
 const errors=[],rows=evidenceOnly?[]:modern.profiles.map(p=>({...baseRow(p),id:'birth:'+p.id,key:'birth:'+p.id,birthOnly:true,current:vector(p.effectiveStats?.min),cap:vector(p.effectiveStats?.max)}));
 try{
  let report=providedReport;
  if(report===null){
   const res=await fetch('../../data/soldier-origin-candidates.json');
   if(!res.ok)throw Error('HTTP '+res.status);
   report=await res.json();
  }
  if(report?.format==='xpz-origin-report-gzip-v2'){
   if(report.compression!=='gzip'||report.encoding!=='base64'||typeof report.payload!=='string')throw Error('출생 원장 압축 형식 불일치');
   const zipped=Uint8Array.from(atob(report.payload),s=>s.charCodeAt(0)),bytes=await inflateArchivedGzip(zipped);
   if(bytes.byteLength!==report.byteLength||await hashBytes(bytes)!==report.sha256)throw Error('출생 원장 압축 지문 불일치');
   report=JSON.parse(new TextDecoder().decode(bytes));
  }
  if(report?.kind!=='origin-provisional-witnesses'||report.sourceVersion!=='v.o2'||catalog.sourceVersion!=='v.o2'||!same(report.sourceHashes,modern.meta.source.rules)||!same(catalog.sourceHashes,modern.meta.source.rules)||!Array.isArray(report.records))throw Error('출생 원장 버전 불일치');
  const profiles=new Map(modern.profiles.map(p=>[p.id,p]));
  if(new Set(report.records.map(r=>r.profileId)).size!==report.records.length||report.records.some(r=>!profiles.has(r.profileId)||r.sourceProof?.id!==r.profileId))throw Error('출생처 원본 연결 불일치');
  const originSources=report.records.map(r=>r.sourceProof).sort((a,b)=>a.id.localeCompare(b.id,'en'));
  if(await hashJSON({rules:modern.meta.source.rules,profiles:modern.profiles,soldiers:modern.soldiers,bonuses:modern.bonuses,transforms:modern.transformations,research:modern.researchRules,missionResearch:modern.missionResearchSources||{},itemIds:catalog.itemIds,originSources})!==report.sourceHash)throw Error('출생 원장과 현재 원본 지문 불일치');
  // The same origin evidence is mandatory for recruit steps in every ledger.
  modern.originRows=originSources;modern.sourceItemIds=new Set(catalog.itemIds);sourceVerified=true;
  if(evidenceOnly)return {rows,errors,sourceVerified};
  // Archived candidate hints are untrusted until their signed payload and
  // independently derived campaign constraints agree. The source proof hash
  // alone does not cover the candidate list.
  let auditSlice=performance.now();
  for(const record of report.records){
   for(const [c,accepted] of [...(record.candidates||[]).map(c=>[c,true]),...(record.rejectedCandidates||[]).map(c=>[c,false])]){
    if(typeof document!=='undefined'&&performance.now()-auditSlice>=12){await yieldToBrowser();auditSlice=performance.now();}
    if(c.resultHash!==await hashJSON({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices}))throw Error('등록 후보 결과 지문 불일치: '+c.id);
    const context=auditOriginCampaignContext(c.steps,modern);
    if(!same(context,c.campaignContext)||(context.kind==='compatible')!==accepted)throw Error('캠페인 난이도 공동 조건의 감사 근거 불일치: '+c.id);
   }
  }
  // Candidate hash and context verification alone cannot admit numeric claims.
  const seen=new Set(),bodyIds=new Set(modern.soldiers.map(s=>s.id));let rejected=0,sliceStarted=performance.now();
  for(const record of report.records){
   const profile=profiles.get(record.profileId),growthByOrder=new Map();
   if(!(record.candidates||[]).length&&(record.unresolved!=null||record.bottleneckHash!=null||record.researchBottlenecks?.length)){
    const gates=record.researchBottlenecks;
    if(!Array.isArray(gates)||!gates.length||gates.some(g=>typeof g?.id!=='string'||!g.id||typeof g.kind!=='string'||!g.kind||typeof g.reason!=='string'||!g.reason))throw Error('미확보 출생처 병목 근거 누락: '+record.profileId);
    if(record.bottleneckHash!==await hashJSON({profileId:record.profileId,unresolved:record.unresolved,gates}))throw Error('미확보 출생처 병목 지문 불일치: '+record.profileId);
    unresolvedByOrigin.set(record.profileId,{unresolved:record.unresolved||null,gates,bottleneckHash:record.bottleneckHash});
   }
   for(const candidate of record.candidates||[]){
    archiveCandidateCount++;
    // Do not monopolize the UI thread while reconstructing archive hints.
    if(typeof document!=='undefined'&&performance.now()-sliceStarted>=12){await yieldToBrowser();sliceStarted=performance.now();}
    const id=candidate.id,key='origin-archive:'+profile.id+':'+id;
    if(typeof id!=='string'||seen.has(key)||candidate.profileId!==profile.id||candidate.certifiedMaximum||!candidate.startsWithNoResearch||!candidate.researchSequenceComplete||!Array.isArray(candidate.steps)||typeof candidate.resultHash!=='string'||!bodyIds.has(candidate.finalSoldierType)){rejected++;continue;}
    seen.add(key);
    const order=candidate.steps.filter(s=>s.type==='transform'&&s.soldier==='origin').map(s=>s.transform);
    if(!same(order,candidate.transforms)){rejected++;continue;}
    let current=null,cap=null;
    // Archived vectors are only sorting hints; the visible row is reprojected
    // from the current full forward replay, never from these old values.
    try{current=vector(projectCandidateStats(record,candidate,modern).stats);if(!current)throw Error("12종 벡터 형식 불일치");archiveStatVerified++;}
    catch(e){throw Error("12종 능력치 원장 재구성 불일치: "+candidate.id+" · "+e.message);}
    // The growth envelope is a function of this profile and the exact
    // transformation sequence, not of the alternative research history.
    // Keep the per-candidate signed current-stat check above unchanged.
    const allTransforms=candidate.steps.filter(s=>s.type==='transform').map(s=>s.transform);
    if(same(allTransforms,candidate.transforms)){
     const key=JSON.stringify(allTransforms);
     if(!growthByOrder.has(key)){
      let hint=null;try{const g=projectCandidateGrowthLimit(record,candidate,modern);if(g.kind==='conditional-upper-envelope')hint=vector(g.stats);}catch{}
      growthByOrder.set(key,hint);
     }
     cap=growthByOrder.get(key)?.slice()||null;
    }
    rows.push({...baseRow(profile),id,key,body:candidate.finalSoldierType,source:'originArchive',order,current,cap,hash:candidate.resultHash,
     difficulties:candidate.campaignContext?.allowedDifficulties||[],
     originWitness:candidate});
   }
  }
  if(rejected)errors.push('출생 원장 형식 불일치 '+rejected+'건');
  if(!errors.length&&archiveCandidateCount===archiveStatVerified)archiveIntegrityVerified=true;
  if(!errors.length)pruningSource={sourceHash:report.sourceHash,sourceVersion:report.sourceVersion,records:report.records.map(r=>({profileId:r.profileId,candidates:r.candidates||[]}))};
 }catch(e){errors.push('기존 출생·육성 원장 연결 실패: '+e.message);}
 return {rows,errors,sourceVerified,archiveIntegrityVerified,pruningSource,archiveCandidateCount,archiveStatVerified,unresolvedByOrigin};
}
async function init(){
 try{
 $('originMaxima').dataset.validation='loading';
 const source=Promise.all([
  loadRuntime('../../data/soldiers-modern-index.json'),
  fetch('../../data/soldier-source-catalog.json').then(r=>{if(!r.ok)throw Error('출생 원본 HTTP '+r.status);return r.json()})
 ]);
 // Archive validation/projection and the registry download are independent.
 const [registry,{modern,catalog,archive}]=await Promise.all([
  loadBranchSoldierResults(),
  source.then(async([modern,catalog])=>({modern,catalog,archive:await loadOriginRows(modern,catalog)}))
 ]);
 $('originMaxima').classList.add('route-table-active');
 const params=new URLSearchParams(location.search);
  $('search').value=params.get('q')||params.get('populationRoute')||'';
 $('catalogStatus').textContent='기존 출생·육성 원장 연결 중…';
 // The shared origin source identity is required by every replay, not just
 // the optional archive. Never mount a comparison from incompatible sources.
 const sourceErrors=[];
 if(modern.meta?.mod?.version!=='v.o2')sourceErrors.push('병종 원본 버전 불일치');
 if(catalog.sourceVersion!=='v.o2'||!same(catalog.sourceHashes,modern.meta?.source?.rules))sourceErrors.push('획득 원본 버전 또는 지문 불일치');
 if(!modern.meta?.source?.metadataSha256||registry.sourceMetadataSha256!==modern.meta.source.metadataSha256)sourceErrors.push('공통 원장 지문 불일치');
 if(!archive.sourceVerified||!archive.archiveIntegrityVerified)sourceErrors.push(...(archive.errors.length?archive.errors:['출생 원장 원본 검증 실패']));
 if(sourceErrors.length){
  $('originMaxima').dataset.validation='rejected';
  $('catalogStatus').textContent='원본 검증 실패 · 표시 중단: '+sourceErrors.join(' / ');
  $('terminalResearchProgress').textContent='원본 지문 검증 실패: 상세 원장 표시 차단';
  $('routePruningEvidence').dataset.pruningStatus='rejected';$('routePruningEvidenceContent').textContent='출생 원본 검증 실패: 근거 표시 차단';
  $('chortArchiveReference').dataset.chortArchiveStatus='rejected';$('chortArchiveReference').querySelector('[data-chort-archive-content]').textContent='출생 원본 검증 실패: 코르트 등록 경로 표시 차단';
  $('originScoreReference').dataset.originScoreStatus='rejected';$('originScoreReference').querySelector('[data-origin-score-content]').textContent='원본 지문 검증 실패: 출생·등록 수치 표시 차단';
  $('educationReference').dataset.educationReferenceStatus='rejected';$('educationReference').querySelector('[data-education-reference-content]').textContent='원본 지문 검증 실패: 교육 근거 표시 차단';
  $('historicalOriginReference').dataset.originReferenceStatus='rejected';$('historicalOriginReference').querySelector('[data-origin-reference-content]').textContent='원본 지문 검증 실패: 과거 등록 근거 표시 차단';
  $('historicalBodyMaxima').dataset.bodyReferenceStatus='rejected';$('historicalBodyMaxima').querySelector('[data-historical-body-content]').textContent='원본 지문 검증 실패: 과거 등록 수치 표시 차단';
  $('registeredResourceReader').dataset.resourceReaderStatus='rejected';$('registeredResourceReader').textContent='원본 지문 검증 실패: 등록 자원 원장 표시 차단';
  return;
 }
 $('originMaxima').dataset.archiveCandidateCount=String(archive.archiveCandidateCount);
 $('originMaxima').dataset.archiveStatVerified=String(archive.archiveStatVerified);
 $('originMaxima').dataset.validation=archive.errors.length?'partial':'validated';
 // Preserve origin-source validation before mounting. The larger normalized
 // career archive is optional evidence, loaded by the first actual replay.
 const loadNormalized=async()=>{
  const chunks=await openCareerTransport('../../data/soldier-career-normalized-v1',{inflate:inflateArchivedGzip});
  if(!chunks)return null;
  const pack=await readCareerArchive(decodeCareerBytes(chunks),{sections:['rows','carryover']});
  return pack.schema==='ATLAS_CAREER_NORMALIZED_V2'&&pack.sourceMetadataSha256===modern.meta.source.metadataSha256&&same(pack.sourceHashes,modern.meta.source.rules)?pack:null;
 };
 if($('originMaxima').dataset.validation==='validated'){
  if(!mountTerminalCareerDetails({host:$('terminalResearchProgress'),modern,catalog,registry}))$('terminalResearchProgress').textContent='기존 상세 원장 자료 미연결';
 }else $('terminalResearchProgress').textContent='원본 지문 검증 실패: 상세 원장 표시 차단';
 const proofPanel=$('routePruningEvidence');let proofPromise=null,focusGeneration=0;
 const loadProof=()=>{
  if(proofPromise)return proofPromise;
  if(!proofPanel.open||proofPanel.dataset.pruningStatus!=='idle')return Promise.resolve();
  proofPanel.dataset.pruningStatus='loading';
  proofPromise=(async()=>{try{const m=await import('./route-pruning-evidence.js?v=xpz-c-whole-candidate-54-10-b35-effective1');await m.loadPruningEvidence(proofPanel,{modern,catalog,report:archive.pruningSource,rows:archive.rows});}catch(error){proofPanel.dataset.pruningStatus='rejected';$('routePruningEvidenceContent').textContent='훈련 생략 근거 표시 중단: '+error.message;}})();
  return proofPromise;
 };
 async function openPruningEvidence({origin,target,candidate=''}){
  const profile=modern.profiles.find(p=>p.id===origin);
  if(!profile||!['origin','chort'].includes(target))return;
  const generation=++focusGeneration;proofPanel.open=true;await loadProof();if(generation!==focusGeneration||proofPanel.dataset.pruningStatus!=='validated')return;
  const host=$('routePruningEvidenceContent'),groups=[...host.querySelectorAll('details[data-pruning-origin]')];
  const selected=groups.find(g=>g.dataset.pruningOrigin===origin&&g.dataset.pruningTarget===target);
  for(const g of groups)g.open=g===selected;
  let count=0;
  for(const li of host.querySelectorAll('[data-pruning-proof]')){
   const match=!!selected&&selected.contains(li)&&(!candidate||li.dataset.sourceCandidate===candidate);
   if(match){li.dataset.pruningMatch='true';count++;}else delete li.dataset.pruningMatch;
  }
  let focus=host.querySelector('[data-pruning-focus]');if(!focus){focus=document.createElement('p');focus.dataset.pruningFocus='true';focus.tabIndex=-1;host.prepend(focus);}
  focus.dataset.origin=origin;focus.dataset.target=target;focus.dataset.candidate=candidate;focus.dataset.matches=String(count);
  focus.textContent=(profile.sourceKoName||origin)+' · '+(target==='chort'?'코르트 별도 경로':'일반 출생 경로')+(candidate?' · 등록 후보 '+candidate:'')+' · '+(count?'해당 생략 근거 '+count+'건':'해당 범위에 등록 생략 근거 없음 (불가능 판정 아님)');
  focus.focus({preventScroll:true});focus.scrollIntoView({block:'nearest'});
 }
 if($('originMaxima').dataset.validation==='validated'&&archive.pruningSource){
  proofPanel.addEventListener('toggle',loadProof);
  if(location.hash==='#routePruningEvidence'){proofPanel.open=true;void openPruningEvidence({origin:params.get('pruningOrigin'),target:params.get('pruningTarget')});}
  void loadProof();
 }else{proofPanel.dataset.pruningStatus='rejected';$('routePruningEvidenceContent').textContent='출생 원본 검증 실패: 근거 표시 차단';}
 const table=mountRouteTable({modern,catalog,registry,isActive:()=>true,group:()=> 'routes',legacyRows:()=>archive.rows,initialErrors:archive.errors,loadNormalized,openPruningEvidence});
 // Historical body maxima use the same source-bound exploration cache as the live table,
 // but are explicitly not current replay projections. Load the reader only on demand.
 const historical=$('historicalBodyMaxima');
 const loadHistorical=async()=>{
  if(!historical.open||historical.dataset.bodyReferenceStatus!=='idle')return;
  historical.dataset.bodyReferenceStatus='loading';
  try{const m=await import('./body-maxima-reference.js?v=xpz-c-whole-candidate-54-10-body1');await m.mountHistoricalBodyMaxima(historical,{modern,registry,catalog});}
  catch(error){historical.dataset.bodyReferenceStatus='rejected';historical.querySelector('[data-historical-body-content]').textContent='과거 등록 수치 표시 중단: '+error.message;}
 };
 historical.addEventListener('toggle',loadHistorical);
 if(location.hash==='#historicalBodyMaxima'||params.get('scope')==='reference'&&params.get('group')==='body')historical.open=true;
 void loadHistorical();
 const chortReference=$('chortArchiveReference');
 const loadChortReference=async()=>{
  if(!chortReference.open||chortReference.dataset.chortArchiveStatus!=='idle')return;
  chortReference.dataset.chortArchiveStatus='loading';
  try{const m=await import('./chort-archive-reference.js?v=xpz-c-whole-candidate-54-10-b35-effective1');m.mountChortArchiveReference(chortReference,{modern,catalog,registry,archive,initialOrigin:params.get('origin'),initialCandidate:params.get('q'),openPruningEvidence});}
  catch(error){chortReference.dataset.chortArchiveStatus='rejected';chortReference.querySelector('[data-chort-archive-content]').textContent='코르트 등록 원장 표시 중단: '+error.message;}
 };
 chortReference.addEventListener('toggle',loadChortReference);
 if(location.hash==='#chortArchiveReference')chortReference.open=true;
 void loadChortReference();
 const scoreReference=$('originScoreReference');
 const loadScoreReference=async()=>{
  if(!scoreReference.open||scoreReference.dataset.originScoreStatus!=='idle')return;
  scoreReference.dataset.originScoreStatus='loading';
  try{const m=await import('./origin-score-reference.js?v=xpz-c-whole-candidate-54-10-b35-effective1');m.mountOriginScoreReference(scoreReference,{modern,catalog,registry,archive,initialOrigin:$('origin').value||params.get('origin')});}
  catch(error){scoreReference.dataset.originScoreStatus='rejected';scoreReference.querySelector('[data-origin-score-content]').textContent='출생 점수 표시 중단: '+error.message;}
 };
 scoreReference.addEventListener('toggle',loadScoreReference);
 if(location.hash==='#originScoreReference')scoreReference.open=true;
 void loadScoreReference();
 const educationReference=$('educationReference');
 const loadEducation=async()=>{
  if(!educationReference.open||educationReference.dataset.educationReferenceStatus!=='idle')return;
  educationReference.dataset.educationReferenceStatus='loading';
  try{const m=await import('./education-reference.js?v=xpz-c-whole-candidate-54-10-b35-effective1');m.mountEducationReference(educationReference,{modern,catalog,registry,archive,initialOrigin:$('origin').value||params.get('origin')});}
  catch(error){educationReference.dataset.educationReferenceStatus='rejected';educationReference.querySelector('[data-education-reference-content]').textContent='교육 근거 표시 중단: '+error.message;}
 };
 educationReference.addEventListener('toggle',loadEducation);
 if(location.hash==='#educationReference')educationReference.open=true;
 void loadEducation();
 const originReference=$('historicalOriginReference');
 const loadOriginReference=async()=>{
  if(!originReference.open||originReference.dataset.originReferenceStatus!=='idle')return;
  originReference.dataset.originReferenceStatus='loading';
  try{const m=await import('./origin-depth-reference.js?v=xpz-c-whole-candidate-54-10-origin1');await m.mountOriginReference(originReference,{modern,registry,catalog});}
  catch(error){originReference.dataset.originReferenceStatus='rejected';originReference.querySelector('[data-origin-reference-content]').textContent='과거 등록 근거 표시 중단: '+error.message;}
 };
 originReference.addEventListener('toggle',loadOriginReference);
 if(location.hash==='#historicalOriginReference')originReference.open=true;
 void loadOriginReference();
 // Historical registry resource comparison is intentionally independent of
 // current chronological table projections; it opens only on demand.
 const resourcePanel=$('integratedCaps'),resourceReader=$('registeredResourceReader');
 resourceReader.dataset.sourceMetadataSha256=modern.meta.source.metadataSha256;
 const loadResourceReference=async()=>{
  if(!resourcePanel.open||resourceReader.dataset.resourceReaderStatus!=='idle')return;
  resourceReader.dataset.resourceReaderStatus='loading';
  resourceReader.textContent='등록 자원 원장 연결 중…';
  try{await import('../../branch-soldier-results.js?v=xpz-c-whole-candidate-54-10-b35-effective1');}
  catch(error){resourceReader.dataset.resourceReaderStatus='rejected';resourceReader.textContent='등록 자원 원장 연결 실패: '+error.message;}
 };
 resourcePanel.addEventListener('toggle',loadResourceReference);
 if(location.hash==='#integratedCaps'||params.has('route')||params.has('exactLabel'))resourcePanel.open=true;
 void loadResourceReference();
 $('search').addEventListener('input',()=>table.searchChanged());
 for(const [id,dir] of [['scrollStatsLeft',-1],['scrollStatsRight',1]])$(id).onclick=()=>$('originTableScroll').scrollBy({left:260*dir,behavior:'smooth'});
 }catch(e){$('originMaxima').dataset.validation='error';$('catalogStatus').textContent='비교표 연결 실패: '+e.message;console.error(e);}
}
if(typeof document!=='undefined')void init();
