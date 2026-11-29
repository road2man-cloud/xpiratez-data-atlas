// Structural candidate data inside the existing canonical body/training catalog.
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=x=>Array.isArray(x)?x:[];
const url=new URL('../../data/soldier-structural-routes-v175.json',import.meta.url);
let pending;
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
export function mountStructuralRoutes(host,data,profiles){
 if(!host||!profiles.length)return;
 const byId=new Map(data.transformations.map(t=>[t.id,t])),bodyNames=new Map(data.soldiers.map(b=>[b.id,b.koName||b.id]));
 const labels=id=>byId.get(id)?.koName||id;
 const button=id=>'<button type="button" data-canonical-training="'+esc(id)+'">'+esc(labels(id))+'</button>';
 host.innerHTML='<details><summary>출생처별 훈련·변신 순서 후보 (V175 생산)</summary><p class="scope-note">병종과 변신 이력만 재생한 후보입니다. 연구·재료·시설·계급·능력치·생존/부상 상태·확률은 미판정입니다. 복제·아이템 전환은 같은 대원의 후속 경로와 구분합니다.</p><label>출생처 <select data-v175-profile>'+profiles.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.sourceKoName||p.sourceEnName||p.id)+'</option>').join('')+'</select></label><div data-v175-output>펼치면 생산 경로를 불러옵니다.</div></details>';
 const d=host.querySelector('details'),select=host.querySelector('[data-v175-profile]'),out=host.querySelector('[data-v175-output]');
 let loaded=null,loading=false;
 function render(){
  const row=loaded?.rows.get(select.value);if(!row)return;
  const list=items=>items.length?'<ol>'+items.map(r=>'<li>'+r.path.map(button).join(' → ')+' <small>('+esc(bodyNames.get(r.entryBody)||r.entryBody)+' → '+esc(bodyNames.get(r.endBody)||r.endBody)+(r.result==='clone'?' · 복제':r.result==='item'?' · 아이템 전환':'')+')</small></li>').join('')+'</ol>':'<p>발견된 후보 없음</p>';
  out.innerHTML='<p>직접 구조 후보 '+row.direct.length+'개 · 선행 변신 후보 '+row.bridge.length+'개 · 내부 전용 '+row.internal.length+'개 · 미해결 '+row.unresolved.length+'개</p><p>초기 변신 이력: '+(row.inheritedHistory.map(button).join(' ')||'없음')+' · 탐색 상태 '+row.statesVisited+'개'+(row.depthLimited||row.stateLimited?' · 탐색 한도 도달':'')+'</p><details><summary>직접 구조 후보 '+row.direct.length+'개</summary>'+list(row.direct)+'</details><details open><summary>선행 변신·병종 전환 후보 '+row.bridge.length+'개</summary>'+list(row.bridge)+'</details><details><summary>내부 전용 '+row.internal.length+'개</summary>'+row.internal.map(button).join(' ')+'</details><details><summary>미해결 '+row.unresolved.length+'개 (불가능 확정 아님)</summary>'+row.unresolved.map(button).join(' ')+'</details><p><a href="'+esc(url.href)+'">전체 생산 JSON</a> · 최대 경로 길이 '+loaded.snapshot.limits.maxDepth+'단계</p>';
 }
 d.addEventListener('toggle',async()=>{if(!d.open||loading||loaded)return;loading=true;out.textContent='구조 경로 읽는 중…';try{loaded=await load(data);if(host.isConnected)render();}catch(e){out.textContent='구조 경로 연결 실패: '+e.message;}finally{loading=false;}});
 select.addEventListener('change',render);
}
