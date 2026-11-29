// Per-step, source-backed cap and reset audit for any registered origin path.
// No speculative final stat is produced. Source body identity is followed
// chronologically, so an earlier body's cap is never replaced retroactively.
const KEYS=Object.freeze(["tu","stamina","health","bravery","reactions","firing",
  "throwing","melee","strength","psiStrength","psiSkill","mana"]);
const nonzero=x=>Number.isFinite(Number(x))&&Number(x)!==0;
export function trainingOrderEvidence(profile,candidate,data){
  if(!profile||!candidate||!data)return {kind:"unverified",reason:"경로 원본 누락"};
  const transforms=(candidate.steps||[]).filter(step=>step.type==="transform").map(step=>step.transform);
  if(JSON.stringify(transforms)!==JSON.stringify(candidate.transforms||[]))
    return {kind:"unverified",reason:"변신 순서와 증거 단계 불일치"};
  const rules=new Map((data.transformations||[]).map(rule=>[rule.id,rule]));
  const bodies=new Map((data.soldiers||[]).map(body=>[body.id,body]));
  const stages=[];
  let bodyId=profile.soldierType;
  if(!bodies.has(bodyId))return {kind:"unverified",reason:"원본 출생 병종 없음"};
  for(const id of transforms){
    const rule=rules.get(id),source=bodies.get(bodyId);
    if(!rule)return {kind:"unverified",reason:"미색인 시술: "+id};
    if(!(rule.allowedSoldierTypes||[]).includes(bodyId))
      return {kind:"unverified",reason:"입력 병종과 변신 규칙 불일치: "+id+"/"+bodyId};
    const targetId=rule.producedSoldierType||bodyId,target=bodies.get(targetId);
    if(!target)return {kind:"unverified",reason:"변신 산출 병종 원본 없음: "+id};
    const upper=rule.upperBoundAtMaxStats?"maxStats":
      rule.upperBoundAtStatCaps?"statCaps":null;
    const soft=Number(rule.upperBoundType)===1||
      ((rule.upperBoundType==null||Number(rule.upperBoundType)===0)&&bodyId===targetId);
    const affected=KEYS.filter(k=>nonzero(rule.flatOverallStatChange?.[k])||
      nonzero(rule.traitStats?.[k])||
      nonzero(rule.flatMin?.[k])||nonzero(rule.flatMax?.[k])||
      nonzero(rule.percentOverallStatChange?.[k])||
      nonzero(rule.percentGainedStatChange?.[k])||
      nonzero(rule.percentMin?.[k])||nonzero(rule.percentMax?.[k])||
      nonzero(rule.percentGainedMin?.[k])||nonzero(rule.percentGainedMax?.[k])||
      Boolean(rule.rerollStats?.[k]));
    const random=KEYS.some(k=>
      Number(rule.flatMin?.[k]||0)!==Number(rule.flatMax?.[k]||0)||
      Number(rule.percentMin?.[k]||0)!==Number(rule.percentMax?.[k]||0)||
      Number(rule.percentGainedMin?.[k]||0)!==Number(rule.percentGainedMax?.[k]||0)||
      Boolean(rule.rerollStats?.[k]));
    stages.push({id,from:bodyId,to:targetId,upper,
      soft:upper?soft:null,
      lower:rule.lowerBoundAtMinStats===true,
      reset:rule.reset===true,
      removed:[...(rule.removeTransformations||[])],
      requiredResearch:[...(rule.requires||[])],
      affected,random,
      changes:Object.fromEntries(affected.map(k=>[k,{
        flat:rule.flatOverallStatChange?.[k]||0,
        bonus:rule.traitStats?.[k]||0,
        flatRange:[rule.flatMin?.[k]||0,rule.flatMax?.[k]||0],
        percentOverall:rule.percentOverallStatChange?.[k]||0,
        percentRange:[rule.percentMin?.[k]||0,rule.percentMax?.[k]||0],
        percentGained:rule.percentGainedStatChange?.[k]||0,
        percentGainedRange:[rule.percentGainedMin?.[k]||0,rule.percentGainedMax?.[k]||0],
        reroll:Boolean(rule.rerollStats?.[k]),
        max:upper?target[upper]?.[k]:null,
        previousCap:source.statCaps?.[k],
        nextCap:target.statCaps?.[k]
      }])), 
      originalSource:rule.sourceFiles||[]
    });
    bodyId=targetId;
  }
  return {kind:"ready",stages,finalType:bodyId};
}

// The required history is a partial order, not the order of IDs in YAML.
// Enumerate bounded, single-execution orders; use the same history mutation
// semantics as applyTransformation. This is NOT a soldier-body/stat witness.
export function requiredTrainingResearchOrders(data,targetId,{maxOrders=8,maxVisits=2048}={}){
 const arr=x=>Array.isArray(x)?x:[],rules=new Map(arr(data?.transformations).map(r=>[r.id,r]));
 const fail=reason=>({kind:'unresolved',reason,orders:[],visits:0,truncated:false});
 const ids=new Set(),todo=[targetId];
 while(todo.length){
  const id=todo.pop();if(ids.has(id))continue;
  const rule=rules.get(id);if(!rule)return fail('필수 이전 훈련 원본 미색인: '+id);
  ids.add(id);todo.push(...arr(rule.requiredPreviousTransformations));
 }
 const cap=Math.max(1,Math.min(32,Math.floor(Number(maxOrders)||8)));
 const visitCap=Math.max(1,Math.min(10000,Math.floor(Number(maxVisits)||2048)));
 const sorted=[...ids].filter(id=>id!==targetId).sort().concat(targetId);
 const orders=[];let visits=0,truncated=false;
 function search(path,done,history){
  if(orders.length>=cap||visits>=visitCap){truncated=true;return;}
  visits++;
  for(const id of sorted){
   if(done.has(id))continue;
   if(orders.length>=cap||visits>=visitCap){truncated=true;return;}
   if(id===targetId&&done.size!==ids.size-1)continue;
   const t=rules.get(id);
   if(arr(t.requiredPreviousTransformations).some(x=>!history.has(x)))continue;
   if(arr(t.forbiddenPreviousTransformations).some(x=>history.has(x)))continue;
   const nextPath=[...path,id];
   if(id===targetId){orders.push(nextPath);continue;}
   // Producing an item retires this soldier; a clone does not inherit
   // transformation history. A reset/removal may invalidate later gates.
   if(t.producedItem)continue;
   const nextHistory=new Set(t.createsClone||t.reset?[]:history);
   if(!t.createsClone&&!t.reset)for(const x of arr(t.removeTransformations))nextHistory.delete(x);
   if(!t.createsClone)nextHistory.add(id);
   search(nextPath,new Set([...done,id]),nextHistory);
  }
 }
 search([],new Set(),new Set());
 const reason=orders.length?null:truncated?'필수 훈련 이력 순서 탐색 한도 도달':'필수 훈련 이력의 단회 실행 순서 미확보 (배제·초기화·순환 가능성)';
 return {kind:orders.length?'ready':'unresolved',reason,orders,visits,truncated,
  scope:'required-history-single-execution',required:[...ids],
  groups:orders.map(order=>order.map(id=>({label:(rules.get(id).koName||id)+' 이전 요구 연구',ids:[...new Set(arr(rules.get(id).requires))]})))};
}
