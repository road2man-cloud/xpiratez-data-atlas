// Shared conditional career semantics from population-growth-replay-core.mjs,
// population-scalar-upper-bound.mjs and population-chronological-career-core.mjs.
// No grant of research and no actual-game certification.
import {STAT_KEYS} from './eligibility.js';
import {applyOriginWitnessStep} from './origin-witness.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
export const CAREER_CONTEXT_TYPES=new Set(['conditionalCapGrowth','conditionalPromotion','conditionalMedal']);
// Existing source-backed policy: tools/population-frontier-default-rank.mjs.
// Custom rank lists/refNode and promotion prohibition always take precedence.
const DEFAULT_RANKS=['STR_ROOKIE','STR_SQUADDIE','STR_SERGEANT','STR_CAPTAIN','STR_COLONEL','STR_COMMANDER'];
export function scalarGrowth(body,k,value,data){
 if(k==="mana"&&!data.growthRules.manaPrimary&&!data.growthRules.manaSecondary)return value;
 const c=body.statCaps[k];
 return Number.isSafeInteger(c)&&c>value?k==="bravery"?value+10*Math.floor((c-value)/10):c:value;
}
export function applyConditionalCareerStep(world,step,data,{allowDefaultRanks=false}={}){
 try{
  if(!CAREER_CONTEXT_TYPES.has(step.type))throw Error("Unsupported conditional career action");
  if(step.assumption!==true||step.soldier!=="origin"||world.pendingFree)throw Error("조건부 육성 행동의 전제 또는 무료 지급 처리 미충족");
  const next=structuredClone(world),m=next.soldiers.find(x=>x.id==="origin"),s=m?.state;
  if(!s?.exactStats||s.retired||s.status!=="healthy")throw Error("육성에는 생존·정확한 현재 능력치가 필요합니다");
  const body=data.soldiers.find(b=>b.id===s.soldierType);
  if(!body)throw Error("병종 원본 누락");
  let note;
  if(step.type==="conditionalCapGrowth"){
   const stats=Object.fromEntries(STAT_KEYS.map(k=>[k,scalarGrowth(body,k,s.currentStats[k],data)]));
   if(!STAT_KEYS.every(k=>Number.isSafeInteger(stats[k])))throw Error("성장 모델의 능력치 결과 미확정");
   s.currentStats=stats;
   note="기존 조건부 성장 생산기와 동일한 전투캡 도달 가정. 실제 전투 경험치·시간 미증명";
  }else if(step.type==="conditionalPromotion"){
   let ranks=body.raw?.rankStrings,defaultRank=false;
   if(allowDefaultRanks&&body.allowPromotion===true&&body.raw&&!body.raw.refNode&&(ranks==null||Array.isArray(ranks)&&!ranks.length)){
    ranks=DEFAULT_RANKS;defaultRank=true;
   }
   if(body.allowPromotion!==true||!Array.isArray(ranks)||!ranks.length||!Number.isSafeInteger(step.rank)||step.rank!==s.rank+1||step.rank>=ranks.length)throw Error("원본 계급 목록·승급 조건 미충족");
   s.rank=step.rank;
   note=defaultRank?"OXCE 기본 계급 목록 0~5 적용 가정 (정확한 실행 파일 동작 미인증)":"원본 계급 목록 내 한 단계 승급 가정 (실제 승급 요건 미증명)";
  }else{
   const def=data.commendationIndex?.[step.medal];
   if(!def||step.medal==="STR_MEDAL_WEAPON_PROFICIENCY_NAME")throw Error("훈장 원본 또는 무기별 숙련 조건 미확인");
   const n=Math.max(def.bonusLevels?.length||0,...Object.values(def.criteria||{}).map(a=>Array.isArray(a)?a.length:0)),old=m.commendations?.[step.medal]??-1;
   if(!Number.isSafeInteger(step.level)||step.level<=old||step.level>=n)throw Error("훈장 단계 상승 조건 미충족");
   m.commendations={...m.commendations,[step.medal]:step.level};
   note="원본 훈장 단계에 따른 수여 가정 (실제 전투 업적 미증명)";
  }
  return {ok:true,world:next,assumed:true,notes:[note]};
 }catch(error){return {ok:false,world,reason:error.message};}
}

