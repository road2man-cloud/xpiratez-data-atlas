// Shared presentation of the authoritative chronological replay. No research
// rule is inferred from an action name, an ID-sorted state diff, or a pending award.
const arr=x=>Array.isArray(x)?x:[];
const norm=x=>String(x??'').trim().toLocaleLowerCase('ko');
const completed=e=>e?.kind==='complete'||e?.kind==='auto-zero';
const make=(p,t,s)=>{const n=p.ownerDocument.createElement(t);if(s!==undefined)n.textContent=s;p.append(n);return n;};

export function completionEvidence(history){
 let ordinal=0,uncertain=false;
 const rows=arr(history).map((row,i)=>{
  const raw=arr(row.chronology),ids=new Set(raw.filter(completed).map(e=>e.id));
  const missing=arr(row.trace?.added).filter(id=>!ids.has(id));
  const unresolved=missing.length>0||raw.some(e=>e.kind==='unordered-cascade');
  uncertain ||= unresolved;
  const events=raw.map((e,j)=>({...e,key:(i+1)+':'+(j+1),action:i+1,
    ordinal:completed(e)?++ordinal:null}));
  return {action:i+1,events,missing,unresolved};
 });
 return {rows,recordedCompletions:ordinal,uncertain};
}

// A subsequence of the recorded completion events, not a claimed adjacent
// sequence. Exact STR_ IDs are supported; names may match multiple topics.
export function matchCompletionSequence(history,requested,name=x=>x){
 const terms=arr(requested).map(norm).filter(Boolean),evidence=completionEvidence(history);
 const hits=[];let cursor=0;
 for(const row of evidence.rows)for(const e of row.events){
  if(cursor===terms.length||!completed(e))continue;
  const t=terms[cursor],id=norm(e.id),label=norm(name(e.id));
  if(id===t||!t.startsWith('str_')&&label.includes(t)){
   hits.push({key:e.key,id:e.id,ordinal:e.ordinal,action:e.action});cursor++;
  }
 }
 return {kind:cursor===terms.length?'matched':evidence.uncertain?'unresolved':'not-matched',
  hits,matched:cursor,requested:terms.length,uncertain:evidence.uncertain};
}

function eventLabel(e){
 if(e.kind==='unordered-cascade')return '자동 연구 내부 순서 미확정';
 if(e.kind==='source-blocked')return '원천 연구 완료 거부 (폐쇄)';
 if(e.kind==='free-pending'){
  const tickets=arr(e.choices).length,topics=new Set(arr(e.choices)).size;
  return '무료 지급 대기 ('+topics+'종'+(e.sequential?' · 순차 지급':tickets!==topics?' · 추첨권 '+tickets+'개':' · 추첨')+' · '+(e.phase==='before-source'?'원천 완료 전':'원천 완료 후')+')';
 }
 if(e.kind==='auto-zero')return '자동 연구 완료';
 if(e.kind==='repeat')return '재연구 또는 발견 플래그 없는 연구 처리';
 return ({event:'이벤트 지급 연구 완료',mission:'임무 보상 연구 완료',free:'무료 지급 연구 완료',
  lookup:'연결 연구 완료','lab-after-free':'무료 지급 후 원천 연구 완료',research:'연구 완료'})[e.method]||'연구 완료';
}

