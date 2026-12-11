import {mountStructuralRoutes} from './structural-routes-view-v175.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
// X-Piratez v.o2: single-source soldier/training rule view. No duplicate data.
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const arr=v=>Array.isArray(v)?v:[];
const num=v=>typeof v==="number"&&Number.isFinite(v)?String(v):"미확인";
export function bodyStatRows(body,data){
 return arr(data.statKeys).map(k=>({key:k,label:data.statLabels?.[k]||k,
  min:body.minStats?.[k],avg:body.avgStats?.[k],max:body.maxStats?.[k],
  cap:body.statCaps?.[k],trainingCap:body.trainingStatCaps?.[k],
  rawMin:body.raw?.minStats?.[k],rawMax:body.raw?.maxStats?.[k]}));
}

export function bodyTrainingLinks(body,data){
 const rules=arr(data.transformations);
 return {direct:rules.filter(t=>arr(t.allowedSoldierTypes).includes(body.id)&&!arr(t.forbiddenSoldierTypes).includes(body.id)&&!arr(t.requires).includes("STR_UNAVAILABLE")),
 blocked:rules.filter(t=>arr(t.allowedSoldierTypes).includes(body.id)&&(arr(t.forbiddenSoldierTypes).includes(body.id)||arr(t.requires).includes("STR_UNAVAILABLE"))),
 incoming:rules.filter(t=>t.producedSoldierType===body.id&&arr(t.allowedSoldierTypes).some(id=>id!==body.id))};
}

export function trainingDetailRows(rule,data,names={}){
 const byId=new Map([...arr(data.soldiers),...arr(data.transformations),...arr(data.bonuses)].map(x=>[x.id,x.koName||x.id]));
 const label=id=>{const n=byId.get(id)||names[id];return typeof n==="string"&&n!==id?n+" ("+id+")":id;};
 const stat=k=>data.statLabels?.[k]||k;
 const val=(k,format)=>!own(rule,k)?"미확인":format(rule[k]);
 const list=k=>val(k,a=>Array.isArray(a)?a.map(label).join(" · ")||"없음":"형식 미확인");
 const map=(k,fn=label,dropZero=false)=>val(k,o=>o===null?"없음":typeof o==="object"&&!Array.isArray(o)?Object.entries(o).filter(([,n])=>!dropZero||n!==0).map(([id,n])=>fn(id)+" : "+n).join(" · ")||"없음":"형식 미확인");
 const flag=k=>val(k,b=>b===true?"예":b===false?"아니오":"미확인");
 const scalar=k=>val(k,v=>v===null?"없음":String(v));
 const ref=k=>val(k,v=>v===null?"없음":label(v));
 return [
 ["허용 병종",list("allowedSoldierTypes")],["별도 금지 병종",list("forbiddenSoldierTypes")],
 ["직접 선행 연구",list("requires")],["필수 이전 변신",list("requiredPreviousTransformations")],["금지 이전 변신",list("forbiddenPreviousTransformations")],
 ["필수 기지 기능",list("requiresBaseFunc")],["필수 재료",map("requiredItems")],["필수 훈장 (0도 보유 필요)",map("requiredCommendations")],
 ["최소 계급",scalar("minRank")],["최소 능력치",map("requiredMinStats",stat,true)],["최대 능력치",map("requiredMaxStats",stat)],
 ["최소 조건에 영구 보너스 포함",flag("includeBonusesForMinStats")],["최대 조건에 영구 보너스 포함",flag("includeBonusesForMaxStats")],
 ["건강한 병사 허용",flag("allowsLiveSoldiers")],["부상자 허용",flag("allowsWoundedSoldiers")],["사망자 허용",flag("allowsDeadSoldiers")],["사망 시 시체 회수 필요",flag("needsCorpseRecovered")],
 ["비용",scalar("cost")],["이송 시간 (규칙값)",scalar("transferTime")],["회복 시간 (규칙값)",scalar("recoveryTime")],
 ["변경 후 병종",ref("producedSoldierType")],["지정 방어구",ref("producedSoldierArmor")],["기존 방어구 유지",flag("keepSoldierArmor")],
 ["이력·보너스 초기화",flag("reset")],["제거되는 이전 변신",list("removeTransformations")],["계급 초기화",flag("resetRank")],["복제 생성",flag("createsClone")],
 ["아이템으로 전환",ref("producedItem")],["부여 영구 보너스",ref("soldierBonusType")],
 ["고정 능력치 변화",map("flatOverallStatChange",stat,true)],["고정 영구 특성 변화",map("traitStats",stat,true)],
 ["추가 난수 최솟값",map("flatMin",stat,true)],["추가 난수 최댓값",map("flatMax",stat,true)],
 ["전체 능력치 % 변화",map("percentOverallStatChange",stat,true)],["획득 능력치 % 변화",map("percentGainedStatChange",stat,true)],
 ["전체 % 난수 최소",map("percentMin",stat,true)],["전체 % 난수 최대",map("percentMax",stat,true)],
 ["획득분 % 난수 최소",map("percentGainedMin",stat,true)],["획득분 % 난수 최대",map("percentGainedMax",stat,true)],
 ["최소 능력치 하한 적용",flag("lowerBoundAtMinStats")],["최대 능력치 상한 적용",flag("upperBoundAtMaxStats")],["성장 상한 적용",flag("upperBoundAtStatCaps")],["상한 적용 방식 (규칙값)",scalar("upperBoundType")],
 ["재추첨 규칙",val("rerollStats",v=>v===null?"없음":JSON.stringify(v))],["출처 룰셋",list("sourceFiles")]
 ];
}

