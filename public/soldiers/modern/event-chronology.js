// Research-event chronology from X-Piratez 2.1 / OXCE 8.7.1.
// No random outcomes are inferred. "conditional" is not a proof of reachability.
// Works in Node tests and in the static Soldiers DB, without save data embedded.
const arr=x=>Array.isArray(x)?x:[];
const present=(collection,id)=>{
  if(collection===undefined||collection===null)return null;
  if(collection instanceof Set)return collection.has(id);
  if(collection instanceof Map)return Number(collection.get(id)||0)>0;
  if(Array.isArray(collection))return collection.includes(id);
  const n=collection[id];
  return typeof n==="boolean"?n:n===undefined?false:Number(n)>0;
};
const number=x=>x===null||x===undefined||x===""?null:Number.isFinite(Number(x))?Number(x):null;
const asSet=x=>new Set(x instanceof Set?x:x instanceof Map?[...x.keys()]:Array.isArray(x)?x:Object.entries(x||{}).filter(([,v])=>v).map(([k])=>k));
// An event may choose a previously discovered topic if its current
// getOneFree pool is nonempty (GeoscapeEventState.cpp). Disabled direct
// topics remain conservatively non-executable in this witness model.
export function eventResearchEligibility(state,id,rules={}){
 const rule=rules[id],repeated=present(state.researched,id)===true;
 if(!rule)return {eligible:false,repeated,reason:'연구 원본 규칙 없음: '+id};
 if(present(state.disabled,id)===true)return {eligible:false,repeated,reason:'현재 폐쇄된 연구: '+id};
 if(repeated&&!availableFreeResearch(rule,state).length)return {eligible:false,repeated,reason:'이미 발견됨 · 현재 유효한 무료 지급 없음: '+id};
 return {eligible:true,repeated,reason:null};
}
// Event item and facility checks are global, not the selected base stores.
// Unknown other-base/craft stock must not become a false negative.
export function eventTriggerState(state){
 const triggerItems=state.otherItems==null?null:{...state.otherItems};
 if(triggerItems)for(const [id,count] of Object.entries(state.items||{}))
  triggerItems[id]=(Number(triggerItems[id])||0)+Number(count||0);
 return {...state,triggerItems,triggerFacilities:state.globalFacilities??null};
}
// Permanent conflict for future occurrence planning. A previously generated
// prerequisite is satisfied, while an unchosen alternative start is impossible.
export function incompatibleStartEvent(state,event){
 const id=String(event||'');
 const prefix=id.startsWith('STR_START_COUNTRY_')?'STR_START_COUNTRY_':id.startsWith('STR_START_LOCATION_')?'STR_START_LOCATION_':null;
 if(!prefix||state?.generatedEvents==null||present(state.generatedEvents,id)===true)return false;
 const keys=state.generatedEvents instanceof Map||state.generatedEvents instanceof Set?[...state.generatedEvents.keys()]:Array.isArray(state.generatedEvents)?state.generatedEvents:Object.keys(state.generatedEvents);
 return keys.some(k=>typeof k==='string'&&k.startsWith(prefix)&&k!==id&&present(state.generatedEvents,k)===true);
}
export function incompatibleEventStart(state,script,event=script?.eventId||script?.event){
 return incompatibleStartEvent(state,event)||script?.mode==='oneTimeSequential'&&arr(script.oneTimeEarlier).some(id=>incompatibleStartEvent(state,id));
}
export function eventScriptVerdict(script,state={},options={}){
  const mode=options.mode||"future";
  const blocked=[],pending=[],unknown=[];
  const completed=asSet(state.researched),disabled=asSet(state.disabled);
  const month=number(state.month);
  const fm=number(script.firstMonth)??0,lm=number(script.lastMonth);
  if(number(script.executionOdds)===0)blocked.push("이벤트 스크립트 실행 확률 0");
  if(month!==null&&lm!==null&&lm>=0&&month>lm)blocked.push("이벤트 종료: "+lm+"개월, 현재 "+month+"개월");
  // A campaign selects ONE starting country and ONE starting location. The
  // event source index can contain every alternative; combining two of the
  // same category into one witness would invent a starting configuration.
  // Country and location are independent categories, not a single lock.
  const startEvent=String(script.eventId||script.event||'');
  const startKind=startEvent.startsWith('STR_START_COUNTRY_')?'STR_START_COUNTRY_':
    startEvent.startsWith('STR_START_LOCATION_')?'STR_START_LOCATION_':null;
  if(startKind){
    if(state.generatedEvents===undefined||state.generatedEvents===null)
      unknown.push('게임 시작 선택 이력 미확인: '+startKind);
    else{
      const selected=Object.keys(state.generatedEvents).filter(id=>
        id.startsWith(startKind)&&Number(state.generatedEvents[id])>0);
      if(selected.length)blocked.push('게임 시작 '+(startKind.includes('COUNTRY')?'국가는':'지역은')+
        ' 하나만 선택 가능: 기존 '+selected.join(', ')+', 신규 '+startEvent);
    }
  }
  if(month===null)unknown.push("현재 게임 경과 월수 미제공");
  else if(month<fm){
    if(mode==="current")blocked.push("이벤트 시작 전: "+fm+"개월");
    else pending.push("이벤트 시작 월 "+fm+"개월까지 진행 필요");
  }
  for(const id of arr(script.researchPositive)){
    if(!completed.has(id)||disabled.has(id)){
      if(mode==="current")blocked.push("필수 연구 미완료: "+id);
      else{
        const reenablers=arr(options.reenablers?.[id]);
        if(disabled.has(id)&&options.reenablers&&reenablers.length===0)
          blocked.push("필수 연구가 영구 비활성화됨: "+id);
        else pending.push("필수 연구 완료 필요: "+id);
      }
    }
  }
  for(const id of arr(script.researchNegative))if(completed.has(id)&&!disabled.has(id)){
    if(mode==="current")blocked.push("금지 연구 완료 상태: "+id);
    else if(options.nonDisableable?.has?.(id))blocked.push("금지 연구를 제거할 경로 없음: "+id);
    else pending.push("금지 연구가 미래에 비활성화되어야 함: "+id);
  }
  for(const [positive,negative,collection,label]of [
    // OXCE isItemObtained scans all bases and craft stores; this is not
    // necessarily the active base inventory used for research/manufacture.
    [script.itemPositive,script.itemNegative,Object.hasOwn(state,"triggerItems")?state.triggerItems:state.items,"아이템"],
    [script.facilityPositive,script.facilityNegative,Object.hasOwn(state,"triggerFacilities")?state.triggerFacilities:state.facilities,"시설"],
    [script.soldierTypePositive,script.soldierTypeNegative,state.soldierTypes,"병종"],
    [script.regionPositive,script.regionNegative,state.regions,"기지 지역"],
    [script.countryPositive,script.countryNegative,state.countries,"기지 국가"],
    [script.pactPositive,script.pactNegative,state.pacts,"협정 국가"]
  ]){
    for(const id of arr(positive)){
      const value=present(collection,id);
      if(value===null)unknown.push(label+" 보유 상태 미확인: "+id);
      else if(!value){
        if(mode==="current")blocked.push(label+" 필요: "+id);
        else pending.push(label+" 확보 필요: "+id);
      }
    }
    for(const id of arr(negative)){
      const value=present(collection,id);
      if(value===null)unknown.push(label+" 부재 상태 미확인: "+id);
      else if(value){
        if(mode==="current")blocked.push(label+" 보유 금지: "+id);
        else pending.push(label+" 제거 필요: "+id);
      }
    }
  }
  const o=script.otherConditions||{};
  for(const [field,min,max,label]of [
    ["funds","minFunds","maxFunds","자금"],
    ["score","minScore","maxScore","평가 점수"],
    ["difficulty","minDifficulty","maxDifficulty","난이도"]
  ]){
    // Engine doesn't apply monthly score/funds requirements during month 0.
    if(month===0&&(field==="funds"||field==="score"))continue;
    if(o[min]===undefined&&o[max]===undefined)continue;
    const n=number(state[field]);
    if(n===null){unknown.push(label+" 미확인");continue;}
    if(o[min]!==undefined&&n<Number(o[min])){
      if(mode==="current"||field==="difficulty")blocked.push(label+" 최소 조건 미달");
      else pending.push(label+" 최소 "+o[min]+" 필요");
    }
    if(o[max]!==undefined&&n>Number(o[max])){
      if(mode==="current"||field==="difficulty")blocked.push(label+" 상한 조건 초과");
      else pending.push(label+" 상한 "+o[max]+" 조건 필요");
    }
  }
  if(o.counterMin!==undefined||o.counterMax!==undefined){
    const key=o.missionVarName||o.missionMarkerName;
    if(!key)unknown.push("이벤트 카운터 추적 기준 미확인");
    else{
      const n=number(state.counters?.[key]);
      if(n===null)unknown.push("미션·마커 카운터 미확인: "+key);
      else{
        if(o.counterMin!==undefined&&n<Number(o.counterMin))pending.push("미션 카운터 "+key+" ≥ "+o.counterMin);
        if(o.counterMax!==undefined&&Number(o.counterMax)>=0&&n>Number(o.counterMax))
          blocked.push("미션 카운터 "+key+" 상한 초과");
      }
    }
  }
  let selectedWeight=null,totalWeight=null;
  if(script.mode==="weighted"){
    const buckets=arr(script.monthWeights).sort((a,b)=>Number(a.month)-Number(b.month));
    if(!buckets.length)blocked.push("월별 이벤트 가중치 기록 없음");
    else if(month===null)unknown.push("현재 월수 없어서 적용 가중치 선택 불가");
    else{
      const selected=buckets.filter(x=>Number(x.month)<=month).at(-1);
      if(!selected){
        if(mode==="current")blocked.push("현재 월에 적용할 이벤트 가중치표 없음");
        else pending.push("첫 이벤트 가중치표 시작 전");
      }else{
        selectedWeight=number(selected.weight)||0;
        totalWeight=number(selected.totalWeight)||0;
        if(selectedWeight<=0){
          const later=buckets.some(x=>Number(x.month)>month&&Number(x.weight)>0&&
            (lm===null||lm<0||Number(x.month)<=lm));
          if(mode==="current"||!later)blocked.push("해당 월의 보상 가중치 0");
          else pending.push("이벤트 보상 가중치가 생기는 미래 월 필요");
        }
      }
    }
  }
  const used=present(state.generatedEvents,script.eventId||script.event);
  if(script.mode==="oneTimeSequential"||script.mode==="oneTimeRandom"){
    if(used===true)blocked.push("이미 발생한 일회성 이벤트");
    if(used===null)unknown.push("일회성 이벤트 발생 이력 미확인");
  }
  if(script.mode==="oneTimeSequential"){
    for(const previous of arr(script.oneTimeEarlier)){
      const was=present(state.generatedEvents,previous);
      if(was===false){
        if(mode==="current")blocked.push("선행 일회성 이벤트 미발생: "+previous);
        else pending.push("선행 일회성 이벤트 필요: "+previous);
      }else if(was===null)unknown.push("선행 일회성 이벤트 이력 미확인: "+previous);
    }
  }
  if(script.mode==="oneTimeRandom"&&!number(script.oneTimeWeight))
    blocked.push("일회성 무작위 이벤트 가중치 0");
  if((number(script.executionOdds)??100)<100)
    pending.push("실행 확률 "+script.executionOdds+"%의 무작위 통과 필요");
  if(script.mode==="oneTimeRandom")pending.push("일회성 이벤트 추첨에서 선택되어야 함");
  if(script.mode==="weighted"&&(totalWeight??0)>(selectedWeight??0)&&selectedWeight!==null)
    pending.push("월간 이벤트 가중치 추첨에서 선택되어야 함");
  const kind=blocked.length?"blocked":pending.length||unknown.length?"conditional":"eligible";
  return {kind,blocked,pending,unknown,month,weight:selectedWeight,totalWeight,
    eligibleIfConditionsMet:kind!=="blocked"};
}
export function evaluateEventResearch(id,events=[],state={},options={}){
  const disabled=asSet(state.disabled),completed=asSet(state.researched);
  if(disabled.has(id))return {kind:"blocked",blocked:["이 연구는 비활성화 상태이므로 이벤트 직접 지급도 거부됨: "+id],candidates:[]};
  const candidates=events.map(event=>{
    const eventScripts=arr(event.scripts);
    const routes=eventScripts.map(script=>eventScriptVerdict({...script,eventId:event.event},state,options));
    const pool=arr(event.researchList);
    const choices=pool.length?pool: null;
    return {event:event.event,resultMode:event.resultMode,choiceCount:event.choiceCount,
      routes,blocked:routes.length>0&&routes.every(r=>r.kind==="blocked"),
      choiceIsRandom:event.choiceCount>1,
      alreadyCompleted:completed.has(id),knownCandidatePool:choices};
  });
  if(!candidates.length)return {kind:"unknown",blocked:[],candidates:[],reason:"연구 지급 이벤트 출처 없음"};
  if(candidates.every(x=>x.blocked))return {kind:"blocked",blocked:["확인된 이벤트 스크립트는 모두 해당 상태에서 차단"],candidates};
  return {kind:"conditional",blocked:[],candidates,
    reason:"이벤트 발생·추첨·연구 직접 지급 조건을 모두 검증해야 함"};
}
// One eligibility model for lab candidates, completion replay and zero queues.
// Reference: OXCE SavedGame::getAvailableResearchProjects,
// hasUndiscoveredGetOneFree and hasUndiscoveredProtectedUnlock, plus
// NewResearchListState::fillProjectList (MeridianOXC/OpenXcom oxce-plus).
// Keep discovered and disabled distinct: a queued topic can be discovered
// after it was disabled. The target's disabled status still blocks entry.
// SavedGame::selectGetOneFree appends one ticket per eligible vector entry.
// Mod::getResearch(vector) preserves duplicates. Keep direct entries first,
// then protected groups in extracted source order; never sort by ID.
export function freeResearchTickets(rule,state,{availableOnly=true}={}){
 const completed=state.researched instanceof Set?state.researched:asSet(state.researched);
 const disabled=state.disabled instanceof Set?state.disabled:asSet(state.disabled);
 const tickets=arr(rule?.getOneFree).map(id=>({id,guard:null}));
 for(const [guard,ids] of Object.entries(rule?.getOneFreeProtected||{}))
  if(!availableOnly||completed.has(guard))for(const id of arr(ids))tickets.push({id,guard});
 return tickets.filter(t=>!completed.has(t.id)&&!disabled.has(t.id));
}
export function availableFreeResearch(rule,state,options={}){
 return [...new Set(freeResearchTickets(rule,state,options).map(t=>t.id))];
}
// A single decision model for the replay, forward UI and target-route search.
// Legacy tokens lack exact provenance. Preserve their choices without
// pretending to know which protected groups generated the tickets.
export function pendingFreeOutcomes(token,state){
 if(!token)return [];
 const completed=asSet(state.researched),disabled=asSet(state.disabled);
 const recorded=Array.isArray(token.tickets);
 const tickets=(recorded?token.tickets:arr(token.choices).map(id=>({id,guard:null})))
  .filter(t=>!completed.has(t.id)&&!disabled.has(t.id));
 if(!tickets.length)return [];
 const groups=new Map();
 for(const t of tickets){if(!groups.has(t.id))groups.set(t.id,[]);groups.get(t.id).push(t);}
 const ids=token.sequential?[tickets[0].id]:[...groups.keys()];
 return ids.map(id=>{
  const entries=groups.get(id),selected=token.sequential?[tickets[0]]:entries;
  return {id,ticketCount:entries.length,totalTickets:tickets.length,probability:token.sequential?1:entries.length/tickets.length,
   conditional:!token.sequential&&groups.size>1,sequential:!!token.sequential,
   provenanceKnown:recorded,direct:recorded&&selected.some(t=>t.guard===null),
   guards:recorded?[...new Set(selected.map(t=>t.guard).filter(Boolean))]:[]};
 });
}
export function remainingProtectedUnlocks(rule,rules,state){
 const completed=state.researched instanceof Set?state.researched:asSet(state.researched);
 const disabled=state.disabled instanceof Set?state.disabled:asSet(state.disabled);
 return arr(rule?.unlocks).filter(id=>arr(rules[id]?.requires).length&&!completed.has(id)&&!disabled.has(id));
}
export function researchAvailability(state,id,rules={},options={}){
 const rule=rules[id],completed=state.researched instanceof Set?state.researched:asSet(state.researched);
 const disabled=state.disabled instanceof Set?state.disabled:asSet(state.disabled);
 const reasons=[],items={},functions=[];
 if(!rule)return {reasons:["연구 규칙 누락: "+id],items,functions,sources:[],free:[],protectedUnlocks:[],repeated:false};
 const repeated=completed.has(id),free=availableFreeResearch(rule,state),protectedUnlocks=remainingProtectedUnlocks(rule,rules,state);
 const sourceIds=options.unlockSources||Object.entries(rules).filter(([,r])=>arr(r.unlocks).includes(id)).map(([src])=>src);
 const sources=sourceIds.filter(src=>completed.has(src)),bypass=options.unlocked===true||sources.length>0;
 if(disabled.has(id))reasons.push("비활성 연구에 대한 직접 지급·연구는 엔진에서 거부: "+id);
 if(options.mode==="lab"&&arr(rule.requires).length)reasons.push("requires 연구는 연구 목록에서 직접 선택 불가: "+id);
 if(!bypass)for(const dep of arr(rule.dependencies))if(!completed.has(dep))reasons.push("필수 dependencies 미완료: "+dep);
 if(options.mode!=="lab"){
  for(const req of arr(rule.requires))if(!completed.has(req))reasons.push("보호 조건 "+req);
  if(arr(rule.requires).length&&!arr(rules[options.from]?.unlocks).includes(id))reasons.push("직전 완료 연구의 직접 unlocks에 없음");
 }
 if(repeated&&!free.length&&!protectedUnlocks.length&&!(options.allowRuleRepeatable&&rule.repeatable))
  reasons.push("이미 완료된 연구의 신규 보상·반복 연구 조건 없음: "+id);
 if(options.checkOngoing!==false&&present(state.activeResearch,id)===true)reasons.push("현재 기지에서 진행 중인 연구");
 if(rule.needItem&&present(state.items,rule.neededItem||id)!==true)items[rule.neededItem||id]=1;
 for(const f of arr(rule.requiresBaseFunc))if(present(state.baseFunctions,f)!==true)functions.push(f);
 const eligibility={kind:options.mode==='auto'?'auto':'lab',dependencies:arr(rule.dependencies),
  dependenciesMet:arr(rule.dependencies).every(d=>completed.has(d)),unlockSources:sources,
  requires:arr(rule.requires),...(options.mode==='auto'?{trigger:options.from}:{}),
  ...(options.unlocked===true?{externalUnlock:true}:{})};
 return {reasons,items,functions,sources,free,protectedUnlocks,repeated,bypass,eligibility};
}

