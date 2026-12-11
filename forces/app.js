const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=v=>v==null||Number.isNaN(Number(v))?"—":Number(v).toLocaleString("ko-KR",{maximumFractionDigits:2});
const pct=v=>v==null?"—":(Number(v)*100).toFixed(Number(v)*100<10?2:1)+"%";
const dataBase="../data";
let db={index:[],vessels:[],counts:{}},rows=[],missionRows=[],vesselRows=[],support=null,detailCache=new Map(),editorialCache=new Map();
const state={q:"",kind:"all",ground:"",hunter:"",eventLinked:"",difficulty:1,sort:"koName",dir:1,page:1,pageSize:100};
let searchTimer=null;

async function jsonGz(url){const r=await fetch(url);if(!r.ok)throw new Error(url+" "+r.status);if(typeof DecompressionStream==="undefined")throw new Error("이 브라우저는 gzip 데이터 스트림 해제를 지원하지 않습니다.");const stream=r.body.pipeThrough(new DecompressionStream("gzip"));return new Response(stream).json()}
function stat(label,value,note=""){return '<div class="stat"><span>'+esc(label)+'</span><b>'+esc(fmt(value))+'</b>'+(note?'<span>'+esc(note)+'</span>':'')+'</div>'}
function kpis(xs){return '<div class="kpis">'+xs.map(x=>'<div class="kpi"><span>'+esc(x[0])+'</span><b class="'+esc(x[2]||'')+'">'+esc(x[1])+'</b></div>').join('')+'</div>'}
function namedChip(x,href=""){const body='<b>'+esc(x?.koName||x?.id||"—")+'</b><span class="sub">'+esc(x?.enName||"")+' · '+esc(x?.id||"")+'</span>';return href?'<a class="chip" href="'+href+'">'+body+'</a>':'<span class="chip">'+body+'</span>'}
function eventLink(x){return namedChip({id:x.eventId,koName:x.eventKoName,enName:x.eventEnName},'../events/#event='+encodeURIComponent(x.eventId))}
function itemLink(x){return namedChip(x,'../items/#item='+encodeURIComponent(x.id))}

