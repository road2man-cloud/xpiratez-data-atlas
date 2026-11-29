const $=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('ko-KR'),money=n=>'$'+fmt(n);
const labels={tu:'행동력',stamina:'지구력',health:'건강',bravery:'용기',reactions:'반응',firing:'사격',throwing:'투척',strength:'근력',psiStrength:'정신력',psiSkill:'정신기술',melee:'격투',mana:'마나'};
const keys=Object.keys(labels),bands=['min','mid','max'],names={min:'최소',mid:'중앙 정수',max:'최대'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cells=values=>values.map(v=>'<td>'+esc(v)+'</td>').join('');
try{
 const response=await fetch('herbalist-birth-v81.json?v=81',{cache:'no-cache'});
 if(!response.ok)throw Error('HTTP '+response.status);
 const d=await response.json(),groups=new Map(d.groups.map(g=>[g.id,g])),training=new Map(d.candidates.map(t=>[t.id,t.koName]));
 if(d.schema!=='ATLAS_HERBALIST_BIRTH_PUBLIC_V1'||d.limits.gameCertified!==false||groups.size!==d.summary.groups||d.groups.reduce((n,g)=>n+g.routeCount,0)!==d.summary.rows||
 d.groups.some(g=>!bands.includes(g.birthBand)||!keys.every(k=>Number.isSafeInteger(g.raw[k])&&Number.isSafeInteger(g.bonus[k])&&Number.isSafeInteger(g.stats[k]))||!g.representative.trainingIds.every(id=>training.has(id)))||
 d.scenarios.some(s=>[s.cheapestMaxMana,s.jointMax,...s.nondominated].filter(Boolean).some(id=>!groups.has(id)||groups.get(id).birthBand!==s.birthBand||groups.get(id).rank!==s.rank||groups.get(id).growthCount!==s.growthCount)))throw Error('카탈로그 연결 오류');
 $('metrics').innerHTML=[['탐색 상태',d.summary.visited],['약초사 상태',d.summary.rows],['비교 그룹',d.summary.groups],['최대 마나',d.summary.maxMana]].map(([k,v])=>'<div class="metric"><small>'+k+'</small><strong>'+fmt(v)+'</strong></div>').join('');
 $('birth').querySelector('tbody').innerHTML=keys.map(k=>'<tr><th scope="row">'+labels[k]+'</th>'+cells(bands.map(b=>d.birthVectors[b][k]))+'</tr>').join('');
 $('groups').querySelector('thead').innerHTML='<tr><th>그룹 / 선택</th><th>비용</th><th>회복일</th><th>경로 수</th>'+keys.map(k=>'<th>'+labels[k]+'</th>').join('')+'</tr>';
 let selected=null,scenario=null;
 function select(id,scroll=false){
  const g=groups.get(id);if(!g)return;selected=id;
  $('selection').textContent=g.id+' · '+names[g.birthBand]+' 출생 · 계급 '+g.rank+' · 성장 '+g.growthCount+'회 · '+money(g.cost)+' · 회복일 합계 '+g.recoveryDays;
  const route=g.representative.suffix.map(a=>a.type==='transform'?training.get(a.transform):a.type==='conditionalPromotion'?'계급 '+a.rank+' 승급 가정':a.type==='conditionalCapGrowth'?'성장 상한 도달 가정':a.type==='recruit'||a.type==='conditionalDirectBirth'?names[g.birthBand]+' 출생 고용':a.type);
  $('route').innerHTML='<ol>'+route.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>';
  $('stats').querySelector('tbody').innerHTML=keys.map(k=>'<tr><th scope="row">'+labels[k]+'</th>'+cells([d.birthVectors[g.birthBand][k],g.raw[k],g.bonus[k],g.stats[k]])+'</tr>').join('');
  for(const tr of $('groups').querySelectorAll('tbody tr'))tr.dataset.selected=String(tr.dataset.id===selected);
  if(scroll)$('detail').scrollIntoView({block:'start'});
 }
 function render(){
  scenario=d.scenarios.find(s=>s.birthBand===$('band').value&&s.rank===Number($('rank').value)&&s.growthCount===Number($('growth').value));
  const rows=scenario?d.groups.filter(g=>g.birthBand===scenario.birthBand&&g.rank===scenario.rank&&g.growthCount===scenario.growthCount&&(!$('frontier').checked||scenario.nondominated.includes(g.id))).sort((a,b)=>a.cost-b.cost||a.recoveryDays-b.recoveryDays||a.id.localeCompare(b.id)):[];
  $('summary').textContent=scenario?fmt(scenario.rows)+'개 상태 · '+scenario.groups+'개 그룹 · 표시 '+rows.length+'개':'새로운 유효 상태 없음: 이 범위에서는 두 번째 성장 상한 도달이 무효 행동이었습니다.';
  $('mana').disabled=!scenario?.cheapestMaxMana;$('joint').disabled=!scenario?.jointMax;
  $('groups').querySelector('tbody').innerHTML=rows.map(g=>'<tr data-id="'+esc(g.id)+'"><td><strong>'+esc(g.id)+'</strong> <button type="button" data-group="'+esc(g.id)+'">상세</button></td>'+cells([money(g.cost),g.recoveryDays,g.routeCount,...keys.map(k=>g.stats[k])])+'</tr>').join('');
  if(rows.length)select(rows.some(g=>g.id===selected)?selected:rows[0].id);
  else{selected=null;$('selection').textContent='선택할 결과 없음';$('route').replaceChildren();$('stats').querySelector('tbody').replaceChildren();}
 }
 for(const id of ['band','rank','growth','frontier'])$(id).addEventListener('change',render);
 $('mana').addEventListener('click',()=>select(scenario?.cheapestMaxMana,true));$('joint').addEventListener('click',()=>select(scenario?.jointMax,true));
 $('groups').addEventListener('click',e=>{const b=e.target.closest('button[data-group]');if(b)select(b.dataset.group,true);});
 $('limits').innerHTML=d.limitations.map(x=>'<li>'+esc(x)+'</li>').join('');
 $('source').textContent=d.sourceFile+' · SHA-256 '+d.sourceSha256;
 render();$('status').textContent=fmt(d.summary.rows)+'개 약초사 최종 상태 연결 완료';$('content').hidden=false;
}catch(error){$('status').textContent='카탈로그 로딩 실패: '+error.message;$('status').dataset.error='true';}