// Called by the existing common timeline renderer, not a new page.
export function renderCompletionEvidence(li,row,evidence,name=x=>x){
 li.value=row.index;
 li.dataset.researchActionIndex=String(row.index);
 const rec=evidence.rows[row.index-1];
 if(!rec)throw Error('완료 이벤트와 행동 원장 연결 오류');
 if(rec.events.length){
  const list=make(li,'ul');list.className='research-completion-timeline';
  for(const e of rec.events){
   const item=make(list,'li',(e.ordinal!==null?'기록 완료 #'+e.ordinal+' · ':'')+eventLabel(e)+' · '+name(e.id)+' · '+e.id+
     (e.source?' ← '+name(e.source):'')+(e.disabledWhenPopped?' · 큐 처리 시 폐쇄 상태':'')+(e.conditional?' · 조건부':''));
   item.dataset.completionEvent=e.key;
   if(completed(e))item.dataset.completedResearch=e.id;
   if(e.reason)make(item,'p',e.reason);
   const gate=e.eligibility;
   if(gate){
    if(gate.kind==='free')make(item,'p',gate.sequential?'순차 지급 · 첫 유효 보상':'지급 추첨권 '+gate.ticketCount+'/'+gate.totalTickets+' · '+(100*gate.probability).toFixed(1)+'%');
    if(gate.kind==='free'&&gate.provenanceKnown){const routes=[...(gate.direct?['일반 지급']:[]),...arr(gate.guards).map(id=>'보호 조건: '+name(id))];if(routes.length)make(item,'p','지급 경로 (OR): '+routes.join(' / '));}
    if(e.method==='auto-zero')make(item,'p','큐 등록 원천: '+name(gate.trigger||e.source)+' · 등록 시점 조건 (처리 시점 재판정 아님)');
    if(gate.dependenciesMet&&arr(gate.dependencies).length)make(item,'p','충족된 선행 연구: '+gate.dependencies.map(name).join(' + '));
    if(arr(gate.unlockSources).length)make(item,'p','직접 해금 원천: '+gate.unlockSources.map(name).join(' / '));
    if(arr(gate.requires).length)make(item,'p','보호 조건: '+gate.requires.map(name).join(' + '));
    if(arr(gate.positive).length)make(item,'p','발생 필수 연구: '+gate.positive.map(name).join(' + '));
    if(arr(gate.negative).length)make(item,'p','발생 금지 연구: '+gate.negative.map(name).join(' / '));
   }
   for(const [key,label] of [['disables','폐쇄 규칙'],['reenables','재활성화 규칙'],['unlocks','직접 해금 (완료 아님)']])
    if(arr(e[key]).length)make(item,'p',label+': '+e[key].map(name).join(' · '));
  }
 }
 if(rec.unresolved)make(li,'p','일부 완료 기록의 내부 순서 미확정'+(rec.missing.length?' · '+rec.missing.map(name).join(' · '):'')+'. 이 항목은 순서 검색에서 추정하지 않습니다.');
 const changes=[['added','단계 종료 시 추가 완료 기록'],['removed','완료 기록 제거'],['closed','새로 폐쇄'],['reopened','폐쇄 해제']];
 if(changes.some(([k])=>arr(row[k]).length)){
  const detail=make(li,'details');make(detail,'summary','행동 전후 상태 차이 (순서 아님)');
  for(const [key,label] of changes)if(arr(row[key]).length)make(detail,'p',label+': '+row[key].map(name).join(' · '));
 }
 if(!rec.events.length&&row.unlocks?.length)make(li,'p','직접 해금 규칙 (완료 아님): '+row.unlocks.map(name).join(' · '));
}

// Primary completion view derived from the SAME chronological history.
// Preserve unresolved intervals in place, and never convert a pending token,
// unlock, repeat action or unordered state diff into a completed research.
export function completionPathRows(history){
 const evidence=completionEvidence(history),rows=[];
 for(const row of evidence.rows){
  for(const e of row.events){
   if(completed(e))rows.push({...e,rowKind:'completion'});
   else if(['unordered-cascade','source-blocked','free-pending','repeat'].includes(e.kind))rows.push({...e,rowKind:'checkpoint'});
  }
  if(row.missing.length)rows.push({rowKind:'gap',key:row.action+':missing',action:row.action,ids:row.missing});
 }
 return {rows,recordedCompletions:evidence.recordedCompletions,uncertain:evidence.uncertain};
}
export function renderCompletionPath(host,history,name=x=>x,{unresolved=false,onAction=null}={}){
 host.replaceChildren();host.dataset.completionPath='true';
 const result=completionPathRows(history);
 make(host,'h3','연구 완료 순서');
 make(host,'p','기록된 완료 '+result.recordedCompletions+'회 · '+(unresolved?'미해결 경로의 승인된 접두부':result.uncertain?'일부 순서 미확정':'현재 재생에서 기록된 순서')+' · 실제 게임 인증 아님');
 const list=make(host,'ol');list.className='research-completion-primary';
 for(const e of result.rows){
  const li=make(list,'li');li.dataset.completionEvent=e.key;li.dataset.researchActionIndex=String(e.action);
  // List numbers must not imply completion numbers for non-completion entries.
  li.style.listStyle='none';
  if(e.rowKind==='gap')make(li,'span','순서 미확정 · '+e.ids.map(id=>name(id)+' ('+id+')').join(' / '));
  else{
   make(li,'strong',(e.rowKind==='completion'?'완료 #'+e.ordinal:'완료 아님')+' · ');
   make(li,'span',eventLabel(e)+' · '+name(e.id)+' ('+e.id+')'+(e.source?' ← '+name(e.source):'')+(e.conditional?' · 조건부':''));
   if(e.rowKind==='completion')li.dataset.completedResearch=e.id;
   if(e.reason)make(li,'small',' · '+e.reason);
   if(e.rowKind==='completion'&&arr(e.disables).length)make(li,'small',' · 폐쇄 규칙: '+e.disables.map(name).join(' / '));
   if(e.rowKind==='completion'&&arr(e.reenables).length)make(li,'small',' · 재활성화 규칙: '+e.reenables.map(name).join(' / '));
  }
  if(onAction){const b=make(li,'button','행동 #'+e.action+' 근거');b.type='button';b.onclick=()=>onAction(e.action);}
  else make(li,'small',' · 행동 #'+e.action);
 }
 if(!result.rows.length)make(host,'p','기록된 연구 완료 또는 지급 대기 없음.');
 return result;
}

