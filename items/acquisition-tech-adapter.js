// Legacy item acquisition paths use only v.o1.1.1 item/usage/recipe sources.
// Research prerequisites are delegated to the already-versioned research
// adapter, so no v.o2 preconditions are ever inserted by visualization.
import {createLegacyResearchTechAdapter} from '../research/acquisition-tech-adapter.js';
import {createLegacyFacilityTechAdapter} from '../facilities/legacy-acquisition-tech.js';

const list=x=>Array.isArray(x)?x:[];
const fmt=n=>Number(n).toLocaleString('ko-KR');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));
const make=(kind,id,props={})=>({kind,id,children:[],...props});
const amount=(share)=>typeof share==='number'&&Number.isFinite(share)?
  (share*100).toFixed(3).replace(/0+$/,'').replace(/\.$/,'')+'%':'미확인';
const modeLabel={fixed:'고정 산출',random:'랜덤 제조 후보',
  'random-list':'랜덤 단일 후보','random-bundle':'랜덤 묶음 후보'};

// A research goal can use the exact same cross-domain graph as an item goal.
// This lets a laboratory specimen recurse into its genuine item supply routes
// without switching pages or joining modern 2.1 rules into legacy 1.1.1.
export function createLegacyResearchAndItemTechAdapter(items,research,goalId){
  if(!research?.topics?.[goalId])throw Error('연구 원본에 없는 목표 ID: '+goalId);
  const fallback=Object.keys(items?.items||{})[0];
  if(!fallback)throw Error('연결할 아이템 획득 인덱스가 없습니다');
  const adapter=createLegacyItemTechAdapter(items,research,fallback);
  return {...adapter,root:{kind:'research',id:goalId,children:[]},
    notice:'X-Piratez '+research.meta.sourceVersion+
      ' 연구 ↔ 실물 아이템 ↔ 제조 ↔ 시설 통합 선행 경로입니다. 2.1 병종 DB와 원본 규칙을 혼합하지 않습니다. 실제 상점 재고·이벤트·임무 발생과 현재 세이브 조건은 별도 검증합니다.'};
}

// The chosen acquisition method is a single research milestone, not a
// union of independently reachable research topics or alternative producers.
// Adapt the indexed legacy script to the existing milestone engine. The
// event selector is an alternative, not a guarantee of occurrence or reward.
export function legacyEventResearchGroup(node,index,research){
 const scope='item-event-research-gates',fail=error=>({scope,error});
 const script=index.events?.[node.event]?.scripts?.[node.scriptIndex];
 if(!script||!Number.isSafeInteger(node.scriptIndex)||node.scriptIndex<0)return fail('이벤트 발생 스크립트 원본 미색인');
 const triggers=script.triggerMaps?.researchTriggers??[];
 if(!Array.isArray(triggers)||triggers.some(t=>!t||typeof t.id!=='string'||!t.id||typeof t.value!=='boolean'))
  return fail('이벤트 연구 트리거 형식 미확인');
 const ids=[...new Set(triggers.filter(t=>t.value).map(t=>t.id))];
 const blocked=[...new Set(triggers.filter(t=>!t.value).map(t=>t.id))];
 const missing=[...new Set([...ids,...blocked])].filter(id=>!Object.hasOwn(research.topics||{},id)||id==='STR_UNAVAILABLE');
 if(missing.length)return fail('미색인 또는 사용 불가 연구: '+missing.join(', '));
 if(ids.some(id=>blocked.includes(id)))return fail('동일 연구가 필수·금지 조건에 함께 지정됨');
 const c=script.conditions||{};
 const firstMonth=c.firstMonth??null,lastMonth=c.lastMonth??null,executionOdds=c.executionOdds??null;
 if((firstMonth!==null&&(!Number.isSafeInteger(firstMonth)||firstMonth<0))||
    (lastMonth!==null&&(!Number.isSafeInteger(lastMonth)||lastMonth< -1))||
    (executionOdds!==null&&(!Number.isFinite(executionOdds)||executionOdds<0||executionOdds>100)))
  return fail('이벤트 월 또는 실행 확률 원본 형식 미확인');
 const buckets=script.eventWeights??[],random=script.oneTimeRandomEvents?.entries??[],sequence=script.oneTimeSequentialEvents??[];
 if(!Array.isArray(buckets)||!Array.isArray(random)||!Array.isArray(sequence))return fail('이벤트 선택표 형식 미확인');
 const seen=new Set(),monthWeights=[];
 for(const row of buckets){
  if(!row||!/^\d+$/.test(String(row.bucket))||!Number.isSafeInteger(Number(row.bucket))||seen.has(Number(row.bucket))||!Array.isArray(row.entries)||
     row.entries.some(e=>!e||typeof e.eventId!=='string'||!Number.isFinite(e.weight)||e.weight<0))return fail('월별 이벤트 가중치 형식 미확인');
  const month=Number(row.bucket);seen.add(month);
  const target=row.entries.filter(e=>e.eventId===node.event);
  if(target.length>1)return fail('동일 월의 이벤트 가중치 중복');
  // Retain ALL buckets, even those that omit the target. Otherwise a
  // previous positive weight leaks into months where the event is absent.
  monthWeights.push({month,weight:target[0]?.weight??0});
 }
 const weighted=monthWeights.some(w=>w.weight>0);
 const randomTarget=random.filter(e=>e?.eventId===node.event);
 if(randomTarget.some(e=>!Number.isFinite(e.weight)||e.weight<0))return fail('일회성 이벤트 가중치 형식 미확인');
 const onceRandom=randomTarget.some(e=>e.weight>0);
 const sequenceIds=sequence.map(e=>typeof e==='string'?e:e?.eventId);
 if(sequenceIds.some(id=>typeof id!=='string'||!id)||new Set(sequenceIds).size!==sequenceIds.length)return fail('순차 이벤트 원본 순서 형식 미확인');
 const sequenceIndex=sequenceIds.indexOf(node.event),onceSequential=sequenceIndex>=0;
 const modes=[...(weighted?['weighted']:[]),...(onceRandom?['oneTimeRandom']:[]),...(onceSequential?['oneTimeSequential']:[])];
 if(!modes.length)return fail('선택표에 양수 가중치 또는 순차 이벤트 근거 없음');
 // Preserve each selection route independently. A one-time route cannot
 // silently bypass a weighted route's zero months.
 const labels={weighted:'월별 가중치',oneTimeRandom:'일회성 무작위',oneTimeSequential:'일회성 순차'};
 const alternatives=modes.map(mode=>({label:labels[mode],eventWindow:{
  firstMonth,lastMonth,executionOdds,mode,monthWeights:mode==='weighted'?monthWeights.slice().sort((a,b)=>a.month-b.month):[],
  ...(mode==='weighted'?{}:{eventId:node.event,oneTimeEarlier:mode==='oneTimeSequential'?sequenceIds.slice(0,sequenceIndex):[]})
 }}));
 return {scope,label:'선택 이벤트의 필수·금지 연구 및 발생 가능 월',ids,blocked,
  eventWindow:alternatives[0].eventWindow,eventAlternatives:alternatives,eventSelectionModes:modes};
}