function initFilters(){
  $("#search").addEventListener("input",e=>{state.q=e.target.value.trim().toLowerCase();state.page=1;if(searchTimer!==null)clearTimeout(searchTimer);if(!state.q)render();else searchTimer=setTimeout(()=>{searchTimer=null;render()},100)});
  for(const id of ["kind","ground","hunter","eventLinked"])$("#"+id).addEventListener("change",e=>{state[id]=e.target.value;state.page=1;render()});
  $("#difficulty").addEventListener("change",e=>{state.difficulty=Number(e.target.value);if(location.hash)route()});
  $("#drawer").addEventListener("change",e=>{if(e.target?.id==="detailDifficulty"){state.difficulty=Number(e.target.value);$("#difficulty").value=e.target.value;route()}else if(e.target?.id==="unitPeer"){const p=new URLSearchParams(location.hash.slice(1)),id=p.get("unit");if(id)location.hash=unitHref(id,e.target.value)}});
  $("#drawer").addEventListener("input",e=>{if(e.target?.id==="unitCatalogSearch")$("#unitCatalogResults").innerHTML=unitCatalogResultsMarkup(e.target.value)});
  $("#pageSize").addEventListener("change",e=>{state.pageSize=Number(e.target.value);state.page=1;render()});
  $("#prev").onclick=()=>{if(state.page>1){state.page--;render()}};
  $("#next").onclick=()=>{state.page++;render()};
  $("#closeDrawer").onclick=closeDrawer;$("#backdrop").onclick=closeDrawer;
  addEventListener("hashchange",route);
}
function renderSummary(){
  const c=db.counts||{};
  $("#summary").innerHTML=[stat("적 작전",c.missions),stat("총 wave",c.waves),stat("UFO",c.ufos),stat("종족",c.races),stat("적 유닛",c.units),stat("전술 배치",c.deployments),stat("지상 waypoint 작전",c.groundMissions),stat("Hunter-killer",c.hunterMissions),stat("이벤트 직접연결",c.eventLinkedMissions)].join("")+'<a class="stat" href="#units"><span>적 유닛 직접 검색</span><b>동급 비교</b><span>세력 · 계급 · 전투 능력치</span></a>';
}
function filtered(){
  // Keep the familiar mission list when search is empty. Queries search BOTH
  // missions and physical UFOs; the dropdown can explicitly show either class.
  const all=state.kind==="mission"?missionRows:state.kind==="vessel"?vesselRows:state.q?[...missionRows,...vesselRows]:missionRows;
  return all.filter(x=>{
    if(state.q&&!x.searchText.includes(state.q))return false;
    if(state.ground==="yes"&&!x.hasGround)return false;if(state.ground==="no"&&x.hasGround)return false;
    if(state.hunter==="yes"&&!x.hasHunter)return false;if(state.hunter==="no"&&x.hasHunter)return false;
    if(state.eventLinked==="yes"&&!x.eventLinkCount)return false;if(state.eventLinked==="no"&&x.eventLinkCount)return false;
    return true;
  });
}
function cmp(a,b,key){const av=a[key],bv=b[key];if(av==null&&bv==null)return 0;if(av==null)return 1;if(bv==null)return-1;if(typeof av==="number"&&typeof bv==="number")return av-bv;return String(av).localeCompare(String(bv),"ko",{numeric:true})}
const cols=[["kind","분류"],["koName","작전 / 이동체"],["scriptCount","missionScript"],["waveCount","wave수"],["raceCount","종족후보"],["deploymentCount","배치후보"],["maxHull","내구 최대"],["maxSpeed","최대속도"],["hasGround","착륙 waypoint"],["hasHunter","Hunter"],["eventLinkCount","이벤트"]];
function render(){
  rows=filtered().sort((a,b)=>state.dir*cmp(a,b,state.sort));
  const pages=Math.max(1,Math.ceil(rows.length/state.pageSize));state.page=Math.min(state.page,pages);
  const start=(state.page-1)*state.pageSize,pageRows=rows.slice(start,start+state.pageSize);
  $("#rowCount").textContent=rows.length.toLocaleString("ko-KR")+"개";$("#pageInfo").textContent=state.page+" / "+pages;
  $("#prev").disabled=state.page<=1;$("#next").disabled=state.page>=pages;
  $("#forceTable thead").innerHTML="<tr>"+cols.map(x=>'<th data-sort="'+x[0]+'">'+esc(x[1])+(state.sort===x[0]?(state.dir>0?" ▲":" ▼"):"")+"</th>").join("")+"</tr>";
  $("#forceTable tbody").innerHTML=pageRows.map(x=>{
    const isVessel=x.kind==="vessel";
    const second=isVessel
      ?('<span class="vessel-alias">연결 작전: '+esc([...new Set((x.missions||[]).map(m=>m.missionKoName))].slice(0,3).join(" · ")||"직접 연결 미확인")+'</span>')
      :((x.vesselNames||[]).length?'<span class="vessel-alias">등장 기체: '+esc(x.vesselNames.join(" · "))+'</span>':'');
    return '<tr data-kind="'+esc(x.kind)+'" data-id="'+esc(x.id)+'"><td><span class="role '+(isVessel?'secondary':'')+'">'+(isVessel?'이동체':'작전')+'</span></td><td><span class="name">'+esc(x.koName)+'</span>'+second+'<span class="sub">'+esc(x.enName)+' · '+esc(x.id)+'</span></td><td>'+(isVessel?'—':fmt(x.scriptCount))+'</td><td>'+fmt(x.waveCount)+'</td><td>'+fmt(x.raceCount)+'</td><td>'+fmt(x.deploymentCount)+'</td><td>'+fmt(isVessel?x.damageMax:x.maxHull)+'</td><td>'+fmt(x.maxSpeed)+'</td><td>'+(x.hasGround?'<span class="positive">있음</span>':'—')+'</td><td>'+(x.hasHunter?'<span class="warning">있음</span>':'—')+'</td><td>'+(x.eventLinkCount?'<span class="positive">'+fmt(x.eventLinkCount)+'</span>':'—')+'</td></tr>';
  }).join("");
  document.querySelectorAll("th[data-sort]").forEach(th=>th.onclick=()=>{const k=th.dataset.sort;if(state.sort===k)state.dir*=-1;else{state.sort=k;state.dir=1}render()});
  document.querySelectorAll("#forceTable tbody tr").forEach(tr=>tr.onclick=()=>{location.hash=(tr.dataset.kind==="vessel"?"vessel=":"force=")+encodeURIComponent(tr.dataset.id)});
}
function editorialMarkup(e){
  if(!e)return"";
  const row=(l,t)=>'<div class="editorial-row"><span>'+esc(l)+'</span><p>'+esc(t)+'</p></div>';
  return '<section class="section editorial"><div class="insight-head"><h3>GPT 적부대 인사이트</h3><span class="evidence">GPT 편집 · 룰셋 기반 자동 합성</span></div>'+row("정체",e.overview)+row("생성 원인",e.spawn)+row("이동",e.movement)+row("교전 편성",e.encounter)+row("위협",e.threat)+row("대응",e.action)+row("주의",e.caution)+'</section>';
}
function conditionMarkup(c){
  const labels={firstMonth:"첫 월",lastMonth:"마지막 월",executionOdds:"임무 실행 판정",startDelay:"최초 등장 대기",randomDelay:"추가 등장 대기",minDifficulty:"최소 난이도",maxDifficulty:"최대 난이도",minScore:"최소 점수",maxScore:"최대 점수",targetBaseOdds:"기지 공격 판정",maxRuns:"최대 실행"};
  const es=Object.entries(c||{});return es.length?'<div class="condition-cloud">'+es.map(x=>'<span class="condition"><b>'+esc(labels[x[0]]||x[0])+'</b> '+esc(fmt(x[1]))+((x[0]==="executionOdds"||x[0]==="targetBaseOdds")?"%":"")+'</span>').join("")+'</div>':'<div class="empty">스칼라 조건 없음</div>';
}
function triggersMarkup(t){
  const labels={researchTriggers:"필요한 연구",itemTriggers:"필요한 아이템",facilityTriggers:"필요한 시설",
    xcomBaseInRegionTriggers:"기지 지역",xcomBaseInCountryTriggers:"기지 국가"};
  const es=Object.entries(t||{});
  if(!es.length)return '<div class="empty">추가 연구·아이템·지역 조건 없음</div>';
  return es.map(([key,rows])=>'<div class="trigger-group"><b>'+esc(labels[key]||"추가 조건")+
    '</b><div>'+rows.map(x=>'<span class="trigger-chip '+(x.value===true?"required":x.value===false?"forbidden":"")+
    '" title="원본 식별자: '+esc(x.id)+'"><b>'+esc(x.koName||x.id)+'</b><span>'+
    (x.value===true?'필수':x.value===false?'있으면 차단':'조건 확인 필요')+
    '</span></span>').join("")+'</div></div>').join("");
}
function upstreamMarkup(s){
  const pos=s.upstreamEvents?.positive||[],neg=s.upstreamEvents?.negative||[];
  if(!pos.length&&!neg.length)return"";
  const one=(x,cls,label)=>'<div class="causal '+cls+'"><b>'+esc(label)+'</b> '+eventLink(x)+'<div class="sub">이 이벤트가 지급하는 '+esc(x.triggerKoName||x.triggerId)+' ('+esc(x.triggerId)+')가 '+esc(s.id)+'의 '+esc(x.triggerKind)+' '+(cls==="block"?"false":"true")+' gate와 연결됩니다.</div></div>';
  return pos.map(x=>one(x,"","이벤트 → 부대 활성화 경로")).join("")+neg.map(x=>one(x,"block","이벤트 → 부대 차단 경로")).join("");
}
function scriptsMarkup(d){
  if(!d.scripts?.length)return '<section class="section"><h3>이 임무가 등장하는 이유</h3>'+
    '<div class="unknown-note">현재 색인에서 임무 등장 조건을 찾지 못했습니다. 다른 임무·기지 방어·동적 호출 가능성이 남아 있습니다.</div></section>';
  return '<section class="section"><div class="insight-head"><h3>이 임무가 등장하는 이유</h3>'+
    '<span class="evidence direct">원본 규칙 · 상대 출현 비중</span></div>'+
    d.scripts.map((s,i)=>'<article class="script-force"><div class="script-head"><div>'+
    '<b>등장 가능 경로 '+(i+1)+'</b><span class="sub">후보 그룹 '+esc(s.bucket)+'</span>'+
    '<details class="atlas-technical-guidance"><summary>원본 스크립트 ID 확인</summary><code>'+
    esc(s.id)+'</code></details></div><span class="mission-weight">출현 가중치 '+
    fmt(s.weight)+'/'+fmt(s.totalWeight)+' · 후보 내 비중 '+pct(s.relativeShare)+'</span></div>'+
    conditionMarkup(s.conditions)+triggersMarkup(s.triggers)+upstreamMarkup(s)+
    (s.raceWeightsOverride?.length?'<details><summary>별도 적 종족 추첨 규칙</summary>'+
      raceWeightTables(s.raceWeightsOverride)+'</details>':'')+'</article>').join("")+
    '<p class="muted">이 비중은 같은 임무 후보 그룹 안에서의 상대값입니다. 발생 시기·지역·추가 판정까지 모두 포함한 최종 출현 확률은 아닙니다.</p></section>';
}
function raceWeightTables(groups){
  if(!groups?.length)return'<div class="empty">raceWeights 없음</div>';
  return groups.map(g=>'<div class="race-card"><b>버킷 '+esc(g.bucket)+' · 총 weight '+fmt(g.totalWeight)+'</b><table class="race-weight-table"><thead><tr><th>종족</th><th class="num">weight</th><th class="num">조건부 share</th></tr></thead><tbody>'+g.options.map(x=>'<tr><td>'+namedChip({id:x.id,koName:support?.races?.[x.id]?.koName||x.id,enName:support?.races?.[x.id]?.enName||""})+'</td><td class="num">'+fmt(x.weight)+'</td><td class="num relative">'+pct(x.relativeShare)+'</td></tr>').join("")+'</tbody></table></div>').join("");
}
function trajectoryMarkup(t,effectiveSpeedMax){
  if(!t)return'<div class="unknown-note">trajectory 규칙 미확인</div>';
  return '<div><p class="sub">trajectory '+esc(t.id)+' · groundTimer '+fmt(t.groundTimer)+(t.hasGround?' · 지상/착륙 구간 포함':'')+'</p><table class="trajectory"><thead><tr><th>#</th><th>상태/고도</th><th>zone</th><th>speed%</th><th>기본 속도</th><th>race 적용 속도</th></tr></thead><tbody>'+t.waypoints.map(p=>'<tr class="'+(p.isGround?"ground-row":"")+'"><td>'+p.index+'</td><td>'+esc(p.altitudeKo)+'</td><td>'+fmt(p.zone)+'</td><td>'+fmt(p.speedPct)+'%</td><td>'+(p.isGround?"착륙":fmt(p.baseEffectiveSpeed))+'</td><td>'+(p.isGround?"착륙":fmt(effectiveSpeedMax*p.speedPct/100))+'</td></tr>').join("")+'</tbody></table>'+(t.hasGround?'<div class="direct-note">altitude 0은 “지상 이동 속도”가 아니라 착륙 상태입니다. groundTimer는 착륙 체류 시간 필드입니다.</div>':'')+'</div>';
}
function statsMarkup(stats){
  const order=["tu","stamina","health","bravery","reactions","firing","throwing","strength","psiStrength","psiSkill","melee","mana"];
  const es=order.filter(k=>stats?.[k]!=null).map(k=>[k,stats[k]]);
  return '<div class="unit-stats">'+es.map(x=>'<span>'+esc(x[0])+'<b>'+fmt(x[1])+'</b></span>').join("")+'</div>';
}
function armorMarkup(a,values=null){
  if(!a)return"";
  const v=values||a;
  return '<div class="armor-line"><b>'+esc(a.koName||a.id)+'</b> · 전/좌/우/후/하 '+fmt(v.front)+'/'+fmt(v.left)+'/'+fmt(v.right)+'/'+fmt(v.rear)+'/'+fmt(v.under)+' · AP '+fmt(a.ap)+' · HE '+fmt(a.he)+' · Laser '+fmt(a.laser)+' · Plasma '+fmt(a.plasma)+' · Melee '+fmt(a.meleeResist)+'</div>';
}
function unitHref(id,compare=""){
  return "#unit="+encodeURIComponent(id)+(compare?"&compare="+encodeURIComponent(compare):"");
}

