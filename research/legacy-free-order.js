// Restore omitted legacy free-award ordering only from matching raw chunk evidence.
// OXCE RuleResearch initializes sequentialGetOneFree=false when absent.
// Unknown source fields and stale sidecars remain unresolved.
import {hydrateLegacyEventReplay} from './legacy-event-replay.js?v=20261201-legacy-event-source-2';
const root=new URL('../',import.meta.url);
const pending=new WeakMap(),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const list=x=>Array.isArray(x)?x:typeof x==='string'?[x]:[];
const hasFree=r=>list(r?.getOneFree).length>0||Object.keys(r?.getOneFreeProtected||{}).length>0;
let files;
function loadShards(){
 if(!files)files=Promise.all(['0-7','8-f'].map(async part=>{
  const r=await fetch(new URL('research/legacy-free-order-'+part+'.json?v=20261130-free-order-1',root));
  if(!r.ok)throw Error('무료 지급 순서 원본 색인 HTTP '+r.status);
  return r.json();
 })).catch(e=>{files=null;throw e;});
 return files;
}
export function hydrateLegacyResearchOrder(data){
 if(data?.meta?.mod?.version!=='v.o1.1.1')return Promise.resolve(data);
 if(!pending.has(data))pending.set(data,(async()=>{
  const source=data.meta.source,rules=data.researchRules;
  try{
   const shards=await loadShards(),seen=new Set(),patch=new Map();
   for(const shard of shards){
    if(shard.schema!=='XPZ_LEGACY_FREE_ORDER_V1'||shard.sourceVersion!==data.meta.mod.version||shard.sourceMetadataSha256!==source.metadataSha256)throw Error('무료 지급 순서 색인 버전/해시 불일치');
    for(const bucket of shard.buckets){
     if(seen.has(bucket.bucket)||source.chunkSha256?.[bucket.bucket]!==bucket.sha256)throw Error('연구 상세 원본 지문 불일치: '+bucket.bucket);
     seen.add(bucket.bucket);
     for(const [id,flag] of Object.entries(bucket.flags)){
      if(patch.has(id)||typeof flag!=='boolean'||!hasFree(rules[id]))throw Error('무료 지급 규칙 ID 불일치: '+id);
      patch.set(id,flag);
     }
    }
   }
   if(seen.size!==16)throw Error('연구 상세 색인 일부 누락');
   const updated={...rules};
   for(const [id,flag] of patch){
    if(own(rules[id],'sequentialGetOneFree')&&rules[id].sequentialGetOneFree!==flag)throw Error('무료 지급 순서 원본 충돌: '+id);
    updated[id]={...rules[id],sequentialGetOneFree:flag};
   }
   return {...data,researchRules:updated,legacyFreeOrderCount:patch.size};
  }catch(e){return {...data,legacyFreeOrderWarning:String(e.message||e)};}
 })().then(hydrateLegacyEventReplay));
 return pending.get(data);
}
export function truncateUnknownLegacyFreeOrder(result,data,goals){
 result={...result,legacyEventReplayCount:data.legacyEventReplayCount,legacyEventReplayWarning:data.legacyEventReplayWarning};
 const rules=data.researchRules;
 const cut=result.history.findIndex(({step,trace,chronology})=>{
  const ids=[step.source,step.research,step.id,...(trace?.added||[]),...(chronology||[]).flatMap(x=>[x.id,x.source])].filter(Boolean);
  return ids.some(id=>hasFree(rules[id])&&!own(rules[id],'sequentialGetOneFree'));
 });
 if(cut<0)return result;
 // Only the verified prefix may contribute completion or milestone evidence.
 // Even a zero-action stock/window milestone after the cutoff is unverified.
 const {activeResearch,careerProjection,specimenSearch,mapEvidenceSearch,
  seedContinuation,seedPendingAwards,supplySubstitutions,repairChanges,repairReason,...prefix}=result;
 return {...prefix,kind:'unresolved',history:result.history.slice(0,cut),failedAt:cut+1,
  stages:result.stages?.map(g=>g.to>cut||g.from>=cut?{...g,status:'unprocessed',
   remaining:g.ids,conflicts:[],closureRepair:[],windowCheck:null,missingItems:{},
   ...(g.production?{productionReplayed:false}:{}),from:Math.min(g.from,cut),to:cut}:g),
  remaining:goals,reason:'구버전 무료 지급 순서 미확인 · 이후 행동 및 이정표는 미재생'+(data.legacyFreeOrderWarning?' ('+data.legacyFreeOrderWarning+')':'')};
}
