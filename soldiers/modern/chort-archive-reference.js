// Source-validated historical Chort alternatives; not live replay or training eligibility.
import {DISPLAY_STATS} from './score-12.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {statKeys} from '../../branch-soldier-atlas-career-core.js?v=xpz-c-whole-candidate-54-10';
const body='STR_SOLDIER_CHORT',el=(t,s)=>{const n=document.createElement(t);if(s!==undefined)n.textContent=s;return n;},fmt=n=>Number.isSafeInteger(n)?n.toLocaleString('ko-KR'):'—',valid=v=>Array.isArray(v)&&v.length===12&&v.every(Number.isSafeInteger),sum=v=>valid(v)?v.reduce((a,b)=>a+b,0):null;
const url=(params,hash)=>'./?'+new URLSearchParams(params)+hash;
export function mountChortArchiveReference(panel,{modern,catalog,registry,archive,initialOrigin,initialCandidate,openPruningEvidence}){
 const host=panel.querySelector('[data-chort-archive-content]');
 try{
  if(modern?.meta?.mod?.version!=='v.o2'||!modern.meta.source.metadataSha256||registry?.sourceMetadataSha256!==modern.meta.source.metadataSha256||!archive?.sourceVerified||!archive.archiveIntegrityVerified||archive.errors?.length||archive.archiveCandidateCount!==archive.archiveStatVerified||!Array.isArray(archive.rows))throw Error('출생·등록 원장 지문 불일치');
  const groups=new Map(),keys=new Set(),profiles=new Map(modern.profiles.map(p=>[p.id,p])),names={...registry.labels,...catalog.names};
  for(const r of archive.rows){if(r.body!==body||!r.originWitness)continue;const c=r.originWitness;
   if(!profiles.has(r.origin)||c.profileId!==r.origin||c.finalSoldierType!==body||c.campaignContext?.kind!=='compatible'||!c.startsWithNoResearch||c.certifiedMaximum||r.hash!==c.resultHash||r.key!=='origin-archive:'+r.origin+':'+c.id||keys.has(r.key)||!valid(r.current)||r.cap!==null&&!valid(r.cap)||JSON.stringify(r.order)!==JSON.stringify(c.transforms))throw Error('코르트 원장 불일치: '+r.key);
   keys.add(r.key);if(!groups.has(r.origin))groups.set(r.origin,[]);groups.get(r.origin).push(r);
  }
  const intro=el('p','코르트 별도 종결 경로 · 검증된 과거 등록 '+keys.size+'개 / '+groups.size+'개 출생처. 일반 교육 후보는 포함하지 않습니다. 등록 조건부 상한은 현재 엔진 전체 재생, 실제 성장·동시 달성, 전역 최고치 인증이 아닙니다.');intro.className='scope-note';intro.dataset.chortArchiveCount=String(keys.size);intro.dataset.chortArchiveOrigins=String(groups.size);
  const origin=el('select');origin.id='chortArchiveOrigin';const originLabel=el('label','코르트 획득 출생처');originLabel.htmlFor=origin.id;originLabel.append(origin);
  const candidate=el('select');candidate.id='chortArchiveCandidate';const candidateLabel=el('label','등록 코르트 경로');candidateLabel.htmlFor=candidate.id;candidateLabel.append(candidate);
  const detail=el('section');detail.dataset.chortArchiveDetail='true';host.replaceChildren(intro,originLabel,candidateLabel,detail);
  for(const [id,rows] of groups){const o=el('option',(profiles.get(id).sourceKoName||id)+' · '+rows.length+'개');o.value=id;origin.append(o);}
  if(!groups.size){origin.disabled=true;candidate.disabled=true;detail.textContent='등록 코르트 경로 미확보 — 변신 불가능 판정 아님';panel.dataset.chortArchiveStatus='loaded';return true;}
  const pick=()=>{const rows=groups.get(origin.value)||[],r=rows.find(x=>x.key===candidate.value);if(!r)throw Error('등록 후보 선택 불일치');
   detail.dataset.origin=r.origin;detail.dataset.routeKey=r.key;detail.dataset.sourceHash=r.hash;detail.dataset.bodyId=body;detail.dataset.currentTotal=String(sum(r.current));detail.dataset.growthTotal=r.cap?String(sum(r.cap)):'';
   const heading=el('p',(profiles.get(r.origin).sourceKoName||r.origin)+' → 코르트 · 시술 '+r.order.length+'회 · 잠정 '+fmt(sum(r.current))+' / 등록 조건부 상한 '+fmt(sum(r.cap)));
   const shell=el('div');shell.className='origin-score-scroll';shell.tabIndex=0;shell.setAttribute('role','region');shell.setAttribute('aria-label','코르트 등록 12종 능력치');
   const table=el('table'),thead=el('thead'),hr=el('tr'),tbody=el('tbody');for(const title of ['능력치','등록 잠정','등록 조건부 상한'])hr.append(el('th',title));thead.append(hr);
   for(const k of DISPLAY_STATS){const i=statKeys.indexOf(k);if(i<0)throw Error('능력치 원본 연결 불일치: '+k);const tr=el('tr');tr.dataset.chortStat=k;const label=el('th',modern.statLabels?.[k]||k),v=el('td',fmt(r.current[i])),cap=el('td',fmt(r.cap?.[i]));v.dataset.current=String(r.current[i]);cap.dataset.growth=r.cap?String(r.cap[i]):'';tr.append(label,v,cap);tbody.append(tr);}
   table.append(thead,tbody);shell.append(table);
   const route=el('a','선택 경로의 현재 시간순 재생 확인');route.dataset.chortArchiveRoute=r.key;route.href=url({q:r.key,origin:r.origin,body,careerClass:'chort',routeStatus:'all'},'#originMaxima');
   const ordinary=el('a','원래 출생처의 일반 육성 경로 확인 (코르트 제외)');ordinary.dataset.chortArchiveOrdinary=r.origin;ordinary.href=url({routeStatus:'birth',origin:r.origin,careerClass:'ordinary'},'#originMaxima');
   const prune=el('button','이 등록 후보의 훈련 생략 근거');prune.type='button';prune.dataset.chortArchivePruning=r.key;prune.onclick=()=>void openPruningEvidence?.({origin:r.origin,target:'chort',candidate:r.originWitness.id});
   const groupPrune=el('button','이 출생처의 코르트 생략 근거 전체');groupPrune.type='button';groupPrune.dataset.chortArchivePruningOrigin=r.origin;groupPrune.onclick=()=>void openPruningEvidence?.({origin:r.origin,target:'chort'});
   const direct=el('a','현재 시간순 상세 바로 열기');direct.dataset.chortArchiveDirectReplay=r.key;direct.href=url({q:r.key,origin:r.origin,body,careerClass:'chort',routeStatus:'all',routeReplay:'1'},'#originMaxima');
   const links=el('div');links.className='origin-score-actions';links.append(route,direct,prune,groupPrune,ordinary);
   const context=el('p','등록 캠페인 난이도 '+r.originWitness.campaignContext.allowedDifficulties.join(', ')+' · 외부 자원·확률·실제 달성 미인증');context.className='fine';
   detail.replaceChildren(heading,shell,el('p','시술 순서: '+r.order.map(x=>names[x]||x).join(' → ')),context,links);
  };
  const safePick=()=>{try{pick()}catch(e){detail.replaceChildren(el('p','코르트 경로 표시 중단: '+e.message));panel.dataset.chortArchiveStatus='rejected';}};
  const fill=(wanted='')=>{const rows=groups.get(origin.value)||[];candidate.replaceChildren();for(const r of rows){const o=el('option',r.originWitness.id+' · '+r.order.length+'회 · 잠정 '+fmt(sum(r.current))+' / 상한 '+fmt(sum(r.cap)));o.value=r.key;candidate.append(o);}
   const best=rows.reduce((a,b)=>!a||(sum(b.cap)??-Infinity)>(sum(a.cap)??-Infinity)?b:a,null);candidate.value=rows.some(r=>r.key===wanted)?wanted:best?.key||'';safePick();};
  origin.value=groups.has(initialOrigin)?initialOrigin:groups.keys().next().value;origin.onchange=()=>fill();candidate.onchange=safePick;fill(initialCandidate);if(panel.dataset.chortArchiveStatus==='rejected')return false;panel.dataset.chortArchiveStatus='loaded';return true;
 }catch(e){host.replaceChildren(el('p','코르트 등록 원장 표시 중단: '+e.message));panel.dataset.chortArchiveStatus='rejected';return false;}
}
