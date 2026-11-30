// Explicit receipt of indexed deterministic item rewards. Legacy witness traces
// are unchanged unless a receipt step is selected. Not a calendar simulation:
// research spawned items require a transfer; receipt assumes delivery occurred.
const arr=x=>Array.isArray(x)?x:[];
const cache=new WeakMap();
const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
const own=(o,k)=>Object.hasOwn(o,k)?Number(o[k]):0;
function rewardIndex(data){
  if(cache.has(data))return cache.get(data);
  const research=new Map(),event=new Map();
  for(const [item,supply] of Object.entries(data.itemSupply||{})){
    if(!supply?.exists)continue;
    for(const g of arr(supply.researchGrants)){
      if(!g.research||!valid(g.count)||!data.researchRules?.[g.research])continue;
      const items=research.get(g.research)||{};
      // The flattened index may collapse duplicates between spawnedItem and
      // spawnedItemList. Credit only the indexed minimum, never sum duplicates.
      items[item]=Math.max(own(items,item),g.count);research.set(g.research,items);
    }
    for(const g of arr(supply.eventGrants)){
      if(!g.event)continue;
      const fixed=arr(g.grants).filter(x=>['every','everyMulti'].includes(x.mode));
      if(!fixed.length||fixed.some(x=>!valid(x.count)))continue;
      const n=fixed.reduce((a,x)=>a+x.count,0);if(!valid(n))continue;
      const entry=event.get(g.event)||new Map();
      const old=entry.get(item);
      entry.set(item,{count:Math.max(old?.count||0,n),scriptIds:[...new Set([...arr(old?.scriptIds),...arr(g.scriptIds)])]});
      event.set(g.event,entry);
    }
  }
  const result={research,event};cache.set(data,result);return result;
}
function directLabSource(history,i){
  const row=history[i],s=row?.step;if(!s)return null;
  if(s.type==='research'&&row.trace.added.includes(s.id))return s.id;
  // A lab completion with a pending pre-source free award adds its original
  // topic only in the subsequent freeResearch step. Do not credit the free
  // topic itself, lookup or zero-cost cascades without exact primary proof.
  if(s.type==='freeResearch'&&row.trace.added.includes(s.source)&&
    history[i-1]?.step?.type==='research'&&history[i-1].step.id===s.source&&
    !history[i-1].trace.added.includes(s.source))return s.source;
  return null;
}
function receiptFor(data,history,index){
  const h=history[index],s=h?.step;if(!s)return null;
  const ix=rewardIndex(data),research=directLabSource(history,index);
  if(research&&ix.research.has(research)){
    return {sourceType:'research',source:research,items:ix.research.get(research),
      receiptKey:'research:'+research,sourceIndex:index};
  }
  if((s.type==='eventResearch'||s.type==='eventItem')&&ix.event.has(s.event)){
    const items={};
    for(const [id,g] of ix.event.get(s.event))if(g.scriptIds.includes(s.script))items[id]=g.count;
    if(Object.keys(items).length)return {sourceType:'event',source:s.event,script:s.script,items,
      // Deliberately one credit per event ID even for repeatable events.
      receiptKey:'event:'+s.event,sourceIndex:index};
  }
  return null;
}
export function availableItemRewards(data,history,world){
  if(world.pendingFree)return [];
  const seen=new Set(history.filter(h=>h.step.type==='collectItemReward').map(h=>h.step.receiptKey));
  const result=[];
  for(let i=0;i<history.length;i++){
    const r=receiptFor(data,history,i);
    if(!r||seen.has(r.receiptKey))continue;
    seen.add(r.receiptKey);
    result.push({...r,step:{type:'collectItemReward',sourceType:r.sourceType,source:r.source,sourceIndex:i,
      ...(r.script?{script:r.script}:{}),receiptKey:r.receiptKey,assumeDelivery:true}});
  }
  return result;
}
export function applyItemReward(data,history,world,step,clone){
  if(world.pendingFree)return {ok:false,reason:'무료 연구 지급 처리 전 보상 수령 불가'};
  if(step.assumeDelivery!==true||!Number.isSafeInteger(step.sourceIndex)||step.sourceIndex<0)
    return {ok:false,reason:'보상 수령/운송 완료 가정과 출처 단계 필요'};
  const r=availableItemRewards(data,history,world).find(x=>x.receiptKey===step.receiptKey&&x.sourceIndex===step.sourceIndex);
  if(!r||r.source!==step.source||r.sourceType!==step.sourceType||r.script!==step.script)
    return {ok:false,reason:'원천 연구·이벤트 지급 근거 없음 또는 이미 수령'};
  const next=clone(world);
  for(const [id,n] of Object.entries(r.items)){
    const total=own(next.items,id)+n;
    if(!valid(n)||!Number.isSafeInteger(total)||total<0)return {ok:false,reason:'잘못된 보상 재고'};
    next.items[id]=total;
  }
  return {ok:true,world:next,assumed:true,notes:[
    '원천 '+r.source+'의 색인된 고정 아이템 보상: '+Object.entries(r.items).map(([id,n])=>id+' ×'+n).join(', '),
    '보상 배송/수령 시점 가정; 누락된 부수 보상 및 실제 8.7.1 전송 시점 미검증. 확률 보상 미포함'
  ]};
}
