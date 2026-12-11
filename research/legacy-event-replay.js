// Adapt existing version-matched event details to the canonical replay.
// No new persisted database and no unsupported event flags.
import {legacyEventResearchGroup} from '../items/acquisition-tech-adapter.js';
const list=x=>Array.isArray(x)?x:[];
const valid=id=>typeof id==='string'&&id.length>0;
const quantity=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
const fields={researchTriggers:'research',itemTriggers:'item',facilityTriggers:'facility',
 xcomBaseInRegionTriggers:'region',xcomBaseInCountryTriggers:'country'};
const scalars=new Set(['firstMonth','lastMonth','executionOdds','minFunds','maxFunds','minScore','maxScore','minDifficulty','maxDifficulty']);
export function legacyEventReplayScript(data,detail,i){
 const s=detail.scripts?.[i],event=detail.id;
 if(!valid(s?.id))return null;
 const c=s.conditions||{};
 if(Object.entries(c).some(([k,v])=>!scalars.has(k)||!Number.isFinite(v)))return null;
 const g=legacyEventResearchGroup({event,scriptIndex:i},{events:{[event]:detail}},{topics:data.researchRules});
 // Replay identifies a script by its original ID; ambiguous selection
 // modes are not interchangeable and must remain unresolved.
 if(g.error||g.eventAlternatives?.length!==1)return null;
 const w=g.eventWindow;
 if(w.executionOdds===0)return null;
 const r={script:s.id,mode:w.mode,firstMonth:w.firstMonth??0,lastMonth:w.lastMonth??-1,
  ...(w.executionOdds==null?{}:{executionOdds:w.executionOdds}),otherConditions:{}};
 for(const [k,v] of Object.entries(c))if(!['firstMonth','lastMonth','executionOdds'].includes(k))r.otherConditions[k]=v;
 for(const [k,rows] of Object.entries(s.triggerMaps||{})){
  if(!Array.isArray(rows))return null;
  if(!rows.length)continue;
  const field=fields[k];
  if(!field||rows.some(t=>!valid(t?.id)||typeof t.value!=='boolean'))return null;
  const p=[...new Set(rows.filter(t=>t.value).map(t=>t.id))],n=[...new Set(rows.filter(t=>!t.value).map(t=>t.id))];
  if(p.some(id=>n.includes(id))||field==='item'&&[...p,...n].some(id=>!data.sourceItemIds.has(id)))return null;
  r[field+'Positive']=p;r[field+'Negative']=n;
 }
 if(w.mode==='weighted')r.monthWeights=w.monthWeights.map(row=>({...row,totalWeight:s.eventWeights.find(b=>Number(b.bucket)===row.month).entries.reduce((a,e)=>a+e.weight,0)}));
 else if(w.mode==='oneTimeSequential')r.oneTimeEarlier=w.oneTimeEarlier||[];
 else if(w.mode==='oneTimeRandom'){
  const rows=list(s.oneTimeRandomEvents?.entries).filter(e=>e.eventId===event);
  if(rows.length!==1||!quantity(rows[0].weight))return null;
  r.oneTimeWeight=rows[0].weight;
 }
 return r;
}
export function mergeLegacyEventReplay(data,details){
 if(data?.meta?.mod?.version!=='v.o1.1.1'||!(data.sourceItemIds instanceof Set))throw Error('구버전 이벤트 재생 출처 불일치');
 const eventResearchSources=Object.fromEntries(Object.entries(data.eventResearchSources||{}).map(([k,v])=>[k,[...v]]));
 const itemSupply={...data.itemSupply},seen=new Set();
 let events=0,researchRoutes=0,itemRoutes=0;
 for(const d of details){
  const id=d?.id,raw=d?.raw;
  if(!valid(id)||seen.has(id)||!raw||raw.name!==id)throw Error('이벤트 상세 ID 또는 원본 불일치: '+id);
  seen.add(id);
  if(raw.interruptResearch)continue;
  const awards=raw.researchList??[];
  if(!Array.isArray(awards)||awards.some(x=>!valid(x)))continue;
  const indexed=[...new Set(awards)].filter(x=>x!=='STR_UNAVAILABLE'&&Object.hasOwn(data.researchRules,x));
  const scripts=list(d.scripts).map((_,i)=>legacyEventReplayScript(data,d,i)).filter(Boolean);
  const counts=new Map();for(const r of scripts)counts.set(r.script,(counts.get(r.script)||0)+1);
  const routes=scripts.filter(r=>counts.get(r.script)===1);
  if(!routes.length)continue;
  const source={event:id,choiceCount:awards.length,scripts:routes};
  for(const research of indexed){
   const rows=eventResearchSources[research]??=[];
   if(rows.some(x=>x.event===id))continue;
   rows.push(source);researchRoutes++;
  }
  const fixed=new Map(),every=raw.everyItemList??[],multi=raw.everyMultiItemList??{};
  if(!Array.isArray(every)||every.some(x=>!valid(x))||!multi||typeof multi!=='object'||Array.isArray(multi)||
     Object.entries(multi).some(([k,v])=>!valid(k)||!quantity(v)))continue;
  for(const item of every)fixed.set(item,(fixed.get(item)||0)+1);
  for(const [item,n] of Object.entries(multi))fixed.set(item,(fixed.get(item)||0)+n);
  for(const [item,n] of fixed){
   if(!data.sourceItemIds.has(item)||!quantity(n)||awards.length&&!indexed.length)continue;
   const supply=itemSupply[item]||{exists:true},grants=[...list(supply.eventGrants)];
   if(grants.some(g=>g.event===id))continue;
   grants.push({event:id,scriptIds:routes.map(r=>r.script),scriptRoutes:routes,directResearchAwards:awards.slice(),grants:[{mode:'everyMulti',count:n}]});
   itemSupply[item]={...supply,exists:true,legacyPartialEventSupply:true,eventGrants:grants};itemRoutes++;
  }
  events++;
 }
 return {...data,eventResearchSources,itemSupply,legacyEventReplayCount:{events,researchRoutes,itemRoutes}};
}
const root=new URL('../',import.meta.url),shards=new Map(),keys=[...'0123456789abcdef'];
async function loadVerifiedDetails(hashes){
 if(keys.some(k=>!(/^[a-f0-9]{64}$/i.test(hashes?.[k]||''))))throw Error('이벤트 상세 원본 해시 누락');
 const key=keys.map(k=>hashes[k]).join(':');
 if(!shards.has(key))shards.set(key,Promise.all(keys.map(async k=>{
  const res=await fetch(new URL('data/event-chunks/'+k+'.json.gz?v='+hashes[k].slice(0,16),root));
  if(!res.ok)throw Error('이벤트 상세 HTTP '+res.status);
  const bytes=await res.arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',bytes);
  if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==hashes[k].toLowerCase())throw Error('이벤트 상세 원본 해시 불일치: '+k);
  const chunk=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  if(!chunk.details||typeof chunk.details!=='object'||Array.isArray(chunk.details))throw Error('이벤트 상세 파일 형식 오류: '+k);
  return Object.entries(chunk.details).map(([id,d])=>{if(id!==d?.id)throw Error('이벤트 상세 키 불일치: '+id);return d;});
 })).then(rows=>rows.flat()).catch(e=>{shards.delete(key);throw e;}));
 return shards.get(key);
}
export async function hydrateLegacyEventReplay(data){
 if(data?.meta?.mod?.version!=='v.o1.1.1'||!data.meta.source?.eventDetailSha256)return data;
 try{return mergeLegacyEventReplay(data,await loadVerifiedDetails(data.meta.source.eventDetailSha256));}
 catch(e){return {...data,legacyEventReplayWarning:String(e.message||e)};}
}
