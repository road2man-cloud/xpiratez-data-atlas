// Source-bound cross-link: the research goal is not itself a recruitment.
import {loadRuntime} from './db-runtime.js?v=xpz-c-whole-candidate-54-10';
const root=new URL('./',import.meta.url);
const el=(parent,tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;parent.append(e);return e};
const emptyObject=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===0;
const fmt=x=>Number.isSafeInteger(x)?x.toLocaleString('ko-KR'):'미확인';
let sourcePromise;
const source=()=>sourcePromise??=(Promise.all([
 loadRuntime(new URL('data/soldiers-modern-index.json',root).href),
 loadRuntime(new URL('data/soldier-source-catalog.json',root).href)
]).catch(e=>{sourcePromise=null;throw e;}));
export function mountResearchRecruitmentEntries(host,{row,meta,modern,catalog}){
 host.dataset.recruitmentStatus='loading';
 try{
  const hashes=new Map((meta?.sourceFiles||[]).map(x=>[x.path,x.sha256]));
  if(meta?.schema!=='xpiratez-v2-mod-research/v1'||meta.sourceVersion!=='v.o2'||modern?.meta?.mod?.version!=='v.o2'||
    !modern.meta.source?.metadataSha256||hashes.get('metadata.yml')!==modern.meta.source.metadataSha256||
    catalog?.sourceVersion!=='v.o2'||!Array.isArray(catalog.sourceHashes)||!catalog.sourceHashes.length||
    JSON.stringify(catalog.sourceHashes)!==JSON.stringify(modern.meta.source.rules)||
    catalog.sourceHashes.some(x=>hashes.get('Ruleset/'+x.file)!==x.sha256)||
    !row?.id||!modern.researchRules?.[row.id]||!Array.isArray(modern.profiles))throw Error('연구·출생 원본 버전 또는 지문 불일치');
  const profiles=modern.profiles.filter(p=>Array.isArray(p.requires)&&p.requires.includes(row.id));
  if(new Set(profiles.map(p=>p.id)).size!==profiles.length||profiles.some(p=>!p.id||!p.soldierType||!p.sourceId))throw Error('출생처 식별자 불일치');
  host.replaceChildren();host.dataset.researchId=row.id;host.dataset.profileCount=String(profiles.length);
  el(host,'p','이 연구를 직접 요구하는 출생처만 표시합니다. 다른 이벤트·간접 해금·변신은 포함하지 않습니다. 연구 완료가 실제 고용 또는 제조 성공을 보장하지 않습니다.');
  if(!profiles.length)el(host,'p','등록 출생처의 직접 연구 요구에는 연결된 항목이 없습니다.');
  const names=catalog.names||{};
  for(const p of profiles){
   const box=el(host,'section');box.dataset.recruitmentProfile=p.id;box.dataset.soldierType=p.soldierType;
   const shared=p.sourceType==='direct'&&p.requires.length===1&&emptyObject(p.acquisitionRequiredItems)&&Array.isArray(p.requiresBaseFunc)&&!p.requiresBaseFunc.length&&!(p.acquisitionEventScripts?.length);
   box.dataset.recruitmentScope=shared?'single-research-gate':'additional-gates';
   box.dataset.recruitmentCost=Number.isSafeInteger(p.cost)?String(p.cost):'';
   const title=el(box,'h4',p.sourceKoName||p.sourceEnName||p.sourceId);
   el(box,'p','출생처 '+p.id+' · 방식 '+p.sourceType+' · 명시 비용 '+fmt(p.cost));
   el(box,'p','직접 요구 연구: '+p.requires.map(id=>(names[id]||id)+' ('+id+')').join(' / '));
   el(box,'p',shared?'단일 연구 조건: 병종 모집 조건 버튼에서 동일한 공통 시간순 연구경로를 확인할 수 있습니다. 실제 고용·자금·날짜는 별도입니다.':'추가 조건 또는 복수 연구가 있어 모집 조건 전체를 별도로 확인해야 합니다. 이 연구 경로만으로 충족 판정하지 않습니다.');
   const a=el(box,'a','병종 DB의 출생·모집 조건 확인');a.className='link-chip';a.dataset.recruitmentLink=p.id;
   a.href=new URL('soldiers/modern/?'+new URLSearchParams({origin:p.id,routeStatus:'birth',careerClass:'ordinary'})+'#originMaxima',root).href;
  }
  host.dataset.recruitmentStatus='loaded';return true;
 }catch(e){host.textContent='출생처 연결 중단: '+e.message;host.dataset.recruitmentStatus='rejected';return false;}
}
export async function loadResearchRecruitmentEntries(host,{row,meta}){
 host.dataset.recruitmentStatus='loading';
 try{const [modern,catalog]=await source();if(!host.isConnected)return false;return mountResearchRecruitmentEntries(host,{row,meta,modern,catalog});}
 catch(e){if(host.isConnected){host.textContent='출생처 연결 중단: '+e.message;host.dataset.recruitmentStatus='rejected';}return false;}
}