export function trainingDetailHtml(rule,data,names){
 return '<h3>통합 적용 조건과 변신 효과</h3><p class="scope-note">동일한 v.o2 병종 데이터의 가공 규칙입니다. 직접 허용 병종은 연구·계급·재료 충족과 구별합니다. 미확인은 필드 누락, 없음은 명시된 빈 값입니다. 고정 변화의 합은 상한·난수·변신 전 상태를 반영한 최종 증가량이 아닙니다.</p><div class="table-wrap"><table><thead><tr><th scope="col">조건·효과</th><th scope="col">규칙값</th></tr></thead><tbody>'+trainingDetailRows(rule,data,names).map(([k,v])=>'<tr><th scope="row">'+esc(k)+'</th><td>'+esc(v)+'</td></tr>').join("")+'</tbody></table></div>';
}

export function mountCanonicalRuleCatalog(data,{openTraining,names={},catalog=null}={}){
 const anchor=document.getElementById("originMaxima");
 if(!anchor||document.getElementById("canonicalRuleCatalog"))return;
 const root=document.createElement("section");
 root.id="canonicalRuleCatalog";root.className="card";
 const bodies=arr(data.soldiers),rules=arr(data.transformations);
 const options=bodies.map(b=>'<option value="'+esc(b.id)+'">'+esc(b.koName||b.id)+' · '+esc(b.id)+'</option>').join("");
 root.innerHTML='<details><summary><strong>병종·훈련 공통 규칙</strong> · '+bodies.length+'병종 / '+arr(data.profiles).length+'출생처 / '+rules.length+'훈련·변신</summary><p class="scope-note">기존 육성 경로표와 동일한 v.o2 데이터를 사용합니다. 아래는 원본 기반 규칙이며 실제 게임 인증이나 전체 최적 경로를 뜻하지 않습니다.</p><label for="canonicalBody">병종 선택</label> <select id="canonicalBody">'+options+'</select><div id="canonicalBodyContent"></div><details><summary>전체 훈련·변신 검색</summary><label for="canonicalTrainingSearch">한국어·내부 ID</label> <input id="canonicalTrainingSearch" type="search" placeholder="신속함 승천 · STR_…"><div id="canonicalTrainingMatches"></div></details></details>';
 const bodyEl=root.querySelector("#canonicalBodyContent"),bodySelect=root.querySelector("#canonicalBody"),search=root.querySelector("#canonicalTrainingSearch"),matches=root.querySelector("#canonicalTrainingMatches");
 const buttons=rows=>rows.length?'<ul>'+rows.map(t=>'<li><button type="button" data-canonical-training="'+esc(t.id)+'">'+esc(t.koName||t.id)+'</button> <small>'+esc(t.id)+'</small></li>').join("")+'</ul>':"<p>해당 항목 없음</p>";
 function renderBody(){
  const b=bodies.find(x=>x.id===bodySelect.value);if(!b){bodyEl.textContent="병종 정보 없음";return;}
  const profiles=arr(data.profiles).filter(p=>p.soldierType===b.id),links=bodyTrainingLinks(b,data);
  const table=bodyStatRows(b,data).map(r=>'<tr><th scope="row">'+esc(r.label)+'</th>'+[r.min,r.avg,r.max,r.cap,r.trainingCap,r.rawMax].map(v=>'<td>'+esc(num(v))+'</td>').join("")+'</tr>').join("");
  bodyEl.innerHTML='<h3>'+esc(b.koName||b.id)+' · 기본 규칙</h3><p class="scope-note">출생 범위는 병종 기본 추첨값이며 출생처별 템플릿 보정 전입니다. 전투·훈련 상한은 서로 다르며 최대 출생값을 강제로 잘라내는 값이 아닙니다. 정신 기술은 생성 시 최소값을 쓰므로 원본 최대값과 실제 출생 최대값이 다를 수 있습니다.</p><div class="table-wrap"><table><thead><tr><th>능력치</th><th>출생 최소</th><th>범위 중간값</th><th>출생 최대</th><th>전투 성장 상한</th><th>훈련 상한</th><th>룰셋 최대</th></tr></thead><tbody>'+table+'</tbody></table></div><p>획득처 '+profiles.length+'종 · '+profiles.map(p=>esc(p.sourceKoName||p.sourceEnName||p.id)).join(" · ")+'</p><details><summary>현재 병종에 직접 허용된 훈련 '+links.direct.length+'종 (조건 충족 별도)</summary>'+buttons(links.direct)+'</details><details><summary>이 병종으로 변경되는 변신 '+links.incoming.length+'종 (전환 가능성만)</summary>'+buttons(links.incoming)+'</details>'+(links.blocked.length?'<details><summary>직접 허용 목록에 있으나 명시적 금지·내부 연구 조건 '+links.blocked.length+'종</summary>'+buttons(links.blocked)+'</details>':'');
 }
 function mountProfileRoutes(){
  const host=document.createElement("div");
  host.id="canonicalProfileRoutes";
  bodyEl.append(host);
  mountStructuralRoutes(host,data,arr(data.profiles).filter(p=>p.soldierType===bodySelect.value),{names,catalog});
 }
 const renderBodyWithRoutes=()=>{renderBody();mountProfileRoutes();};
 function renderMatches(){
  const q=search.value.trim().toLocaleLowerCase();
  const rows=rules.filter(t=>[t.id,t.koName,t.enName].some(x=>String(x||"").toLocaleLowerCase().includes(q)));
  matches.innerHTML='<p>'+rows.length+' / '+rules.length+'종</p>'+buttons(rows);
 }
 bodySelect.addEventListener("change",renderBodyWithRoutes);search.addEventListener("input",renderMatches);
 root.addEventListener("click",e=>{const b=e.target.closest?.("[data-canonical-training]");if(!b)return;const id=b.dataset.canonicalTraining;if(typeof openTraining==="function")openTraining(id);});
 anchor.before(root);renderBodyWithRoutes();renderMatches();
}
