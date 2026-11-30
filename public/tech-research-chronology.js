import {hydrateLegacyResearchOrder,truncateUnknownLegacyFreeOrder} from './research/legacy-free-order.js?v=20261130-free-order-1';
// Version-isolated research chronology for manufacture and tech detail pages.
import {loadRuntime} from './db-runtime.js';
const root=new URL('./',import.meta.url),arr=x=>Array.isArray(x)?x:typeof x==='string'?[x]:[];
const unique=x=>[...new Set(arr(x).filter(v=>typeof v==='string'&&v))];
let legacyPromise,modernPromise;
function legacy(){if(!legacyPromise)legacyPromise=Promise.all([
 loadRuntime(new URL('research/acquisition-index.json',root).href),
 loadRuntime(new URL('items/acquisition-index.json',root).href),
 loadRuntime(new URL('items/data/manifest.json',root).href),
 import('./items/acquisition-tech-adapter.js')
]).then(([research,items,manifest,adapter])=>{
 const hash=manifest?.source?.metadataSha256;
 if(manifest?.mod?.version!=='v.o1.1.1'||!hash||[research,items].some(x=>x?.meta?.schemaVersion!==1||x.meta.sourceVersion!=='v.o1.1.1'||x.meta.sourceMetadataSha256!==hash))throw Error('구버전 연구·아이템 원본 해시 불일치');
 const seed=Object.keys(items.items||{})[0];if(!seed)throw Error('아이템 원본 미연결');
 const a=adapter.createLegacyItemTechAdapter(items,research,seed);
 return hydrateLegacyResearchOrder(a.chronologyData).then(data=>({data,name:a.chronologyName,recipes:items.recipes}));
}).catch(e=>{legacyPromise=null;throw e;});return legacyPromise;}
function modern(){if(!modernPromise)modernPromise=Promise.all([
 loadRuntime(new URL('data/soldiers-modern-index.json',root).href),
 loadRuntime(new URL('data/soldier-source-catalog.json',root).href)
]).then(([data,catalog])=>({data,catalog,name:id=>catalog.names?.[id]||id})).catch(e=>{modernPromise=null;throw e;});return modernPromise;}
function checkModern(meta,catalog){
 const source=new Map(arr(meta?.sourceFiles).map(x=>[x.path,x.sha256]));
 if(meta?.sourceVersion!=='v.o2'||catalog?.sourceVersion!=='v.o2'||!catalog.sourceHashes?.length||catalog.sourceHashes.some(x=>source.get('Ruleset/'+x.file)!==x.sha256))throw Error('2.1 제조·연구 재생 원본 해시 불일치');
}
export function mountTechResearchChronology(host,{sourceVersion,recipeId=null,ids,meta=null,kind='manufacture',initiallyOpen=false,groups=null}){
 const staged=groups!==null;
 if(staged&&(sourceVersion!=='v.o2'||kind!=='manufacture'||!Array.isArray(groups)||groups.some(g=>!g||!Array.isArray(g.ids)||g.ids.some(id=>typeof id!=='string'||!id))))throw Error('2.1 제조 연구 단계 형식 불일치');
 const milestones=staged?groups.map(g=>({label:g.label||g.recipeId||'제조식 요구 연구',ids:unique(g.ids)})).filter(g=>g.ids.length):null;
 const goals=staged?unique(milestones.flatMap(g=>g.ids)):unique(ids),panel=document.createElement('details'),summary=document.createElement('summary'),note=document.createElement('p'),output=document.createElement('div');
 summary.textContent=kind==='research'?'게임 시작부터 시간순 연구경로':staged?'선택한 제조 순서의 시간순 연구경로':'제조 해금까지 시간순 연구경로';
 note.textContent=sourceVersion+' · 동일 연구 상태에서 순차 처리 · 표본·시설·이벤트 획득은 조건부이며 실제 날짜는 별도'+(kind==='manufacture'?' · 제조 실행 미포함':'')+(staged?' · 하위 제조식부터 순서대로 요구 연구의 동시 활성 상태를 검사합니다. 실제 생산 및 세이브 상태와 별도입니다.':'');
 output.textContent='상세를 열면 공통 순방향 엔진으로 재생합니다.';panel.append(summary,note,output);host.append(panel);
 let started=false;
 const run=async()=>{if(!panel.open||started)return;started=true;output.dataset.logicalResearchStatus='loading';output.textContent='원본 연구경로 재생 중…';
 try{
  const engine=await import('./soldiers/modern/logical-research-route.js?v=20261201-unified-repair-5');let source;
  if(sourceVersion==='v.o1.1.1'){
   source=await legacy();const recipe=source.recipes?.[recipeId];
   if(!recipe||JSON.stringify(unique(recipe.directRequires).sort())!==JSON.stringify(goals.slice().sort()))throw Error('제조식 직접 요구 연구와 구버전 원본 불일치');
  }else if(sourceVersion==='v.o2'){source=await modern();checkModern(meta,source.catalog);}
  else throw Error('지원하지 않는 원본 버전');
  if(!panel.isConnected)return;
  if(!goals.length){output.dataset.logicalResearchStatus='no-research-required';output.textContent='직접 요구 연구 없음 · 재료·시설 조건은 별도입니다.';return;}
  if(goals.some(id=>!source.data.researchRules?.[id]))throw Error('미색인 연구 ID: '+goals.filter(id=>!source.data.researchRules?.[id]).join(', '));
  const {result:sharedResult,rules}=kind==='research'?engine.getLogicalResearchRoute(source.data,goals[0],source.catalog||null):engine.getLogicalResearchGroups(source.data,staged?milestones:[{label:'제조식 동시 활성 연구 요구',ids:goals}],source.catalog||null);
  let result=sharedResult;
  if(sourceVersion==='v.o1.1.1')result=truncateUnknownLegacyFreeOrder(result,source.data,goals);
  engine.renderLogicalResearchRoute(output,{...result,scope:kind==='manufacture'?'manufacture-research-gates':result.scope},source.name,rules);
 }catch(e){if(panel.isConnected){started=false;output.dataset.logicalResearchStatus='unresolved';output.textContent='미해결 경로: '+e.message;}}
 };
 panel.addEventListener('toggle',()=>void run());
 if(initiallyOpen){panel.open=true;setTimeout(()=>void run(),0);}
 return panel;
}
