// Derived presentation only; canonical action logs and hashes are unchanged.
// See campaign-proof.js grantResearch/freeResearch for before-source and after-source phases.
// This is not a replay of implicit auto-zero, lookup, elapsed time, or research availability.
export function normalizeResearchCompletion(actions,{fullActions=null,rules=null}={}){
 const kinds=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch']);
 const id=a=>!a?null:['research','repeatResearch'].includes(a.type)?a.id:a.research;
 const research=a=>a&&kinds.has(a.type)&&typeof id(a)==='string';
 const source=Array.isArray(fullActions)?fullActions:actions;
 const coverage=Array.isArray(fullActions)?'full-actions':'research-only';
 const rows=[],issues=[];let beforePairs=0,afterPairs=0;
 const key=a=>JSON.stringify([a.type,id(a),a.source||null]);
 if(coverage==='full-actions'&&JSON.stringify(source.filter(research).map(key))!==JSON.stringify(actions.filter(research).map(key)))
   issues.push({code:'PROJECTION_MISMATCH',message:'연구 색인과 전체 행동의 연구 투영 불일치. 전체 행동 원장 기준으로 표시하며 기존 완결 인증을 변경하지 않습니다.'});
 const push=(a,i,phase='direct',note='')=>rows.push({action:a,rawIndex:i+1,phase,note});
 for(let i=0;i<source.length;i++){
  const a=source[i];if(!research(a))continue;
  const b=source[i+1],lab=['research','repeatResearch'].includes(a.type);
  const origin=lab||['eventResearch','missionResearch'].includes(a.type);
  if(origin&&b?.type==='freeResearch'&&b.source===id(a)&&research(b)){
   const rule=rules?.[id(a)],freeRule=rules?.[id(b)];
   const candidates=rule?[...(Array.isArray(rule.getOneFree)?rule.getOneFree:[]),...Object.values(rule.getOneFreeProtected||{}).flatMap(v=>Array.isArray(v)?v:[])]:null;
   if(candidates&&!candidates.includes(id(b))){
    issues.push({code:'REWARD_RULE_MISMATCH',index:i+1,message:'무료 연구가 현재 원천 보상 목록에 없음: '+id(a)+' → '+id(b)});
    push(a,i,'unresolved','현재 보상 규칙 불일치: 원순서 유지');
    push(b,i+1,'unresolved','보상 출처 미확인');i++;continue;
   }
   if(!rule||!freeRule)issues.push({code:'RULE_MISSING',index:i+1,message:'원천 또는 보상 연구 규칙 미확인: '+id(a)+' / '+id(b)});
   if(lab){
    beforePairs++;
    push(b,i+1,'before-source','일반 연구실의 무료 보상 선지급');
    const mayDisable=Array.isArray(freeRule?.disables)&&freeRule.disables.includes(id(a));
    push(a,i,'source-finalization',mayDisable?'선지급 보상이 원천을 폐쇄할 수 있음: 원천 완료 미확정':a.type==='repeatResearch'?'원천 반복 처리: 신규 획득 아님':'보상·자동 큐 이후 원천 완료 처리; 활성 상태는 별도 재생 근거 필요');
   }else{
    afterPairs++;push(a,i,'event-source','이벤트·임무 원천 처리');
    push(b,i+1,'after-source','원천 및 lookup 처리 후 무료 보상');
   }
   i++;continue;
  }
  if(a.type==='freeResearch'){
   issues.push({code:'UNMATCHED_FREE',index:i+1,message:'인접한 지급 원천 미확인: '+id(a)+' ← '+String(a.source||'미기록')});
   push(a,i,'unresolved','무료 보상 지급 순서 미확인');
  }else push(a,i,'direct',a.type==='repeatResearch'?'반복 연구 처리: 신규 획득 아님':'');
 }
 return {coverage,rows,issues,beforePairs,afterPairs};
}