function unitRankLabel(rank){
  return ({STR_LIVE_COMMANDER:"사령관",STR_LIVE_LEADER:"지도자",STR_LIVE_ENGINEER:"공학자",STR_LIVE_MEDIC:"의무관",STR_LIVE_NAVIGATOR:"항법사",STR_LIVE_SOLDIER:"일반 병사"})[rank]||rank||"계급 미확인";
}

function unitRaceName(u){
  return support?.races?.[u?.race]?.koName||u?.race||"소속 미확인";
}

function unitProfile(u){
  const p=u.difficultyProfiles?.find(x=>x.difficulty===state.difficulty);
  return {stats:p?.stats||u.stats||{},armor:p?.armor||u.armor||{},applied:!!p};
}

function unitPeers(u){
  if(!u.rank)return [];
  return Object.values(support?.units||{}).filter(x=>x.id!==u.id&&x.rank===u.rank)
    .sort((a,b)=>Number(a.race===u.race)-Number(b.race===u.race)||unitRaceName(a).localeCompare(unitRaceName(b),"ko")||String(a.koName||a.id).localeCompare(String(b.koName||b.id),"ko")||a.id.localeCompare(b.id));
}

function unitSourceNote(){
  return '<p class="warning-note">적군 가공 데이터 원본 버전: '+esc(db.meta?.sourceVersion||"미표기")+' · v.o2 원본과 일치 여부는 별도 확인이 필요합니다. 같은 내부 계급은 동일 전투력이나 실제 조직 내 서열을 보장하지 않습니다.</p>';
}

function unitComparisonMarkup(u,compare){
  const peers=unitPeers(u),v=peers.find(x=>x.id===compare);
  const a=unitProfile(u),b=v?unitProfile(v):null;
  const stats=[["행동력","tu"],["지구력","stamina"],["체력","health"],["용기","bravery"],["반응","reactions"],["사격","firing"],["투척","throwing"],["근력","strength"],["사이오닉 강도","psiStrength"],["사이오닉 기술","psiSkill"],["근접전","melee"],["마나","mana"]].map(([label,k])=>[label,a.stats[k],b?.stats[k]]);
  const armors=[["정면","front"],["좌측","left"],["우측","right"],["후면","rear"],["하단","under"]].map(([label,k])=>["방어력 · "+label,a.armor[k],b?.armor[k]]);
  const other=[["AI 지능",u.intelligence,v?.intelligence],["AI 공격성",u.aggression,v?.aggression],["유닛 value",u.value,v?.value]];
  return '<section class="section"><h3>동급 적군 비교</h3><p class="muted">내부 계급: '+esc(unitRankLabel(u.rank))+' · '+esc(u.rank||"미확인")+' · 같은 계급 후보 '+fmt(peers.length)+'종. 세력별 특수 장비와 공격 방식은 별도입니다.</p>'+
    (peers.length?'<label for="unitPeer">비교 대상 (동일 내부 계급)</label> <select id="unitPeer" style="max-width:100%"><option value="">비교 대상 선택</option>'+peers.map(x=>'<option value="'+esc(x.id)+'"'+(v?.id===x.id?' selected':'')+'>'+esc(unitRaceName(x)+' · '+(x.koName||x.id)+' ('+x.id+')')+'</option>').join("")+'</select>':'<p class="muted">같은 계급 후보가 없습니다.</p>')+
    (compare&&!v?'<p class="warning-note">요청한 비교 대상은 현재 유닛과 같은 내부 계급이 아니거나 데이터에 없습니다.</p>':'')+
    (!a.applied||(b&&!b.applied)?'<p class="warning-note">일부 난이도 보정 프로필이 없어 해당 유닛의 기본 수치를 표시합니다.</p>':'')+
    '<table class="trajectory"><thead><tr><th>항목</th><th>'+esc(u.koName||u.id)+'</th>'+(v?'<th>'+esc(v.koName||v.id)+'</th>':'')+'</tr></thead><tbody>'+
    [...stats,...armors,...other].map(([label,x,y])=>'<tr><th scope="row">'+esc(label)+'</th><td>'+fmt(x)+'</td>'+(v?'<td>'+fmt(y)+'</td>':'')+'</tr>').join("")+
    '</tbody></table>'+(v?'<p><a class="force-link" href="'+unitHref(v.id,u.id)+'">비교 대상의 상세 보기 / 기준 바꾸기</a></p>':'')+
    '<p class="sub">value는 룰셋 유닛 필드이며 전투력 점수로 환산하지 않습니다.</p></section>';
}

function unitCatalogResultsMarkup(q){
  const query=String(q||"").trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches=Object.values(support?.units||{}).filter(u=>{
    const hay=[u.id,u.koName,u.enName,u.race,unitRaceName(u),u.rank,unitRankLabel(u.rank)].join(" ").toLowerCase();
    return query.every(t=>hay.includes(t));
  }).sort((a,b)=>String(a.koName||a.id).localeCompare(String(b.koName||b.id),"ko")||a.id.localeCompare(b.id));
  return '<p class="sub" aria-live="polite">검색 결과 '+fmt(matches.length)+'종'+(matches.length>60?' · 처음 60종 표시, 검색어로 좁히세요.':'')+'</p>'+
    (matches.length?matches.slice(0,60).map(u=>'<div class="armor-line"><a class="force-link" href="'+unitHref(u.id)+'">'+esc(u.koName||u.id)+'</a> · '+esc(unitRaceName(u))+' · '+esc(unitRankLabel(u.rank))+'<div class="sub">'+esc(u.enName||"")+' · '+esc(u.id)+'</div></div>').join(""):'<p class="muted">일치하는 적 유닛이 없습니다.</p>');
}

async function openUnitCatalog(){
  try{
    if(!support)support=await jsonGz(dataBase+"/enemy-force-support.json.gz");
    if(location.hash!=="#units")return;
    $("#detail").innerHTML='<h2>적 유닛 직접 검색</h2>'+unitSourceNote()+
      '<label for="unitCatalogSearch">유닛 이름·세력·내부 ID·계급</label><input id="unitCatalogSearch" type="search" placeholder="예: 무역연합 대의원, 교회 목사, STR_LIVE_LEADER" style="width:100%">'+
      '<div id="unitCatalogResults">'+unitCatalogResultsMarkup("")+'</div>';
    $("#drawer").classList.add("open");$("#drawer").setAttribute("aria-hidden","false");$("#backdrop").hidden=false;
  }catch(err){if(location.hash!=="#units")return;$("#detail").innerHTML='<p class="negative">'+esc(err.message)+'</p>';$("#drawer").classList.add("open");$("#drawer").setAttribute("aria-hidden","false");$("#backdrop").hidden=false;}
}

