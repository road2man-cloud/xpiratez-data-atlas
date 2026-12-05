// Shared terminal/economy renderer extracted from app.js; no new production data.
import {financedCareerHtml,bindFinancedCareerDetails} from './financed-career-view.js?v=55';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n==null?'—':Number(n).toLocaleString('ko-KR');
export function mountTerminalCareerDetails({host,modern,catalog,registry,activeBranch=null}){
 const completion=registry?.careerCompletion;
 if(!host||!completion?.terminalRule?.targets)return false;
 const DATA=modern;
 const name=id=>catalog?.names?.[id]||DATA?.transformations?.find(t=>t.id===id)?.koName||id;
  const terminal=completion?.terminalRule,tr=completion?.terminalResearch,supply=completion?.terminalSupply,economy=completion?.terminalEconomy,earlyEconomy=completion?.earlyEconomy,researchCalendar=completion?.researchCalendar,codex=completion?.codexSourcePrefixes,financed=completion?.financedCareerCalendar,auxiliary=completion?.auxiliaryCareerCalendar;
  const originLabel=id=>DATA.profiles.find(p=>p.id===id)?.sourceKoName||id;
  const routeHref=(r,node)=>'?'+esc(new URLSearchParams({scope:'reference',group:'routes',origin:r.origin,branch:r.branch,q:'MISSCAR:'+r.graph+':'+node}))+'#originMaxima';
  const assetLabel=k=>{const id=String(k||'').replace(/^(ITEM|CRAFT|UNKNOWN):/,'');return name(id)||id;};
  const quantities=o=>Object.entries(o||{}).map(([k,v])=>esc(assetLabel(k))+' × '+fmt(v)).join(' · ')||'없음';
  const economicRows=Object.values(economy?.records||{}),economicByHash=new Map(economicRows.map(r=>[r.scheduleHash,r]));
  const econHtml=p=>{
    const records=economicRows.filter(r=>r.planHash===p.planHash).sort((a,b)=>a.budget.elapsedHours-b.budget.elapsedHours);
    if(!records.length)return '';
    return '<details><summary>조건부 경제 일정 '+fmt(records.length)+'개 비교</summary><p>연구 완료 상태부터의 독립 프로젝트 기지 모형. 시작 자본의 실제 획득, 기존 빈 엘리베이터와 부지, 다른 기지 비용, 엔진 배치·스크립트·임무 승리 미증명. 국가지원금 0달러 가정. 유한자금 일정은 연구 완료 시점에 명목 초기자금만 보유한다는 별도 조건에서 시작하며, 이후 모든 현금 지급은 월간 수입 또는 제조 판매로 충당합니다. 최초 게임에서 그 상태까지의 자금 획득은 미증명입니다.</p>'+
    '<div class="table-wrap"><table><thead><tr><th>기술자/농장</th><th>헬러륨</th><th>자금 조달 방식</th><th>시작 자본 (추정/고정)</th><th>소요일</th><th>월급 합계</th></tr></thead><tbody>'+records.map(r=>{
      const s=r.scenario,b=r.budget,f=r.financing;
      const method=f?(s.funding.mode==='PASSIVE'?'농장 월수입':esc(name(f.recipe)||f.recipe)+' '+fmt(f.cycles)+'회 (묶음 '+fmt(f.lotSize)+')'):(s.prefundCycles?esc(name(s.prefundRecipe)||s.prefundRecipe)+' '+fmt(s.prefundCycles)+'회 (묶음 '+fmt(s.prefundLotSize)+')':'추가 판매 없음');
      return '<tr data-economic-scenario="'+esc(r.scheduleHash)+'"'+(f?' data-finite-seed="true"':'')+'><td>'+fmt(s.staff)+' / '+fmt(s.farmCount)+'</td><td>'+(s.purchaseElerium?'구매':'제조')+'</td><td>'+method+'</td><td>'+fmt(b.requiredCapital)+(f?' (고정)':' (추정)')+'</td><td>'+fmt(Math.ceil(b.elapsedDays))+'</td><td>'+fmt(b.payroll)+'</td></tr>';
    }).join('')+'</tbody></table></div>'+records.map(r=>'<details data-economic-detail="'+esc(r.scheduleHash)+'"><summary>기술자 '+fmt(r.scenario.staff)+' · 농장 '+fmt(r.scenario.farmCount)+' · '+(r.financing?'유한자금 · 판매 '+fmt(r.financing.cycles)+'회':'추정 자본 · 판매 '+fmt(r.scenario.prefundCycles)+'회')+' · '+fmt(Math.ceil(r.budget.elapsedDays))+'일 — 월별 장부·기지 배치·행동 이력</summary><div data-economic-body>펼칠 때 계산 근거 표시</div></details>').join('')+'</details>';
  };
  const earlyRows=Object.values(earlyEconomy?.records||{}),earlyByHash=new Map(earlyRows.map(r=>[r.companionHash,r]));
  const earlyHtml=()=>{
    const groups=new Map();
    for(const r of earlyRows){if(activeBranch&&r.branch!==activeBranch)continue;const a=groups.get(r.routeId)||[];a.push(r);groups.set(r.routeId,a);}
    if(!groups.size)return '';
    return '<details><summary>원본 시작 기지 · 연구 이력별 초기 경제 동반 일정 ('+fmt([...groups.values()].reduce((n,r)=>n+r.length,0))+'개)</summary><p>국가별 초기 지원금 최솟값 추첨 후 엔진 조정식을 적용한 조건부 시작 자금 '+fmt(earlyEconomy.sourceEvidence.openingCash)+'달러. 기존 연구 이력의 명시적 월 경과 구간에서만 제조·판매·농장 건설을 계산했습니다. 국가 지원금 고정 가정, 실제 연구 시간과 임무 생존 및 외부 자원은 미증명입니다. 자금조건 통과는 캠페인 완결이 아닙니다.</p>'+[...groups.values()].map(list=>{
      const r=list[0];return '<details><summary>'+esc(originLabel(r.origin))+' · '+fmt(list.filter(x=>x.status==='CONDITIONAL_PREFIX_CASH_SCHEDULED').length)+'/'+fmt(list.length)+' 자금조건 통과</summary><p><a href="'+routeHref(r,r.node)+'">기존 시간순 육성 경로</a></p><div class="table-wrap"><table><thead><tr><th>기술자 상한</th><th>농장 상한</th><th>도달 월</th><th>잔액</th><th>직접 지출</th><th>상태</th></tr></thead><tbody>'+list.map(x=>'<tr data-early-economic-scenario="'+esc(x.companionHash)+'"><td>'+fmt(x.options.staffLimit)+'</td><td>'+fmt(x.options.farmLimit)+'</td><td>'+fmt(x.months)+'</td><td>'+fmt(x.closingCash)+'</td><td>'+fmt(x.careerCashPaid)+'</td><td>'+(x.blocked?'자금 부족':'자금조건 통과 (조건부)')+'</td></tr>').join('')+'</tbody></table></div>'+list.map(x=>'<details data-early-economic-detail="'+esc(x.companionHash)+'"><summary>기술자 상한 '+fmt(x.options.staffLimit)+' · 농장 상한 '+fmt(x.options.farmLimit)+' · '+fmt(x.months)+'개월 · 상세 근거</summary><div data-early-economic-body>펼칠 때 계산 근거 표시</div></details>').join('')+'</details>';
    }).join('')+'</details>';
  };
  const calendarRows=Object.values(researchCalendar?.records||{}),calendarByHash=new Map(calendarRows.map(r=>[r.calendarHash,r]));
  const calendarStatus=r=>r.blocked?'계산 중단':r.incompatibleEvents?'이벤트 조건 충돌':r.additionalCapitalGap?'자금 부족 (추정 장부)':'자금조건 통과 (조건부)';
  const calendarHtml=()=>{
    const groups=new Map();
    for(const r of calendarRows){if(activeBranch&&r.branch!==activeBranch)continue;const a=groups.get(r.routeId)||[];a.push(r);groups.set(r.routeId,a);}
    if(!groups.size)return '';
    return '<details><summary>순차 연구 달력 및 연구 표본 조달 ('+fmt([...groups.values()].reduce((n,r)=>n+r.length,0))+'개)</summary><p>원본 연구비용의 지정 추첨 비율과 연구원 수에 따른 달력 후보. 연구 표본 및 시설을 선행 확보하고 연구 중 제조 수입을 계산합니다. 음수 잔액은 필요한 추가 자본이며 입금한 돈이 아닙니다. 논리적 이벤트 이력, RNG, 임무 및 실제 연구 표본 획득의 미해결 조건은 남아 있습니다.</p>'+[...groups.values()].map(list=>{
      const r=list[0];return '<details><summary>'+esc(originLabel(r.origin))+' · '+fmt(list.length)+'개 시나리오</summary><p><a href="'+routeHref(r,r.node)+'">기존 시간순 육성 경로</a></p><div class="table-wrap"><table><thead><tr><th>기술자/연구원 목표</th><th>연구비용 추첨</th><th>자금 모델</th><th>경과일</th><th>추가 필요 자본</th><th>상태</th></tr></thead><tbody>'+list.map(x=>'<tr data-research-calendar="'+esc(x.calendarHash)+'"><td>'+fmt(x.options.staff)+' / '+fmt(x.options.scientistTarget)+'</td><td>'+fmt(x.options.costPercent)+'%</td><td>'+(x.options.cashMode==='STRICT_CASH'?'유한 자금':'부족액 계산')+'</td><td>'+fmt(Math.ceil(x.elapsedHours/24))+'</td><td>'+fmt(x.additionalCapitalGap)+'</td><td>'+calendarStatus(x)+'</td></tr>').join('')+'</tbody></table></div>'+list.map(x=>'<details data-research-calendar-detail="'+esc(x.calendarHash)+'"><summary>기술자 '+fmt(x.options.staff)+' · 연구원 '+fmt(x.options.scientistTarget)+' · '+fmt(x.options.costPercent)+'% · '+calendarStatus(x)+' — 상세</summary><div data-research-calendar-body>펼칠 때 계산 근거 표시</div></details>').join('')+'</details>';
    }).join('')+'</details>';
  };
  const codexRows=Object.entries(codex?.records||{}),codexById=new Map(codexRows);
  const codexStatus=r=>r.status==='CONDITIONAL_FULL_SUFFIX_REPLAY_SAME_SOLDIER'?'동일 대원 후속 재생':r.status==='CONDITIONAL_FULL_SUFFIX_REPLAY_CHANGED_STATE'?'후속 상태 변화':r.status==='PREFIX_UNRESOLVED'?'초기 공급 중단':'후속 재생 중단';
  const codexHtml=()=>{
    const groups=new Map();
    for(const [id,r] of codexRows){if(activeBranch&&r.branch!==activeBranch)continue;const a=groups.get(r.routeId)||[];a.push([id,r]);groups.set(r.routeId,a);}
    if(!groups.size)return '';
    return '<details><summary>원본 시작 재고에서 코덱스 공급 및 후속 이력 연결 ('+fmt([...groups.values()].reduce((n,r)=>n+r.length,0))+'개)</summary><p>시작 재고의 작은 드릴·선체와 완료 기지 기능을 사용하여 연구, 이상현상 제조, 월간 이벤트, 고정 보상 이송을 연결합니다. 유한자금 일정은 국가 지원금 고정 및 지정 연구비용 추첨 조건부 모형입니다. 원본 엔진 실행·캠페인 생존·후반 경제 및 임무 성공은 미증명입니다. 동일 대원 후속 재생은 최종 조합 완결이 아닙니다.</p>'+[...groups.values()].map(list=>{
      const r=list[0][1];return '<details><summary>'+esc(originLabel(r.origin))+' · '+fmt(list.filter(([,r])=>r.sameSoldierState).length)+'/'+fmt(list.length)+' 동일 대원 후속 재생</summary><p><a href="'+routeHref(r,r.node)+'">기존 시간순 육성 경로</a></p><div class="table-wrap"><table><thead><tr><th>표본</th><th>연구비용/이벤트 지연</th><th>연구원</th><th>경과일</th><th>자금 상태</th><th>후속 재생</th></tr></thead><tbody>'+list.map(([id,x])=>{
        const p=codex.prefixes[x.prefixId],f=p.finance,v=p.variant;
        return '<tr data-codex-source-scenario="'+esc(id)+'"'+(f?.status==='CONDITIONAL_NONNEGATIVE_PREFIX_CASH'?' data-codex-finite="true"':'')+'><td>'+esc(assetLabel(p.target))+'</td><td>'+fmt(v.costPercent)+'% / '+(v.delay==='MIN'?'최소':'최대')+'</td><td>'+fmt(v.scientists??codex.sourceEvidence.startBase.scientists)+'</td><td>'+fmt(Math.ceil(p.elapsedHours/24))+'</td><td>'+(f?f.status==='CONDITIONAL_NONNEGATIVE_PREFIX_CASH'?'유한자금 통과 · '+fmt(f.closingCash):'유한자금 중단':'미계산')+'</td><td>'+codexStatus(x)+'</td></tr>';
      }).join('')+'</tbody></table></div>'+list.map(([id,x])=>'<details data-codex-source-detail="'+esc(id)+'"><summary>'+esc(assetLabel(codex.prefixes[x.prefixId].target))+' · '+fmt(x.variant.costPercent)+'% · '+(x.variant.finance?'유한자금 / '+fmt(x.variant.scientists)+'명':'자금 미계산')+' · '+codexStatus(x)+'</summary><div data-codex-source-body>펼칠 때 계산 근거 표시</div></details>').join('')+'</details>';
    }).join('')+'</details>';
  };
  const planHtml=r=>{
    if(!r.plan)return '';
    const p=r.plan,b=p.budget||{},rows=(p.steps||[]).map(s=>{
      let title='',body='';
      if(s.type==='manufacture'){title='제조 '+(name(s.recipe)||s.recipe);body='배치 '+fmt(s.batches)+' · 소모 '+quantities(s.inputs)+' → 생산 '+quantities(s.outputs)+' · '+fmt(s.cost)+'달러 / '+fmt(s.hours)+' 엔지니어시간';}
      else if(s.type==='purchase'){title='구매 '+assetLabel(s.asset);body='수량 '+fmt(s.quantity)+' · '+fmt(s.cost)+'달러';}
      else if(s.type==='buildFacility'){title='시설 '+(name(s.id)||s.id);body='건설 자재 '+quantities(s.materials)+' · '+fmt(s.cost)+'달러 / '+fmt(s.days)+'일 · '+(s.provides||[]).map(esc).join(', ');}
      else if(s.type==='procurementObligation'){title='미해결 획득 '+assetLabel(s.asset);body='수량 '+fmt(s.quantity);}
      else if(s.type==='facilityObligation'||s.type==='capacityObligation'){title='시설/용량 미해결';body=esc(s.function||'')+(s.required?' 필요 '+fmt(s.required)+' / 제공 '+fmt(s.provided):'');}
      else if(s.type==='reserveForTarget'){title='목표에 예약 '+assetLabel(s.asset);body='수량 '+fmt(s.quantity);}
      else{title=s.type;body=esc(s.id||'');}
      return '<li><strong>'+esc(title)+'</strong> · '+body+(s.source?.length?' <small>('+s.source.map(esc).join(', ')+')</small>':'')+'</li>';
    }).join('');
    const open=(p.obligations||[]).map(o=>'<li>'+esc(o.asset?assetLabel(o.asset):o.function||o.reason)+(o.quantity?' × '+fmt(o.quantity):'')+' · '+esc(o.reason)+(o.sourceAlternatives?.length?' · 후보 '+o.sourceAlternatives.map(c=>esc(c.recipe||c.event||c.kind)+(c.missingResearch?.length?' (연구 '+c.missingResearch.map(k=>esc(name(k)||k)).join(', ')+')':'')).join(' / '):'')+'</li>').join('');
    return '<details data-terminal-supply-plan="'+esc(p.planHash)+'"><summary>'+esc(originLabel(r.origin))+' · '+(r.plannerVersion===2?'개선 조달안':'초기 대체안')+' · 미해결 '+fmt(p.obligations?.length||0)+'건</summary><p><a href="'+routeHref(r,r.node)+'">해당 시간순 육성 경로</a> · 추가 조달 예산 '+fmt(b.additionalFunds)+'달러 · 제조 '+fmt(b.manufacturingEngineerHours)+' 엔지니어시간 · 시설 순차 건설 '+fmt(b.sequentialFacilityBuildDays)+'일</p><p>조건부 재고: '+quantities(p.openingStock)+' · 실제 자금 조달, 기지 배치, 경과 시간, 임무 승리는 미증명.</p>'+(open?'<ul>'+open+'</ul>':'<p>계획 내 열린 자재 의무 없음 (게임 내 획득·완결 인증 아님)</p>')+'<details><summary>구매·건설·제조 순서 ('+fmt(p.steps?.length||0)+'단계)</summary><ol>'+rows+'</ol></details>'+econHtml(p)+'</details>';
  };
  const terminalHost=host;
  if(terminalHost&&terminal?.targets){
    const entries=Object.values(tr?.records||{}),endStates=Object.values(completion.endStage?.records||{}).filter(r=>r.status==='TERMINAL_RESEARCH_READY_NOT_CLOSED'&&(!activeBranch||r.branch===activeBranch));
    terminalHost.innerHTML='<p>원본 룰셋 및 보존 엔진에서 추출한 진입 목표. 연구 트리에서는 반복 획득 가능한 일반 자재·자금·시설 건설 및 전투캡 도달을 정상 플레이로 충족한다고 가정합니다. 연구 해금, 한정 자원, 상호배제 및 후속 육성 종결은 별도로 확인합니다. 아래 경제·건설 달력은 기존 참고 자료이며 완결의 필수 계산 항목이 아닙니다.</p>'+financedCareerHtml(auxiliary,{activeBranch,originLabel,routeHref,name})+financedCareerHtml(financed,{activeBranch,originLabel,routeHref,name})+codexHtml()+calendarHtml()+earlyHtml()+
      terminal.targets.map(t=>{
        const matched=entries.filter(r=>r.target===t.id&&r.status==='CONDITIONAL_TARGET_RESEARCH_READY'&&(!activeBranch||r.branch===activeBranch));
        const expanded=endStates.filter(r=>r.target===t.id);
        const recovery=Object.values(completion.resetRecovery?.records||{}).filter(r=>r.target===t.id&&(!activeBranch||r.branch===activeBranch)).flatMap(r=>(r.outcomes||[]).filter(e=>e.status==='CONDITIONAL_REPLAY').map(e=>({r,e})));
        const chained=Object.values(completion.traitChain?.records||{}).filter(r=>r.targets.includes(t.id)&&(!activeBranch||r.branch===activeBranch)).flatMap(r=>(r.outcomes||[]).filter(e=>e.status==='CONDITIONAL_REPLAY').map(e=>({r,e})));
        const chainHtml=chained.length?'<details data-trait-chain><summary>연쇄 특성 획득 '+fmt(chained.length)+'개 (완결 제외)</summary><ol>'+chained.map(({r,e})=>'<li><a href="'+routeHref(r,e.to)+'">'+esc(originLabel(r.origin))+' · '+esc(name(r.action)||r.action)+'</a> · '+fmt(Object.keys(e.before).length)+' → '+fmt(e.traitCount)+'개 · 신규 특성 '+quantities(Object.fromEntries(Object.entries(e.after).filter(([k,v])=>v>(e.before[k]||0)).map(([k,v])=>[k,v-(e.before[k]||0)])))+(r.template?' · 기존 연구 접미부 독립 재생':'')+'</li>').join('')+'</ol></details>':'';
        const recoveryHtml=recovery.length?'<details data-reset-recovery><summary>특성 초기화·재획득 경로 '+fmt(recovery.length)+'개 (완결 제외)</summary><p>실제 시술 전후 특성 중첩을 비교합니다. 소실·재획득 여부는 동일 계보를 기준으로 하며 현재 연구 목표는 유지됩니다.</p><ol>'+recovery.map(({r,e})=>'<li><a href="'+routeHref(r,e.to)+'">'+esc(originLabel(r.origin))+' · '+esc(name(r.action)||r.action)+'</a> · '+esc(name(e.fromBody)||e.fromBody)+' → '+esc(name(e.toBody)||e.toBody)+' · 특성 '+fmt(Object.keys(e.pre).length)+' → '+fmt(Object.keys(e.after).length)+'<br>소실: '+quantities(e.lost)+' · 획득: '+quantities(e.gained)+' · 재획득: '+quantities(e.reacquired)+'</li>').join('')+'</ol></details>':'';
        const continuation=expanded.length?'<details><summary>최종 연구 이후 탐색 상태 '+fmt(expanded.length)+'개 (완결 제외)</summary><p>동일한 최종 연구 목표를 유지하며 후속 시술을 재생한 상태입니다. 기존 개별 육성경로를 참조하며, 특성 중첩 횟수와 추가 연구 이력을 보존합니다.</p><div data-end-stage-list="'+esc(t.id)+'"></div><button type="button" data-end-stage-more="'+esc(t.id)+'">다음 50개 보기</button></details>':'';
        const goal=t.researchGoals.map(k=>esc(name(k))).join(' · ');
        const stage=t.stages.map(s=>esc(s.name||s.id)).join(' → ');
        const links=matched.map(r=>{const id='MISSCAR:'+r.graph+':'+r.to;const u=new URLSearchParams({scope:'reference',group:'routes',origin:r.origin,branch:r.branch,q:id});return '<li><a href="?'+esc(u)+'#originMaxima">'+esc(DATA.profiles.find(p=>p.id===r.origin)?.sourceKoName||r.origin)+'</a> · 추가 활성 연구 '+fmt(r.added?.length||0)+'건 · 자원 미충족 종류 '+fmt(r.missingItems?.length||0)+'</li>';}).join('');
        const plans=Object.values(supply?.plans||{}).filter(p=>p.target===t.id&&(!activeBranch||p.branch===activeBranch));
        const research=Object.values(supply?.resourceResearch||{}).filter(r=>r.target===t.id&&Number.isInteger(r.to)&&(!activeBranch||r.branch===activeBranch)).map(r=>'<li><a href="'+routeHref(r,r.to)+'">'+esc(originLabel(r.origin))+'</a> · 조달 선행 연구 '+(r.achieved||[]).map(k=>esc(name(k)||k)).join(', ')+' · 추가 활성 '+fmt(r.added?.length||0)+'건</li>').join('');
        return '<details><summary>'+esc(t.craft?name(t.craft):t.stages.at(-1).name)+' · 조건부 연구 충족 '+fmt(matched.length)+'건 · 조달 계획 '+fmt(plans.length)+'개</summary><p>목표 연구: '+goal+'</p><p>임무 단계: '+stage+'</p>'+(links?'<ul>'+links+'</ul>':'<p>아직 목표 연구 충족 근거 없음</p>')+continuation+chainHtml+recoveryHtml+(research?'<h4>조달 선행 연구 확장</h4><ul>'+research+'</ul>':'')+(plans.length?'<h4>조건부 조달 계획 (완결 등록 제외)</h4>'+plans.sort((a,b)=>(b.plannerVersion||1)-(a.plannerVersion||1)||a.node-b.node).map(planHtml).join(''):'')+'</details>';
      }).join('');
    for(const host of terminalHost.querySelectorAll('[data-end-stage-list]')){
      const target=host.dataset.endStageList,list=endStates.filter(r=>r.target===target).sort((a,b)=>Object.keys(b.traitCounts).length-Object.keys(a.traitCounts).length||a.origin.localeCompare(b.origin)),button=host.parentElement.querySelector('[data-end-stage-more]');let pos=0;
      const more=()=>{const part=list.slice(pos,pos+50),ol=document.createElement('ol');ol.start=pos+1;ol.innerHTML=part.map(r=>'<li data-end-stage-route><a href="'+routeHref(r,r.node)+'">'+esc(originLabel(r.origin))+'</a> · '+esc(name(r.body)||r.body)+' · 특성 '+fmt(Object.keys(r.traitCounts).length)+'개 · 활성 연구 '+fmt(r.activeResearchCount)+'개<details><summary>특성 세트 및 중첩</summary><ul>'+Object.entries(r.traitCounts).map(([k,v])=>'<li>'+esc(name(k)||k)+' × '+fmt(v)+'</li>').join('')+'</ul></details></li>').join('');host.append(ol);pos+=part.length;button.hidden=pos>=list.length;};
      host.parentElement.addEventListener('toggle',()=>{if(host.parentElement.open&&!pos)more();});button.addEventListener('click',more);
    }
    bindFinancedCareerDetails(terminalHost,financed,{name});
    bindFinancedCareerDetails(terminalHost,auxiliary,{name});
    terminalHost.addEventListener('toggle',event=>{
      const el=event.target,codexId=el?.dataset?.codexSourceDetail;
      if(codexId&&el.open){
        const r=codexById.get(codexId),p=codex?.prefixes?.[r?.prefixId],host=el.querySelector('[data-codex-source-body]');
        if(!r||!p||!host||host.dataset.loaded)return;host.dataset.loaded='1';
        const label=id=>esc(name(id)||id||''),f=p.finance;
        const kind={DISMISS_SCIENTISTS:'연구원 해고',RESEARCH:'연구',BUILD_FACILITY:'시설 건설',MANUFACTURE_ANOMALY:'이상현상 제조',MONTHLY_EVENT:'월간 이벤트',EVENT_DELIVERY:'고정 보상 도착'};
        host.innerHTML='<p>'+codexStatus(r)+' · 최초 표본 입력 행동 '+fmt(r.originalCodexInputAt)+' · 원본 이력 재생 '+fmt(r.processedOriginal)+'행동 · '+fmt(Math.ceil(p.elapsedHours/24))+'일'+(p.workshop?' · 작업장 '+fmt(p.initialWorkshop)+' → '+fmt(p.workshop):'')+' · 초기 공급 비용 '+fmt(p.cost||0)+'달러 (유지비 별도).</p>'+(r.reason?'<p>중단: '+esc(r.reason)+(r.failedAt?' · 행동 '+fmt(r.failedAt):'')+'</p>':'<p>원본 최종 대원의 수치·이력 동일 조건부 재생. 캠페인 시간 및 임무 완결은 미증명.</p>')+'<h4>초기 공급 순서</h4><ol data-codex-actions>'+p.schedule.map(s=>'<li>'+esc(kind[s.type]||s.type)+' · '+label(s.id)+' · '+fmt(s.start??s.at)+' → '+fmt(s.end??s.at)+'시간'+(s.type==='DISMISS_SCIENTISTS'?' · '+fmt(s.count)+'명':s.type==='RESEARCH'?' · '+fmt(s.assigned)+'명 / '+fmt(s.days)+'일':s.type==='BUILD_FACILITY'?' · ('+fmt(s.x)+', '+fmt(s.y)+') / '+fmt(s.cost)+'달러':s.type==='MANUFACTURE_ANOMALY'?' · 제조 공간 '+fmt(s.space)+' / '+fmt(s.capacity):s.type==='MONTHLY_EVENT'?' · 발동 월 '+fmt(s.dispatchMonth):s.type==='EVENT_DELIVERY'?' · '+quantities(s.rewards):'')+'</li>').join('')+'</ol><details><summary>공급 출처와 재생 대응 ('+fmt(p.provenance.length)+'건)</summary><ol>'+p.provenance.map(a=>'<li>행동 '+fmt(a.step)+' · '+esc(a.source.kind)+' · '+label(a.source.event)+' · '+quantities(a.items)+(a.functions.length?' · '+a.functions.map(esc).join(', '):'')+(a.funds?' · '+fmt(a.funds)+'달러 (조건부 잔액 대응)':'')+'</li>').join('')+'</ol></details><details><summary>원본 후속 이력의 중복 생략 ('+fmt(r.removed?.length||0)+'건)</summary><ol>'+(r.removed||[]).map(a=>'<li>행동 '+fmt(a.at)+' · '+esc(a.reason)+' · '+label(a.id)+(a.items?' · '+quantities(a.items):'')+(a.funds?' · '+fmt(a.funds)+'달러':'')+'</li>').join('')+'</ol></details>'+(f?'<h4>유한자금 장부</h4><p>시작 '+fmt(f.openingCash)+'달러 · 최소 '+fmt(f.minimumCash)+'달러 · 종료 '+fmt(f.closingCash)+'달러 · 제조 판매 '+fmt(f.sales)+'달러 · 외부 추가 지급 0 (조건부 시작 접두부). 전체 후속 이력의 경제 증명은 아님.</p><div class="table-wrap"><table><thead><tr><th>월</th><th>고정 지원금</th><th>유지비</th><th>잔액</th></tr></thead><tbody>'+f.monthly.map(m=>'<tr><td>'+fmt(m.month)+'</td><td>'+fmt(m.funding)+'</td><td>'+fmt(m.total)+'</td><td>'+fmt(m.cash)+'</td></tr>').join('')+'</tbody></table></div><details data-codex-cash><summary>현금 거래 '+fmt(f.cashLedger.length)+'건</summary><div data-codex-cash-rows></div><button type="button" data-codex-cash-more>다음 100개 보기</button></details>':'');
        if(f){const d=host.querySelector('[data-codex-cash]'),box=host.querySelector('[data-codex-cash-rows]'),more=host.querySelector('[data-codex-cash-more]');let pos=0;
          const next=()=>{const part=f.cashLedger.slice(pos,pos+100),ol=document.createElement('ol');ol.start=pos+1;ol.innerHTML=part.map(x=>'<li>'+fmt(x.hour)+'시간 · '+esc(x.reason)+' · '+label(x.id)+' · '+fmt(x.amount)+'달러 · 잔액 '+fmt(x.cash)+'</li>').join('');box.append(ol);pos+=part.length;more.hidden=pos>=f.cashLedger.length;};d.addEventListener('toggle',()=>{if(d.open&&!pos)next();});more.addEventListener('click',next);
        }return;
      }
      const calendarHash=el?.dataset?.researchCalendarDetail;
      if(calendarHash&&el.open){
        const r=calendarByHash.get(calendarHash),host=el.querySelector('[data-research-calendar-body]');
        if(!r||!host||host.dataset.loaded)return;host.dataset.loaded='1';
        const label=id=>esc(name(id)||id||''),status=calendarStatus(r);
        host.innerHTML='<p>'+status+' · '+fmt(r.finishedActions)+'/'+fmt(r.totalActions)+' 행동 · 연구 '+fmt(r.researchDays)+'일 · 명목 '+fmt(r.nominalWork)+' / 지정 추첨 '+fmt(r.actualWork)+' 연구원일 · 계산 자금 부족 '+fmt(r.additionalCapitalGap)+'달러 · 표본/시설 의무 '+fmt(r.unresolved.length)+'건 · 기존 표본 의무에 연결된 연구 '+fmt(r.labGateUnresolved.length)+'건 · 이벤트 조건 충돌 '+fmt(r.incompatibleEvents)+'건.</p>'+(r.blocked?'<p>중단: '+esc(r.blocked.reason)+' · 행동 '+fmt(r.blocked.at)+'</p>':'<p>기존 논리 이력 끝까지 계산 (전체 캠페인 완결 아님).</p>')+'<h4>연구 달력 / 조달 행동 ('+fmt(r.calendar.length)+'건)</h4><div data-calendar-actions></div><button type="button" data-calendar-more>다음 100개 보기</button><details><summary>표본·기지 기능 확보 후보 '+fmt(r.allocations.length)+'건</summary><ol>'+r.allocations.map(a=>'<li>행동 '+fmt(a.at)+' · '+label(a.id)+' × '+fmt(a.qty)+' · '+esc(a.source)+'</li>').join('')+'</ol></details><details><summary>미해결 표본 및 기능 '+fmt(r.unresolved.length)+'건</summary><ol>'+r.unresolved.map(a=>'<li>행동 '+fmt(a.at)+' · '+label(a.id)+' × '+fmt(a.qty)+' · '+esc(a.kind)+'</li>').join('')+'</ol></details><details><summary>이벤트 시점·조건 충돌 '+fmt(r.incompatibleEvents)+'건</summary><ol>'+r.eventGates.map(e=>'<li>'+label(e.event)+' · 원래 '+fmt(e.originalMonth)+'월 → 계산 '+fmt(e.scheduledMonth)+'월 · '+esc(e.kind)+' · '+(e.blocked||[]).map(esc).join(' / ')+(e.unknown?.length?' · 미확인 '+e.unknown.map(esc).join(' / '):'')+'</li>').join('')+'</ol></details><details><summary>월별 장부</summary><div class="table-wrap"><table><thead><tr><th>월</th><th>연구원</th><th>기술자</th><th>유지비</th><th>잔액</th></tr></thead><tbody>'+r.monthly.map(m=>'<tr><td>'+fmt(m.month)+'</td><td>'+fmt(m.scientists)+'</td><td>'+fmt(m.engineers)+'</td><td>'+fmt(m.total)+'</td><td>'+fmt(m.cash)+'</td></tr>').join('')+'</tbody></table></div></details>';
        let pos=0;const box=host.querySelector('[data-calendar-actions]'),more=host.querySelector('[data-calendar-more]');
        const next=()=>{const chunk=r.calendar.slice(pos,pos+100),list=document.createElement('ol');list.start=pos+1;list.innerHTML=chunk.map(a=>'<li>행동 '+fmt(a.at)+' · '+esc(a.type)+' · '+label(a.id)+' · '+fmt(a.start)+'→'+fmt(a.end)+'시간'+(a.days?' · '+fmt(a.days)+'일 / '+fmt(a.assigned)+'명':'')+(a.qty?' × '+fmt(a.qty):a.batches?' × '+fmt(a.batches)+'회':'')+(a.source?.length?' · '+a.source.map(esc).join(', '):'')+'</li>').join('');box.append(list);pos+=chunk.length;more.hidden=pos>=r.calendar.length;};
        more.addEventListener('click',next);next();return;
      }
      const earlyHash=el?.dataset?.earlyEconomicDetail;
      if(earlyHash&&el.open){
        const r=earlyByHash.get(earlyHash),host=el.querySelector('[data-early-economic-body]');
        if(!r||!host||host.dataset.loaded)return;
        host.dataset.loaded='1';
        const capacity=r.researchCapacity,blocked=r.blocked;
        host.innerHTML='<p>최저 잔액 '+fmt(r.minimumCash)+'달러 · 판매 매출 '+fmt(r.sales)+'달러 · 육성 직접 지출 '+fmt(r.careerCashPaid)+'달러 · 원본 시작 물품 배정 후보 '+fmt(r.initialStockUnitsAllocated)+'개 · 기지 기능 요청 대응 '+fmt(r.baseFunctionRequestsCovered)+'회 · 미해결 자원 '+fmt(r.unresolvedResources.length)+'건.</p>'+(blocked?'<p>중단: '+esc(blocked.kind)+' · 행동 '+fmt(blocked.at)+' · 필요 '+fmt(blocked.required)+' / 잔액 '+fmt(blocked.cash)+'</p>':'<p>기존 논리적 연구 이력 끝까지 자금조건 통과. 실제 연구 시간·자원 및 캠페인 생존은 미증명.</p>')+'<p>연구 소요량 원본 명목 '+fmt(capacity.nominalScientistDays)+' 연구원일 · 최소 추첨 '+fmt(capacity.minScientistDays)+' · 연구원 '+fmt(capacity.initialScientists)+'명 · 연구실 '+fmt(capacity.labSlots)+'석 · 마지막 월 경과 이후 미배정 연구 '+fmt(capacity.trailingWork.nominal)+' 연구원일 (실제 연구 달력 아님).</p><h4>월별 장부</h4><div class="table-wrap"><table><thead><tr><th>월</th><th>기술자</th><th>농장</th><th>제조</th><th>국가 지원금</th><th>유지비</th><th>잔액</th></tr></thead><tbody>'+r.windows.map(m=>'<tr><td>'+fmt(m.month)+'</td><td>'+fmt(m.engineers)+'</td><td>'+fmt(m.farms)+'</td><td>'+m.manufacture.map(p=>esc(name(p.recipe)||p.recipe)+' '+fmt(p.batches)+'회').join(' · ')+'</td><td>'+fmt(m.monthlyFunding)+'</td><td>'+fmt(m.maintenance.total)+'</td><td>'+fmt(m.closingCash)+'</td></tr>').join('')+'</tbody></table></div><details><summary>원본 시작 재고·기지 기능 대응 ('+fmt(r.allocation.length)+'건)</summary><ol>'+r.allocation.map(a=>'<li>행동 '+fmt(a.at)+' · '+esc(a.asset?assetLabel(a.asset):a.function)+' '+(a.quantity?'× '+fmt(a.quantity):'')+'</li>').join('')+'</ol></details><details><summary>미해결 자원 의무 ('+fmt(r.unresolvedResources.length)+'건)</summary><ol>'+r.unresolvedResources.map(a=>'<li>행동 '+fmt(a.at)+' · '+esc(assetLabel(a.id))+(a.quantity?' × '+fmt(a.quantity):'')+'</li>').join('')+'</ol></details><h4>현금 거래 ('+fmt(r.cashLedger.length)+'건)</h4><div data-early-transactions></div><button type="button" data-early-more>다음 100개 보기</button>';
        let pos=0;const box=host.querySelector('[data-early-transactions]'),more=host.querySelector('[data-early-more]');
        const next=()=>{const chunk=r.cashLedger.slice(pos,pos+100),list=document.createElement('ol');list.start=pos+1;list.innerHTML=chunk.map(e=>'<li>'+esc(e.date)+' · '+esc(e.reason)+' · '+(e.amount>0?'+':'')+fmt(e.amount)+'달러 · 잔액 '+fmt(e.cash)+'달러</li>').join('');box.append(list);pos+=chunk.length;more.hidden=pos>=r.cashLedger.length;};
        more.addEventListener('click',next);next();return;
      }
      const hash=el?.dataset?.economicDetail;
      if(!hash||!el.open)return;
      const r=economicByHash.get(hash),host=el.querySelector('[data-economic-body]');
      if(!r||!host||host.dataset.loaded)return;
      host.dataset.loaded='1';
      const b=r.budget,layout=Array.from({length:6},()=>Array(6).fill(''));
      for(const f of r.layout)for(let y=f.y;y<f.y+f.sizeY;y++)for(let x=f.x;x<f.x+f.sizeX;x++)layout[y][x]=f.id;
      const f=r.financing;
      const financingHtml=f?'<p data-financing-summary>유한자금 '+fmt(r.scenario.funding.seed)+'달러 · 외부 자금 추가 지급 0 · 최저 잔액 '+fmt(r.minimumActualBalance)+'달러 · 목표 준비금 '+fmt(f.reserve)+'달러 · 실제 준비금 '+fmt(f.reserveReached)+'달러 · 준비기간 '+fmt(Math.ceil(f.fundingHours/24))+'일 · 판매 생산 '+fmt(f.cycles)+'회 · 월수입 대기 '+fmt(f.waitMonths)+'회. 목표 준비금은 V49 조달 지출을 기준으로 정한 보수적 값이며 최적값은 아닙니다.</p><details data-cash-ledger><summary>실제 현금 장부 ('+fmt(r.cashLedger.length)+'건)</summary><div data-cash-ledger-rows></div><button type="button" data-cash-ledger-more>다음 100개 보기</button></details>':'';
      host.innerHTML=financingHtml+'<p>시작 자본 '+fmt(b.requiredCapital)+'달러 · 지출 '+fmt(b.expenses)+' · 순월간 지급/판매 수입 '+fmt(b.income)+' · 시설 순수입 '+fmt(b.netFacilities)+' · 판매 매출 '+fmt(b.sales)+' · 최대 저장공간 '+b.peakStores.toFixed(2)+' · 최대 동일 유형 포로 '+fmt(b.peakCaptives)+'</p><h4>6×6 배치 후보 (엔진 배치 검증 아님)</h4><div class="table-wrap"><table><tbody>'+layout.map(row=>'<tr>'+row.map(id=>'<td>'+esc(id?(name(id)||id):'빈 칸')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><h4>월별 장부</h4><div class="table-wrap"><table><thead><tr><th>월</th><th>시설 유지비</th><th>기술자 급여</th><th>재고/기체 유지비</th><th>잔액</th></tr></thead><tbody>'+r.monthly.map(m=>'<tr><td>'+esc(m.date.slice(0,7))+'</td><td>'+fmt(m.facilities)+'</td><td>'+fmt(m.engineers)+'</td><td>'+fmt(m.inventoryAndCraft)+'</td><td>'+fmt(b.requiredCapital+m.balance)+'</td></tr>').join('')+'</tbody></table></div><h4>시간순 행동 ('+fmt(r.events.length)+'개)</h4><div data-economic-events></div><button type="button" data-economic-more>다음 100개 보기</button>';
      let offset=0;const box=host.querySelector('[data-economic-events]'),button=host.querySelector('[data-economic-more]');
      const next=()=>{const chunk=r.events.slice(offset,offset+100);const list=document.createElement('ol');list.start=offset+1;list.innerHTML=chunk.map(e=>'<li>'+esc(e.date)+' · '+esc(e.type)+' · '+esc(e.asset?assetLabel(e.asset):name(e.recipe||e.id)||e.recipe||e.id||'')+(e.quantity||e.batches||e.count?' × '+fmt(e.quantity||e.batches||e.count):'')+' · 잔액 '+fmt(b.requiredCapital+e.balance)+'</li>').join('');box.append(list);offset+=chunk.length;button.hidden=offset>=r.events.length;};button.addEventListener('click',next);next();
      if(f){
       const cashDetails=host.querySelector('[data-cash-ledger]'),cashBox=host.querySelector('[data-cash-ledger-rows]'),cashMore=host.querySelector('[data-cash-ledger-more]');
       let pos=0;
       const nextCash=()=>{const chunk=r.cashLedger.slice(pos,pos+100),list=document.createElement('ol');list.start=pos+1;list.innerHTML=chunk.map(e=>'<li>'+esc(e.date)+' · '+esc(e.reason)+' · '+(e.delta>0?'+':'')+fmt(e.delta)+'달러 · 잔액 '+fmt(e.balance)+'달러</li>').join('');cashBox.append(list);pos+=chunk.length;cashMore.hidden=pos>=r.cashLedger.length;};
       cashDetails.addEventListener('toggle',()=>{if(cashDetails.open&&pos===0)nextCash();});cashMore.addEventListener('click',nextCash);
      }
    },true);
  }
 return true;
}
