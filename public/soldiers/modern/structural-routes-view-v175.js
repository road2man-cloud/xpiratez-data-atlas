// Structural candidate data inside the existing canonical body/training catalog.
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=x=>Array.isArray(x)?x:[];
const url=new URL('../../data/soldier-structural-routes-v175.json',import.meta.url);
let pending,conditionPending,indirectPending;
const indirectUrl=new URL('../../data/soldier-indirect-routes-v180.json',import.meta.url);
const conditionsUrl=new URL('../../data/soldier-route-conditions-v177.json',import.meta.url);
export function indexStructuralRoutes(snapshot,data){
 if(snapshot.schema!=='xpz-structural-training-routes-v175'||snapshot.gameCertified!==false||snapshot.sourceFingerprint!==data.meta?.source?.metadataSha256)throw Error('병종 구조 경로 데이터 출처 불일치');
 const profiles=new Map(data.profiles.map(p=>[p.id,p])),rules=new Map(data.transformations.map(t=>[t.id,t])),rows=new Map();
 for(const r of snapshot.rows||[]){
  const p=profiles.get(r.profileId);
  if(!p||p.soldierType!==r.initialBody||rows.has(r.profileId))throw Error('출생처 식별 불일치: '+r.profileId);
  const initial=Object.entries(p.previousTransformations||{}).filter(([,n])=>Number(n)>0).map(([id])=>id).sort();
  if(JSON.stringify(initial)!==JSON.stringify(r.inheritedHistory))throw Error('출생 변신 이력 불일치: '+r.profileId);
  const targets=new Set();
  const add=id=>{if(!rules.has(id)||targets.has(id))throw Error('훈련 범위 불일치: '+id);targets.add(id);};
  for(const [kind,paths] of [['direct',r.direct],['bridge',r.bridge]])for(const record of paths){
   add(record.target);
   if(!record.path.length||record.path.at(-1)!==record.target||(kind==='direct')!==(record.path.length===1)||record.path.length>snapshot.limits.maxDepth)throw Error('훈련 경로 형식 불일치');
   let body=p.soldierType,history=new Set(initial);
   for(let i=0;i<record.path.length;i++){
    const t=rules.get(record.path[i]);if(!t||!arr(t.allowedSoldierTypes).includes(body)||arr(t.forbiddenSoldierTypes).includes(body)||arr(t.requires).includes('STR_UNAVAILABLE')||arr(t.requiredPreviousTransformations).some(id=>!history.has(id))||arr(t.forbiddenPreviousTransformations).some(id=>history.has(id)))throw Error('현재 병종 규칙과 경로 불일치: '+record.target);
    if(i<record.path.length-1&&(t.createsClone||t.producedItem))throw Error('복제/아이템 변환의 동일 대원 경로 혼입');
    if(i===record.path.length-1&&(body!==record.entryBody||(t.producedSoldierType||body)!==record.endBody||(t.createsClone?'clone':t.producedItem?'item':'same-soldier')!==record.result))throw Error('최종 병종/결과 불일치');
    body=t.producedSoldierType||body;
    if(t.reset)history.clear();else for(const id of arr(t.removeTransformations))history.delete(id);
    history.add(t.id);
   }
  }
  for(const id of r.internal){add(id);if(!arr(rules.get(id).requires).includes('STR_UNAVAILABLE'))throw Error('내부 전용 분류 불일치');}
  for(const id of r.unresolved){add(id);if(arr(rules.get(id).requires).includes('STR_UNAVAILABLE'))throw Error('미해결 분류 불일치');}
  if(targets.size!==rules.size)throw Error('훈련 전체 범위 불일치');
  rows.set(r.profileId,r);
 }
 if(rows.size!==profiles.size)throw Error('출생처 전체 범위 불일치');
 return rows;
}
function load(data){
 if(!pending)pending=fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).catch(e=>{pending=null;throw e;});
 return pending.then(s=>({snapshot:s,rows:indexStructuralRoutes(s,data)}));
}
export function indexRouteConditions(snapshot,conditions){
 if(conditions.schema!=='xpz-route-conditions-v177'||conditions.gameCertified!==false||conditions.sourceFingerprint!==snapshot.sourceFingerprint||conditions.sourceFileSha256!==snapshot.sourceFileSha256)throw Error('연구·자원 조건 데이터 출처 불일치');
 const expected=new Map();
 for(const row of snapshot.rows)for(const candidate of [...row.direct,...row.bridge]){
  const k=candidate.path.join('|');expected.set(k,(expected.get(k)||0)+1);
 }
 const result=new Map();
 for(const [k,count] of expected){
  const record=conditions.records?.[k];
  if(!record||record.path.join('|')!==k||record.uses!==count||!record.totals||!record.timeline)throw Error('경로 조건 연결 불일치: '+k);
  result.set(k,record);
 }
 if(Object.keys(conditions.records||{}).length!==expected.size)throw Error('경로 조건 범위 불일치');
 return result;
}
function loadConditions(snapshot){
 if(!conditionPending)conditionPending=fetch(conditionsUrl).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).catch(e=>{conditionPending=null;throw e;});
 return conditionPending.then(c=>indexRouteConditions(snapshot,c));
}
export function indexIndirectRoutes(snapshot,expanded){
 if(expanded.schema!=='xpz-indirect-route-candidates-v180'||expanded.gameCertified!==false||expanded.sourceFingerprint!==snapshot.sourceFingerprint||expanded.sourceFileSha256!==snapshot.sourceFileSha256)throw Error('간접 연구 경로 데이터 출처 불일치');
 const counts=new Map();
 for(const row of snapshot.rows)for(const c of [...row.direct,...row.bridge]){const key=c.path.join('|');counts.set(key,(counts.get(key)||0)+1);}
 const records=new Map();
 for(const [key,n] of counts){
  const r=expanded.records?.[key];
  if(!r||!Array.isArray(r.path)||r.path.join('|')!==key||r.uses!==n||!Array.isArray(r.segments)||r.completedSteps!==r.segments.length||r.completedSteps>r.path.length||r.segments.some((s,i)=>s.beforeStep!==i+1||!Array.isArray(s.actions)))throw Error('간접 연구 경로 연결 불일치: '+key);
  records.set(key,r);
 }
 if(Object.keys(expanded.records||{}).length!==counts.size)throw Error('간접 연구 경로 범위 불일치');
 return records;
}
function loadIndirect(snapshot){
 if(!indirectPending)indirectPending=fetch(indirectUrl).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(async d=>{
  if(d.shards){
   const records={};
   for(const name of d.shards){if(!/^soldier-indirect-routes-v180-[0-9]+\.json$/.test(name))throw Error('간접 연구 경로 분할 파일명 오류');const response=await fetch(new URL(name,indirectUrl));if(!response.ok)throw Error('HTTP '+response.status);const shard=await response.json();if(shard.schema!==d.schema||shard.sourceFingerprint!==d.sourceFingerprint||shard.sourceFileSha256!==d.sourceFileSha256||shard.conditionsBlobSha!==d.conditionsBlobSha)throw Error('분할 파일 출처 불일치');Object.assign(records,shard.records);}
   return {...d,records};
  }
  return d;
 }).catch(e=>{indirectPending=null;throw e;});
 return indirectPending.then(d=>indexIndirectRoutes(snapshot,d));
}
export function mountStructuralRoutes(host,data,profiles,{names={}}={}){
 if(!host||!profiles.length)return;
 const byId=new Map(data.transformations.map(t=>[t.id,t])),bodyNames=new Map(data.soldiers.map(b=>[b.id,b.koName||b.id]));
 const labels=id=>byId.get(id)?.koName||names[id]||id;
 const button=id=>'<button type="button" data-canonical-training="'+esc(id)+'">'+esc(labels(id))+'</button>';
 host.innerHTML='<details><summary>출생처별 훈련·변신 순서 및 요구 조건 (V180 생산)</summary><p class="scope-note">병종·변신 이력 후보에 직접 요구 연구의 명목 순서와 재료·기지·훈장·비용 규칙값을 결합했습니다. 연구실 선행·이벤트·재고·계급·능력치·생존 상태의 실제 충족은 미판정입니다. 복제·아이템 전환은 같은 대원의 후속 경로와 구분합니다.</p><label>출생처 <select data-v175-profile>'+profiles.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.sourceKoName||p.sourceEnName||p.id)+'</option>').join('')+'</select></label><div data-v175-output>펼치면 생산 경로를 불러옵니다.</div></details>';
 const d=host.querySelector('details'),select=host.querySelector('[data-v175-profile]'),out=host.querySelector('[data-v175-output]');
 let loaded=null,loading=false,conditions=null,conditionError='',indirect=null,indirectError='';
 const term={ 'nominal-order':'직접 요구 연구 순서 후보','nominal-reactivation':'재활성화 포함 명목 후보','direct-conflict':'직접 플래그 충돌 (다른 획득 경로 미탐색)','missing-rule':'연구 원본 누락','search-limit':'탐색 한도 도달'};
 const labelList=ids=>arr(ids).map(id=>esc(labels(id))+' ('+esc(id)+')').join(' · ')||'없음';
 const quantities=o=>o==null?'미기록':Object.entries(o).map(([id,n])=>esc(labels(id))+' ('+esc(id)+') × '+esc(n)).join(' · ')||'없음';
 const fmt=n=>n==null?'미기록':esc(n);
 const indirectTerm={'nominal-expanded':'간접 선행 순서 후보','search-limit':'탐색 한도 · 미해결','unresolved':'선택 경로 미해결'};
 const actionTerm={'lab':'일반 연구','unlock':'직접 해금 후 연구','lookup':'연결 지급','free':'무료 지급 가정','protected':'보호 조건부 지급 가정','auto-assumed':'자동 연구 가정','unlock-auto-assumed':'해금 후 자동 연구 가정','repeat-free-assumed':'반복 연구 가정 (미획득 무료 보상)'};
 const researchButton=id=>'<button type="button" class="research-node" data-research-node="'+esc(id)+'">'+esc(labels(id))+'</button>';
 function indirectHtml(key){
  const rec=indirect?.get(key);if(!rec)return '';
  return '<details data-v178-path="'+esc(key)+'"><summary>'+esc(indirectTerm[rec.kind]||rec.kind)+' · 훈련 '+rec.completedSteps+'/'+rec.path.length+'단계 · 연구 행동 '+rec.actionCount+'개</summary><div data-v178-segments></div></details>';
 }
 function renderIndirectDetails(d){
  if(d.dataset.rendered)return;
  const rec=indirect?.get(d.dataset.v178Path),out=d.querySelector('[data-v178-segments]');if(!rec||!out)return;
  d.dataset.rendered='true';
  const segments=rec.segments.map(s=>'<details><summary>훈련 '+s.beforeStep+' 이전 · '+esc(labels(rec.path[s.beforeStep-1]))+' · 연구 행동 '+s.actions.length+'개</summary><p>직접 요구 연구: '+labelList(s.required)+'</p><ol>'+s.actions.map(a=>'<li>'+researchButton(a[0])+' <small>('+esc(a[0])+') · '+esc(actionTerm[a[1]]||a[1])+'</small>'+(a[2]?' · 출처 '+researchButton(a[2]):'')+(a[3]?' · 보호 조건 '+researchButton(a[3]):'')+'</li>').join('')+'</ol></details>').join('');
  const issues=arr(rec.issues).map(x=>'<li>훈련 '+esc(x.beforeStep)+' · '+esc(x.code)+' · '+researchButton(x.id)+'</li>').join('');
  out.innerHTML='<p class="scope-note">빈 연구 상태에서 선택한 선행조건과 직접 폐쇄 효과를 반영한 제한 탐색 결과입니다. 실제 시작 연구·이벤트·임무·표본·시설·시간은 미재생이며, 무료 지급 '+rec.assumedFree+'건 및 자동 연구 '+rec.zeroCost+'건, 반복 연구 '+(rec.repeatAssumed||0)+'건은 가정입니다.</p>'+segments+(rec.failedTarget?'<p>다음 미해결 연구: '+researchButton(rec.failedTarget)+'</p>':'')+(issues?'<details><summary>미해결 진단</summary><ul>'+issues+'</ul></details>':'')+'<p><a href="'+esc(indirectUrl.href)+'">V180 간접 연구 경로 생산 JSON</a></p>';
 }
 function conditionHtml(record){
  if(!record)return '';
  const t=record.totals,chron=record.timeline;
  const stepRows=record.path.map((id,i)=>{const x=byId.get(id);return '<tr><th scope="row">'+(i+1)+'. '+button(id)+'</th><td>'+labelList(x.requires)+'</td><td>'+quantities(x.requiredItems)+'</td><td>'+labelList(x.requiresBaseFunc)+'</td><td>'+quantities(x.requiredCommendations)+'</td><td>'+fmt(x.minRank)+'</td></tr>';}).join('');
  const trace=arr(chron.trace).map(x=>'<li>훈련 '+esc(x.beforeStep)+' 이전: '+esc(labels(x.id))+' ('+esc(x.id)+')'+(x.kind==='reactivation'?' · 재활성화 출처':'')+(arr(x.disables).length?' · 폐쇄 '+labelList(x.disables):'')+(arr(x.reenables).length?' · 재활성화 '+labelList(x.reenables):'')+'</li>').join('');
  const issues=arr(chron.issues).map(x=>'<li>'+esc(x.code)+' · 훈련 '+esc(x.step)+' · '+esc(x.id)+(arr(x.reactivationSources).length?' · 재활성화 후보 '+labelList(x.reactivationSources):'')+'</li>').join('');
  return '<details><summary>'+esc(term[chron.kind]||chron.kind)+' · 비용 '+fmt(t.cost)+'</summary><p>공통 경로 참조 '+record.uses+'건. 훈련 비용·시간만 합산하며 출생·연구·시설·제조 비용은 제외합니다.</p><p>필수 재료 총요구량: '+quantities(t.grossRequiredItems)+(arr(t.unknownItems).length?' · 일부 미기록':'')+' (순소모량 또는 재고 증명 아님)</p><p>기지 기능: '+labelList(t.baseFunctions)+' · 훈장 최대 요구 등급: '+quantities(t.maxRequiredMedalLevels)+(arr(t.unknownMedals).length?' · 일부 미기록':'')+' (등급 0도 보유 필요; 이력 유지 미증명)</p><p>이송 규칙값 합계 '+fmt(t.transferTime)+' · 회복 규칙값 합계 '+fmt(t.recoveryTime)+'</p><div class="table-wrap"><table><thead><tr><th>훈련</th><th>직접 연구</th><th>필수 재료</th><th>기지 기능</th><th>훈장 등급</th><th>최소 계급</th></tr></thead><tbody>'+stepRows+'</tbody></table></div><h4>명목 연구 플래그 변경 순서</h4><p>연구 완료를 가정한 순서이며 실제 연구 선행조건·획득·소요시간은 증명하지 않습니다.</p>'+(trace?'<ol>'+trace+'</ol>':'<p>순서 후보 없음 또는 직접 연구 불필요</p>')+(issues?'<ul>'+issues+'</ul>':'')+'</details>';
 }
 function render(){
  const row=loaded?.rows.get(select.value);if(!row)return;
  const list=items=>items.length?'<ol>'+items.map(r=>'<li>'+r.path.map(button).join(' → ')+' <small>('+esc(bodyNames.get(r.entryBody)||r.entryBody)+' → '+esc(bodyNames.get(r.endBody)||r.endBody)+(r.result==='clone'?' · 복제':r.result==='item'?' · 아이템 전환':'')+')</small>'+conditionHtml(conditions?.get(r.path.join('|')))+indirectHtml(r.path.join('|'))+'</li>').join('')+'</ol>':'<p>발견된 후보 없음</p>';
  const profile=profiles.find(p=>p.id===select.value);
  const acquisition=profile?'<details><summary>출생·획득 조건 (훈련 비용과 별도)</summary><p>직접 연구: '+labelList(profile.requires)+' · 기지 기능: '+labelList(profile.requiresBaseFunc)+'</p><p>획득 재료: '+quantities(profile.acquisitionRequiredItems)+' · 획득 비용: '+fmt(profile.cost)+'</p></details>':'';
  out.innerHTML=(conditionError?'<p role="status">조건 데이터 연결 실패: '+esc(conditionError)+'</p>':'')+(indirectError?'<p role="status">간접 연구 경로 연결 실패: '+esc(indirectError)+'</p>':'')+acquisition+'<p>직접 구조 후보 '+row.direct.length+'개 · 선행 변신 후보 '+row.bridge.length+'개 · 내부 전용 '+row.internal.length+'개 · 미해결 '+row.unresolved.length+'개</p><p>초기 변신 이력: '+(row.inheritedHistory.map(button).join(' ')||'없음')+' · 탐색 상태 '+row.statesVisited+'개'+(row.depthLimited||row.stateLimited?' · 탐색 한도 도달':'')+'</p><details><summary>직접 구조 후보 '+row.direct.length+'개</summary>'+list(row.direct)+'</details><details open><summary>선행 변신·병종 전환 후보 '+row.bridge.length+'개</summary>'+list(row.bridge)+'</details><details><summary>내부 전용 '+row.internal.length+'개</summary>'+row.internal.map(button).join(' ')+'</details><details><summary>미해결 '+row.unresolved.length+'개 (불가능 확정 아님)</summary>'+row.unresolved.map(button).join(' ')+'</details><p><a href="'+esc(url.href)+'">전체 생산 JSON</a> · 최대 경로 길이 '+loaded.snapshot.limits.maxDepth+'단계 · <a href="'+esc(conditionsUrl.href)+'">V177 공통 조건 JSON</a></p>';
 }
 d.addEventListener('toggle',async()=>{if(!d.open||loading||loaded)return;loading=true;out.textContent='구조 경로 읽는 중…';try{loaded=await load(data);try{conditions=await loadConditions(loaded.snapshot);}catch(error){conditionError=error.message;}try{indirect=await loadIndirect(loaded.snapshot);}catch(error){indirectError=error.message;}if(host.isConnected)render();}catch(e){out.textContent='구조 경로 연결 실패: '+e.message;}finally{loading=false;}});
 host.addEventListener('toggle',e=>{const d=e.target;if(d.open&&d.matches?.('[data-v178-path]'))renderIndirectDetails(d);},true);
 select.addEventListener('change',render);
}