export function researchStep(state,id,rules={},options={}){
  // An explicit *executed* research or event grant; never auto-choose RNG.
  const rule=rules[id];
  const completed=asSet(state.researched),disabled=asSet(state.disabled);
  const reason=[];
  if(!rule)return {kind:"unknown",reason:["연구 규칙 누락: "+id],state};
  if(disabled.has(id))return {kind:"blocked",reason:["비활성 연구에 대한 직접 지급·연구는 엔진에서 거부: "+id],state};
  const method=options.method||"research";let eligibility=null;
  const candidates=()=>availableFreeResearch(rule,{researched:completed,disabled});
  if(method==="research"){
    // Cost-zero rules often represent auto-processed or event-only flags.
    // Do not manufacture a manual research action without direct evidence
    // that the project is selectable in the laboratory.
    if(rule.cost===0&&!options.labAvailabilityObserved)
      return {kind:"conditional",reason:["비용 0인 자동·이벤트 연구의 연구실 직접 선택 가능성 미확인: "+id],state};
    const gate=researchAvailability(state,id,rules,{mode:"lab",checkOngoing:false,unlocked:options.unlocked,allowRuleRepeatable:true});
    eligibility=gate.eligibility;
    reason.push(...gate.reasons);
    for(const item of Object.keys(gate.items))reason.push("필수 실물 미확인: "+item);
    for(const f of gate.functions)reason.push("필수 기지 기능 미확인: "+f);
  }else if(method!=="event"&&method!=="free")reason.push("지원되지 않은 연구 출처: "+method);
  if(reason.length)return {kind:"blocked",reason,state};
  if(completed.has(id)){
    if(method==="research"&&!options.repeatableProof&&!options.labAvailabilityObserved)
      return {kind:"conditional",reason:["완료된 연구의 재실행 가능성은 실제 연구실 표시 또는 반복 연구 증거가 필요: "+id],state};
    if(method!=="research"&&!(options.resolveBaseFree===true&&options.repeatableProof===true)&&options.directFinish!==true)return {kind:"conditional",
      reason:["이미 완료된 연구의 이벤트/보상 반복 실행 근거 미증명: "+id],state};
    for(const enable of arr(rule.reenables))disabled.delete(enable);
    return {kind:"applied",reason:[],repeatRun:true,
      state:{...state,researched:completed,disabled},
      eligibility,randomFreeCandidates:candidates(),unlocked:arr(rule.unlocks)};
  }
  // OXCE addFinishedResearch does not mark a repeatable source discovered.
  if(!rule.repeatable)completed.add(id);
  for(const drop of arr(rule.disables)){
    completed.delete(drop);
    disabled.add(drop);
  }
  for(const enable of arr(rule.reenables))disabled.delete(enable);
  return {kind:"applied",reason:[],nonDiscoveringRun:rule.repeatable===true,state:{...state,researched:completed,disabled},
    eligibility,randomFreeCandidates:candidates(),
    unlocked:arr(rule.unlocks)};
}
export function replayResearchSequence(steps,start,rules={}){
  let state={...start,researched:asSet(start.researched),disabled:asSet(start.disabled)};
  const trail=[];
  for(const raw of steps){
    const step=typeof raw==="string"?{id:raw,method:"research"}:raw;
    const result=researchStep(state,step.id,rules,step);
    trail.push({id:step.id,method:step.method||"research",kind:result.kind,reason:result.reason});
    if(result.kind!=="applied")
      return {kind:result.kind==="blocked"?"blocked":"conditional",trail,state,
        reason:result.reason};
    state=result.state;
  }
  return {kind:"applied",trail,state};
}