// Search in-place: the original path and action numbers stay in order.
export function mountCompletionSearch(host,ol,history,name=x=>x,{unresolved=false,primaryList=null,query='',sequence=''}={}){
 const panel=host.ownerDocument.createElement('section');panel.className='research-completion-search';
 host.insertBefore(panel,primaryList||ol);
 const inputLabel=make(panel,'label','이 경로 검색 ');
 const q=make(inputLabel,'input');q.type='search';q.placeholder='연구 이름 또는 내부 ID';q.dataset.completionQuery='true';q.value=query;
 const sequenceLabel=make(panel,'label',' 완료 순서 확인 ');
 const seq=make(sequenceLabel,'input');seq.type='search';seq.placeholder='연구 A → 연구 B';seq.dataset.completionSequence='true';seq.value=sequence;
 make(panel,'small','완료된 연구의 앞뒤 순서를 확인합니다. 중간 연구가 있어도 일치하며, 정확한 비교는 내부 ID를 사용하세요.');
 const out=make(panel,'p');out.setAttribute('aria-live','polite');
 const rows=[...ol.children],primaryRows=primaryList?[...primaryList.children]:[],evidence=completionEvidence(history);
 function refresh(){
  const term=norm(q.value),terms=seq.value.split(/→|>/).map(x=>x.trim()).filter(Boolean);
  const result=matchCompletionSequence(history,terms,name);
  const marked=new Set(result.hits.map(x=>x.key)),actions=new Set(result.hits.map(x=>String(x.action)));
  let shown=0;
  for(const row of rows){
   row.hidden=!!term&&!norm(row.textContent).includes(term)&&!actions.has(row.dataset.researchActionIndex);
   if(!row.hidden)shown++;
   for(const e of row.querySelectorAll('[data-completion-event]')){
    const hit=terms.length>0&&marked.has(e.dataset.completionEvent);e.style.fontWeight=hit?'bold':'';
    if(hit)e.dataset.sequenceMatch='true';else delete e.dataset.sequenceMatch;
   }
  }
  let primaryShown=0;
  for(const row of primaryRows){
   const hit=terms.length>0&&marked.has(row.dataset.completionEvent);
   row.hidden=!!term&&!norm(row.textContent).includes(term)&&!hit;
   row.style.fontWeight=hit?'bold':'';
   if(hit)row.dataset.sequenceMatch='true';else delete row.dataset.sequenceMatch;
   if(!row.hidden)primaryShown++;
  }
  const status=result.kind==='matched'?'일치 (기록된 완료 순서)':result.kind==='unresolved'||unresolved?'미확정 (불완전한 경로)':'불일치';
  out.textContent=(primaryList?primaryShown+'/'+primaryRows.length+'개 완료·상태 항목 · ':'')+shown+'/'+rows.length+'개 행동 · 기록된 완료 '+evidence.recordedCompletions+'회'+(evidence.uncertain?' · 미확정 구간 포함':'')+
    (terms.length?' · 완료 순서 '+status+' ('+result.matched+'/'+result.requested+')':'');
 }
 q.addEventListener('input',refresh);seq.addEventListener('input',refresh);refresh();
 return {refresh};
}
