// Historical conditional registry comparison, NOT the current chronological replay table.
import {loadExplorationRows,statKeys,routeUrl} from '../../branch-soldier-atlas-career-core.js?v=xpz-c-whole-candidate-54-10';
import {bodyCareerSummary} from '../../branch-soldier-atlas-table-core.js?v=xpz-c-whole-candidate-54-10';
const policy='CAREER_COMPARISON_NO_COMMENDATION_BONUS_V1';
const display=['tu','stamina','health','bravery','reactions','firing','throwing','melee','strength','psiStrength','psiSkill','mana'];
const labels={tu:'TU',stamina:'기력',health:'체력',bravery:'용기',reactions:'반응',firing:'사격',throwing:'투척',melee:'근접',strength:'근력',psiStrength:'Psi 강도',psiSkill:'Psi 기술',mana:'Mana'};
const fmt=n=>Number.isSafeInteger(n)?n.toLocaleString('ko-KR'):'—';
const valid=v=>Array.isArray(v)&&v.length===12&&v.every(Number.isSafeInteger);
const total=v=>v.reduce((a,b)=>a+b,0);
function element(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function exact(r,text){const a=element('a',text);a.href=new URL('../../'+routeUrl(r),import.meta.url);a.title=r.key;a.dataset.referenceRoute=r.key;return a;}
export function verifiedHistoricalRows(modern,registry,loaded){
 if(modern?.meta?.mod?.version!=='v.o2'||!modern.meta.source?.metadataSha256||registry?.sourceMetadataSha256!==modern.meta.source.metadataSha256)throw Error('공통 원장 지문 불일치');
 if(!loaded||!Array.isArray(loaded.rows)||!Array.isArray(loaded.errors)||loaded.errors.length)throw Error('등록 경로 원장 미연결: '+(loaded?.errors||[]).join(' / '));
 const origins=new Set(modern.profiles.map(p=>p.id)),bodies=new Set(modern.soldiers.map(b=>b.id)),rows=new Map();
 for(const r of loaded.rows){
  if(!r.key||!r.hash||!origins.has(r.origin)||!bodies.has(r.body)||r.statPolicy!==policy||!valid(r.cap)||!valid(r.current)||!Number.isSafeInteger(total(r.cap))||!Array.isArray(r.order))throw Error('등록 경로 수치·출처 불일치: '+r.key);
  const old=rows.get(r.key);
  if(old&&JSON.stringify([old.hash,old.body,old.origin,old.branch,old.cap,old.current,old.order,old.traits])!==JSON.stringify([r.hash,r.body,r.origin,r.branch,r.cap,r.current,r.order,r.traits]))throw Error('등록 경로 중복 지문 불일치: '+r.key);
  rows.set(r.key,r);
 }
 return [...rows.values()];
}
export async function mountHistoricalBodyMaxima(panel,{modern,registry,catalog}){
 const host=panel.querySelector('[data-historical-body-content]');
 panel.dataset.bodyReferenceStatus='loading';
 try{
  if(modern?.meta?.mod?.version!=='v.o2'||!modern.meta.source?.metadataSha256||registry?.sourceMetadataSha256!==modern.meta.source.metadataSha256)throw Error('공통 원장 지문 불일치');
  const rows=verifiedHistoricalRows(modern,registry,await loadExplorationRows(modern,registry));
  const profiles=new Map(modern.profiles.map(p=>[p.id,p])),bodies=modern.soldiers.map(b=>({id:b.id,name:b.koName||b.enName||b.id,candidates:[]}));
  const names={...registry.labels,...catalog.names};
  const name=id=>names[id]||id||'—';
  const branches=new Map(registry.branches.map(b=>[b.id,b]));
  const note=element('p',bodies.length+'종 · '+fmt(rows.length)+'개 등록 경로 (현재 엔진 미재생, 전역 최고·실제 게임 미인증). 열을 누르면 해당 능력치가 높은 단일 등록 경로를 선택합니다. 별도 경로 상한은 합계에 포함하지 않습니다.');
  note.dataset.bodyReferenceSummary='true';note.dataset.sourceMetadata=registry.sourceMetadataSha256;
  const shell=element('div',undefined,'historical-body-scroll');shell.tabIndex=0;shell.setAttribute('role','region');shell.setAttribute('aria-label','과거 등록 병종 성장캡 가로 스크롤 표');
  const table=element('table');table.id='historicalBodyMaximaTable';const head=element('thead'),tbody=element('tbody');table.append(head,tbody);shell.append(table);host.replaceChildren(note,shell);
  let objective='total';
  function render(){
   const summary=bodyCareerSummary(bodies,rows,{stat:objective,profiles,names,metric:'cap'});
   const header=element('tr');
   for(const label of ['최종 병종','등록 근거'])header.append(element('th',label));
   for(const k of ['total',...display]){
    const th=element('th'),button=element('button',(k==='total'?'합계':labels[k])+(objective===k?' ↓':''));
    button.type='button';button.dataset.bodyReferenceSort=k;th.setAttribute('aria-sort',objective===k?'descending':'none');
    button.onclick=()=>{objective=k;render();head.querySelector('[data-body-reference-sort="'+k+'"]').focus({preventScroll:true});};th.append(button);header.append(th);
   }
   for(const label of ['출생처','연구 분기','시술 순서','보유 특성'])header.append(element('th',label));
   head.replaceChildren(header);
   const fragment=document.createDocumentFragment();
   for(const b of summary){
    const r=b.best,tr=element('tr');tr.dataset.bodyId=b.id;tr.dataset.recordCount=String(b.count);tr.dataset.originCount=String(b.originCount);
    const identity=element('td',b.name);tr.append(identity);
    const evidence=element('td',fmt(b.count)+'경로 · '+fmt(b.originCount)+'출생처');
    evidence.append(element('small',r?'과거 조건부 등록 기록 · 현재 미재생':'등록 수치 미연결'));tr.append(evidence);
    const score=element('td',undefined,'body-reference-number');score.dataset.routeTotal=r?String(total(r.cap)):'';
    if(r){tr.dataset.selectedRoute=r.key;tr.dataset.sourceHash=r.hash;score.append(exact(r,fmt(total(r.cap))));}else score.textContent='—';tr.append(score);
    for(const k of display){
     const i=statKeys.indexOf(k),v=r?.cap[i],td=element('td',undefined,'body-reference-number');
     td.dataset.routeValue=r?String(v):'';td.dataset.statKey=k;
     if(r)td.append(exact(r,fmt(v)));else td.textContent='—';
     const upper=b.independent[k];if(upper&&r&&upper.value>v&&upper.career){
      const extra=element('small','별도 경로 상한 ');extra.dataset.independentValue=String(upper.value);extra.append(exact(upper.career,fmt(upper.value)));td.append(extra);
     }
     tr.append(td);
    }
    const p=r&&profiles.get(r.origin),branch=r&&branches.get(r.branch);
    const origin=element('td');if(r)origin.append(exact(r,p?.sourceKoName||p?.sourceEnName||r.origin));else origin.textContent='—';tr.append(origin);
    tr.append(element('td',r?(branch?'#'+branch.rank+' · '+branch.captain.map(name).join(' → '):r.branch||'미연결'):'—'));
    tr.append(element('td',r?(r.order.length?r.order.length+'회 · '+r.order.map(name).join(' → '):'0회'):'—'));
    tr.append(element('td',r&&Array.isArray(r.traits)?r.traits.length+'종'+(r.traits.length?' · '+r.traits.map(name).join(' · '):''):'—'));
    fragment.append(tr);
   }
   tbody.replaceChildren(fragment);panel.dataset.bodyReferenceObjective=objective;panel.dataset.bodyReferenceCount=String(summary.length);
   panel.dataset.bodyReferenceCalculated=String(summary.filter(r=>r.best).length);
  }
  render();panel.dataset.bodyReferenceStatus='loaded';return true;
 }catch(error){host.textContent='과거 등록 수치 표시 중단: '+error.message;panel.dataset.bodyReferenceStatus='rejected';return false;}
}
