import {loadRuntime,yieldToBrowser} from './db-runtime.js?v=xpz-c-whole-candidate-54-10';
import {inflateArchivedGzip} from './soldiers/modern/origin-gzip-compat.js';
import {bindOriginSources,shaJSON} from './research-v2/forward/registered-routes.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {auditArchivedBranchEvidence} from './soldiers/modern/archived-branch-proof.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
const hashBytes=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fail=s=>{throw Error(s)};
const get=async name=>{const r=await fetch(new URL('./data/'+name,import.meta.url));if(!r.ok)fail(name+' HTTP '+r.status);return r;};
const project=choices=>choices.map(x=>({id:x.id,at:x.at,excludes:x.excludes.filter(y=>y.closedAtEnd).map(y=>y.id)}));
export async function loadCaptainArchiveSource(db){
 const o=db.originCap12;
 const [modern,catalog,bytes]=await Promise.all([loadRuntime(new URL('./data/soldiers-modern-index.json',import.meta.url).href),get('soldier-source-catalog.json').then(r=>r.json()),get('soldier-origin-candidates.json').then(async r=>new Uint8Array(await r.arrayBuffer()))]);
 if(modern.meta?.mod?.version!=='v.o2'||catalog.sourceVersion!=='v.o2'||!same(catalog.sourceHashes,modern.meta.source.rules)||db.sourceMetadataSha256!==modern.meta.source.metadataSha256)fail('현재 원본 버전 또는 지문 불일치');
 if(await hashBytes(bytes)!==o.archiveSHA256)fail('등록 모델과 원본 출생 원장 파일 지문 불일치');
 let report=JSON.parse(new TextDecoder().decode(bytes));
 if(report?.format==='xpz-origin-report-gzip-v2'){
  if(report.compression!=='gzip'||report.encoding!=='base64'||typeof report.payload!=='string')fail('출생 원장 압축 형식 불일치');
  const raw=await inflateArchivedGzip(Uint8Array.from(atob(report.payload),s=>s.charCodeAt(0)));
  if(raw.byteLength!==report.byteLength||await hashBytes(raw)!==report.sha256)fail('출생 원장 압축 지문 불일치');
  report=JSON.parse(new TextDecoder().decode(raw));
 }
 if(report.kind!=='origin-provisional-witnesses'||report.sourceVersion!=='v.o2'||report.sourceHash!==o.archiveSourceHash||!Array.isArray(report.records)||report.records.length!==modern.profiles.length||new Set(report.records.map(r=>r.profileId)).size!==report.records.length||report.records.some(r=>r.sourceProof?.id!==r.profileId))fail('원본 출생 원장 연결 불일치');
 const data=await bindOriginSources(modern,catalog,{...report,originRows:report.records.map(r=>r.sourceProof)});
 data.sourceItemIds=new Set(catalog.itemIds);
 return {db,data,records:new Map(report.records.map(r=>[r.profileId,r]))};
}
export async function auditCaptainOrigin(source,pid){
 const {db,data,records}=source,o=db.originCap12,record=records.get(pid),profile=data.profiles.find(p=>p.id===pid);
 if(!record||!profile||!o.records[pid])fail('선택 출생처 원본 없음');
 const candidates=new Map(),verified=new Map(),models=new Map(),rejected=[];
 const used=new Set(Object.values(o.models).filter(m=>m.profileId===pid).flatMap(m=>m.candidates.map(x=>x.id)));
 const sourceRows=record.candidates.filter(c=>used.has(c.id));
 if(new Set(sourceRows.map(c=>c.id)).size!==sourceRows.length)fail('원본 후보 ID 중복');
 let slice=performance.now(),corrected=0;
 for(const c of sourceRows){
  if(performance.now()-slice>=12){await yieldToBrowser();slice=performance.now();}
  try{
   if(c.status!=='PROVISIONAL_CONDITIONAL'||c.profileId!==pid||!c.startsWithNoResearch||c.researchSequenceComplete!==true||c.certifiedMaximum!==false||c.campaignContext?.kind!=='compatible'||!Array.isArray(c.steps)||!Array.isArray(c.branchChoices)||!Array.isArray(c.transforms))fail('원본 후보 형식 불일치');
   const birth=c.steps.findIndex(s=>s.type==='recruit'&&s.profile===pid&&s.soldier==='origin')+1;
   if(!birth||!same(c.steps.filter(s=>s.type==='transform'&&s.soldier==='origin').map(s=>s.transform),c.transforms))fail('원본 모집·시술 순서 불일치');
   const actionSHA256=await shaJSON(c.steps);
   if(c.id!==(await shaJSON({profile:pid,steps:c.steps})).slice(0,20)||c.resultHash!==await shaJSON({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices}))fail('원본 후보 지문 불일치');
   if(c.branchChoices.some(x=>!Object.hasOwn(data.researchRules,x.id)||!Number.isInteger(x.at)||x.at<0||x.at>=c.steps.length||!Array.isArray(x.excludes)||x.excludes.some(y=>!Object.hasOwn(data.researchRules,y.id))))fail('원본 분기 형식 불일치');
   const choices=project(c.branchChoices),expected={profileId:pid,researchCount:c.researchCount,birthActionEnd:birth,branchChoices:choices,allowedDifficulties:c.campaignContext.allowedDifficulties||[],actionSHA256};
   const stored=o.archiveEvidence[c.id],matches=!!stored&&Object.keys(expected).every(k=>same(expected[k],stored[k]));
   if(!matches)corrected++;
   candidates.set(c.id,{witness:c,choices,birth,matches,proof:'source'});
  }catch(error){rejected.push({candidate:c.id,reason:error.message});}
 }
 for(const id of used)if(!sourceRows.some(c=>c.id===id))rejected.push({candidate:id,reason:'원본 후보 없음'});
 for(const m of Object.values(o.models).filter(m=>m.profileId===pid)){
  if(m.id!=='OC12:'+(await shaJSON([pid,m.order])).slice(0,24)){rejected.push({model:m.id,reason:'모델 ID 불일치'});continue;}
  const accepted=[];
  for(const e of m.candidates){
   const c=candidates.get(e.id);
   if(!c){rejected.push({model:m.id,candidate:e.id,reason:'미확인 원본 후보'});continue;}
   const full=e.scope==='full-route'&&e.actionEnd===c.witness.steps.length&&same(m.order,c.witness.transforms)&&m.finalBody===c.witness.finalSoldierType;
   const prefix=e.scope==='birth-prefix'&&e.actionEnd===c.birth&&m.order.length===0&&c.witness.transforms.length>0&&m.finalBody===profile.soldierType;
   if(!full&&!prefix){rejected.push({model:m.id,candidate:e.id,reason:'원본 모델 범위·행동 수 불일치'});continue;}
   accepted.push(e);
  }
  models.set(m.id,accepted);
 }
 return {pid,candidates,models,rejected,corrected,used:used.size,verified};
}
export async function replayCaptainProof(source,audit,id){
 const entry=audit.candidates.get(id);if(!entry)return {kind:'unresolved',reason:'원본 연결 없음'};
 if(audit.verified.has(id))return audit.verified.get(id);
 const actual=await auditArchivedBranchEvidence(entry.witness,source.data);
 const result=actual.kind==='matched'?{...actual,choices:project(actual.choices)}:actual;
 audit.verified.set(id,result);return result;
}
// A source-linked projection is a historical record only. The replay-only
// selector uses independent original-rule replay, never stored summary claims.
export function captainProofChoices(audit,model,candidate,replayOnly=false){
 if(!audit||model.profileId!==audit.pid||!audit.models.get(model.id)?.includes(candidate))return [];
 const entry=audit.candidates.get(candidate.id),actual=audit.verified.get(candidate.id);
 if(!entry||actual&&actual.kind!=='matched')return [];
 if(replayOnly&&actual?.kind!=='matched')return [];
 return (actual?.choices||entry.choices).filter(x=>candidate.scope==='full-route'||x.at<candidate.actionEnd);
}
