// V78 replay catalog browser. No simulation, no synthetic stat vectors.
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(v).toLocaleString('ko-KR');
const stats=[['tu','행동력'],['stamina','지구력'],['health','건강'],['bravery','용기'],['reactions','반응'],['firing','사격'],['throwing','투척'],['strength','근력'],['psiStrength','정신력'],['psiSkill','정신기술'],['melee','격투'],['mana','마나']];
const money=n=>'$'+fmt(n);
const diff=n=>n>0?'+'+fmt(n):fmt(n);
const delta=n=>'<span class="'+(n>0?'positive':n<0?'negative':'')+'">'+diff(n)+'</span>';
const safeNum=n=>Number.isSafeInteger(n);
const rankName=n=>n===0?'계급 0':'계급 '+n+' (조건부 승급)';
const growthName=n=>n?'성장 상한 1회':'성장 없음';
const validStats=o=>o&&stats.every(([k])=>safeNum(o[k]));
const groupKey=g=>'rank-'+g.rank+(g.growthCount?'-one-growth':'-no-growth');
const setOptions=(element,entries,preferred)=>{element.replaceChildren(...entries.map(([value,label])=>new Option(label,value)));if(entries.some(([v])=>String(v)===String(preferred)))element.value=String(preferred);};
function validate(d){
 if(d.schema!=='ATLAS_HERBALIST_COMPACT_CATALOG_V1'||d.publication?.nativeCertified!==false||
 d.limits?.gameCertified!==false||d.targetState!==489||!Array.isArray(d.groups)||!Array.isArray(d.sequences)||!Array.isArray(d.scenarios)||!Array.isArray(d.trainingCatalog)||
 d.summary.comparisonGroups!==d.groups.length||d.summary.sequences!==d.sequences.length)throw Error('지원하지 않는 카탈로그 형식');
 const groupMap=new Map(d.groups.map(g=>[g.id,g])),trainingMap=new Map(d.trainingCatalog.map(t=>[t.id,t]));
 if(groupMap.size!==d.groups.length||trainingMap.size!==d.trainingCatalog.length||d.groups.some(g=>!validStats(g.stats)||!validStats(g.raw)||!validStats(g.bonus)||!safeNum(g.cost)||!safeNum(g.recoveryDays)||g.scenario!==groupKey(g)||!g.representative?.trainingIds?.every(k=>trainingMap.has(k))))throw Error('그룹 데이터 오류');
 let good=0,bad=0;const seen=new Set(),counts=new Map();
 for(const s of d.sequences){
  if(!s.trainingIds.every(k=>trainingMap.has(k))||s.placements.length!==s.trainingIds.length+2)throw Error('훈련 순서 누락');
  for(const [i,p] of s.placements.entries()){
   if(seen.has(p.rowId)||(p.growthSlot??-1)!==i-1||!!p.groupId===!!p.failure)throw Error('성장 배치 오류');
   seen.add(p.rowId);
   if(p.groupId){if(!groupMap.has(p.groupId))throw Error('그룹 참조 누락');good++;counts.set(p.groupId,(counts.get(p.groupId)||0)+1);}else bad++;
  }
 }
 if(good!==d.summary.successful||bad!==d.summary.failed||seen.size!==d.summary.attempts||
 d.groups.some(g=>counts.get(g.id)!==g.routeCount)||d.scenarios.some(s=>s.nondominated.some(k=>groupMap.get(k)?.scenario!==s.scenario)||Object.values(s.selection).some(k=>k!==null&&groupMap.get(k)?.scenario!==s.scenario)))throw Error('카탈로그 연결 오류');
 return {groupMap,trainingMap};
}
function init(d){
 const {groupMap,trainingMap}=validate(d);
 const name=k=>trainingMap.get(k)?.koName||k;
 const sequenceLabel=ids=>ids.map(name).join(' → ');
 const groupLabel=g=>g.id+' · '+rankName(g.rank)+' · '+growthName(g.growthCount)+' · 마나 '+g.stats.mana+' · '+money(g.cost);
 const slotName=(slot,ids)=>slot===null?'성장 없음':slot===0?'첫 훈련 이전':slot===ids.length?'마지막 훈련 이후':name(ids[slot-1])+' 이후';
 const metrics=[['실행 시나리오',d.summary.attempts],['성공 시나리오',d.summary.successful],['훈련 순서',d.summary.sequences],['비교 그룹',d.groups.length]];
 $('metrics').innerHTML=metrics.map(([k,v])=>'<div class="metric"><small>'+esc(k)+'</small><strong>'+fmt(v)+'</strong></div>').join('');
 $('groups').querySelector('thead').innerHTML='<tr><th>그룹 / 선택</th><th>비용</th><th>회복일</th><th>경로 수</th>'+stats.map(([k,label])=>'<th>'+label+'</th>').join('')+'</tr>';
 const allOptions=d.groups.map(g=>[g.id,groupLabel(g)]);
 setOptions($('base'),allOptions,'G0001');setOptions($('target'),allOptions,'G0006');
 function selectGroup(id,dest='target',scroll=false){
  if(!groupMap.has(id)||!['base','target'].includes(dest))return;
  $(dest).value=id;renderComparison();renderGroups();
  if(scroll)$('compare').scrollIntoView({block:'start',behavior:'auto'});
 }
 function renderGroups(){
  const scenario='rank-'+$('rank').value+($('growth').value==='1'?'-one-growth':'-no-growth');
  const s=d.scenarios.find(x=>x.scenario===scenario);
  const all=d.groups.filter(g=>g.scenario===scenario),sort=$('sort').value;
  const rows=all.filter(g=>!$('frontier').checked||g.nondominated).sort((a,b)=>{
   const primary=['cost','recoveryDays'].includes(sort)?a[sort]-b[sort]:b.stats[sort]-a.stats[sort];
   return primary||a.cost-b.cost||a.recoveryDays-b.recoveryDays||a.id.localeCompare(b.id);
  });
  $('scenarioSummary').textContent='현재 조건: '+fmt(s.rows)+'개 성공 경로 / '+all.length+'개 그룹 / '+s.nondominated.length+'개 비지배 그룹 · 표시 '+rows.length+'개';
  const quick=[['최저 명목 비용',s.selection.lowestNominalCost],['마나 최대 · 최저 비용',s.selection.maximumManaAtLowestNominalCost],['모든 능력치 최대 동시 달성',s.selection.jointStatMaximumAtLowestNominalCost]];
  $('quick').innerHTML=quick.map(([label,id])=>'<button type="button" '+(id?'data-pick="'+esc(id)+'"':'disabled title="이 조건에서는 모든 최대치가 한 그룹에 모이지 않습니다"')+'>'+label+(id?' · '+esc(id):' · 없음')+'</button>').join('');
  $('groups').querySelector('tbody').innerHTML=rows.map(g=>'<tr data-group="'+esc(g.id)+'" data-selected="'+(g.id===$('target').value||g.id===$('base').value)+'"><td><strong>'+esc(g.id)+'</strong><span class="group-label">'+(g.nondominated?'비지배':'다른 조합으로 개선 가능')+'</span><button type="button" data-base="'+esc(g.id)+'" aria-label="'+esc(g.id)+' 기준으로 선택">기준</button><button type="button" data-pick="'+esc(g.id)+'" aria-label="'+esc(g.id)+' 비교 대상으로 선택">비교</button></td><td>'+money(g.cost)+'</td><td>'+fmt(g.recoveryDays)+'</td><td>'+fmt(g.routeCount)+'</td>'+stats.map(([k])=>'<td>'+fmt(g.stats[k])+'</td>').join('')+'</tr>').join('');
 }
 function route(g,label){
  const r=g.representative,items=[],promotionMap=new Map();
  for(const p of r.promotions||[]){if(!promotionMap.has(p.before))promotionMap.set(p.before,[]);promotionMap.get(p.before).push(p.rank);}
  for(let i=0;i<=r.trainingIds.length;i++){
   if(r.growthSlots.includes(i))items.push('<li class="growth">전투 성장 상한 도달 가정</li>');
   if(i===r.trainingIds.length)break;
   const k=r.trainingIds[i];
   for(const rank of promotionMap.get(k)||[])items.push('<li class="promotion">계급 '+fmt(rank)+' 승급 가정</li>');
   items.push('<li>'+esc(name(k))+'</li>');
  }
  const receiptNames={STR_APPLE:'사과',STR_MEDI_KIT:'의료 키트',STR_SECTOWEED:'섹토위드'};
  const receipt=Object.entries(r.materialReceipt||{}).map(([k,v])=>esc(receiptNames[k]||k)+' '+fmt(v.before)+' → '+fmt(v.after)+' ('+diff(v.delta)+')').join(' · ');
  return '<article class="route"><h3>'+esc(label)+' · '+esc(g.id)+'</h3><p class="subtle">'+esc(r.rowId)+' · '+fmt(g.routeCount)+'개 동등 비교 경로 중 대표</p><ol>'+items.join('')+'</ol><p class="subtle">약초사 변환 재료: '+receipt+'</p></article>';
 }
 function renderComparison(){
  const a=groupMap.get($('base').value),b=groupMap.get($('target').value);if(!a||!b)return;
  const same=a.scenario===b.scenario;
  const rows=stats.map(([k,label])=>'<tr><th scope="row">'+label+'</th><td>'+fmt(a.stats[k])+'</td><td>'+fmt(b.stats[k])+'</td><td>'+delta(b.stats[k]-a.stats[k])+'</td><td>'+fmt(b.raw[k])+' / '+diff(b.bonus[k])+'</td></tr>').join('');
  $('comparison').innerHTML='<p class="subtle">'+(same?'동일 계급·성장 가정 내 비교입니다.':'계급 또는 성장 가정이 서로 다릅니다. 차이는 훈련 효과만을 뜻하지 않습니다.')+'</p><p>명목 비용 '+money(a.cost)+' → '+money(b.cost)+' ('+diff(b.cost-a.cost)+') · 회복기간 합계 '+fmt(a.recoveryDays)+'일 → '+fmt(b.recoveryDays)+'일 ('+diff(b.recoveryDays-a.recoveryDays)+')</p><div class="scroll" tabindex="0" role="region" aria-label="두 육성 그룹 상세 능력치"><table><thead><tr><th>능력치</th><th>기준 '+esc(a.id)+'</th><th>비교 '+esc(b.id)+'</th><th>차이</th><th>비교 원시 / 보너스</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  $('routes').innerHTML=route(a,'기준')+route(b,'비교');
 }
 function renderSequenceOptions(){
  const old=$('sequence').value,q=$('query').value.trim().toLocaleLowerCase('ko-KR'),length=$('length').value;
  const options=d.sequences.flatMap((s,i)=>{
   const label=sequenceLabel(s.trainingIds),hay=(label+' '+s.trainingIds.join(' ')).toLocaleLowerCase('ko-KR');
   return (length==='all'||s.trainingIds.length===Number(length))&&(!q||hay.includes(q))?[[String(i),label]]:[];
  });
  setOptions($('sequence'),options,old);$('sequence').disabled=!options.length;
  $('sequenceCount').textContent='일치하는 훈련 순서 '+fmt(options.length)+' / '+fmt(d.sequences.length)+'개';
  renderPlacements();
 }
 function renderPlacements(){
  const s=$('sequence').value===''?null:d.sequences[Number($('sequence').value)];
  if(!s){$('placements').innerHTML='<p class="subtle">일치하는 훈련 순서가 없습니다.</p>';return;}
  $('placements').innerHTML='<table><thead><tr><th>성장 위치</th><th>결과</th><th>마나</th><th>사격</th><th>투척</th><th>상세 비교</th></tr></thead><tbody>'+s.placements.map(p=>{
   const g=groupMap.get(p.groupId);
   return '<tr data-row="'+esc(p.rowId)+'"><th scope="row">'+esc(slotName(p.growthSlot,s.trainingIds))+'</th>'+(g?'<td>'+esc(g.id)+' · 성공</td><td>'+fmt(g.stats.mana)+'</td><td>'+fmt(g.stats.firing)+'</td><td>'+fmt(g.stats.throwing)+'</td><td><button type="button" data-pick="'+esc(g.id)+'">결과 비교</button></td>':'<td class="failure" colspan="5">실패 · '+esc(p.failure)+'</td>')+'</tr>';
  }).join('')+'</tbody></table>';
 }
 $('conditions').innerHTML='<div class="scroll" tabindex="0"><table><thead><tr><th>훈련</th><th>최소 계급</th><th>비용</th><th>회복일</th><th>병종</th></tr></thead><tbody>'+d.trainingCatalog.map(t=>'<tr><td>'+esc(t.koName)+'<span class="group-label">'+esc(t.id)+'</span></td><td>'+fmt(t.minRank)+'</td><td>'+money(t.cost)+'</td><td>'+fmt(t.recoveryTime)+'</td><td>'+esc(t.allowedSoldierTypes.map(k=>k==='STR_SOLDIER_NEKOMIMI_H'?'약초사':'일반 캣걸').join(', '))+'</td></tr>').join('')+'</tbody></table></div><p class="subtle">이 캠페인에서 미해금 또는 다른 출력으로 제외된 훈련 '+d.unavailable.length+'개</p><ul>'+d.unavailable.map(t=>'<li>'+esc(t.koName||t.id)+' · '+esc(t.missingResearch.join(', ')||'다른 변환 결과')+'</li>').join('')+'</ul>';
 $('sources').innerHTML='<ul>'+d.limitations.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul><p>원본 카탈로그: <code>'+esc(d.publication.catalogFile)+'</code><br>SHA-256 <code>'+esc(d.publication.catalogSha256)+'</code></p><p>전체 원장: <code>'+esc(d.comparisonFile)+'</code><br>SHA-256 <code>'+esc(d.comparisonSha256)+'</code></p><p><a href="herbalist-catalog-v78.json" download>현재 경량 JSON 저장</a> · <a href="https://github.com/road2man-cloud/xpiratez-data-atlas/blob/390df59076ee2e7bf9d9340cd0ce2e675af23942/docs/career-v78-herbalist-comparison-20261130.md">V78 재현 문서</a></p>';
 for(const id of ['rank','growth','sort','frontier'])$(id).addEventListener('change',renderGroups);
 for(const id of ['base','target'])$(id).addEventListener('change',()=>{renderComparison();renderGroups();});
 $('length').addEventListener('change',renderSequenceOptions);$('query').addEventListener('input',renderSequenceOptions);$('sequence').addEventListener('change',renderPlacements);
 $('content').addEventListener('click',e=>{const button=e.target.closest('button[data-pick],button[data-base]');if(button)selectGroup(button.dataset.base||button.dataset.pick,button.dataset.base?'base':'target',true);});
 renderGroups();renderComparison();renderSequenceOptions();
 $('status').textContent='V78 카탈로그 · 조건부 육성 결과 '+fmt(d.summary.attempts)+'개 연결 완료';
 $('content').hidden=false;
}
try{
 const response=await fetch('./herbalist-catalog-v78.json?v=78',{cache:'no-cache'});
 if(!response.ok)throw Error('카탈로그 HTTP '+response.status);
 init(await response.json());
}catch(error){$('status').textContent='육성 카탈로그를 읽을 수 없습니다. '+error.message+' · HTTP 서버에서 이 페이지를 다시 열어 주세요.';$('status').dataset.error='true';}
