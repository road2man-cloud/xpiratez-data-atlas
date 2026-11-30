// Current-session status of the canonical chronology replay.
// Never promotes a repaired display path to an original career proof.
export const replayStatusLabels={
 pending:'시간순 미재생',running:'시간순 재생 중',replayed:'원본 행동 순차 재생 통과 (조건부)',
 repaired:'보충 경로 재생 통과 · 원본 종결 미재인증',unresolved:'시간순 미해결',
 unavailable:'전체 행동 원장 미연결',notApplicable:'출생 기준 / 시간순 비교 대상 아님'
};
export function classifyCareerReplay(result,{full=true}={}){
 const history=Array.isArray(result?.history)?result.history:[];
 const repairs=Array.isArray(result?.repairChanges)?result.repairChanges.length:0;
 if(!full||result?.kind!=='conditional-replayed')return {
  kind:'unresolved',actions:history.length,repairs,
  failedAt:Number.isInteger(result?.failedAt)?result.failedAt:null,
  reason:result?.reason||(!full?'전체 행동 원장이 없으므로 연구 접두부만 표시':'시간순 재생 미해결')
 };
 return {kind:repairs?'repaired':'replayed',actions:history.length,repairs,failedAt:null,reason:null};
}
export function createCareerReplayTracker({load,replay,onChange=()=>{},maxDetails=12}){
 const states=new Map(),details=new Map(),pending=new Map();
 const key=row=>String(row.key||row.id)+'|'+String(row.hash||'');
 const state=row=>states.get(key(row))||{kind:'pending'};
 function set(row,status){states.set(key(row),status);onChange(row,status);}
 function remember(k,v){details.delete(k);details.set(k,v);while(details.size>maxDetails)details.delete(details.keys().next().value);}
 async function resolve(row,provided){
  const k=key(row);
  if(details.has(k)){const v=details.get(k);remember(k,v);return v;}
  if(pending.has(k))return pending.get(k);
  set(row,{kind:'running'});
  const task=Promise.resolve().then(async()=>{
   const input=provided??await load(row);
   if(!input||!Array.isArray(input.actions)){
    const status={kind:'unavailable',reason:'전체 행동 원장 미연결'};
    const result={kind:'unresolved',history:[],reason:status.reason,actualGameCertified:false,finalAdmission:false};
    const value={result,status};set(row,status);remember(k,value);return value;
   }
   let result=await replay(input.actions,{contextual:input.contextual!==false,row:input.row,saved:input.saved,full:input.full});
   if(input.full===false)result={...result,kind:'unresolved',reason:'연구 전용 색인에 모집·자원·훈련 전체 행동이 없음. '+(result.reason||'전체 경로 미재생')};
   const status=classifyCareerReplay(result,{full:input.full!==false});
   const value={result,status};set(row,status);remember(k,value);return value;
  }).catch(error=>{
   const status={kind:'unavailable',reason:String(error?.message||error)};
   set(row,status);
   return {status,result:{kind:'unresolved',history:[],reason:status.reason,actualGameCertified:false,finalAdmission:false}};
  }).finally(()=>pending.delete(k));
  pending.set(k,task);return task;
 }
 return {key,state,resolve};
}
export function describeCareerReplay(status){
 const s=status||{kind:'pending'};
 return (replayStatusLabels[s.kind]||replayStatusLabels.unresolved)+
  (Number.isInteger(s.failedAt)?' · 원본 행동 #'+s.failedAt+'에서 중단':'')+
  (s.repairs?' · 보충 '+s.repairs+'건':'');
}