// Both legacy manufacture detail and item acquisition use the same source bill.
export function legacyManufactureStock(recipe,items){
 if(!recipe||!Array.isArray(recipe.requiredItems))throw Error('제조 재료 원본 미색인');
 const totals=new Map();
 for(const row of recipe.requiredItems){
  if(!row||typeof row.id!=='string'||!row.id||!Object.hasOwn(items||{},row.id)||!Number.isSafeInteger(row.qty)||row.qty<1)
   throw Error('제조 재료 ID 또는 수량 미확인: '+(row?.id||'?'));
  const n=(totals.get(row.id)||0)+row.qty;
  if(!Number.isSafeInteger(n)||n>1000000)throw Error('제조 재료 수량 범위 초과: '+row.id);
  totals.set(row.id,n);
 }
 return Object.fromEntries(totals);
}
export function legacyAcquisitionResearchGroup(node,index,research){
 const n=node||{};
 if(n.sourceKind==='event-script')return legacyEventResearchGroup(n,index,research);
 let fields,label,scope,stock;
 if(n.sourceKind==='buy'){
  const item=index.items?.[n.owner];
  if(!item)return {error:'구매 아이템 원본 미색인'};
  if(!(Number(item.costBuy)>0))return {error:'원본 양수 구매가 미확인 · 구매 경로 미해결'};
  fields=[item.requires,item.requiresBuy];label='구매 일반·전용 동시 활성 연구 요구';scope='item-purchase-research-gates';
 }else if(n.sourceKind==='make'){
  const recipe=index.recipes?.[n.recipe];
  if(!recipe)return {error:'제조식 원본 미색인'};
  try{stock=legacyManufactureStock(recipe,index.items);}catch(e){return {error:e.message};}
  fields=[recipe.directRequires];label='선택 제조식 연구·재료 동시 확보';scope='manufacture-stock-gates';
 }else if(n.sourceKind==='facility-build'){
  const facility=index.facilities?.facilities?.[n.facility];
  if(!facility||!facility.available||facility.stateOnly)return {error:'일반 시설 건설 원본 경로 미확인'};
  fields=[facility.requires];label='선택 시설 건설 동시 활성 연구 요구';scope='facility-research-gates';
 }else return null;
 if(fields.some(ids=>!Array.isArray(ids)||ids.some(id=>typeof id!=='string'||!id)))
  return {error:'직접 요구 연구 필드 형식 미확인'};
 const ids=[...new Set(fields.flat())];
 const missing=ids.filter(id=>!Object.hasOwn(research.topics||{},id)||id==='STR_UNAVAILABLE');
 if(missing.length)return {error:'미색인 또는 사용 불가 연구: '+missing.join(', ')};
 return {label,ids,scope,...(stock?{items:stock}:{})};
}

