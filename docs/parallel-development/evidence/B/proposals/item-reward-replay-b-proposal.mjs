// Explicit receipt of indexed deterministic item rewards. Legacy witness traces
// are unchanged unless a receipt step is selected. Not a calendar simulation:
// research spawned items require a transfer; receipt assumes delivery occurred.
import {itemOnlyEventScript} from '../../soldiers/modern/item-only-event.js?v=20261204-weighted-repeat';
const arr=x=>Array.isArray(x)?x:[];
const cache=new WeakMap();
const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
const own=(o,k)=>Object.hasOwn(o,k)?Number(o[k]):0;
// Narrow, source-pinned randomMulti support for STR_SACRIFICES only.
// Each chip ID selects one whole correlated outcome, not an arbitrary amount.
// The D chip is absent from the legacy itemSupply projection but exists in
// the source catalog and in the hash-verified raw event (follow-up 14).
const sacrifice='STR_SACRIFICES';
const sacrificeChoices=[
 ['STR_CREDIT_CHIP_D',20,5],['STR_CREDIT_CHIP_M',12,3],
 ['STR_CREDIT_CHIP_00',7,2],['STR_CREDIT_CHIP_01',3,1]
];
function sacrificeBundles(data){
 if(data.meta?.mod?.version!=='v.o2'||
    data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||
    !arr(data.meta?.source?.rules).some(x=>x.file==='Piratez_Events.rul'&&x.sha256==='00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6')||
    !(data.sourceItemIds instanceof Set))return null;
 const blessing='STR_MUTANT_BLESSINGS',ids=[blessing,...sacrificeChoices.map(([id])=>id)];
 if(!ids.every(id=>data.sourceItemIds.has(id)))return null;
 const script=itemOnlyEventScript(data,sacrifice,sacrifice);
 if(!script||script.mode!=='weighted'||script.executionOdds!==75||
    script.researchPositive?.length!==1||script.researchPositive[0]!=='STR_CROWNING_UC'||
    script.monthWeights?.length!==1||script.monthWeights[0].month!==0||
    script.monthWeights[0].weight!==100||script.monthWeights[0].totalWeight!==100||
    Object.values(data.eventResearchSources||{}).some(rows=>arr(rows).some(r=>r.event===sacrifice)))return null;
 const exact=(item,counts,allowAbsent=false)=>{
   const rows=arr(data.itemSupply?.[item]?.eventGrants).filter(x=>x.event===sacrifice);
   if(!rows.length)return allowAbsent;
   if(rows.length!==1)return false;
   const g=rows[0],actual=arr(g.grants);
   return g.scriptIds?.length===1&&g.scriptIds[0]===sacrifice&&
     (g.directResearchAwards==null||Array.isArray(g.directResearchAwards)&&!g.directResearchAwards.length)&&
     actual.length===counts.length&&actual.every((x,i)=>x.mode==='randomMulti'&&x.choices===4&&x.count===counts[i]);
 };
 if(!exact(blessing,[5,3,2,1])||!sacrificeChoices.every(([id,n],i)=>exact(id,[n],i===0)))return null;
 // Do not mix this mutually exclusive bundle pool with an unexpected
 // randomOneOf or additional randomMulti projection.
 for(const [id,s] of Object.entries(data.itemSupply||{}))for(const g of arr(s.eventGrants)){
  if(g.event===sacrifice&&arr(g.grants).some(x=>x.mode==='randomOneOf'||x.mode==='randomMulti'&&!ids.includes(id)))return null;
 }
 return new Map(sacrificeChoices.map(([id,n,b])=>[id,{[id]:n,[blessing]:b}]));
}
function rewardIndex(data){
  if(cache.has(data))return cache.get(data);
  const research=new Map(),event=new Map(),randomOne=new Map();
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
      // A randomItemList chooses one indexed member, not every member.
      // Preserve deterministic legacy receipts unless an explicit outcome is selected.
      if(arr(g.grants).some(x=>x.mode==='randomOneOf'&&valid(x.choices))&&arr(g.scriptIds).length){
        const items=randomOne.get(g.event)||new Map();
        items.set(item,[...new Set([...arr(items.get(item)),...arr(g.scriptIds)])]);randomOne.set(g.event,items);
      }
      const fixed=arr(g.grants).filter(x=>['every','everyMulti'].includes(x.mode));
      if(!fixed.length||fixed.some(x=>!valid(x.count)))continue;
      const n=fixed.reduce((a,x)=>a+x.count,0);if(!valid(n))continue;
      const entry=event.get(g.event)||new Map();
      const old=entry.get(item);
      entry.set(item,{count:Math.max(old?.count||0,n),scriptIds:[...new Set([...arr(old?.scriptIds),...arr(g.scriptIds)])]});
      event.set(g.event,entry);
    }
  }
  const result={research,event,randomOne,sacrificeBundles:sacrificeBundles(data)};cache.set(data,result);return result;
}
// GeoscapeState::time1Day schedules primary research side effects after
// processing both the lab topic and its directly drawn free topic. A
// discovery flag is neither necessary (repeatable/blocked source) nor
// sufficient (lookup/zero queue). The completion action is the evidence.
// Retain the original first direct-lab receipt key for existing ledgers.
const labStep=s=>s?.type==='research'||s?.type==='repeatResearch';
function legacyLabSource(history,i){
 const row=history[i],s=row?.step;if(!s)return null;
 if(s.type==='research'&&arr(row.trace?.added).includes(s.id))return s.id;
 const prev=history[i-1];
 if(s.type==='freeResearch'&&arr(row.trace?.added).includes(s.source)&&
   prev?.step?.type==='research'&&prev.step.id===s.source&&!arr(prev.trace?.added).includes(s.source))return s.source;
 return null;
}
function donePreviousEvent(row,id){return arr(row.chronology).some(e=>e.id===id&&e.method==='event'&&['complete','repeat'].includes(e.kind));}
function primaryResearchSources(history,i){
 const row=history[i],s=row?.step,events=row?.chronology;
 if(!s)return [];
 // Older trace-only consumers retain their original conservative contract.
 if(!Array.isArray(events)){const old=legacyLabSource(history,i);return old?[old]:[];}
 const done=(id,method)=>events.some(e=>e.id===id&&e.method===method&&['complete','repeat'].includes(e.kind));
 if(labStep(s))return done(s.id,'research')?[s.id]:[];
 // GeoscapeEventState calls handlePrimaryResearchSideEffects for its
 // selected research and direct free award, after the draw. Mission rewards
 // follow another engine path and do not imply these side effects.
 if(s.type==='eventResearch')return done(s.research,'event')&&!events.some(e=>e.kind==='free-pending'&&e.id===s.research&&e.phase==='after-source')?[s.research]:[];
 if(s.type!=='freeResearch')return [];
 const previous=history[i-1];
 const before=labStep(previous?.step)&&previous.step.id===s.source&&
   arr(previous.chronology).some(e=>e.kind==='free-pending'&&e.id===s.source&&e.phase==='before-source');
 const after=previous?.step?.type==='eventResearch'&&previous.step.research===s.source&&
   arr(previous.chronology).some(e=>e.kind==='free-pending'&&e.id===s.source&&e.phase==='after-source'&&donePreviousEvent(previous,s.source));
 if(!done(s.research,'free'))return [];
 if(after)return [...new Set([s.source,s.research])];
 if(!before)return [];
 const sourceProcessed=done(s.source,'lab-after-free')||events.some(e=>e.id===s.source&&e.kind==='source-blocked');
 if(!sourceProcessed)return [];
 // OXCE deduplicates the primary side-effect topics for the completion batch.
 return [...new Set([s.source,s.research])];
}
function researchReceiptRows(data,history){
 const ix=rewardIndex(data),legacyKeys=new Set(),occurrences=new Map(),result=[];
 for(let i=0;i<history.length;i++){
  const old=legacyLabSource(history,i);
  for(const id of primaryResearchSources(history,i)){
   const n=(occurrences.get(id)||0)+1;occurrences.set(id,n);
   if(!ix.research.has(id))continue;
   const legacy=old===id&&!legacyKeys.has(id);
   if(legacy)legacyKeys.add(id);
   result.push({sourceType:'research',source:id,items:ix.research.get(id),
    receiptKey:'research:'+id+(legacy?'':':run:'+n),sourceIndex:i,occurrence:n});
  }
 }
 return result;
}
function eventReceiptFor(data,history,index){
 const s=history[index]?.step;if(!s)return null;
 const ix=rewardIndex(data);
 if((s.type==='eventResearch'||s.type==='eventItem')&&(ix.event.has(s.event)||ix.randomOne.has(s.event))){
  const items={};
  for(const [id,g] of ix.event.get(s.event)||[])if(g.scriptIds.includes(s.script))items[id]=g.count;
  const randomItems=[...(ix.randomOne.get(s.event)||[])].filter(([,scripts])=>scripts.includes(s.script)).map(([id])=>id);
  const bundles=s.event===sacrifice&&s.script===sacrifice&&s.type==='eventItem'?ix.sacrificeBundles:null;
  if(Object.keys(items).length||randomItems.length)return {sourceType:'event',source:s.event,script:s.script,items,randomItems,bundles,
   sourceIndex:index};
 }
 return null;
}
export function availableItemRewards(data,history,world,randomItem=null){
 if(world.pendingFree)return [];
 const claimed=new Map(history.filter(h=>h.step?.type==='collectItemReward').map(h=>[h.step.receiptKey,h.step]));
 const seen=new Set(claimed.keys());
 const candidates=researchReceiptRows(data,history);
 // Preserve the legacy first receipt key, but a separately replayed
 // research event occurrence also transfers its fixed items (OXCE
 // GeoscapeEventState). The replay, not a guessed repeat count, proves
 // that the occurrence was accepted. Weighted item-only scripts also need a
 // distinct replayed occurrence before any additional receipt is credited.
 const occurrences=new Map();
 for(let i=0;i<history.length;i++){
  const r=eventReceiptFor(data,history,i);if(!r)continue;
  const n=(occurrences.get(r.source)||0)+1;
  const row=history[i];
  if(n>1){
   const researchRepeat=row.step.type==='eventResearch'&&donePreviousEvent(row,row.step.research);
   const itemRepeat=row.step.type==='eventItem'&&itemOnlyEventScript(data,r.source,r.script)?.mode==='weighted'&&
    Number(world.generatedEvents?.[r.source]||0)>=n;
   if(!researchRepeat&&!itemRepeat)continue;
  }
  occurrences.set(r.source,n);
  const bundle=typeof randomItem==='string'?r.bundles?.get(randomItem):null;
  const selected=!!bundle||typeof randomItem==='string'&&r.randomItems.includes(randomItem);
  if(!selected&&!Object.keys(r.items).length)continue;
  const {randomItems,bundles,...receipt}=r;
  const randomItemsAwarded=bundle||{[randomItem]:1};
  const withFixed=()=>{const out={...r.items};for(const [id,n] of Object.entries(randomItemsAwarded))out[id]=own(out,id)+n;return out;};
  const baseKey='event:'+r.source+(n===1?'':':run:'+n);
  const baseClaim=claimed.get(baseKey);
  if(baseClaim){
   // Fixed-only receipts have not selected an indexed random outcome.
   // Record the conditional outstanding draw separately, never re-credit
   // deterministic items or replace an already specified random outcome.
   if(selected&&baseClaim.randomItem===undefined&&baseClaim.sourceType==='event'&&
      baseClaim.source===r.source&&baseClaim.script===r.script&&baseClaim.sourceIndex===i)
    candidates.push({...receipt,randomItem,items:randomItemsAwarded,receiptKey:baseKey+(bundle?':randomMulti':':randomOneOf')});
   continue;
  }
  candidates.push({...receipt,...(selected?{randomItem,items:withFixed()}:{}),receiptKey:baseKey});
 }
 candidates.sort((a,b)=>a.sourceIndex-b.sourceIndex);
 const result=[];
 for(const r of candidates){
  if(seen.has(r.receiptKey))continue;
  seen.add(r.receiptKey);
  result.push({...r,step:{type:'collectItemReward',sourceType:r.sourceType,source:r.source,sourceIndex:r.sourceIndex,
   ...(r.script?{script:r.script}:{}),...(r.randomItem?{randomItem:r.randomItem,assumeOutcome:true}:{}),receiptKey:r.receiptKey,assumeDelivery:true}});
 }
 return result;
}
export function applyItemReward(data,history,world,step,clone){
  if(world.pendingFree)return {ok:false,reason:'무료 연구 지급 처리 전 보상 수령 불가'};
  if(step.assumeDelivery!==true||!Number.isSafeInteger(step.sourceIndex)||step.sourceIndex<0)
    return {ok:false,reason:'보상 수령/운송 완료 가정과 출처 단계 필요'};
  if(step.randomItem!==undefined&&(typeof step.randomItem!=='string'||step.assumeOutcome!==true))
    return {ok:false,reason:'확률 이벤트 보상에는 명시적 결과 가정 필요'};
  const r=availableItemRewards(data,history,world,step.randomItem).find(x=>x.receiptKey===step.receiptKey&&x.sourceIndex===step.sourceIndex&&x.randomItem===step.randomItem);
  if(!r||r.source!==step.source||r.sourceType!==step.sourceType||r.script!==step.script)
    return {ok:false,reason:'원천 연구·이벤트 지급 근거 없음 또는 이미 수령'};
  const next=clone(world);
  for(const [id,n] of Object.entries(r.items)){
    const total=own(next.items,id)+n;
    if(!valid(n)||!Number.isSafeInteger(total)||total<0)return {ok:false,reason:'잘못된 보상 재고'};
    next.items[id]=total;
  }
  return {ok:true,world:next,assumed:true,notes:[
    '원천 '+r.source+'의 색인된 아이템 보상: '+Object.entries(r.items).map(([id,n])=>id+' ×'+n).join(', '),
    ...(r.randomItem&&r.source===sacrifice&&sacrificeBundles(data)?.has(r.randomItem)?['Conditional randomMultiItemList bundle: '+r.randomItem]:r.randomItem?['색인 randomItemList 중 한 항목의 조건부 결과 가정: '+r.randomItem]:[]),
    '보상 배송/수령 시점 가정; 미색인 부수 보상 및 실제 8.7.1 전송 시점 미검증. 다른 확률 보상 미포함'
  ]};
}
