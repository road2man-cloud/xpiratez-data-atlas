// X-Piratez chronological ruleset verifier (NOT a substitute for game QA).
// A "verified" result means explicit supplied steps satisfy the modeled OXCE
// research/event/production/transformation/armor gates in that order.
// It never proves that RNG, unknown missions or future item drops will occur.
import {researchStep,eventScriptVerdict,availableFreeResearch,remainingProtectedUnlocks,freeResearchTickets,pendingFreeOutcomes,eventResearchEligibility,eventTriggerState} from "./event-chronology.js";
import {inspectAutoZeroCascade,inspectInvariantAutoZeroCascade} from "./auto-zero-cascade.js";
import {eligibleTransformation,applyTransformation} from "./eligibility.js";
import {residenceProjectionVerified} from "./specimen-supply.js?v=xpz-c-whole-candidate-54-10-b35-effective1";
const arr=x=>Array.isArray(x)?x:[];
const has=(set,id)=>set instanceof Set?set.has(id):arr(set).includes(id);
const own=(obj,id)=>Number(obj?.[id]||0);
function cloneMember(p){
  const st=p.state||p;
  return {...p,state:{...st,currentStats:{...st.currentStats},initialStats:{...st.initialStats},
    history:new Map(st.history||[]),bonusCounts:new Map(st.bonusCounts||[]),
    bonusIds:new Set(st.bonusIds||[]),researchCompleted:new Set(st.researchCompleted||[]),
    researchDisabled:new Set(st.researchDisabled||[]),steps:[...arr(st.steps)],remarks:[...arr(st.remarks)]}};
}
function cloneWorld(w){
  return {...w,researched:new Set(w.researched||[]),disabled:new Set(w.disabled||[]),
    baseFunctions:new Set(w.baseFunctions||[]),facilities:new Set(w.facilities||[]),
    items:{...(w.items||{})},
    otherItems:w.otherItems==null?null:{...w.otherItems},
    globalFacilities:w.globalFacilities==null?null:new Set(w.globalFacilities),
    generatedEvents:w.generatedEvents==null?null:{...w.generatedEvents},
    completedMissions:w.completedMissions instanceof Set?new Set(w.completedMissions):null,
    activeResearch:w.activeResearch==null?null:new Set(w.activeResearch),
    autoZeroEvidence:w.autoZeroEvidence===true,
    // Search-only hypothesis, never certified as actual research evidence.
    autoZeroScenario:w.autoZeroScenario===true,
    pendingFree:w.pendingFree?{source:w.pendingFree.source,
      choices:[...w.pendingFree.choices],sequential:!!w.pendingFree.sequential,
      phase:w.pendingFree.phase||"after-source",eligibility:w.pendingFree.eligibility||null,...(Array.isArray(w.pendingFree.tickets)?{tickets:w.pendingFree.tickets.map(t=>({...t}))}:{})}:null,
    soldiers:arr(w.soldiers).map(cloneMember)};
}
function fail(kind,reason){return {kind,reason:arr(reason).length?reason:[String(reason)]};}
function useItems(world,required,qty=1){
  for(const [id,n] of Object.entries(required||{}))
    if(own(world.items,id)<Number(n)*qty)return "재료 부족: "+id+" ×"+Number(n)*qty;
  for(const [id,n]of Object.entries(required||{})){
    world.items[id]=own(world.items,id)-Number(n)*qty;
  }
  return null;
}
function pendingFunds(world,n){
  if(world.funds===undefined)return "자금 보유액 미확인";
  return Number(world.funds)>=Number(n)?null:"자금 부족: "+n;
}
function haveResearch(world,required){
  const missing=arr(required).filter(id=>!world.researched.has(id)||world.disabled.has(id));
  return missing.length?"필수 연구 미완료/폐쇄: "+missing.join(", "):null;
}
function haveFunctions(world,required){
  const missing=arr(required).filter(id=>!world.baseFunctions.has(id));
  return missing.length?"필수 기지 기능 미확인: "+missing.join(", "):null;
}
function availableFreeCandidates(rule,world){return availableFreeResearch(rule,world);}
function completionEvent(id,rule,{method,source=null,kind="complete",conditional=false,disables=arr(rule?.disables),reenables=arr(rule?.reenables)}={}){return {kind,id,method,source,conditional,disables:[...disables],reenables:[...reenables],unlocks:kind==="complete"||kind==="auto-zero"?[...arr(rule?.unlocks)]:[]};}
function pendingEvent(id,t){return {kind:"free-pending",id,phase:t.phase,choices:[...t.choices],sequential:t.sequential,...(t.eligibility?{eligibility:t.eligibility}:{}),...(t.tickets?{tickets:t.tickets.map(x=>({...x}))}:{})};}
function makeFreeToken(id,rule,world,phase,eligibility=null){
 const tickets=freeResearchTickets(rule,world);
 return tickets.length?{source:id,choices:tickets.map(t=>t.id),tickets,sequential:rule?.sequentialGetOneFree===true,phase,eligibility}:null;
}
function grantResearch(world,id,data,method="research",options={}){
  const rule=data.researchRules?.[id];
  let labResult=null;const sampleNotes=[];
  // Base-lab completions select their getOneFree BEFORE addFinishedResearch.
  // The engine pays the free topic and its zero-cost queue before finishing
  // the source. Keep the source uncommitted until the free outcome is supplied.
  // Event and mission paths instead select after source completion.
  if(method==="research"&&!options.resolveBaseFree){
    labResult=researchStep(world,id,data.researchRules||{},{method,...options});
    if(labResult.kind!=="applied")return fail(labResult.kind,labResult.reason);
    // The combined start/finish action must settle the held sample BEFORE
    // the first free/core addFinishedResearch call sees base inventory.
    // ResearchInfoState reserves it at start; Base::removeResearch returns
    // returnsItem specimens before GeoscapeState selects getOneFree.
    if(rule.needItem&&rule.destroyItem&&!rule.returnsItem){
      const item=rule.neededItem||id;
      if(own(world.items,item)<1)return fail("blocked","연구 표본 소모 부족: "+item);
      world.items[item]=own(world.items,item)-1;
      sampleNotes.push("무료 지급·자동 연구 처리 전 표본 소모: "+item+" ×1 (시체 반환 옵션 별도 미모델링)");
    }else if(rule.needItem&&rule.returnsItem){
      sampleNotes.push("연구 완료 시 표본 반환: "+(rule.neededItem||id)+" ×1 · 순재고 유지");
    }
    const beforeToken=makeFreeToken(id,rule,world,"before-source",labResult.eligibility);
    if(beforeToken){
      world.pendingFree=beforeToken;
      const bonusBefore=[...new Set(beforeToken.choices)];
      return {kind:"applied",assumed:false,chronology:[pendingEvent(id,world.pendingFree)],notes:[...sampleNotes,
        "일반 연구실 완료: 원천 연구 전에 지급할 무료 연구 후보 "+bonusBefore.join(", ")]};
    }
  }
  // The cascade must begin with the state BEFORE the source finished.
  // Feeding the post-completion disabled set back into the simulator can
  // erase a valid queue or apply the source's side effects twice.
  const repeatEffects=remainingProtectedUnlocks(rule,data.researchRules||{},world).length>0||arr(rule?.reenables).length>0;
  const beforeResearch={researched:new Set(world.researched),disabled:new Set(world.disabled),
    items:world.items,baseFunctions:world.baseFunctions,
    activeResearch:world.activeResearch};
  const result=labResult||researchStep(world,id,data.researchRules||{},{method,...options});
  if(result.kind!=="applied")return fail(result.kind,result.reason);
  world.researched=result.state.researched;world.disabled=result.state.disabled;
  // A candidate cascade is never a witness by itself. Replay only when the
  // caller attests a complete same-base snapshot, and refuse truncated queues,
  // unknown active projects and random free-result chains.
  const autoNotes=[...sampleNotes];
  const chronology=[{...completionEvent(id,rule,{method:options.chronologyMethod||method,source:options.chronologySource||null,kind:result.nonDiscoveringRun===true?"repeat":result.repeatRun===true?"repeat":"complete",disables:result.repeatRun===true?[]:arr(rule?.disables),reenables:arr(rule?.reenables)}),...((options.eligibility||result.eligibility)?{eligibility:options.eligibility||result.eligibility}:{})}];
  let autoAssumed=false;
  const speculativeAuto=world.autoZeroScenario===true;
  if((world.autoZeroEvidence===true||speculativeAuto) && world.items!=null &&
      world.baseFunctions instanceof Set &&
      (world.activeResearch instanceof Set||speculativeAuto) &&
      (result.repeatRun!==true||repeatEffects)){
    const chain=speculativeAuto?
      inspectAutoZeroCascade(data,id,beforeResearch,{
        inventoryKnown:world.autoZeroEvidence===true||world.inventoryKnown===true,
        functionsKnown:world.baseFunctionsKnown===true,
        activeResearchKnown:world.activeResearch instanceof Set,maxSteps:180,allowDiscoveredSource:result.repeatRun===true}):
      inspectInvariantAutoZeroCascade(data,id,beforeResearch,{
        inventoryKnown:true,activeResearchKnown:true,maxSteps:180,allowDiscoveredSource:result.repeatRun===true});
    // A strict replay must never choose one guessed country/region value.
    // The hypothetical pass remains conditional and cannot upgrade proof.
    if(chain.kind!=="conditional"||chain.incomplete||!chain.finalState)
      return fail("conditional",["지리적 기지 기능별 자동 연구 상태 미증명: "+
        (chain.reason||"자동 큐 재생 불완전")]);
    if(chain.kind==="conditional"&&!chain.incomplete&&chain.finalState){
      if(speculativeAuto&&chain.steps.length>1){
        autoAssumed=true;
        autoNotes.push("가상 비용 0 연구 연쇄: 엔진 실행 미증명 · "+
          chain.unverified.join(" · "));
      }
      if(!speculativeAuto&&chain.invariantAcrossBaseFunctions&&chain.variantCount>1)
        autoNotes.push("미확인 기지 기능 "+chain.unknownFunctions.join(", ")+
          "의 "+chain.variantCount+"개 대입에서 최종 연구·폐쇄 상태 일치");
      // Consume the queue's END state directly. Reapplying its steps to the
      // partially changed state would drop disabled-but-queued discoveries and
      // make re-enables or existing-topic rescans order-dependent.
      world.researched=new Set(chain.finalState.researched);
      world.disabled=new Set(chain.finalState.disabled);
      if(chain.chronologyInvariant===false){
        // The representative queue is NOT an authoritative sequence when
        // other base-function assignments reach the same final flags.
        chronology.push({kind:"unordered-cascade",id,conditional:true,
          reason:"기지 기능 조합별 중간 완료 순서가 달라 최종 상태만 일치합니다. 대표 큐를 완료 순서로 표시하지 않습니다."});
        autoNotes.push("자동 연구 내부 순서 미확정: 기지 기능 조합별 경로 불일치");
        autoAssumed=true;
      }else for(const zero of chain.steps.slice(1)){
        autoAssumed=true;
        chronology.push({...completionEvent(zero.id,data.researchRules[zero.id],{method:"auto-zero",source:zero.queuedBy||id,kind:zero.kind==="revisited-zero"||zero.kind==="non-discovering-zero"?"repeat":"auto-zero",conditional:true,disables:arr(zero.disables),reenables:arr(zero.reenables)}),
          disabledWhenPopped:zero.disabledWhenPopped===true,eligibility:zero.eligibility});
        autoNotes.push("조건부 자동 연구 큐(엔진 실행 미검증): "+zero.id+
          " ← "+zero.queuedBy+(zero.disabledWhenPopped?" (큐 처리 시 폐쇄)":""));
        if(zero.freeRewardPending)
          autoNotes.push("자동 연구 "+zero.id+"의 getOneFree는 이번 큐에서 추첨하지 않음");
      }
    }
  }
  // A lookup is a separate explicit addFinishedResearch call even when the
  // topic was previously discovered. No lookup-of-lookup or extra free draw.
  if(options.skipLookup!==true){
    const extra=finishResearchLookup(world,id,data);
    if(extra.kind!=="applied")return extra;
    autoAssumed ||= extra.assumed===true;
    chronology.push(...arr(extra.chronology));
    autoNotes.push(...arr(extra.notes));
  }
  // Base lab selects getOneFree BEFORE the source/lookup, while event/mission
  // selects AFTER both source and lookup have finished.
  world.pendingFree=method==="event"?makeFreeToken(id,rule,world,"after-source"):null;
  const freeCandidates=[...new Set(world.pendingFree?.choices||[])];
  if(world.pendingFree)chronology.push(pendingEvent(id,world.pendingFree));
  return {kind:"applied",assumed:autoAssumed,chronology,notes:[...autoNotes,...(freeCandidates.length?
    ["이벤트·임무 원천·lookup 완료 후 무료 연구 후보 "+freeCandidates.join(", ")]:[])]};
}
function finishResearchLookup(world,id,data){
  const lookup=data.researchRules?.[id]?.lookup;
  if(!lookup)return {kind:"applied",notes:[],chronology:[]};
  if(!data.researchRules?.[lookup])return fail("unknown","원천 연구 "+id+"의 lookup 규칙 누락: "+lookup);
  if(world.disabled.has(lookup))return {kind:"applied",chronology:[],notes:["lookup "+lookup+"은 현재 폐쇄 상태여서 엔진에서 완료를 거부함"]};
  const old=world.researched.has(lookup);
  const result=grantResearch(world,lookup,data,"free",{skipLookup:true,directFinish:true,chronologyMethod:"lookup",chronologySource:id});
  if(result.kind!=="applied")return result;
  return {...result,assumed:old||result.assumed===true,notes:[
    (old?"OXCE lookup 재실행: ":"OXCE lookup 후속 연구: ")+id+" → "+lookup,...arr(result.notes)]};
}
function repeatResearch(world,step,data){
  const rule=data.researchRules?.[step.id];
  if(step.assumeAvailability!==true)return fail('conditional','반복 연구실 실행을 명시적으로 가정해야 함');
  if(!rule||!world.researched.has(step.id)||world.disabled.has(step.id))
    return fail('blocked','반복할 원천 연구가 미완료 또는 폐쇄됨: '+step.id);
  if(!(rule.cost>0)||arr(rule.requires).length)
    return fail('blocked','일반 연구실에서 반복 가능한 양수 연구량의 원천이 아님');
  if(!(world.activeResearch instanceof Set)||world.activeResearch.has(step.id))
    return fail('conditional','동일 기지에서 진행 중인 연구 여부 미확인 또는 이미 진행 중');
  const protectedUnlocks=remainingProtectedUnlocks(rule,data.researchRules,world);
  if(!availableFreeCandidates(rule,world).length&&!protectedUnlocks.length)
    return fail('blocked','현재 해금되어 남아 있는 무료 연구 보상 또는 보호 해금이 없음');
  // OXCE retains completed topics with unclaimed available free research
  // OR undiscovered protected unlocks. Reuse the existing zero queue on rerun.
  const result=grantResearch(world,step.id,data,'research',{repeatableProof:true});
  if(result.kind!=='applied')return result;
  return {...result,assumed:true,notes:[...arr(result.notes),
    '원본 남은 getOneFree 후보·보호 조건·연구실 표본/시설을 확인한 반복 연구 가정. 실제 연구 기간·완료·추첨은 미검증',...(protectedUnlocks.length?['보호 해금 재검색: '+protectedUnlocks.join(', ')]:[])]};
}
function eventResearch(world,step,data){
  const gate=eventResearchEligibility(world,step.research,data.researchRules);
  if(!gate.eligible)return fail("blocked",gate.reason);
  const route=arr((data.eventResearchSources||data.researchEventSources)?.[step.research]).find(e=>e.event===step.event);
  if(!route)return fail("unknown","이 연구를 지급하는 이벤트 규칙을 찾지 못함");
  const script=arr(route.scripts).find(s=>s.script===step.script);
  if(!script)return fail("unknown","이 이벤트 발생 스크립트를 찾지 못함");
  const judgment=eventScriptVerdict({...script,eventId:route.event},eventTriggerState(world),{mode:"current"});
  if(judgment.kind==="blocked")return fail("blocked",judgment.blocked);
  const random=Number(script.executionOdds)<100||route.choiceCount>1||
    script.mode==="oneTimeRandom"||
    (script.mode==="weighted"&&judgment.weight!==null&&judgment.totalWeight!==null&&
      judgment.totalWeight>judgment.weight);
  const assumptions=[...judgment.pending,...judgment.unknown];
  if(random)assumptions.push("이벤트 실행 및 연구 지급 추첨 결과를 가정");
  assumptions.push("이벤트 스케줄러의 실제 발생 시점·결과는 세이브 없이 증명되지 않음");
  if(assumptions.length&&!step.assumeOutcome)
    return fail("conditional",assumptions);
  const research=grantResearch(world,step.research,data,"event",{directFinish:gate.repeated,chronologyMethod:"event",chronologySource:step.event,eligibility:{kind:"event",positive:arr(script.researchPositive),negative:arr(script.researchNegative),repeated:gate.repeated}});
  if(research.kind!=="applied")return research;
  if(world.generatedEvents!=null)
    world.generatedEvents[step.event]=own(world.generatedEvents,step.event)+1;
  return {kind:"applied",assumed:true,chronology:research.chronology,notes:[...assumptions,...arr(research.notes)]};
}
function missionResearch(world,step,data){
  if((step.deployment==='STR_LOC_GDX_HOUSE'||step.research==='STR_LOC_GDX_HOUSE_DONE')&&
     (step.deployment!=='STR_LOC_GDX_HOUSE'||step.script!=='gdxResidenceMission'||step.research!=='STR_LOC_GDX_HOUSE_DONE'||step.assumeOutcome!==true||!residenceProjectionVerified(data)))
    return fail('blocked','residence projection package mismatch');
  // The v.o2 alienDeployment grants this research on MISSION SUCCESS only.
  // Both mission appearance and victory must remain explicit assumptions.
  const route=arr(data.missionResearchSources?.[step.research])
    .find(x=>x.deployment===step.deployment&&x.reward==="mission-success");
  if(!route)return fail("unknown","원본 임무 승리 연구 지급 규칙 없음: "+step.deployment+"/"+step.research);
  const script=arr(route.scripts).find(x=>x.script===step.script);
  if(!script)return fail("blocked","실제 생성 스크립트 없는 임무 연구 지급: "+step.deployment);
  if(!step.assumeOutcome)return fail("conditional","임무 생성과 승리 결과 미증명");
  if(world.disabled.has(step.research))
    return fail("blocked","임무 보상 연구가 현재 폐쇄됨: "+step.research);
  if(world.completedMissions?.has(step.deployment))
    return fail("blocked","동일 임무 승리 보상 중복 사용: "+step.deployment);
  const judgment=eventScriptVerdict({...script,mode:"fixed",
    eventId:"MISSION:"+step.deployment},world,{mode:"current"});
  if(judgment.kind==="blocked")return fail("blocked",judgment.blocked);
  const granted=grantResearch(world,step.research,data,"event",{chronologyMethod:"mission",chronologySource:step.deployment,eligibility:{kind:"mission",positive:arr(script.researchPositive),negative:arr(script.researchNegative)}});
  if(granted.kind!=="applied")return granted;
  // Scoped conditional residence victory only. The raw-backed projection is
  // required; other mission bounties remain outside this proposal.
  const residence=data.b35Residence;
  if(residence&&step.deployment==='STR_LOC_GDX_HOUSE'&&step.script==='gdxResidenceMission'&&step.research==='STR_LOC_GDX_HOUSE_DONE'){
    if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||
      residence.initialDeployment!=='STR_LOC_GDX_CANYON_OF_DEATH'||residence.secondStage!==step.deployment||residence.script!==step.script||
      residence.trigger!=='STR_GDX_104'||residence.successResearch!==step.research||residence.bounty!=='STR_FOWLER_SWORD'||residence.book!=='STR_BOOK_OF_SORCERY'||residence.count!==1||
      script.initialDeployment!==residence.initialDeployment||JSON.stringify(script.nextStages)!==JSON.stringify([step.deployment])||
      JSON.stringify(script.researchPositive)!==JSON.stringify([residence.trigger])||JSON.stringify(script.researchNegative)!==JSON.stringify([step.research])||
      !data.sourceItemIds?.has(residence.bounty)||!world.researched.has(step.research))
      return fail('blocked','residence bounty provenance mismatch');
    const total=Number(world.items[residence.bounty]??0)+1;
    if(!Number.isSafeInteger(total)||total<1)return fail('blocked','residence bounty stock invalid');
    world.items[residence.bounty]=total;
    granted.notes=[...arr(granted.notes),'conditional atomic residence bounty: '+residence.bounty+' x1'];
  }
  if(!world.completedMissions)world.completedMissions=new Set();
  world.completedMissions.add(step.deployment);
  return {kind:"applied",assumed:true,chronology:granted.chronology,notes:[
    "X-Piratez v.o2 mission-success unlockedResearch: "+step.deployment+" -> "+step.research,
    "임무 생성·승리 및 전투 시작 조건 실측 미검증",
    ...(route.startingCondition?["전투 시작 조건 충족 가정: "+route.startingCondition]:[]),
    ...judgment.pending,...judgment.unknown,...arr(granted.notes)]};
}
function freeResearch(world,step,data){
  const source=data.researchRules?.[step.source];
  if(!source)return fail("unknown","무료 연구 지급 원본 규칙 없음: "+step.source);
  // Must have JUST completed source in this model. No undetected re-running
  // already researched topics; after the next action, the pick expires.
  const token=world.pendingFree;
  if(token?.source!==step.source)
    return fail("blocked","원천 연구 완료 당시의 일회성 무료 보상 추첨 증거 없음: "+step.source);
  const outcomes=pendingFreeOutcomes(token,world),award=outcomes.find(x=>x.id===step.research);
  if(!award)return fail("blocked",token.sequential?"순차 지급 무료 연구는 첫 번째 미완료 후보만 선택 가능":"원천 연구 완료 시점의 무료 연구 보상 목록에 없음: "+step.research);
  if(award.conditional&&!step.assumeOutcome)
    return fail("conditional",["무료 연구 "+outcomes.length+"종 후보 중 RNG 추첨 결과 미증명"]);
  // A payout consumes the single token and cannot itself count as a repeated
  // completion of the source that would unlock another payout.
  world.pendingFree=null;
  const result=grantResearch(world,step.research,data,"free",{chronologyMethod:"free",chronologySource:token.source,eligibility:{kind:"free",...award,phase:token.phase}});
  if(result.kind!=="applied")return result;
  const notes=[...arr(result.notes)],chronology=[...arr(result.chronology)];
  let assumed=result.assumed===true;
  if(award.conditional){
    assumed=true;notes.push("무료 연구 무작위 선택 "+step.research+"을 가정 · 추첨권 "+award.ticketCount+"/"+award.totalTickets);
  }
  if(token.phase==="before-source"){
    if(world.disabled.has(token.source)){
      // OXCE addFinishedResearch returns immediately for a disabled source.
      notes.push("선지급 무료 보상이 원천 연구를 폐쇄하여 원천 완료 플래그가 추가되지 않음: "+token.source);
      chronology.push({kind:"source-blocked",id:token.source,source:step.research,conditional:true,
        reason:"선지급 보상 이후 원천 연구가 폐쇄되어 신규 완료되지 않았습니다."});
      assumed=true;
      // GeoscapeState still calls addFinishedResearch(source.lookup) even
      // when the source's own completion was rejected by the disabled gate.
      const lookup=finishResearchLookup(world,token.source,data);
      if(lookup.kind!=="applied")return lookup;
      assumed ||= lookup.assumed===true;
      notes.push(...arr(lookup.notes));chronology.push(...arr(lookup.chronology));
    }else{
      // Laboratory entry, sample and facility checks were settled before
      // the reward. Finish the source directly, including discovered reruns.
      const core=grantResearch(world,token.source,data,"free",{resolveBaseFree:true,directFinish:true,chronologyMethod:"lab-after-free",chronologySource:step.research,eligibility:token.eligibility});
      if(core.kind!=="applied")return core;
      assumed ||= core.assumed===true;
      notes.push(...arr(core.notes));chronology.push(...arr(core.chronology));
    }
  }
  return {kind:"applied",assumed,notes,chronology};
}
// Existing item indexes store one fixed output edge per item. Reassemble
// those edges into one production action without inventing missing outputs.
// Conflicting inputs or quantities must not be combined as one recipe.
const fixedProductionCache=new WeakMap();
const validProductionCount=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
function productionSignature(recipe){
 const ids=x=>x==null?[]:Array.isArray(x)&&x.every(id=>typeof id==='string'&&id)?[...new Set(x)].sort():null;
 const research=ids(recipe.requires),functions=ids(recipe.requiresBaseFunc);
 const required=recipe.requiredItems??{},cost=recipe.cost??0;
 if(!research||!functions||typeof required!=='object'||Array.isArray(required)||
    !Number.isSafeInteger(cost)||cost<0||
    Object.entries(required).some(([id,n])=>!id||!validProductionCount(n)))return null;
 return JSON.stringify([research,functions,cost,Object.entries(required).sort(([a],[b])=>a.localeCompare(b,'en'))]);
}
export function indexedFixedProduction(data,recipeId){
 let ix=fixedProductionCache.get(data);
 if(!ix){
  ix=new Map();
  for(const [item,supply] of Object.entries(data.itemSupply||{})){
   for(const recipe of arr(supply?.manufacture)){
    if(typeof recipe?.id!=='string'||!recipe.id)continue;
    const row=ix.get(recipe.id)||{signature:productionSignature(recipe),outputs:new Map(),conflict:false};
    const n=recipe.quantity??recipe.count??1;
    if(row.signature===null||row.signature!==productionSignature(recipe)||recipe.weight!==undefined||
       !validProductionCount(n)||row.outputs.has(item)&&row.outputs.get(item)!==n)row.conflict=true;
    else row.outputs.set(item,n);
    ix.set(recipe.id,row);
   }
  }
  fixedProductionCache.set(data,ix);
 }
 const row=ix.get(recipeId);
 return row&&!row.conflict?Object.fromEntries(row.outputs):null;
}

