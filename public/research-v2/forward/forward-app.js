import {loadRuntime} from '../../db-runtime.js';
import {prepareForwardData,makeForwardIndex,forwardCandidates,newForwardSession,restoreForwardSession} from './forward-core.js';
const $=id=>document.getElementById(id);
const node=(parent,tag,text)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
const button=(parent,label,handler)=>{const e=node(parent,'button',label);e.type='button';e.onclick=handler;return e;};
const names={lab:'연구실 후보',repeat:'반복 연구 후보',event:'이벤트 지급 가정',mission:'임무 승리 지급 가정',free:'즉시 무료 연구 지급'};
let data,index,session,catalog,limit=80,previous=new Set(),newly=new Set();
const name=id=>catalog.names?.[id]||id;
const label=id=>name(id)+' · '+id;
const key=c=>JSON.stringify(c.step);
function setMessage(s){$('message').textContent=s;}
function advance(step){
  const before=new Set(forwardCandidates(index,session.current()).map(key));
  const result=session.append(step);
  if(!result.ok){setMessage('단계 미승인: '+result.reason);return false;}
  previous=before;newly=new Set(forwardCandidates(index,session.current()).map(key).filter(k=>!previous.has(k)));
  setMessage('시간순 재생 승인 (실제 플레이 인증 아님).');limit=80;render();return true;
}
function render(){
  const w=session.current(),history=session.history(),frontier=forwardCandidates(index,w);
  $('summary').textContent='원본 연구 '+Object.keys(index.rules).length+'개 · 현재 완료 '+w.researched.size+'개 · 배제 '+w.disabled.size+'개 · '+history.length+'단계 · '+w.month+'개월차';
  $('pending').textContent=w.pendingFree?'무료 연구 지급을 먼저 처리해야 다음 단계로 진행할 수 있습니다: '+label(w.pendingFree.source):'연구를 한 단계씩 진행하면 아래 후보가 다시 계산됩니다.';
  $('undo').disabled=!history.length;
  $('difficulty').disabled=history.length>0;$('set-difficulty').disabled=history.length>0;
  $('month').min=w.month;$('month').value=w.month;$('advance-month').disabled=!!w.pendingFree;
  const q=$('query').value.trim().toLocaleLowerCase('ko'),filter=$('kind').value;
  const rows=frontier.filter(c=>(w.pendingFree||!filter||c.kind===filter)&&
    (w.pendingFree||!q||[c.id,name(c.id),c.source,c.script].join(' ').toLocaleLowerCase('ko').includes(q)));
  rows.sort((a,b)=>Number(newly.has(key(b)))-Number(newly.has(key(a)))||a.kind.localeCompare(b.kind)||name(a.id).localeCompare(name(b.id),'ko')||key(a).localeCompare(key(b)));
  $('count').textContent='현재 조건의 후보 '+frontier.length+'개 · 검색 '+rows.length+'개 · 직전 단계로 새로 열린 후보 '+newly.size+'개';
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
    const li=node($('history'),'li',(i+1)+'. '+step.type+' · '+(step.id||step.research||step.event||(step.month??'')));
    if(trace.added.length)node(li,'p','완료 추가: '+trace.added.map(label).join(' / '));
    if(trace.removed.length)node(li,'p','완료 제거: '+trace.removed.map(label).join(' / '));
    if(trace.closed.length)node(li,'p','배제: '+trace.closed.map(label).join(' / '));
    if(trace.reopened.length)node(li,'p','재활성화: '+trace.reopened.map(label).join(' / '));
    if(trace.conditional)node(li,'p','조건부: '+trace.notes.join(' / '));
    else if(trace.notes.length)node(li,'p',trace.notes.join(' / '));
  }
  $('completed').textContent=[...w.researched].sort().map(label).join('\n');
  $('disabled').textContent=[...w.disabled].sort().map(label).join('\n');
  $('export').value=JSON.stringify(session.exportRoute(),null,2);
}
async function init(){
  const [raw,cat]=await Promise.all([loadRuntime('../../data/soldiers-modern-index.json'),loadRuntime('../../data/soldier-source-catalog.json')]);
  catalog=cat;data=prepareForwardData(raw,cat);index=makeForwardIndex(data);session=newForwardSession(data);
  $('controls').hidden=false;render();setMessage('2.1 연구 재생 원본 출처 해시 일치. 시작 상태는 연구 0개의 조건부 모형입니다.');
  for(const id of ['query','kind'])$(id).addEventListener('input',()=>{limit=80;render();});
  $('more').onclick=()=>{limit+=80;render();};
  $('undo').onclick=()=>{session.undo();newly=new Set();setMessage('직전 단계 되돌림');render();};
  $('set-difficulty').onclick=()=>advance({type:'campaignContext',difficulty:Number($('difficulty').value),assumption:true});
  $('advance-month').onclick=()=>advance({type:'advanceMonth',month:Number($('month').value),assumeContinuity:true});
  $('import-button').onclick=()=>{try{const next=restoreForwardSession(data,JSON.parse($('import').value));session=next;newly=new Set();render();setMessage('경로 전체를 시작부터 시간순 재생했습니다.');}catch(e){setMessage('가져오기 거부: '+e.message);}};
  $('copy').onclick=()=>{ $('export').select();navigator.clipboard?.writeText($('export').value).catch(()=>{}); };
}
init().catch(e=>setMessage('정방향 연구 원본 로딩 실패: '+e.message));
