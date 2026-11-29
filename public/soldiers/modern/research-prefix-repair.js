// Conservative candidate production; never replaces canonical action hashes or claims final admission.
// applyStep must be the existing origin-witness adapter (including sample consumption).
// Only ordinary lab research inside an uninterrupted lab block may be moved.
export function repairResearchPrefix(actions,data,{initial,applyStep,maxAttempts=8000,maxDepth=64}={}){
 const arr=x=>Array.isArray(x)?x:[];
 const rules=data?.researchRules||{};
 if(!Array.isArray(actions)||!initial||typeof applyStep!=='function')throw Error('전체 행동 원장과 명시적 시작 상태, 기존 재생기 필요');
 const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
 const idOf=a=>a?.type==='research'||a?.type==='repeatResearch'?a.id:['eventResearch','missionResearch','freeResearch'].includes(a?.type)?a.research:null;
 const ordinary=a=>a?.type==='research'&&typeof a.id==='string';
 const safeRule=r=>r&&typeof r.cost==='number'&&r.cost>0&&!arr(r.requires).length&&!arr(r.getOneFree).length&&!Object.values(r.getOneFreeProtected||{}).some(v=>arr(v).length)&&!r.lookup&&!arr(r.disables).length&&!arr(r.reenables).length;
 let attempts=0;
 const run=(w,a)=>++attempts>maxAttempts?{ok:false,reason:'재생 예산 초과'}:applyStep(w,a,data);
 const future=new Map();
 actions.forEach((a,i)=>{const id=idOf(a);if(id){if(!future.has(id))future.set(id,[]);future.get(id).push(i);}});
 const consumed=new Set(),output=[],changes=[];
 let world=initial,conditional=false;
 function status(kind,failedAt=null,reason=null){
  return {kind,failedAt,reason,actions:output.map(x=>x.action),rows:output,changes,world,conditional,attempts,originalCount:actions.length,unprocessed:failedAt===null?0:actions.length-failedAt,finalAdmission:false};
 }
 function missing(w,id){
  const r=rules[id];
  if(!r||Object.entries(rules).some(([src,rule])=>active(w,src)&&arr(rule.unlocks).includes(id)))return [];
  return arr(r.dependencies).filter(dep=>!active(w,dep));
 }
 function eligibleBlock(at){let end=at+1;while(end<actions.length&&ordinary(actions[end]))end++;return end;}
 for(let i=0;i<actions.length;i++){
  if(consumed.has(i))continue;
  const a=actions[i];
  const direct=run(world,a);
  if(direct.ok){
   world=direct.world;conditional||=!!direct.assumed;
   output.push({action:a,originalIndex:i,kind:'original'});
   continue;
  }
  if(!ordinary(a)||world.pendingFree||!rules[a.id]||!missing(world,a.id).length)
   return status('blocked',i,direct.reason||'원본 행동 재생 실패');
  let trial=world,localConditional=false;
  const localRows=[],localChanges=[],moved=new Set(),visiting=new Set();
  const end=eligibleBlock(i);
  function fill(id,depth){
   if(active(trial,id))return null;
   if(depth>maxDepth||visiting.has(id))return '순환 선행 연구 또는 깊이 제한: '+id;
   if(trial.disabled.has(id))return '폐쇄된 선행 연구: '+id;
   if(!safeRule(rules[id]))return '수동 양수 연구로 안전하게 보충할 수 없음: '+id;
   const records=(future.get(id)||[]).filter(j=>j>=i&&!consumed.has(j)&&!moved.has(j));
   let from=null;
   if(records.length){
    if(records.length!==1||records[0]<=i||records[0]>=end||!ordinary(actions[records[0]]))return '기존 지급·반복·비연구 경계를 넘어 이동할 수 없음: '+id;
    from=records[0];
   }
   visiting.add(id);
   for(const dep of missing(trial,id)){const error=fill(dep,depth+1);if(error){visiting.delete(id);return error;}}
   visiting.delete(id);
   if(active(trial,id))return null;
   if(trial.pendingFree)return '무료 연구 지급 대기 중: '+id;
   const step=from===null?{type:'research',id}:actions[from];
   const result=run(trial,step);
   if(!result.ok)return result.reason||'선행 연구 실행 불가: '+id;
   if(result.world.pendingFree||!active(result.world,id))return '선행 연구 완료 또는 무료 보상 상태 미확정: '+id;
   trial=result.world;localConditional||=!!result.assumed;
   if(from!==null)moved.add(from);
   const kind=from===null?'inserted':'moved';
   localRows.push({action:step,originalIndex:from,kind,before:i});
   localChanges.push({kind,id,before:i,from});
   return null;
  }
  let why=null;
  for(const dep of missing(trial,a.id)){why=fill(dep,0);if(why)break;}
  if(why)return status('blocked',i,why+' / 원본: '+(direct.reason||''));
  const retry=run(trial,a);
  if(!retry.ok)return status('blocked',i,retry.reason||'보충 후에도 원본 행동 실행 불가');
  world=retry.world;conditional||=localConditional||!!retry.assumed;
  for(const j of moved)consumed.add(j);
  output.push(...localRows,{action:a,originalIndex:i,kind:'original'});
  changes.push(...localChanges);
 }
 if(world.pendingFree)return status('blocked',actions.length,'마지막 무료 연구 지급 미처리');
 return status(changes.length?'repaired':'unchanged');
}
