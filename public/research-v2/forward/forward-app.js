import {loadRuntime} from '../../db-runtime.js';
import {prepareForwardData,makeForwardIndex,forwardCandidates,newForwardSession,restoreForwardSession,directlyReady} from './forward-core.js';
import {bindRegisteredPack,guideRegisteredRoute,buildRegisteredCoverage,advanceGuideToResearch} from './registered-routes.js';
import {mergeForwardExtensions} from './extension-core.js';
import {mergeResourceExtensions} from './resource-extension-core.js';
import {mergeEventExtensions} from './event-extension-core.js';
import {bindResearchGrantIndex} from './research-grant-core.js';
import {mergeSpawnExtensions} from './spawn-extension-core.js';
import {mergeManufactureExtensions} from './manufacture-extension-core.js';
import {mergeBranchExtensions} from './branch-extension-core.js';
import {mergeTargetExtensions,makeTargetPlanner,classifyResearchGaps,GAP_LABELS} from './target-extension-core.js';
import {mergeAdaptiveExtensions} from './adaptive-extension-core.js';
import {mergeRewardExtensions} from './reward-extension-core.js';
import {bindSpecimenSupply} from './specimen-source-core.js';
import {mergeSpecimenExtensions} from './specimen-extension-core.js';
import {bindRandomSpecimenRecipes} from '../../soldiers/modern/random-specimen-manufacture.js';
import {mergeRandomExtensions} from './random-extension-core.js';
const $=id=>document.getElementById(id);
const node=(parent,tag,text)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
const button=(parent,label,handler)=>{const e=node(parent,'button',label);e.type='button';e.onclick=handler;return e;};
const names={lab:'연구실 후보',repeat:'반복 연구 후보',event:'이벤트 지급 가정',mission:'임무 승리 지급 가정',free:'즉시 무료 연구 지급'};
let data,index,session,catalog,limit=80,previous=new Set(),newly=new Set(),guide=null,pack=null,boundData=null,coverage=new Map();
const targetParam=new URL(location.href).searchParams.get('target');
const name=id=>catalog.names?.[id]||id;
const label=id=>name(id)+' · '+id;
const key=c=>JSON.stringify(c.step);
function setMessage(s){$('message').textContent=s;}
function advance(step){
  if(guide){setMessage('등록 경로 안내 중에는 다음 등록 단계 또는 안내 종료를 선택하세요.');return false;}
  const before=new Set(forwardCandidates(index,session.current()).map(key));
  const result=session.append(step);
  if(!result.ok){setMessage('단계 미승인: '+result.reason);return false;}
  previous=before;newly=new Set(forwardCandidates(index,session.current()).map(key).filter(k=>!previous.has(k)));
  setMessage('시간순 재생 승인 (실제 플레이 인증 아님).');limit=80;render();return true;
}
function stepLabel(step){return step.type+' · '+(step.id||step.research||step.transform||step.profile||step.item||step.event||(step.month??''));}
function render(){
  const w=session.current(),history=session.history(),frontier=forwardCandidates(index,w);
  $('summary').textContent='원본 연구 '+Object.keys(index.rules).length+'개 · 현재 완료 '+w.researched.size+'개 · 배제 '+w.disabled.size+'개 · '+history.length+'단계 · '+w.month+'개월차';
  $('pending').textContent=w.pendingFree?'무료 연구 지급을 먼저 처리해야 다음 단계로 진행할 수 있습니다: '+label(w.pendingFree.source):'연구를 한 단계씩 진행하면 아래 후보가 다시 계산됩니다.';
  $('undo').disabled=!history.length;
  $('guide-next').disabled=!guide?.next();$('guide-stop').disabled=!guide;
  $('guide-status').textContent=guide?'등록 경로 '+guide.cursor()+'/'+guide.route.steps.length+' · 다음: '+(guide.next()?stepLabel(guide.next()):'마지막 단계 도달'):'등록 경로를 선택하면 연구·모집·제조 등 원래 시간순 단계가 안내됩니다.';
  $('difficulty').disabled=history.length>0;$('set-difficulty').disabled=history.length>0;
  $('month').min=w.month;$('month').value=w.month;$('advance-month').disabled=!!w.pendingFree;
  const q=$('query').value.trim().toLocaleLowerCase('ko'),filter=$('kind').value;
  const rows=frontier.filter(c=>(w.pendingFree||!filter||filter==='ready'&&directlyReady(c)||c.kind===filter)&&
    (w.pendingFree||!q||[c.id,name(c.id),c.source,c.script].join(' ').toLocaleLowerCase('ko').includes(q)));
  rows.sort((a,b)=>Number(newly.has(key(b)))-Number(newly.has(key(a)))||a.kind.localeCompare(b.kind)||name(a.id).localeCompare(name(b.id),'ko')||key(a).localeCompare(key(b)));
  $('count').textContent='현재 모형의 연구실/무료지급 후보 '+frontier.filter(directlyReady).length+'개 / 조건부 포함 '+frontier.length+'개 · 검색 '+rows.length+'개 · 직전 단계로 새로 열린 후보 '+newly.size+'개';
  $('results').replaceChildren();
  for(const c of rows.slice(0,limit)){
    const card=node($('results'),'article','');
    node(card,'h3',label(c.id));
    node(card,'p',(newly.has(key(c))?'새 후보 · ':'')+names[c.kind]+(c.conditional?' · 조건부':''));
    if(c.sources?.length)node(card,'p','직접 해금: '+c.sources.map(name).join(', '));
    else if(c.dependencies?.length)node(card,'p','충족한 선행: '+c.dependencies.map(name).join(', '));
    if(c.source)node(card,'p','출처: '+label(c.source)+(c.script?' / '+c.script:''));
    if(c.conditions?.length)node(card,'p','추가 조건: '+c.conditions.join(' / '));
    const missing=c.missing,need=missing&&(Object.keys(missing.items).length||missing.functions.length);
    if(need){
      node(card,'p','미확보 표본·기지 기능: '+[...Object.keys(missing.items).map(label),...missing.functions].join(', '));
      button(card,'표본·기지 기능 확보 가정만 추가',()=>advance({type:'externalInputs',items:missing.items,functions:missing.functions,
        reason:'연구 표본·기지 기능 확보 가정: '+c.id,assumption:true}));
    }else button(card,c.kind==='free'?'이 지급 결과로 계속':c.conditional?'조건부 단계 재생':'연구 완료 단계 재생',()=>advance(c.step));
    const a=node(card,'a','2.1 연구 원본 보기');a.href='../?id='+encodeURIComponent(c.id);
  }
  $('more').hidden=rows.length<=limit;
  if(!rows.length)node($('results'),'p','현재 검색 조건의 후보 없음. 최종 완료나 도달 불가능을 뜻하지 않습니다.');
  $('history').replaceChildren();
  for(const [i,{step,trace}] of history.entries()){
    const li=node($('history'),'li',(i+1)+'. '+stepLabel(step));
    if(trace.added.length)node(li,'p','완료 추가: '+trace.added.map(label).join(' / '));
    if(trace.removed.length)node(li,'p','완료 제거: '+trace.removed.map(label).join(' / '));
    if(trace.closed.length)node(li,'p','배제: '+trace.closed.map(label).join(' / '));
    if(trace.reopened.length)node(li,'p','재활성화: '+trace.reopened.map(label).join(' / '));
    if(step.calendarEvidence)node(li,'p','원본 발생 월 조건: '+label(step.calendarEvidence.origin)+' / '+step.calendarEvidence.script+' · '+step.month+'개월');
    if(step.randomEvidence){const e=step.randomEvidence;node(li,'p','조건부 제조 추첨: '+label(step.recipe)+' → '+label(step.item)+' × '+e.quantity+' · 원본 가중치 '+e.weight+'/'+e.weightTotal+' · 1회 결과 가정');}
    if(step.resourceEvidence){const e=step.resourceEvidence;node(li,'p',e.kind==='mapRecovery'?'조건부 지도 전리품 회수: '+label(e.deployment)+' / '+e.terrain+' / '+e.block+' · '+label(e.item)+' × '+e.quantity+' (임무 발생/지도 배치/반출 가정)':e.kind==='manufactureFunds'?(e.randomEvidence?'확률 제조':'확정 제조')+' 부족액 '+step.funds+' 조건부 확보 → '+label(e.recipe)+' × '+e.count+' (다음 제조에서 즉시 차감)':e.kind==='researchGrant'?'연구실 고정 생성물: '+label(e.research)+' → '+label(e.item)+' × '+e.quantity+' · 원본 상한 '+e.cap+' · 완료 단계 '+(e.sourceStep+1):e.kind==='eventGrant'?'이벤트 확정 지급: '+label(e.event)+' / '+label(e.item)+' × '+e.quantity+' · 원본 상한 '+e.cap+' · 발생 단계 '+(e.sourceStep+1):e.kind==='purchase'?'구매 원본: '+label(e.item)+' / '+e.cost+' (일반 노력 가정)':'시설 원본: '+label(e.facility)+' / '+e.function+' (건설 기능 가정)');}
    if(trace.conditional)node(li,'p','조건부: '+trace.notes.join(' / '));
    else if(trace.notes.length)node(li,'p',trace.notes.join(' / '));
  }
  $('completed').textContent=[...w.researched].sort().map(label).join('\n');
  $('disabled').textContent=[...w.disabled].sort().map(label).join('\n');
  $('export').value=JSON.stringify(session.exportRoute(),null,2);
}
function beginGuide(route){
  if(!route)return false;
  if(session.history().length&&!confirm('현재 진행 이력을 대체하고 연구 0개부터 안내할까요?'))return false;
  guide=guideRegisteredRoute(boundData,route);session=guide.session;index=makeForwardIndex(boundData);newly=new Set();
  return true;
}
let gapInventory=null;
function showTargets(){
  const q=$('target-search').value.trim().toLocaleLowerCase('ko'),host=$('target-results');host.replaceChildren();
  if(!pack){node(host,'p','등록 경로 묶음을 먼저 불러오세요.');return;}
  if(!coverage.size){node(host,'p','이전 형식 묶음: 경로 안내는 지원하지만 목표 연구 검색은 V2 묶음이 필요합니다.');return;}
  if(!q){node(host,'p','목표 연구 이름이나 내부 ID를 입력하세요.');return;}
  const ids=[...coverage.keys()].filter(id=>[id,name(id)].join(' ').toLocaleLowerCase('ko').includes(q))
    .sort((a,b)=>Number(b.toLocaleLowerCase('ko')===q)-Number(a.toLocaleLowerCase('ko')===q)||name(a).localeCompare(name(b),'ko'));
  node(host,'p',ids.length+'개 등록 연구 발견 기록 · 미검색 연구는 불가능 판정이 아닙니다.');
  const missing=(gapInventory?.rows||[]).filter(r=>[r.id,name(r.id)].join(' ').toLocaleLowerCase('ko').includes(q));
  for(const row of missing.slice(0,12)){
    const d=node(host,'details','');node(d,'summary',label(row.id)+' · 미발견 / '+GAP_LABELS[row.category]);
    if(row.item){node(d,'p','필요 표본: '+label(row.item)+' · 색인 공급: '+(row.supply.join(', ')||'현재 모델 미연결'));const s=boundData?.specimenSupplement?.items?.[row.item];if(s)node(d,'p','2.1 아이템 색인 보완 확인 · 구매 상세 제한 미추출 · 명시적 확정 제조식 '+s.manufacture.length+'개');}
    if(row.dependencies.length)node(d,'p','선행: '+row.dependencies.map(label).join(' / '));
    if(row.requires.length)node(d,'p','보호 조건: '+row.requires.map(label).join(' / '));
    if(row.unlockers.length)node(d,'p','직접 해금 출처: '+row.unlockers.map(label).join(' / '));
    if(row.lookup.length||row.free.length)node(d,'p','lookup / 무료 출처: '+[...row.lookup,...row.free.map(f=>f.source)].map(label).join(' / '));
    if(row.events.length)node(d,'p','이벤트/임무 출처: '+row.events.map(e=>label(e.source)).join(' / '));
    node(d,'p','등록 마지막 상태 중 폐쇄 '+row.disabledParents+'개 · 비교 후보 '+row.rankedParents.length+'개 (불가능 판정 아님)');
  }
  if(missing.length>12)node(host,'p','미발견 연구 '+missing.length+'종 중 12종 표시. 검색어를 구체화하세요.');
  for(const id of ids.slice(0,20)){
    const group=node(host,'details','');group.open=ids.length===1||id.toLocaleLowerCase('ko')===q;
    const rows=coverage.get(id);
    node(group,'summary',label(id)+' · '+rows.length+'개 등록 경로');
    for(const hit of rows.slice(0,8)){
      const line=node(group,'p',hit.name+' · '+hit.step+'단계에서 첫 발견 · '+(hit.activeAtEnd?'마지막까지 활성':'경로 마지막에는 비활성')+' · 난이도 '+hit.allowedDifficulties.join('/'));
      const routeInfo=pack.routes.find(r=>r.candidateId===hit.candidateId);
      if(routeInfo?.branchChoice){const b=routeInfo.branchChoice;node(group,'p','독립 분기: 기존 '+(b.originalStep.research||b.originalStep.id||b.originalStep.type)+' 대신 '+label(b.target)+' · 공통 '+routeInfo.prefixLength+'단계 · 부모 최종 활성 중 미포함 '+routeInfo.parentActiveLost.length+'종 (기존 경로는 그대로 보존)');}
      if(routeInfo?.checkpoint){const c=routeInfo.checkpoint;node(group,'p','지급/자동 연구 독립 경로 · '+c.kind+' · 공통 '+routeInfo.prefixLength+'단계 · 원천 '+(c.source?label(c.source):'현재 연구 상태')+' (부모 경로 보존)');}
      button(line,'목표 연구까지 시작부터 재생',()=>{
        const route=pack.routes.find(r=>r.candidateId===hit.candidateId);
        if(!beginGuide(route))return;
        const result=advanceGuideToResearch(guide,id);render();
        setMessage(result.ok?'목표 활성 상태 도달: '+label(id)+' · '+result.step+'단계'+(result.pendingFree?' · 남은 무료 연구 지급을 처리해야 함':''):
          '목표 재생 중단: '+result.step+'단계 · '+result.reason);
      });
    }
    if(rows.length>8)node(group,'p','나머지 '+(rows.length-8)+'개 경로는 등록 경로 선택 목록에서 확인할 수 있습니다.');
  }
  if(ids.length>20)node(host,'p','검색어를 구체화하면 나머지 연구를 확인할 수 있습니다.');
}
async function init(){
  const [raw,cat]=await Promise.all([loadRuntime('../../data/soldiers-modern-index.json'),loadRuntime('../../data/soldier-source-catalog.json')]);
  catalog=cat;data=prepareForwardData(raw,cat);index=makeForwardIndex(data);session=newForwardSession(data);
  $('controls').hidden=false;render();setMessage('2.1 연구 재생 원본 출처 해시 일치. 시작 상태는 연구 0개의 조건부 모형입니다.');
  for(const id of ['query','kind'])$(id).addEventListener('input',()=>{limit=80;render();});
  $('more').onclick=()=>{limit+=80;render();};
  $('undo').onclick=()=>{if(guide)guide.undo();else session.undo();newly=new Set();setMessage('직전 단계 되돌림');render();};
  $('set-difficulty').onclick=()=>advance({type:'campaignContext',difficulty:Number($('difficulty').value),assumption:true});
  $('advance-month').onclick=()=>advance({type:'advanceMonth',month:Number($('month').value),assumeContinuity:true});
  $('import-button').onclick=()=>{try{
    const next=restoreForwardSession(boundData||data,JSON.parse($('import').value));session=next;guide=null;
    index=makeForwardIndex(boundData||data);newly=new Set();render();setMessage('경로 전체를 시작부터 시간순 재생했습니다.');
  }catch(e){setMessage('가져오기 거부: '+e.message);}};
  async function loadPack(input){
    const candidate=await input;
    const nextData=await bindRegisteredPack(data,catalog,candidate);
    pack=candidate;boundData=nextData;coverage=buildRegisteredCoverage(pack);
    gapInventory=classifyResearchGaps(makeTargetPlanner(nextData),pack);
    $('gap-status').textContent='미발견 '+gapInventory.remaining+'종 · '+Object.entries(gapInventory.counts).map(([k,n])=>GAP_LABELS[k]+' '+n).join(' / ');
    const select=$('registered-select');select.replaceChildren();
    for(const route of pack.routes){const option=node(select,'option',route.name+' · '+route.steps.length+'단계');option.value=route.candidateId;}
    $('guide-start').disabled=false;
    $('coverage-status').textContent='등록 경로 '+pack.routes.length+'개 · '+new Set(pack.routes.map(r=>r.profileId)).size+'개 출생처 · '+coverage.size+'개 연구 발견 기록 / '+Object.keys(index.rules).length+'개 원본 연구';
    showTargets();setMessage('등록 경로 '+pack.routes.length+'개 로딩. 출처와 단계 지문 일치.');
  }
  const originalForwardData=data;
  $('registered-load').onclick=async()=>{try{
    data=originalForwardData;
    const base=await fetch('./registered-routes.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status+' — 배포된 묶음이 없으면 생성기 산출 JSON을 직접 불러오세요.');return r.json();});
    let merged=base,notice='';
    try{
      const response=await fetch('./registered-expansions.json',{cache:'no-cache'});
      if(response.ok)merged=await mergeForwardExtensions(base,await response.json());
      else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice=' · 후속 확장 미연결: '+e.message;}
    try{
      const response=await fetch('./resource-expansions.json',{cache:'no-cache'});
      if(response.ok)merged=await mergeResourceExtensions(merged,await response.json(),data);
      else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 표본/시설 확장 미연결: '+e.message;}
    try{
      const response=await fetch('./event-expansions.json',{cache:'no-cache'});
      if(response.ok)merged=await mergeEventExtensions(merged,await response.json(),data);
      else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 이벤트/임무 확장 미연결: '+e.message;}
    try{
      const response=await fetch('./spawn-expansions.json',{cache:'no-cache'});
      if(response.ok){
        const extra=await response.json();
        const grantData=bindResearchGrantIndex(data,await loadRuntime('../../data/research-v2-index.json'));
        merged=await mergeSpawnExtensions(merged,extra,grantData);data=grantData;
      }else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 연구 생성물 확장 미연결: '+e.message;}
    try{
      const response=await fetch('./manufacture-expansions.json',{cache:'no-cache'});
      if(response.ok)merged=await mergeManufactureExtensions(merged,await response.json(),data);
      else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 제조 표본 확장 미연결: '+e.message;}
    try{
      const response=await fetch('./branch-expansions.json',{cache:'no-cache'});
      if(response.ok)merged=await mergeBranchExtensions(merged,await response.json(),data);
      else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 대체 분기 미연결: '+e.message;}
    try{
      const response=await fetch('./target-expansions.json',{cache:'no-cache'});
      if(response.ok)merged=await mergeTargetExtensions(merged,await response.json(),data);
      else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 집중 연구 확장 미연결: '+e.message;}
    try{
      const response=await fetch('./adaptive-expansions.json',{cache:'no-cache'});
      if(response.ok)merged=await mergeAdaptiveExtensions(merged,await response.json(),data);
      else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 적응형 연구 확장 미연결: '+e.message;}
    try{
      const response=await fetch('./reward-expansions.json',{cache:'no-cache'});
      if(response.ok)merged=await mergeRewardExtensions(merged,await response.json(),data);
      else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 지급/자동 연구 확장 미연결: '+e.message;}
    try{
      const response=await fetch('./specimen-expansions.json',{cache:'no-cache'});
      if(response.ok){
        const [items,recipes]=await Promise.all([loadRuntime('../../data/items-v2-index.json'),loadRuntime('../../data/manufacture-v2-index.json')]);
        const enriched=bindSpecimenSupply(data,items,recipes);
        merged=await mergeSpecimenExtensions(merged,await response.json(),enriched);data=enriched;
      }else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 표본 공급 색인 미연결: '+e.message;}
    try{
      const response=await fetch('./random-expansions.json',{cache:'no-cache'});
      if(response.ok){
        const randomData=bindRandomSpecimenRecipes(data,await loadRuntime('../../data/manufacture-v2-index.json'));
        merged=await mergeRandomExtensions(merged,await response.json(),randomData);data=randomData;
      }else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · 확률 제조 확장 미연결: '+e.message;}
    try{
      const response=await fetch('./adaptive-expansions-v16.json',{cache:'no-cache'});
      if(response.ok){
        const extra=await response.json();
        const next=await mergeAdaptiveExtensions(merged,extra,data);
        merged={...next,adaptiveV16Summary:extra.summary,adaptiveExtensionSummary:merged.adaptiveExtensionSummary};
      }else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · V16 후속 연구 미연결: '+e.message;}
    try{
      const response=await fetch('./reward-expansions-v17.json',{cache:'no-cache'});
      if(response.ok){
        const extra=await response.json(),next=await mergeRewardExtensions(merged,extra,data);
        merged={...next,rewardV17Summary:extra.summary,rewardExtensionSummary:merged.rewardExtensionSummary};
      }else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · V17 지급/자동 연구 미연결: '+e.message;}
    try{
      const response=await fetch('./reward-expansions-v20.json',{cache:'no-cache'});
      if(response.ok){
        const extra=await response.json(),next=await mergeRewardExtensions(merged,extra,data);
        merged={...next,rewardV20Summary:extra.summary,rewardExtensionSummary:merged.rewardExtensionSummary};
      }else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · V20 지급/자동 연구 미연결: '+e.message;}
    try{
      const response=await fetch('./reward-expansions-v21.json',{cache:'no-cache'});
      if(response.ok){
        const extra=await response.json(),next=await mergeRewardExtensions(merged,extra,data);
        merged={...next,rewardV21Summary:extra.summary,rewardExtensionSummary:merged.rewardExtensionSummary};
      }else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · V21 자동 연구 연쇄 미연결: '+e.message;}
    try{
      const response=await fetch('./adaptive-expansions-v22.json',{cache:'no-cache'});
      if(response.ok){
        const extra=await response.json(),next=await mergeAdaptiveExtensions(merged,extra,data);
        merged={...next,adaptiveV22Summary:extra.summary,adaptiveExtensionSummary:merged.adaptiveExtensionSummary};
      }else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · V22 공통 병목 연구 미연결: '+e.message;}
    try{
      const response=await fetch('./adaptive-expansions-v23.json',{cache:'no-cache'});
      if(response.ok){
        const extra=await response.json(),next=await mergeAdaptiveExtensions(merged,extra,data);
        merged={...next,adaptiveV23Summary:extra.summary,adaptiveExtensionSummary:merged.adaptiveExtensionSummary};
      }else if(response.status!==404)throw Error('HTTP '+response.status);
    }catch(e){notice+=' · V23 자원 연계 연구 미연결: '+e.message;}
    await loadPack(Promise.resolve(merged));
    if(merged.adaptiveV23Summary){const s=merged.adaptiveV23Summary;node($('coverage-status'),'span',' · V23 자원 연계 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종');}
    if(merged.adaptiveV22Summary){const s=merged.adaptiveV22Summary;node($('coverage-status'),'span',' · V22 공통 병목 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종');}
    if(merged.rewardV21Summary){const s=merged.rewardV21Summary;node($('coverage-status'),'span',' · V21 자동 연구 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종');}
    if(merged.rewardV20Summary){const s=merged.rewardV20Summary;node($('coverage-status'),'span',' · V20 지급/자동 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종');}
    if(merged.rewardV17Summary){const s=merged.rewardV17Summary;node($('coverage-status'),'span',' · V17 지급/자동 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종');}
    if(merged.adaptiveV16Summary){const s=merged.adaptiveV16Summary;node($('coverage-status'),'span',' · V16 후속 연구 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종');}
    if(merged.extensionSummary)node($('coverage-status'),'span',' · 후속 확장 신규 연구 '+merged.extensionSummary.newDiscoveries+'개');
    if(merged.resourceExtensionSummary){const s=merged.resourceExtensionSummary;node($('coverage-status'),'span',' · 추가 확장 신규 연구 '+s.newDiscoveries+'개 · 자원 연결 '+s.resourceRoutes+'경로 / 일반 후속 '+s.bridgeRoutes+'경로 · 이벤트 확정 지급 '+s.eventGrantActions+'단계');}
    if(merged.eventExtensionSummary){const s=merged.eventExtensionSummary;node($('coverage-status'),'span',' · 이벤트/임무 신규 연구 '+s.newDiscoveries+'개 / '+s.extensionRoutes+'경로');}
    if(merged.spawnExtensionSummary){const s=merged.spawnExtensionSummary;node($('coverage-status'),'span',' · 연구 생성물 신규 연구 '+s.newDiscoveries+'개 / '+s.extensionRoutes+'경로 · 지급 '+s.grantActions+'단계');}
    if(merged.manufactureExtensionSummary){const s=merged.manufactureExtensionSummary;node($('coverage-status'),'span',' · 확정 제조 신규 연구 '+s.newDiscoveries+'개 / '+s.extensionRoutes+'경로 · 제조 '+s.manufactureActions+'단계');}
    if(merged.branchExtensionSummary){const s=merged.branchExtensionSummary;node($('coverage-status'),'span',' · 대체 분기 '+s.extensionRoutes+'경로 / 신규 연구 '+s.newDiscoveries+'개 (무료 '+s.freeBranches+' / 폐쇄 '+s.closureBranches+')');}
    if(merged.targetExtensionSummary){const s=merged.targetExtensionSummary;node($('coverage-status'),'span',' · 집중 연구 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종');}
    if(merged.adaptiveExtensionSummary){const s=merged.adaptiveExtensionSummary;node($('coverage-status'),'span',' · 적응형 확장 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종 · 신규 부모 재활용 '+s.chainedRoutes+'경로');}
    if(merged.rewardExtensionSummary){const s=merged.rewardExtensionSummary;node($('coverage-status'),'span',' · 지급/자동 연구 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종 · 과거 분기 '+s.historicalRoutes+'경로');}
    if(merged.specimenExtensionSummary){const s=merged.specimenExtensionSummary;node($('coverage-status'),'span',' · 표본 출처 확장 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종 · 보완 물품 '+s.newlyIndexedItems+'종');}
    if(merged.randomExtensionSummary){const s=merged.randomExtensionSummary;node($('coverage-status'),'span',' · 확률 제조 '+s.extensionRoutes+'경로 / 신규 '+s.newDiscoveries+'종 · 색인 결과 '+s.indexedOutcomes+'개');}
    if(notice)setMessage($('message').textContent+notice);
  }catch(e){setMessage('등록 경로 로딩 실패: '+e.message);}};
  $('registered-file').onchange=async()=>{try{
    const file=$('registered-file').files[0];if(!file)return;
    await loadPack(file.text().then(JSON.parse));
  }catch(e){setMessage('등록 경로 파일 거부: '+e.message);}};
  $('guide-start').onclick=()=>{
    const route=pack.routes.find(r=>r.candidateId===$('registered-select').value);if(!route)return;
    if(!beginGuide(route))return;render();
    setMessage('등록 경로 시작: '+route.name+' · 모집/시술/제조 등 원본 맥락 유지');
  };
  $('guide-next').onclick=()=>{
    if(!guide)return;
    const before=new Set(forwardCandidates(index,session.current()).map(key));
    const result=guide.advance();
    if(!result.ok){setMessage('등록 경로 '+(guide.cursor()+1)+'단계 중단: '+result.reason);return;}
    newly=new Set(forwardCandidates(index,session.current()).map(key).filter(k=>!before.has(k)));render();
    setMessage(guide.next()?'등록 단계 재생 승인':'등록 경로 마지막 단계 도달 (게임 승리 또는 전체 연구 완료 아님)');
  };
  $('guide-stop').onclick=()=>{guide=null;render();setMessage('안내 종료. 현재 재생 상태에서 자유 탐색을 계속할 수 있습니다.');};
  $('target-search').addEventListener('input',showTargets);
  if(targetParam){$('target-search').value=targetParam;$('registered-load').click();}
  $('copy').onclick=()=>{ $('export').select();navigator.clipboard?.writeText($('export').value).catch(()=>{}); };
}
init().catch(e=>setMessage('정방향 연구 원본 로딩 실패: '+e.message));