// Project the existing, provenance-checked item index into the common
// specimen replay format. Cache per index: thousands of item detail views
// share the same supply data, and event hydration creates a separate copy.
const legacySupplyCache=new WeakMap();
export function legacyItemSupply(index){
 if(legacySupplyCache.has(index))return legacySupplyCache.get(index);
 const items=index.items||{},recipes=index.recipes||{},out={};
 const ids=x=>Array.isArray(x)&&x.every(id=>typeof id==='string'&&id.length>0);
 const qty=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
 for(const [id,item] of Object.entries(items)){
  const supply={exists:true,legacyPartialEventSupply:true,manufacture:[],randomManufacture:[]};
  // Do not silently drop explicit purchase restrictions. The existing
  // purchase replay does not track country pacts or monthly purchase logs.
  if(Number.isSafeInteger(item.costBuy)&&item.costBuy>0&&item.costBuy<=1000000000&&
     ids(item.requires)&&ids(item.requiresBuy)&&ids(item.requiresBuyBaseFunc)&&
     Object.hasOwn(item,'requiresBuyCountry')&&Object.hasOwn(item,'monthlyBuyLimit')){
   Object.assign(supply,{buyCost:item.costBuy,generalRequires:item.requires.slice(),buyRequires:item.requiresBuy.slice(),
    buyRequiresBaseFunc:item.requiresBuyBaseFunc.slice(),buyRequiresCountry:item.requiresBuyCountry,
    buyRequirements:item.monthlyBuyLimit==null?null:{monthlyBuyLimit:item.monthlyBuyLimit}});
  }
  // Only fixed output edges are executable. Random candidates are not
  // promoted into deterministic recipes. Shared replay groups the fixed edges.
  const edges=list(item.producers),seen=new Set();
  for(const edge of edges){
   if(edge.kind!=='fixed'||!qty(edge.qty)||typeof edge.id!=='string'||seen.has(edge.id))continue;
   const related=edges.filter(e=>e.id===edge.id);
   if(related.filter(e=>e.kind==='fixed').length!==1)continue;
   const r=recipes[edge.id];
   if(!r||!Number.isSafeInteger(r.cost)||r.cost<0||r.cost>1000000000||
      !ids(r.directRequires)||!ids(r.requiresBaseFunc)||!Array.isArray(r.requiredItems))continue;
   const materials={};let ok=true;
   for(const x of r.requiredItems){
    if(!x||typeof x.id!=='string'||!Object.hasOwn(items,x.id)||!qty(x.qty)){ok=false;break;}
    const n=(materials[x.id]||0)+x.qty;
    if(!qty(n)){ok=false;break;}materials[x.id]=n;
   }
   if(!ok)continue;
   seen.add(edge.id);
   supply.manufacture.push({id:edge.id,quantity:edge.qty,cost:r.cost,
    requires:r.directRequires.slice(),requiresBaseFunc:r.requiresBaseFunc.slice(),requiredItems:materials});
  }
  out[id]=supply;
 }
 legacySupplyCache.set(index,out);return out;
}

