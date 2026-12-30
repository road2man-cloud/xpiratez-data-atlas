import {hydrateLegacyResearchOrder,truncateUnknownLegacyFreeOrder} from './research/legacy-free-order.js?v=20261201-legacy-prefix-state-1';
// Version-isolated research chronology for manufacture and tech detail pages.
import {loadRuntime} from './db-runtime.js?v=xpz-c-whole-candidate-54-10';
const root=new URL('./',import.meta.url),arr=x=>Array.isArray(x)?x:typeof x==='string'?[x]:[];
const unique=x=>[...new Set(arr(x).filter(v=>typeof v==='string'&&v))];
// Do not silently turn malformed source conditions into an empty gate set.
function checkedResearchIds(value,{allowAbsent=false,label='직접 요구 연구'}={}){
 if(value===undefined&&allowAbsent)return [];
 const ids=typeof value==='string'?[value]:value;
 if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'||!id.trim()||id!==id.trim()))throw Error(label+' 필드 형식 미지원 · 연구 요구 미해결');
 return [...new Set(ids)];
}
let legacyPromise,modernPromise;
function legacy(){if(!legacyPromise)legacyPromise=Promise.all([
 loadRuntime(new URL('research/acquisition-index.json',root).href),
 loadRuntime(new URL('items/acquisition-index.json',root).href),
 loadRuntime(new URL('items/data/manifest.json',root).href),
 import('./items/acquisition-tech-adapter.js?v=20261201-shared-manufacture-stock-1')
]).then(([research,items,manifest,adapter])=>{
 const hash=manifest?.source?.metadataSha256;
 if(manifest?.mod?.version!=='v.o1.1.1'||!hash||[research,items].some(x=>x?.meta?.schemaVersion!==1||x.meta.sourceVersion!=='v.o1.1.1'||x.meta.sourceMetadataSha256!==hash))throw Error('구버전 연구·아이템 원본 해시 불일치');
 const seed=Object.keys(items.items||{})[0];if(!seed)throw Error('아이템 원본 미연결');
 const a=adapter.createLegacyItemTechAdapter(items,research,seed);
 return hydrateLegacyResearchOrder(a.chronologyData).then(data=>({data,name:a.chronologyName,recipes:items.recipes,facilities:research.facilities,recipeStock:id=>adapter.legacyManufactureStock(items.recipes?.[id],items.items)}));
}).catch(e=>{legacyPromise=null;throw e;});return legacyPromise;}
function modern(){if(!modernPromise)modernPromise=Promise.all([
 loadRuntime(new URL('data/soldiers-modern-index.json',root).href),
 loadRuntime(new URL('data/soldier-source-catalog.json',root).href)
]).then(([data,catalog])=>({data,catalog,name:id=>catalog.names?.[id]||id})).catch(e=>{modernPromise=null;throw e;});return modernPromise;}
function checkModern(meta,catalog){
 const source=new Map(arr(meta?.sourceFiles).map(x=>[x.path,x.sha256]));
 if(meta?.sourceVersion!=='v.o2'||catalog?.sourceVersion!=='v.o2'||!catalog.sourceHashes?.length||catalog.sourceHashes.some(x=>source.get('Ruleset/'+x.file)!==x.sha256))throw Error('2.1 제조·연구 재생 원본 해시 불일치');
}
// Same version and provenance as the existing facility dossier. Never infer
// construction availability from a nominal ancestor set.
export function legacyFacilityResearchGate(source,facilityId,ids,meta){
 const hash=meta?.source?.metadataSha256,facilities=source?.facilities;
 if(meta?.mod?.version!=='v.o1.1.1'||!hash||
    facilities?.meta?.sourceVersion!=='v.o1.1.1'||
    facilities.meta.sourceMetadataSha256!==hash||
    facilities.meta.requiredEngine!==meta.mod.requiredExtendedVersion)
  throw Error('시설·연구 원본 버전 또는 해시 불일치');
 const f=facilities.facilities?.[facilityId];
 if(!f||!Array.isArray(f.requires)||!Array.isArray(ids)||
    ids.some(id=>typeof id!=='string'||!id)||
    JSON.stringify(unique(f.requires).sort())!==JSON.stringify(unique(ids).sort()))
  throw Error('시설 건설 직접 요구 연구와 원본 불일치: '+facilityId);
 return {available:f.available===true&&!f.stateOnly&&!f.requires.includes('STR_UNAVAILABLE'),startingCount:Number(f.startingCount)||0};
}

