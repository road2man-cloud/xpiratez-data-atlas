import {loadRuntime,yieldToBrowser} from '../../db-runtime.js';
import {loadBranchSoldierResults} from '../../branch-soldier-catalog.js?v=20261128-economy-codec-108';
import {mountRouteTable} from '../../branch-soldier-atlas-career.js?v=20261202-alt4-forward-10';
import {inflateArchivedGzip} from './origin-gzip-compat.js?v=20261105-legacy-gzip-1';
import {readCareerArchive,decodeCareerBytes} from './normalized-career-archive.js';
import {projectCandidateStats} from './score-12.js';
import {projectCandidateGrowthLimit} from './score-growth-12.js';
import {statKeys} from '../../branch-soldier-atlas-career-core.js?v=20261130-wide-career-production-1';
const $=id=>document.getElementById(id);
const vector=s=>statKeys.every(k=>Number.isFinite(s?.[k]))?statKeys.map(k=>s[k]):null;
const hashBytes=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
const hashJSON=x=>hashBytes(new TextEncoder().encode(JSON.stringify(x)));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function baseRow(profile){
 return {origin:profile.id,body:profile.soldierType,branch:null,order:[],traits:null,rank:null,medals:null,difficulties:[],current:null,cap:null,certified:false,complete:false};
}
// Existing signed acquisition/career archive, not an extra table or a new search.
export async function loadOriginRows(modern,catalog,{report:providedReport=null,evidenceOnly=false}={}){
 const errors=[],rows=evidenceOnly?[]:modern.profiles.map(p=>({...baseRow(p),id:'birth:'+p.id,key:'birth:'+p.id,birthOnly:true,current:vector(p.effectiveStats?.min),cap:vector(p.effectiveStats?.max)}));
 try{
  let report=providedReport;
  if(report===null){
   const res=await fetch('../../data/soldier-origin-candidates.json');
   if(!res.ok)throw Error('HTTP '+res.status);
   report=await res.json();
  }
  if(report?.format==='xpz-origin-report-gzip-v2'){
   if(report.compression!=='gzip'||report.encoding!=='base64'||typeof report.payload!=='string')throw Error('출생 원장 압축 형식 불일치');
   const zipped=Uint8Array.from(atob(report.payload),s=>s.charCodeAt(0)),bytes=await inflateArchivedGzip(zipped);
   if(bytes.byteLength!==report.byteLength||await hashBytes(bytes)!==report.sha256)throw Error('출생 원장 압축 지문 불일치');
   report=JSON.parse(new TextDecoder().decode(bytes));
  }
  if(report?.kind!=='origin-provisional-witnesses'||report.sourceVersion!=='v.o2'||catalog.sourceVersion!=='v.o2'||!same(report.sourceHashes,modern.meta.source.rules)||!same(catalog.sourceHashes,modern.meta.source.rules)||!Array.isArray(report.records))throw Error('출생 원장 버전 불일치');
  const profiles=new Map(modern.profiles.map(p=>[p.id,p]));
  if(new Set(report.records.map(r=>r.profileId)).size!==report.records.length||report.records.some(r=>!profiles.has(r.profileId)||r.sourceProof?.id!==r.profileId))throw Error('출생처 원본 연결 불일치');
  const originSources=report.records.map(r=>r.sourceProof).sort((a,b)=>a.id.localeCompare(b.id,'en'));
  if(await hashJSON({rules:modern.meta.source.rules,profiles:modern.profiles,soldiers:modern.soldiers,bonuses:modern.bonuses,transforms:modern.transformations,research:modern.researchRules,missionResearch:modern.missionResearchSources||{},itemIds:catalog.itemIds,originSources})!==report.sourceHash)throw Error('출생 원장과 현재 원본 지문 불일치');
  // The same origin evidence is mandatory for recruit steps in every ledger.
  modern.originRows=originSources;modern.sourceItemIds=new Set(catalog.itemIds);
  if(evidenceOnly)return {rows,errors};
  const seen=new Set(),bodyIds=new Set(modern.soldiers.map(s=>s.id));let rejected=0,sliceStarted=performance.now();
  for(const record of report.records){
   const profile=profiles.get(record.profileId),growthByOrder=new Map();
   for(const candidate of record.candidates||[]){
    // Do not monopolize the UI thread while reconstructing archive hints.
    if(typeof document!=='undefined'&&performance.now()-sliceStarted>=12){await yieldToBrowser();sliceStarted=performance.now();}
    const id=candidate.id,key='origin-archive:'+profile.id+':'+id;
    if(typeof id!=='string'||seen.has(key)||candidate.profileId!==profile.id||candidate.certifiedMaximum||!candidate.startsWithNoResearch||!candidate.researchSequenceComplete||!Array.isArray(candidate.steps)||typeof candidate.resultHash!=='string'||!bodyIds.has(candidate.finalSoldierType)){rejected++;continue;}
    seen.add(key);
    const order=candidate.steps.filter(s=>s.type==='transform'&&s.soldier==='origin').map(s=>s.transform);
    if(!same(order,candidate.transforms)){rejected++;continue;}
    let current=null,cap=null;
    // Archived vectors are only sorting hints; the visible row is reprojected
    // from the current full forward replay, never from these old values.
    try{current=vector(projectCandidateStats(record,candidate,modern).stats);}catch{}
    // The growth envelope is a function of this profile and the exact
    // transformation sequence, not of the alternative research history.
    // Keep the per-candidate signed current-stat check above unchanged.
    const allTransforms=candidate.steps.filter(s=>s.type==='transform').map(s=>s.transform);
    if(same(allTransforms,candidate.transforms)){
     const key=JSON.stringify(allTransforms);
     if(!growthByOrder.has(key)){
      let hint=null;try{const g=projectCandidateGrowthLimit(record,candidate,modern);if(g.kind==='conditional-upper-envelope')hint=vector(g.stats);}catch{}
      growthByOrder.set(key,hint);
     }
     cap=growthByOrder.get(key)?.slice()||null;
    }
    rows.push({...baseRow(profile),id,key,body:candidate.finalSoldierType,source:'originArchive',order,current,cap,hash:candidate.resultHash,
     difficulties:candidate.campaignContext?.allowedDifficulties||[],
     originWitness:candidate});
   }
  }
  if(rejected)errors.push('출생 원장 형식 불일치 '+rejected+'건');
 }catch(e){errors.push('기존 출생·육성 원장 연결 실패: '+e.message);}
 return {rows,errors};
}
async function init(){
 try{
 $('originMaxima').dataset.validation='loading';
 const source=Promise.all([
  loadRuntime('../../data/soldiers-modern-index.json'),
  fetch('../../data/soldier-source-catalog.json').then(r=>{if(!r.ok)throw Error('출생 원본 HTTP '+r.status);return r.json()})
 ]);
 // Archive validation/projection and the registry download are independent.
 const [registry,{modern,catalog,archive}]=await Promise.all([
  loadBranchSoldierResults(),
  source.then(async([modern,catalog])=>({modern,catalog,archive:await loadOriginRows(modern,catalog)}))
 ]);
 $('originMaxima').classList.add('route-table-active');
 const params=new URLSearchParams(location.search);
  $('search').value=params.get('q')||params.get('populationRoute')||'';
 $('catalogStatus').textContent='기존 출생·육성 원장 연결 중…';
 $('originMaxima').dataset.validation=modern.meta?.mod?.version==='v.o2'&&registry.sourceMetadataSha256===modern.meta.source.metadataSha256&&!archive.errors.length?'validated':'partial';
 // Preserve origin-source validation before mounting. The larger normalized
 // career archive is optional evidence, loaded by the first actual replay.
 const loadNormalized=async()=>{
  const r=await fetch('../../data/soldier-career-normalized-v1.json.gz');
  if(!r.ok)return null;
  async function* chunks(){
   if(r.body&&typeof DecompressionStream==='function'){
    const reader=r.body.pipeThrough(new DecompressionStream('gzip')).getReader();
    try{while(true){const n=await reader.read();if(n.done)break;yield n.value;}}
    finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
   }else{
    const bytes=await inflateArchivedGzip(new Uint8Array(await r.arrayBuffer()));
    for(let i=0;i<bytes.length;i+=262144)yield bytes.subarray(i,i+262144);
   }
  }
  const pack=await readCareerArchive(decodeCareerBytes(chunks()),{sections:['rows','carryover']});
  return pack.schema==='ATLAS_CAREER_NORMALIZED_V2'&&pack.sourceMetadataSha256===modern.meta.source.metadataSha256&&same(pack.sourceHashes,modern.meta.source.rules)?pack:null;
 };
 const table=mountRouteTable({modern,catalog,registry,isActive:()=>true,group:()=> 'routes',legacyRows:()=>archive.rows,initialErrors:archive.errors,loadNormalized});
 $('search').addEventListener('input',()=>table.searchChanged());
 for(const [id,dir] of [['scrollStatsLeft',-1],['scrollStatsRight',1]])$(id).onclick=()=>$('originTableScroll').scrollBy({left:260*dir,behavior:'smooth'});
 }catch(e){$('originMaxima').dataset.validation='error';$('catalogStatus').textContent='비교표 연결 실패: '+e.message;console.error(e);}
}
if(typeof document!=='undefined')void init();
