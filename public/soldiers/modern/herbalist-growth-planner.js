import {buildCatalog} from './mission-growth-plan-v83.js';
const $=id=>document.getElementById(id);
const pct=p=>p.percent.toLocaleString('ko-KR',{minimumFractionDigits:0,maximumFractionDigits:4})+'%';
const fmt=n=>n.toLocaleString('ko-KR');
const td=(value,tag='td')=>{const el=document.createElement(tag);el.textContent=String(value);return el;};
function addRow(body,values){const tr=document.createElement('tr');for(const value of values)tr.append(td(value));body.append(tr);}
function samePlan(a,b){
 if(!a||!b)return a===b;
 return a.xp===b.xp&&a.missions===b.missions&&a.minimumGain===b.minimumGain&&a.maximumGain===b.maximumGain&&
  a.perMissionXp.join(',')===b.perMissionXp.join(',')&&a.probability.numerator===b.probability.numerator&&a.probability.denominator===b.probability.denominator;
}
try{
 const res=await fetch('herbalist-growth-planner-v83.json?v=83',{cache:'no-cache'});
 if(!res.ok)throw Error('HTTP '+res.status);
 const d=await res.json(),catalog=buildCatalog({maxDeficit:20,maxMissions:10});
 if(d.schema!=='ATLAS_MISSION_GROWTH_DEFAULT_V83'||d.gameCertified!==false||d.deficit!==10||d.planCount!==catalog.planCount||
 d.byMissions.length!==10||!d.byMissions.every((r,i)=>r.missionLimit===i+1&&r.targets.length===5&&r.targets.every((t,j)=>t.level===catalog.thresholds[j]&&samePlan(t.atMost,catalog.rows[9].byMissions[i].targets[j].atMost))))throw Error('기본 데이터와 계산기 결과 불일치');
 const names={'two-mission-efficient':'2임무 / 17 XP','two-mission-balanced':'2임무 / 22 XP','three-mission':'3임무 / 12 XP'};
 for(const e of d.v82Examples)addRow($('examples'),[names[e.id],e.perMissionXp.join(' + '),e.xp,pct(e.probability),e.minimumGain+'–'+e.maximumGain]);
 $('deficit').replaceChildren(...catalog.rows.map(r=>new Option('+'+r.deficit,r.deficit)));
 $('deficit').value='10';
 function render(){
  const deficit=Number($('deficit').value),level=Number($('threshold').value),mode=$('mode').value;
  const row=catalog.rows.find(r=>r.deficit===deficit);
  if(!row||!catalog.thresholds.includes(level)||!['exact','atMost'].includes(mode))throw Error('조건 선택 오류');
  const body=$('plans').querySelector('tbody');body.replaceChildren();
  let count=0;
  for(const m of row.byMissions){
   const p=m.targets.find(t=>t.level===level)[mode];
   if(!p){addRow(body,[m.missionLimit,'—','—','—','해당 조건 없음','—']);continue;}
   count++;
   addRow(body,[m.missionLimit,p.missions,fmt(p.xp),p.perMissionXp.join(' + '),pct(p.probability)+' ('+p.probability.numerator+'/'+p.probability.denominator+')',p.minimumGain+'–'+p.maximumGain]);
  }
  $('summary').textContent='필요 증가량 +'+deficit+' · '+(level===0?'가능성 > 0%':'목표 '+level+'% 이상')+' · '+(mode==='exact'?'정확히 N회':'최대 N회')+' · 충족 가능한 임무 제한 '+count+'/10';
 }
 for(const id of ['deficit','threshold','mode'])$(id).addEventListener('change',render);
 $('source').textContent='V82 원장 '+d.source.sourceSha256+' · OXCE 원본 '+d.source.engineArchiveSha256+' · 고정 XP 배치 '+fmt(catalog.planCount)+'개 · 목표 증가량 '+catalog.maxDeficit+'종';
 render();$('status').textContent='1,000개 고정 XP 배치 계산 완료 · 원본 기본 비교 데이터 일치';$('content').hidden=false;
}catch(e){$('status').textContent='성장 계산기 오류: '+e.message;$('status').dataset.error='true';}