// Conservative pruning of *indexed* routes in an already replayed campaign.
// A missing index alone is not a proof of impossibility. A nonphysical
// lookup/free/event flag must not introduce an imaginary lab route.
// For a capture-only supply, require explicit complete route rows and a
// closed positive research gate in every row; retain unknown/other supplies.
export function createIndexedCampaignClosure(data,methods,{difficultyImpossible=()=>false,hasReceipt=()=>false,onDifficultyExcluded=()=>{}}={}){
 const rules=data.researchRules||{},reenablers=new Set(Object.values(rules).flatMap(r=>arr(r.reenables)));
 const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
 const held=(w,id)=>Number(w.items?.[id]||0)>0||Number(w.otherItems?.[id]||0)>0;
 const memo=new Set(),excludedResearch=new Set(),excludedStock=new Set();
 const stockClosed=(w,id,trail=new Set())=>{
  const key='stock:'+id;
  if(held(w,id)||hasReceipt(id)||trail.has(key))return false;
  if(memo.has(key))return true;
  const s=data.itemSupply?.[id],loot=s?.mapLoot,sources=arr(loot?.sources);
  if(!s?.exists||s.legacyPartialEventSupply||Number(s.buyCost)>0||
     ['researchGrants','eventGrants','manufacture','randomManufacture'].some(k=>arr(s[k]).length)||
     !sources.length||loot.possiblyTruncated||Number(loot.sourceCount)!==sources.length||
     sources.some(x=>x.placement!=='deploymentLiveCapture'||!arr(x.missionPaths).length))return false;
  const next=new Set([...trail,key]);
  if(!sources.every(s=>s.missionPaths.every(p=>Array.isArray(p.researchPositive)&&p.researchPositive.some(g=>researchClosed(w,g,next)))))return false;
  memo.add(key);excludedStock.add(id);return true;
 };
 const researchClosed=(w,id,trail=new Set())=>{
  const key='research:'+id;
  if(active(w,id)||trail.has(key))return false;
  if(w.disabled.has(id)&&!reenablers.has(id))return true;
  if(memo.has(key))return true;
  const r=rules[id],sample=r?.neededItem||id;
  if(!r||reenablers.has(id))return false;
  const next=new Set([...trail,key]),blocked=g=>researchClosed(w,g,next);
  const incoming=(methods.get(id)||[]).filter(m=>['unlock','free','free-protected','lookup'].includes(m.kind));
  const event=arr((data.eventResearchSources||data.researchEventSources)?.[id]),mission=arr(data.missionResearchSources?.[id]);
  const directAwards=incoming.some(m=>m.kind!=='unlock')||event.length>0||mission.length>0;
  const virtual=!!r.needItem&&directAwards&&data.sourceItemIds instanceof Set&&!data.sourceItemIds.has(sample)&&
   !data.itemSupply?.[sample]?.exists&&!held(w,sample)&&!hasReceipt(sample);
  const labPossible=!virtual&&(!r.needItem||!stockClosed(w,sample,next));
  const routes=[];
  // Over-approximate genuine lab access; never exclude unknown real samples.
  if(labPossible)routes.push(arr(r.dependencies));
  for(const m of incoming){
   if(m.kind==='unlock'&&!labPossible)continue;
   routes.push([m.source,...(m.guard?[m.guard]:[]),...(m.kind==='unlock'?arr(r.requires):[])]);
  }
  for(const source of [...event,...mission]){
   // An incomplete script projection is unknown, not a closed route.
   if(!arr(source.scripts).length){routes.push([]);continue;}
   for(const script of source.scripts){
    if(!script.script){routes.push([]);continue;}
    if(script.executionOdds===0)continue;
    routes.push(difficultyImpossible(script)?null:arr(script.researchPositive));
   }
  }
  // A proven unavailable real specimen closes laboratory and unlock routes.
  // With no independent award route, the research is therefore closed too.
  if(!routes.length){
   if(!r.needItem||virtual||labPossible||directAwards)return false;
   memo.add(key);excludedResearch.add(id);return true;
  }
  if(!routes.every(g=>g===null||g.some(blocked)))return false;
  if(virtual&&routes.some(g=>g===null))onDifficultyExcluded(id);
  memo.add(key);excludedResearch.add(id);return true;
 };
 return {researchClosed,stockClosed,excludedResearch,excludedStock,reset(){memo.clear();excludedResearch.clear();excludedStock.clear();}};
}