let unitResearchPromise=null;
function unitResearchIndex(data){
  if(data?.meta?.schema!=="xpiratez-v2-mod-research/v1"||data.meta.sourceVersion!=="v.o2"||!Array.isArray(data.entries))throw Error("v.o2 연구 원장 형식/버전 불일치");
  const rows=new Map(),reverse=new Map();
  for(const row of data.entries){
    if(!row?.id||!row.fields||row.fields.delete===true)continue;
    rows.set(row.id,row);
  }
  for(const row of rows.values()){
    for(const field of ["dependencies","requires"]){
      const ids=Array.isArray(row.fields[field])?row.fields[field]:[];
      for(const id of new Set(ids)){
        if(typeof id!=="string")continue;
        if(!reverse.has(id))reverse.set(id,[]);
        reverse.get(id).push({id:row.id,field});
      }
    }
  }
  return {rows,reverse};
}

function unitResearchLink(index,id,kind="research"){
  const row=kind==="research"?index.rows.get(id):null;
  const url="../"+(kind==="manufacture"?"manufacture-v2":"research-v2")+"/?id="+encodeURIComponent(id);
  return '<a class="chip" href="'+url+'"><b>'+esc(row?.koName||row?.enName||id)+'</b><span class="sub">'+esc(id)+'</span></a>';
}

function unitResearchIds(x){
  return Array.isArray(x)?[...new Set(x.filter(v=>typeof v==="string"))]:[];
}

function unitResearchList(index,ids,kind="research"){
  return ids.length?ids.map(id=>unitResearchLink(index,id,kind)).join(""):'<p class="muted">기록 없음</p>';
}

function unitResearchMarkup(index,id){
  const row=index.rows.get(id);
  const head='<h3>생포 / 유닛 ID 연구 · X-Piratez 2.1</h3><p class="sub">연구는 v.o2 통합 원장을 사용합니다. 위 전투 능력치의 데이터 버전과 별개입니다. 동일 ID 연결은 생포 가능 여부 자체를 보증하지 않습니다.</p>';
  if(!row)return head+'<p class="warning-note">동일 ID의 활성 연구 선언을 찾지 못했습니다. 생포 불가나 연구 보상 없음으로 단정하지 않습니다.</p>';
  const f=row.fields;
  const bool=k=>f[k]===true?"예":f[k]===false?"아니오":"미선언";
  const val=k=>Object.hasOwn(f,k)?fmt(f[k]):"미선언";
  const unlocks=unitResearchIds(f.unlocks),free=unitResearchIds(f.getOneFree),disabled=unitResearchIds(f.disables);
  const protectedGroups=f.getOneFreeProtected&&typeof f.getOneFreeProtected==="object"&&!Array.isArray(f.getOneFreeProtected)?Object.entries(f.getOneFreeProtected).filter(([k,v])=>Array.isArray(v)):[];
  const reverse=index.reverse.get(id)||[];
  const manufactures=unitResearchIds(row.links?.manufactureUnlocked);
  const deps=unitResearchIds(f.dependencies),req=unitResearchIds(f.requires);
  const section=(title,ids,kind="research")=>'<h4>'+esc(title)+' ('+fmt(ids.length)+')</h4>'+unitResearchList(index,ids,kind);
  return head+'<p>'+unitResearchLink(index,id)+'</p><table class="trajectory"><tbody>'+
    [["연구 비용",val("cost")],["연구 점수",val("points")],["아이템 요구 (needItem)",bool("needItem")],["아이템 소모 (destroyItem)",bool("destroyItem")]].map(([k,v])=>'<tr><th scope="row">'+esc(k)+'</th><td>'+esc(v)+'</td></tr>').join("")+'</tbody></table>'+
    '<p class="sub">needItem/destroyItem은 연구 원본 필드이며 실제 포로 생성·수용 조건은 별도입니다. 미선언은 엔진 기본값을 임의 적용하지 않은 표시입니다.</p>'+
    (deps.length?section("선행 dependencies",deps):"")+(req.length?section("추가 requires",req):"")+
    (f.requiresBaseFunc!=null?'<p class="sub">시설 기능 요구: '+esc(JSON.stringify(f.requiresBaseFunc))+'</p>':"")+
    section("직접 해금 unlocks",unlocks)+
    '<p class="muted">직접 해금은 즉시 연구 완료나 모든 선행 충족을 의미하지 않습니다.</p>'+
    '<details'+(free.length<=8&&free.length?' open':'')+'><summary>무료 연구 후보 getOneFree '+fmt(free.length)+'개</summary><p class="muted">후보 중 일부를 얻는 규칙입니다. 전부 지급되지 않으며 이미 완료한 연구 및 엔진 선택 상태에 따라 달라집니다.</p>'+unitResearchList(index,free)+'</details>'+
    '<details><summary>조건부 무료 연구 getOneFreeProtected '+fmt(protectedGroups.length)+'그룹</summary>'+
    (protectedGroups.length?protectedGroups.map(([gate,ids])=>'<div class="armor-line"><b>조건 연구</b> '+unitResearchLink(index,gate)+unitResearchList(index,unitResearchIds(ids))+'</div>').join(""):'<p class="muted">기록 없음</p>')+'</details>'+
    (reverse.length?'<details><summary>이 연구를 참조하는 후속 연구 '+fmt(reverse.length)+'개</summary><p class="muted">dependencies/requires 역참조이며 필요충분조건 또는 직접 해금과 다릅니다.</p>'+reverse.map(x=>'<div>'+unitResearchLink(index,x.id)+' <span class="sub">'+esc(x.field)+'</span></div>').join("")+'</details>':"")+
    (manufactures.length?section("연결 제조 / 약탈 / 해체 후보",manufactures,"manufacture"):"")+
    (disabled.length?section("차단 연구 disables",disabled):"")+
    '<p class="sub">원본 참조 파일: '+esc((row.sourceFiles||[]).join(" → ")||"미표기")+' · 가공 데이터: research-v2-index.json</p>';
}

async function mountUnitResearch(host,id){
  if(!host)return;
  try{
    if(!unitResearchPromise)unitResearchPromise=fetch(dataBase+"/research-v2-index.json").then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(unitResearchIndex).catch(e=>{unitResearchPromise=null;throw e});
    const index=await unitResearchPromise;
    if(host.isConnected)host.innerHTML=unitResearchMarkup(index,id);
  }catch(e){
    if(host.isConnected)host.innerHTML='<h3>생포 / 유닛 ID 연구</h3><p class="warning-note">v.o2 연구 원장 연결 실패: '+esc(e.message||e)+' · 전투 정보는 계속 사용할 수 있습니다. 상세 화면을 다시 열면 재시도합니다.</p>';
  }
}

