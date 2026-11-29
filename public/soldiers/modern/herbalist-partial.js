const $=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('ko-KR'),money=n=>'$'+fmt(n);
const keys=['tu','stamina','health','bravery','reactions','firing','throwing','strength','psiStrength','psiSkill','melee','mana'];
const labels={tu:'행동력',stamina:'지구력',health:'건강',bravery:'용기',reactions:'반응',firing:'사격',throwing:'투척',strength:'근력',psiStrength:'정신력',psiSkill:'정신기술',melee:'격투',mana:'마나'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=new Map([['STR_BASIC_FIREARMS_TRAINING','기본 총기 훈련'],['STR_ART_OF_TROUNCING','완파의 기술'],['STR_HERBALIST_TRAINING','약초의 길'],['STR_HONORED_WARRIOR_TRAINING','고양이 전사에게 영광을!'],['STR_NEPOTISM','혈연중시']]);
try{
 const response=await fetch('herbalist-partial-v82.json?v=82',{cache:'no-cache'});
 if(!response.ok)throw Error('HTTP '+response.status);
 const d=await response.json(),gm=new Map(d.groups.map(g=>[g.id,g]));
 if(d.schema!=='ATLAS_HERBALIST_PARTIAL_PUBLIC_V1'||d.limits.gameCertified!==false||gm.size!==d.summary.groups||
 d.groups.reduce((n,g)=>n+g.stateCount,0)!==d.summary.rows||
 d.groups.some(g=>!keys.every(k=>Number.isSafeInteger(g.stats[k])&&Number.isSafeInteger(g.raw[k])&&Number.isSafeInteger(g.bonus[k]))||
 !g.representative.trainingIds.every(id=>names.has(id)))||
 d.scenarios.some(s=>[...s.nondominated,s.cheapestMaxMana,...(s.jointMax?[s.jointMax]:[])].some(id=>{const g=gm.get(id);return !g||g.birthBand!==s.birthBand||g.profile!==s.profile||g.rank!==s.rank||g.missionCount!==s.missionCount;})))throw Error('카탈로그 연결 오류');
 const scenario=(band,profile,rank,missions)=>d.scenarios.find(s=>s.birthBand===band&&s.profile===profile&&s.rank===rank&&s.missionCount===missions);
 const metrics=[['탐색 상태',d.summary.visited],['약초사 최종 상태',d.summary.rows],['비교 그룹',d.summary.groups],['부분 성장 실행',d.summary.missionGrowthActions]];
 $('metrics').innerHTML=metrics.map(([k,v])=>'<div class="metric"><small>'+k+'</small><strong>'+fmt(v)+'</strong></div>').join('');
 $('flow').innerHTML=[['출생','투척 40','—',40,'일반 캣걸 최저 출생'],['임무 1','투척 XP 11','+6',46,'경험치 11은 RNG 2~6'],['임무 2','투척 XP 6','+4',50,'경험치 6은 RNG 1~4'],['훈련','기본 총기 훈련','—',50,'사격 +10, 반응 +3 보너스'],['훈련','완파의 기술','—',60,'훈련 원시 능력치 +10 적용']].map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('');
 let selected=null,current=null;
 function renderOptions(){
  const band=$('band').value,profiles=d.profiles.filter(p=>d.scenarios.some(s=>s.birthBand===band&&s.profile===p.id));
  const old=$('profile').value,defaultProfile=band==='min'?'two-mission-efficient':'no-battle-growth';
  $('profile').replaceChildren(...profiles.map(p=>new Option(p.label,p.id)));
  $('profile').value=profiles.some(p=>p.id===old)?old:defaultProfile;
  const ranks=[...new Set(d.scenarios.filter(s=>s.birthBand===band&&s.profile===$('profile').value).map(s=>s.rank))].sort((a,b)=>a-b);
  const oldRank=$('rank').value;$('rank').replaceChildren(...ranks.map(r=>new Option('계급 '+r+(r===1?' · 임무 승급':' · 조건부 승급'),r)));
  $('rank').value=oldRank!==''&&ranks.includes(Number(oldRank))?oldRank:String(ranks.includes(1)?1:ranks[0]);
  const missions=[...new Set(d.scenarios.filter(s=>s.birthBand===band&&s.profile===$('profile').value&&s.rank===Number($('rank').value)).map(s=>s.missionCount))].sort((a,b)=>a-b);
  const oldM=$('missions').value;$('missions').replaceChildren(...missions.map(m=>new Option(m+'회',m)));
  $('missions').value=oldM!==''&&missions.includes(Number(oldM))?oldM:String(missions.includes(2)?2:missions.at(-1));
  render();
 }
 function route(g){
  const r=g.representative,events=r.missionEvents||[];
  const trainingSteps=r.suffix.filter(s=>s.type==='transform');
  const missionRows=events.map(e=>'<tr><td>임무 종료 '+e.mission+'</td><td>훈련 '+e.afterTrainingCount+'개 적용 후</td><td>투척 XP '+e.experience.throwing+'</td><td>RNG +'+(e.rolls.primary.throwing||0)+'</td><td>'+e.before.throwing+' → '+e.after.throwing+'</td><td>'+(e.promoted?'신병 → 이등병':'추가 승급 없음')+'</td></tr>').join('');
  const gates=trainingSteps.map(s=>{
   const gate=Object.entries(s.gate||{}).map(([k,v])=>labels[k]+' '+v.before+'/'+v.required+' '+(v.passed?'통과':'미달')).join(' · ');
   return '<li><strong>'+esc(names.get(s.transform)||s.transform)+'</strong>'+(gate?'<p class="subtle">적용 전 훈련 조건: '+esc(gate)+'</p>':'')+'</li>';
  }).join('');
  const materials=Object.entries(r.materialReceipt||{}).map(([k,v])=>esc(k)+' '+v.before+' → '+v.after).join(' · ');
  return '<h3>훈련 순서</h3><ol>'+gates+'</ol><h3>임무 종료 성장 기록</h3><div class="scroll" tabindex="0"><table><thead><tr><th>단계</th><th>위치</th><th>경험치</th><th>선택 RNG</th><th>투척</th><th>계급</th></tr></thead><tbody>'+missionRows+'</tbody></table></div><p class="subtle">약초사 재료: '+esc(materials)+'</p>';
 }
 function render(){
  const band=$('band').value,profile=$('profile').value,rank=Number($('rank').value),missions=Number($('missions').value);
  current=scenario(band,profile,rank,missions);
  const rows=current?d.groups.filter(g=>g.birthBand===band&&g.profile===profile&&g.rank===rank&&g.missionCount===missions&&(!$('frontier').checked||current.nondominated.includes(g.id))).sort((a,b)=>a.cost-b.cost||a.recoveryDays-b.recoveryDays||a.id.localeCompare(b.id)):[];
  $('summary').textContent=current?fmt(current.rows)+'개 결과 · '+current.groups+'개 그룹 · 표시 '+rows.length+'개 · 비지배 '+current.nondominated.length+'개':'해당 조건 결과 없음';
  $('mana').disabled=!current;$('joint').disabled=!current?.jointMax;
  $('groups').querySelector('thead').innerHTML='<tr><th>그룹</th><th>비용</th><th>훈련 회복일</th><th>상태 수</th>'+keys.map(k=>'<th>'+labels[k]+'</th>').join('')+'</tr>';
  $('groups').querySelector('tbody').innerHTML=rows.map(g=>'<tr data-id="'+esc(g.id)+'"><th scope="row">'+esc(g.id)+' <button type="button" data-group="'+esc(g.id)+'">상세</button></th>'+[money(g.cost),g.recoveryDays,g.stateCount,...keys.map(k=>g.stats[k])].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('');
  if(rows.length)select(rows.some(g=>g.id===selected)?selected:rows[0].id);
  else{selected=null;$('selection').textContent='결과 없음';$('route').replaceChildren();$('stats').querySelector('tbody').replaceChildren();}
 }
 function select(id,scroll=false){
  const g=gm.get(id);if(!g)return;selected=id;
  $('selection').textContent=g.id+' · '+g.birthBand+' · '+g.profileLabel+' · 계급 '+g.rank+' · 임무 종료 '+g.missionCount+'회 · '+money(g.cost)+' · 훈련 회복 '+g.recoveryDays+'일';
  $('route').innerHTML=route(g);
  $('stats').querySelector('tbody').innerHTML=keys.map(k=>'<tr><th scope="row">'+labels[k]+'</th><td>'+g.raw[k]+'</td><td>+'+g.bonus[k]+'</td><td>'+g.stats[k]+'</td></tr>').join('');
  for(const tr of $('groups').querySelectorAll('tbody tr'))tr.dataset.selected=String(tr.dataset.id===selected);
  if(scroll)$('detail').scrollIntoView({block:'start'});
 }
 for(const id of ['band','profile','rank','missions'])$(id).addEventListener('change',id==='band'||id==='profile'||id==='rank'?renderOptions:render);
 $('frontier').addEventListener('change',render);
 $('groups').addEventListener('click',e=>{const b=e.target.closest('button[data-group]');if(b)select(b.dataset.group,true);});
 $('mana').addEventListener('click',()=>select(current.cheapestMaxMana,true));
 $('joint').addEventListener('click',()=>select(current.jointMax,true));
 $('limits').innerHTML=d.limitations.map(x=>'<li>'+esc(x)+'</li>').join('');
 $('source').textContent=d.sourceFile+' · SHA-256 '+d.sourceSha256+' · OXCE '+d.missionGrowthEvidence.engineArchiveSha256;
 renderOptions();$('status').textContent=fmt(d.summary.rows)+'개 부분 성장 결과 연결 완료';$('content').hidden=false;
}catch(error){$('status').textContent='카탈로그 로딩 실패: '+error.message;$('status').dataset.error='true';}
