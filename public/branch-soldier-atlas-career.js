import {yieldToBrowser} from './db-runtime.js?v=xpz-c-whole-candidate-54-10';
import {directCareerRows,directCareerMetadata} from './data/soldier-career-normalized-v1-direct.js?v=xpz-c-whole-candidate-54-10';
import {completionEvidence} from './soldiers/modern/research-completion-view-v6.js?v=20261202-primary-completion-2';
import {tryNormalizedCareer,visibleCareerResult,keepOriginalCompleteScope,acceptsCareerRepair} from './soldiers/modern/normalized-career-replay-v11.js?v=20261201-unified-repeat-repair-1';
import {loadHeroCareerRows} from './soldiers/modern/hero-career-v171.js?v=20261130-unified-production-1';
import {createCareerReplayTracker,describeCareerReplay} from './soldiers/modern/career-replay-status-v8.js?v=11';
import {prepareForwardData,replayLogicalResearchRoute,repairLogicalResearchRoute,renderLogicalResearchRoute} from './soldiers/modern/logical-research-route.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {ledgers,statKeys,loadCareerRows,loadExplorationRows,routeUrl,branchUrl,readResearchWitness,readCanonicalCareerActions,completionSummaryText,researchActionId,containsOrderedActions} from './branch-soldier-atlas-career-core.js?v=xpz-c-whole-candidate-54-10';
import {mountMultiFilter,mountStatMinimums,mountResearchFilters,writeResearchFilters} from './branch-soldier-atlas-route-filter.js?v=xpz-c-whole-candidate-54-10';
import {sameChoices} from './branch-soldier-atlas-branch-compare-core.js?v=xpz-c-whole-candidate-54-10';
import {statValue,filterTable,sortTable,writeStatMinimums,columnValue} from './branch-soldier-atlas-table-core.js?v=xpz-c-whole-candidate-54-10';
import {unifyCareerRows,unifiedStatusRows,groupUnifiedRows,rowStatus} from './branch-soldier-unified-career-core.js?v=20261130-current-replay-filter-1';
import {maxComparisonRows,careerClass,CHORT_BODY} from './branch-soldier-max-frontier.js?v=82-repeat-compact';
import {createMaterialIndex,materialComparisonRows} from './branch-soldier-material-frontier-v2.js?v=82-repeat-compact';
import {createRepeatComparison} from './branch-soldier-repeat-comparison.js?v=85-final-closure';
import {mountLiveCareerGuide} from './soldiers/modern/live-career-guide.js?v=69';
import {overcapSource,overcapSuccessorSource,loadOvercapRows,loadOvercapSuccessorRows,loadOvercapEvidence,loadOvercapMaterial} from './branch-soldier-overcap-unified.js?v=111';
// Mounted only in the existing Soldier DB's originTable. No standalone page.
import {mountProfileResearchChronology,mountTrainingResearchChronology,mountAcquisitionTechViewer} from './soldiers/modern/acquisition-tech-view.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {trainingDetailHtml} from './soldiers/modern/canonical-rules-v170.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
const root=new URL('./',import.meta.url);
export function mountRouteTable({modern,catalog,registry,isActive,group=()=> 'routes',legacyRows=()=>[],initialErrors=[],normalized=null,loadNormalized=null,openPruningEvidence=null}){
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
let dir=params.get('dir')==='asc'?'asc':'desc',page=0,metadata,loaded=0,errors=[...initialErrors],rows=[],completion=null,profiles=new Map(),names={},branches=new Map(),branchCaptains=new Map(),initial=true,dialogToken=0;
const selected=new Set(),indexCache=new Map(),fmt=x=>Number.isFinite(x)?x.toLocaleString('ko-KR'):'—';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const name=id=>names[id]||id||'—',originName=id=>profiles.get(id)?.sourceKoName||profiles.get(id)?.sourceEnName||id;
const branchName=id=>{const b=branches.get(id);return b?'#'+b.rank+' · '+b.captain.map(name).join(' → ')+' / '+[b.choices.path,b.choices.cause,b.choices.queen,b.choices.codex].map(name).join(' / '):id;};
const link=(text,path)=>{const a=el('a',text);a.href=new URL(path,root);return a};
const search=(kind,id)=>'search/?'+new URLSearchParams({kind,q:id});
const context=()=>({profiles,branches,branchCaptains,names,selected,researchIndex:currentResearchIndex(),pendingResearch});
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
const canReplay=r=>!!r.originWitness||!!r.production||!!r.overcapEvidence||!!sourceOf(r)&&!r.birthOnly&&!r.legacy&&!r.missing;
let preparedChronology;
const prepared=()=>preparedChronology??={...prepareForwardData(modern,catalog),careerReplayPolicies:registry?.sourceMetadataSha256===modern.meta.source.metadataSha256?registry.populationMissingOriginCareer?.summary:null};
const recordsFor=r=>[directCareerMetadata===metadata?directCareerRows[r.key]:null,normalized?.rows?.[r.key],normalized?.carryover?.[r.key]].filter(v=>
 v&&typeof r.hash==='string'&&r.hash===v.hash&&r.origin===v.origin&&r.body===v.body&&
 JSON.stringify(r.order)===JSON.stringify(v.order)&&Array.isArray(v.actions)&&Array.isArray(v.repairChanges)&&['repaired','replayed'].includes(v.kind));
const recordFor=r=>recordsFor(r)[0]||null;
// The detail timeline and comparison filter use the same completion events.
// Original action indexes only prioritize unresolved candidates: repairs and
// automatic awards can add completions absent from those indexes.
const researchSequenceCache=new Map();
// Large produced ledgers are useful only when replaying a real row. Do not
// make the initial catalog depend on downloading and parsing the entire pack.
let normalizedPromise=null,normalizedRetryAfter=0;
function ensureNormalized(){
 if(normalized||typeof loadNormalized!=='function'||Date.now()<normalizedRetryAfter)return Promise.resolve(normalized);
 if(!normalizedPromise)normalizedPromise=Promise.resolve().then(loadNormalized).then(pack=>{
  normalized=pack||null;researchSequenceCache.clear();
  if(!normalized){normalizedRetryAfter=Date.now()+30000;normalizedPromise=null;}
  return normalized;
 }).catch(error=>{
  console.warn('사전 정상화 원장 미연결:',error);
  normalizedRetryAfter=Date.now()+30000;normalizedPromise=null;return null;
 });
 return normalizedPromise;
}
const hasResearchQuery=f=>!!(f.researchAction||f.researchSequence||f.captain);
function recordedResearch(r){
 const live=projectedRows.get(tracker.key(r));
 return Array.isArray(live?.replayResearchIds)?live.replayResearchIds:null;
}
function pendingResearch(r){
 return canReplay(r)&&['pending','running'].includes(statusFor(r).kind);
}
function candidateResearch(r){
 const k=tracker.key(r);
 if(researchSequenceCache.has(k))return researchSequenceCache.get(k);
 const saved=recordFor(r);
 // The cloud producer records the same ordered completion events as the
 // live detail view. This is a priority hint until current replay succeeds.
 const indexed=Array.isArray(saved?.completionIds)&&saved.completionIds.every(id=>typeof id==='string'&&id.length>0)&&typeof saved.completionUncertain==='boolean';
 const actions=saved?.actions||r.originWitness?.steps||r.production?.actions;
 const ids=indexed?saved.completionIds:Array.isArray(actions)?actions.map(researchActionId).filter(Boolean):null;
 researchSequenceCache.set(k,ids);return ids;
}
function researchCandidateRank(r,f){
 if(recordedResearch(r)!==null)return 0;
 const sequence=String(f.researchSequence||'').split(',').map(x=>x.trim()).filter(Boolean);
 const ids=[...new Set([f.researchAction,f.researchSequence,f.captain].flatMap(x=>String(x||'').split(',')).map(x=>x.trim()).filter(Boolean))];
 const candidate=candidateResearch(r),saved=recordFor(r);
 const indexed=Array.isArray(saved?.completionIds)&&candidate===saved.completionIds;
 if(indexed&&ids.every(id=>candidate.includes(id))&&containsOrderedActions(candidate,sequence))return 1;
 if(candidate&&ids.every(id=>candidate.includes(id))&&containsOrderedActions(candidate,sequence))return 2;
 if(candidate&&ids.every(id=>candidate.includes(id))||researchFilters.index()?.matches(r,ids)===true)return 3;
 // A missing or stale index cannot exclude a route: the current engine
 // can discover extra completions or a repaired order.
 return 4;
}
function currentResearchIndex(){
 return {
  matches(r,ids){const seq=recordedResearch(r);return seq!==null?ids.every(id=>seq.includes(id)):pendingResearch(r);},
  matchesSequence(r,ids){const seq=recordedResearch(r);return seq!==null?containsOrderedActions(seq,ids):pendingResearch(r);}
 };
}
const statusFor=r=>tracker.state(r);
const loadOriginal=async r=>{
  if(r.originWitness){
   const w=r.originWitness;
   const bytes=new TextEncoder().encode(JSON.stringify({steps:w.steps,raw:w.raw,stats:w.stats,total:w.total,branches:w.branchChoices}));
   const actual=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
   if(actual!==r.hash)throw Error('출생 행동 원장 지문 불일치');
   return {actions:w.steps,full:true,contextual:true};
  }
  if(r.production)return {actions:r.production.actions,full:true,contextual:true};
  if(r.overcapEvidence){const v=await loadOvercapEvidence(modern,r);return {actions:v.actions,full:true};}
  const source=sourceOf(r);if(!source)return null;
  const full=await readCanonicalCareerActions(registry,r,metadata);
  if(full)return {actions:full,full:true,contextual:true};
  if(!source.index)return null;
  const w=readResearchWitness(await indexLoad(source.index),r,metadata);
  return {actions:w.fullActions||w.actions,full:!!w.fullActions,contextual:!!w.fullActions};
 };
const tracker=createCareerReplayTracker({
 load:async r=>{
  // The source archive is keyed by its original projection. A live table
  // projection must never replace that input on a detail-cache miss.
  const original=r.replayProjection?rows.find(x=>x.key===r.key&&x.hash===r.hash):r;
  if(!original)return null;
  // An original ledger that already replays must not wait for the much
  // larger normalized archive. The archive is a repair shortcut, not proof.
  const input=await loadOriginal(original);
  if(!input)return input;
  return {...input,row:original,saved:recordFor(original)};
 },
 replay:async(actions,options)=>{
  const row=options.row,data=prepared(),full=options.full!==false;
  const admit=candidate=>row&&full?acceptsCareerRepair(candidate,row,actions,data.researchRules):true;
  const finish=result=>row&&full?visibleCareerResult(result,row,{original:actions,rules:data.researchRules}):result;
  const checked=new Set();
  const reuseSaved=()=>{
   if(!row||!full)return null;
   for(const saved of [options.saved,...recordsFor(row)]){
    if(!saved||checked.has(saved))continue;checked.add(saved);
    const result=tryNormalizedCareer(saved,row,actions,data,{replay:replayLogicalResearchRoute,contextual:options.contextual});
    if(result)return result;
   }
   return null;
  };
  // Reuse already available production results. Otherwise try the exact
  // original actions before downloading any additional career evidence.
  let result=reuseSaved();
  if(result)return finish(result);
  if(row&&full){
   const direct=replayLogicalResearchRoute(actions,data,{contextual:options.contextual!==false});
   if(direct.kind==='conditional-replayed'&&admit(direct))return finish(direct);
   await ensureNormalized();
   result=reuseSaved();
   if(result)return finish(result);
  }
  // Still use the same admission rule for live repair and stored repair.
  // No archived stats, completion flags or incompatible rows are accepted.
  return finish(repairLogicalResearchRoute(actions,data,{...options,acceptRepair:admit}));
 },
 onChange:(r,status)=>{
  for(const node of $('results').querySelectorAll('[data-chronology-key]'))if(node.dataset.chronologyKey===tracker.key(r)){
   node.textContent=describeCareerReplay(status);node.dataset.chronologyStatus=status.kind;node.title=status.reason||'';
  }
 }
});
function chronologyBadge(r){
 const status=canReplay(r)?statusFor(r):{kind:r.birthOnly||r.legacy?'notApplicable':'unavailable'};
 const node=el('div',describeCareerReplay(status),'small');node.dataset.chronologyKey=tracker.key(r);
 node.dataset.chronologyStatus=status.kind;node.title=status.reason||'';
 return node;
}
function chronologyNotice(content,status){
 const node=el('p',describeCareerReplay(status)+(status.reason?' · '+status.reason:''),'note');
 node.dataset.chronologyStatus=status.kind;content.prepend(node);
}
let visibleReplayRows=[],viewGeneration=0;
const projectedRows=new Map();
const projected=r=>{
 const k=tracker.key(r);
 if(projectedRows.has(k))return projectedRows.get(k);

 return r;
};
function applyRepairProjection(r,result){
 const p=result?.careerProjection;
 if(!p||p.origin!==r.origin||p.body!==r.body)return null;
 const order=result.history.filter(x=>x.step?.type==='transform'&&x.step.soldier==='origin').map(x=>x.step.transform);
 if(JSON.stringify(order)!==JSON.stringify(r.order))return null;
 const evidence=completionEvidence(result.history),ids=evidence.rows.flatMap(row=>row.events.filter(e=>e.ordinal!==null).map(e=>e.id));
 // Search text must describe the replayed route, not the old required set.
 // Keep the original branch ID for provenance, never as chronological evidence.
 const captainSet=new Set([...branchCaptains.values()].flat());
 const replayCaptainIds=ids.filter(id=>captainSet.has(id));
 const active=new Set(p.active||[]),replayChoices=Object.fromEntries(['path','cause','queen','codex'].map(key=>[key,[...new Set([...branches.values()].map(b=>b.choices?.[key]).filter(id=>id&&active.has(id)))]]));
 return {...r,...p,originalCareerStatus:r.originalCareerStatus||rowStatus(r),order,replayCaptainIds,replayChoices,requiredResearch:[...new Set(ids)],difficulties:Number.isInteger(p.difficulty)?[p.difficulty]:r.difficulties,replayProjection:true,replayActionCount:result.history.length,replayResearchIds:ids,replayResearchCount:ids.length,replayResearchUncertain:evidence.uncertain,replayRepairCount:result.repairChanges?.length||0,complete:false,modelComplete:false,globalOptimal:false,certified:false,completionId:null,materialEvidence:null};
}
async function replayVisible(list,f,generation){
 let refresh=false;
 for(const r of list){
  if(generation!==viewGeneration||$('researchDialog').open)return;
  if(!canReplay(r)||projectedRows.has(tracker.key(r)))continue;
  if(['unresolved','unavailable'].includes(statusFor(r).kind))continue;
  const {status,result}=await tracker.resolve(r);
  let p=null;
  if(status.kind==='repaired'||status.kind==='replayed'){
   p=applyRepairProjection(r,result);
   if(p)projectedRows.set(tracker.key(r),p);
  }
  if(generation!==viewGeneration||$('researchDialog').open)return;
  const node=[...$('results').children].find(n=>n.dataset.routeKey===r.key);
  if(!pendingResearch(r)&&!filterTable([p||r],f,context()).length){
   // A repaired route can lose an old-index match or change its stats/traits.
   // Do not present it as satisfying the active query, even momentarily.
   if(node)node.remove();
   refresh=true;
  }else{
   if(node)node.replaceWith(displayRow(r,f));
   // Any successful projection can alter another stat axis, traits, scope,
   // branch evidence or dominance even when the current sort key is equal.
   if(p||!pendingResearch(r))refresh=true;
  }
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 // Recalculate membership and ordering after the visible page is replayed.
 // Already resolved rows are not replayed again on the refreshed page.
 // Avoid automatically scanning every ledger in one filter interaction.
 // Recompute counts and expose the next page of pending candidates for replay.
 if(refresh&&generation===viewGeneration)render(false);
}
function appendPruningEntry(host,r){
 if(!openPruningEvidence||!r.origin||!(r.birthOnly||r.originWitness))return;
 const b=el('button','등록 훈련 생략 근거','small');b.type='button';b.dataset.pruningEntry='';
 b.onclick=()=>void openPruningEvidence({origin:r.origin,target:r.body==='STR_SOLDIER_CHORT'?'chort':'origin',candidate:r.originWitness?.id||''});host.append(b);
}
function displayRow(r,f){
 if(r.birthOnly)return renderRow(r,f);
 const status=canReplay(r)?statusFor(r):{kind:'unavailable'};
 if(status.kind==='replayed'&&projectedRows.has(tracker.key(r)))return renderRow(projected(r),f);
 if(status.kind==='repaired'&&projectedRows.has(tracker.key(r)))return renderRow(projected(r),f);
 const tr=el('tr');tr.dataset.routeKey=r.key;tr.dataset.originalCareerStatus=r.originalCareerStatus||rowStatus(r);tr.dataset.chronologyStatus=status.kind;
 const td=el('td',originName(r.origin)+' · '+name(r.body)+' · '+describeCareerReplay(status));
 td.colSpan=columns.length;
 if(canReplay(r)){
  const btn=el('button',['pending','running'].includes(status.kind)?'시간순 재생 및 확인':status.kind==='repaired'?'복구된 시간순 경로':'중단 지점 및 재생된 경로');btn.type='button';btn.onclick=()=>showResearch(r);td.append(btn);
 }
 appendPruningEntry(td,r);tr.append(td);return tr;
}
;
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
let activeAcquisitionGraph=null;
function disposeAcquisitionGraph(){
 activeAcquisitionGraph?.dispose();activeAcquisitionGraph=null;
 const dialog=$('researchDialog');if(dialog.dataset.acquisitionGraphOpen==='true'){delete dialog.dataset.acquisitionGraphOpen;$('researchContent').replaceChildren();}
}
function showAcquisitionGraph(r,wholeBody=false){
 disposeAcquisitionGraph();++dialogToken;
 const dialog=$('researchDialog'),content=$('researchContent'),profile=profiles.get(r.origin);
 $('researchTitle').textContent=(wholeBody?name(profile?.soldierType):originName(r.origin))+' · '+(wholeBody?'전체 출생처 획득 테크뷰어':'획득 테크뷰어');
 content.replaceChildren();dialog.dataset.acquisitionGraphOpen='true';if(!dialog.open)dialog.showModal();
 if(!profile){content.append(el('p','미해결: 출생 프로필 미연결'));return;}
 const host=el('section');content.append(host);
 try{activeAcquisitionGraph=mountAcquisitionTechViewer(host,{data:modern,catalog,name,...(wholeBody?{kind:'soldier-body',id:profile.soldierType}:{profile,rootLabel:originName(r.origin)})});}
 catch(e){host.replaceChildren(el('p','획득 그래프 미해결: '+e.message));}
}
function showTrainingResearch(id){
 disposeAcquisitionGraph();
 ++dialogToken;const dialog=$('researchDialog'),content=$('researchContent'),rule=modern.transformations.find(t=>t.id===id);
 $('researchTitle').textContent=name(id)+' · 훈련 연구경로';
 content.replaceChildren();if(!dialog.open)dialog.showModal();
 if(!rule){content.append(el('p','미해결: 훈련 원본 미연결'));return;}
 const host=el('section');content.append(host);
 mountTrainingResearchChronology(host,{rule,data:modern,catalog,name});
 const details=el('details');details.append(el('summary','원본 훈련 조건 및 효과'));const body=el('div');body.innerHTML=trainingDetailHtml(rule,modern,names);details.append(body);content.append(details);
}
function showBirthResearch(r){
 disposeAcquisitionGraph();
 const token=++dialogToken,dialog=$('researchDialog'),content=$('researchContent'),profile=profiles.get(r.origin);
 $('researchTitle').textContent=originName(r.origin)+' · 출생 조건의 시간순 연구경로';
 content.replaceChildren();if(!dialog.open)dialog.showModal();
 if(!profile){content.append(el('p','미해결: 출생 프로필 미연결'));return;}
 const host=el('section');content.append(host);
 try{mountProfileResearchChronology(host,{profile,data:modern,catalog,name});}catch(e){if(token===dialogToken){host.replaceChildren(el('p','미해결: '+e.message));}}
}
async function showAcquisitionSource(r){
 disposeAcquisitionGraph();
 const token=++dialogToken,dialog=$('researchDialog'),content=$('researchContent'),profile=profiles.get(r.origin);
 $('researchTitle').textContent=originName(r.origin)+' · 원본 획득 조건';
 content.replaceChildren(el('p','획득 원본 연결 중…'));if(!dialog.open)dialog.showModal();
 if(!profile){content.replaceChildren(el('p','미해결: 출생 프로필 미연결'));return;}
 try{
  const {renderAcquisitionPaths}=await import('./soldiers/modern/acquisition-paths.js?v=xpz-c-whole-candidate-54-10-acquisition1');
  if(token!==dialogToken||!dialog.open)return;
  const host=el('section');host.innerHTML=renderAcquisitionPaths(profile,modern,{name,fmt});
  for(const button of host.querySelectorAll('button[data-open-origin],button[data-research-node],button[data-trace-research-root]')){
   const origin=button.dataset.openOrigin,id=button.dataset.researchNode||button.dataset.traceResearchRoot;
   if(origin){
    if(!profiles.has(origin)){button.disabled=true;continue;}
    const a=link(button.textContent,'soldiers/modern/?'+new URLSearchParams({routeStatus:'birth',origin,careerClass:'ordinary'}));
    a.dataset.openOrigin=origin;button.replaceWith(a);
   }else if(id){
    const a=link(button.textContent,'research-v2/?'+new URLSearchParams({id}));
    a.dataset.acquisitionResearch=id;button.replaceWith(a);
   }
  }
  content.replaceChildren(host);
 }catch(e){if(token===dialogToken&&dialog.open)content.replaceChildren(el('p','획득 원본 연결 중단: '+e.message));}
}
async function showResearch(r){
 disposeAcquisitionGraph();
 const token=++dialogToken,dialog=$('researchDialog'),content=$('researchContent');
 $('researchTitle').textContent=originName(r.origin)+' · 시간순 연구·육성 경로';
 content.replaceChildren(el('p','재생 중…'));if(!dialog.open)dialog.showModal();
 const {result,status}=await tracker.resolve(r);
 if(token!==dialogToken)return;
 content.replaceChildren();chronologyNotice(content,status);
 // Starting-country recruits are event rewards, not the ordinary recruitment research.
 const profile=profiles.get(r.origin),startScript=profile?.acquisitionEventScripts?.find(s=>s.firstMonth===0&&s.lastMonth===0&&!(s.researchPositive||[]).length);
 if(profile?.sourceId?.startsWith('STR_START_COUNTRY_')&&startScript&&!(profile.requires||[]).length){
  const note=el('p','출생처: 게임 시작 0개월 국가 이벤트의 대원 직접 지급 (선행 연구 없음). 일반 대원 모집 연구 STR_RECRUITMENT와 별개입니다. 해당 국가에 기지가 있어야 하며 실제 지급 시각은 미확인입니다.','small');
  note.dataset.startCountryRecruit='true';content.append(note);
 }
 const firstLab=result?.history?.find(h=>h.step?.type==='research');
 if(firstLab)content.append(el('p','기록된 첫 수동 연구: '+name(firstLab.step.id)+' ('+firstLab.step.id+'). 출생·이벤트 지급·자동 연구의 행동 번호와 별개입니다.','small'));
 const host=el('section');content.append(host);
 renderLogicalResearchRoute(host,result,name,modern.researchRules);
 // Archive proof and current logical replay have different schemas. Never
 // use the stored branch claim as evidence until independently validated.
 if(r.originWitness){
  const branchHost=el('details');branchHost.dataset.branchProofStatus='idle';
  branchHost.append(el('summary','저장된 연구 분기·폐쇄 시점 검증 (원본 감사)'));content.append(branchHost);
  const loadBranchProof=async()=>{if(!branchHost.open||branchHost.dataset.branchProofStatus!=='idle')return;branchHost.dataset.branchProofStatus='loading';try{const mod=await import('./soldiers/modern/archived-branch-proof.js?v=xpz-c-whole-candidate-54-10-b35-effective1');if(token!==dialogToken||!branchHost.isConnected)return;branchHost.replaceChildren();mod.mountArchivedBranchEvidence(branchHost,{witness:r.originWitness,data:modern,name});}catch(error){if(token===dialogToken&&branchHost.isConnected){branchHost.dataset.branchProofStatus='unresolved';branchHost.append(el('p','저장 분기 검증 미해결: '+error.message));}}};
  branchHost.addEventListener('toggle',loadBranchProof);
 }
 if(status.kind==='replayed'||status.kind==='repaired'){
  const p=applyRepairProjection(r,result);if(p)projectedRows.set(tracker.key(r),p);
 }
 // A detail replay must update the same table projection even without a research filter.
 // Do not start another automatic replay while the user reads the detail.
 render(false);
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
 const tr=el('tr');tr.dataset.routeKey=r.key;tr.dataset.careerStatus=rowStatus(r);tr.dataset.originalCareerStatus=r.originalCareerStatus||rowStatus(r);tr.dataset.originId=r.origin||'';tr.dataset.bodyId=r.body||'';if(r.complete&&r.completionId)tr.dataset.completionId=r.completionId;tr.classList.toggle('selected',selected.has(r.key));const b=branches.get(r.branch),p=profiles.get(r.origin),source=sourceOf(r);
 for(const [key,title,cls] of columns){
  const td=el('td',undefined,cls);let filled=false;
  if(key==='total'||statKeys.includes(key)){td.textContent=fmt(statValue(r,key,f.metric,profiles));if(r.production&&!r.replayProjection&&f.metric==='cap'){td.textContent='기록 '+fmt(statValue(r,key,'current',profiles));td.title='기록 영구치 · 성장캡 미확정';}filled=true}
  else switch(key){
  case 'select':{const cb=el('input');cb.type='checkbox';cb.checked=selected.has(r.key);cb.setAttribute('aria-label',originName(r.origin)+' 행 선택');cb.onchange=()=>{if(cb.checked)selected.add(r.key);else selected.delete(r.key);tr.classList.toggle('selected',cb.checked);if($('selectedOnly').checked)render();else updateSelection()};td.append(cb);filled=true;break}
  case 'origin':td.append(link(originName(r.origin),'soldiers/modern/?'+new URLSearchParams({group:'routes',origin:r.origin})+'#originMaxima'));if(canReplay(r)){const detail=el('button','이 경로 상세');detail.type='button';detail.onclick=()=>showResearch(r);td.append(detail);}if(p?.soldierKoName)td.append(el('span',p.soldierKoName,'small'));filled=true;break;
  case 'body':if(r.body){td.append(link(name(r.body),search('soldier',r.body)));filled=true}break;
  case 'captain':if(r.replayProjection){
   const completed=r.replayCaptainIds||[];
   appendList(td,completed,'research',' → ');
   if(r.replayResearchUncertain)td.append(el('div','완료 순서 일부 미확정','small'));
   td.title='실제 재생에서 기록된 선장 관련 연구 완료 순서. 기존 분기 원장의 순서가 아닙니다.';
   filled=true;
  }else if(b){appendList(td,b.captain,'research',' → ');filled=true}break;
  case 'branch':if(r.replayProjection){td.textContent=(r.branch||'—')+' · 원장 분기 (출처)';const mismatch=b&&['path','cause','queen','codex'].some(k=>b.choices?.[k]&&!(r.replayChoices?.[k]||[]).includes(b.choices[k]));if(mismatch)td.append(el('div','실제 활성 선택과 원장 불일치','small'));else td.append(el('div','분기 재인증 전','small'));filled=true;break;}if(r.powerChoice){td.textContent=name(r.powerChoice)+' · 전체 분기 미확정';filled=true;break;}if(r.branch){if(f.a===r.branch||f.b===r.branch)td.append(el('span',[f.a===r.branch?'A':'',f.b===r.branch?'B':''].filter(Boolean).join('/')+' ','pair-tag'));td.append(link(b?'#'+b.rank:r.branch,branchUrl(r.branch)));filled=true}break;
  case 'path':case 'cause':case 'queen':case 'codex':if(r.replayProjection){const ids=r.replayChoices?.[key]||[];appendList(td,ids,'research');if(ids.length>1)td.append(el('div','활성 선택 복수 · 분기 미확정','small'));filled=true;}else if(b?.choices[key]){td.append(link(name(b.choices[key]),search('research',b.choices[key])));filled=true}break;
  case 'material':{if(r.replayProjection){td.textContent='재료 재집계 필요';filled=true;break;}if(r.overcapEvidence&&r.materialEvidence){const m=r.materialEvidence;for(const x of m.finiteInputs){const d=el('div',undefined,'small');d.append(link(x.name+' ×'+fmt(Math.max(x.external,x.gross))+' / '+fmt(x.cap),search('item',x.id)));td.append(d);}if(!m.finiteInputs.length)td.append(el('div','색인상 한정품 없음','small'));td.append(el('div',(overcapMaterialLabel[m.status]||m.status)+(m.unresolvedCount?' · 미확인 '+fmt(m.unresolvedCount)+'종':''),'small'));td.title='경로별 재료 소비 원장 · 실제 획득 및 예산 미인증. 상세 이력에서 재료별 수량 확인.';filled=true;break;}const costs=materialIndex.cost(r.id);if(costs){const used=materialIndex.ids.flatMap((id,i)=>costs[i]>0?[[id,costs[i]]]:[]);if(used.length){for(const [id,n] of used){const d=el('div',undefined,'small');d.append(link((materialIndex.finite[id]?.name||name(id))+' ×'+n,search('item',id)));td.append(d);}}else td.textContent='0';td.title='확인된 한정 재료만 합산하지 않고 각각 표시합니다.';filled=true;}break;}
  case 'depth':if(!r.missing){td.textContent=fmt(r.order.length);filled=true}break;
  case 'order':if(!r.missing){
    if(!r.order.length)td.textContent='—';
    r.order.forEach((id,i)=>{if(i)td.append(document.createTextNode(' → '));const btn=el('button',name(id),'small');btn.type='button';btn.title=id;btn.onclick=()=>showTrainingResearch(id);td.append(btn);});
    const compact=compactRecords[r.id],betterId=compact?.status==="COMPACT_REPLAY"?"MISSCAR:"+compact.graph+":"+compact.to:null,better=registry?.populationMissingOriginCareer?.routes?.[betterId];
    if(better&&r.source==="missingbirth"&&better.canonicalStateHash===compact.targetStateHash&&registry.populationMissingOriginCareer.routes[r.id]?.canonicalStateHash===compact.sourceStateHash&&better.order.length<r.order.length){
     const note=el('div',undefined,'small');note.append(link('동일 효과 단축 경로 ('+fmt(r.order.length-better.order.length)+'회 절약)',routeUrl({id:betterId,...better,key:'missingbirth:'+betterId})));td.append(note);
    }else if(compactTargets.has(r.id)){td.append(el('div','반복 압축 재생 근거 확보','small'));}
    filled=true
   }break;
  case 'traitCount':if(r.traits!==null){td.textContent=fmt(r.traits.length);filled=true}break;
  case 'traits':if(r.traits!==null){appendList(td,r.traits,'bonus',' · ',r.traitCounts);filled=true}break;
  case 'research':if(r.birthOnly){const btn=el('button','출생 조건 시간순 경로');btn.type='button';btn.onclick=()=>showBirthResearch(r);td.append(btn,el('div','출생 기준값 · 육성 원장 아님','small'));filled=true;}else if(r.legacy){td.append(link('출생·연구 원본',r.detailUrl));filled=true;}else if(!r.missing){const btn=el('button',canReplay(r)?'시간순 육성 경로':'원본 이력');btn.type='button';btn.onclick=()=>showResearch(r);td.append(btn);if(r.replayProjection){td.append(el('div','기록된 연구 완료 '+fmt(r.replayResearchCount)+'회 · 전체 행동 '+fmt(r.replayActionCount)+'개'+(r.replayResearchUncertain?' · 내부 순서 일부 미확정':''),'small'));if(r.replayRepairCount)td.append(el('div','시간순 복구 '+fmt(r.replayRepairCount)+'건','small'));}filled=true}break;
  case 'blocked':if(r.replayProjection){detailsList(td,r.disabled,'research');filled=true;break;}if(b?.blockedResearch){detailsList(td,b.blockedResearch,'research');filled=true}break;
  case 'acquisition':if(p){
   const items=p.acquisitionRequiredItems||{},req=p.requires||[];const d=el('details'),label=p.sourceType||'획득';
   d.append(el('summary',name(p.sourceId)||label));
   const div=el('div');if(req.length)appendList(div,req,'research');
   for(const [id,n] of Object.entries(items)){div.append(el('br'),link(name(id)+' ×'+n,search('item',id)))}
   if(p.cost!=null)div.append(el('span','비용 '+fmt(p.cost),'small'));
   if(p.time!=null)div.append(el('span','시간 '+fmt(p.time),'small'));
   const btn=el('button','모집 조건 시간순 경로');btn.type='button';btn.onclick=()=>showBirthResearch(r);div.append(btn);
   const source=el('button','원본 획득 조건 상세');source.type='button';source.dataset.acquisitionSourceButton='';source.onclick=()=>void showAcquisitionSource(r);div.append(source);
   const graph=el('button','획득 테크뷰어');graph.type='button';graph.dataset.acquisitionGraphButton='';graph.onclick=()=>showAcquisitionGraph(r);div.append(graph);
   const allSources=el('button','출생 병종의 전체 획득 경로');allSources.type='button';allSources.dataset.acquisitionBodyButton=p.soldierType;allSources.onclick=()=>showAcquisitionGraph(r,true);div.append(allSources);
   d.append(div);td.append(d);filled=true
  }break;
  case 'difficulty':if(r.difficulties.length){td.textContent=r.difficulties.join(', ');filled=true}break;
  case 'rank':if(r.rank!=null){td.textContent=String(r.rank);if(registry?.populationMissingOriginCareer?.routes?.[r.id]?.rankDefault){td.append(el('div','기본 계급 가정','small'));}filled=true}break;
  case 'medals':if(r.medals){const entries=Object.entries(r.medals);if(entries.length){for(const [id,level] of entries){const d=el('div');d.append(link(name(id)+' '+(Number.isInteger(level)?String(level+1)+'단계':'단계 미확인'),search('bonus',id)));td.append(d);}td.title='시술 조건 충족을 위해 가정한 훈장. 이 열의 보너스는 비교 능력치에 포함되지 않습니다.';}else td.textContent='—';filled=true}break;
  case 'status':td.textContent=r.replayProjection?(r.replayRepairCount?'복구 경로':'원본 순서 재생')+' · 재생 능력치 · 종결 미인증':r.complete?(r.globalOptimal?'원장상 전역 최고치 인증':r.modelComplete?'원장상 최종 후보 (조건부)':'원장상 완결 후보'):r.birthOnly?'출생 기준값':r.legacy?'기존 조건부 수치':r.missing?'미연결':r.production?'조건부 생산 기록 · 성장캡 미확정':r.successorEvidence?'후속 육성 · 종결 미인증':r.overcapEvidence?'성장캡 초과 육성 · 종결 미인증':r.researchTraitPair?.goals.length?'최종 연구 도달 · 후속 탐색':r.researchTraitPair?'최종 연구 계통·결합 후보':r.fixedModelOptimum?'고정 연구 상계 도달':r.conditionalScopeComplete?'조건부 종결':'조건부 탐색';td.append(chronologyBadge(r));if(registry?.populationMissingOriginCareer?.routes?.[r.id]?.flatRoll)td.append(el('div','난수 결과 가정','small'));filled=true;break;
  case 'source':if(r.originWitness){const b=el('button','기존 출생 원장 · 시간순 재생','small');b.type='button';b.onclick=()=>showResearch(r);td.append(b);appendPruningEntry(td,r);td.title=r.id;filled=true;break;}if(r.birthOnly){td.textContent='출생 프로필 원본';appendPruningEntry(td,r);filled=true;break;}if(r.production){const b=el('button','생산 근거','small');b.type='button';b.onclick=()=>showResearch(r);td.append(b);filled=true;break;}if(r.legacy||r.birthOnly){td.append(link(r.birthOnly?'출생 원본':'기존 출생 원장',r.detailUrl));filled=true;}else if(source){td.append(link(source.label+' · 해당 경로',routeUrl(r)));td.title=r.id;filled=true}break;
  }
  if(!filled){td.textContent='—';td.classList.add('missing')}
  tr.append(td);
 }
 return tr;
}
function updateSelection(){$('clearSelection').textContent='선택 해제 ('+selected.size+')';$('clearSelection').disabled=!selected.size}
// Retain unresolved candidates when a replay may change the predicate.
 // Identity, original branch provenance, recruitment and surgery constraints
 // remain strict. Historical numeric/trait/difficulty/text hints never decide
 // whether a live route can be searched. Exact route permalinks stay exact.
function filterReplayCandidates(scoped,f){
 const ctx=context(),strict=filterTable(scoped,f,ctx);
 if(f.certified)return strict;
 const q=String(f.q||'').trim(),exact=q&&scoped.some(r=>r.key===q||r.id===q);
 const known=new Set(strict.map(r=>r.key));
 const relaxed={...f,minima:{},trait:'',excludeTrait:'',minTraits:'',difficulty:'',q:exact?q:''};
 const candidates=filterTable(scoped.filter(r=>!known.has(r.key)&&pendingResearch(r)),relaxed,ctx);
 return [...strict,...candidates];
}
// Partition by current engine state as well as the old provenance scope.
// Incomplete state evidence is retained, never used to dominate another row.
function replayFrontier(rows){
 const groups=new Map(),unknown=[];
 for(const r of rows){
  if(!Array.isArray(r.active)||!Array.isArray(r.disabled)||!Array.isArray(r.replayCaptainIds)||r.replayResearchUncertain||!r.difficulties?.length){unknown.push(r);continue;}
  const key=JSON.stringify([[...r.active].sort(),[...r.disabled].sort(),r.replayCaptainIds]);
  const group=groups.get(key)||[];group.push(r);groups.set(key,group);
 }
 return [...groups.values()].flatMap(maxComparisonRows).concat(unknown);
}
function render(autoReplay=true){
 if(!isActive())return;
 const loading=loaded<ledgers.length;
 // Let staged source lists paint before starting costly row replays. The
 // same replay remains available once all ledgers have been connected.
 autoReplay=autoReplay&&!loading&&!$('researchDialog').open;
 const f=filter(),all=rows.map(projected),researchQuery=hasResearchQuery(f);
 const scoped=all.filter((r,i)=>keepOriginalCompleteScope(rows[i],r,f.routeStatus)).filter(r=>f.careerClass==='all'||careerClass(r)===(f.careerClass||'ordinary'));
 const filtered=filterReplayCandidates(scoped,f),rawCompleteRows=filtered.filter(r=>r.complete===true),others=filtered.filter(r=>r.complete!==true);
 // Research is a path predicate, not a final-stat equivalence predicate.
 // Never hide a different chronology behind an unresolved stronger row.
 // Unreplayed archive scores are not comparable with current-engine scores.
 const completeRows=rawCompleteRows;
 const replayedRows=filtered.filter(r=>r.replayProjection===true);
 const useFrontier=f.routeStatus==='complete'&&f.maxView==='frontier'&&!researchQuery&&!String(f.q||'').trim()&&!['birthMin','birthMax'].includes(f.metric);
 const materialView=f.routeStatus==='complete'&&f.maxView==='material';
 // Archived material evidence belongs to old actions. Do not substitute zero
 // or claim a new budget certificate until consumption is replayed.
 const comparison=useFrontier?replayFrontier(replayedRows):replayedRows;
 const sorted=sortTable([...comparison,...filtered.filter(r=>!r.replayProjection)],sort,dir,f.metric,context());
 // Prefer replayed rows, then cloud-produced candidates, then unexplored
 // archives. Keep the user's objective ordering within each evidence tier.
 if(!researchQuery&&!['birthMin','birthMax'].includes(f.metric)){
  const ranks=new Map(sorted.map(r=>[tracker.key(r),r.replayProjection||r.birthOnly?0:pendingResearch(r)&&recordFor(r)?1:pendingResearch(r)?2:3]));
  sorted.sort((a,b)=>ranks.get(tracker.key(a))-ranks.get(tracker.key(b)));
 }
 if(researchQuery){const ranks=new Map(sorted.map(r=>[tracker.key(r),researchCandidateRank(r,f)]));sorted.sort((a,b)=>ranks.get(tracker.key(a))-ranks.get(tracker.key(b)));}
 const matches=groupUnifiedRows(sorted,group());
 const size=Number($('pageSize').value),pages=Math.max(1,Math.ceil(matches.length/size));page=Math.min(page,pages-1);
 // The next batch comes from all ranked, unprocessed paths, not the
 // currently displayed page. A page full of confirmed hits cannot
 // prevent the search from progressing to the remaining candidates.
 const searchBatch=researchQuery?sorted.filter(pendingResearch).slice(0,size):[];
 // Replays for the page the player is looking at take precedence over
 // off-page work. Use spare capacity for already-produced witnesses.
 const currentPage=matches.slice(page*size,(page+1)*size);
 const pagePending=currentPage.filter(pendingResearch),pageKeys=new Set(pagePending.map(r=>tracker.key(r)));
 const preparedBatch=!researchQuery?[...pagePending,...sorted.filter(r=>pendingResearch(r)&&recordFor(r)&&!pageKeys.has(tracker.key(r)))].slice(0,size):[];
 $('status').textContent=fmt(matches.length)+'개 원장 후보 (자동 재생 판정 전 포함) / '+fmt(filtered.length)+(researchQuery?'개 검색 후보':'개 필터 일치')+' · 원장상 완결 후보 '+fmt(completeRows.length)+(rawCompleteRows.length>completeRows.length?' · 동일효과 반복 경로 '+fmt(rawCompleteRows.length-completeRows.length)+'개 숨김':'')+' · 조건부 '+fmt(others.filter(r=>rowStatus(r)==='conditional').length)+' · 출생 '+fmt(others.filter(r=>r.birthOnly).length)+' · 미연결 '+fmt(others.filter(r=>r.missing&&!r.birthOnly).length)+(useFrontier?' · 현재 재생 수치 지배 경로 '+fmt(replayedRows.length-comparison.length)+'개 숨김 (전역 최적 미인증)':'')+(materialView?' · 현재 재생 한정품 소비 미재집계: 지배 판정 보류':'')+(loaded<ledgers.length?' · 원장 연결 중':'');
 $('maxViewWrap').hidden=f.routeStatus!=='complete';
 document.getElementById('catalogStatus').textContent=completion?'기존 원장 집계 (현재 재생 통과 건수 아님): '+completionSummaryText(completion):'통합 육성 원장 연결 상태';
 if(normalized?.summary){const n=normalized.summary;document.getElementById('catalogStatus').textContent+=' · 생산 당시 재생 성공 '+fmt(n.accepted)+'/'+fmt(n.eligible)+'개 · 실제 순서 복구 '+(Number.isInteger(n.repairedTotal)?fmt(n.repairedTotal)+'개':'집계 없음')+' · 미처리 '+fmt(n.remaining)+' · 미해결 '+fmt(n.failed)+' · 재생 대기 후보 '+fmt(n.carryover||0)+' · 오우거 '+fmt(n.ogreAccepted)+'/'+fmt(n.ogreTotal);}
 $('status').textContent+=(f.careerClass==='chort'?' · 코르트 비교 (출생처는 획득 근거)':f.careerClass==='all'?' · 전체 병종 (코르트 포함)':' · 코르트 제외')+' · 성장캡 초과 기초 '+fmt(all.filter(r=>r.overcapEvidence&&!r.successorEvidence).length)+'개 / 후속 '+fmt(all.filter(r=>r.successorEvidence).length)+'개 / 재료 연결 '+fmt(all.filter(r=>r.overcapEvidence&&r.materialEvidence).length)+'개 (최종 미합산)'+researchFilters.notice();
 if(researchQuery){
  const pending=filtered.filter(pendingResearch).length;
  const confirmed=filtered.filter(r=>recordedResearch(r)!==null).length;
  $('status').append(document.createTextNode(' · 기록된 완료 조건 일치 '+fmt(confirmed)+'개 · 재생 대기 후보 '+fmt(pending)+'개 (일치 미확정) · 연구 검색 중 능력치 지배·동일효과 경로 숨김 해제'));
  $('status').dataset.researchConfirmed=String(confirmed);
  $('status').dataset.researchPending=String(pending);
  if(searchBatch.length&&!autoReplay&&!loading){const btn=el('button','다음 미재생 연구경로 '+fmt(searchBatch.length)+'개 처리');btn.type='button';btn.onclick=()=>render(true);$('status').append(btn);}
 }else{
  delete $('status').dataset.researchConfirmed;delete $('status').dataset.researchPending;
 }
 $('status').dataset.matchedCount=String(matches.length);
 $('status').dataset.filteredCount=String(filtered.length);
 $('status').dataset.completeCount=String(rawCompleteRows.length);
 $('status').dataset.originalAdmissionCount=String(rows.filter(r=>r.complete===true).length);
 $('status').dataset.routeStatus=loaded===ledgers.length?(errors.length?'partial':'loaded'):'loading';
 $('errors').hidden=!errors.length;$('errors').textContent=errors.join(' · ');
 $('page').textContent=(page+1)+' / '+pages;$('prev').disabled=page===0;$('next').disabled=page>=pages-1;
 renderHead();const frag=document.createDocumentFragment();
 visibleReplayRows=matches.slice(page*size,(page+1)*size);for(const r of visibleReplayRows)frag.append(displayRow(r,f));
 if(!researchQuery){
  const confirmed=filtered.filter(r=>r.replayProjection).length;
  const archived=filtered.filter(r=>pendingResearch(r)&&recordFor(r)).length;
  $('status').append(document.createTextNode(' · 현재 재생 완료 '+fmt(confirmed)+'개 · 생산 경로 재생 대기 '+fmt(archived)+'개 · 기존 원장 지배 판정 미적용 · 미재생 후보의 검색 조건 일치 미확정'));
  if(!autoReplay&&!loading){const pending=preparedBatch.length||visibleReplayRows.filter(pendingResearch).length;if(pending){const btn=el('button',(preparedBatch.length?'다음 생산 경로 ':'현재 페이지 미재생 경로 ')+fmt(pending)+'개 처리');btn.type='button';btn.onclick=()=>render(true);$('status').append(btn);}}
 }
 if(!matches.length){const tr=el('tr'),td=el('td',(f.researchAction||f.researchSequence)&&!researchFilters.index()?'연구 이력 연결 중…':loaded<ledgers.length?'통합 원장을 읽는 중…':errors.length?'일부 원장 연결 오류. 미연결 자료를 0개로 확정하지 않습니다.':f.routeStatus==='complete'?'원장상 최종 후보 없음 · 탐색 자료는 경로 상태에서 열람':'필터에 맞는 탐색 경로 없음');td.colSpan=columns.length;tr.append(td);frag.append(tr)}
 $('results').replaceChildren(frag);updateSelection();const generation=++viewGeneration;
 if(autoReplay){const batch=researchQuery?searchBatch:preparedBatch.length?preparedBatch:visibleReplayRows;
  void (async()=>{await yieldToBrowser();if(generation===viewGeneration&&!$('researchDialog').open)await replayVisible(batch,f,generation);})();
 }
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
$('reset').onclick=()=>{initial=false;minima.clear();researchFilters.clear();for(const id of controls)if(multi[id])multi[id].clear();else if(checks.has(id))$(id).checked=false;else if(['q','minDepth','minTraits'].includes(id))$(id).value='';else $(id).selectedIndex=0;$('routeStatus').value='combined';sort='total';dir='desc';page=0;populate();sync();render()};
$('clearPair').onclick=()=>{$('a').value='';$('b').value='';$('sameChoices').checked=false;populate();page=0;sync();render()};
$('clearSelection').onclick=()=>{selected.clear();$('selectedOnly').checked=false;page=0;sync();render()};
$('prev').onclick=()=>{page--;render();$('tableScroll').scrollTop=0};$('next').onclick=()=>{page++;render();$('tableScroll').scrollTop=0};$('pageSize').onchange=()=>{page=0;render()};
$('researchClose').onclick=()=>{dialogToken++;disposeAcquisitionGraph();$('researchDialog').close()};
// Do not compete with a modal's selected evidence. Keep paused table work
// available through the existing next-batch control; filter changes can
// start automatic replay again. Escape must also invalidate dialog work.
$('researchDialog').addEventListener('cancel',()=>{dialogToken++;disposeAcquisitionGraph()});
$('researchDialog').addEventListener('close',()=>{if(!$('researchDialog').open)render(false)});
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
 const legacy=legacyRows();rows=legacy;populate();initial=false;render(false);await yieldToBrowser();
 const directTraining=params.get('trainingDetail');if(directTraining)showTrainingResearch(directTraining);
 else if(params.get('routeReplay')==='1'){
  // Explicit one-shot opt-in: only open an exact validated historical witness,
  // never a fuzzy match, another origin, a production hint or a birth row.
  const requested=params.get('q'),origin=params.get('origin'),body=params.get('body'),scope=params.get('careerClass');
  const exact=legacy.filter(r=>r.originWitness&&r.key===requested&&r.origin===origin&&r.body===body&&scope===(r.body===CHORT_BODY?'chort':'ordinary'));
  const consumed=new URL(location.href);consumed.searchParams.delete('routeReplay');history.replaceState(null,'',consumed.pathname+consumed.search+consumed.hash);
  if(exact.length===1&&params.get('routeStatus')==='all'&&$('q').value===requested&&!$('researchDialog').open)void showResearch(exact[0]);
  else $('status').append(document.createTextNode(' · 직접 재생 요청과 등록 원본 불일치: 자동 열기 생략'));
 }
 const production=await loadHeroCareerRows(modern);errors.push(...production.errors);rows=unifyCareerRows([],production.rows,legacy);populate();render(false);await yieldToBrowser();
 let final={rows:[],errors:[]};
 try{final=await loadCareerRows(modern,registry);completion=final.completion;errors.push(...final.errors);}catch(e){errors.push('완결 원장 미연결: '+e.message);}
 rows=unifyCareerRows(final.rows,production.rows,legacy);render(false);await yieldToBrowser();
 const exploration=await loadExplorationRows(modern,registry);
 // Match the canonical producer's input population, including the two
 // existing overcap archives. A missing archive does not discard the others.
 const extra=await Promise.allSettled([loadOvercapRows(modern),loadOvercapSuccessorRows(modern)]);
 const overcap=[];
 for(const [i,result] of extra.entries()){
  if(result.status==='fulfilled')overcap.push(...result.value);
  else errors.push((i?'성장캡 초과 후속 원장':'성장캡 초과 기초 원장')+' 미연결: '+String(result.reason?.message||result.reason));
 }
 const represented=new Set([...final.rows,...exploration.rows,...production.rows,...overcap,...legacy.filter(r=>r.originWitness)].map(r=>r.origin));
 const missing=profiles.size?[...profiles.values()].filter(p=>!represented.has(p.id)&&!legacy.some(r=>r.origin===p.id&&r.legacy)).map(p=>({key:'missing:'+p.id,id:null,origin:p.id,body:p.soldierType,branch:null,source:null,order:[],traits:null,rank:null,medals:null,difficulties:[],current:null,cap:null,certified:false,missing:true})): [];
 rows=unifyCareerRows(final.rows,[...exploration.rows,...production.rows,...overcap],[...legacy,...missing]);if(!params.has('careerClass')&&rows.some(r=>r.id===$('q').value&&r.body===CHORT_BODY))$('careerClass').value='chort';
 errors.push(...exploration.errors);loaded=ledgers.length;populate();render();
 }catch(e){errors.push('병종 원본 미연결: '+e.message);loaded=ledgers.length;initial=false;render()}
}
render();void load();
return {render,groupChanged(){page=0;sync();render();},searchChanged(){page=0;sync();render();}};
}
