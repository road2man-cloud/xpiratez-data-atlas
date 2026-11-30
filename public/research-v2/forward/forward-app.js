import {getLogicalResearchRoute,renderLogicalResearchTimeline,externalSpecimenAssumptions} from '../../soldiers/modern/logical-research-route.js?v=20261201-four-root-4';
import {renderResearchRootTree} from '../../soldiers/modern/research-root-tree.mjs?v=20261201-four-root-4';
import {loadRuntime} from '../../db-runtime.js';
import {prepareForwardData,makeForwardIndex,forwardCandidates,newForwardSession,restoreForwardSession,directlyReady} from './forward-core.js?v=20261130-item-event-1';
import {bindRegisteredPack,guideRegisteredRoute,buildRegisteredCoverage,advanceGuideToResearch} from './registered-routes.js?v=20261130-event-timeline-5';
import {mountRootRouteBrowser} from './root-route-browser.mjs?v=20261201-four-root-4';
import {auditStartGeography,startGeographyIds} from '../../soldiers/modern/start-geography.mjs';
const $=id=>document.getElementById(id);
const node=(parent,tag,text)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
const button=(parent,label,handler)=>{const e=node(parent,'button',label);e.type='button';e.onclick=handler;return e;};
const names={lab:'연구실 후보',repeat:'반복 연구 후보',event:'이벤트 지급 가정',mission:'임무 승리 지급 가정',free:'즉시 무료 연구 지급'};
let data,index,session,catalog,canonicalBusy=false,limit=80,previous=new Set(),newly=new Set(),guide=null,pack=null,boundData=null,coverage=new Map();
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
function stepLabel(step){return step.type+' · '+(step.id||step.research||step.transform||step.profile||step.item||step.event||step.source||(step.month??''));}
function render(){
  $('canonical-result').textContent='';
  const w=session.current(),history=session.chronologicalHistory();
  const compatible=step=>!startGeographyIds(step).length||auditStartGeography([...history.map(h=>h.step),step]).kind==='compatible';
  const itemRewards=(session.itemRewards?.()||[]).filter(r=>compatible(r.step)),frontier=forwardCandidates(index,w).filter(c=>compatible(c.step));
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
  if(itemRewards.length){
    const rewardPanel=node($('results'),'section','');
    node(rewardPanel,'h3','수령 가능한 고정 아이템 보상');
    for(const reward of itemRewards){
      const row=node(rewardPanel,'p','원천 '+label(reward.source)+' · '+Object.entries(reward.items).map(([id,n])=>label(id)+' ×'+n).join(', '));
      const action=button(row,'보상 수령 (운송 완료 가정)',()=>advance(reward.step));
      action.disabled=!!guide;
    }
  }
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
  renderResearchRootTree($('canonical-research-root-tree'),history,name,index.rules,{candidates:guide?[]:frontier,onAdvance:advance});
  renderLogicalResearchTimeline($('history'),history,name,data.researchRules);
  $('completed').textContent=[...w.researched].sort().map(label).join('\n');
  $('disabled').textContent=[...w.disabled].sort().map(label).join('\n');
  $('export').value=JSON.stringify(session.exportRoute(),null,2);
}
// Deep links and detail pages use the same canonical route generator.
function exactTarget(value){
 const q=String(value||'').trim();
 if(Object.hasOwn(data.researchRules,q))return q;
 const folded=q.toLocaleLowerCase('ko');
 const matches=Object.keys(data.researchRules).filter(id=>id.toLocaleLowerCase('ko')===folded||name(id).toLocaleLowerCase('ko')===folded);
 return matches.length===1?matches[0]:null;
}
async function runCanonicalTarget(value,{initial=false}={}){
 if(canonicalBusy)return false;
 const id=exactTarget(value);
 if(!id){setMessage('목표 연구를 하나로 특정할 수 없습니다. 정확한 연구명 또는 내부 ID를 입력하세요.');return false;}
 if(!initial&&session.history().length&&!confirm('현재 진행 이력을 대체하고 공통 엔진으로 게임 시작부터 재생할까요?'))return false;
 canonicalBusy=true;$('canonical-target').disabled=true;
 setMessage('공통 순방향 연구경로 계산 중: '+label(id));
 await new Promise(resolve=>setTimeout(resolve,0));
 try{
  const {result}=getLogicalResearchRoute(data,id);
  const next=newForwardSession(data);
  let failure=null;
  for(const {step} of result.history||[]){
   const applied=next.append(step);
   if(!applied.ok){failure=applied.reason;break;}
  }
  const w=next.current();
  const ready=result.kind==='conditional-replayed'&&!failure&&w.researched.has(id)&&!w.disabled.has(id)&&!w.pendingFree;
  session=next;guide=null;index=makeForwardIndex(data);previous=new Set();newly=new Set();limit=80;
  $('target-search').value=id;
  render();
  const reason=failure||result.reason||(w.pendingFree?'무료 연구 지급 미처리':'목표 활성 상태 미도달');
  const external=externalSpecimenAssumptions(next.chronologicalHistory());
  const caveat=external.length?' · 실물 확보 미해결: '+external.map(x=>label(x.id)+' ×'+x.count).join(' / '):'';
  const message=ready?'목표 연구 활성 상태 도달: '+label(id)+' · '+next.history().length+'단계 · 조건부 순방향 재생 (실제 게임 인증 아님)':'목표 연구 미해결: '+label(id)+' · '+next.history().length+'단계까지 표시 · '+reason;
  setMessage(message+caveat);$('canonical-result').textContent=message+caveat;
  $('canonical-result').dataset.externalSpecimenStatus=external.length?'assumed':'no-external-item-injection';
  $('history-heading').scrollIntoView({block:'start'});
  return ready;
 }catch(e){setMessage('목표 연구 경로 생산 실패: '+e.message);return false;}
 finally{canonicalBusy=false;$('canonical-target').disabled=false;}
}
function beginGuide(route){
  if(!route)return false;
  if(session.history().length&&!confirm('현재 진행 이력을 대체하고 연구 0개부터 안내할까요?'))return false;
  guide=guideRegisteredRoute(boundData,route);session=guide.session;index=makeForwardIndex(boundData);newly=new Set();
  return true;
}
function showCanonicalMatches(){
 const q=$('target-search').value.trim().toLocaleLowerCase('ko'),host=$('canonical-matches');
 host.replaceChildren();
 if(!q)return;
 const ids=Object.keys(data.researchRules).filter(id=>[id,name(id)].join(' ').toLocaleLowerCase('ko').includes(q))
 .sort((a,b)=>Number(b.toLocaleLowerCase('ko')===q)-Number(a.toLocaleLowerCase('ko')===q)||name(a).localeCompare(name(b),'ko'));
 node(host,'p',ids.length+'개 원본 연구 검색 결과');
 for(const id of ids.slice(0,20))button(host,label(id),()=>void runCanonicalTarget(id));
 if(ids.length>20)node(host,'p','검색어를 구체화하면 나머지 연구를 확인할 수 있습니다.');
}
function showTargets(){
  const q=$('target-search').value.trim().toLocaleLowerCase('ko'),host=$('target-results');host.replaceChildren();
  if(!pack){node(host,'p','등록 경로 묶음을 먼저 불러오세요.');return;}
  if(!coverage.size){node(host,'p','이전 형식 묶음: 경로 안내는 지원하지만 목표 연구 검색은 V2 묶음이 필요합니다.');return;}
  if(!q){node(host,'p','목표 연구 이름이나 내부 ID를 입력하세요.');return;}
  const ids=[...coverage.keys()].filter(id=>[id,name(id)].join(' ').toLocaleLowerCase('ko').includes(q))
    .sort((a,b)=>Number(b.toLocaleLowerCase('ko')===q)-Number(a.toLocaleLowerCase('ko')===q)||name(a).localeCompare(name(b),'ko'));
  node(host,'p',ids.length+'개 등록 연구 발견 기록 · 미검색 연구는 불가능 판정이 아닙니다.');
  for(const id of ids.slice(0,20)){
    const group=node(host,'details','');group.open=ids.length===1||id.toLocaleLowerCase('ko')===q;
    const rows=coverage.get(id);
    node(group,'summary',label(id)+' · '+rows.length+'개 등록 경로');
    for(const hit of rows.slice(0,8)){
      const line=node(group,'p',hit.name+' · '+hit.step+'단계에서 첫 발견 · '+(hit.activeAtEnd?'마지막까지 활성':'경로 마지막에는 비활성')+' · 난이도 '+hit.allowedDifficulties.join('/'));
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
  const rootHost=document.createElement('section');
  const evidence=document.createElement('details');
  evidence.className='forward-panel';
  evidence.open=false;node(evidence,'summary','저장된 시작 연구별 분기 탐색 (보조 자료)');
  rootHost.id='root-route-browser';
  evidence.append(rootHost);
  const primary=$('history-heading').closest('section');
  if(primary)$('controls').prepend(primary);
  $('controls').append(evidence);
  mountRootRouteBrowser({host:rootHost,data,newSession:newForwardSession,name,onReplay(next,tree,id){
    if(session.history().length&&!confirm('현재 진행 이력을 생산된 연구경로로 대체할까요?'))return false;
    session=next;guide=null;index=makeForwardIndex(data);previous=new Set();newly=new Set();limit=80;
    render();setMessage('생산 연구경로 재생 완료: '+label(tree.root.id)+' #'+id+' · 현재 상태에서 자유 탐색 가능');
    return true;
  }});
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
    const eligible=candidate.routes.filter(route=>auditStartGeography(route.steps).kind==='compatible');
    const withheld=candidate.routes.length-eligible.length;
    pack={...candidate,routes:eligible};boundData=nextData;coverage=buildRegisteredCoverage(pack);
    const select=$('registered-select');select.replaceChildren();
    for(const route of pack.routes){const option=node(select,'option',route.name+' · '+route.steps.length+'단계');option.value=route.candidateId;}
    $('guide-start').disabled=!pack.routes.length;
    $('coverage-status').textContent='등록 경로 '+pack.routes.length+'개 · '+new Set(pack.routes.map(r=>r.profileId)).size+'개 출생처 · '+coverage.size+'개 연구 발견 기록 / '+Object.keys(index.rules).length+'개 원본 연구 · 시작 지리 미해결 '+withheld+'개 보류';
    showTargets();setMessage('등록 경로 '+pack.routes.length+'개 로딩. 출처와 단계 지문 일치.');
  }
  $('registered-load').onclick=async()=>{try{
    await loadPack(fetch('./registered-routes.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status+' — 배포된 묶음이 없으면 생성기 산출 JSON을 직접 불러오세요.');return r.json();}));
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
  $('target-search').addEventListener('input',()=>{showCanonicalMatches();showTargets();});
  $('canonical-target').onclick=()=>void runCanonicalTarget($('target-search').value);
  if(targetParam){$('target-search').value=targetParam;showCanonicalMatches();void runCanonicalTarget(targetParam,{initial:true});}
  $('copy').onclick=()=>{ $('export').select();navigator.clipboard?.writeText($('export').value).catch(()=>{}); };
}
init().catch(e=>setMessage('정방향 연구 원본 로딩 실패: '+e.message));