export function manufactureStockGate(value){
 if(value===undefined)return {};
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.entries(value).some(([id,n])=>!id.trim()||id!==id.trim()||!Number.isSafeInteger(n)||n<1||n>1000000))throw Error('requiredItems 형식 또는 수량 미지원 · 제조 재료 미해결');
 return Object.fromEntries(Object.entries(value));
}
export function mountTechResearchChronology(host,{sourceVersion,recipeId=null,facilityId=null,ids,meta=null,kind='manufacture',initiallyOpen=false,groups=null,requiredItems=undefined,productionReplay=false}){
 const facilityGate=kind==='facility';
 if(facilityGate&&sourceVersion!=='v.o1.1.1')throw Error('이 시설 DB는 구버전 원본만 지원합니다.');
 const itemGate=kind==='item-general'||kind==='item-buy';
 if(itemGate&&sourceVersion!=='v.o2')throw Error('2.1 아이템 연구 조건만 지원합니다.');
 const staged=groups!==null;
 const stockGate=kind==='manufacture'&&!staged&&(sourceVersion==='v.o1.1.1'||sourceVersion==='v.o2'&&requiredItems!==undefined);
 let stock=stockGate&&sourceVersion==='v.o2'?manufactureStockGate(requiredItems):{};
 if(staged&&(sourceVersion!=='v.o2'||kind!=='manufacture'||!Array.isArray(groups)||groups.some(g=>!g||!Array.isArray(g.ids)||g.ids.some(id=>typeof id!=='string'||!id))))throw Error('2.1 제조 연구 단계 형식 불일치');
 if(productionReplay&&(!staged||!groups.length||groups.some(g=>typeof g.recipeId!=='string'||!g.recipeId||!Number.isSafeInteger(g.batches)||g.batches<1||!g.production||g.production.recipeId!==g.recipeId||g.production.batches!==g.batches)))throw Error('선택 제조 단계 또는 원본 제조 조건 누락 · 새로고침 후 다시 계산하세요.');
 const milestones=staged?groups.map(g=>({label:g.label||g.recipeId||'제조식 요구 연구',ids:checkedResearchIds(g.ids,{label:'제조 단계 연구 요구'}),...(productionReplay?{production:g.production}:{})})).filter(g=>productionReplay||g.ids.length):null;
 const goals=staged?unique(milestones.flatMap(g=>g.ids)):checkedResearchIds(ids,{allowAbsent:kind==='manufacture'&&sourceVersion==='v.o2'});
 if(kind==='research'&&goals.length!==1)throw Error('연구 상세는 정확히 하나의 연구 ID가 필요합니다');
 const panel=document.createElement('details'),summary=document.createElement('summary'),note=document.createElement('p'),output=document.createElement('div');
 summary.textContent=facilityGate?'시설 건설 해금까지 시간순 연구경로':kind==='research'?'초기 연구부터 시간순 연구 트리':kind==='item-general'?'아이템 일반 연구 요구까지 시간순 경로':kind==='item-buy'?'아이템 구매 연구 요구까지 시간순 경로':productionReplay?'선택한 제조 순서의 시간순 연구·생산 재생':staged?'선택한 제조 순서의 시간순 연구경로':stockGate?'제조 연구·재료 동시 확보까지 시간순 경로':'제조 해금까지 시간순 연구경로';
 note.textContent=sourceVersion+' · 동일 연구 상태에서 순차 처리 · 표본·시설·이벤트 획득은 조건부이며 실제 날짜는 별도'+(kind==='manufacture'&&!productionReplay?' · 제조 실행 미포함':'')+(productionReplay?' · 하위 제조식부터 선택 제조 횟수만큼 동일 원장에서 재생합니다. 초기 캠페인 기준이며 입력 재고·세이브를 가져오지 않습니다. 부족 재료의 별도 조달 및 추가 제조가 포함될 수 있고 시설·자금 등 외부 확보 가정, 실제 생산 시간은 별도입니다.':staged?' · 하위 제조식부터 순서대로 요구 연구의 동시 활성 상태를 검사합니다. 실제 생산 및 세이브 상태와 별도입니다.':'');
 if(stockGate)note.textContent+=' · 제조 1회분 명시 재료의 동시 보유를 검사합니다. 제조 실행·소비·시설·자금은 별도입니다.';
 if(facilityGate)note.textContent+=' · 건설 직접 요구 연구의 동시 활성 상태만 검사합니다. 실제 완공·기지 기능·자금·재료와 시작 기지 배치는 별도입니다.';
 if(itemGate)note.textContent+=' · 아이템 색인에 명시된 연구 요구만 검사합니다. 실제 구매·사용·제조·입수, 기지 기능, 자금, 상점 재고 및 미색인 조건은 별도입니다.';
 output.textContent='상세를 열면 공통 순방향 엔진으로 재생합니다.';panel.append(summary,note,output);host.append(panel);
 let started=false;
 const run=async()=>{if(!panel.open||started)return;started=true;output.dataset.logicalResearchStatus='loading';output.textContent='원본 연구경로 재생 중…';
 try{
  const engine=await import('./soldiers/modern/logical-research-route.js?v=xpz-c-whole-candidate-54-10-b35-effective1');let source;
  if(sourceVersion==='v.o1.1.1'){
   source=await legacy();
   if(facilityGate){
    const gate=legacyFacilityResearchGate(source,facilityId,ids,meta);
    if(!gate.available){
     if(!panel.isConnected)return;
     output.dataset.logicalResearchStatus='facility-construction-unavailable';
     output.textContent='일반 건설 경로가 원본에서 확인되지 않음'+(gate.startingCount?' · 시작 기지 배치 '+gate.startingCount+'개는 별도 조건':'')+' · 연구 완료만으로 건설할 수 있다고 판정하지 않습니다.';
     return;
    }
   }else if(kind==='manufacture'){
    const recipe=source.recipes?.[recipeId];
    if(!recipe||JSON.stringify(checkedResearchIds(recipe.directRequires).sort())!==JSON.stringify(goals.slice().sort()))throw Error('제조식 직접 요구 연구와 구버전 원본 불일치');
    stock=source.recipeStock(recipeId);
   }
  }else if(sourceVersion==='v.o2'){source=await modern();checkModern(meta,source.catalog);}
  else throw Error('지원하지 않는 원본 버전');
  if(!panel.isConnected)return;
  if(!productionReplay&&!goals.length&&!Object.keys(stock).length){
   if(itemGate)engine.prepareForwardData(source.data,source.catalog);
   output.dataset.logicalResearchStatus='no-research-required';
   output.textContent=itemGate?'2.1 아이템 색인에 명시된 직접 요구 연구 없음 · 실제 구매/사용 가능 여부는 별도입니다.':facilityGate?'시설 원본에 직접 건설 요구 연구 없음 · 실제 건설 조건은 별도입니다.':'직접 요구 연구 없음 · 재료·시설 조건은 별도입니다.';
   return;
  }
  if(goals.some(id=>!source.data.researchRules?.[id]))throw Error('미색인 연구 ID: '+goals.filter(id=>!source.data.researchRules?.[id]).join(', '));
  const {result:sharedResult,rules}=kind==='research'?engine.getLogicalResearchRoute(source.data,goals[0],source.catalog||null):engine.getLogicalResearchGroups(source.data,staged?milestones:[{label:facilityGate?'시설 건설 동시 활성 연구 요구':kind==='item-general'?'아이템 일반 동시 활성 연구 요구':kind==='item-buy'?'아이템 일반·구매 동시 활성 연구 요구':'제조식 동시 활성 연구 요구',ids:goals,items:stock}],source.catalog||null);
  let result=sharedResult;
  if(sourceVersion==='v.o1.1.1')result=truncateUnknownLegacyFreeOrder(result,source.data,goals);
  engine.renderLogicalResearchRoute(output,{...result,sourceVersion,scope:facilityGate?'facility-research-gates':itemGate?'item-research-gates':kind==='manufacture'?(productionReplay?'manufacture-production-replay':stockGate?'manufacture-stock-gates':'manufacture-research-gates'):result.scope},source.name,rules);
  if(productionReplay){const total=milestones.length,done=(result.stages||[]).filter(g=>g.status==='ready'&&g.productionReplayed===true).length;const status=document.createElement('p');status.textContent='선택 제조 단계 '+done+'/'+total+'개 재생 · '+(result.kind==='conditional-replayed'&&done===total?'전체 선택 단계 조건부 재생 성공 (실제 생산 미인증)':'미해결 또는 미재생 단계 있음')+(result.kind==='unresolved'&&result.reason?' · '+result.reason:'');output.append(status);}
  if(stockGate){const stage=result.stages?.[0];const status=document.createElement('p');status.textContent='제조 1회분 · '+(result.kind==='conditional-replayed'&&stage?.status==='ready'?'연구 및 명시 재료 동시 보유 조건부 재생 성공': '연구·재료 동시 충족 미해결')+(stage?.missingItems&&Object.keys(stage.missingItems).length?' · 부족: '+Object.entries(stage.missingItems).map(([id,n])=>source.name(id)+' ×'+n).join(' / '):'')+(result.kind==='unresolved'&&result.reason?' · '+result.reason:'');output.append(status);}
 }catch(e){if(panel.isConnected){started=false;output.dataset.logicalResearchStatus='unresolved';output.textContent='미해결 경로: '+e.message;}}
 };
 panel.addEventListener('toggle',()=>void run());
 if(initiallyOpen){panel.open=true;setTimeout(()=>void run(),0);}
 return panel;
}