export function createLegacyItemTechAdapter(index,research,goalId){
  if(index?.meta?.schemaVersion!==1||!index?.items?.[goalId])
    throw Error('아이템 획득 인덱스의 버전 또는 ID가 잘못되었습니다: '+goalId);
  if(research?.meta?.schemaVersion!==1||
      research.meta.sourceVersion!==index.meta.sourceVersion||
      research.meta.sourceMetadataSha256!==index.meta.sourceMetadataSha256)
    throw Error('아이템·연구 원본 버전 또는 메타데이터 해시가 일치하지 않습니다');
  const items=index.items,recipes=index.recipes,cache=new Map();
  const facilityAdapter=createLegacyFacilityTechAdapter(index.facilities,index.meta);
  const name=id=>items[id]?.name||research.topics[id]?.name||index.events?.[id]?.name||id;
  const researchAdapter=id=>{
    if(!cache.has(id))cache.set(id,createLegacyResearchTechAdapter(research,id));
    return cache.get(id);
  };
  const ingredient=(id,qty)=>make('item',id,{qty,note:'제조 투입 재료 · 1회 ×'+fmt(qty)+'개 실물 필요'});
  const researchNode=id=>make('research',id,{topicId:id});
  const gate=(kind,id,note)=>make(kind,id,{note});
  const makerNode=(item,edge,i)=>make('and','MAKE:'+item+':'+i,{sourceKind:'make',
    owner:item,recipe:edge.id,quantity:edge.qty,output:edge});
  const eventNode=(item,edge,i)=>make('and','EVENT:'+item+':'+i,{sourceKind:'event',
    owner:item,event:edge.id,quantity:edge.qty,reward:edge});
  function expand(n){
    if(facilityAdapter.owns(n))return facilityAdapter.expand(n);
    if(n.kind==='research')return researchAdapter(n.id).expand(n);
    if(n.kind==='item'){
      const item=items[n.id];
      if(!item)return {node:n,relation:'chain',children:[
        gate('warning','UNINDEXED:'+n.id,'아이템 획득 데이터가 없으며 완료로 인정할 수 없습니다')]};
      const methods=[];
      if(item.costBuy!=null)methods.push(make('and','BUY:'+n.id,{
        sourceKind:'buy',owner:n.id}));
      if(item.producers.length>6)methods.push(make('or','PRODUCERS:'+n.id,{
        sourceKind:'make-options',owner:n.id}));
      else for(const [i,edge] of list(item.producers).entries())methods.push(makerNode(n.id,edge,i));
      if(item.grants.length>3)methods.push(make('or','EVENTS:'+n.id,{
        sourceKind:'event-options',owner:n.id}));
      else for(const [i,edge] of list(item.grants).entries())methods.push(eventNode(n.id,edge,i));
      if(!methods.length)methods.push(make('warning','NO_SOURCE:'+n.id,{
        sourceKind:'unknown',owner:n.id,note:'이 인덱스에서 입증된 상점/제조/이벤트 경로 없음 · 전장 노획/미션/상점 조건은 미색인'}));
      return {node:n,relation:methods.length>1?'or':'chain',children:methods};
    }
    if(n.sourceKind==='make-options')return {node:n,relation:'or',
      children:list(items[n.owner]?.producers).map((edge,i)=>makerNode(n.owner,edge,i))};
    if(n.sourceKind==='event-options')return {node:n,relation:'or',
      children:list(items[n.owner]?.grants).map((edge,i)=>eventNode(n.owner,edge,i))};
    if(n.sourceKind==='buy'){
      const item=items[n.owner];
      // OXCE PurchaseState's itemFilter checks both normal item unlocks
      // (requires) and purchase-specific unlocks (requiresBuy) together.
      // Merge shared research IDs without hiding either original source field.
      const buyResearch=new Map();
      for(const [field,ids] of [['requires',list(item.requires)],['requiresBuy',list(item.requiresBuy)]]){
        for(const id of ids){
          if(!buyResearch.has(id))buyResearch.set(id,[]);
          buyResearch.get(id).push(field);
        }
      }
      const children=[
        ...[...buyResearch].map(([id,fields])=>make('research',id,{
          topicId:id,purchaseGate:fields.join('+')})),
        ...list(item.requiresBuyBaseFunc).map(id=>make('facility-function',id))
      ];
      if(item.requiresBuyCountry)children.push(gate('condition','BUY_COUNTRY:'+n.owner,
        '구매 국가 조건 '+item.requiresBuyCountry+' · 실제 국가/진영 공급 여부 미검증'));
      if(item.transferTime!=null)children.push(gate('condition','DELIVERY:'+n.owner,
        '구매 후 수송 시간 원본 '+fmt(item.transferTime)+' · 물품 확보 시점과 별도'));
      if(item.monthlyBuyLimit!=null)children.push(gate('condition','BUY_MONTHLY:'+n.owner,
        '원본 월별 구매 상한 '+fmt(item.monthlyBuyLimit)+'개 · 이번 달 잔여 구매량은 현재 세이브에서 확인 필요'));
      // Any required research (requires OR requiresBuy) can require the
      // purchased item as its own lab specimen. This is a first-supply
      // cycle for the laboratory route, NOT proof of impossibility: free
      // research, event, manufacture, and tactical recovery may break it.
      const selfSpecimens=[...buyResearch.keys()].filter(id=>{
        const topic=research.topics[id];
        return topic?.needItem&&(topic.neededItem||id)===n.owner;
      });
      if(selfSpecimens.length){
        const otherSources=list(item.producers).length+list(item.grants).length;
        children.push(gate('warning','BUY_SPECIMEN_CYCLE:'+n.owner,
          '첫 획득 경로 순환 주의: 구매 선행 연구 '+selfSpecimens.map(name).join(', ')+
          '의 연구실 경로에 이 아이템 실물 표본이 필요함 · 구매만으로 최초 표본을 마련할 수 있다는 증거가 없음 · '+
          (otherSources?'색인된 제조/이벤트 대체 후보 '+fmt(otherSources)+'건(실제 달성 미확정)':'색인된 제조/이벤트 대체 후보 없음')+
          ' · 노획·임무·무료 연구 등 미확인 대체 경로가 있을 수 있으므로 불가능 확정 아님'));
      }
      children.push(gate('funds','PRICE:'+n.owner,
        '원본 기본 구매가 '+fmt(item.costBuy)+' · 엔진 결제 가격 조정(getBuyCostAdjusted) 가능 · 실제 자금 및 재고 미검증'));
      children.push(gate('warning','STOCK:'+n.owner,
        '판정: 구매 후보(가격 + 일반 해금 + 구매 전용 해금) · 공개 엔진 소스의 구매 필터와 대조했지만 정확한 OXCE 8.6 실행/현재 세이브의 상점 출현 및 재고 미검증 · 구매 확정 금지'));
      return {node:n,relation:'and',children};
    }
    if(n.sourceKind==='make'){
      const recipe=recipes[n.recipe];
      if(!recipe)return {node:n,relation:'chain',children:[
        gate('warning','MISSING_RECIPE:'+n.recipe,'원본 제조 조건이 확인되지 않음')]};
      const children=[
        ...list(recipe.directRequires).map(researchNode),
        ...list(recipe.requiresBaseFunc).map(x=>gate('facility-function',x,
          '제조식에서 요구하는 기지 기능 · 제공 시설 건설 경로는 별도 확인')),
        ...list(recipe.requiredItems).map(x=>ingredient(x.id,x.qty)),
        gate('funds','MANUFACTURE_COST:'+n.recipe,
          '제조 1회 비용 '+fmt(recipe.cost||0)+' · 작업량 '+fmt(recipe.time||0)+
          ' · 가동 인력 및 전체 실현성 별도 확인')
      ];
      if(n.output.kind==='random')
        children.push(gate('random','RANDOM_MAKE:'+n.recipe+':'+n.output.option,
          '제조 랜덤표 내부 선택 비중 '+amount(n.output.relativeShare)+
          ' · 제조 실행/재료 획득 확률이 아니며 지급 확정 아님'));
      return {node:n,relation:'and',children};
    }
    if(n.sourceKind==='event'){
      const e=n.reward,source=index.events?.[n.event];
      const children=[
        source?.scripts?.length?make('or','EVENT_TRIGGER:'+n.event,{
          sourceKind:'event-triggers',event:n.event}):
          gate('warning','EVENT_TRIGGER:'+n.event,
            '이 이벤트의 발생 스크립트를 확인하지 못함 · 발생 가능성 미검증'),
        gate('condition','EVENT_REWARD:'+n.event+':'+e.option,
          '이벤트 발생 조건에서 '+fmt(e.qty)+'개 지급 후보 · '+(modeLabel[e.kind]||e.kind))
      ];
      if(e.kind!=='fixed')children.push(gate('random','RANDOM_EVENT:'+n.event+':'+e.option,
        '이벤트 보상 목록 내부 비중 '+amount(e.relativeShare)+
        ' · 전체 캠페인 이벤트 발생/획득 확률이 아님'));
      return {node:n,relation:'and',children};
    }
    if(n.sourceKind==='event-triggers'){
      const scripts=list(index.events[n.event]?.scripts);
      return {node:n,relation:scripts.length>1?'or':'chain',children:scripts.map((s,i)=>
        make('and','EVENT_SCRIPT:'+n.event+':'+i,{sourceKind:'event-script',
          event:n.event,scriptIndex:i}))};
    }
    if(n.sourceKind==='event-script'){
      const s=index.events[n.event]?.scripts?.[n.scriptIndex];
      if(!s)return {node:n,relation:'chain',children:[gate('warning','SCRIPT_UNKNOWN:'+n.id,'발생 스크립트 확인 불가')]};
      const children=[];
      const conditionLabels={firstMonth:'발생 시작 월 (하한)',lastMonth:'발생 종료 월 (상한)',
        executionOdds:'스크립트 실행 판정',minScore:'필요 최소 평가점수',
        maxScore:'허용 최대 평가점수',minFunds:'필요 최소 자금',
        maxFunds:'허용 최대 자금',minDifficulty:'최소 난이도',
        maxDifficulty:'최대 난이도',minLoyalty:'최소 충성',maxLoyalty:'최대 충성',
        minReputation:'최소 평판',maxReputation:'최대 평판',
        minTacticalScore:'최소 전투 점수',maxTacticalScore:'최대 전투 점수'};
      for(const [key,value] of Object.entries(s.conditions||{}))
        children.push(gate(key==='executionOdds'?'random':'condition',
          'EV_COND:'+n.id+':'+key,
          (conditionLabels[key]||'기타 원본 조건 '+key)+' · '+fmt(value)+
          (key==='executionOdds'?'% · 이벤트 전체 발생률이나 보상 당첨률이 아님':
            key==='firstMonth'?'개월 차 이후 가능 · 마지막 월과는 별도':
            key==='lastMonth'?'개월 차까지 가능 · 이후에는 이 스크립트 차단':
              ' · 현재 세이브 조건 충족 여부 미검증')));
      const triggerLabels={researchTriggers:'연구 완료',facilityTriggers:'시설 보유',
        itemTriggers:'실물 아이템 보유',xcomBaseInRegionTriggers:'지역 내 기지',
        xcomBaseInCountryTriggers:'국가 내 기지'};
      for(const [key,entries] of Object.entries(s.triggerMaps||{})){
        for(const [i,t] of list(entries).entries()){
          if(key==='researchTriggers'&&t.value===true&&research.topics[t.id])
            children.push(researchNode(t.id));
          else if(key==='itemTriggers'&&t.value===true&&items[t.id])
            children.push(make('item',t.id,{note:'이벤트 발생을 위한 실물 아이템 · 해당 아이템 공급 경로를 역추적'}));
          else if(key==='facilityTriggers'&&t.value===true&&
            index.facilities?.facilities?.[t.id])
            children.push(make('facility-type',t.id,{note:'이벤트 발생 시 기지에 필요한 시설 · 건설·실제 보유 여부 별도 확인'}));
          else children.push(gate(t.value===false?'blocked':'condition',
            'EV_GATE:'+n.id+':'+key+':'+i,
            (triggerLabels[key]||key)+' · '+(t.koName||t.id)+
            ' · '+(t.value===false?'없어야 함 (존재·완료 시 차단)':'필요함')+
            ' · 현재 세이브 충족 여부 미검증 · 원본 '+t.id));
        }
      }
      for(const [i,weight] of list(s.eventWeights).entries()){
        const entry=list(weight.entries).find(x=>x.eventId===n.event);
        if(entry)children.push(gate('random','EV_WEIGHT:'+n.id+':'+i,
          '이벤트 후보 가중치 '+fmt(entry.weight)+'/'+fmt(weight.totalWeight)+
          ' · 해당 선택표 내부 상대 비중 '+amount(entry.relativeShare)+
          ' · 경쟁 후보 '+list(weight.entries).length+'종 · 실행 odds 및 전체 발생률과 별개'));
      }
      const once=s.oneTimeRandomEvents;
      const onceEntry=list(once?.entries).find(x=>x.eventId===n.event);
      if(onceEntry)children.push(gate('random','EV_ONCE:'+n.id,
        '1회성 이벤트 후보 '+fmt(onceEntry.weight)+'/'+fmt(once.totalWeight)+
        ' · 선택표 내부 상대 비중 '+amount(onceEntry.relativeShare)+
        ' · 경쟁 후보 '+Math.max(0,list(once.entries).length-1)+'종 · 실제 발생/재실행 여부 미검증'));
      else if(list(once?.entries).length)children.push(gate('warning','EV_ONCE_UNKNOWN:'+n.id,
        '1회성 이벤트 선택표가 있지만 이 목표의 후보를 확인하지 못함'));
      const sequence=list(s.oneTimeSequentialEvents);
      const position=sequence.indexOf(n.event);
      if(position>=0)children.push(gate('condition','EV_SEQUENCE:'+n.id,
        '1회성 순차 이벤트 '+fmt(position+1)+'/'+fmt(sequence.length)+'번째 · 앞선 '+fmt(position)+
        '개 이벤트의 발생 이력 필요 여부 별도 확인'));
      if(!children.length)children.push(gate('warning','EV_UNRESOLVED:'+n.id,'스크립트에 명시된 제한 조건 없음 · 실제 발생 확정 아님'));
      return {node:n,relation:'and',children};
    }
    if(n.topicId&&research.topics[n.topicId]&&
      ['and','or'].includes(n.kind)&&
      /^(LAB|FREE|ACCESS|DEPENDENCIES|UNLOCK):/.test(n.id))
      return researchAdapter(n.topicId).expand(n);
    return {node:n,relation:'chain',children:[]};
  }
  function describe(n){
    if(facilityAdapter.owns(n))return facilityAdapter.describe(n);
    if(n.kind==='research'){
      const result=researchAdapter(n.id).describe(n);
      if(!n.purchaseGate)return result;
      const origin=n.purchaseGate==='requires'?'일반 아이템 해금(requires)':
        n.purchaseGate==='requiresBuy'?'구매 전용 해금(requiresBuy)':
          '일반 해금 + 구매 전용 해금(requires, requiresBuy)';
      return {...result,badge:'구매 필수 연구',
        detail:origin+' · 상점 상품 표시 전 완료 필수. '+result.detail};
    }
    if(n.kind==='item')return {label:name(n.id)+(n.qty?' ×'+fmt(n.qty):''),
      category:'item',badge:n.qty?'투입 재료':'획득 목표',
      detail:n.note||'상점·제조·이벤트의 조건부 실물 획득 경로를 왼쪽으로 추적'};
    if(n.sourceKind==='make-options')return {label:'제조·개봉 획득 경로 '+fmt(items[n.owner].producers.length)+'건',
      category:'or',badge:'제조 방법 선택',detail:'원본 제조식별 재료·시설·연구·확률을 왼쪽으로 펼쳐 비교'};
    if(n.sourceKind==='event-options')return {label:'이벤트 보상 경로 '+fmt(items[n.owner].grants.length)+'건',
      category:'or',badge:'이벤트 선택',detail:'이벤트 발생 시 지급 경로 · 미발생/랜덤 보상은 별도 조건'};
    if(n.sourceKind==='buy')return {label:'상점 구매 후보 · '+name(n.owner),
      category:'funds',badge:'조건부 구매 후보',
      detail:'원본 기본 구매가 '+fmt(items[n.owner].costBuy)+' · 일반 해금 연구 '+
        list(items[n.owner].requires).length+'개 · 구매 전용 연구 '+
        list(items[n.owner].requiresBuy).length+'개 · 구매용 기지 기능 '+
        list(items[n.owner].requiresBuyBaseFunc).length+'개'+
        (items[n.owner].monthlyBuyLimit!=null?' · 월 제한 '+fmt(items[n.owner].monthlyBuyLimit)+'개':'')+
        ' · 독립적인 상점 재고 미검증'};
    if(n.sourceKind==='make'){
      const r=recipes[n.recipe],edge=n.output;
      return {label:(r?.name||n.recipe)+' · '+name(n.owner),
        category:edge.kind==='random'?'random':'manufacture',
        badge:modeLabel[edge.kind]||'제조',
        detail:'1회 '+fmt(edge.qty)+'개 · 직접 연구 '+list(r?.directRequires).length+
          '개 · 투입 재료 '+list(r?.requiredItems).length+'종'+
          (edge.kind==='random'?' · 랜덤표 상대 비중 '+amount(edge.relativeShare):'')};
    }
    if(n.sourceKind==='event')return {label:'이벤트 '+name(n.event)+' → '+name(n.owner),
      category:'event',badge:modeLabel[n.reward.kind]||'이벤트 지급',
      detail:'보상 '+fmt(n.reward.qty)+'개 · 이벤트 자체 출현과 보상 지급은 별도 판정'};
    if(n.sourceKind==='event-triggers')return {label:'이벤트 발생 경로 '+list(index.events[n.event]?.scripts).length+'개',
      category:'or',badge:'스크립트 선택',detail:'각 스크립트의 연구·시설·월·실행 odds 조건을 별도로 검사 · 발생 확정 아님'};
    if(n.sourceKind==='event-script'){
      const s=index.events[n.event]?.scripts?.[n.scriptIndex];
      return {label:'발생 스크립트 '+(s?.id||n.scriptIndex),category:'event',
        badge:'조건부 발생',detail:'원본 조건 및 이벤트 후보 선택 가중치 추적 · 현재 세이브 실행 가능성 미검증'};
    }
    if(n.sourceKind==='unknown')return {label:'확인된 획득 경로 없음',
      category:'warning',badge:'미색인',detail:n.note};
    if(n.topicId&&research.topics[n.topicId]&&
      /^(LAB|FREE|ACCESS|DEPENDENCIES|UNLOCK):/.test(n.id))
      return researchAdapter(n.topicId).describe(n);
    if(n.kind==='random'){
      const label=n.id.startsWith('RANDOM_MAKE:')?'제조 산출물 추첨':
        n.id.startsWith('RANDOM_EVENT:')?'이벤트 보상 추첨':
        n.id.startsWith('EV_WEIGHT:')?'이벤트 후보 경쟁 가중치':
        n.id.startsWith('EV_ONCE:')?'1회성 이벤트 후보 추첨':
        n.id.includes('executionOdds')?'스크립트 실행 확률':'랜덤 결과 확인';
      return {label,category:'random',badge:'당첨 확정 아님',detail:n.note};
    }
    if(n.kind==='blocked')return {label:'없어야 발생하는 조건',category:'blocked',
      badge:'존재하면 차단',detail:n.note};
    if(n.kind==='facility-function')return {label:'기지 기능 '+n.id,category:'facility',badge:'필수 시설',detail:n.note};
    if(n.kind==='funds'){
      const label=n.id.startsWith('PRICE:')?'기본 구매가와 실제 결제액':
        n.id.startsWith('MANUFACTURE_COST:')?'제조 비용과 작업량':'자금·작업량';
      return {label,category:'funds',badge:'비용 조건',detail:n.note};
    }
    if(n.kind==='warning'){
      const label=n.id.startsWith('BUY_SPECIMEN_CYCLE:')?'연구 표본을 먼저 확보해야 할 수 있음':
        n.id.startsWith('STOCK:')?'상점 출현·재고 미검증':
        n.id.startsWith('EV_ONCE_UNKNOWN:')?'이벤트 추첨 후보 미확인':'추가 확인 필요';
      return {label,category:'warning',badge:'미검증',detail:n.note};
    }
    if(n.kind==='event')return {label:'이벤트 발생 조건',category:'event',badge:'이벤트',detail:n.note};
    if(n.kind==='condition'){
      const key=String(n.id||'');
      const label=key.startsWith('BUY_MONTHLY:')?'이번 달 구매 한도':
        key.startsWith('BUY_COUNTRY:')?'구매 가능 국가 조건':
        key.startsWith('DELIVERY:')?'구매 후 배송 시간':
        key.startsWith('EVENT_REWARD:')?'이벤트 지급 수량':
        key.startsWith('EV_SEQUENCE:')?'이벤트 발생 순서':
        key.startsWith('EV_COND:')&&(key.endsWith(':firstMonth')||key.endsWith(':lastMonth'))?
          '이벤트 발생 가능 시기':
        key.startsWith('EV_COND:')?'이벤트 실행 수치 조건':
        key.startsWith('EV_GATE:')?'이벤트 발생 조건':'선행 조건';
      return {label,category:'condition',badge:'조건 확인',detail:n.note};
    }
    return {label:n.id,category:'condition',badge:'조건',detail:n.note||''};
  }
  function renderEvidence(n){
    if(facilityAdapter.owns(n))return facilityAdapter.renderEvidence(n);
    const id=n?.owner||n?.id||goalId,item=items[id];
    if(n?.kind==='research'||n?.topicId&&research.topics[n.topicId]&&
      /^(LAB|FREE|ACCESS|DEPENDENCIES|UNLOCK):/.test(n.id))
      return researchAdapter(n.topicId||n.id).renderEvidence(n);
    if(n?.sourceKind==='buy')return '<div class="tech-adapter-proof"><p><b>원본 구매 후보 근거</b> · '+
      esc(n.owner)+'</p><p>원본 일반 해금(requires)과 구매 해금(requiresBuy)을 모두 확인했습니다. 공식 OXCE 구매 메뉴는 아이템 규칙을 필터링하며 실제 결제가는 조정될 수 있습니다. 현재 세이브와 정확한 OXCE 8.6의 실제 구매 목록은 미검증입니다.</p>'+
      '<p><a href="'+esc(index.meta.purchaseEngineAudit?.sourceUrl||'#')+
      '" target="_blank" rel="noopener noreferrer">공식 MeridianOXC 구매 메뉴 소스 참조 (정확한 8.6 빌드 동일성 미확인)</a></p><pre>'+
      esc(JSON.stringify({costBuy:items[n.owner]?.costBuy,requires:items[n.owner]?.requires,
        requiresBuy:items[n.owner]?.requiresBuy,
        requiresBuyBaseFunc:items[n.owner]?.requiresBuyBaseFunc,
        requiresBuyCountry:items[n.owner]?.requiresBuyCountry,
        monthlyBuyLimit:items[n.owner]?.monthlyBuyLimit,
        transferTime:items[n.owner]?.transferTime,
        purchaseEvidence:items[n.owner]?.purchaseEvidence,
        purchaseEngineAudit:index.meta.purchaseEngineAudit,
        sourceFiles:items[n.owner]?.sourceFiles},null,2))+'</pre></div>';
    if(n?.sourceKind==='make')return '<div class="tech-adapter-proof"><p><b>원본 제조식</b> · '+
      esc(n.recipe)+' / 산출 대상 '+esc(n.owner)+'</p><p><a href="../manufacture/#recipe='+
      encodeURIComponent(n.recipe)+'">제조 DB에서 전체 제조식 보기</a></p><pre>'+
      esc(JSON.stringify({recipe:recipes[n.recipe],itemOutcome:n.output},null,2))+'</pre></div>';
    if(n?.sourceKind==='event-script'||n?.sourceKind==='event-triggers')return '<div class="tech-adapter-proof"><p><b>이벤트 발생 스크립트 근거</b> · '+esc(n.event)+'</p><pre>'+
      esc(JSON.stringify(n.sourceKind==='event-script'?index.events[n.event]?.scripts?.[n.scriptIndex]:
        index.events[n.event]?.scripts,null,2))+'</pre></div>';
    if(n?.sourceKind==='event')return '<div class="tech-adapter-proof"><p><b>이벤트 보상 근거</b> · '+
      esc(n.event)+' / 지급 대상 '+esc(n.owner)+'</p><p><a href="../events/#event='+
      encodeURIComponent(n.event)+'">이벤트 DB에서 발생 조건 별도 확인</a></p><pre>'+
      esc(JSON.stringify(n.reward,null,2))+'</pre></div>';
    return '<div class="tech-adapter-proof"><p><b>'+esc(name(id))+'</b> · X-Piratez '+
      esc(index.meta.sourceVersion)+' / OXCE '+esc(index.meta.requiredEngine)+'</p>'+
      '<p>원본 아이템 구매 가격 및 해금 연구, 제조·이벤트 산출 역참조. 전장 노획과 상점 실제 재고 및 이벤트 전체 발생 확률은 별도 확인.</p><pre>'+
      esc(JSON.stringify(item||items[goalId],null,2))+'</pre></div>';
  }
  const linkForNode=n=>facilityAdapter.linkForNode(n)||
    (n?.kind==='research'&&research.topics[n.id]?
    {href:'../research/#research='+encodeURIComponent(n.id),label:'연구 DB에서 전체 선행조건 확인'}:
    n?.kind==='item'&&n.id!==goalId&&items[n.id]?
      {href:'../items/#item='+encodeURIComponent(n.id),label:'이 재료의 아이템 DB 상세 열기'}:null);
  const chronologyData={meta:{mod:{version:research.meta.sourceVersion},source:{metadataSha256:research.meta.sourceMetadataSha256,chunkSha256:research.meta.chunkSha256,eventDetailSha256:index.meta.eventDetailSha256}},researchRules:research.topics,sourceItemIds:new Set(Object.keys(items)),profiles:[],transformations:[],itemSupply:legacyItemSupply(index)};
  return {root:make('item',goalId),expand,describe,renderEvidence,linkForNode,chronologyData,chronologyName:name,researchGroup:node=>legacyAcquisitionResearchGroup(node,index,research),
    notice:'X-Piratez '+index.meta.sourceVersion+' / OXCE '+
    index.meta.requiredEngine+' · 실물 획득 근거: 상점 구매 후보(일반 requires + 구매 전용 requiresBuy · 상점 재고/현재 세이브 구매 실행 미검증), 제조 산출, 이벤트 지급. '+
    '확률은 해당 랜덤표 내부 비중이며 이벤트 출현률이 아닙니다. 2.1 병종 DB와 조건을 합치지 않습니다.'};
}
