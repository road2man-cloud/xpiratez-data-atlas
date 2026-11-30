import {loadHeroCareerRows} from './soldiers/modern/hero-career-v171.js?v=20261130-unified-production-1';
import {createCareerReplayTracker,describeCareerReplay} from './soldiers/modern/career-replay-status-v8.js?v=8';
import {prepareForwardData,replayLogicalResearchRoute,repairLogicalResearchRoute,renderLogicalResearchRoute} from './soldiers/modern/logical-research-route.js?v=20261130-context-transform-1';
import {ledgers,statKeys,loadCareerRows,loadExplorationRows,routeUrl,branchUrl,readResearchWitness,completionSummaryText} from './branch-soldier-atlas-career-core.js?v=111-overcap-successors';
import {mountMultiFilter,mountStatMinimums,mountResearchFilters,writeResearchFilters} from './branch-soldier-atlas-route-filter.js?v=49-economy';
import {sameChoices} from './branch-soldier-atlas-branch-compare-core.js?v=30';
import {statValue,filterTable,sortTable,writeStatMinimums} from './branch-soldier-atlas-table-core.js?v=20261130-unified-production-1';
import {unifyCareerRows,unifiedStatusRows,groupUnifiedRows,rowStatus} from './branch-soldier-unified-career-core.js?v=68';
import {maxComparisonRows,careerClass,CHORT_BODY} from './branch-soldier-max-frontier.js?v=82-repeat-compact';
import {createMaterialIndex,materialComparisonRows} from './branch-soldier-material-frontier-v2.js?v=82-repeat-compact';
import {createRepeatComparison} from './branch-soldier-repeat-comparison.js?v=85-final-closure';
import {mountLiveCareerGuide} from './soldiers/modern/live-career-guide.js?v=69';
import {overcapSource,overcapSuccessorSource,loadOvercapEvidence,loadOvercapMaterial} from './branch-soldier-overcap-unified.js?v=111';
// Mounted only in the existing Soldier DB's originTable. No standalone page.
const root=new URL('./',import.meta.url);
export function mountRouteTable({modern,catalog,registry,isActive,group=()=> 'routes',legacyRows=()=>[]}){
const aliases={q:'search',status:'rowCount',errors:'routeErrors',tableScroll:'originTableScroll',reset:'routeReset',researchDialog:'routeResearchDialog',researchTitle:'routeResearchTitle',researchClose:'routeResearchClose',researchContent:'routeResearchContent'};
const $=id=>id==='head'?document.querySelector('#originTable thead'):id==='results'?document.querySelector('#originTable tbody'):document.getElementById(aliases[id]||id);
const params=new URLSearchParams(location.search);
const materialIndex=createMaterialIndex(registry?.careerCompletion?.materialBudget);
const repeatComparison=createRepeatComparison(registry);
const compactRecords=registry?.populationMissingOriginCareer?.summary?.repeatCompaction?.records||{};
const compactTargets=new Map();
for(const x of Object.values(compactRecords))if(x.status==="COMPACT_REPLAY"){
 const id="MISSCAR:"+x.graph+":"+x.to;
 const source=registry?.populationMissingOriginCareer?.routes?.[x.source],dest=registry?.populationMissingOriginCareer?.routes?.[id];
 if(!source||!dest||source.canonicalStateHash!==x.sourceStateHash||dest.canonicalStateHash!==x.targetStateHash||dest.order.length>=source.order.length)continue;
 const old=compactTargets.get(id);if(!old||x.removed.length>old.removed.length)compactTargets.set(id,x);
}
const controls=['q','origin','body','routeStatus','careerClass','captain','branch','training','trait','minDepth','minTraits','difficulty','metric','certified','selectedOnly','a','b','sameChoices'];
const checks=new Set(['certified','selectedOnly','sameChoices']);
controls.push('maxView');
{for(const id of ['fixedOptimumOnly','transitionBreakthroughOnly','jointOnly','jointAppliedOnly','losslessTraitOnly','jointRetainedOnly','resetRecoveryOnly','researchDiscoveryOnly','missingOnly']){controls.push(id);checks.add(id);}}
const labels={tu:'TU',stamina:'기력',health:'체력',bravery:'용기',reactions:'반응',firing:'사격',throwing:'투척',strength:'근력',psiStrength:'Psi 강도',psiSkill:'Psi 기술',melee:'근접',mana:'Mana'};
const columns=[
 ['select','선택','sticky-select'],['origin','출생처','sticky-origin'],['body','최종 병종','sticky-body'],['status','경로 상태','choice'],
 ...statKeys.map(k=>[k,labels[k],'num']),['total','합계','num sum'],['material','한정품 소비','text-list'],
 ['captain','선장','choice'],['branch','분기','choice'],['path','진로','choice'],['cause','대의','choice'],['queen','여왕','choice'],['codex','코덱스','choice'],
 ['depth','시술 횟수','num'],['order','시술 순서','text-list'],['traitCount','특성 수','num'],['traits','보유 특성','text-list'],
 ['research','연구 이력','research'],['blocked','차단 연구','research'],['acquisition','모집 조건','text-list'],['difficulty','난이도','choice'],
 ['rank','계급','choice'],['medals','요구 훈장 (능력치 제외)','text-list'],['source','원장·상세','source']
];
const sortable=new Set(columns.map(x=>x[0]).filter(k=>!['select','status','order','traits','research','acquisition','medals','material'].includes(k)));
let sort=sortable.has(params.get('sort'))?params.get('sort'):statKeys.includes(params.get('stat'))?params.get('stat'):'total';
let dir=params.get('dir')==='asc'?'asc':'desc',page=0,metadata,loaded=0,errors=[],rows=[],completion=null,profiles=new Map(),names={},branches=new Map(),branchCaptains=new Map(),initial=true,dialogToken=0;
let admission={status:'loading',expected:null,actual:null};
const selected=new Set(),indexCache=new Map(),fmt=x=>Number.isFinite(x)?x.toLocaleString('ko-KR'):'—';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const name=id=>names[id]||id||'—',originName=id=>profiles.get(id)?.sourceKoName||profiles.get(id)?.sourceEnName||id;
const branchName=id=>{const b=branches.get(id);return b?'#'+b.rank+' · '+b.captain.map(name).join(' → ')+' / '+[b.choices.path,b.choices.cause,b.choices.queen,b.choices.codex].map(name).join(' / '):id;};
const link=(text,path)=>{const a=el('a',text);a.href=new URL(path,root);return a};
const search=(kind,id)=>'search/?'+new URLSearchParams({kind,q:id});
const context=()=>({profiles,branches,branchCaptains,names,selected,researchIndex:researchFilters.index()});
const sourceOf=r=>r.successorEvidence?overcapSuccessorSource:r.overcapEvidence?overcapSource:ledgers.find(s=>s.key===r.source);
const multiChanged=()=>{if(!initial&&isActive()){page=0;sync();render();}};
const multi=Object.fromEntries([['training','시술'],['trait','보유 특성']].map(([id,label])=>[id,mountMultiFilter($(id),{initial:params.getAll(id),excludeInitial:params.getAll(id==='training'?'excludeTraining':'excludeTrait'),sequenceInitial:id==='training'?params.getAll('trainingSequence'):null,label,onChange:multiChanged})]));
const filterHost=$('routeFilters').querySelector('.route-filters');
const minima=mountStatMinimums(filterHost,{params,labels,onChange:multiChanged});
const researchFilters=mountResearchFilters(filterHost,{modern,params,name,onChange:multiChanged});
const readValue=id=>multi[id]?multi[id].value():checks.has(id)?$(id).checked:$(id).value;
const initialValue=id=>multi[id]?'':initial?(params.get(id)??(id==='origin'?(params.get('profile')||(params.get('family')?.startsWith('origin:')?params.get('family').slice(7):null)):id==='body'&&params.get('family')&&!params.get('family').startsWith('origin:')?params.get('family'):null)??$(id).value):$(id).value;
function options(id,values,label){
 const select=$(id),value=initialValue(id),first=select.options[0]?.textContent||'전체';
 select.replaceChildren(new Option(first,''));
 for(const v of [...new Set(values)].filter(Boolean).sort((a,b)=>label(a).localeCompare(label(b),'ko',{numeric:true})))select.add(new Option(label(v),v));
 if(value&&![...select.options].some(o=>o.value===value))select.add(new Option(label(value),value));
 select.value=value||'';
 if(multi[id])multi[id].refresh();
}
function populate(){
 options('origin',[...profiles.keys(),...rows.map(r=>r.origin)],originName);
 options('body',[...modern.soldiers.map(r=>r.id),...rows.map(r=>r.body)],name);
 options('captain',[...branchCaptains.values()].flat(),name);
 options('branch',[...new Set(rows.map(r=>r.branch)),...branches.keys()],branchName);
 options('training',[...modern.transformations.map(r=>r.id),...rows.flatMap(r=>r.order)],name);
 options('trait',[...modern.bonuses.map(r=>r.id),...rows.flatMap(r=>r.traits||[])],name);
 options('a',[...branches.keys(),...rows.map(r=>r.branch)],branchName);
 const a=$( 'a').value,matched=$( 'sameChoices').checked&&a;
 options('b',[...branches.keys(),...rows.map(r=>r.branch)].filter(b=>!matched||sameChoices(branches.get(a),branches.get(b))),branchName);
 if(matched&&$('b').value&&!sameChoices(branches.get(a),branches.get($('b').value)))$('b').value='';
}
function filter(){
 const f={...Object.fromEntries(controls.map(id=>[id,readValue(id)])),minima:minima.value(),excludeTraining:multi.training.excluded(),excludeTrait:multi.trait.excluded(),trainingSequence:multi.training.sequence(),...researchFilters.value()};
 return f;
}
function sync(){
 if(!isActive())return;
 const p=new URLSearchParams(location.search);p.set('group',group());p.delete('scope');
 for(const k of [...p.keys()])if(controls.includes(k)||k==='sort'||k==='dir'||k==='stat'||k==='role'||k==='primary'||k.startsWith('role')||k.startsWith('min_')||k==='profile')p.delete(k);
 for(const id of controls){const v=checks.has(id)?($(id).checked?'1':''):readValue(id);if(v&&!(id==='metric'&&v==='cap'))p.set(id,v)}
 for(const [key,id] of [['excludeTraining','training'],['excludeTrait','trait']]){const v=multi[id].excluded();p.delete(key);if(v)p.set(key,v);}
 p.delete('trainingSequence');if(multi.training.sequence())p.set('trainingSequence',multi.training.sequence());
 writeStatMinimums(p,minima.value());writeResearchFilters(p,researchFilters.value());
 if(sort!=='total')p.set('sort',sort);if(dir==='asc')p.set('dir',dir);
 history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash);
}
async function json(path){const res=await fetch(new URL(path,root));if(!res.ok)throw Error('HTTP '+res.status);return res.json()}
async function gzip(file){
 if(typeof DecompressionStream==='undefined')throw Error('gzip 지원 브라우저 필요');
 const res=await fetch(new URL('data/'+file+'.json.gz',root));if(!res.ok)throw Error('HTTP '+res.status);
 return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
function indexLoad(file){if(!indexCache.has(file))indexCache.set(file,gzip(file).catch(e=>{indexCache.delete(file);throw e}));return indexCache.get(file)}
function appendList(td,ids,kind,sep=' · ',counts=null){
 if(!ids?.length){td.append(document.createTextNode('—'));return}
 ids.forEach((id,i)=>{if(i)td.append(document.createTextNode(sep));const a=link(name(id)+(counts?.[id]>1?' ×'+counts[id]:''),search(kind,id));a.title=id;td.append(a)});
}
// The historical ledger flag and the current chronology result are distinct.
const canReplay=r=>!!r.production||!!r.overcapEvidence||!!sourceOf(r)?.index&&!r.birthOnly&&!r.legacy&&!r.missing;
let preparedChronology;
const tracker=createCareerReplayTracker({
 load:async r=>{
  if(r.production)return {actions:r.production.actions,full:true,contextual:true};
  if(r.overcapEvidence){const v=await loadOvercapEvidence(modern,r);return {actions:v.actions,full:true};}
  const source=sourceOf(r);if(!source?.index)return null;
  const w=readResearchWitness(await indexLoad(source.index),r,metadata);
  return {actions:w.fullActions||w.actions,full:!!w.fullActions,contextual:!!w.fullActions};
 },
 replay:(actions,options)=>repairLogicalResearchRoute(actions,preparedChronology??={...prepareForwardData(modern,catalog),careerReplayPolicies:registry?.sourceMetadataSha256===modern.meta.source.metadataSha256?registry.populationMissingOriginCareer?.summary:null},options),
 onChange:(r,status)=>{
  for(const node of $('results').querySelectorAll('[data-chronology-key]'))if(node.dataset.chronologyKey===tracker.key(r)){
   node.textContent=describeCareerReplay(status);node.dataset.chronologyStatus=status.kind;node.title=status.reason||'';
  }
 }
});
function chronologyBadge(r){
 const status=canReplay(r)?tracker.state(r):{kind:r.birthOnly||r.legacy?'notApplicable':'unavailable'};
 const node=el('div',describeCareerReplay(status),'small');node.dataset.chronologyKey=tracker.key(r);
 node.dataset.chronologyStatus=status.kind;node.title=status.reason||'';
 return node;
}
function chronologyNotice(content,status){
 const node=el('p',describeCareerReplay(status)+(status.reason?' · '+status.reason:''),'note');
 node.dataset.chronologyStatus=status.kind;content.prepend(node);
}
let visibleReplayRows=[],batchRunning=false,batchCancel=false;
const batchButton=el('button','현재 페이지 시간순 경로 재생','small');batchButton.type='button';
const batchStatus=el('span','','small');batchStatus.setAttribute('aria-live','polite');
$('status').after(batchButton,batchStatus);
batchButton.onclick=async()=>{
 if(batchRunning){batchCancel=true;batchButton.textContent='현재 경로 처리 후 중단…';batchButton.disabled=true;return;}
 const targets=visibleReplayRows.filter(canReplay).filter(r=>!['replayed','repaired','unresolved'].includes(tracker.state(r).kind));
 if(!targets.length){batchStatus.textContent='현재 페이지에 새로 재생할 경로 없음';return;}
 batchRunning=true;batchCancel=false;batchButton.textContent='일괄 재생 중단';
 let n=0;const totals={replayed:0,repaired:0,unresolved:0,unavailable:0};
 try{
  for(const row of targets){
   if(batchCancel)break;
   batchStatus.textContent='재생 '+(n+1)+'/'+targets.length+' · '+originName(row.origin);
   await new Promise(resolve=>setTimeout(resolve,20));
   const {status}=await tracker.resolve(row);totals[status.kind]=(totals[status.kind]||0)+1;n++;
  }
 }finally{
  batchRunning=false;batchButton.disabled=false;batchButton.textContent='현재 페이지 시간순 경로 재생';
  batchStatus.textContent=(batchCancel?'중단 · ':'')+n+'/'+targets.length+'개 · 원본 재생 '+totals.replayed+' · 보충 '+totals.repaired+' · 미해결 '+totals.unresolved+' · 미연결 '+totals.unavailable+' (현재 세션)';
 }
};
function actionLabel(a){
 const id=a.research||a.id||a.transform||a.event||a.script||a.source;
 const kinds={research:'연구',repeatResearch:'반복 연구',freeResearch:'무료 연구',eventResearch:'이벤트 연구',missionResearch:'임무 연구'};
 return (kinds[a.type]||a.type)+(id?' · '+name(id):'')+(a.assumeOutcome||a.assumption?' (가정)':'');
}
const overcapMaterialLabel={HARD_FINITE_CAP_EXCEEDED:'확정 한도 초과',INDEXED_FINITE_CAP_REVIEW:'색인상 한도 재검토',FINITE_SOURCE_CONDITIONAL:'한정 공급 조건부',SOURCE_UNRESOLVED:'획득처 일부 미확인',ORDINARY_ACQUISITION_CONDITIONAL:'일반 획득 가정'};
const overcapSourceLabel={CONFIRMED_FINITE_CAPTAINS_11:'확정 한정',INDEXED_FINITE_EVENT_POOL:'색인상 한정 이벤트',PURCHASE_ROUTE_ASSUMED:'구매 경로',MANUFACTURE_ROUTE_ASSUMED:'제조 경로',LOOT_ROUTE_ASSUMED:'전리품 경로',GRANT_REPEATABILITY_UNKNOWN:'보상 반복성 미확인',FINITE_INPUT_DEPENDENCY:'한정 제조 입력',SOURCE_UNRESOLVED:'획득처 미확인'};
async function appendOvercapMaterials(content,r,token){
 const section=el('section');section.append(el('h3','재료 소비 · 획득 근거'),el('p','경로별 독립 소비량입니다. 구매·제조·전리품은 실제 획득을 가정하며, 한정품의 이벤트 공급 및 전체 예산은 미인증입니다.'));content.append(section);
 try{
  const {row:m,catalog}=await loadOvercapMaterial(modern,r);if(token!==dialogToken)return;
  section.append(el('p',(overcapMaterialLabel[m.status]||m.status)+' · 외부 자금 '+fmt(m.funds.external)+' · 모집 '+fmt(m.funds.birth)+' · 시술 '+fmt(m.funds.training)));
  const table=el('table'),h=el('tr');for(const x of ['재료','외부 확보','연구 소모','모집','시술','총소모','재사용 표본','공급 근거'])h.append(el('th',x));table.append(h);
  for(const x of m.materials.slice().sort((a,b)=>Number(!!b.pool)-Number(!!a.pool)||b.training-a.training||b.birth-a.birth||a.id.localeCompare(b.id))){
   const c=catalog[x.id],tr=el('tr'),item=el('td');item.append(link(c?.name||name(x.id),search('item',x.id)));tr.append(item);
   for(const n of [x.external,x.lab,x.birth,x.training,x.gross,x.reusableSampleUses])tr.append(el('td',fmt(n)));
   const detail=(overcapSourceLabel[c?.kind]||c?.kind||'미확인')+(x.pool?' · 한도 '+fmt(x.pool.cap)+' · 이벤트 미연결 '+fmt(x.pool.unbackedExternalUnits):'');
   tr.append(el('td',detail));table.append(tr);
  }
  section.append(table,el('p','총소모는 기록된 직접 소비량이며 중간재·자동 연구·환급은 포함하지 않습니다. 재사용 표본은 사용 횟수입니다.','small'),link('전체 재료 원장 JSON','data/'+sourceOf(r).material));
 }catch(e){if(token===dialogToken)section.append(el('p','재료 상세 미연결: '+e.message));}
}
async function showResearch(r){
 const token=++dialogToken,dialog=$('researchDialog'),content=$('researchContent'),source=sourceOf(r);
 $('researchTitle').textContent=originName(r.origin)+' · 연구 이력';
 content.replaceChildren(link(r.rootRoute?'기존 출발 경로':'전체 육성 근거',routeUrl(r)),el('p','불러오는 중…'));
 if(!dialog.open)dialog.showModal();
 if(r.production){
   const p=r.production;
   content.replaceChildren(el('h3','조건부 육성 기록 · '+name(p.choice)),
    el('p','출생 TU '+fmt(p.birthTu)+' · 나머지 출생 능력치 '+p.otherStatsBand+' · 원장 '+fmt(p.actionCount)+'행동 / '+fmt(p.researchCount)+'종 연구. 기록 영구치이며 성장캡·전체 분기·게임 완결 미인증.'),
    link('생산 원장 JSON',p.routePath),document.createTextNode(' · '),link('생산 보고서',p.reportPath));
   if(p.ledgerPath)content.append(document.createTextNode(' · '),link('월별 연구 근거',p.ledgerPath));
   const host=el('section');content.append(el('h3','시간순 연구·육성 경로'),host);
   const {result,status}=await tracker.resolve(r);
   if(token!==dialogToken)return;
   chronologyNotice(content,status);renderLogicalResearchRoute(host,result,name,modern.researchRules);return;
  }
  if(r.overcapEvidence){try{const v=await loadOvercapEvidence(modern,r);if(token!==dialogToken)return;content.replaceChildren(el('h3',r.successorEvidence?'후속 육성 · 조건부 재생':'성장캡 초과 훈련 · 조건부 재생'),el('p','훈장 보너스 제외 · 원 작업자의 독립 시간순 재생 근거. 승리 분기·한정 재료·최종 종결 미인증. 성장캡은 기록 원시값에서 산출한 조건부 성장 투영입니다.'));const t=el('table'),h=el('tr');for(const x of ['능력치','기록 영구치','조건부 성장캡'])h.append(el('th',x));t.append(h);for(const [i,k] of statKeys.entries()){const tr=el('tr');for(const x of [labels[k],fmt(r.current[i]),fmt(r.cap[i])])tr.append(el('td',x));t.append(tr);}if(r.successorEvidence)content.append(el('p','기초 경로 대비 성장캡 합계 +'+fmt(r.capGain)+' · 활성 분기 후보 '+fmt(r.fullyActiveBranchCandidates.length)+'개 · 종결 미인증'),link('기초 육성 경로','soldiers/modern/?'+new URLSearchParams({group:'routes',routeStatus:'conditional',q:v.sourceId})+'#originMaxima'));content.append(t,el('p','활성 연구 '+v.activeResearch.length+'개 · 난이도 '+v.difficulty),el('p','시술: '+v.order.map(name).join(' → ')));for(const [title,data] of [['활성 연구',v.activeResearch],['시점별 이정표',v.milestones]]){const d=el('details');d.append(el('summary',title+' ('+data.length+')'));d.append(el('pre',JSON.stringify(data,null,2)));content.append(d);}const routeHost=el('section');content.append(el('h3','시간순 연구·육성 경로'),routeHost);const replayed=await tracker.resolve(r,{actions:v.actions,full:true});if(token!==dialogToken)return;chronologyNotice(content,replayed.status);renderLogicalResearchRoute(routeHost,replayed.result,name,modern.researchRules);content.append(link('원본 재생 원장 JSON','data/'+source.file));await appendOvercapMaterials(content,r,token);}catch(e){if(token===dialogToken)content.replaceChildren(el('p',e.message));}return;}
 if(!source?.index){content.replaceChildren(el('p','전체 행동 원장 미연결 · 시간순 경로 미재생'),link('원본 경로에서 연구·시술 이력 보기',routeUrl(r)));return}
 try{
  const w=readResearchWitness(await indexLoad(source.index),r,metadata);if(token!==dialogToken)return;
  content.replaceChildren(link(r.rootRoute?'기존 출발 경로':'전체 육성 근거',routeUrl(r)),el('h3','시술 시점별 연구 요구'));
  if(r.fixedModelOptimum){const proof=r.fixedModelOptimum;content.append(el('h3','고정 연구 모형의 12능력치 동시 상계 도달'),el('p','이 연구 세트와 출발 상태에서 결정론적 비복제 생존 시술·성장을 허용한 조건부 모형의 상계와 기록 수치가 모두 일치합니다. 연구 순서 전체, 추가 연구, 실제 자원 및 미지원 행동의 최종 인증은 아닙니다.'),el('p',statKeys.map((k,i)=>labels[k]+' '+fmt(proof.vector[i])).join(' · ')),el('p','연구 세트 '+proof.researchSet+' · 상계 근거 '+proof.bound,'small'),link('조건부 상계 도달 원장','data/soldier-final-career-fixed-model-optima.json.gz'));}
  if(r.researchTransition){const t=r.researchTransition;content.append(el('h3','추가 연구 전후 상계와 실제 도달치'),el('p','동일 경로의 연구 직전 상태와 직후 상태를 비교한 조건부 모형입니다. 연구 전후 상계는 달성 수치가 아니며, 다른 육성 경로 전체의 최고치를 뜻하지 않습니다.'));const tbl=el('table');const head=el('tr');for(const x of ['능력치','연구 전 상계','연구 후 상계','기록 영구치','연구 전 상계 초과'])head.append(el('th',x));tbl.append(head);for(const [i,k] of statKeys.entries()){const row=el('tr');for(const x of [labels[k],fmt(t.beforeAxes[i]),fmt(t.afterAxes[i]),fmt(r.current[i]),t.actualExceeded[i]>0?'+'+fmt(t.actualExceeded[i]):t.actualExceeded[i]===null?'—':'0'])row.append(el('td',x));tbl.append(row);}content.append(tbl,el('p','연구 세트 '+t.sourceSet+' → '+t.resultSet,'small'),link('연구 확장 이전 상계 초과 원장','data/soldier-final-career-research-breakthroughs.json.gz'));}
  if(r.jointResearch){const j=r.jointResearch;content.append(el('h3','공동 연구 세트와 실제 수행 시술'),el('p','요청 '+j.requested.length+'개 중 '+j.achieved.length+'개 연구를 한 상태에서 동시에 활성화했습니다. '+(j.full?'요청 전체 충족':'부분 충족')+' · 실제 지원 시술 '+j.applied.length+'종. 시술 수행과 최종 특성 보유는 별개입니다.'),el('p','활성 연구: '+j.achieved.map(name).join(' · ')),el('p','남은 연구: '+(j.remaining.map(name).join(' · ')||'없음')),el('p','지원 시술: '+j.targets.map(name).join(' · ')),el('p','실제 후속 수행: '+(j.applied.map(name).join(' · ')||'아직 없음')),link('공동 연구·시술 근거 원장','data/soldier-final-career-joint-research.json.gz'));}
  if(r.retention){const t=r.retention;content.append(el('h3','시술 후 실제 유지 특성'),el('p','해당 연구 그래프 출발 상태 '+t.before.length+'종 → 현재 '+t.after.length+'종 · 신규 '+t.gained.length+'종 · 소실 '+t.lost.length+'종. 전체 게임 최종 특성 상한은 아닙니다.'),el('p','추가된 특성: '+(t.gained.map(name).join(' · ')||'없음')),el('p','소실된 특성: '+(t.lost.map(name).join(' · ')||'없음')),el('p','현재 보유: '+t.after.map(name).join(' · ')));if(r.jointResearch)content.append(el('p','공동 연구 후 수행 시술에서 얻어 현재 남은 신규 특성: '+(r.jointResearch.retainedApplied?.map(name).join(' · ')||'없음')));if(t.lossless)content.append(link('기존 특성 무손실 증가 근거 원장','data/soldier-final-career-retained-traits.json.gz'));}
  if(r.resetRecovery){const t=r.resetRecovery;content.append(el('h3','마지막 기록 초기화 이후 재육성'),el('p',name(t.action)+' · '+name(t.beforeBody)+' → '+name(t.afterBody)+' · 초기화 직전 '+t.beforeTraits.length+'종 → 직후 '+t.afterTraits.length+'종 → 현재 '+t.currentTraits.length+'종. 초기화 전 대비 '+(t.netVsBefore>0?'+':'')+t.netVsBefore+'종.'),el('p','초기화로 소실: '+(t.removed.map(name).join(' · ')||'없음')),el('p','다시 획득: '+(t.regained.map(name).join(' · ')||'없음')),el('p','초기화 전에는 없던 현재 특성: '+(t.newVsBefore.map(name).join(' · ')||'없음')),el('p','아직 회복하지 못한 초기화 전 특성: '+(t.lostVsBefore.map(name).join(' · ')||'없음')));const tbl=el('table');const head=el('tr');for(const x of ['능력치','초기화 전','초기화 직후','현재'])head.append(el('th',x));tbl.append(head);for(const [i,k] of statKeys.entries()){const row=el('tr');for(const x of [labels[k],fmt(t.beforeVector[i]),fmt(t.afterVector[i]),fmt(r.current[i])])row.append(el('td',x));tbl.append(row);}content.append(tbl,el('p','원장에 기록된 초기화만 추적하며, 이전 출발 경로의 초기화는 포함하지 않을 수 있습니다.','note'),link('초기화 이후 재육성 근거','data/soldier-final-career-reset-recovery.json.gz'));}
  if(r.researchDiscovery){const t=r.researchDiscovery;content.append(el('h3','미확보 연구 분기·목표 신규 재생'),el('p',t.goal.map(name).join(' · ')),el('p','이 생산기의 기존 연구 이력에서 확보하지 못했던 분기·연구 목표를 재생한 결과입니다. 게임에 새로운 연구가 추가된 것은 아닙니다.'),link('신규 연구 목표 탐색 원장','data/soldier-final-career-research-discoveries.json.gz'));}
  if(r.birthEvidence){const t=r.birthEvidence,mode={DIRECT_ACTIVE:'기존 연구 활성 상태에서 모집',RESEARCH_THEN_BIRTH:'선행 연구 후 모집',EARLY_BIRTH:'모집 후 분기 연구 확정'}[t.mode]||t.mode;content.append(el('h3','모집 시점 및 조건부 육성'),el('p',mode+' · 모형의 '+t.birthMonth+'개월 시점 · 모집 시 초기 능력치 최솟값을 사용합니다.'),el('p','모집 요구 연구: '+t.requiredResearch.map(name).join(' · ')),el('p','재생된 연구·모집·후속 성장 경로입니다. 실제 자원 수급, 연구 기간, 모집 가능 시점 전체 및 최종 최고치는 미인증입니다.'),link('모집·육성 근거 원장','data/soldier-population-missing-origin-career.json.gz'));}
  const rankDefault=registry?.populationMissingOriginCareer?.routes?.[r.id]?.rankDefault;
  if(rankDefault){
   content.append(el('h3','기본 계급 승급 가정'),el('p','원본 병종에 별도 계급 목록이 없고 승급이 허용된 경우, OXCE의 기본 계급 0~5를 조건부 적용한 경로입니다. 설치된 8.7.1 실행 파일의 동작 일치 및 실제 승급 달성은 미인증입니다.','note'),el('p',rankDefault.promotions.map(p=>name(p.body)+' '+p.rank+' ('+(p.index+1)+'번째 행동)').join(' · ')),link('OXCE 공개 엔진 승급 규칙','https://github.com/MeridianOXC/OpenXcom/blob/oxce-plus/src/Savegame/Soldier.cpp'));
  }
  const lifecycle=registry?.populationMissingOriginCareer?.routes?.[r.id]?.lifecycle;
  if(lifecycle){
   content.append(el('h3','동일 대원 부활 및 회복 경로'),el('p','원본 OXCE 8.7.1 부활 처리에 근거한 조건부 재생입니다. 전투 사망, 필요한 시체 회수, 숙소 확보 및 이송·회복 완료는 가정하며 실제 게임 실행이나 정확한 달력 시점은 인증하지 않습니다.','note'));
   for(const q of lifecycle.steps)content.append(el('p',name(q.transform)+' · '+(q.index+1)+'번째 행동 · '+(q.corpseRecovered?'시체 회수 필요·가정':'시체 회수 불필요')+' · 이송 '+q.transferHours+'시간 · 회복 '+q.recoveryDays+'일'));
   content.append(el('p','복제가 아닌 동일 대원의 육성 이력입니다. 후속 종결 여부는 별도 판정합니다.','small'));
  }
  const flatRoll=registry?.populationMissingOriginCareer?.routes?.[r.id]?.flatRoll;
  if(flatRoll){
   const samples={MIN:'최소',MID:'중간',MAX:'최대'};
   content.append(el('h3','무작위 능력치 변화 결과 가정'),el('p','원본 시술의 독립 정수 가산 범위 안에서 선택한 구체적 결과를 시간순으로 재생했습니다. 실제 게임의 확률·난수 구현 일치 및 전체 결과 탐색은 미인증입니다. 중간값은 기댓값이 아니며, 표시된 가산량과 최종 능력치 변화는 상하한 적용 때문에 다를 수 있습니다.','note'));
   for(const q of flatRoll.rolls){
    content.append(el('p',name(q.transform)+' · '+(samples[q.band]||q.band)+' 결과 · '+(q.index+1)+'번째 행동'));
    content.append(el('p',statKeys.map(k=>labels[k]+' '+(q.flat[k]>=0?'+':'')+q.flat[k]).join(' · '),'small'));
   }
  }
  if(r.researchTraitPair){
   const ref=r.researchTraitPair,sets=registry.careerCompletion.researchTraitSets,path=sets.paths[ref.pathId],traits=sets.traits[ref.traitId];
   content.append(el('h3',r.modelComplete?'원장상 최종 후보 · 특성 세트':'연구경로 · 특성 결합 후보'),el('p',r.modelComplete?'기존 원장이 최종 연구 목표에 도달했다고 분류한 후보입니다. 현재 시간순 엔진의 판정은 이 화면 상단에 별도 표시합니다. 실제 게임 승리 또는 최고치 인증은 아닙니다.':'동일 대원 시간순 재생 근거. 실제 게임 승리 또는 최고치 인증은 아닙니다.'),el('p','재생 가정: '+(ref.assumptions.join(' · ')||'없음')),
    el('p','현재 충족 최종 연구 목표: '+(ref.goals.join(' · ')||'없음')),el('p','계통상 도달했던 목표: '+(ref.historyGoals.join(' · ')||'없음')),
    el('p','연구 행동 '+path.actions.length+'회 · 활성 연구 '+path.active.length+'종 · 비활성 연구 '+path.disabled.length+'종'),
    el('p','결합 후보 ID: '+ref.pairId,'small'));
   const t=el('div');appendList(t,Object.keys(traits),'bonus',' · ',traits);content.append(el('h3','재생된 보유 특성·중첩'),t);
   const d=el('details');d.append(el('summary','현재 활성 연구 ('+path.active.length+')'));const a=el('div');appendList(a,path.active,'research');d.append(a);content.append(d);
   if(path.disabled.length){const q=el('details');q.append(el('summary','현재 비활성 연구 ('+path.disabled.length+')'));const a=el('div');appendList(a,path.disabled,'research');q.append(a);content.append(q);}
   content.append(el('p','후속 탐색: '+(ref.pendingExpansion?'미확장':ref.openEdges.length+'개 후속·미해결 행동')+' · 전체 탐색 및 실제 승리 미인증'));
  }
  const budget=registry.careerCompletion?.materialBudget;
  if(budget&&r.id?.startsWith('MISSCAR:')){
   content.append(el('h3','재료 획득 가정 · 한정 공급량'),el('p','범용 재료 조달은 가정합니다. 한정품은 각 대안 육성경로에서 별도로 계산하며 여러 대안을 동시에 실현할 수 있다는 뜻은 아닙니다.'));
   const entry=budget.records?.[r.id];
   if(entry){
    const tbl=el('table'),head=el('tr');for(const x of ['한정 재료','이력상 조달','소비','공급 상한','잔여 한도','근거'])head.append(el('th',x));tbl.append(head);
    for(const [id,u] of Object.entries(entry.use)){const f=budget.finite[id],tr=el('tr');for(const x of [f?.name||name(id),fmt(u.granted),fmt(u.consumed),fmt(u.cap),fmt(u.remaining),f?.hard?'확정 한도':'확인된 이벤트 공급분'])tr.append(el('td',x));tbl.append(tr);}
    content.append(tbl);
    if(entry.hard.length||entry.uncertain.length)content.append(el('p','재료 한도 미해결: '+[...entry.hard,...entry.uncertain].join(' · '),'note'));
   }else content.append(el('p','이 재생 경로에서 집계된 한정 재료 소비 없음.'));
   content.append(el('p','획득처 자료가 불완전한 재료의 총 공급량은 미확인입니다. 잔여 한도는 다른 대원의 소비를 제외한 잠재 한도이며 실제 인벤토리 수량은 아닙니다.','note'));
  }
  if(r.researchSet)content.append(el('p','연구 세트: '+r.researchSet,'small'));
  const gates=el('ol',undefined,'dialog-list');
  for(const g of w.gates){const li=el('li');li.append(link(name(g.transform),search('training',g.transform)),document.createTextNode(' · '));appendList(li,g.requires,'research');gates.append(li)}
  content.append(gates,el('h3','시간순 연구·육성 경로'));
  const routeHost=el('section');content.append(routeHost);
  const {result,status}=await tracker.resolve(r,{actions:w.fullActions||w.actions,full:!!w.fullActions,contextual:!!w.fullActions});
  if(token!==dialogToken)return;
  chronologyNotice(content,status);
  renderLogicalResearchRoute(routeHost,result,name,modern.researchRules);
  if(status.kind==='replayed'&&r.modelComplete&&w.fullActions)content.append(mountLiveCareerGuide({route:r,actions:w.fullActions,modern,name,branch:branches.get(r.branch),terminalGoals:(registry.careerCompletion?.terminalRule?.targets||[]).filter(t=>r.researchTraitPair?.goals?.includes(t.id)).flatMap(t=>t.researchGoals||[])}));

 }catch(e){if(token===dialogToken)content.replaceChildren(el('p',e.message),link('원본 경로',routeUrl(r)))}
}
function detailsList(td,items,kind,title){
 if(!items){td.textContent='—';return}
 if(!items.length){td.textContent='0';return}
 const d=el('details'),s=el('summary',title||items.length+'개');d.append(s);
 const content=el('div');appendList(content,items,kind);d.append(content);td.append(d);
}
function renderHead(){
 const row=el('tr');
 for(const [key,title,cls] of columns){
  const th=el('th',undefined,cls);th.scope='col';
  if(sortable.has(key)){
   th.setAttribute('aria-sort',sort===key?(dir==='asc'?'ascending':'descending'):'none');
   const btn=el('button',title+(sort===key?(dir==='asc'?' ▲':' ▼'):''));btn.type='button';
   btn.onclick=()=>{dir=sort===key?(dir==='asc'?'desc':'asc'):['origin','body','captain','branch','path','cause','queen','codex','source','status'].includes(key)?'asc':'desc';sort=key;page=0;sync();render()};th.append(btn)
  }else th.textContent=title;
  row.append(th);
 }
 $('head').replaceChildren(row);
}
function renderRow(r,f){
 const tr=el('tr');tr.dataset.routeKey=r.key;tr.dataset.careerStatus=rowStatus(r);tr.dataset.originId=r.origin||'';tr.dataset.bodyId=r.body||'';if(r.complete&&r.completionId)tr.dataset.admissionId=r.completionId;tr.classList.toggle('selected',selected.has(r.key));const b=branches.get(r.branch),p=profiles.get(r.origin),source=sourceOf(r);
 for(const [key,title,cls] of columns){
  const td=el('td',undefined,cls);let filled=false;
  if(key==='total'||statKeys.includes(key)){td.textContent=fmt(statValue(r,key,f.metric,profiles));if(r.production&&f.metric==='cap'){td.textContent='기록 '+fmt(statValue(r,key,'current',profiles));td.title='기록 영구치 · 성장캡 미확정';}filled=true}
  else switch(key){
  case 'select':{const cb=el('input');cb.type='checkbox';cb.checked=selected.has(r.key);cb.setAttribute('aria-label',originName(r.origin)+' 행 선택');cb.onchange=()=>{if(cb.checked)selected.add(r.key);else selected.delete(r.key);tr.classList.toggle('selected',cb.checked);if($('selectedOnly').checked)render();else updateSelection()};td.append(cb);filled=true;break}
  case 'origin':td.append(link(originName(r.origin),'soldiers/modern/?'+new URLSearchParams({group:'origin',origin:r.origin})+'#originMaxima'));const detail=el('button','출생·연구 상세','small');detail.type='button';detail.dataset.openOrigin=r.origin;td.append(detail);if(p?.soldierKoName)td.append(el('span',p.soldierKoName,'small'));filled=true;break;
  case 'body':if(r.body){td.append(link(name(r.body),search('soldier',r.body)));filled=true}break;
  case 'captain':if(b){appendList(td,b.captain,'research',' → ');filled=true}break;
  case 'branch':if(r.powerChoice){td.textContent=name(r.powerChoice)+' · 전체 분기 미확정';filled=true;break;}if(r.branch){if(f.a===r.branch||f.b===r.branch)td.append(el('span',[f.a===r.branch?'A':'',f.b===r.branch?'B':''].filter(Boolean).join('/')+' ','pair-tag'));td.append(link(b?'#'+b.rank:r.branch,branchUrl(r.branch)));filled=true}break;
  case 'path':case 'cause':case 'queen':case 'codex':if(b?.choices[key]){td.append(link(name(b.choices[key]),search('research',b.choices[key])));filled=true}break;
  case 'material':{if(r.overcapEvidence&&r.materialEvidence){const m=r.materialEvidence;for(const x of m.finiteInputs){const d=el('div',undefined,'small');d.append(link(x.name+' ×'+fmt(Math.max(x.external,x.gross))+' / '+fmt(x.cap),search('item',x.id)));td.append(d);}if(!m.finiteInputs.length)td.append(el('div','색인상 한정품 없음','small'));td.append(el('div',(overcapMaterialLabel[m.status]||m.status)+(m.unresolvedCount?' · 미확인 '+fmt(m.unresolvedCount)+'종':''),'small'));td.title='경로별 재료 소비 원장 · 실제 획득 및 예산 미인증. 상세 이력에서 재료별 수량 확인.';filled=true;break;}const costs=materialIndex.cost(r.id);if(costs){const used=materialIndex.ids.flatMap((id,i)=>costs[i]>0?[[id,costs[i]]]:[]);if(used.length){for(const [id,n] of used){const d=el('div',undefined,'small');d.append(link((materialIndex.finite[id]?.name||name(id))+' ×'+n,search('item',id)));td.append(d);}}else td.textContent='0';td.title='확인된 한정 재료만 합산하지 않고 각각 표시합니다.';filled=true;}break;}
  case 'depth':if(!r.missing){td.textContent=fmt(r.order.length);filled=true}break;
  case 'order':if(!r.missing){
    appendList(td,r.order,'training',' → ');
    const compact=compactRecords[r.id],betterId=compact?.status==="COMPACT_REPLAY"?"MISSCAR:"+compact.graph+":"+compact.to:null,better=registry?.populationMissingOriginCareer?.routes?.[betterId];
    if(better&&r.source==="missingbirth"&&better.canonicalStateHash===compact.targetStateHash&&registry.populationMissingOriginCareer.routes[r.id]?.canonicalStateHash===compact.sourceStateHash&&better.order.length<r.order.length){
     const note=el('div',undefined,'small');note.append(link('동일 효과 단축 경로 ('+fmt(r.order.length-better.order.length)+'회 절약)',routeUrl({id:betterId,...better})));td.append(note);
    }else if(compactTargets.has(r.id)){td.append(el('div','반복 압축 재생 근거 확보','small'));}
    filled=true
   }break;
  case 'traitCount':if(r.traits!==null){td.textContent=fmt(r.traits.length);filled=true}break;
  case 'traits':if(r.traits!==null){appendList(td,r.traits,'bonus',' · ',r.traitCounts);filled=true}break;
  case 'research':if(r.legacy||r.birthOnly){td.append(link('출생·연구 원본',r.detailUrl));filled=true;}else if(!r.missing){const btn=el('button',source?.index||r.production?'시점별 이력':'원본 이력');btn.type='button';btn.onclick=()=>showResearch(r);td.append(btn);if(r.requiredResearch?.length){const req=el('div');detailsList(req,r.requiredResearch,'research','요구 연구 '+r.requiredResearch.length+'개');td.append(req)}filled=true}break;
  case 'blocked':if(b?.blockedResearch){detailsList(td,b.blockedResearch,'research');filled=true}break;
  case 'acquisition':if(p){
   const items=p.acquisitionRequiredItems||{},req=p.requires||[];const d=el('details'),label=p.sourceType||'획득';
   d.append(el('summary',name(p.sourceId)||label));
   const div=el('div');if(req.length)appendList(div,req,'research');
   for(const [id,n] of Object.entries(items)){div.append(el('br'),link(name(id)+' ×'+n,search('item',id)))}
   if(p.cost!=null)div.append(el('span','비용 '+fmt(p.cost),'small'));
   if(p.time!=null)div.append(el('span','시간 '+fmt(p.time),'small'));
   d.append(div);td.append(d);filled=true
  }break;
  case 'difficulty':if(r.difficulties.length){td.textContent=r.difficulties.join(', ');filled=true}break;
  case 'rank':if(r.rank!=null){td.textContent=String(r.rank);if(registry?.populationMissingOriginCareer?.routes?.[r.id]?.rankDefault){td.append(el('div','기본 계급 가정','small'));}filled=true}break;
  case 'medals':if(r.medals){const entries=Object.entries(r.medals);if(entries.length){for(const [id,level] of entries){const d=el('div');d.append(link(name(id)+' '+(Number.isInteger(level)?String(level+1)+'단계':'단계 미확인'),search('bonus',id)));td.append(d);}td.title='시술 조건 충족을 위해 가정한 훈장. 이 열의 보너스는 비교 능력치에 포함되지 않습니다.';}else td.textContent='—';filled=true}break;
  case 'status':td.textContent=r.complete?(r.globalOptimal?'원장상 전역 최고치 인증':r.modelComplete?'원장상 최종 후보 (조건부)':'원장상 완결 후보'):r.birthOnly?'출생 기준값':r.legacy?'기존 조건부 수치':r.missing?'미연결':r.production?'조건부 생산 기록 · 성장캡 미확정':r.successorEvidence?'후속 육성 · 종결 미인증':r.overcapEvidence?'성장캡 초과 육성 · 종결 미인증':r.researchTraitPair?.goals.length?'최종 연구 도달 · 후속 탐색':r.researchTraitPair?'최종 연구 계통·결합 후보':r.fixedModelOptimum?'고정 연구 상계 도달':r.conditionalScopeComplete?'조건부 종결':'조건부 탐색';td.append(chronologyBadge(r));if(registry?.populationMissingOriginCareer?.routes?.[r.id]?.flatRoll)td.append(el('div','난수 결과 가정','small'));filled=true;break;
  case 'source':if(r.production){const b=el('button','생산 근거','small');b.type='button';b.onclick=()=>showResearch(r);td.append(b);filled=true;break;}if(r.legacy||r.birthOnly){td.append(link(r.birthOnly?'출생 원본':'기존 출생 원장',r.detailUrl));filled=true;}else if(source){td.append(link(source.label,routeUrl(r)));if(r.rootRoute)td.append(el('span','출발 경로','small'));td.title=r.id;filled=true}break;
  }
  if(!filled){td.textContent='—';td.classList.add('missing')}
  tr.append(td);
 }
 return tr;
}
function updateSelection(){$('clearSelection').textContent='선택 해제 ('+selected.size+')';$('clearSelection').disabled=!selected.size}
function render(){
 if(!isActive())return;
 const f=filter(),all=rows;
 const scoped=(f.routeStatus==='combined'?all.filter(r=>!r.birthOnly&&!r.missing):unifiedStatusRows(f.routeStatus==='all'?all.filter(r=>!r.complete):all,f.routeStatus)).filter(r=>f.careerClass==='all'||careerClass(r)===(f.careerClass||'ordinary'));
 const filtered=filterTable(scoped,f,context()),rawCompleteRows=filtered.filter(r=>r.complete===true),others=filtered.filter(r=>r.complete!==true);
 const completeRows=f.maxView!=='all'&&!f.selectedOnly?repeatComparison.filter(rawCompleteRows):rawCompleteRows;
 const useFrontier=f.maxView!=='all'&&!f.selectedOnly&&!['birthMin','birthMax'].includes(f.metric)&&dir==='desc'&&(sort==='total'||statKeys.includes(sort));
 const materialView=useFrontier&&f.maxView==='material';
 const comparison=useFrontier?(materialView?materialComparisonRows(completeRows,materialIndex):maxComparisonRows(completeRows)):completeRows;
 const sorted=sortTable([...comparison,...others],sort,dir,f.metric,context());
 const matches=groupUnifiedRows(sorted,group());
 const size=Number($('pageSize').value),pages=Math.max(1,Math.ceil(matches.length/size));page=Math.min(page,pages-1);
 $('status').textContent=fmt(matches.length)+'개 표시 / '+fmt(filtered.length)+'개 필터 일치 · 원장상 완결 후보 '+fmt(completeRows.length)+(rawCompleteRows.length>completeRows.length?' · 동일효과 반복 경로 '+fmt(rawCompleteRows.length-completeRows.length)+'개 숨김':'')+' · 조건부 '+fmt(others.filter(r=>rowStatus(r)==='conditional').length)+' · 출생 '+fmt(others.filter(r=>r.birthOnly).length)+' · 미연결 '+fmt(others.filter(r=>r.missing&&!r.birthOnly).length)+(useFrontier?' · '+(materialView?'수치·한정품 동시 지배':'완결 수치 지배')+' 경로 '+fmt(completeRows.length-comparison.length)+'개 숨김':'')+(materialView?' · 한정품 소비 미확인 '+fmt(completeRows.filter(r=>materialIndex.cost(r.id)===null).length)+'개 보존':'')+(loaded<ledgers.length?' · 원장 연결 중':'');
 $('maxViewWrap').hidden=f.routeStatus!=='complete';
 if(completion)document.getElementById('catalogStatus').textContent=completionSummaryText(completion);
 $('status').textContent+=(f.careerClass==='chort'?' · 코르트 비교 (출생처는 획득 근거)':f.careerClass==='all'?' · 전체 병종 (코르트 포함)':' · 코르트 제외')+' · 성장캡 초과 기초 '+fmt(all.filter(r=>r.overcapEvidence&&!r.successorEvidence).length)+'개 / 후속 '+fmt(all.filter(r=>r.successorEvidence).length)+'개 / 재료 연결 '+fmt(all.filter(r=>r.overcapEvidence&&r.materialEvidence).length)+'개 (최종 미합산)'+researchFilters.notice();
 // Separate strict admission from filtered display and conditional exploration.
 const status=$('status');
 status.dataset.routeStatus=loaded===ledgers.length?(errors.length?'partial':'loaded'):'loading';
 status.dataset.admissionStatus=admission.status;
 status.dataset.displayedCount=String(matches.length);
 status.dataset.filteredCount=String(filtered.length);
 status.dataset.viewGroup=group();
 status.dataset.viewStatus=f.routeStatus;
 if(admission.expected===null)delete status.dataset.expectedAdmissionCount;else status.dataset.expectedAdmissionCount=String(admission.expected);
 if(admission.actual===null)delete status.dataset.admittedCount;else status.dataset.admittedCount=String(admission.actual);
 status.textContent+=admission.status==='ready'?' · 전체 원장 승인 '+fmt(admission.actual)+'개':admission.status==='loading'?' · 승인 원장 연결 중':' · 승인 원장 일부 미연결 (0개로 확정하지 않음)';
 $('errors').hidden=!errors.length;$('errors').textContent=errors.join(' · ');
 $('page').textContent=(page+1)+' / '+pages;$('prev').disabled=page===0;$('next').disabled=page>=pages-1;
 renderHead();const frag=document.createDocumentFragment();
 visibleReplayRows=matches.slice(page*size,(page+1)*size);for(const r of visibleReplayRows)frag.append(renderRow(r,f));
 if(!matches.length){const tr=el('tr'),td=el('td',(f.researchAction||f.researchSequence)&&!researchFilters.index()?'연구 이력 연결 중…':loaded<ledgers.length?'통합 원장을 읽는 중…':errors.length?'일부 원장 연결 오류. 미연결 자료를 0개로 확정하지 않습니다.':f.routeStatus==='complete'?'원장상 최종 후보 없음 · 탐색 자료는 경로 상태에서 열람':'필터에 맞는 탐색 경로 없음');td.colSpan=columns.length;if(f.routeStatus==='complete'&&loaded===ledgers.length){for(const [value,label] of [['conditional','조건부 육성 경로 보기'],['birth','출생 기준값 보기']]){const button=el('button',label,'small');button.type='button';button.dataset.switchRouteStatus=value;button.onclick=()=>{$('routeStatus').value=value;if(value==='birth')$('metric').value='birthMin';else if(['birthMin','birthMax'].includes($('metric').value))$('metric').value='cap';page=0;sync();render()};td.append(document.createTextNode(' '),button);}}tr.append(td);frag.append(tr)}
 $('results').replaceChildren(frag);updateSelection();
}
for(const id of controls){
 if(checks.has(id))$(id).checked=params.get(id)==='1';
 else if(['minDepth','minTraits'].includes(id))$(id).value=params.get(id)||'';
 else if(id==='q'){if(params.get('group')==='routes'&&!$(id).value&&params.has('populationRoute'))$(id).value=params.get('populationRoute')}else if(['difficulty','metric','maxView','careerClass','routeStatus'].includes(id)&&[...$(id).options].some(o=>o.value===params.get(id)))$(id).value=params.get(id);
}
if(!params.has('routeStatus')&&params.get('scope')==='reference')$('routeStatus').value='all';
if($('routeStatus').value==='birth'&&!params.has('metric'))$('metric').value='birthMin';
if((params.get('q')||params.get('populationRoute')||'').match(/^(MISSCAR|POPEXT|POP|GROW|ALTCAR):/))$('maxView').value='all';
if(!params.has('careerClass')&&params.get('body')===CHORT_BODY)$('careerClass').value='chort';
if(params.has('a')||params.has('b')||location.hash==='#branchCompare')$('branchCompare').open=true;

for(const id of controls.filter(k=>k!=='q'&&!multi[k]))$(id).onchange=()=>{
 if(initial||!isActive())return;
 if(id==='a'||id==='sameChoices'){if($('sameChoices').checked&&$('b').value&&!sameChoices(branches.get($('a').value),branches.get($('b').value)))$('b').value='';populate()}
 if(id==='routeStatus'&&$('routeStatus').value==='birth')$('metric').value='birthMin';
 if(id==='metric'&&['birthMin','birthMax'].includes($('metric').value))$('routeStatus').value='birth';
 if(id==='routeStatus'&&['complete','conditional'].includes($('routeStatus').value)&&['birthMin','birthMax'].includes($('metric').value))$('metric').value='cap';
 if(id==='body'&&$('body').value===CHORT_BODY)$('careerClass').value='chort';
 if(id==='body'&&$('body').value&&$('body').value!==CHORT_BODY&&$('careerClass').value==='chort')$('careerClass').value='ordinary';
 if(id==='careerClass'&&$('careerClass').value!=='all'&&$('body').value&&($('body').value===CHORT_BODY)!==($('careerClass').value==='chort'))$('body').value='';
 if(id==='branch'&&$('branch').value){$('a').value='';$('b').value=''}
 if((id==='a'||id==='b')&&$(id).value)$('branch').value='';
 page=0;sync();render();
};
$('reset').onclick=()=>{initial=false;minima.clear();researchFilters.clear();for(const id of controls)if(multi[id])multi[id].clear();else if(checks.has(id))$(id).checked=false;else if(['q','minDepth','minTraits'].includes(id))$(id).value='';else $(id).selectedIndex=0;sort='total';dir='desc';page=0;populate();sync();render()};
$('clearPair').onclick=()=>{$('a').value='';$('b').value='';$('sameChoices').checked=false;populate();page=0;sync();render()};
$('clearSelection').onclick=()=>{selected.clear();$('selectedOnly').checked=false;page=0;sync();render()};
$('prev').onclick=()=>{page--;render();$('tableScroll').scrollTop=0};$('next').onclick=()=>{page++;render();$('tableScroll').scrollTop=0};$('pageSize').onchange=()=>{page=0;render()};
$('researchClose').onclick=()=>{dialogToken++;$('researchDialog').close()};
async function load(){
 try{
 if(modern?.meta?.mod?.version!=='v.o2')throw Error('2.1 병종 자료가 아닙니다');
 metadata=modern.meta.source.metadataSha256;
 names={...(registry?.labels||{}),...(catalog?.names||{})};
 for(const r of [...modern.soldiers,...modern.transformations,...modern.bonuses])names[r.id]=r.koName||r.enName||r.id;
 profiles=new Map(modern.profiles.map(p=>[p.id,p]));researchFilters.refreshNames();
 if(registry?.sourceMetadataSha256===metadata){
  branches=new Map(registry.branches.map(x=>[x.id,x]));
 }else errors.push('공통 분기 원장 미연결');
 branchCaptains=new Map([...branches].map(([id,b])=>[id,b.captain]));
 const legacy=legacyRows();rows=legacy;populate();initial=false;render();
 let production={rows:[],errors:[]};
 try{production=await loadHeroCareerRows(modern);errors.push(...production.errors);}catch(e){errors.push('조건부 생산 원장 미연결: '+e.message);}
 rows=unifyCareerRows([],production.rows,legacy);populate();render();
 let final={rows:[],errors:[]};
 try{final=await loadCareerRows(modern,registry);completion=final.completion;errors.push(...final.errors);const expected=completion?.summary?.completeCombinations,actual=final.rows.length;admission={status:Number.isSafeInteger(expected)&&expected===actual&&!final.errors.length?'ready':'partial',expected:Number.isSafeInteger(expected)?expected:null,actual};if(admission.status!=='ready')errors.push('완결 승인 원장·표시 참조 수 불일치: '+String(expected)+' / '+actual);}catch(e){admission={status:'unavailable',expected:null,actual:null};errors.push('완결 원장 미연결: '+e.message);}
 rows=unifyCareerRows(final.rows,production.rows,legacy);render();
 let exploration={rows:[],errors:[]};
 try{exploration=await loadExplorationRows(modern,registry);}catch(e){exploration.errors.push('탐색 원장 미연결: '+e.message);}
 const represented=new Set([...final.rows,...exploration.rows].map(r=>r.origin));
 const missing=profiles.size?[...profiles.values()].filter(p=>!represented.has(p.id)&&!legacy.some(r=>r.origin===p.id&&r.legacy)).map(p=>({key:'missing:'+p.id,id:null,origin:p.id,body:p.soldierType,branch:null,source:null,order:[],traits:null,rank:null,medals:null,difficulties:[],current:null,cap:null,certified:false,missing:true})): [];
 rows=unifyCareerRows(final.rows,[...exploration.rows,...production.rows],[...legacy,...missing]);if(!params.has('careerClass')&&rows.some(r=>r.id===$('q').value&&r.body===CHORT_BODY))$('careerClass').value='chort';
 errors.push(...exploration.errors);loaded=ledgers.length;populate();render();
 }catch(e){errors.push('병종 원본 미연결: '+e.message);loaded=ledgers.length;initial=false;render()}
}
render();void load();
return {render,groupChanged(){page=0;sync();render();},searchChanged(){page=0;sync();render();}};
}