// Direct fields only; absence is not proof of unrestricted access.
// Purchase combines general and purchase gates, as in specimen purchase.
export function itemResearchGateOptions(fields){
 if(!fields||typeof fields!=='object'||Array.isArray(fields))throw Error('아이템 원본 필드 누락');
 const read=key=>{
  if(!Object.hasOwn(fields,key))return {ids:[],error:null};
  const value=fields[key],ids=typeof value==='string'?[value]:value;
  if(!Array.isArray(ids)||ids.some(x=>typeof x!=='string'||!x.trim()||x!==x.trim()))return {ids:[],error:key+' 필드 형식 미지원 · 연구 요구 미해결'};
  return {ids:[...new Set(ids)],error:null};
 };
 const general=read('requires'),buy=read('requiresBuy');
 const common={kind:'item-general',label:'일반 연구 요구 (requires)',...general};
 const hasPurchase=Object.hasOwn(fields,'requiresBuy')||(typeof fields.costBuy==='number'&&Number.isFinite(fields.costBuy)&&fields.costBuy>0);
 if(!hasPurchase)return [common];
 const purchase={kind:'item-buy',label:'구매 연구 요구 (requires + requiresBuy)',ids:[...new Set([...general.ids,...buy.ids])],error:[general.error,buy.error].filter(Boolean).join(' / ')||null};
 if(!common.error&&!purchase.error&&JSON.stringify(common.ids.slice().sort())===JSON.stringify(purchase.ids.slice().sort()))
  return [{...common,label:'일반·구매 명시 연구 요구 동일',sharedPurchase:true}];
 return [common,purchase];
}
export function mountItemResearchChronology(host,{item,meta}){
 if(meta?.schema!=='xpiratez-v2-mod-items/v1'||meta.sourceVersion!=='v.o2')throw Error('2.1 아이템 출처 불일치');
 const options=itemResearchGateOptions(item.fields);
 host.replaceChildren();
 const heading=document.createElement('h3');heading.textContent='공통 시간순 연구경로';host.append(heading);
 const note=document.createElement('p');note.textContent=options[0].sharedPurchase?'일반·구매의 명시 연구 요구가 동일하여 한 경로만 표시합니다. 실제 구매 가능 여부는 별도입니다.':'아이템 일반 연구 요구와 구매 연구 요구를 구분합니다. 구매는 일반 및 구매 연구의 동시 활성 상태를 검사하며 실제 구매나 사용을 인증하지 않습니다.';
 host.append(note);
 let selected=options.length>1&&!options[0].error&&!options[0].ids.length&&options[1].ids.length?1:0;
 const output=document.createElement('div');
 function render(){
  output.replaceChildren();
  const option=options[selected];
  if(option.error){output.dataset.logicalResearchStatus='unresolved';output.textContent='미해결 경로: '+option.error;return;}
  delete output.dataset.logicalResearchStatus;
  mountTechResearchChronology(output,{sourceVersion:'v.o2',kind:option.kind,ids:option.ids,meta,initiallyOpen:true});
 }
 if(options.length>1){
  const label=document.createElement('label');label.textContent='연구 요구 종류 ';
  const select=document.createElement('select');select.setAttribute('aria-label','아이템 연구 요구 종류');
  options.forEach((option,i)=>{const el=document.createElement('option');el.value=String(i);el.textContent=option.label;select.append(el);});
  select.value=String(selected);
  select.addEventListener('change',()=>{const i=Number(select.value);if(!options[i])return;selected=i;render();});
  label.append(select);host.append(label);
 }
 host.append(output);render();
}
