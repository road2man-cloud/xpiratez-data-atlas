// Shared conditional career semantics from population-growth-replay-core.mjs,
// population-scalar-upper-bound.mjs and population-chronological-career-core.mjs.
// No grant of research and no actual-game certification.
import {STAT_KEYS} from './eligibility.js';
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
