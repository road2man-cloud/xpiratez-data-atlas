'use strict';
(() => {
  const root=new URL('.',document.currentScript.src);
  const kind=document.body.dataset.techKind;
  if(!['research','manufacture'].includes(kind)) return;
  const $=id=>document.getElementById(id);
  const state={entries:[],searchText:new Map(),limit:100,reverse:false,meta:null,coverage:null,coverageError:''};
  const elt=(parent,tag,text,className)=>{
    const e=document.createElement(tag);
    if(className)e.className=className;
    e.textContent=text;
    parent.appendChild(e);
    return e;
  };
  const nameOf=row=>row.koName||row.enName||row.id;
  const firstKey=kind==='research'?'cost':'cost';
  const secondKey=kind==='research'?'points':'time';
  const scalar=value=>typeof value==='number'?value.toLocaleString('ko-KR'):value===undefined?'—':String(value);
  const label=value=>value===null||value===undefined?'—':
    typeof value==='object'?JSON.stringify(value,null,2):String(value);
  const normalize=s=>String(s||'').toLocaleLowerCase('ko-KR').trim();
  const koCompare=new Intl.Collator('ko').compare,idCompare=new Intl.Collator('en').compare;
  const filter=kind==='research'?document.createElement('select'):null;
  if(filter){
    const label=elt(document.querySelector('.filter-section'),'label','저장 시간순 경로 ');
    for(const [value,title] of [['all','전체'],['stored','확보'],['missing','미확보'],['outside','생산 대상 외']]){
      const o=elt(filter,'option',title);o.value=value;
    }
    filter.disabled=true;filter.id='stored-route-filter';label.append(filter);
    elt(document.querySelector('.items-table thead tr'),'th','시간순 경로 (저장)');
  }
  const routeStatus=id=>!state.coverage?'unknown':!state.coverage.targets.has(id)?'outside':state.coverage.hits.has(id)?'stored':'missing';
  async function loadCoverage(){
    try{
      const {RESEARCH_SEED_PACK:p}=await import(new URL('soldiers/modern/precomputed-research-seeds-v10.js?v=xpz-c-whole-candidate-54-10',root).href);
      const hash=state.meta.sourceFiles?.find(f=>f.path==='metadata.yml')?.sha256,i=p.prefixIndex;
      if(!hash||p.sourceVersion!=='v.o2'||p.sourceMetadataSha256!==hash||i?.sourceMetadataSha256!==hash||i.schema!=='ATLAS_RESEARCH_PREFIX_INDEX_V1'||i.requiresCurrentReplay!==true)throw Error('공통 원장 출처 불일치');
      const targets=new Set(p.targets),hits=new Map();
      function offer(id,source,n,units){
        if(!targets.has(id)||!Number.isSafeInteger(n)||n<1||!Array.isArray(p.rows[source]?.steps)||n>p.rows[source].steps.length||!Number.isSafeInteger(units)||units<0)return;
        const old=hits.get(id);
        if(!old||units<old.units||units===old.units&&n<old.n)hits.set(id,{source,n,units});
      }
      for(const a of i.sources){
        const steps=p.rows[a.source]?.steps;
        if(a.targetActive!==true||!Array.isArray(steps)||steps.length!==a.actions)continue;
        offer(a.source,a.source,a.actions,steps.reduce((n,s)=>n+(s.type==='externalInputs'?Object.values(s.items||{}).reduce((m,v)=>m+(Number.isSafeInteger(v)&&v>0?v:0),0):0),0));
      }
      for(const [id,refs] of Object.entries(i.rows))for(const a of refs)offer(id,a.source,a.end,a.externalUnits);
      state.coverage={targets,hits};filter.disabled=false;
    }catch(e){state.coverageError=String(e.message||e);}
    rows();
  }
  const rows=()=>{
    const q=normalize($('search').value),sorted=state.entries.filter(row=>
      (!q||state.searchText.get(row.id).includes(q))&&
      (!$('has-ko').checked||!!row.koName)&&(!filter||filter.disabled||filter.value==='all'||routeStatus(row.id)===filter.value));
    const sort=$('sort').value;
    sorted.sort((a,b)=>{
      let n=0;
      if(sort==='name'||sort==='id')
        n=koCompare(sort==='name'?nameOf(a):a.id,sort==='name'?nameOf(b):b.id);
      else {
        const x=a.fields[sort], y=b.fields[sort];
        const nx=typeof x==='number',ny=typeof y==='number';
        if(nx&&ny)n=x-y;
        else if(nx!==ny)return nx?-1:1;
      }
      return (state.reverse?-n:n)||idCompare(a.id,b.id);
    });
    $('rows').replaceChildren();
    const frag=document.createDocumentFragment();
    for(const row of sorted.slice(0,state.limit)){
      const tr=document.createElement('tr');tr.dataset.id=row.id;
      const name=elt(tr,'td','');
      const btn=elt(name,'button',nameOf(row),'item-name');
      btn.type='button';btn.addEventListener('click',()=>detail(row));
      elt(name,'span',row.id,'item-id');
      elt(tr,'td',scalar(row.fields[firstKey]),'num');
      elt(tr,'td',scalar(row.fields[secondKey]),'num');
      const rel=kind==='research'?row.links.prerequisiteResearch:
        row.links.requiredItems;
      elt(tr,'td',rel.length?rel.length.toLocaleString('ko-KR')+'개':'—','num');
      elt(tr,'td',row.sourceFiles.at(-1)||'—','note');
      if(filter){
        const status=routeStatus(row.id),cell=elt(tr,'td','','note');
        if(status==='stored'){
          const hit=state.coverage.hits.get(row.id);
          elt(cell,'div','확보 · '+hit.n+'행동 · 외부 아이템 가정 '+hit.units+'개');
          const a=elt(cell,'a','공통 시간순 재생');a.href='./forward/?target='+encodeURIComponent(row.id);
        }else elt(cell,'span',status==='missing'?'미확보':status==='outside'?'생산 대상 외':state.coverageError?'집계 미확인':'집계 연결 중');
      }
      frag.appendChild(tr);
    }
    $('rows').appendChild(frag);
    $('status').textContent='2.1 '+(kind==='research'?'연구':'제조')+' '+sorted.length.toLocaleString('ko-KR')+
      '개 / 전체 '+state.entries.length.toLocaleString('ko-KR')+'개 · '+Math.min(state.limit,sorted.length)+'개 표시';
    if(filter&&state.coverage){
      const counts={stored:0,missing:0,outside:0};
      for(const row of state.entries)counts[routeStatus(row.id)]++;
      $('status').textContent+=' · 저장 경로 '+counts.stored+'/'+(counts.stored+counts.missing)+'개 · 미확보 '+counts.missing+'개 · 대상 외 '+counts.outside+'개 (현재 재생·게임 인증 아님)';
    }else if(filter&&state.coverageError)$('status').textContent+=' · 집계 미확인: '+state.coverageError;
    $('more').hidden=sorted.length<=state.limit;
  };
  const routeFor=(ref,relation)=>{
    if(relation==='prerequisiteResearch'||relation==='unlockedByResearch')return '../research-v2/?id='+encodeURIComponent(ref);
    if(relation==='manufactureUnlocked')return '../manufacture-v2/?id='+encodeURIComponent(ref);
    if(relation==='requiredItems'||relation==='producedItems'||relation==='directlyNamedItems')
      return '../items-v2/?id='+encodeURIComponent(ref);
    return null;
  };
  function detail(row){
    $('detail').hidden=false;$('detail-name').textContent=nameOf(row);
    $('detail-meta').textContent=row.id+' · 원본: '+row.sourceFiles.join(' → ')+
      ' · 영문명: '+(row.enName||'미등록');
    $('detail-fields').replaceChildren();
    for(const [key,value] of Object.entries(row.fields)){
      const tr=document.createElement('tr');elt(tr,'th',key);
      const td=elt(tr,'td','');elt(td,'pre',label(value));$('detail-fields').appendChild(tr);
    }
    $('detail-links').replaceChildren();
    // The chronological route is the primary detail, not another relation list.
    const chronologyHost=elt($('detail-links'),'section','','relation');
    chronologyHost.setAttribute('aria-label','공통 시간순 연구경로');
    chronologyHost.textContent='공통 연구경로 준비 중…';
    if(kind==='research'){
      const forwardLink=elt($('detail-links'),'a','이 시간순 경로를 재생하고 이어서 연구하기');
      forwardLink.href='./forward/?target='+encodeURIComponent(row.id);
      forwardLink.className='link-chip';
      const recruitment=elt($('detail-links'),'details','','relation');recruitment.id='researchRecruitmentEntries';recruitment.style.display='block';
      elt(recruitment,'summary','이 연구를 직접 요구하는 병종 출생·모집 조건');
      const recruitmentHost=elt(recruitment,'div','펼치면 동일 버전의 출생처 원본을 확인합니다.');recruitmentHost.dataset.recruitmentContent='';recruitmentHost.dataset.recruitmentStatus='idle';
      recruitment.addEventListener('toggle',()=>{if(!recruitment.open||recruitmentHost.dataset.recruitmentStatus!=='idle')return;recruitmentHost.dataset.recruitmentStatus='loading';recruitmentHost.textContent='출생 원본 확인 중…';
        import(new URL('research-v2-recruitment.js?v=xpz-c-whole-candidate-54-10-recruitment1',root).href).then(({loadResearchRecruitmentEntries})=>{if(recruitmentHost.isConnected&&!$('detail').hidden)void loadResearchRecruitmentEntries(recruitmentHost,{row,meta:state.meta});}).catch(e=>{if(recruitmentHost.isConnected){recruitmentHost.dataset.recruitmentStatus='rejected';recruitmentHost.textContent='출생처 연결 중단: '+e.message;}});
      });
    }
    if (kind === 'manufacture') {
      const plannerLink=elt($('detail-links'),'a','이 제조식의 다단계 조달 경로 계산하기');
      plannerLink.href='./planner/?id='+encodeURIComponent(row.id);
      plannerLink.className='link-chip';
    }
    if(kind==='research'){
      const declared=elt($('detail-links'),'section','원본 연구 관계 연결 중…','relation');
      declared.id='researchV2Relations';declared.dataset.researchRelationsStatus='loading';
      import(new URL('research-v2-relations.js?v=xpz-c-whole-candidate-54-10-relation1',root).href).then(({mountResearchV2Relations})=>{
        if(declared.isConnected&&!$('detail').hidden)mountResearchV2Relations(declared,{id:row.id,entries:state.entries,meta:state.meta});
      }).catch(e=>{if(declared.isConnected){declared.dataset.researchRelationsStatus='rejected';declared.textContent='연구 관계 표시 중단: '+e.message;}});
    }
    const relations=elt($('detail-links'),'details','','relation');
    elt(relations,'summary','원본 선행·후속·아이템·제조 관계 (실행 순서 아님)');
    for(const [relation,refs] of Object.entries(row.links)){
      if(!Array.isArray(refs)||!refs.length)continue;
      const wrap=elt(relations,'div','', 'relation');
      elt(wrap,'strong',relation+': ');
      for(const ref of refs.slice(0,100)){
        const url=routeFor(ref,relation);
        if(url) {
          const link=elt(wrap,'a',ref);
          link.href=url;link.className='link-chip';
        } else elt(wrap,'span',ref,'link-chip unresolved');
      }
      if(refs.length>100)elt(wrap,'span','외 '+(refs.length-100)+'개','note');
    }
    import(new URL('tech-research-chronology.js?v=xpz-c-whole-candidate-54-10',root).href).then(({mountTechResearchChronology})=>{
      if(!chronologyHost.isConnected||$('detail').hidden)return;
      chronologyHost.replaceChildren();
      mountTechResearchChronology(chronologyHost,{sourceVersion:'v.o2',recipeId:kind==='manufacture'?row.id:null,
        ids:kind==='research'?[row.id]:row.fields.requires,
        ...(kind==='manufacture'?{requiredItems:Object.hasOwn(row.fields,'requiredItems')?row.fields.requiredItems:{}}:{}),
        meta:state.meta,kind,initiallyOpen:true});
    }).catch(e=>{if(chronologyHost.isConnected)chronologyHost.textContent='미해결 연구경로: '+e.message;});
    $('detail').scrollIntoView({behavior:'smooth',block:'start'});
  }
  const change=()=>{state.limit=100;rows();};
  $('search').addEventListener('input',change);
  $('sort').addEventListener('change',change);
  $('has-ko').addEventListener('change',change);
  if(filter)filter.addEventListener('change',change);
  $('reverse').addEventListener('click',()=>{
    state.reverse=!state.reverse;
    $('reverse').textContent=state.reverse?'내림차순':'오름차순';change();
  });
  $('more').addEventListener('click',()=>{state.limit+=100;rows();});
  $('close').addEventListener('click',()=>{$('detail').hidden=true;$('detail-links').replaceChildren();});
  fetch('../data/'+kind+'-v2-index.json',{cache:'no-cache'})
    .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
    .then(data=>{
      if(data.meta?.schema!=='xpiratez-v2-mod-'+kind+'/v1'||data.meta?.sourceVersion!=='v.o2'||
        !Array.isArray(data.entries))throw new Error('X-Piratez 2.1 '+kind+' 데이터가 아닙니다');
      state.meta=data.meta;state.entries=data.entries;
      state.searchText=new Map(state.entries.map(row=>[row.id,normalize([row.id,row.koName,row.enName].join(' '))]));
      const params=new URL(location.href).searchParams;
      $('search').value=params.get('q')||'';
      rows();$('status').dataset.state='validated';
      // The list is ready independently of the large canonical seed pack.
      // Defer stored-coverage aggregation until after the first paint.
      if(filter){if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>setTimeout(()=>void loadCoverage(),0));else setTimeout(()=>void loadCoverage(),0);}
      const deep=params.get('id');
      if(deep) {
        const found=state.entries.find(row=>row.id===deep);
        if(found)detail(found);
        else $('status').textContent+=' · 요청 ID '+deep+'은 현재 2.1 '+(kind==='research'?'연구':'제조')+' DB에 없습니다. 다른 버전으로 자동 대체하지 않습니다.';
      }
    }).catch(e=>{$('status').dataset.state='error';$('status').textContent='2.1 데이터를 불러오지 못했습니다: '+e.message;});
})();
