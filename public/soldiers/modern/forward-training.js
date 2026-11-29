const $=id=>document.getElementById(id);
const fmt=n=>Number.isFinite(n)?n.toLocaleString("ko-KR"):"—";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pathKey=p=>JSON.stringify(p);
const date=s=>s?.replace("T"," ").replace(/:00\.000Z$/,"")||"—";
const metric=(label,value)=>'<div class="metric"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
const option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
const table=(heads,rows)=>'<thead><tr>'+heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody>';
export function availableRoutes(c,budget,days){
 return c.frontier.filter(r=>r.cost<=budget&&r.days<=days);
}
export function signed(n){return n>0?"+"+fmt(n):fmt(n);}
export function matchesReplay(run,c,route){
 return run.members.find(m=>m.caseId===c.id&&pathKey(m.steps.map(t=>t.id))===pathKey(route.path)&&Object.keys(route.effective).every(k=>m.final[k]===route.effective[k]));
}
function init(d){
 if(d.schema!=="ATLAS_FORWARD_TRAINING_EXPLORER_V4_27"||d.actualGameCertified!==false||d.normalizationComplete!==false)throw Error("원장 스키마 불일치");
 const name=id=>d.labels[id]||id,stat=k=>d.statLabels[k]||k;
 const label=c=>c.kind==="existing"?"기존 대원 · "+c.id:({MIN:"최저 출생",MID:"중간 출생",MAX:"최고 출생"}[c.tag]||"최고 출생 (정신력 "+c.birth.psiStrength+")");
 const path=p=>p.length?p.map(name).join(" → "):"추가 훈련 없음";
 const maxCost=Math.max(...d.cases.flatMap(c=>c.frontier.map(r=>r.cost))),maxDays=Math.max(...d.cases.flatMap(c=>c.frontier.map(r=>r.days)));
 const params=new URLSearchParams(location.search);
 let c,route,rows=[];
 $("metrics").innerHTML=[["출생 조건",d.summary.birthCases],["기존 대원",d.summary.existingCases],["탐색 상태",d.summary.nodes],["파레토 경로",d.summary.frontierRows],["시간축 재현",d.summary.replayed],["후속 조건 기록",d.summary.gapRows]].map(([k,v])=>metric(k,fmt(v))).join("");
 $("scope").textContent="해금된 훈련: "+d.candidateIds.map(name).join(" · ")+" / "+date(d.source.startDate)+" 기준 탐색, "+date(d.source.endDate)+"까지 시간축 재현.";
 $("body").innerHTML=d.bodies.map(b=>option(b,name(b))).join("");
 $("body").value=d.bodies.includes(params.get("body"))?params.get("body"):"STR_SOLDIER_M";
 $("root").innerHTML=d.runs.map(r=>option(r.root,r.root)).join("");
 if(d.runs.some(r=>r.root===params.get("root")))$("root").value=params.get("root");
 function setCases(preferred){
  const list=d.cases.filter(x=>x.body===$("body").value);
  $("case").innerHTML=list.map(x=>option(x.id,label(x)+" · PSI "+x.birth.psiStrength)).join("");
  $("case").value=list.some(x=>x.id===preferred)?preferred:list.find(x=>x.tag==="MAX").id;
 }
 function limit(id,max){const el=$(id);if(el.value.trim()==="")return max;return Math.max(0,Math.floor(Number(el.value)||0));}
 function updateUrl(){const p=new URLSearchParams({body:c.body,case:c.id,root:$("root").value,budget:String(limit("budget",maxCost)),days:String(limit("days",maxDays))});try{history.replaceState(null,"","?"+p.toString());}catch{}}
 function renderReplay(){
  const run=d.runs.find(x=>x.root===$("root").value),m=matchesReplay(run,c,route);
  if(!m){$("replay").innerHTML="<p>선택한 출발 조건·경로의 별도 시간축 재현 기록 없음. 능력치 모델 탐색 결과로만 표시합니다.</p>";return;}
  const steps=m.steps.map(t=>'<div class="replay-step"><strong>'+esc(name(t.id))+'</strong><small>'+esc(date(t.start))+' → '+esc(date(t.end))+' · '+fmt(t.days)+'일 · '+fmt(t.cost)+'달러</small><small>'+esc(Object.entries(t.delta).filter(([,n])=>n!==0).map(([k,n])=>stat(k)+" "+signed(n)).join(" · ")||"능력치 변화 없음")+'</small></div>').join("");
  $("replay").innerHTML='<p class="positive">조건부 시간축 재현 일치 · '+esc(m.id)+' · 최종 합계 '+fmt(m.score)+'</p><p>고용 '+esc(date(m.hireDate))+' · '+fmt(m.hireCost)+'달러 → 도착 '+esc(date(m.arrivalDate))+' · 월급 '+fmt(m.salary)+'</p>'+steps+'<details><summary>캠페인 공통 월간 원장</summary><p>전체 캠페인 '+esc(date(run.start))+' → '+esc(date(run.end))+' · 시작 잔액 '+fmt(run.startFunds)+' · 종료 '+fmt(run.endFunds)+' · 판매 '+fmt(run.income)+' · 직접 지출 '+fmt(run.spend)+'</p><div class="scroll"><table>'+table(["월","평가","지원","유지비","보너스","잔액"],run.monthly.map(m=>'<tr>'+[m.month,m.rating,m.countryFunding,m.maintenance,m.bonus,m.after].map(v=>'<td>'+fmt(v)+'</td>').join("")+'</tr>'))+'</table></div><p>체크포인트 SHA-256 <code>'+esc(run.checkpointHash)+'</code></p></details>';
 }
 function renderGaps(){
  const list=d.gaps.find(g=>g.body===c.body)?.targets||[];
  const research=r=>'<li><strong>'+esc(name(r.id))+'</strong> <code>'+esc(r.id)+'</code> · '+({disabled:"폐쇄",complete:"완료",missing:"미완료"}[r.state]||r.state)+(r.defined?"":" · 원본 색인 없음")+(r.dependencies.length?'<br>미완료 선행: '+r.dependencies.map(k=>esc(name(k))).join(" · "):"")+(r.requires.length?'<br>추가 요구: '+r.requires.map(k=>esc(name(k))).join(" · "):"")+(r.functions.length?'<br>기지 기능: '+r.functions.map(esc).join(", "):"")+(r.sample?'<br>연구 표본 '+esc(name(r.sample.id))+' · 재고 '+fmt(r.sample.stock):"")+'</li>';
  $("gaps").innerHTML='<p>'+esc(name(c.body))+' · 5종 탐색 범위 밖 '+fmt(list.length)+'건</p>'+list.map(t=>'<details class="gap"><summary>'+esc(t.name)+' · '+(t.unavailable?"내부 전용":t.research.some(r=>r.state==="disabled")?"폐쇄 연구":t.research.length||t.functions.length||t.items.length?"미충족 조건 있음":"탐색 범위 밖")+'</summary><p><code>'+esc(t.id)+'</code> · '+fmt(t.cost)+'달러 · '+fmt(t.days)+'일 회복'+(t.transfer?' · 이송 '+fmt(t.transfer)+'시간':'')+' · 요구 계급 '+fmt(t.rank)+'</p>'+(t.research.length?'<ul>'+t.research.map(research).join("")+'</ul>':"<p>기록된 요구 연구 충족</p>")+(t.functions.length?'<p>미확보 기지 기능: '+t.functions.map(esc).join(", ")+'</p>':"")+(t.items.length?'<p>재고 부족: '+t.items.map(i=>esc(name(i.id))+" "+fmt(i.stock)+"/"+fmt(i.need)).join(" · ")+'</p>':"")+'<p>최소 능력치: '+(Object.entries(t.minStats).map(([k,n])=>esc(stat(k))+" "+fmt(n)).join(" · ")||"없음")+'</p><small>원본: '+t.sourceFiles.map(esc).join(", ")+'</small></details>').join("");
 }
 function choose(i){
  route=rows[i];if(!route)throw Error("선택 경로 없음");
  $("bestMetrics").innerHTML=[["현재 선택 합계",fmt(route.score)],["기준 대비",signed(route.score-c.baseline.score)],["훈련 비용",fmt(route.cost)],["회복기간",fmt(route.days)+"일"]].map(([k,v])=>metric(k,v)).join("");
  $("selectedPath").innerHTML='<span class="path-item"><small>출발</small>'+esc(label(c))+'</span>'+route.path.map((id,i)=>'<span class="arrow" aria-hidden="true">→</span><span class="path-item"><small>'+fmt(i+1)+'</small>'+esc(name(id))+'</span>').join("");
  $("stats").innerHTML=table(["능력치","기준 실효","훈련 후 원본","영구 보너스","최종 실효","변화","성장캡","훈련캡"],d.statKeys.map(k=>{const delta=route.effective[k]-c.baseline.effective[k];return '<tr><td>'+esc(stat(k))+'</td><td>'+fmt(c.baseline.effective[k])+'</td><td class="'+(route.raw[k]>c.rawCaps[k]?"positive":"")+'">'+fmt(route.raw[k])+'</td><td>'+signed(route.bonus[k])+'</td><td class="'+(route.effective[k]>c.rawCaps[k]?"positive":"")+'">'+fmt(route.effective[k])+'</td><td class="'+(delta>0?"positive":delta<0?"negative":"")+'">'+signed(delta)+'</td><td>'+fmt(c.rawCaps[k])+'</td><td>'+fmt(c.trainingCaps[k])+'</td></tr>'; }));
  $("routes").innerHTML=table(["순서","합계","증가","직접비","회복일","선택"],rows.map((r,j)=>'<tr class="'+(i===j?"selected":"")+'"><td class="path-cell">'+esc(path(r.path))+'</td><td>'+fmt(r.score)+'</td><td>'+signed(r.score-c.baseline.score)+'</td><td>'+fmt(r.cost)+'</td><td>'+fmt(r.days)+'</td><td><button type="button" data-route="'+j+'" aria-pressed="'+(i===j)+'">'+(i===j?"선택됨":"비교")+'</button></td></tr>'));
  renderReplay();
 }
 function render(){
  c=d.cases.find(x=>x.id===$("case").value&&x.body===$("body").value);if(!c)throw Error("출발 조건 없음");
  rows=availableRoutes(c,limit("budget",maxCost),limit("days",maxDays));
  if(!rows.length)throw Error("기준 경로 누락");
  $("selectionStatus").textContent=name(c.body)+" · "+label(c)+" · "+fmt(rows.length)+"/"+fmt(c.frontier.length)+"개 파레토 경로 · "+fmt(c.nodes)+"개 상태 탐색. 합계 최대 경로를 우선 선택합니다.";
  choose(0);renderGaps();updateUrl();
 }
 $("body").addEventListener("change",()=>{setCases();render();});
 $("case").addEventListener("change",render);
 for(const id of ["budget","days"])$(id).addEventListener("input",render);
 $("root").addEventListener("change",()=>{renderReplay();updateUrl();});
 $("routes").addEventListener("click",e=>{const b=e.target.closest("button[data-route]");if(b){const i=Number(b.dataset.route);choose(i);$("routes").querySelector('button[data-route="'+i+'"]')?.focus();}});
 $("reset").addEventListener("click",()=>{$("budget").value=maxCost;$("days").value=maxDays;render();});
 for(const [id,max] of [["budget",maxCost],["days",maxDays]])if(params.has(id)&&Number.isFinite(Number(params.get(id))))$(id).value=Math.min(max,Math.max(0,Math.floor(Number(params.get(id)))));else $(id).value=max;
 $("sources").innerHTML='<p>별도 조회용 데이터 · <a href="../../data/overcap-forward-training-explorer-v4.json">JSON 원장</a></p>'+Object.values(d.source).filter(x=>x?.path).map(x=>'<p><code>'+esc(x.path)+'</code><br>SHA-256 <code>'+esc(x.sha256)+'</code></p>').join("")+'<p>V4.26 원본 생산기 및 체크포인트에서 파생했습니다. 전역 최적성·원본 게임 실행 인증 없음.</p>';
 setCases(params.get("case"));render();$("explorer").hidden=false;$("loadStatus").textContent="조건부 훈련 원장 로딩 완료";
}
if(typeof document!=="undefined"){
 fetch(new URL("../../data/overcap-forward-training-explorer-v4.json",import.meta.url)).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json();}).then(init).catch(e=>{$("loadStatus").textContent="조회 실패: "+e.message;});
}