async function openUnitDetail(id,compare=""){
  const requested=location.hash;
  try{
    if(!support)support=await jsonGz(dataBase+"/enemy-force-support.json.gz");
    if(location.hash!==requested)return;
    const u=support?.units?.[id];
    if(!u)throw new Error("유닛을 찾을 수 없습니다: "+id);
    const missions=(db.index||[]).filter(m=>String(m.searchText||"").toLowerCase().split(/\s+/).includes(id.toLowerCase()));
    $("#detail").innerHTML='<p><a class="force-link" href="#units">← 적 유닛 검색</a></p><h2>'+esc(u.koName||u.id)+'</h2><div class="id">'+esc(u.enName||"")+' · '+esc(u.id)+'</div><p>'+esc(unitRaceName(u))+' · '+esc(unitRankLabel(u.rank))+'</p>'+
      unitSourceNote()+detailDifficultyControlMarkup()+unitComparisonMarkup(u,compare)+
      '<section id="unitResearch" class="section" aria-live="polite"><h3>생포 / 유닛 ID 연구</h3><p class="muted">v.o2 연구 원장 연결 중…</p></section>'+
      '<section class="section"><h3>방어구 / 내장무장</h3>'+armorMarkup(u.armor,unitProfile(u).armor)+(u.builtInWeapons?.length?u.builtInWeapons.map(itemLink).join(""):'<p class="muted">내장무장 없음 (임무별 itemSets와는 별개)</p>')+'</section>'+
      '<section class="section"><h3>관련 작전 후보 '+fmt(missions.length)+'개</h3><p class="muted">작전 인덱스의 유닛 참조를 검색한 결과이며 실제 출현을 보장하지 않습니다.</p>'+missions.map(m=>namedChip(m,"#force="+encodeURIComponent(m.id))).join("")+'</section>';
    $("#drawer").classList.add("open");$("#drawer").setAttribute("aria-hidden","false");$("#backdrop").hidden=false;
    void mountUnitResearch($("#unitResearch"),u.id);
  }catch(err){if(location.hash!==requested)return;$("#detail").innerHTML='<p class="negative">'+esc(err.message)+'</p>';$("#drawer").classList.add("open");$("#drawer").setAttribute("aria-hidden","false");$("#backdrop").hidden=false;}
}

