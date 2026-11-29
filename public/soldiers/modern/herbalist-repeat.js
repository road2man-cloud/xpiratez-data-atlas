const $=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('ko-KR'),money=n=>'$'+fmt(n);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={tu:'행동력',stamina:'지구력',health:'건강',bravery:'용기',reactions:'반응',firing:'사격',throwing:'투척',strength:'근력',psiStrength:'정신력',psiSkill:'정신기술',melee:'격투',mana:'마나'};
const metric=(k,v)=>'<div class="metric"><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>';
try{
 const response=await fetch('herbalist-repeat-v80.json?v=80',{cache:'no-cache'});
 if(!response.ok)throw Error('HTTP '+response.status);
 const d=await response.json();
 if(d.schema!=='ATLAS_HERBALIST_REPEAT_PUBLIC_V1'||d.limits.gameCertified!==false||d.rows.length!==d.summary.successful||d.rows.length+d.failures.length!==d.summary.attempts)throw Error('카탈로그 형식 오류');
 const byFamily=new Map(d.summaries.map(s=>[s.id,d.rows.filter(r=>r.family===s.id).sort((a,b)=>a.count-b.count)]));
 for(const s of d.summaries){
  const rows=byFamily.get(s.id);
  if(rows.length!==s.successes||!rows.some(r=>r.id===s.cheapestMaxRow)||rows.some(r=>!Number.isSafeInteger(r.count)||!Number.isSafeInteger(r.cost)||Object.keys(labels).some(k=>!Number.isSafeInteger(r.raw[k])||!Number.isSafeInteger(r.bonus[k])||!Number.isSafeInteger(r.stats[k]))))throw Error('결과 연결 오류');
 }
 $('metrics').innerHTML=[['시나리오',fmt(d.summary.attempts)],['성공',fmt(d.summary.successful)],['훈련 순서',fmt(d.summary.families)],['최대 마나',fmt(d.summary.maxMana)]].map(([k,v])=>metric(k,v)).join('');
 $('families').querySelector('tbody').innerHTML=d.summaries.map(s=>'<tr><th scope="row">'+esc(s.label)+'</th><td>'+fmt(s.maxMana)+'</td><td>'+fmt(s.cheapestMaxCount)+'</td><td>'+money(s.cheapestMaxCost)+'</td><td><button type="button" data-family="'+esc(s.id)+'">상세</button></td></tr>').join('');
 $('family').replaceChildren(...d.summaries.map(s=>new Option(s.label,s.id)));
 $('family').value='grown-gun-herb-repeat';
 function render(){
  const rows=byFamily.get($('family').value),r=rows.find(r=>r.count===Number($('count').value)),previous=rows.find(v=>v.count===r.count-1);
  $('result').innerHTML=[['원시 마나',fmt(r.raw.mana)],['영구 보너스','+'+fmt(r.bonus.mana)],['유효 마나',fmt(r.stats.mana)],['명목 비용',money(r.cost)]].map(([k,v])=>metric(k,v)).join('');
  $('marginal').textContent='계급 인덱스 '+r.finalRank+' · 회복일 합계 '+r.recoveryDays+'일 · '+(previous?'직전 횟수 대비 마나 '+(r.stats.mana-previous.stats.mana)+' 증가 / 비용 '+money(r.cost-previous.cost)+' 증가':'혈연중시 적용 전')+(previous&&r.stats.mana===previous.stats.mana?' · 이번 추가 적용은 마나 상승 없음':'');
  $('repeats').querySelector('tbody').innerHTML=rows.map((v,i)=>'<tr'+(v.id===r.id?' style="background:#233a50"':'')+'><th scope="row"><button type="button" data-count="'+v.count+'">'+v.count+'회</button></th><td>'+fmt(v.raw.mana)+'</td><td>+'+fmt(v.bonus.mana)+'</td><td>'+fmt(v.stats.mana)+'</td><td>'+(i?fmt(v.stats.mana-rows[i-1].stats.mana):'—')+'</td><td>'+money(v.cost)+'</td></tr>').join('');
  $('stats').querySelector('tbody').innerHTML=Object.entries(labels).map(([k,label])=>'<tr><th scope="row">'+label+'</th><td>'+fmt(r.raw[k])+'</td><td>'+fmt(r.bonus[k])+'</td><td>'+fmt(r.stats[k])+'</td></tr>').join('');
 }
 function chooseFamily(){
  const s=d.summaries.find(s=>s.id===$('family').value),rows=byFamily.get(s.id);
  $('count').replaceChildren(...rows.map(r=>new Option(r.count+'회',r.count)));
  $('count').value=String(s.cheapestMaxCount);render();
 }
 $('family').addEventListener('change',chooseFamily);$('count').addEventListener('change',render);
 $('content').addEventListener('click',e=>{
  const b=e.target.closest('button[data-family],button[data-count]');if(!b)return;
  if(b.dataset.family!==undefined){$('family').value=b.dataset.family;chooseFamily();$('detail').scrollIntoView({block:'start'});}
  else{$('count').value=b.dataset.count;render();}
 });
 $('source').textContent=d.sourceFile+' · SHA-256 '+d.sourceSha256;
 chooseFamily();$('status').textContent=fmt(d.summary.attempts)+'개 반복 시나리오 연결 완료';$('content').hidden=false;
}catch(error){$('status').textContent='카탈로그 로딩 실패: '+error.message;$('status').dataset.error='true';}
