// Archive projections only. The live chronological replay table is independent.
import {DISPLAY_STATS,displayTotal,projectCandidateStats} from './score-12.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {projectCandidateGrowthLimit} from './score-growth-12.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {preferredOriginCandidate,routeTieEvidence} from './origin-route-tiebreak.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {auditCandidateFutureChoices} from './education-endgame.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {statKeys} from '../../branch-soldier-atlas-career-core.js?v=xpz-c-whole-candidate-54-10';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const valid=v=>Array.isArray(v)&&v.length===12&&v.every(Number.isSafeInteger);
const fmt=n=>Number.isSafeInteger(n)?n.toLocaleString('ko-KR'):'—';
const stats=v=>valid(v)?Object.fromEntries(statKeys.map((k,i)=>[k,v[i]])):null;
const total=v=>v?displayTotal(v):null;
const equal=(a,b)=>DISPLAY_STATS.every(k=>a?.[k]===b?.[k]);
const keyOf=r=>r?.key||'';
function view(v){const s=stats(v);return s?{stats:s,total:total(s)}:null}
export function mountOriginScoreReference(panel,{modern,catalog,registry,archive,initialOrigin}){
 const host=panel.querySelector('[data-origin-score-content]');panel.dataset.originScoreStatus='loading';
 try{
  if(modern?.meta?.mod?.version!=='v.o2'||!modern.meta.source.metadataSha256||registry?.sourceMetadataSha256!==modern.meta.source.metadataSha256||!archive?.sourceVerified||!archive.archiveIntegrityVerified||archive.errors?.length||archive.archiveCandidateCount!==archive.archiveStatVerified||!Array.isArray(archive.rows))throw Error('출생·등록 원장 지문 불일치');
  const byOrigin=new Map(modern.profiles.map(p=>[p.id,[]])),excludedByOrigin=new Map(modern.profiles.map(p=>[p.id,[]])),keys=new Set();let count=0;
  for(const r of archive.rows){
   if(!r.originWitness)continue;const c=r.originWitness;
   if(!byOrigin.has(r.origin)||c.profileId!==r.origin||r.body!==c.finalSoldierType||r.hash!==c.resultHash||r.key!=='origin-archive:'+r.origin+':'+c.id||!valid(r.current)||r.cap!==null&&!valid(r.cap)||keys.has(r.key)||c.campaignContext?.kind!=='compatible'||c.certifiedMaximum||!c.startsWithNoResearch||JSON.stringify(c.transforms)!==JSON.stringify(r.order))throw Error('등록 경로 근거 불일치: '+r.key);
   keys.add(r.key);count++;
   if(r.body==='STR_SOLDIER_CHORT'){excludedByOrigin.get(r.origin).push(r);continue;}
   const cap=view(r.cap),current=view(r.current),candidate={...c,display:current,growth:cap?{kind:'conditional-upper-envelope',...cap}:null};
   let future;Object.defineProperty(candidate,'futureOptions',{get(){return future??=auditCandidateFutureChoices(modern,c)}});
   byOrigin.get(r.origin).push({r,candidate,cap,current});
  }
  if(count!==archive.archiveCandidateCount)throw Error('등록 경로 수 불일치');
  const profiles=new Map(modern.profiles.map(p=>[p.id,p])),bodies=new Map(modern.soldiers.map(b=>[b.id,b])),names={...registry.labels,...catalog.names};
  const name=id=>names[id]||bodies.get(id)?.koName||id;
  const select=el('select');select.id='originScoreOrigin';const label=el('label','출생처');label.htmlFor=select.id;
  for(const p of modern.profiles){const o=el('option',(p.sourceKoName||p.id)+' / '+name(p.soldierType));o.value=p.id;select.append(o)}
  select.value=profiles.has(initialOrigin)?initialOrigin:profiles.has('direct:STR_SOLDIER_PEASANT')?'direct:STR_SOLDIER_PEASANT':modern.profiles[0].id;label.append(select);
  const content=el('div');content.id='originScoreResult';
  const scope=el('p','출생 기준값과 과거 등록 원장의 잠정 능력치·조건부 성장캡을 구분합니다. 훈장·장비 제외. 성장 완료 가정, 능력치 동시 달성·전역 최적성: 미증명. 코르트 제외. 현재 엔진 결과는 위 비교표의 해당 경로에서 별도 확인합니다.','scope-note');
  host.replaceChildren(scope,label,content);
  function best(rows,metric){const score=c=>metric==='growth'?c.growth.total:c.display.total;const choices=rows.filter(x=>metric!=='growth'||x.cap);const winner=choices.reduce((a,x)=>preferredOriginCandidate(a,x.candidate,score,metric),null);return choices.find(x=>x.candidate===winner)||null}
  function render(){
   const p=profiles.get(select.value),rows=byOrigin.get(p.id),grown=best(rows,'growth'),provisional=best(rows,'provisional');
   const min=p.effectiveStats?.min,max=p.effectiveStats?.max;displayTotal(min);displayTotal(max);
   const out=el('section');out.dataset.originScoreOrigin=p.id;out.dataset.originScoreBody=p.soldierType;out.dataset.originScoreCount=String(rows.length);
   const summary=el('div',undefined,'origin-score-summary');
   const summaries=[['birthMin','출생 최소',total(min),null],['birthMax','출생 최대',total(max),null],['provisional','등록 잠정 최고 합계',provisional?.current.total??null,provisional],['growth','등록 조건부 상한 최고 합계',grown?.cap.total??null,grown],['certified','실제 달성 인증',null,null]];
   for(const [id,title,n,x] of summaries){
    const box=el('article');box.dataset.originScoreMetric=id;box.dataset.total=n===null?'':String(n);box.dataset.routeKey=keyOf(x?.r);box.append(el('small',title),el('strong',fmt(n)));if(x)box.append(el('small',name(x.r.body)+' · '+x.r.order.length+'회'));summary.append(box);
   }
   out.append(summary,el('p','잠정 최고와 성장캡 최고는 서로 다른 등록 경로일 수 있습니다. 아래 상세표는 반드시 하나의 선택 경로만 비교합니다.','fine'));
   const excluded=excludedByOrigin.get(p.id),longestDepth=rows.length?Math.max(...rows.map(x=>x.r.order.length)):null,longest=rows.filter(x=>x.r.order.length===longestDepth);
   const excludedCaps=excluded.filter(x=>valid(x.cap)).map(x=>x.cap.reduce((a,b)=>a+b,0)),excludedCap=excludedCaps.length?Math.max(...excludedCaps):null;
   const coverage=el('section');coverage.dataset.archivedRouteCoverage='true';coverage.dataset.archiveCount=String(rows.length+excluded.length);coverage.dataset.chortExcluded=String(excluded.length);coverage.dataset.chortCap=excludedCap===null?'':String(excludedCap);coverage.dataset.longestDepth=longestDepth===null?'':String(longestDepth);
   coverage.append(el('p','등록 원장 '+fmt(rows.length+excluded.length)+'개 · 일반 '+fmt(rows.length)+'개 · 코르트 별도 '+fmt(excluded.length)+'개'+(excludedCap===null?'':' (이 출생처의 별도 등록 조건부 상한 '+fmt(excludedCap)+')')+' · 전체 탐색 및 전역 최대 미인증.','fine'));
   if(excluded.length){const link=el('a','이 출생처의 코르트 원장 별도 확인');link.href='./?'+new URLSearchParams({origin:p.id,body:'STR_SOLDIER_CHORT',careerClass:'chort',routeStatus:'all'})+'#originMaxima';coverage.append(link);}
   out.append(coverage);
   const route=el('select');route.id='originScoreCandidate';const routeLabel=el('label','등록 경로 (동일 경로 상세)');routeLabel.htmlFor=route.id;
   for(const x of rows){const o=el('option',name(x.r.body)+' · '+x.r.order.length+'회 · 잠정 '+fmt(x.current.total)+' / 상한 '+fmt(x.cap?.total)+' · '+x.candidate.id);o.value=x.r.key;route.append(o)}
   if(!rows.length){const o=el('option','등록 경로 미확보');o.value='';route.append(o);route.disabled=true}
   const map=new Map(rows.map(x=>[x.r.key,x]));route.value=keyOf((grown||provisional)?.r);let metric=grown?'growth':'provisional';
   routeLabel.append(route);const controls=el('div',undefined,'origin-score-actions');
   for(const [id,title,x] of [['growth','성장캡 최고 경로',grown],['provisional','잠정 최고 경로',provisional]]){const b=el('button',title);b.type='button';b.dataset.originScorePick=id;b.disabled=!x;b.onclick=()=>{metric=id;route.value=x.r.key;safeRenderPath()};controls.append(b)}
   const detail=el('div');detail.dataset.originScoreDetail='true';
   if(longest.length){const label=el('p','등록 일반 경로 최장 '+fmt(longestDepth)+'회 · '+fmt(longest.length)+'개 후보 (현재 재생·전역 최대 미인증)','fine');coverage.append(label);for(const x of longest){const b=el('button','최장 등록 경로 '+x.candidate.id);b.type='button';b.dataset.pickLongest=x.r.key;b.onclick=()=>{metric=x.cap?'growth':'provisional';route.value=x.r.key;safeRenderPath()};coverage.append(b);}}
   const tie=el('details');tie.dataset.archiveRouteTie='true';
   function renderPath(){
    const x=map.get(route.value),r=x?.r,c=x?.candidate,record={profileId:p.id};let immediate=null,growth=null;
    if(x){
     immediate=projectCandidateStats(record,c,modern);if(!equal(immediate.stats,x.current.stats)||immediate.total!==x.current.total)throw Error('잠정 벡터 불일치 '+r.key);
     if(x.cap){growth=projectCandidateGrowthLimit(record,c,modern);if(growth.kind!=='conditional-upper-envelope'||growth.finalSoldierType!==r.body||!equal(growth.stats,x.cap.stats)||growth.total!==x.cap.total)throw Error('조건부 성장캡 불일치 '+r.key)}
    }
    detail.dataset.routeKey=keyOf(r);detail.dataset.bodyId=r?.body||p.soldierType;detail.dataset.sourceHash=r?.hash||'';detail.dataset.provisionalTotal=immediate?String(immediate.total):'';detail.dataset.growthTotal=growth?String(growth.total):'';
    const heading=el('p',x?name(p.soldierType)+' → '+name(r.body)+' · 등록 시술 '+r.order.length+'회':excluded.length?'일반 등록 연구 경로 미확보 — 코르트 별도 원장 있음':'완결 연구 경로 미확보 — 영구 불가능 판정이 아닙니다');
    const shell=el('div',undefined,'origin-score-scroll');shell.tabIndex=0;shell.setAttribute('role','region');shell.setAttribute('aria-label','출생·잠정·성장캡 능력치 상세');
    const table=el('table');table.id='originScoreTable';const thead=el('thead'),tr=el('tr');
    for(const title of ['능력치','출생 최소','출생 최대','잠정 원시','잠정 영구','잠정 실효','상한 원시','상한 영구','조건부 상한','최종 병종 원시캡'])tr.append(el('th',title));thead.append(tr);
    const tbody=el('tbody'),body=r?bodies.get(r.body):null;
    const fields=['birthMin','birthMax','currentRaw','currentBonus','current','growthRaw','growthBonus','growth','bodyCap'];
    for(const k of DISPLAY_STATS){const row=el('tr');row.dataset.statKey=k;row.append(el('th',modern.statLabels?.[k]||k));
     const values=[min[k],max[k],immediate?.raw[k],immediate?.bonus[k],immediate?.stats[k],growth?.raw[k],growth?.bonus[k],growth?.stats[k],body?.statCaps?.[k]];
     values.forEach((n,i)=>{const td=el('td',fmt(n));td.dataset.scoreField=fields[i];td.dataset.value=Number.isSafeInteger(n)?String(n):'';row.append(td)});tbody.append(row)}
    table.append(thead,tbody);shell.append(table);detail.replaceChildren(heading,shell);
    if(!x&&!rows.length){
     const missing=el('section');missing.dataset.originUnresolved=p.id;
     const source=archive.unresolvedByOrigin?.get(p.id);
     missing.dataset.bottleneckStatus=source?'record-hash-verified':excluded.length?'chort-only':'not-recorded';
     missing.append(el('p','현재 확인된 출생 수치만 표시합니다. 등록 잠정·성장캡·실제 달성 값은 미확보 상태로 남습니다.','fine'));
     if(source){
      missing.dataset.bottleneckHash=source.bottleneckHash;
      missing.append(el('h3','추가 확인이 필요한 상위 연구·이벤트 근거'));
      const node=id=>{const a=el('a',name(id)+' ('+id+')');a.dataset.unresolvedSource=id;
       a.href=modern.researchRules?.[id]?'../../research-v2/?'+new URLSearchParams({id}):'../../search/?'+new URLSearchParams({q:id});return a;};
      if(typeof source.unresolved?.id==='string'&&source.unresolved.id){const first=el('p','최초 기록된 미해결 조건: ');first.append(node(source.unresolved.id));if(source.unresolved.reason)first.append(document.createTextNode(' · '+source.unresolved.reason));missing.append(first);}
      const list=el('ul');
      for(const g of source.gates){const li=el('li');li.dataset.unresolvedKind=g.kind;li.append(node(g.id),document.createTextNode(' · '+g.kind+' · '+g.reason));if(g.neededItem)li.append(document.createTextNode(' · 표본 '),node(g.neededItem));list.append(li);}
      missing.append(list,el('p','기록된 병목의 지문이 일치합니다. 실제 공급·이벤트 발생 또는 현재 재생에서 최초로 실패하는 조건임을 인증하지 않습니다. 미확보는 영구 불가능 판정이 아닙니다.','fine'));
     }else if(!excluded.length){missing.append(el('p','상위 연구·이벤트 병목 원장 미연결 — 확인되지 않은 원인을 추정하지 않습니다.','fine'));}
     detail.append(missing);
    }
    if(x){
     const a=el('a','이 등록 경로의 현재 시간순 재생 확인');a.dataset.originScoreRoute=r.key;a.href='./?'+new URLSearchParams({q:r.key,origin:r.origin,body:r.body,careerClass:'ordinary',routeStatus:'all'})+'#originMaxima';
     const openReplay=el('a','현재 시간순 상세 바로 열기');openReplay.dataset.originScoreDirectReplay=r.key;openReplay.href='./?'+new URLSearchParams({q:r.key,origin:r.origin,body:r.body,careerClass:'ordinary',routeStatus:'all',routeReplay:'1'})+'#originMaxima';
     detail.append(el('p','시술 순서: '+(r.order.map(name).join(' → ')||'없음'),'fine'),a,document.createTextNode(' · '),openReplay,el('p','사전 완료 연구 0개로 기록된 과거 경로 · 전역 최적성: 미증명','fine'));
     const context=c.campaignContext,free=c.steps.filter(s=>s.type==='freeResearch'&&s.assumeOutcome===true).length;
     const audit=el('details');audit.dataset.archiveCampaign='true';audit.dataset.allowedDifficulties=context.allowedDifficulties.join(',');audit.dataset.sourceHash=c.resultHash;audit.dataset.freeAssumptions=String(free);audit.dataset.contextKind=context.kind;
     audit.append(el('summary','등록 캠페인 조건 · 난이도 '+context.allowedDifficulties.join(', ')+' · 무료 지급 가정 '+fmt(free)+'건'),el('p','과거 원본과 독립 대조된 난이도 공동 조건입니다. 무료 지급 추첨 결과를 가정한 '+fmt(free)+'건은 확정 획득이 아닙니다. 실제 이벤트 발생, 날짜, 자금, 물품 및 전체 재생은 별도입니다.','fine'));
     const list=el('ol');
     for(const e of context.evidence){const li=el('li','행동 #'+(e.at+1)+' · '+name(e.source)+' ('+e.source+')'+(e.script?' · '+e.script:'')+' · 난이도 '+e.minDifficulty+'~'+e.maxDifficulty);li.dataset.campaignStep=String(e.at+1);li.dataset.source=e.source;li.dataset.script=e.script||'';li.dataset.minDifficulty=String(e.minDifficulty);li.dataset.maxDifficulty=String(e.maxDifficulty);list.append(li);}
     audit.append(list);detail.append(audit);
    }
    if(growth){
     const stamina=el('p','기력 상한 근거: 원시 성장캡 '+fmt(body?.statCaps?.stamina)+' · 성장·변신 후 원시 상계 '+fmt(growth.raw.stamina)+' + 영구 특성 '+fmt(growth.bonus.stamina)+' = 조건부 실효 상계 '+fmt(growth.stats.stamina)+'. 전투 종료 보조 성장의 마지막 증가분은 원시 성장캡을 최대 +1 초과할 수 있습니다. 실제 달성·동시 달성은 미검증입니다.','fine');stamina.dataset.growthStaminaBasis='true';detail.append(stamina);
    }else if(x)detail.append(el('p','해당 등록 경로의 조건부 상한 미연결 — 불가능 판정 아님','fine'));
    const use=metric==='growth'&&x?.cap?'growth':'provisional';
    const scoreOf=c=>use==='growth'?c.growth?.total:c.display?.total;
    const evidence=x?routeTieEvidence(rows.map(t=>t.candidate),x.candidate,scoreOf,use):{sameVector:[],differentVector:[],equalTotal:[]};
    tie.dataset.metric=use;tie.dataset.exactPeers=String(evidence.sameVector.length);tie.dataset.differentVector=String(evidence.differentVector.length);
    tie.replaceChildren(el('summary',(use==='growth'?'등록 조건부 상한':'등록 잠정 능력치')+' · 동일 최종 병종·12종 벡터 '+fmt(evidence.sameVector.length)+'개 · 합계만 동일 '+fmt(evidence.differentVector.length)+'개'),el('p','선택 경로를 포함한 과거 원장의 비교입니다. 동일 상한이라도 연구·시술 잠정 합계가 다를 수 있습니다. 연구·재료·시간과 성장에 필요한 시간의 최적화 및 실제 달성은 미인증입니다.','fine'));
    for(const c of evidence.sameVector){const peer=rows.find(t=>t.candidate===c);if(!peer||peer===x)continue;const b=el('button','등록 대안 '+peer.candidate.id+' · 시술 '+peer.r.order.length+'회 · 잠정 '+fmt(peer.current.total)+' / 상한 '+fmt(peer.cap?.total));b.type='button';b.dataset.archivePeer=peer.r.key;b.dataset.depth=String(peer.r.order.length);b.dataset.provisionalTotal=String(peer.current.total);b.dataset.growthTotal=peer.cap?String(peer.cap.total):'';b.onclick=()=>{route.value=peer.r.key;safeRenderPath()};tie.append(b);}
    for(const c of evidence.differentVector){const peer=rows.find(t=>t.candidate===c);if(!peer)continue;const b=el('button','합계만 동일 · '+name(peer.r.body)+' · '+peer.candidate.id+' · 시술 '+peer.r.order.length+'회');b.type='button';b.dataset.archiveDifferentPeer=peer.r.key;b.onclick=()=>{route.value=peer.r.key;safeRenderPath()};tie.append(b);}
   }
   function safeRenderPath(){try{renderPath()}catch(e){detail.textContent='경로 표시 중단: '+e.message;panel.dataset.originScoreStatus='rejected'}}
   route.onchange=()=>{metric=map.get(route.value)?.cap?'growth':'provisional';safeRenderPath()};
   out.append(routeLabel,controls,detail,tie);renderPath();content.replaceChildren(out);
  }
  select.onchange=()=>{try{render()}catch(e){content.textContent='출생 점수 표시 중단: '+e.message;panel.dataset.originScoreStatus='rejected'}};
  render();panel.dataset.originScoreStatus='loaded';return true;
 }catch(e){host.textContent='출생 점수 표시 중단: '+e.message;panel.dataset.originScoreStatus='rejected';return false}
}