function manufacture(world,step,data){
  const supply=data.itemSupply?.[step.item];
  if(!supply)return fail("unknown","재료 공급 규칙 미색인: "+step.item);
  const qty=step.count??1;
  if(!validProductionCount(qty))return fail("blocked","제조 횟수 범위 오류");
  const fixed=arr(supply.manufacture).find(r=>r.id===step.recipe);
  const recipe=fixed||arr(supply.randomManufacture).find(r=>r.id===step.recipe);
  if(!recipe)return fail("blocked","선택한 제조법이 해당 아이템을 생산하지 않음");
  const outputs=fixed?indexedFixedProduction(data,recipe.id):{[step.item]:recipe.quantity??recipe.count??1};
  if(!outputs||!Object.hasOwn(outputs,step.item)||outputs[step.item]!== (recipe.quantity??recipe.count??1))
    return fail("unknown","제조식 고정 산출 원본 충돌: "+step.recipe);
  const cost=Number(recipe.cost??0)*qty;
  if(!Number.isSafeInteger(cost)||cost<0)return fail("blocked","제조 비용 범위 오류");
  const research=haveResearch(world,recipe.requires);
  if(research)return fail("blocked",research);
  const base=haveFunctions(world,recipe.requiresBaseFunc);
  if(base)return fail("conditional",base);
  const money=pendingFunds(world,cost);
  if(money)return fail("conditional",money);
  if(recipe.weight!==undefined&&!step.assumeOutcome)
    return fail("conditional",["확률 제조 결과를 보장할 수 없음: "+recipe.weight+"/"+recipe.weightTotal]);
  const materials=recipe.requiredItems||{};
  if(typeof materials!=='object'||Array.isArray(materials)||Object.entries(materials).some(([id,n])=>!id||!validProductionCount(n)||!Number.isSafeInteger(n*qty)))
    return fail("unknown","제조 재료 수량 원본 오류");
  const materialMissing=Object.entries(materials).find(([id,n])=>own(world.items,id)<n*qty);
  if(materialMissing)return fail("blocked","필수 제조 재료 부족: "+materialMissing[0]);
  const credits=Object.entries(outputs).map(([id,n])=>[id,own(world.items,id)-Number(materials[id]||0)*qty+n*qty,n]);
  if(credits.some(([id,total,n])=>!id||!validProductionCount(n)||!Number.isSafeInteger(n*qty)||!Number.isSafeInteger(total)||total<0))
    return fail("blocked","제조 산출 재고 범위 오류");
  // One batch consumes inputs and funds once, including when an output
  // also appears as an input. Only indexed fixed output rows are credited.
  useItems(world,materials,qty);
  if(world.funds!==undefined)world.funds-=cost;
  for(const [id,total] of credits)world.items[id]=total;
  const notes=recipe.weight!==undefined?["확률 제조 결과를 가정: "+step.item]:[];
  if(fixed&&credits.length>1)notes.push("동일 제조 "+qty+"회 고정 산출 (색인된 항목): "+Object.entries(outputs).map(([id,n])=>id+" ×"+n*qty).join(" / ")+" · 비용 및 재료는 제조 횟수만큼 한 번 차감");
  return {kind:"applied",assumed:recipe.weight!==undefined,notes};
}
function transform(world,step,data){
  const member=world.soldiers.find(x=>x.id===step.soldier);
  if(!member)return fail("unknown","지정한 병사가 검증 세계에 없음");
  const rule=arr(data.transformations).find(x=>x.id===step.transform);
  if(!rule)return fail("unknown","변형 규칙 없음");
  if(rule.createsClone)return fail("blocked",
    "복제 변신의 결과는 신규 대원이며 원래 대원과 동일 인물의 강화 이력으로 합산 불가");
  if(member.state.exactStats!==true&&(
      Object.values(rule.requiredMinStats||{}).some(Number)||
      Object.values(rule.requiredMaxStats||{}).some(x=>Number(x)<9999)))
    return fail("conditional","정확한 병사 현재 능력치가 없어 스탯 선행조건을 검증할 수 없음");
  const verdict=eligibleTransformation(rule,member.state,data,{
    mode:"current",researched:[...world.researched],disabled:[...world.disabled],
    baseFunctions:[...world.baseFunctions],items:world.items,funds:world.funds,
    commendations:member.commendations||{}
  });
  if(verdict.kind==="blocked")return fail("blocked",verdict.blockers);
  if(verdict.kind!=="eligible")return fail("conditional",verdict.conditions);
  const result=applyTransformation(rule,member.state,data,{
    mode:"current",researched:[...world.researched],disabled:[...world.disabled],
    baseFunctions:[...world.baseFunctions],items:world.items,funds:world.funds,
    commendations:member.commendations||{}
  });
  const material=useItems(world,rule.requiredItems);
  if(material)return fail("blocked",material);
  world.funds-=Number(rule.cost||0);
  const oldArmor=member.state.armorId,newArmor=result.state.armorId;
  if(oldArmor!==newArmor&&!rule.createsClone){
    const armor=data.armorCatalog?.find(x=>x.id===oldArmor);
    if(armor?.storeItem&&armor.storeItem!=="STR_NONE")
      world.items[armor.storeItem]=own(world.items,armor.storeItem)+1;
  }
  member.state=result.state;
  return {kind:"applied",assumed:!result.state.exactStats,
    notes:result.state.exactStats?[]:["전투원 능력치 무작위 변동은 미증명"]};
}
function equip(world,step,data){
  const member=world.soldiers.find(x=>x.id===step.soldier);
  if(!member)return fail("unknown","장착 대상 병사를 찾지 못함");
  const armor=arr(data.armorCatalog).find(x=>x.id===step.armor);
  if(!armor)return fail("unknown","방어구 규칙을 찾지 못함");
  if(!arr(armor.soldierTypes).includes(member.state.soldierType))
    return fail("blocked","현재 병종에 허용되지 않는 방어구");
  if(member.state.armorId===step.armor)return {kind:"applied",notes:[]};
  if(armor.storeItem&&armor.storeItem!=="STR_NONE"&&own(world.items,armor.storeItem)<1)
    return fail("blocked","장착할 방어구 아이템 미보유: "+armor.storeItem);
  if(armor.storeItem&&armor.storeItem!=="STR_NONE")world.items[armor.storeItem]--;
  const old=data.armorCatalog?.find(x=>x.id===member.state.armorId);
  if(old?.storeItem&&old.storeItem!=="STR_NONE")
    world.items[old.storeItem]=own(world.items,old.storeItem)+1;
  member.state.armorId=armor.id;
  return {kind:"applied",notes:[]};
}
export function verifyCampaignSequence(initial,steps,data,{includeChronology=false}={}){
  let world=cloneWorld(initial);
  const trace=[],chronology=[],max=250;
  if(!Array.isArray(steps)||steps.length>max)return fail("unknown","시퀀스 길이 제한 "+max);
  let assumed=false;
  for(const [index,step] of steps.entries()){
    // An available getOneFree is selected immediately by OXCE, so
    // ignoring that outcome and continuing would fabricate a legal history.
    if(world.pendingFree&&step.type!=="freeResearch")
      return {kind:"blocked",trace,world,...(includeChronology?{chronology}:{}),
        message:"무료 연구 보상 추첨 처리 전 다음 행동을 실행할 수 없음: "+world.pendingFree.source};
    const trial=cloneWorld(world);
    let result;
    if(step.type==="advanceMonth"){
      if(!Number.isInteger(step.month)||step.month<Number(trial.month||0))
        result=fail("blocked","시간 역행 또는 잘못된 월");
      else{trial.month=step.month;result={kind:"applied",notes:[]};}
    }else if(step.type==="research")result=grantResearch(trial,step.id,data,"research");
    else if(step.type==="repeatResearch")result=repeatResearch(trial,step,data);
    else if(step.type==="freeResearch")result=freeResearch(trial,step,data);
    else if(step.type==="eventResearch")result=eventResearch(trial,step,data);
    else if(step.type==="missionResearch")result=missionResearch(trial,step,data);
    else if(step.type==="manufacture")result=manufacture(trial,step,data);
    else if(step.type==="transform")result=transform(trial,step,data);
    else if(step.type==="equip")result=equip(trial,step,data);
    else result=fail("unknown","지원되지 않은 단계: "+step.type);
    const t={index:index+1,type:step.type,id:step.id||step.research||step.transform||step.armor||step.item||null,
      kind:result.kind,reason:result.reason||[],notes:result.notes||[]};
    trace.push(t);
    if(includeChronology&&result.kind==="applied")chronology.push(arr(result.chronology));
    if(result.kind!=="applied")return {kind:result.kind,trace,world,...(includeChronology?{chronology}:{}),
      message:"첫 미승인 단계에서 재생 중단. 이전 단계는 순서대로 적용됨."};
    if(result.assumed===true)assumed=true;
    world=trial;
  }
  if(world.pendingFree)return {kind:"conditional",trace,world,...(includeChronology?{chronology}:{}),
    message:"무료 연구 보상 추첨 미처리: "+world.pendingFree.source};
  return {kind:assumed?"conditional":"ruleset-consistent",trace,world,...(includeChronology?{chronology}:{}),
    message:assumed?"무작위·미증명 전제 중 일부를 명시적으로 가정한 시나리오":
      "제공된 단계는 모델에 포함된 엔진 조건과 순서상 일치. 실제 게임 재현 증명은 아님."};
}