function unitCard(c){
  const u=support?.units?.[c.id]||{id:c.id,koName:c.koName,enName:c.enName,missing:true};
  const applied=u.difficultyProfiles?.[state.difficulty];
  return '<div class="unit-card"><div class="unit-head"><div><h5>'+esc(u.koName||u.id)+'</h5><span class="sub">'+esc(u.enName||"")+' · '+esc(u.id)+'</span></div><span class="pill">후보 '+pct(c.probability)+'</span></div>'+(u.missing?'<div class="unknown-note">unit 룰 미확인</div>':
    '<p class="unit-difficulty-label">'+esc(difficultyName(state.difficulty))+' 보정 전술 스탯 · 원본 유닛 + 방어구 능력치 + XPiratez 난이도 성장/장갑 배율</p>'+
    statsMarkup(applied?.stats||u.stats)+armorMarkup(u.armor,applied?.armor)+
    (applied?'<details class="raw-unit-stats"><summary>난이도 보정 전 유닛 기본 stats</summary>'+statsMarkup(u.stats)+'</details>':'')+
    (u.builtInWeapons?.length?'<div><b class="sub">내장무장</b>'+u.builtInWeapons.map(itemLink).join("")+'</div>':'')+
    '<div class="sub">AI intelligence '+fmt(u.intelligence)+' · aggression '+fmt(u.aggression)+' · capturable '+esc(String(u.capturable??"—"))+'</div><p><a class="force-link" href="'+unitHref(u.id)+'">유닛 상세 · '+esc(unitRankLabel(u.rank))+' · 동급 비교</a></p>')+'</div>';
}
function loadoutMarkup(row){
  if(!row.itemSets?.length)return'<div class="empty">itemSets 없음</div>';
  return '<details><summary>장비 레벨별 itemSets '+fmt(row.itemSets.length)+'개</summary><p class="muted">장비 테크 레벨은 경과 월의 alienItemLevels 표에서 추첨하며, 전투 난이도 선택과 별개입니다. 레벨이 세트 수를 초과하면 마지막 세트를 사용합니다.</p>'+row.itemSets.map(s=>'<div class="loadout-set"><b>장비 레벨 '+fmt(s.level)+'</b>'+(s.items?.length?s.items.map(itemLink).join(""):'<span class="empty">빈 세트</span>')+'</div>').join("")+'</details>';
}
function difficultyName(id){
  return support?.meta?.difficultyLevels?.[id]?.koName||["초보","경험자","베테랑","천재","초인"][id]||String(id);
}
function detailDifficultyControlMarkup(){
  const mech=support?.meta?.difficultyMechanics||{};
  const coefficient=mech.difficultyCoefficient?.[state.difficulty],aim=mech.aimAndArmorMultipliers?.[state.difficulty];
  return '<div class="detail-difficulty"><label for="detailDifficulty">전투 난이도</label><select id="detailDifficulty">'+
    Array.from({length:5},(_,i)=>'<option value="'+i+'"'+(state.difficulty===i?' selected':'')+'>'+esc(difficultyName(i))+' ('+i+')</option>').join("")+'</select>'+
    '<span class="sub">현재 난이도: 능력치 성장 계수 '+fmt(coefficient)+' · 조준/장갑 배율 '+fmt(aim)+' (아래 유닛 카드에는 해당 난이도 보정이 적용됨)</span></div>';
}
function quantityRange(q){return q?fmt(q.min)+(q.max!==q.min?"~"+fmt(q.max):"")+"명":"—"}
function difficultySummaryMarkup(dep){
  const totals=dep.difficultyTotals||[],chosen=totals[state.difficulty];
  if(!totals.length)return'<div class="unknown-note">난이도별 수량 데이터가 없습니다.</div>';
  return '<div class="difficulty-panel"><h4>난이도별 편성 시도 인원 · '+esc(difficultyName(state.difficulty))+'</h4>'+
    '<p class="muted">배치 슬롯별로 독립 난수를 뽑습니다. 아래는 적 생성 <b>시도 수량</b>이며, 스폰 노드 부족·특수 이벤트·추가 소환으로 실제 전투 유닛 수가 달라질 수 있습니다.</p>'+
    '<table class="difficulty-matrix"><thead><tr><th>난이도</th><th>최소</th><th>최대</th><th>기댓값</th></tr></thead><tbody>'+
    totals.map(q=>'<tr class="'+(q.difficulty===state.difficulty?'selected-difficulty':'')+'"><td>'+esc(difficultyName(q.difficulty))+'</td><td>'+fmt(q.min)+'</td><td>'+fmt(q.max)+'</td><td>'+fmt(q.average)+'</td></tr>').join("")+
    '</tbody></table><p class="direct-note">현재 선택: <b>'+quantityRange(chosen)+'</b> (평균 '+fmt(chosen?.average)+'명). 초보/경험자=low, 베테랑/천재=low+trunc((high-low)/2), 초인=high. 모든 난이도에서 random(0,dQty)+random(0,extraQty)를 추가합니다.</p></div>';
}
function deploymentMarkup(depId,raceId){
  const dep=support?.deployments?.[depId],race=support?.races?.[raceId];
  if(!dep)return'<div class="unknown-note">deployment '+esc(depId||"미확인")+' 규칙을 직접 해석할 수 없습니다.</div>';
  const actualRace=dep.race?support?.races?.[dep.race]:race;
  return '<div class="deployment-card"><div class="race-head"><div><b>'+esc(dep.koName||dep.id)+'</b><span class="sub">'+esc(dep.id)+' · race '+esc(actualRace?.koName||dep.race||raceId)+'</span></div><span class="evidence direct">alienDeployment</span></div>'+
  (dep.race&&raceId&&dep.race!==raceId?'<div class="warning-note">이 deployment는 종족 '+esc(dep.race)+'를 강제합니다. 작전의 raceWeights가 다른 종족을 선택해도 이 배치에서는 해당 고정 종족을 사용합니다.</div>':'')+
  difficultySummaryMarkup(dep)+dep.data.map(row=>{
    const candidates=row.customUnitType?[{id:row.customUnitType,koName:support?.units?.[row.customUnitType]?.koName||row.customUnitType,enName:support?.units?.[row.customUnitType]?.enName||"",probability:1,weight:1}]:(actualRace?.ranks?.find(x=>x.rank===row.alienRank)?.candidates||[]);
    const qty=row.difficultyQty?.[state.difficulty];
    return '<div class="rank-card"><div class="rank-qty-head"><b>alienRank '+fmt(row.alienRank)+'</b><span class="pill">선택 난이도 '+quantityRange(qty)+' · 평균 '+fmt(qty?.average)+'명</span></div><div class="sub">원본 직접값: low '+fmt(row.lowQty)+' · high '+fmt(row.highQty)+' · dQty '+fmt(row.dQty)+' · extra '+fmt(row.extraQty)+' · outside '+fmt(row.percentageOutsideUfo)+'%'+(row.medQty!=null?' · medQty '+fmt(row.medQty)+' (현재 엔진 생성식에서 미사용)':'')+'</div><div class="candidate-grid">'+(candidates.length?candidates.map(unitCard).join(""):'<div class="unknown-note">이 race/rank의 유닛 후보를 정적 룰에서 찾지 못했습니다.</div>')+'</div>'+loadoutMarkup(row)+'</div>';
  }).join("")+'</div>';
}
function waveDeploymentsMarkup(re){
  const options=re.deploymentCandidates||(re.deploymentId?[{id:re.deploymentId,source:re.deploymentSource}]:[]);
  if(!options.length)return'<div class="unknown-note">이 wave의 UFO에서 전술 배치 연결을 찾지 못했습니다. 종족 구성원만으로 실제 rank·수량을 단정할 수 없습니다.</div>';
  if(options.length===1)return deploymentMarkup(options[0].id,re.raceId);
  return '<p class="muted">customUfo 등으로 연결된 배치 '+fmt(options.length)+'개. 실제 적용되는 배치는 전술 지형·미션 조건에 따릅니다.</p>'+options.map(x=>'<details class="race-card"><summary>'+esc(x.id)+' · '+esc(x.source)+'</summary>'+deploymentMarkup(x.id,re.raceId)+'</details>').join("");
}
function wavesMarkup(d){
  if(!d.waves?.length)return'<section class="section"><h3>Wave / 이동</h3><div class="empty">wave 없음</div></section>';
  return '<section class="section"><div class="insight-head"><h3>Wave / Geoscape 이동 / 교전배치</h3><span class="evidence direct">UFO + trajectory + raceBonus</span></div>'+d.waves.map(w=>'<article class="wave-card"><div class="wave-head"><div><b>Wave '+w.index+': '+esc(w.koName)+'</b><span class="sub">'+esc(w.ufoId)+' · count '+fmt(w.count)+' · trajectory '+esc(w.trajectoryId)+'</span></div><div>'+((db.vessels||[]).some(v=>v.id===w.ufoId)?'<a class="force-link" href="#vessel='+encodeURIComponent(w.ufoId)+'">기체 상세</a>':'')+'<span class="pill">max '+fmt(w.ufo.speedMax)+'</span>'+(w.hunterKillerPercentage?'<span class="pill warning">hunter '+fmt(w.hunterKillerPercentage)+'%</span>':'')+'</div></div>'+kpis([["HP/내구",fmt(w.ufo.damageMax)],["최대속도",fmt(w.ufo.speedMax)],["가속",fmt(w.ufo.accel)],["화력",fmt(w.ufo.power)],["사거리",fmt(w.ufo.range)],["reload",fmt(w.ufo.reload)],["score",fmt(w.ufo.score)],["groundTimer",fmt(w.trajectory?.groundTimer)]])+(Object.keys(w.raceEffects||{}).length?Object.values(w.raceEffects).map(re=>'<details class="race-card"><summary>'+esc(re.koName)+' · 조건부 max '+fmt(re.effectiveSpeedMax)+' · '+esc(w.ufoId==="dummy"&&d.siteDeployments?.length?"지형별 배치 "+d.siteDeployments.length+"개":re.deploymentId?"deployment "+re.deploymentId:"배치 미확인")+'</summary><div class="sub">기본 '+fmt(re.speedMaxBase)+' + raceBonus.speedMax '+fmt(re.speedMaxRaceBonus)+' = '+fmt(re.effectiveSpeedMax)+' · 배치 근거 '+esc(re.deploymentSource)+'</div>'+trajectoryMarkup(w.trajectory,re.effectiveSpeedMax)+(w.ufoId==="dummy"&&d.siteDeployments?.length?'<div class="direct-note">이 wave는 dummy입니다. 실제 지상 전술 병력은 아래의 customUfo 연결 지형별 배치를 확인하세요.</div>':waveDeploymentsMarkup(re))+'</details>').join(""):trajectoryMarkup(w.trajectory,w.ufo.speedMax)+'<div class="unknown-note">이 작전에서 종족이 정적으로 확정되지 않아 race별 deployment/유닛 편성은 표시하지 않습니다.</div>')+'</article>').join("")+'</section>';
}
function deploymentSourceKo(source){
  return ({"alienMission.siteType":"작전 siteType 직접 참조","alienDeployment.customUfo":"배치 customUfo 직접 참조",
    "matching mission/deployment ID (inferred)":"작전·배치 ID 일치 (추정)",
    "briefing.title + deployment ID prefix (inferred)":"브리핑 제목 + ID 접두사 일치 (추정)"})[source]||source;
}
function siteMarkup(d){
  const deployments=d.siteDeployments||(d.siteDeploymentId?[{id:d.siteDeploymentId,source:"alienMission.siteType"}]:[]);
  if(!deployments.length)return"";
  const races=[...new Set([...(d.raceWeights||[]),...(d.scripts||[]).flatMap(s=>s.raceWeightsOverride||[])].flatMap(g=>(g.options||[]).map(x=>x.id)).filter(Boolean))];
  const cards=deployments.map((ref,index)=>{
    const dep=support?.deployments?.[ref.id],ids=races.length?races:(dep?.race?[dep.race]:[]);
    const terrain=dep?.terrains||[],diffQty=dep?.difficultyTotals?.[state.difficulty],terrainList=terrain.length?'<details class="terrain-list"><summary>적용 terrain '+fmt(terrain.length)+'종 확인</summary><p class="sub">'+esc(terrain.join(" · "))+'</p></details>':'<p class="sub">terrain 제한 필드 없음</p>';
    const firstRace=support?.races?.[ids[0]],preview=(dep?.data||[]).slice(0,3).map(r=>{
      const candidate=firstRace?.ranks?.find(x=>x.rank===r.alienRank)?.candidates?.[0],unit=r.customUnitType?support?.units?.[r.customUnitType]:null;
      return 'rank '+fmt(r.alienRank)+' '+(unit?.koName||candidate?.koName||r.customUnitType||"미확인")+' '+fmt(r.lowQty)+'~'+fmt(r.highQty);
    }).join(' · ');
    const bucket=d.raceWeights?.length===1?d.raceWeights[0]:null;
    const raceBody=ids.length?ids.map((id,i)=>{
      const share=bucket?.options?.find(x=>x.id===id)?.relativeShare;
      return '<details class="race-card"'+(index===0&&i===0?' open':'')+'><summary>'+esc(support?.races?.[id]?.koName||id)+' · '+esc(id)+(share!=null?' · 종족 선택 '+pct(share):'')+'</summary>'+deploymentMarkup(ref.id,id)+'</details>';
    }).join(""):deploymentMarkup(ref.id,"");
    const inferred=ref.source.includes("(inferred)");
    return '<details class="site-variant"'+(index===0?' open':'')+'><summary>'+esc(dep?.koName||ref.id)+' · '+esc(ref.id)+'<span class="sub">난이도 '+esc(difficultyName(state.difficulty))+': '+quantityRange(diffQty)+' · 연결: '+esc(deploymentSourceKo(ref.source))+' · 편성 슬롯 '+fmt(dep?.data?.length)+'개 · 지형 '+fmt(terrain.length)+'종'+(preview?' · 원본 '+esc(preview):'')+'</span></summary>'+(inferred?'<div class="warning-note">이 배치는 작전 ID/브리핑 표기와 일치하여 연결 후보로 분류했습니다. 룰셋에 직접적인 siteType/customUfo 참조가 없어 실제 생성 시 사용된다는 보장은 없습니다.</div>':'')+terrainList+'<p class="muted">alienRank → 선택 종족의 같은 rank 슬롯 → 해당 유닛 후보 → low/high/dQty/extra 수량 및 장비 레벨 itemSets로 구체화합니다.</p>'+raceBody+'</details>';
  }).join("");
  return '<section class="section"><div class="insight-head"><h3>지상/임무 전술 배치 · '+fmt(deployments.length)+'개</h3><span class="evidence direct">원본 직접 참조 / 이름 기반 추정 구분</span></div><p class="muted">같은 종족이라도 지형별 deployment가 다르면 적 계급·인원수·무장이 달라집니다. 지형별 변종을 한 전투의 합산 병력으로 계산하지 않습니다. 먼저 적용 지형을 확인한 뒤 해당 종족의 편성을 확인하세요.</p>'+cards+'</section>';
}
function unresolvedRosterMarkup(d){
  const ids=[...new Set([...(d.raceWeights||[]),...(d.scripts||[]).flatMap(s=>s.raceWeightsOverride||[])].flatMap(g=>(g.options||[]).map(x=>x.id)).filter(Boolean))];
  const siteRaces=d.siteDeployments?.length?new Set(ids):new Set();
  const unresolved=ids.filter(id=>!siteRaces.has(id)&&!(d.waves||[]).some(w=>w.raceEffects?.[id]?.deploymentCandidates?.length));
  if(!unresolved.length)return"";
  return '<section class="section"><h3>전술 배치 미연결 종족 · 구성원 참고표</h3><p class="warning-note">이 표는 alienRaces의 rank별 후보 목록입니다. 연결된 deployment의 alienRank·수량 규칙이 없으므로 여기 실린 유닛이 실제 교전에 나온다는 뜻은 아닙니다.</p>'+unresolved.map(id=>{
    const race=support?.races?.[id];
    return '<details class="race-card"><summary>'+esc(race?.koName||id)+' · '+esc(id)+' · '+fmt(race?.ranks?.length)+'개 rank</summary>'+(race?.ranks?.length?race.ranks.map(rank=>'<div class="rank-card"><b>rank '+fmt(rank.rank)+'</b><div class="candidate-grid">'+(rank.candidates||[]).map(unitCard).join("")+'</div></div>').join(""):'<div class="unknown-note">race 구성원 미확인</div>')+'</details>';
  }).join("")+'</section>';
}
function rawMarkup(d){return '<details><summary>원본 alienMission 룰</summary><pre>'+esc(JSON.stringify(d.raw,null,2))+'</pre></details>'}

