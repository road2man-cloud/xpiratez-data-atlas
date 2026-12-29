// Read-only GDX branch reconnection. Original row never mutated.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const base=read('XPZ-B-0001-gdx-early-continuation-report.json'),pers=read('XPZ-B-0001-gdx-persuasion-probe-report.json'),rejoin=read('XPZ-B-0001-gdx-pupil-school-rejoin-report.json');
for(const [p,h] of Object.entries(base.source.pin))assert.equal(blob(p),h,p);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
globalThis.fetch=async u=>{const p=String(u).split('?')[0];return fs.existsSync(p)?new Response(fs.readFileSync(p)):new Response(null,{status:404});};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const txt=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ';
const row=JSON.parse(txt.slice(txt.indexOf(marker)+marker.length).trim().replace(/;$/,''))[base.source.id];
const initial=[...row.actions.slice(0,188),...base.newActions,...pers.suffix,...rejoin.suffix];
const s=newForwardSession(data,{contextual:true});
for(const a of initial){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
assert.equal(s.actionCount(),275);assert(s.current().researched.has('STR_GDX_190'));
const mapping=new Map(Array.from({length:188},(_,i)=>[i,i]));
for(const x of base.log)if(x.ok&&x.originalIndex!==null&&x.originalIndex!==undefined)mapping.set(x.originalIndex,x.index);
const mutations=[],skipped=[],added=[],blocked=[];
// Explicit source-preserving reorder: original index 988 intends NINJA
// from the same source. Only select it early if the exact ticket is offered.
const freeSwaps=new Map([[419,988]]);
const explicitNewChoices=new Map([[988,'STR_PINUP_034']]);
const duplicatePairs=new Set([1282,1375,1700,1703,1770]);
const chronological=row.extensionReplay.incrementalCheckpoint.chronologicalHistory;
const referenced=new Set(row.actions.filter(a=>a.type==='collectItemReward').map(a=>a.sourceIndex));
const originalFinal=new Set(row.extensionReplay.incrementalCheckpoint.state.researched);
const originalIndexLimit=Math.min(Number(process.argv[3]??2110),row.actions.length);
const snapshot=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,pending:s.current().pendingFree?.source??null,pupil:s.current().researched.has('STR_GDX_190'),associate:s.current().researched.has('STR_GDX_008'),books:s.current().researched.has('STR_SCHOOL_BOOKS'),funds:s.current().funds});
const start=snapshot();
let nextOriginalIndex=237;
function has(id){return s.current().researched.has(id)&&!s.current().disabled.has(id);}
function append(a){return s.append(a);}
for(let i=237;i<originalIndexLimit;i++){
 nextOriginalIndex=i;
 const orig=row.actions[i], next=row.actions[i+1];let a=orig;
 if(duplicatePairs.has(i)&&!s.current().pendingFree){
  const source=orig.id??orig.research;
  const required=[source,next?.research,...(chronological[i]?.trace?.added??[]),...(chronological[i+1]?.trace?.added??[])];
  if(next?.type==='freeResearch'&&next.source===source&&required.every(has)&&!referenced.has(i)&&!referenced.has(i+1)){
   skipped.push({i,step:orig,pairedIndex:i+1,pairedStep:next,proof:'source and target plus all original research additions are active; no pending choice or downstream receipt reference; unused specimen retained',researchProof:[...new Set(required)],retainedSpecimen:s.current().items[data.researchRules[source]?.neededItem??source]??0});
   i++;nextOriginalIndex=i+1;continue;
  }
 }
 if(a.type==='collectItemReward'){
  const idx=mapping.get(a.sourceIndex);
  const candidates=s.itemRewards(a.randomItem??null).filter(r=>r.source===a.source&&r.sourceIndex===idx&&r.step.sourceType===a.sourceType&&r.step.script===a.script&&r.step.randomItem===a.randomItem);
  if(candidates.length!==1){blocked.push({i,step:a,reason:'receipt mapping not unique',mappedSource:idx??null,candidateCount:candidates.length});break;}
  a=candidates[0].step;
  if(JSON.stringify(a)!==JSON.stringify(orig))mutations.push({i,kind:'receipt-rebind',old:orig,new:a});
 }
 if(freeSwaps.has(i)){
  const futureIndex=freeSwaps.get(i),future=row.actions[futureIndex],pending=s.current().pendingFree;
  if(a.type==='freeResearch'&&has(a.research)&&future.type==='freeResearch'&&future.source===a.source&&pending?.source===a.source&&pending.choices?.includes(future.research)&&!has(future.research)){
   a=future;mutations.push({i,kind:'free-choice-advanced',futureIndex,old:orig,new:a,proof:'already acquired original target; later original target available on same pending source'});
  }
 }
 if(explicitNewChoices.has(i)){
  const choice=explicitNewChoices.get(i),pending=s.current().pendingFree;
  if(a.type==='freeResearch'&&has(a.research)&&pending?.source===a.source&&pending.choices?.includes(choice)&&!has(choice)&&!originalFinal.has(choice)){
   a={...a,research:choice};mutations.push({i,kind:'new-conditional-free-choice',old:orig,new:a,proof:'original reward already acquired; available same-source ticket absent from original final research'});
  }
 }
 if(i===1383&&a.type==='research'&&has(a.id)&&next?.type==='freeResearch'&&next.source===a.id&&!has(next.research)&&!s.current().pendingFree){
  const precedent=row.actions[1700];
  assert.equal(precedent.type,'repeatResearch');assert.equal(precedent.id,a.id);
  assert(s.current().items[data.researchRules[a.id]?.neededItem??a.id]>0);
  a=precedent;mutations.push({i,kind:'conditional-repeat',old:orig,new:a,precedentIndex:1700,proof:'source already completed, fresh specimen present, existing original route explicitly assumes repeat availability'});
 }
 const before=s.actionCount(),r=append(a);
 if(r.ok){mapping.set(i,before);nextOriginalIndex=i+1;continue;}
 // Only eliminate an already-completed simple lab action with no dependent
 // free choice and no pending draw. Record the exact proof and original index.
 if(a.type==='research'&&has(a.id)&&!s.current().pendingFree&&!(next?.type==='freeResearch'&&next.source===a.id)){
  skipped.push({i,step:a,reason:r.reason,proof:'completed and enabled; no pending or following freeResearch'});
  nextOriginalIndex=i+1;continue;
 }
 blocked.push({i,step:a,reason:r.reason,pending:s.current().pendingFree??null,already:a.id?has(a.id):a.research?has(a.research):null});break;
}
const reconnected=snapshot();
const month30Suffix=[];
if(process.argv.includes('--gdx-followup')&&nextOriginalIndex===row.actions.length&&!blocked.length){
 assert.equal(reconnected.month,30);assert(reconnected.pupil&&reconnected.books&&!reconnected.pending);
 for(const id of ['STR_GDX_007','STR_GDX_008']){
  if(has(id))continue;
  const step={type:'research',id},r=append(step);
  month30Suffix.push({step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],closed:r.trace?.closed??[]});
  if(!r.ok)break;
 }
 assert.equal(s.current().month,30);
}
const end=snapshot();
const expected=new Set(row.extensionReplay.incrementalCheckpoint.state.researched);
const lost=[...expected].filter(id=>!s.current().researched.has(id)).sort();
const report={schema:'XPZ_B_GDX_REJOIN_V1',source:base.source,latestMainObserved:'19c8e4ad4c2b68a9f68ad92b125a4ac475785bb3',start,reconnected,end,month30Suffix,nextOriginalIndex,originalIndexLimit,blocked,skipped,mutations,mappedOriginalCount:mapping.size,missingFromOriginalFinal:lost,addedOverOriginalFinal:[...s.current().researched].filter(id=>!expected.has(id)).sort(),rejoinedActions:s.history().slice(275).map(x=>x.step),actualGameCertified:false,productionChanged:false};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,missingFromOriginalFinal:lost.length,rejoinedActions:undefined,mutations:mutations.slice(-3)}));
