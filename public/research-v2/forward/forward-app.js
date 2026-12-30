import {getLogicalResearchRoute,continueLogicalResearchRoute,renderLogicalResearchTimeline,externalSpecimenAssumptions} from '../../soldiers/modern/logical-research-route.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {renderCompletionPath,mountCompletionSearch} from '../../soldiers/modern/research-completion-view-v6.js?v=20261202-primary-completion-2';
import {renderResearchRootTree,START_ROOTS} from '../../soldiers/modern/research-root-tree.mjs?v=20261201-free-tickets-1';
import {loadRuntime} from '../../db-runtime.js?v=xpz-c-whole-candidate-54-10';
import {prepareForwardData,makeForwardIndex,forwardCandidates,newForwardSession,restoreForwardSession,directlyReady} from './forward-core.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {bindRegisteredPack,guideRegisteredRoute,buildRegisteredHints,auditRegisteredRoute,buildRegisteredCoverage,advanceGuideToResearch} from './registered-routes.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {mountRootRouteBrowser} from './root-route-browser.mjs?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {auditStartGeography,startGeographyIds} from '../../soldiers/modern/start-geography.mjs';
const $=id=>document.getElementById(id);
const node=(parent,tag,text)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
const button=(parent,label,handler)=>{const e=node(parent,'button',label);e.type='button';e.onclick=handler;return e;};
const names={lab:'연구실 후보',repeat:'반복 연구 후보',event:'이벤트 지급 가정',mission:'임무 승리 지급 가정',free:'즉시 무료 연구 지급'};
let data,rawResearchData,index,session,catalog,canonicalBusy=false,limit=80,previous=new Set(),newly=new Set(),guide=null,pack=null,boundData=null,coverage=new Map();
let registeredHints=new Map(),registeredAudits=new Map(),auditBusy=null,withheldRegistered=0,registeredLoadSerial=0;
const branches=new Map();let branchSerial=0;
const targetParam=new URL(location.href).searchParams.get('target');
const name=id=>catalog.names?.[id]||id;
const label=id=>name(id)+' · '+id;
const key=c=>JSON.stringify(c.step);
function setMessage(s){$('message').textContent=s;}
function advance(step){
  if(canonicalBusy)return false;
  if(guide){setMessage('등록 경로 안내 중에는 다음 등록 단계 또는 안내 종료를 선택하세요.');return false;}
  const before=new Set(forwardCandidates(index,session.current()).map(key));
  const result=session.append(step);
  if(!result.ok){setMessage('단계 미승인: '+result.reason);return false;}
  previous=before;newly=new Set(forwardCandidates(index,session.current()).map(key).filter(k=>!previous.has(k)));
  setMessage('시간순 재생 승인 (실제 플레이 인증 아님).');limit=80;render();return true;
}
// Branch snapshots are full action ledgers, never merged research sets.
function saveBranch(){
  const record=session.exportRoute();
  if(!record.steps.length)return null;
  const id=++branchSerial;
  const first=record.steps.find(s=>s.type==='research'&&START_ROOTS.includes(s.id));
  branches.set(id,{record,input:index.data,title:(first?name(first.id):'독립 출발')+' · '+record.steps.length+'단계'});
  return id;
}
function activateBranch(next,input,message){
  session=next;guide=null;index=makeForwardIndex(input);previous=new Set();newly=new Set();limit=80;
  render();setMessage(message);
}
function startRoot(id){
  if(canonicalBusy||guide||!START_ROOTS.includes(id))return;
  try{
    const next=newForwardSession(data),idx=makeForwardIndex(data);
    const candidate=()=>forwardCandidates(idx,next.current()).find(c=>c.id===id&&c.kind==='lab');
    let c=candidate();if(!c)throw Error('초기 연구 후보 없음');
    const missing=c.missing||{},items=missing.items||{},functions=missing.functions||[];
    if(Object.keys(items).length||functions.length){
      const a=next.append({type:'externalInputs',items,functions,assumption:true,reason:'초기 연구 필요 조건 확보 가정: '+id});
      if(!a.ok)throw Error(a.reason);
      c=candidate();if(!c||Object.keys(c.missing?.items||{}).length||c.missing?.functions?.length)throw Error('초기 연구 조건 미충족');
    }
    const a=next.append(c.step);if(!a.ok)throw Error(a.reason);
    saveBranch();
    activateBranch(next,data,'독립 시작: '+label(id)+' · 이전 경로 보존 · 무료 지급은 다음 단계에서 처리');
  }catch(e){setMessage('독립 분기 시작 거부: '+e.message);}
}
function switchBranch(id){
  if(canonicalBusy||guide)return;
  const saved=branches.get(id);if(!saved)return;
  try{
    const next=restoreForwardSession(saved.input,saved.record);
    saveBranch();branches.delete(id);
    activateBranch(next,saved.input,'보존 경로 전체 재생 완료: '+saved.title);
  }catch(e){setMessage('보존 분기 재생 거부: '+e.message);}
}
function forkAt(count){
  if(canonicalBusy||guide)return;
  const record=session.exportRoute(),input=index.data;
  if(!Number.isInteger(count)||count<0||count>=record.steps.length)return;
  try{
    const next=restoreForwardSession(input,{...record,steps:record.steps.slice(0,count)});
    saveBranch();
    activateBranch(next,input,'행동 #'+count+'까지 독립 재생 · 기존 경로 보존 · 대체 후보를 선택하세요.');
  }catch(e){setMessage('분기 재생 거부: '+e.message);}
}
function renderBranches(history){
  const host=$('live-branch-controls');if(!host)return;
  host.replaceChildren();
  node(host,'h3','현재 경로에서 대체 분기 탐색');
  node(host,'p','분기 전환 전 현재 경로를 보존하며, 선택한 원장의 모든 행동을 처음부터 재생합니다. 보존은 이 페이지가 열려 있는 동안 유지됩니다.');
  const select=node(host,'select','');select.setAttribute('aria-label','분기 시작 행동');
  for(let i=history.length-1;i>=0;i--){
    const o=node(select,'option',i?'#'+i+' '+stepLabel(history[i-1].step):'게임 시작');o.value=String(i);
  }
  const fork=button(host,'선택 시점에서 새 분기',()=>forkAt(Number(select.value)));fork.disabled=!!guide||canonicalBusy||!history.length;
  if(branches.size){
    const d=node(host,'details','');d.open=true;node(d,'summary','보존된 독립 경로 '+branches.size+'개');
    for(const [id,b] of branches){
      const row=node(d,'p','');
      const action=button(row,b.title+' 다시 재생',()=>switchBranch(id));action.disabled=!!guide||canonicalBusy;
      button(row,'보존 삭제',()=>{branches.delete(id);renderBranches(history);});
    }
  }
}
function stepLabel(step){return step.type+' · '+(step.id||step.research||step.transform||step.profile||step.item||step.event||step.source||(step.month??''));}
function render(){
  $('canonical-result').textContent='';
  const w=session.current(),history=session.chronologicalHistory();
  const compatible=step=>!startGeographyIds(step).length||auditStartGeography([...history.map(h=>h.step),step]).kind==='compatible';
  const itemRewards=(session.itemRewards?.()||[]).filter(r=>compatible(r.step)),frontier=forwardCandidates(index,w).filter(c=>compatible(c.step));
  $('summary').textContent='원본 연구 '+Object.keys(index.rules).length+'개 · 현재 완료 '+w.researched.size+'개 · 배제 '+w.disabled.size+'개 · '+history.length+'단계 · '+w.month+'개월차';
  $('pending').textContent=w.pendingFree?'무료 연구 지급을 먼저 처리해야 다음 단계로 진행할 수 있습니다: '+label(w.pendingFree.source):'연구를 한 단계씩 진행하면 아래 후보가 다시 계산됩니다.';
  $('undo').disabled=!history.length||canonicalBusy;
  $('continue-target').disabled=!history.length||!!guide||canonicalBusy;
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
  $('more').hidden=rows.length<=limit;
  if(!rows.length)node($('results'),'p','현재 검색 조건의 후보 없음. 최종 완료나 도달 불가능을 뜻하지 않습니다.');
  renderResearchRootTree($('canonical-research-root-tree'),history,name,index.rules,{
    candidates:guide?[]:frontier,visibleCandidates:guide?[]:rows.slice(0,limit),onAdvance:guide?null:advance,
    activeResearch:new Set([...w.researched].filter(id=>!w.disabled.has(id))),discoveredResearch:w.researched,newlyOpened:newly,researchHref:id=>'../?id='+encodeURIComponent(id),
    startCandidates:guide?[]:forwardCandidates(makeForwardIndex(data),newForwardSession(data).current()),
    onStartRoot:guide?null:startRoot
  });
  renderBranches(history);
  const actionList=$('history'),ledger=actionList.closest('details');
  // Reuse the existing live history and its authoritative completion events.
  // Create the primary host here as well for cached older entry HTML.
  let completionHost=$('primary-research-completion');
  if(!completionHost){
    completionHost=document.createElement('section');
    completionHost.id='primary-research-completion';
    ledger.before(completionHost);
    ledger.open=false;
  }
  const query=completionHost.querySelector('[data-completion-query]')?.value||'';
  const sequence=completionHost.querySelector('[data-completion-sequence]')?.value||'';
  renderLogicalResearchTimeline(actionList,history,name,data.researchRules);
  renderCompletionPath(completionHost,history,name,{unresolved:!!w.pendingFree,onAction:index=>{
    ledger.open=true;const row=actionList.children[index-1];
    if(row){row.hidden=false;row.scrollIntoView?.({block:'nearest'});}
  }});
  mountCompletionSearch(completionHost,actionList,history,name,{unresolved:!!w.pendingFree,primaryList:completionHost.querySelector('.research-completion-primary'),query,sequence});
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
 canonicalBusy=true;$('canonical-target').disabled=true;$('continue-target').disabled=true;$('undo').disabled=true;
 setMessage('공통 순방향 연구경로 계산 중: '+label(id));
 await new Promise(resolve=>setTimeout(resolve,0));
 try{
  // Match research detail input and catalog, rather than a separately prepared cache entry.
  const {result}=getLogicalResearchRoute(rawResearchData,id,catalog);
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
 finally{canonicalBusy=false;$('canonical-target').disabled=false;$('undo').disabled=!session.history().length;$('continue-target').disabled=!session.history().length||!!guide;renderBranches(session.chronologicalHistory());}
}
async function runCurrentTarget(value){
 if(canonicalBusy||guide||!session.history().length)return false;
 const id=exactTarget(value);
 if(!id){setMessage('정확한 목표 연구명 또는 내부 ID를 입력하세요.');return false;}
 const start=session,input=index.data;
 canonicalBusy=true;$('canonical-target').disabled=true;$('continue-target').disabled=true;$('undo').disabled=true;
 setMessage('현재 분기에 이어 목표 연구 계산 중: '+label(id));
 await new Promise(resolve=>setTimeout(resolve,0));
 try{
  if(session!==start||guide)throw Error('계산 시작 전 분기가 변경되었습니다.');
  const r=continueLogicalResearchRoute(start,input,id);
  if(!r.ok){const msg='현재 분기 목표 미해결: '+label(id)+' · '+r.reason+' · 기존 '+r.prefixLength+'단계 보존';setMessage(msg);$('canonical-result').textContent=msg;return false;}
  if(r.appended)saveBranch();
  activateBranch(r.session,input,'현재 분기에서 목표 활성 상태 도달: '+label(id));
  $('target-search').value=id;
  const external=externalSpecimenAssumptions(session.chronologicalHistory()).filter(x=>x.index>r.prefixLength);
  const msg='현재 분기 '+r.prefixLength+'단계 유지 · '+r.appended+'단계 추가 · '+label(id)+' 활성 상태 도달 (조건부 재생, 실제 게임 인증 아님)'+
   (external.length?' · 새 외부 실물 확보 가정: '+external.map(x=>label(x.id)+' ×'+x.count).join(' / '):'');
  setMessage(msg);$('canonical-result').textContent=msg;
  $('history-heading').scrollIntoView({block:'start'});
  return true;
 }catch(e){setMessage('현재 분기 목표 계산 실패: '+e.message);return false;}
 finally{canonicalBusy=false;$('canonical-target').disabled=false;$('undo').disabled=!session.history().length;$('continue-target').disabled=!session.history().length||!!guide;renderBranches(session.chronologicalHistory());}
}
function beginGuide(route){
  if(canonicalBusy||!route)return false;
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
function refreshRegisteredStatus(){
 if(!pack)return;
 const values=[...registeredAudits.values()],matched=values.filter(x=>x.kind==='matched').length,recomputed=values.filter(x=>x.kind==='recomputed').length,unresolved=values.filter(x=>x.kind==='unresolved').length;
 const checked=matched+recomputed+unresolved;
 const node=$('coverage-status');node.dataset.verified=String(matched+recomputed);node.dataset.recomputed=String(recomputed);node.dataset.unresolved=String(unresolved);node.dataset.pending=String(pack.routes.length-checked);
 node.textContent='등록 경로 '+pack.routes.length+'개 · 현재 독립 재생 '+(matched+recomputed)+'개 (저장 일치 '+matched+' / 저장 불일치 재계산 '+recomputed+') · 재생 미해결 '+unresolved+'개 · 미검증 '+(pack.routes.length-checked)+'개 · 현재 확인된 연구 발견 '+coverage.size+'개 / 원본 연구 '+Object.keys(index.rules).length+'개 · 시작 지리 미해결 '+withheldRegistered+'개 보류';
 $('registered-verify').disabled=!!auditBusy||!pack.routes.length;
}
async function verifyRegistered(route){
 if(!pack||!route||auditBusy)return;
 const existing=registeredAudits.get(route.candidateId);
 if(existing)return;
 const selectedPack=pack,selectedData=boundData,token={route};
 auditBusy=token;refreshRegisteredStatus();showTargets();
 const notice=$('registered-audit-message');
 notice.textContent='독립 재생 중: '+route.name+' · 0/'+route.steps.length;
 try{
  const audit=await auditRegisteredRoute(selectedData,route,{shouldContinue:()=>pack===selectedPack&&auditBusy===token,onProgress:(done,total)=>{notice.textContent='독립 재생 중: '+route.name+' · '+done+'/'+total;}});
  if(pack!==selectedPack||auditBusy!==token||audit.kind==='cancelled')return;
  registeredAudits.set(route.candidateId,audit);
  coverage=buildRegisteredCoverage(pack,registeredAudits,boundData);
  notice.textContent=audit.kind==='matched'?'독립 재생 완료: '+route.name+' · 저장 기록 일치 · '+audit.actions+'단계':
   audit.kind==='recomputed'?'저장 기록 불일치: '+route.name+' · '+audit.mismatches.join(' / ')+' · 저장 주장은 제외하고 '+audit.actions+'단계 현재 재생으로 재계산':
   '등록 경로 재생 미해결: '+route.name+' · '+audit.failedAt+'단계 · '+audit.reason;
 }catch(e){
  if(pack===selectedPack&&auditBusy===token){registeredAudits.set(route.candidateId,{kind:'unresolved',reason:e.message});notice.textContent='등록 경로 독립 재생 실패: '+e.message;}
 }finally{if(auditBusy===token){auditBusy=null;refreshRegisteredStatus();showTargets();}}
}
function showTargets(){
 const q=$('target-search').value.trim().toLocaleLowerCase('ko'),host=$('target-results');host.replaceChildren();
 if(!pack){node(host,'p','등록 경로 묶음을 먼저 불러오세요.');return;}
 if(!q){node(host,'p','목표 연구 이름이나 내부 ID를 입력하세요. 저장 검색 단서는 독립 재생 전 미검증입니다.');return;}
 const ids=[...new Set([...coverage.keys(),...registeredHints.keys()])].filter(id=>[id,name(id)].join(' ').toLocaleLowerCase('ko').includes(q))
 .sort((a,b)=>Number(b.toLocaleLowerCase('ko')===q)-Number(a.toLocaleLowerCase('ko')===q)||name(a).localeCompare(name(b),'ko'));
 node(host,'p',ids.length+'개 목표 검색 결과 · 저장 단서는 미검증이며 미검색 연구는 불가능 판정이 아닙니다.');
 for(const id of ids.slice(0,20)){
  const group=node(host,'details','');group.open=ids.length===1||id.toLocaleLowerCase('ko')===q;group.dataset.registeredResearch=id;
  const rows=coverage.get(id)||[],hints=(registeredHints.get(id)||[]).filter(r=>!registeredAudits.has(r.candidateId));
  const excluded=(registeredHints.get(id)||[]).filter(r=>registeredAudits.has(r.candidateId)&&!rows.some(x=>x.candidateId===r.candidateId));
  node(group,'summary',label(id)+' · 현재 확인 '+rows.length+'개 / 저장 단서 '+hints.length+'개');
  for(const hit of rows.slice(0,8)){
   const line=node(group,'p',hit.name+' · '+hit.step+'단계에서 첫 발견 · '+(hit.activeAtEnd?'마지막까지 활성':'경로 마지막에는 비활성')+' · 난이도 '+hit.allowedDifficulties.join('/')+' · '+(hit.proof==='matched'?'독립 재생 일치':'저장 불일치 · 현재 재생 재계산'));
   line.dataset.registeredProof=hit.proof;line.dataset.firstDiscovery=String(hit.step);line.dataset.candidateId=hit.candidateId;
   button(line,'목표 연구까지 시작부터 재생',()=>{
    const route=pack.routes.find(r=>r.candidateId===hit.candidateId);
    if(!beginGuide(route))return;
    const result=advanceGuideToResearch(guide,id);render();
    setMessage(result.ok?'목표 활성 상태 도달: '+label(id)+' · '+result.step+'단계'+(result.pendingFree?' · 남은 무료 연구 지급을 처리해야 함':''):
      '목표 재생 중단: '+result.step+'단계 · '+result.reason);
   });
  }
  for(const route of hints.slice(0,8)){
   const line=node(group,'p',route.name+' · 저장 검색 단서 (미검증) · 전체 '+route.steps.length+'행동 · 발견 시점 및 종료 상태 미확인');
   line.dataset.registeredProof='hint';line.dataset.candidateId=route.candidateId;
   const control=button(line,auditBusy?.route===route?'독립 재생 중…':'전체 경로 독립 검증',()=>void verifyRegistered(route));control.disabled=!!auditBusy;
  }
  if(excluded.length)node(group,'p','이 목표의 저장 단서 중 '+excluded.length+'개는 현재 재생에서 확인되지 않았거나 미해결입니다. 검증된 발견으로 계산하지 않습니다.');
  if(rows.length>8||hints.length>8)node(group,'p','나머지 경로는 등록 경로 선택 목록에서 검증할 수 있습니다.');
 }
 if(ids.length>20)node(host,'p','검색어를 구체화하면 나머지 연구를 확인할 수 있습니다.');
}

async function init(){
  const [raw,cat]=await Promise.all([loadRuntime('../../data/soldiers-modern-index.json'),loadRuntime('../../data/soldier-source-catalog.json')]);
  catalog=cat;rawResearchData=raw;data=prepareForwardData(raw,cat);index=makeForwardIndex(data);session=newForwardSession(data);
  const liveBranchHost=document.createElement('section');liveBranchHost.id='live-branch-controls';
  $('canonical-research-root-tree').after(liveBranchHost);
  $('controls').hidden=false;render();setMessage('2.1 연구 재생 원본 출처 해시 일치. 시작 상태는 연구 0개의 조건부 모형입니다.');
  const rootHost=document.createElement('section');
  const evidence=document.createElement('details');
  evidence.className='forward-panel';
  evidence.open=!!new URL(location.href).searchParams.get('candidate');node(evidence,'summary','저장된 시작 연구별 분기 탐색 (보조 자료)');
  rootHost.id='root-route-browser';
  evidence.append(rootHost);
  const primary=$('history-heading').closest('section');
  if(primary){$('controls').prepend(primary);const filters=$('live-research-controls');if(filters)primary.insertBefore(filters,$('canonical-research-root-tree'));}
  $('controls').append(evidence);
  // Historical production bundles are supplementary evidence. Do not fetch or
  // replay them on the canonical research screen until the user opens them.
  let evidenceMounted=false;
  const mountEvidence=()=>{
    if(!evidence.open||evidenceMounted)return;
    evidenceMounted=true;
    mountRootRouteBrowser({host:rootHost,data,newSession:newForwardSession,name,onReplay(next,tree,id){
      if(canonicalBusy)return false;
      if(session.history().length&&!confirm('현재 진행 이력을 생산된 연구경로로 대체할까요?'))return false;
      session=next;guide=null;index=makeForwardIndex(data);previous=new Set();newly=new Set();limit=80;
      render();setMessage((tree.rootStatus==='candidate'?'수동 후보의 현재 모형 재생 완료: ':'생산 연구경로 재생 완료: ')+label(tree.root.id)+' #'+id+' · 현재 상태에서 자유 탐색 가능');
      return true;
    }});
  };
  evidence.addEventListener('toggle',mountEvidence);
  mountEvidence();
  for(const id of ['query','kind'])$(id).addEventListener('input',()=>{limit=80;render();});
  $('more').onclick=()=>{limit+=80;render();};
  $('undo').onclick=()=>{if(canonicalBusy)return;if(guide)guide.undo();else session.undo();newly=new Set();setMessage('직전 단계 되돌림');render();};
  $('set-difficulty').onclick=()=>advance({type:'campaignContext',difficulty:Number($('difficulty').value),assumption:true});
  $('advance-month').onclick=()=>advance({type:'advanceMonth',month:Number($('month').value),assumeContinuity:true});
  $('import-button').onclick=()=>{if(canonicalBusy)return;try{
    const next=restoreForwardSession(boundData||data,JSON.parse($('import').value));session=next;guide=null;
    index=makeForwardIndex(boundData||data);newly=new Set();render();setMessage('경로 전체를 시작부터 시간순 재생했습니다.');
  }catch(e){setMessage('가져오기 거부: '+e.message);}};
  async function loadPack(input){
    const ticket=++registeredLoadSerial,candidate=await input;
    const nextData=await bindRegisteredPack(data,catalog,candidate);
    if(ticket!==registeredLoadSerial)return;
    const eligible=candidate.routes.filter(route=>auditStartGeography(route.steps).kind==='compatible');
    const withheld=candidate.routes.length-eligible.length;
    pack={...candidate,routes:eligible};boundData=nextData;withheldRegistered=withheld;
    auditBusy=null;registeredAudits=new Map();registeredHints=buildRegisteredHints(pack);coverage=buildRegisteredCoverage(pack,registeredAudits,boundData);
    $('registered-audit-message').textContent='저장 검색 단서만 불러왔습니다. 경로를 선택하여 독립 검증하세요.';
    const select=$('registered-select');select.replaceChildren();
    for(const route of pack.routes){const option=node(select,'option',route.name+' · '+route.steps.length+'단계');option.value=route.candidateId;}
    $('guide-start').disabled=!pack.routes.length;
    refreshRegisteredStatus();showTargets();setMessage('등록 경로 '+pack.routes.length+'개 로딩. 출처와 단계 지문 일치 · 연구 발견 시점은 독립 재생 전 미검증.');
  }
  $('registered-load').onclick=async()=>{try{
    await loadPack(fetch('./registered-routes.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status+' — 배포된 묶음이 없으면 생성기 산출 JSON을 직접 불러오세요.');return r.json();}));
  }catch(e){setMessage('등록 경로 로딩 실패: '+e.message);}};
  $('registered-file').onchange=async()=>{try{
    const file=$('registered-file').files[0];if(!file)return;
    await loadPack(file.text().then(JSON.parse));
  }catch(e){setMessage('등록 경로 파일 거부: '+e.message);}};
  $('registered-verify').onclick=()=>{const route=pack?.routes.find(r=>r.candidateId===$('registered-select').value);if(route)void verifyRegistered(route);};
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
  $('continue-target').onclick=()=>void runCurrentTarget($('target-search').value);
  if(targetParam){$('target-search').value=targetParam;showCanonicalMatches();void runCanonicalTarget(targetParam,{initial:true});}
  $('copy').onclick=()=>{ $('export').select();navigator.clipboard?.writeText($('export').value).catch(()=>{}); };
}
init().catch(e=>setMessage('정방향 연구 원본 로딩 실패: '+e.message));
