import {routeFilterIds,routeSequenceIds,routeThreshold,loadResearchSearch} from './branch-soldier-atlas-career-core.js?v=xpz-c-whole-candidate-54-10';
import {minimumStatKeys,readStatMinimums} from './branch-soldier-atlas-table-core.js?v=xpz-c-whole-candidate-54-10';
// The original dropdown is reused as an add control. One compact removable list
// shows all active conditions; no Ctrl-click, modal or extra database is needed.
export function mountMultiFilter(select,{initial='',excludeInitial=null,sequenceInitial=null,label,onChange}){
 let ids=routeFilterIds(initial),excluded=routeFilterIds(excludeInitial),sequence=routeSequenceIds(sequenceInitial);
 const allowExclusion=excludeInitial!==null,allowSequence=sequenceInitial!==null;
 const host=document.createElement('span');host.className='route-multi-filter';
 select.before(host);
 const mode=allowExclusion||allowSequence?document.createElement('select'):null;
 if(mode){mode.className='route-condition-mode';mode.setAttribute('aria-label',label+' 조건 방식');mode.title=(allowExclusion?(label==='시술'?'제외: 등록 시술 순서에 없는 항목':'제외: 측정된 보유 특성에 없는 항목 (미측정 제외)'):'')+(allowSequence?' · 순서: 선택한 순서대로 등장 (사이에 다른 행동 허용, 반복 선택 가능)':'');mode.append(new Option('포함','include'));if(allowExclusion)mode.append(new Option('제외','exclude'));if(allowSequence)mode.append(new Option('순서','sequence'));host.append(mode);}
 host.append(select);
 const chips=document.createElement('span');chips.className='route-multi-chips';chips.setAttribute('aria-label',label+' 선택 조건');host.append(chips);
 const itemName=id=>[...select.options].find(o=>o.value===id)?.textContent||id;
 function refresh(){
  const negative=mode?.value==='exclude',ordered=mode?.value==='sequence',active=ordered?[]:negative?excluded:ids;
  select.value='';if(select.options[0])select.options[0].textContent=label+(ordered?' 순서 추가…':negative?' 제외…':' 추가…');
  for(const o of select.options)if(o.value)o.disabled=active.includes(o.value);
  chips.replaceChildren();
  for(const [kind,items] of [['include',ids],['exclude',excluded],['sequence',sequence]])for(const [i,id] of items.entries()){
   const button=document.createElement('button');button.type='button';button.className='route-multi-chip'+(kind==='exclude'?' route-chip-excluded':kind==='sequence'?' route-chip-sequence':'');
   const prefix=kind==='exclude'?'제외: ':kind==='sequence'?(i+1)+'. ':'';
   button.textContent=prefix+itemName(id)+' ×';button.title=id;button.setAttribute('aria-label',prefix+itemName(id)+' 조건 제거');
   button.onclick=()=>{if(kind==='sequence')sequence.splice(i,1);else if(kind==='exclude')excluded=excluded.filter(v=>v!==id);else ids=ids.filter(v=>v!==id);refresh();onChange();select.focus();};
   chips.append(button);
  }
 }
 mode?.addEventListener('change',refresh);
 select.addEventListener('change',()=>{
  const id=select.value,negative=mode?.value==='exclude';if(!id)return;
  if(mode?.value==='sequence')sequence.push(id);
  else if(negative){if(excluded.includes(id))return;excluded.push(id);ids=ids.filter(v=>v!==id);}
  else{if(ids.includes(id))return;ids.push(id);excluded=excluded.filter(v=>v!==id);}
  refresh();onChange();
 });
 refresh();
 return {value:()=>ids.join(','),excluded:()=>excluded.join(','),sequence:()=>sequence.join(','),clear(){ids=[];excluded=[];sequence=[];if(mode)mode.value='include';refresh();},refresh};
}
// One compact expandable filter shared by both existing tables.
export function mountStatMinimums(host,{params,labels,onChange}){
 const inputs=new Map();
 const initial=readStatMinimums(params);
 const details=document.createElement('details');details.className='route-stat-minima';
 const summary=document.createElement('summary');details.append(summary);
 const grid=document.createElement('div');grid.className='route-stat-minima-grid';details.append(grid);
 for(const key of minimumStatKeys){
  const label=document.createElement('label');
  label.textContent=key==='total'?'합계':labels[key]||key;
  const input=document.createElement('input');input.type='number';input.min='0';input.step='1';input.placeholder='—';
  input.dataset.minimumStat=key;input.value=initial[key]??'';
  label.append(input);grid.append(label);inputs.set(key,input);
  input.addEventListener('change',()=>{
   const value=routeThreshold(input.value);
   input.value=value===null?'':String(value);refresh();onChange();
  });
 }
 const clear=document.createElement('button');clear.type='button';clear.textContent='능력치 조건 해제';clear.className='route-minima-clear';details.append(clear);
 function value(){return Object.fromEntries([...inputs].flatMap(([key,input])=>{
  const v=routeThreshold(input.value);return v===null?[]:[[key,v]];
 }))}
 function refresh(){
  const entries=Object.entries(value());
  summary.textContent='최소 능력치'+(entries.length?' ('+entries.length+')':'');
  summary.title=entries.map(([key,n])=>(key==='total'?'합계':labels[key]||key)+' ≥ '+n).join(' · ');
  clear.disabled=!entries.length;
 }
 function reset(){for(const input of inputs.values())input.value='';refresh()}
 clear.onclick=()=>{reset();onChange()};
 host.append(details);details.open=Object.keys(initial).length>0;refresh();
 return {value,clear:reset};
}
// The recorded research filter is lazy. The default table never downloads
// large research witnesses merely to display ability values.
export const researchFilterKeys=['researchAction','recruitResearch','recruitItem'];
export function writeResearchFilters(params,filters){
 for(const k of [...researchFilterKeys,'researchSequence']){params.delete(k);const value=(k==='researchSequence'?routeSequenceIds:routeFilterIds)(filters[k]).join(',');if(value)params.set(k,value);}
 return params;
}
export function mountResearchFilters(host,{modern,params,name,onChange}){
 const details=document.createElement('details');details.className='route-stat-minima route-research-filters';
 const summary=document.createElement('summary');details.append(summary);
 const grid=document.createElement('div');grid.className='route-research-filter-grid';details.append(grid);
 const status=document.createElement('p');status.className='route-research-status';status.setAttribute('role','status');details.append(status);
 const clear=document.createElement('button');clear.type='button';clear.textContent='연구·모집 조건 해제';clear.className='route-minima-clear';details.append(clear);
 const profiles=modern.profiles||[],known={
  researchAction:Object.keys(modern.researchRules||{}),
  recruitResearch:profiles.flatMap(p=>p.requires||[]),
  recruitItem:profiles.flatMap(p=>Object.keys(p.acquisitionRequiredItems||{}).filter(id=>Number(p.acquisitionRequiredItems[id])>0))
 };
 const labels={researchAction:'시간순 연구 행동',recruitResearch:'모집 요구 연구',recruitItem:'모집 요구 재료'};
 const controls=new Map(),selects=new Map();
 let index=null,loading=false;
 function value(){return {...Object.fromEntries([...controls].map(([k,c])=>[k,c.value()])),researchSequence:controls.get('researchAction')?.sequence()||''};}
 function refresh(){
  const f=value(),count=researchFilterKeys.reduce((n,k)=>n+routeFilterIds(f[k]).length,routeSequenceIds(f.researchSequence).length);
  summary.textContent='연구·모집 조건'+(count?' ('+count+')':'');
  clear.disabled=!count;
  status.textContent=loading?'기존 연구 색인 연결 중… 현재 경로 재생 결과 우선':index?('현재 재생 순서 우선 · 기존 색인 '+index.sources+'종 연결 · 미재생 원장은 후보'+(index.errors.length?' · 일부 미연결: '+index.errors.join(' / '):'')):'현재 재생·생산 후보 기준으로 검색합니다. 기존 색인은 추가 연결됩니다.';
 }
 function refill(key){
  const select=selects.get(key),control=controls.get(key);
  const ids=[...new Set([...known[key],...routeFilterIds(control.value()),...routeSequenceIds(control.sequence())])].sort((a,b)=>name(a).localeCompare(name(b),'ko',{numeric:true}));
  select.replaceChildren(new Option('전체',''),...ids.map(id=>new Option(name(id),id)));
  control.refresh();
  select.disabled=key==='researchAction'&&!known[key].length;
 }
 for(const key of researchFilterKeys){
  const div=document.createElement('div');div.className='route-multi-control';
  const select=document.createElement('select');select.setAttribute('aria-label',labels[key]);
  div.append(select);grid.append(div);selects.set(key,select);
  controls.set(key,mountMultiFilter(select,{initial:params.getAll(key),sequenceInitial:key==='researchAction'?params.getAll('researchSequence'):null,label:labels[key],onChange:()=>{refresh();onChange();}}));
  refill(key);
 }
 async function ensure(){
  if(index||loading)return;
  loading=true;refresh();
  try{index=await loadResearchSearch(modern);known.researchAction=[...new Set([...known.researchAction,...index.ids])];refill('researchAction');}
  catch(e){index={sources:0,errors:[e.message],ids:[],matches:()=>false,hasWitness:()=>false};refill('researchAction');}
  finally{loading=false;refresh();onChange();}
 }
 function reset(){for(const c of controls.values())c.clear();refresh();}
 clear.onclick=()=>{reset();onChange()};
 details.addEventListener('toggle',()=>{if(details.open)void ensure()});
 host.append(details);
 details.open=Object.values(value()).some(v=>routeSequenceIds(v).length);
 refresh();if(details.open)void ensure();
 return {value,clear:reset,refreshNames(){for(const k of researchFilterKeys)refill(k);},index:()=>index,notice(){return (value().researchAction||value().researchSequence)?(loading||!index?' · 연구 이력 연결 중':index.errors.length?' · 일부 연구 원장 미연결':' · 현재 재생 순서 우선'):'';}};
}


