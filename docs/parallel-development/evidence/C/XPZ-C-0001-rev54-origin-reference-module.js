// Explicit historical source evidence, independent from current replay.
import {buildOriginGrowthIndex,registryCoverage,routeActionCount} from '../../branch-soldier-catalog.js?v=20261128-economy-codec-108';
import {mergeAllOriginRows,mergeOriginExtensionRows} from '../../branch-soldier-origin-cap.js?v=20261124-origin-extension-1';
import {loadExplorationRows,statKeys,routeUrl} from '../../branch-soldier-atlas-career-core.js?v=xpz-c-whole-candidate-54-10';
import {verifiedHistoricalRows} from './body-maxima-reference.js?v=xpz-c-whole-candidate-54-10-body1';
const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
const fmt=n=>Number.isSafeInteger(n)?n.toLocaleString('ko-KR'):'—';
const scope='FIXED_RESEARCH_DETERMINISTIC_PERMANENT_VECTOR_ONLY';
export function fixedEvidence(r){const f=r.fixedModelOptimum;return f?.scope===scope&&Array.isArray(f.vector)&&f.vector.length===12&&f.vector.every((v,i)=>Number.isSafeInteger(v)&&v===r.current[i]);}
export function historicalOriginDepths(modern,registry){
 if(modern?.meta?.mod?.version!=='v.o2'||!modern.meta.source?.metadataSha256||registry?.sourceMetadataSha256!==modern.meta.source.metadataSha256)throw Error('공통 원장 지문 불일치');
 const index=buildOriginGrowthIndex(registry,modern,statKeys);
 const coverage=registryCoverage(registry,index,modern.profiles.length);
 const merged=mergeOriginExtensionRows(registry,mergeAllOriginRows(registry,index,statKeys),statKeys);
 const rows=modern.profiles.map(p=>{
  const r=merged.get(p.id);if(!r)return {origin:p.id,body:p.soldierType,depth:null,witness:null};
  const w=registry.witnesses[r.longestRoute];
  if(!w||w.originProfile!==p.id||w.body!==p.soldierType||w.actualGameCertified!==false||!Array.isArray(w.steps)||!w.steps.every(s=>typeof s.id==='string'&&Number.isSafeInteger(s.count??1)&&(s.count??1)>0)||!Number.isSafeInteger(r.longestSteps)||routeActionCount(w)!==r.longestSteps)throw Error('출생처·시술 깊이 근거 불일치: '+p.id);
  return {origin:p.id,body:p.soldierType,depth:r.longestSteps,witness:r.longestRoute,source:w.source,steps:w.steps};
 });
 return {coverage,rows};
}
export async function mountOriginReference(panel,{modern,registry,catalog}){
 const host=panel.querySelector('[data-origin-reference-content]');
 panel.dataset.originReferenceStatus='loading';
 try{
  const {coverage,rows:depths}=historicalOriginDepths(modern,registry);
  const rows=verifiedHistoricalRows(modern,registry,await loadExplorationRows(modern,registry));
  const profiles=new Map(modern.profiles.map(p=>[p.id,p])),names={...registry.labels,...catalog.names};
  const name=id=>names[id]||id||'—',origin=id=>profiles.get(id)?.sourceKoName||profiles.get(id)?.sourceEnName||id;
  const count=depths.filter(r=>r.witness).length;
  const note=el('p','공통 원장 '+fmt(coverage.branches)+'개 분기 · 등록 근거 '+fmt(coverage.witnesses)+'개 · 기존 본체 유지 통합 '+fmt(coverage.updatedOrigins)+'/'+fmt(coverage.originCount)+'출생처 · 확장 반영 '+fmt(count)+'/'+fmt(depths.length)+'출생처. 과거 등록 모델이며 현재 엔진 재생·전역 최고 미인증.');
  note.dataset.originReferenceCoverage='loaded';note.dataset.metadata=registry.sourceMetadataSha256;note.dataset.updatedOrigins=String(coverage.updatedOrigins);note.dataset.mergedOrigins=String(count);
  const shell=el('div');shell.className='origin-reference-scroll';shell.tabIndex=0;shell.setAttribute('role','region');shell.setAttribute('aria-label','출생처별 본체 유지 등록 시술 깊이');
  const table=el('table');table.id='historicalOriginDepthTable';
  const header=el('tr');for(const v of ['출생처','본체 병종','등록 최장 시술','원장 출처 및 실제 등록 시술 순서'])header.append(el('th',v));
  const head=el('thead');head.append(header);const body=el('tbody');table.append(head,body);
  for(const d of depths){
   const tr=el('tr');tr.dataset.originId=d.origin;tr.append(el('td',origin(d.origin)),el('td',name(d.body)));
   const value=el('td',fmt(d.depth));const evidence=el('td');
   if(d.witness){
    value.dataset.integratedMaxDepth=String(d.depth);tr.dataset.witnessId=d.witness;
    const detail=el('details'),summary=el('summary',d.source+' · 등록 순서');detail.append(summary,el('p',d.witness),el('p',d.steps.map(s=>name(s.id)+' ×'+(s.count??1)).join(' → ')||'시술 없음'));evidence.append(detail);
   }else evidence.textContent='미연결 (불가능을 의미하지 않음)';
   tr.append(value,evidence);body.append(tr);
  }
  shell.append(table);
  const heading=el('h3','고정 연구 모델 및 등록 경로 목록');
  const caveat=el('p','고정 연구 상계는 등록 당시 고정 연구·결정론적 영구 능력치에 한정됩니다. 성장캡·새 연구·전역 최고 및 현재 재생 성공을 뜻하지 않습니다.');
  const label=el('label'),toggle=el('input');toggle.type='checkbox';toggle.id='historicalFixedOptimumOnly';toggle.checked=false;label.append(toggle,document.createTextNode(' 고정 연구 상계 도달 근거만'));
  const status=el('p');status.id='historicalFixedCount';status.setAttribute('aria-live','polite');
  const pagination=el('div'),prev=el('button','이전 50개'),next=el('button','다음 50개');prev.type=next.type='button';prev.id='historicalFixedPrev';next.id='historicalFixedNext';pagination.append(prev,next);
  const routeShell=el('div');routeShell.className='origin-reference-scroll';routeShell.tabIndex=0;routeShell.setAttribute('role','region');routeShell.setAttribute('aria-label','등록 경로 및 고정 연구 상계 근거');
  const routeTable=el('table');routeTable.id='historicalFixedRouteTable';const routeHead=el('thead'),routeHeader=el('tr');
  for(const v of ['출생처','최종 병종','등록 시술 횟수','영구 능력치 합계 (훈장 제외)','고정 연구 상계','현재 경로 검증'])routeHeader.append(el('th',v));routeHead.append(routeHeader);
  const routeBody=el('tbody');routeTable.append(routeHead,routeBody);routeShell.append(routeTable);
  const fixed=rows.filter(fixedEvidence);let page=0;
  const sorted=[...rows].sort((a,b)=>Number(fixedEvidence(b))-Number(fixedEvidence(a))||a.key.localeCompare(b.key));
  function render(){
   const matches=toggle.checked?fixed.slice().sort((a,b)=>a.key.localeCompare(b.key)):sorted;
   const pages=Math.max(1,Math.ceil(matches.length/50));page=Math.min(page,pages-1);
   status.textContent=fmt(matches.length)+'개 등록 경로 · 고정 연구 상계 근거 '+fmt(fixed.length)+'개 · '+(page+1)+'/'+pages+' 페이지 · 현재 재생 미인증';
   status.dataset.matchedCount=String(matches.length);status.dataset.fixedCount=String(fixed.length);
   const fragment=document.createDocumentFragment();
   for(const r of matches.slice(page*50,(page+1)*50)){
    const tr=el('tr');tr.dataset.routeKey=r.key;tr.dataset.fixedEvidence=String(fixedEvidence(r));tr.dataset.originId=r.origin;tr.dataset.bodyId=r.body;
    const total=r.current.reduce((a,b)=>a+b,0),cell=el('td',fmt(total));cell.dataset.permanentTotal=String(total);
    const evidence=el('td',fixedEvidence(r)?'고정 연구·결정론적 영구 벡터 일치':'별도 상계 근거 없음');
    const detail=el('details'),summary=el('summary','등록 12종 영구 능력치');detail.append(summary,el('p',statKeys.map((k,i)=>k+': '+r.current[i]).join(' · ')));evidence.append(detail);
    const a=el('a','현재 경로 확인');a.href=new URL('../../'+routeUrl(r),import.meta.url);a.dataset.referenceRoute=r.key;const last=el('td');last.append(a);
    tr.append(el('td',origin(r.origin)),el('td',name(r.body)),el('td',String(r.order.length)),cell,evidence,last);fragment.append(tr);
   }
   routeBody.replaceChildren(fragment);prev.disabled=page===0;next.disabled=page>=pages-1;
  }
  toggle.onchange=()=>{page=0;render();};prev.onclick=()=>{page--;render();};next.onclick=()=>{page++;render();};
  host.replaceChildren(note,shell,heading,caveat,label,status,pagination,routeShell);render();panel.dataset.originReferenceStatus='loaded';return true;
 }catch(error){host.textContent='과거 등록 근거 표시 중단: '+error.message;panel.dataset.originReferenceStatus='rejected';return false;}
}