async function openDeploymentDetail(id){
  try{
    if(!support)support=await jsonGz(dataBase+"/enemy-force-support.json.gz");
    const d=support?.deployments?.[id];if(!d)throw new Error("deployment를 찾을 수 없습니다: "+id);
    const race=d.race||"";
    $("#detail").innerHTML='<h2>'+esc(d.koName||d.id)+'</h2><div class="id">'+esc(d.enName||"")+' · '+esc(d.id)+'</div>'+detailDifficultyControlMarkup()+
      '<p><span class="role">전투 경고 / 브리핑</span> <span class="role secondary">alienDeployment</span></p>'+
      kpis([["크기",fmt(d.width)+"×"+fmt(d.length)+"×"+fmt(d.height)],["duration",Array.isArray(d.duration)?d.duration.join("~"):fmt(d.duration)],["고정 race",d.race||"호출 mission에서 결정"],["customUfo",d.customUfo||"—"],["편성 행",fmt(d.data?.length||0)],["지형",fmt(d.terrains?.length||0)]])+
      (d.alertName?'<section class="section"><h3>플레이어 경고</h3><p><b>'+esc(d.alertName)+'</b></p>'+(d.alertDescription?'<p>'+esc(d.alertDescription)+'</p>':'')+(d.markerName?'<p class="sub">지도 마커: '+esc(d.markerName)+'</p>':'')+'</section>':'')+
      (d.briefing?.title||d.briefing?.desc?'<section class="section"><h3>브리핑</h3>'+(d.briefing.title?'<p><b>'+esc(d.briefing.title)+'</b></p>':'')+(d.briefing.desc?'<p>'+esc(d.briefing.desc)+'</p>':'')+'</section>':'')+
      '<section class="section"><h3>전술 배치 / 적 편성</h3><p class="muted">'+(race?'고정 race가 있어 실제 unit 후보까지 계산합니다.':'이 deployment 자체에는 고정 race가 없습니다. 실제 unit 후보는 이 배치를 호출한 alienMission이 선택한 race에 따라 달라지므로, 아래 alienRank·수량·itemSets는 직접값이고 unit 후보는 호출 경로와 함께 봐야 합니다.')+'</p>'+deploymentMarkup(d.id,race)+'</section>'+
      (d.terrains?.length?'<section class="section"><h3>가능 지형</h3><p class="muted">'+d.terrains.map(esc).join(" · ")+'</p></section>':'')+
      '<section class="section"><h3>출처</h3><p class="muted">'+((d.sourceFiles||[]).map(esc).join(" → ")||"—")+'</p></section>';
    $("#drawer").classList.add("open");$("#drawer").setAttribute("aria-hidden","false");$("#backdrop").hidden=false;
  }catch(err){$("#detail").innerHTML='<p class="negative">'+esc(err.stack||err.message)+'</p>';$("#drawer").classList.add("open");$("#backdrop").hidden=false}
}
async function openVesselDetail(id){
  const vessel=(db.vessels||[]).find(v=>v.id===id);if(!vessel)return;
  try{
    if(!support)support=await jsonGz(dataBase+"/enemy-force-support.json.gz");
    const landing=vessel.missions.some(m=>m.trajectory?.hasGround);
    const uniqueMissions=new Set(vessel.missions.map(m=>m.missionId));
    const missionDetails=vessel.missions.map((m,mi)=>{
      const races=m.raceEffects||[];
      const combat=races.length?races.map((re,ri)=>'<details class="race-card"'+(mi===0&&ri===0?' open':'')+'><summary>'+esc(re.koName)+' · '+esc(re.raceId)+' · 실효 최대속도 '+fmt(re.effectiveSpeedMax)+'</summary>'+
        '<p class="sub">최대속도 '+fmt(re.speedMaxBase)+' + raceBonus '+fmt(re.speedMaxRaceBonus)+' · 전술 배치 출처 '+esc(re.deploymentSource)+'</p>'+
        waveDeploymentsMarkup(re)+'</details>').join(""):
        '<p class="unknown-note">이 작전에 대해 종족을 정적으로 확정할 수 없어 실제 유닛 후보를 단정할 수 없습니다.</p>';
      return '<article class="wave-card"><div class="wave-head"><div><b>'+esc(m.missionKoName)+' · Wave '+fmt(m.waveIndex)+'</b><span class="sub">'+esc(m.missionId)+' · wave 개수 '+fmt(m.count)+' · timer '+fmt(m.timer)+'</span></div>'+
        '<a class="force-link" href="#force='+encodeURIComponent(m.missionId)+'">연결 작전 상세 보기</a></div>'+
        '<div class="condition-cloud"><span class="condition">경로 '+esc(m.trajectoryId)+'</span><span class="condition">'+(m.trajectory?.hasGround?'고도 0 착륙 waypoint 포함':'고도 0 착륙 waypoint 없음')+'</span></div>'+
        trajectoryMarkup(m.trajectory,vessel.speedMax)+combat+'</article>';
    }).join("");
    const directDeployments=!vessel.missions.length?(vessel.directDeployments||[]).map(x=>'<details class="race-card"><summary>직접 deployment 후보 '+esc(x.id)+' · '+esc(x.source)+'</summary>'+
      '<p class="warning-note">이 기체를 호출하는 작전의 종족·편성 수량이 확인되지 않아 해당 배치가 실제로 사용되는지는 확정할 수 없습니다.</p>'+
      deploymentMarkup(x.id,"")+'</details>').join(""):"";
    const hasDirect=vessel.missions.length||vessel.directDeployments?.length;
    $("#detail").innerHTML='<h2>'+esc(vessel.koName)+'</h2><div class="id">'+esc(vessel.enName)+' · '+esc(vessel.id)+'</div>'+
      '<p><span class="role secondary">개별 적 이동체 / UFO 룰</span></p>'+detailDifficultyControlMarkup()+
      kpis([["기체 내구도",fmt(vessel.damageMax)],["최대속도",fmt(vessel.speedMax)],["가속",fmt(vessel.accel)],["방어력",fmt(vessel.armor)],
        ["요격 화력",fmt(vessel.power)],["사거리",fmt(vessel.range)],["재장전",fmt(vessel.reload)],["회피 보정",fmt(vessel.avoidBonus)],
        ["기체 규모",vessel.size||"—"],["연결 작전",fmt(uniqueMissions.size)],["교전 배치 후보",fmt(vessel.deploymentCount)],["score",fmt(vessel.score)]])+
      '<section class="section"><div class="insight-head"><h3>착륙 / 이동 경로</h3><span class="evidence direct">ufo + trajectory 원본</span></div>'+
      '<p class="'+(landing?'positive':'muted')+'">'+(!vessel.missions.length?'이 기체를 사용하는 작전이 정적으로 연결되지 않아 자동 착륙 여부를 확인할 수 없습니다.':landing?'연결된 이동 경로에 altitude 0 착륙 waypoint가 있습니다.':'연결된 작전의 이동 경로에는 altitude 0 착륙 waypoint가 확인되지 않습니다.')+'</p>'+
      '<p class="muted">이 결과는 경로상 자동 착륙 구간 유무입니다. 전술 전투 진입 가능 여부와 동일하지 않습니다. markerLand '+fmt(vessel.markerLand)+'는 착륙 표시용 지오스케이프 마커 필드이며 실제 착륙 경로를 증명하지 않습니다.</p>'+
      '</section>'+
      '<section class="section"><div class="insight-head"><h3>연결 작전 · 구성원 · 무장</h3><span class="evidence direct">wave → race → deployment → unit</span></div>'+
      '<p class="muted">기체 1개가 항상 고정 병력을 싣는 것은 아닙니다. 아래 구성은 각각의 작전·선택 종족·난이도별 전술 배치 규칙입니다. 서로 다른 작전/종족의 병력을 합산하지 않습니다.</p>'+
      (hasDirect?missionDetails+directDeployments:'<div class="unknown-note">이 기체와 정적으로 연결된 작전/전술 배치를 확인할 수 없습니다. 구성원을 임의로 만들지 않습니다.</div>')+'</section>'+
      '<section class="section"><h3>출처</h3><p class="muted">'+((vessel.sourceFiles||[]).map(esc).join(" → ")||"—")+'</p></section>';
    $("#drawer").classList.add("open");$("#drawer").setAttribute("aria-hidden","false");$("#backdrop").hidden=false;
  }catch(err){$("#detail").innerHTML='<p class="negative">'+esc(err.stack||err.message)+'</p>';$("#drawer").classList.add("open");$("#backdrop").hidden=false}
}