// The published production ledgers already contain concrete flat-roll and
// same-soldier revival assumptions. Reuse the original transformation verifier,
// never skip the action or grant its research as a substitute.
const FLAT_POLICY='INDEPENDENT_INTEGER_FLAT_ROLL_CONDITIONAL_V1';
const LIFE_POLICY='SAME_SOLDIER_CONDITIONAL_RESURRECTION_OXCE_871_V1';
const LIFE_SOURCE='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
const numeric=(r,field,k)=>Number(r[field]?.[k]||0);
const validTime=n=>Number.isSafeInteger(n)&&n>=0;
export function applyContextualTransformStep(world,step,data,applyStep=applyOriginWitnessStep){
 try{
  const flat=step.flatRoll,life=step.lifecycle;
  if(step.type!=='transform'||step.soldier!=='origin'||step.assumption!==true||world.pendingFree||!!flat===!!life)throw Error('조건부 시술 전제 또는 무료 지급 미충족');
  const member=world.soldiers.find(x=>x.id==='origin'),state=member?.state;
  if(!state?.exactStats||state.retired||state.status!=='healthy')throw Error('동일 대원의 정확한 생존 상태 필요');
  const rule=data.transformations.find(r=>r.id===step.transform);
  if(!rule||rule.createsClone||rule.producedItem||!rule.allowedSoldierTypes?.includes(state.soldierType))throw Error('원본 동일 대원 시술 규칙 미충족');
  const sourcePolicy=flat?data.careerReplayPolicies?.flatRollPolicy:data.careerReplayPolicies?.lifecyclePolicy;
  const evidence=flat||life,expectedId=flat?FLAT_POLICY:LIFE_POLICY;
  if(evidence.policy!==expectedId||typeof evidence.ruleHash!=='string'||!/^[0-9a-f]{64}$/.test(evidence.ruleHash))throw Error('조건부 시술 정책 또는 규칙 지문 오류');
  if(sourcePolicy){
   const record=sourcePolicy.rules?.find(r=>r.id===rule.id);
   if(sourcePolicy.id!==expectedId||!record||record.ruleHash!==evidence.ruleHash)throw Error('등록 조건부 시술 규칙 지문 불일치');
  }
  const provenance=sourcePolicy?'등록 정책 지문 일치':'등록 정책 지문 미연결 · 현재 원본 규칙의 실제 범위·조건으로 대조';
  let input=world,rulesData=data,action=step,note;
  if(flat){
   if(!rule.allowsLiveSoldiers||STAT_KEYS.some(k=>rule.rerollStats?.[k]||['percent','percentGained'].some(f=>numeric(rule,f+'Min',k)!==numeric(rule,f+'Max',k))))throw Error('독립 정수 가산 외 난수 규칙 미지원');
   if(!flat.flat||Object.keys(flat.flat).length!==STAT_KEYS.length)throw Error('12종 구체 난수 결과 누락');
   let varied=false;
   for(const k of STAT_KEYS){
    const lo=numeric(rule,'flatMin',k),hi=numeric(rule,'flatMax',k),v=flat.flat[k];
    if(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||!Number.isSafeInteger(v)||lo>hi||v<lo||v>hi)throw Error('원본 정수 가산 범위 초과: '+k);
    varied||=lo!==hi;
    if(flat.band!=null&&(!['MIN','MID','MAX'].includes(flat.band)||v!==(flat.band==='MIN'?lo:flat.band==='MAX'?hi:Math.floor((lo+hi)/2))))throw Error('기록 난수 표본과 구체 결과 불일치: '+k);
   }
   if(!varied)throw Error('무작위 가산 원본 규칙 아님');
   const value=Object.fromEntries(STAT_KEYS.map(k=>[k,flat.flat[k]]));
   const resolved={...rule,flatMin:value,flatMax:value};
   rulesData={...data,transformations:data.transformations.map(r=>r.id===rule.id?resolved:r)};
   note='원본 정수 가산 범위 안의 구체적 난수 결과 가정 (실제 추첨·확률 미인증)';
  }else{
   if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!==LIFE_SOURCE||rule.allowsLiveSoldiers||!rule.allowsDeadSoldiers||!validTime(rule.transferTime)||!validTime(rule.recoveryTime))throw Error('동일 원본 부활 정책 미충족');
   const destinations=rule.allowedSoldierTypes.map(id=>data.soldiers.find(b=>b.id===(rule.producedSoldierType||id)));
   if(destinations.some(b=>!b)||STAT_KEYS.some(k=>['flat','percent','percentGained'].some(f=>numeric(rule,f+'Min',k)!==numeric(rule,f+'Max',k))||rule.rerollStats?.[k]&&destinations.some(b=>Number(b.minStats?.[k]||0)!==Number(b.maxStats?.[k]||0))))throw Error('부활의 결정론적 능력치 조건 미충족');
   if(life.deathAssumed!==true||life.quartersAvailableAssumed!==true||life.recoveryCompletedAssumed!==true||life.corpseRecovered!==!!rule.needsCorpseRecovered||life.transferHours!==(rule.transferTime>0?rule.transferTime:24)||life.recoveryDays!==rule.recoveryTime)throw Error('사망·시체 회수·이송·회복 원본 조건 불일치');
   input=structuredClone(world);const dead=input.soldiers.find(x=>x.id==='origin').state;
   dead.status='dead';dead.corpseRecovered=life.corpseRecovered;
   action={type:'transform',soldier:'origin',transform:rule.id};
   note='동일 대원 사망·필요 시체 회수·숙소·이송 및 회복 완료 가정 (실제 전투·날짜 미인증)';
  }
  const result=applyStep(input,action,rulesData);
  if(!result.ok)return {ok:false,world,reason:result.reason};
  const next=result.world.soldiers.find(x=>x.id==='origin')?.state;
  if(!next?.exactStats||next.retired)throw Error('시술 후 동일 대원 능력치 미해결');
  if(life){
   if(next.status!=='unknown'||next.remarks?.at(-1)!==rule.id+' · 이후 생존 상태 재검증 필요')throw Error('부활 원본 재생 상태 불일치');
   next.remarks.pop();next.status='healthy';next.corpseRecovered=false;
  }else if(next.status!=='healthy')throw Error('난수 시술 후 생존 상태 미해결');
  return {...result,assumed:true,notes:[...(result.notes||[]),note,provenance]};
 }catch(error){return {ok:false,world,reason:error.message};}
}
