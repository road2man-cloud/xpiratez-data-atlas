// X-Piratez v.o2: link preserved hero routes and their production/monthly evidence to the unified Soldier DB.
// Conditional models stay separate from certified body maxima.
const base=new URL('../../data/career-batches/',import.meta.url);
const specs=[
 {version:165,branch:'STR_REJECT_THE_POWER',label:'권능 거부',actionHash:'81c23a597541e8beefefe54a582abafcab24050f0bb8ff874806f76b23f2a843',folder:'v165-tu105-run1',route:'v165-extension-route.json',report:'v165-production-report.json'},
 {version:169,branch:'STR_EMBRACE_THE_POWER',label:'권능 수용',actionHash:'1fb0c6f768745aaa29b08759d297a3fbac8d4161e4f68984defcebf1a2f355b1',folder:'v169-gold-run2',route:'v169-extension-route.json',report:'v169-production-report.json',ledger:'v169-monthly-research-ledger.json'}
];
const keys=['tu','stamina','health','bravery','reactions','firing','throwing','strength','psiStrength','psiSkill','melee','mana'];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=x=>Array.isArray(x)?x:[];
const same=(a,b)=>keys.every(k=>Number(a?.[k])===Number(b?.[k]));
const labelOf=(id,data,names={})=>names[id]||data.transformations?.find(t=>t.id===id)?.koName||data.soldiers?.find(t=>t.id===id)?.koName||id;
async function readJson(path){
 const response=await fetch(new URL(path,base),{cache:'no-cache'});
 if(!response.ok)throw Error(path+' HTTP '+response.status);
 return response.json();
}
export function normalizeCareer(route,spec,data,report,ledger=null){
 if(route.version!==spec.version||route.actionHash!==spec.actionHash||route.sourceFingerprint!==data.meta.source.metadataSha256||route.conditionalModel!==true||route.gameCertified!==false||!Array.isArray(route.actions)||route.actions.length!==route.actionCount)throw Error('육성 경로 메타데이터 불일치');
 const birth=route.actions.find(a=>a.type==='conditionalHeroBirthV165'&&a.soldier==='origin');
 const profile=data.profiles.find(p=>p.id===birth?.profile);
 if(!birth||!profile)throw Error('출생처 연결 실패');
 const branches=route.actions.filter(a=>a.type==='research'&&specs.some(s=>s.branch===a.id));
 if(branches.length!==1||branches[0].id!==spec.branch)throw Error('권능 분기 충돌');
 if(!keys.every(k=>Number.isFinite(route.permanentStats?.[k])&&Number.isFinite(route.raw?.[k]))||keys.reduce((s,k)=>s+route.permanentStats[k],0)!==route.finalSum)throw Error('능력치 합계 불일치');
 const actionsHistory=route.actions.filter(a=>a.type==='transform'&&a.soldier==='origin').map(a=>a.transform);
 if(!Array.isArray(route.history)||route.history.length!==actionsHistory.length||route.history.some((id,i)=>id!==actionsHistory[i]))throw Error('변신 행동과 최종 이력 불일치');
 if(!report||report.version!==route.version||report.actionHash!==route.actionHash||report.sourceFingerprint!==route.sourceFingerprint||report.gameCertified!==false||report.finalSum!==route.finalSum||!same(report.permanentStats,route.permanentStats))throw Error('생산 보고서와 경로 결과 불일치');
 const research=route.completedResearch??report.completedResearch;
 if(!Array.isArray(research))throw Error('완료 연구 목록 누락');
 if(ledger){
  if(ledger.sourceFingerprint!==route.sourceFingerprint||ledger.recordedActions!==route.actionCount||ledger.currentMonth!==report.month||ledger.gameCertified!==false)throw Error('월별 연구 원장과 생산 경로 불일치');
 }
 return {...spec,profileId:profile.id,profileName:profile.sourceKoName||profile.sourceEnName||profile.id,birthTu:birth.tuRoll,otherStatsBand:birth.otherStatsBand,stats:route.permanentStats,raw:route.raw,total:route.finalSum,actionCount:route.actionCount,history:route.history,researchCount:new Set(research).size,researchIds:research,actions:route.actions,report,ledger};
}
export function pareto(rows){
 return rows.filter(a=>!rows.some(b=>b!==a&&b.total>=a.total&&b.stats.tu>=a.stats.tu&&(b.total>a.total||b.stats.tu>a.stats.tu)));
}
function tableRows(rows,fields){
 return '<div class="table-wrap"><table><thead><tr><th scope="col">구분</th>'+rows.map(r=>'<th scope="col">V'+r.version+' · '+esc(r.label)+'</th>').join('')+'</tr></thead><tbody>'+fields.map(([name,get])=>'<tr><th scope="row">'+esc(name)+'</th>'+rows.map(r=>'<td>'+esc(get(r))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function ledgerHtml(ledger){
 if(!ledger)return '';
 const months=arr(ledger.months),thresholds=arr(ledger.thresholds),ambiguous=arr(ledger.ambiguous);
 return '<details><summary>월별 연구 점수 원장 · '+months.length+'개 기록 월 · 모델 월 '+ledger.currentMonth+'</summary><p>원장 형식 v'+esc(ledger.version)+' · 누적 연구 점수 '+esc(ledger.researchSubtotal)+' · 전월 연구 점수 '+esc(ledger.previousMonthResearchSubtotal)+' · 당월 연구 점수 '+esc(ledger.currentMonthResearchSubtotal)+'. 점수 게이트 적용 '+(ledger.scoreGateApplied?'예':'아니오')+', 지역 활동 점수 '+(ledger.regionalActivityKnown?'확인':'미확인')+'. 실제 엔진 점수나 선장 계급 취득 인증이 아닙니다.</p><div class="table-wrap"><table><thead><tr><th>모델 월</th><th>신규 연구</th><th>연구 점수 소계</th><th>미산정 항목</th></tr></thead><tbody>'+months.map(m=>'<tr><td>'+esc(m.month)+'</td><td>'+esc(m.newTopics)+'</td><td>'+esc(m.researchSubtotal)+'</td><td>'+esc(arr(m.unscored).length)+'</td></tr>').join('')+'</tbody></table></div><h4>선장 계급 연구 점수 조건 (미인증)</h4><ul>'+thresholds.map(t=>'<li>'+esc(t.id)+' · 기준 '+esc(t.minScore)+' · 전월 소계 '+esc(t.previousMonthResearchSubtotal)+' · 엔진 보정 '+esc(t.engineBonus)+' · 필요 지역 순점수 '+esc(t.netActivityNeeded)+'</li>').join('')+'</ul>'+(ambiguous.length?'<h4>월 배정이 모호한 연구 보상</h4><ul>'+ambiguous.map(a=>'<li>행동 '+esc(a.actionIndex)+' · '+esc(a.id)+' · '+esc(a.from)+' → '+esc(a.to)+'개월</li>').join('')+'</ul>':'')+'<p>점수 산식: 전월 연구 점수 + (2개월차 이후 400) + 지역 XCOM 활동 − 지역 외계인 활동. 다개월 전환의 월별 배분과 지역 활동은 미확정입니다.</p></details>';
}
function reportHtml(row,names){
 const r=row.report,l=row.ledger,stock=r.stock||{},keyItems=['STR_GOLD_BAR','STR_GLAMOUR','STR_CRACK','STR_PORN','STR_GOVT_CORPSE','STR_ETHEREAL_MEAL','STR_HERO','STR_CODEX_GOLD'];
 const goals=arr(r.goals),receipts=arr(r.crackReceipts),rejections=arr(r.rejections);
 const reasons=new Map();for(const x of rejections){const key=x.reason||'사유 미기록';reasons.set(key,(reasons.get(key)||0)+1);}
 const stockHtml=keyItems.map(id=>'<li>'+esc(names[id]||id)+' ('+esc(id)+') × '+esc(Object.prototype.hasOwnProperty.call(stock,id)?stock[id]:'미기록')+'</li>').join('');
 const goalHtml=goals.length?'<h4>신규 목표 생산 결과</h4><ul>'+goals.map(g=>'<li>'+esc(g.id)+' · '+(g.ok?'성공':'실패')+' · 행동 '+esc(g.actions)+' · 거부 '+esc(g.rejected)+'</li>').join('')+'</ul>':'';
 const rejectionHtml=reasons.size?'<details><summary>대체·거부된 부모 행동 '+rejections.length+'건 · 사유별 요약</summary><ul>'+[...reasons].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([reason,count])=>'<li>'+esc(count)+'건 · '+esc(reason)+'</li>').join('')+'</ul></details>':'';
 const crackHtml=receipts.length?'<h4>월별 STR_CRACK 보급 가정</h4><p>'+receipts.length+'회 · '+receipts.reduce((s,x)=>s+Number(x.reward?.STR_CRACK||0),0)+'개 · 모델 월 '+esc(receipts[0].month)+'~'+esc(receipts[receipts.length-1].month)+'. 이벤트 실행확률 '+esc(receipts[0].executionOdds)+'%, '+esc(receipts[0].bundleCount)+'개 보상 묶음 중 인덱스 '+esc(receipts[0].bundleIndex)+' 선택을 가정합니다. 실제 이벤트 선택·지급 인증은 아닙니다.</p>':'';
 return '<details><summary>생산 보고서·재고·공급 및 조건부 가정</summary><p>원본 지문 '+esc(r.sourceFingerprint)+' · 게임 인증 '+(r.gameCertified?'예':'아니오')+' · 조건부 모델 '+(r.conditionalModel?'예':'아니오')+'. 모델 월 '+esc(r.month??'미기록')+' · 잔여 자금 '+esc(r.funds??'미기록')+' · 완료 연구 '+esc(arr(r.completedResearch).length)+' · 신규 연구 '+esc(Array.isArray(r.newResearch)?r.newResearch.length:'미기록')+' · 비활성 연구 '+esc(Array.isArray(r.disabledResearch)?r.disabledResearch.length:'미기록')+'.</p>'+goalHtml+crackHtml+'<h4>핵심 재고</h4><ul>'+stockHtml+'</ul><p>활성 기지 기능: '+arr(r.functions).map(esc).join(' · ')+'</p>'+rejectionHtml+ledgerHtml(l)+'<p><a href="'+esc(new URL(row.folder+'/'+row.reportName,base).href)+'">생산 보고서 JSON</a> · <a href="'+esc(new URL(row.folder+'/'+row.routeName,base).href)+'">육성 경로 JSON</a>'+(row.ledgerName?' · <a href="'+esc(new URL(row.folder+'/'+row.ledgerName,base).href)+'">월별 연구 원장 JSON</a>':'')+'</p></details>';
}
export async function mountHeroCareer(data,{openTraining,names={}}={}){
 const anchor=document.getElementById('originMaxima');if(!anchor||document.getElementById('heroCareerEvidence'))return;
 const root=document.createElement('section');root.id='heroCareerEvidence';root.className='card';root.textContent='영웅 정방향 육성 생산 자료 읽는 중…';anchor.before(root);
 const settled=await Promise.allSettled(specs.map(async spec=>{
  const folder=spec.folder+'/';
  const [route,report,ledger]=await Promise.all([readJson(folder+spec.route),readJson(folder+spec.report),spec.ledger?readJson(folder+spec.ledger):Promise.resolve(null)]);
  return {...normalizeCareer(route,spec,data,report,ledger),folder,routeName:spec.route,reportName:spec.report,ledgerName:spec.ledger};
 }));
 const rows=settled.flatMap(x=>x.status==='fulfilled'?[x.value]:[]);
 const errors=settled.flatMap((x,i)=>x.status==='rejected'?['V'+specs[i].version+' '+x.reason.message]:[]);
 const label=id=>labelOf(id,data,names),frontier=new Set(pareto(rows));
 const fields=[['출생처',r=>r.profileName+' ('+r.profileId+')'],['출생 TU',r=>r.birthTu],['출생 나머지 능력치',r=>r.otherStatsBand],['전체 행동',r=>r.actionCount],['완료 연구',r=>r.researchCount],['훈련·변신 수',r=>r.history.length],['영구 능력치 합계',r=>r.total],['게임 인증',r=>'아니오 · 조건부 모델'],['비교 결과',r=>frontier.has(r)?'합계·TU 파레토 비지배':'비교 대상에 지배됨']];
 root.innerHTML='<h2>영웅 · 정방향 육성 생산 경로</h2><p class="scope-note">기존 병종별 최대치·인증 경로 집계와 분리된 조건부 생산 결과입니다. 권능 수용/거부는 별도 분기이며, 출생 RNG·월별 이벤트 등 가정이 포함됩니다.</p>'+(errors.length?'<p role="status">'+esc(errors.join(' / '))+'</p>':'')+(rows.length?tableRows(rows,fields.concat(keys.map(k=>[data.statLabels[k]||k,r=>r.stats[k]+' (원시 '+r.raw[k]+')']))):'<p>생산 자료를 읽지 못했습니다.</p>')+
 rows.map(r=>'<details data-career-version="'+r.version+'"><summary>V'+r.version+' · '+esc(r.label)+' · '+r.actionCount+'개 행동 · '+r.researchCount+'종 연구</summary><p>적용된 훈련 및 변신:</p><ol>'+r.history.map(id=>'<li><button type="button" data-hero-training="'+esc(id)+'">'+esc(label(id))+'</button> <small>'+esc(id)+'</small></li>').join('')+'</ol>'+reportHtml(r,names)+'<label>행동 검색 <input type="search" data-hero-search placeholder="연구 ID · 아이템 · 이벤트 · 변신"></label><div data-hero-actions></div></details>').join('');
 function draw(d){const r=rows.find(x=>String(x.version)===d.dataset.careerVersion);if(!r)return;const q=d.querySelector('[data-hero-search]').value.trim().toLowerCase();const hits=r.actions.map((a,i)=>({a,i})).filter(({a})=>[JSON.stringify(a),label(a.id||a.research||a.transform||a.item||a.event||'')].some(v=>String(v).toLowerCase().includes(q)));d.querySelector('[data-hero-actions]').innerHTML='<p>'+hits.length+'건 · 원래 순번 유지</p><ol>'+hits.slice(0,200).map(({a,i})=>'<li value="'+(i+1)+'">'+esc(a.type)+' · '+esc(label(a.id||a.research||a.transform||a.item||a.event||a.profile||''))+'</li>').join('')+'</ol>'+(hits.length>200?'<p>앞 200건 표시. 검색 또는 전체 JSON으로 확인.</p>':'');}
 root.querySelectorAll('[data-career-version]').forEach(d=>{d.addEventListener('toggle',()=>{if(d.open)draw(d)});d.querySelector('[data-hero-search]').addEventListener('input',()=>draw(d));});
 root.addEventListener('click',e=>{const b=e.target.closest?.('[data-hero-training]');if(b)openTraining?.(b.dataset.heroTraining);});
}