async function openDetail(id){
  const row=db.index.find(x=>x.id===id);if(!row)return;
  try{
    if(!support)support=await jsonGz(dataBase+"/enemy-force-support.json.gz");
    if(!detailCache.has(row.bucket))detailCache.set(row.bucket,(await jsonGz(dataBase+"/enemy-force-chunks/"+row.bucket+".json.gz")).details);
    if(!editorialCache.has(row.bucket))editorialCache.set(row.bucket,(await jsonGz(dataBase+"/enemy-force-editorial-chunks/"+row.bucket+".json.gz")).details);
    const d=detailCache.get(row.bucket)[id],e=editorialCache.get(row.bucket)[id],eventCount=new Set((d.scripts||[]).flatMap(s=>(s.upstreamEvents?.positive||[]).map(x=>x.eventId))).size;
    $("#detail").innerHTML='<h2>'+esc(d.koName)+'</h2><div class="id">'+esc(d.enName)+' · '+esc(d.id)+'</div>'+detailDifficultyControlMarkup()+kpis([["missionScripts",fmt(d.scripts.length)],["wave 종류",fmt(d.waves.length)],["wave 수",fmt(d.waves.reduce((s,w)=>s+w.count,0))],["race 버킷",fmt(d.raceWeights.length)],["지상 배치",fmt(d.siteDeployments?.length||0)],["이벤트 연결",fmt(eventCount)],["siteType",d.siteType||"—"],["objective",fmt(d.objective)],["points",fmt(d.points)]])+editorialMarkup(e)+scriptsMarkup(d)+'<section class="section"><div class="insight-head"><h3>종족 후보 / raceWeights</h3><span class="evidence direct">조건부 상대비율</span></div>'+raceWeightTables(d.raceWeights)+'<p class="muted">버킷 숫자는 진행 시점/표 선택 기준으로 쓰이는 원본 key입니다. 각 표 내부 weight를 정규화한 상대 share만 표시합니다.</p></section>'+wavesMarkup(d)+siteMarkup(d)+unresolvedRosterMarkup(d)+'<section class="section"><h3>출처</h3><p class="muted">'+((d.sourceFiles||[]).map(esc).join(" → ")||"—")+'</p></section>'+rawMarkup(d);
    $("#drawer").classList.add("open");$("#drawer").setAttribute("aria-hidden","false");$("#backdrop").hidden=false;
  }catch(err){$("#detail").innerHTML='<p class="negative">'+esc(err.stack||err.message)+'</p>';$("#drawer").classList.add("open");$("#backdrop").hidden=false}
}
function closeDrawer(){history.replaceState(null,"",location.pathname+location.search);$("#drawer").classList.remove("open");$("#drawer").setAttribute("aria-hidden","true");$("#backdrop").hidden=true}
function route(){if(location.hash==="#units"){openUnitCatalog();return}if(location.hash.startsWith("#unit=")){const p=new URLSearchParams(location.hash.slice(1));openUnitDetail(p.get("unit")||"",p.get("compare")||"");return}const f=location.hash.match(/^#force=(.+)$/),d=location.hash.match(/^#deployment=(.+)$/),v=location.hash.match(/^#vessel=(.+)$/);if(f)openDetail(decodeURIComponent(f[1]));else if(d)openDeploymentDetail(decodeURIComponent(d[1]));else if(v)openVesselDetail(decodeURIComponent(v[1]));else closeDrawer()}
async function init(){db=await jsonGz(dataBase+"/enemy-forces-index.json.gz");missionRows=db.index.map(x=>({...x,kind:"mission"}));vesselRows=(db.vessels||[]).map(x=>({...x,kind:"vessel"}));renderSummary();initFilters();render();route()}
init().catch(e=>{document.body.innerHTML='<main class="wrap"><h1>적부대 DB 로드 실패</h1><pre>'+esc(e.stack||e.message)+'</pre></main>'});
