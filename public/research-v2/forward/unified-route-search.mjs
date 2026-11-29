// Search persisted discoveries across the production packs; no inferred prerequisites.
const files=['unified-index-a.json','unified-index-b.json','unified-index-c.json','unified-index-d.json'];
const schema='XPZ_VO2_UNIFIED_ROUTE_INDEX_V1';
export function mergeUnifiedIndexes(shards,data){
  const byResearch=new Map(),packs=new Map(),quarantine=[];
  for(const s of shards){
    if(s?.schema!==schema||s.sourceVersion!==data.meta.mod.version||
       JSON.stringify(s.sourceHashes)!==JSON.stringify(data.meta.source.rules)||!Array.isArray(s.packs)||
       !Array.isArray(s.quarantine)||!s.hits||typeof s.hits!=='object')throw Error('통합 연구 인덱스 버전/해시 불일치');
    const local=new Set();
    for(const p of s.packs){
      if(typeof p.file!=='string'||!/^root-routes-[a-z0-9-]+\.json$/.test(p.file)||packs.has(p.file)||
         !Number.isSafeInteger(p.nodes)||!Number.isSafeInteger(p.withheld)||p.withheld<0||p.nodes<p.withheld)throw Error('생산 묶음 목록 오류');
      packs.set(p.file,p);local.add(p.file);
    }
    quarantine.push(...s.quarantine);
    for(const [id,rows] of Object.entries(s.hits)){
      if(!Array.isArray(rows)||!Object.hasOwn(data.researchRules,id))throw Error('연구 인덱스 항목 오류: '+id);
      const valid=rows.every(h=>local.has(h.pack)&&typeof h.root==='string'&&Number.isSafeInteger(h.node)&&h.node>=0&&
        Number.isSafeInteger(h.depth)&&h.depth>0&&Array.isArray(h.events)&&h.events.length<=1&&
        Number.isSafeInteger(h.externalItems)&&h.externalItems>=0&&typeof h.conditional==='boolean');
      if(!valid)throw Error('연구 인덱스 경로 참조 오류: '+id);
      byResearch.set(id,[...(byResearch.get(id)||[]),...rows]);
    }
  }
  if(quarantine.length!==[...packs.values()].reduce((a,p)=>a+p.withheld,0))throw Error('보류 노드 집계 불일치');
  for(const rows of byResearch.values())rows.sort((a,b)=>a.externalItems-b.externalItems||Number(a.conditional)-Number(b.conditional)||a.depth-b.depth||a.pack.localeCompare(b.pack)||a.node-b.node);
  return {byResearch,packs,quarantine};
}
export function mountUnifiedRouteSearch({host,data,name,onSelect,initialQuery=''}){
  const el=(p,t,text='')=>{const e=document.createElement(t);e.textContent=text;p.append(e);return e;};
  el(host,'h3','전체 생산 경로 목표 연구 검색');
  el(host,'p','등록된 모든 생산 묶음의 실제 발견 기록을 한 번에 검색합니다. 시작 지리 조건 혼합 경로는 제외합니다. 검색 결과는 게임 인증 또는 전역 최단 경로가 아닙니다.');
  const input=el(el(host,'label','목표 연구 '),'input');input.type='search';input.placeholder='연구명 또는 STR_ID';input.value=initialQuery;
  const loadButton=el(host,'button','통합 연구 경로 검색');loadButton.type='button';
  const status=el(host,'p','통합 인덱스 미로딩');status.setAttribute('role','status');
  const results=el(host,'div');
  let index=null,loading=null;
  function render(){
    results.replaceChildren();if(!index)return;
    const q=input.value.trim().toLocaleLowerCase('ko');
    if(!q){el(results,'p','연구 이름 또는 내부 ID를 입력하세요.');return;}
    const ids=[...index.byResearch.keys()].filter(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q))
      .sort((a,b)=>Number(b.toLowerCase()===q)-Number(a.toLowerCase()===q)||name(a).localeCompare(name(b),'ko'));
    el(results,'p',ids.length+'개 연구 발견 기록 · 외부 아이템 가정 항목 수, 조건부 여부, 단계 수 순으로 표시');
    for(const id of ids.slice(0,20)){
      const group=el(results,'details');group.open=ids.length===1||id.toLowerCase()===q;
      const rows=index.byResearch.get(id);el(group,'summary',name(id)+' · '+id+' · '+rows.length+'개 발견 기록');
      for(const h of rows.slice(0,8)){
        const line=el(group,'p',h.pack.replace('root-routes-','').replace('.json','')+' · '+name(h.root)+' #'+h.node+' · '+h.depth+'단계'+(h.conditional?' · 조건부':'')+' · 외부 아이템 가정 '+h.externalItems+'항목'+(h.events.length?' · '+h.events.join(', '):''));
        const b=el(line,'button','경로 보기');b.type='button';b.onclick=()=>onSelect(h,id);
      }
      if(rows.length>8)el(group,'p','나머지 '+(rows.length-8)+'개 발견 기록은 해당 생산 묶음에서 확인할 수 있습니다.');
    }
    if(ids.length>20)el(results,'p','검색어를 구체화하세요.');
    if(!ids.length)el(results,'p','이 인덱스에서 미발견. 게임에서 불가능하다는 뜻이 아닙니다.');
  }
  async function load(){
    if(index){render();return;}
    if(loading)return loading;
    loadButton.disabled=true;status.textContent='통합 인덱스 로딩 중…';
    loading=(async()=>{try{
      const shards=await Promise.all(files.map(async f=>{const r=await fetch('./'+f,{cache:'no-cache'});if(!r.ok)throw Error(f+' HTTP '+r.status);return r.json();}));
      index=mergeUnifiedIndexes(shards,data);
      const nodes=[...index.packs.values()].reduce((a,p)=>a+p.nodes,0);
      status.textContent=index.packs.size+'개 묶음 · '+nodes+'개 저장 노드 중 '+index.quarantine.length+'개 시작 지리 미해결 보류 · '+index.byResearch.size+'개 고유 발견 연구 (재생 전 조건부 기록)';
      render();
    }catch(e){status.textContent='통합 인덱스 로딩 실패: '+e.message;}finally{loadButton.disabled=false;loading=null;}})();
    return loading;
  }
  input.addEventListener('input',render);input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();load();}});
  loadButton.onclick=load;
  if(initialQuery)load();
}
