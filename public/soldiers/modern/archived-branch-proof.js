import {replayOriginWitness} from './origin-witness.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {researchBranchEvidence} from './origin-branch-evidence.js?v=xpz-c-whole-candidate-54-10';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const digest=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x))))].map(n=>n.toString(16).padStart(2,'0')).join('');
// An archive checksum is not a proof that the saved branch chronology is true.
// Deliberately use the original verifier for its original evidence schema.
// Current logical replay is an independent result, not a substitute for this audit.
export async function auditArchivedBranchEvidence(witness,data){
 if(!witness||!Array.isArray(witness.steps)||!Array.isArray(witness.branchChoices)||typeof witness.resultHash!=='string')return {kind:'rejected',reason:'저장 분기 원장 형식 불일치'};
 const {steps,raw,stats,total,branchChoices}=witness;
 if(await digest({steps,raw,stats,total,branches:branchChoices})!==witness.resultHash)return {kind:'rejected',reason:'저장 원장 결과 지문 불일치'};
 const replay=replayOriginWitness(steps,data,{requireCompatibleContext:true});
 if(!replay.ok)return {kind:'unresolved',reason:replay.reason,failedAt:Number.isInteger(replay.failedAt)?replay.failedAt+1:null};
 const derived=researchBranchEvidence(replay,data.researchRules);
 if(!equal(derived,branchChoices))return {kind:'rejected',reason:'저장 분기 기록과 원본 행동 재생의 폐쇄·재개방 증거 불일치'};
 return {kind:'matched',choices:derived,actions:replay.trace.length};
}
export function mountArchivedBranchEvidence(host,{witness,data,name=id=>id}){
 const add=(p,t,s)=>{const n=document.createElement(t);if(s!==undefined)n.textContent=s;p.append(n);return n;};
 const researchLink=(p,id)=>{const a=add(p,'a',name(id)+' ('+id+')');a.dataset.branchResearchLink=id;a.href=new URL('../../research-v2/?'+new URLSearchParams({id}),import.meta.url);return a;};
 host.dataset.branchProofStatus='idle';
 const summary=add(host,'summary','저장된 연구 분기·폐쇄 시점 검증 (원본 감사)');
 const content=add(host,'div','펼치면 원본 행동을 독립 재생하여 저장 분기 증거를 검사합니다. 아래의 현재 엔진 시간순 기록과 별도입니다.');
 const check=async()=>{
  if(!host.open||host.dataset.branchProofStatus!=='idle')return;
  host.dataset.branchProofStatus='loading';content.textContent='원본 분기 기록 검증 중…';
  try{
   const result=await auditArchivedBranchEvidence(witness,data);
   if(!host.isConnected)return;
   content.replaceChildren();
   if(result.kind!=='matched'){
    add(content,'p',(result.kind==='rejected'?'저장 분기 증거 표시 차단: ':'저장 분기 검증 미해결: ')+result.reason+(result.failedAt?' · 행동 #'+result.failedAt:''));
    add(content,'p','저장 분기 기록은 승인하지 않았습니다. 별도 현재 엔진 재생 결과만 참고하세요.');
    host.dataset.branchProofStatus=result.kind;return;
   }
   add(content,'p','원본 감사와 일치 · '+result.actions+'행동 · '+result.choices.length+'개 분기 선택. 현재 게임 실행이나 최신 엔진의 종결 인증은 아닙니다.');
   const list=add(content,'ol');
   for(const choice of result.choices){
    const li=add(list,'li');li.dataset.archivedBranch=choice.id;li.dataset.branchStep=String(choice.at+1);
    const heading=add(li,'strong');researchLink(heading,choice.id);heading.append(document.createTextNode(' · 행동 #'+(choice.at+1)));
    const entries=add(li,'ul');
    for(const edge of choice.excludes){
     const item=add(entries,'li');item.dataset.closedResearch=edge.id;
     item.dataset.firstClosedAt=edge.firstClosedAt==null?'':String(edge.firstClosedAt+1);
     item.dataset.reopenedAt=edge.reopenedAt==null?'':String(edge.reopenedAt+1);
     item.dataset.closureTiming=edge.closureTiming;item.dataset.direction=edge.direction;item.dataset.closedAtEnd=String(edge.closedAtEnd);
     item.dataset.attribution=edge.attribution;item.dataset.closedInStep=String(edge.closedInStep);item.dataset.closedBeforeStep=String(edge.closedBeforeStep);item.dataset.actuallyClosed=String(edge.actuallyClosed);
     researchLink(item,edge.id);add(item,'span',' · '+({self:'자기 폐쇄',bidirectional:'양방향',oneway:'일방향'}[edge.direction]||edge.direction)+' · 최초 폐쇄 '+(edge.firstClosedAt==null?'없음':'#'+(edge.firstClosedAt+1))+' · 마지막 재개방 '+(edge.reopenedAt==null?'없음':'#'+(edge.reopenedAt+1))+' · 종료 시 '+(edge.closedAtEnd?'폐쇄':'미폐쇄')+' · '+({ 'new-in-step':'이 연구 단계에서 새로 폐쇄 확인','already-closed':'이전부터 폐쇄','closed-after':'나중에 폐쇄','not-closed':'폐쇄되지 않음'}[edge.closureTiming]||edge.closureTiming)+(edge.attribution==='shared-transition'?' · 복수 연구 동시 처리, 개별 원인 미확정':''));
    }
   }
   host.dataset.branchProofStatus='matched';
  }catch(error){if(host.isConnected){content.textContent='저장 분기 검증 미해결: '+error.message;host.dataset.branchProofStatus='unresolved';}}
 };
 host.addEventListener('toggle',check);void check();
}
