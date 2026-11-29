// Inspect persisted root-route checkpoints without treating them as gameplay certification.
const allowedStep=new Set(['research','freeResearch','repeatResearch','externalInputs','campaignContext','eventResearch','missionResearch','advanceMonth','manufacture']);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function validateRootPack(pack,data){
  if(pack?.schema!=='XPZ_VO2_ROOT_FORWARD_V2'||pack.sourceVersion!==data.meta.mod.version||
    !equal(pack.sourceHashes,data.meta.source.rules)||!Array.isArray(pack.roots))throw Error('생산 묶음의 버전/출처 해시/형식 불일치');
  const ids=new Set();
  for(const tree of pack.roots){
    if(typeof tree.root?.id!=='string'||ids.has(tree.root.id)||!Array.isArray(tree.nodes)||!Array.isArray(tree.prelude))
      throw Error('시작 연구 묶음 형식 오류');
    ids.add(tree.root.id);
    if(tree.prelude.some(s=>!allowedStep.has(s?.type)))throw Error('지원하지 않는 시작 조건');
    for(const [i,n] of tree.nodes.entries()){
      if(n.id!==i||!allowedStep.has(n.step?.type)||!Array.isArray(n.trace?.added)||
        !['removed','closed','reopened','notes'].every(k=>Array.isArray(n.trace[k]))||!Array.isArray(n.choices)||
        (i===0?n.parent!==null||n.depth!==1:n.parent===null||!Number.isInteger(n.parent)||n.parent<0||n.parent>=i||n.depth!==tree.nodes[n.parent].depth+1))
        throw Error('연구 노드 구조 오류: '+tree.root.id+' #'+i);
      for(const c of n.choices){
        if(!allowedStep.has(c.step?.type)||!['pending','produced','equivalent','rejected'].includes(c.status))throw Error('알 수 없는 분기 형식');
        if(c.status==='produced'&&(!Number.isInteger(c.child)||tree.nodes[c.child]?.parent!==i||!equal(tree.nodes[c.child]?.step,c.step)))throw Error('후속 노드 연결 오류');
        if(c.status==='equivalent'&&(!Number.isInteger(c.equivalentTo)||!tree.nodes[c.equivalentTo]))throw Error('동등 노드 연결 오류');
      }
    }
    if(tree.nodes.length&&tree.nodes[0].step.id!==tree.root.id)throw Error('시작 연구와 첫 노드 불일치');
  }
  return pack;
}
export function rootNodePath(tree,id){
  if(!Number.isInteger(id)||!tree.nodes[id])throw Error('연구 노드 없음');
  const result=[];
  for(let n=tree.nodes[id];n;){
    result.push(n);
    if(n.parent===null)break;
    if(!Number.isInteger(n.parent)||n.parent<0||n.parent>=n.id||!tree.nodes[n.parent])throw Error('경로 조상 오류');
    n=tree.nodes[n.parent];
  }
  return result.reverse();
}
export function replayRootNode(data,newSession,tree,id){
  const session=newSession(data),path=rootNodePath(tree,id);
  for(const step of tree.prelude){
    const r=session.append(step);
    if(!r.ok)throw Error('시작 조건 재생 실패: '+r.reason);
  }
  for(const n of path){
    const r=session.append(n.step);
    if(!r.ok||!equal(r.trace,n.trace))throw Error('노드 #'+n.id+' 재생/저장 기록 불일치: '+(r.reason||'trace mismatch'));
  }
  return session;
}
export function mountRootRouteBrowser({host,data,newSession,name,onReplay}){
  const el=(parent,tag,txt='')=>{const e=document.createElement(tag);e.textContent=txt;parent.append(e);return e;};
  const btn=(parent,txt,fn)=>{const e=el(parent,'button',txt);e.type='button';e.onclick=fn;return e;};
  const field=(parent,txt,tag)=>el(el(parent,'label',txt+' '),tag);
  const opt=(sel,value,txt)=>{const e=el(sel,'option',txt);e.value=String(value);return e;};
  const label=id=>name(id)+' · '+id;
  const stepText=s=>s.type==='manufacture'?'제조: '+label(s.item)+' ×'+s.count+' / '+s.recipe:s.type==='externalInputs'?'외부 자원 확보 가정: '+[...(s.functions||[]),...Object.entries(s.items||{}).map(([k,v])=>name(k)+' ×'+v),...(s.funds?['자금 :
    s.type==='campaignContext'?'시작 난이도 가정: '+s.difficulty:
    (s.type==='freeResearch'?'무료 지급: ':s.type==='eventResearch'?'이벤트 지급 가정: ':s.type==='missionResearch'?'임무 승리 가정: ':'연구 단계: ')+label(s.research||s.id||s.type)+(s.event||s.deployment?' · 출처 '+(s.event||s.deployment)+' / '+s.script:'');
  el(host,'h2','시작 연구별 생산 경로');
  el(host,'p','저장된 시간순 경로를 탐색합니다. 경로 생산과 실제 게임 인증은 다르며 미탐색 분기는 불가능 판정이 아닙니다.');
  const sources=field(host,'생산 묶음','select');
  opt(sources,'root-routes-specimen-001.json','표본 포함 일반 경로 · 331노드');
  opt(sources,'root-routes-specimen-shop-001.json','표본 포함 SHOP 조건부 경로 · 54노드');
  opt(sources,'root-routes-batch-004.json','4차 일반 경로 · 288노드');
  opt(sources,'root-routes-shop-001.json','SHOP 조건부 경로 · 24노드');
  opt(sources,'root-routes-awards-001.json','이벤트 보상 조건부 경로 · 12노드');
  opt(sources,'root-routes-mission-001.json','임무 승리 조건부 경로 · 24노드');
  opt(sources,'root-routes-batch-003.json','3차 일반 경로 · 이전 체크포인트');
  const status=el(host,'p','생산 묶음 미로딩');status.setAttribute('aria-live','polite');
  const controls=el(host,'div');controls.hidden=true;
  const rootSelect=field(controls,'시작 연구','select');
  const search=field(controls,'경로 내 연구 검색','input');search.type='search';search.placeholder='연구명 또는 STR_ID';
  const nodeSelect=field(controls,'도달 노드','select');
  const specimenPanel=el(controls,'section');specimenPanel.hidden=true;
  el(specimenPanel,'h3','표본 연구 목표 바로가기');
  const specimenSelect=field(specimenPanel,'표본 연구','select');
  const specimenInfo=el(specimenPanel,'p');
  const stats=el(controls,'p'),detail=el(controls,'div');
  const replay=btn(controls,'선택한 노드까지 실제 재생 후 자유 탐색',()=>{
    try{
      const tree=currentTree(),id=Number(nodeSelect.value);
      if(!tree||nodeSelect.value==='')throw Error('노드를 선택하세요.');
      const next=replayRootNode(data,newSession,tree,id);
      const accepted=onReplay(next,tree,id);
      if(accepted!==false)status.textContent='출처 및 전 단계 재생 일치 · '+label(tree.root.id)+' #'+id+' (게임 인증 아님)';
    }catch(e){status.textContent='경로 재생 거부: '+e.message;}
  });
  let pack=null,ticket=0;
  const currentTree=()=>pack?.roots.find(r=>r.root.id===rootSelect.value);
  const stateText={produced:'생산됨',pending:'미탐색',equivalent:'동등 상태',rejected:'재생 거부'};
  const specimenRows=()=>Array.isArray(pack?.specimenRoutes)?pack.specimenRoutes:[];
  function fillSpecimens(){
    const rows=specimenRows();specimenPanel.hidden=!rows.length;specimenSelect.replaceChildren();
    opt(specimenSelect,'','표본 연구 선택');
    rows.forEach((t,i)=>opt(specimenSelect,i,label(t.research)+' · '+(t.kind==='manufacture'?'제조 기반':'외부 입수 가정')));
    specimenInfo.textContent=rows.length?'제조 기반 '+rows.filter(t=>t.kind==='manufacture').length+'종 / 외부 입수 가정 '+rows.filter(t=>t.kind!=='manufacture').length+'종. 실제 입수·시설·자금은 게임 내에서 확인해야 합니다.':'';
  }
  specimenSelect.onchange=()=>{
    if(specimenSelect.value==='')return;
    const t=specimenRows()[Number(specimenSelect.value)];
    if(!t||!pack.roots.find(r=>r.root.id===t.root)?.nodes[t.end])return;
    rootSelect.value=t.root;search.value='';fillNodes(t.end);
  };
  function show(){
    detail.replaceChildren();
    const tree=currentTree(),id=nodeSelect.value===''?-1:Number(nodeSelect.value),n=tree?.nodes[id];
    replay.disabled=!n;
    if(!tree)return;
    const counts={};for(const x of tree.nodes)for(const c of x.choices)counts[c.status]=(counts[c.status]||0)+1;
    stats.textContent=label(tree.root.id)+' · '+(tree.rootStatus==='blocked-root'?'시작 조건 미충족':tree.rootStatus==='produced'?'생산됨':'미생산')+
      ' · '+tree.nodes.length+'노드 · 미탐색 '+(counts.pending||0)+' · 동등 '+(counts.equivalent||0)+' · 거부 '+(counts.rejected||0);
    if(tree.root.missing?.functions?.length)el(detail,'p','시작 필요 기지 기능: '+tree.root.missing.functions.join(', '));
    if(tree.prelude.length)el(detail,'p','시작 가정: '+tree.prelude.map(stepText).join(' / '));
    if(!n){el(detail,'p',tree.nodes.length?'검색에 해당하는 노드가 없습니다.':'아직 생산된 경로가 없습니다.');return;}
    el(detail,'h3','선택 경로 · '+n.depth+'단계 · 활성 연구 '+n.activeCount+'개'+(n.conditional?' · 조건부':'')+(n.pendingFree?' · 무료 지급 처리 대기':''));
    const specimen=specimenRows().find(t=>t.root===tree.root.id&&t.end===id);
    if(specimen){
      const info=el(detail,'section');el(info,'h3','표본 공급 근거');
      el(info,'p',label(specimen.item)+' · 연구 직전 '+specimen.before+'개 → 직후 '+specimen.after+'개 · '+(specimen.destroyItem?'연구 시작 시 소모':'보존'));
      const e=specimen.evidence||{};
      if(specimen.kind==='manufacture'){
        el(info,'p','제조법 '+e.recipe+' · 비용 
    for(const x of rootNodePath(tree,id)){
      const line=el(history,'li',stepText(x.step)+(x.conditional?' · 조건부':''));
      if(x.step.type==='externalInputs'&&x.step.reason)el(line,'div',x.step.reason);
      for(const [k,title] of [['added','완료'],['removed','제거'],['closed','폐쇄'],['reopened','재활성화']])
        if(x.trace[k].length)el(line,'div',title+': '+x.trace[k].map(name).join(' / '));
    }
    el(detail,'h3','후속 연구 분기');
    if(!n.choices.length)el(detail,'p','저장된 실행 후보가 없습니다. 전체 게임 연구 종료를 의미하지 않습니다.');
    const list=el(detail,'div');list.className='root-choices';
    for(const c of n.choices){
      const row=el(list,'div',stepText(c.step)+' · '+stateText[c.status]);
      if(c.status==='produced')btn(row,'후속 노드 보기',()=>jump(c.child));
      if(c.status==='equivalent')btn(row,'동등 상태의 별도 경로 보기',()=>jump(c.equivalentTo));
      if(c.status==='pending')el(row,'small','선택 노드 재생 후 자유 탐색에서 시도할 수 있습니다.');
    }
  }
  function jump(id){search.value='';fillNodes(id);}
  function fillNodes(preferred){
    const tree=currentTree(),q=search.value.trim().toLocaleLowerCase('ko');nodeSelect.replaceChildren();
    const hits=(tree?.nodes||[]).filter(n=>!q||[n.step.id,n.step.research,...n.trace.added].filter(Boolean).some(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q)));
    if(!hits.length)opt(nodeSelect,'','일치 노드 없음');
    for(const n of hits)opt(nodeSelect,n.id,'#'+n.id+' · '+n.depth+'단계 · '+stepText(n.step)+(n.conditional?' · 조건부':''));
    if(hits.some(n=>n.id===preferred))nodeSelect.value=String(preferred);
    show();
  }
  async function load(promise,source){
    const mine=++ticket;status.textContent='생산 묶음 불러오는 중: '+source;
    try{
      const candidate=validateRootPack(await promise,data);
      if(mine!==ticket)return;
      pack=candidate;rootSelect.replaceChildren();search.value='';
      for(const r of pack.roots)opt(rootSelect,r.root.id,label(r.root.id)+' ('+r.nodes.length+'노드)');
      const first=pack.roots.find(r=>r.nodes.length);
      if(first)rootSelect.value=first.root.id;
      controls.hidden=false;fillSpecimens();fillNodes();
      status.textContent=source+' · '+pack.roots.reduce((a,r)=>a+r.nodes.length,0)+'노드 · 생산기 '+(pack.engineRevision||'미표기')+' · 미완결 데이터';
    }catch(e){if(mine===ticket)status.textContent='불러오기 실패: '+e.message+(pack?' · 이전 묶음 유지':'');}
  }
  const loadSelected=()=>load(fetch('./generated/'+sources.value,{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status+' — 아직 게시되지 않았다면 파일로 불러오세요.');return r.json();
  }),sources.value);
  const loadButton=btn(host,'선택 묶음 불러오기',loadSelected);
  const file=field(host,'생산 JSON 파일','input');file.type='file';file.accept='.json,application/json';
  // Keep loading controls before the explorer.
  host.insertBefore(loadButton,status);host.insertBefore(file.parentElement,status);
  file.onchange=()=>{if(file.files[0])load(file.files[0].text().then(JSON.parse),file.files[0].name);};
  rootSelect.onchange=()=>{search.value='';fillNodes();};search.oninput=()=>fillNodes();nodeSelect.onchange=show;
  loadSelected();
}
+s.funds.toLocaleString('ko-KR')]:[])].join(', '):
    s.type==='campaignContext'?'시작 난이도 가정: '+s.difficulty:
    (s.type==='freeResearch'?'무료 지급: ':s.type==='eventResearch'?'이벤트 지급 가정: ':s.type==='missionResearch'?'임무 승리 가정: ':'연구 단계: ')+label(s.research||s.id||s.type)+(s.event||s.deployment?' · 출처 '+(s.event||s.deployment)+' / '+s.script:'');
  el(host,'h2','시작 연구별 생산 경로');
  el(host,'p','저장된 시간순 경로를 탐색합니다. 경로 생산과 실제 게임 인증은 다르며 미탐색 분기는 불가능 판정이 아닙니다.');
  const sources=field(host,'생산 묶음','select');
  opt(sources,'root-routes-batch-004.json','4차 일반 경로 · 288노드');
  opt(sources,'root-routes-shop-001.json','SHOP 조건부 경로 · 24노드');
  opt(sources,'root-routes-awards-001.json','이벤트 보상 조건부 경로 · 12노드');
  opt(sources,'root-routes-mission-001.json','임무 승리 조건부 경로 · 24노드');
  opt(sources,'root-routes-batch-003.json','3차 일반 경로 · 이전 체크포인트');
  const status=el(host,'p','생산 묶음 미로딩');status.setAttribute('aria-live','polite');
  const controls=el(host,'div');controls.hidden=true;
  const rootSelect=field(controls,'시작 연구','select');
  const search=field(controls,'경로 내 연구 검색','input');search.type='search';search.placeholder='연구명 또는 STR_ID';
  const nodeSelect=field(controls,'도달 노드','select');
  const stats=el(controls,'p'),detail=el(controls,'div');
  const replay=btn(controls,'선택한 노드까지 실제 재생 후 자유 탐색',()=>{
    try{
      const tree=currentTree(),id=Number(nodeSelect.value);
      if(!tree||nodeSelect.value==='')throw Error('노드를 선택하세요.');
      const next=replayRootNode(data,newSession,tree,id);
      const accepted=onReplay(next,tree,id);
      if(accepted!==false)status.textContent='출처 및 전 단계 재생 일치 · '+label(tree.root.id)+' #'+id+' (게임 인증 아님)';
    }catch(e){status.textContent='경로 재생 거부: '+e.message;}
  });
  let pack=null,ticket=0;
  const currentTree=()=>pack?.roots.find(r=>r.root.id===rootSelect.value);
  const stateText={produced:'생산됨',pending:'미탐색',equivalent:'동등 상태',rejected:'재생 거부'};
  function show(){
    detail.replaceChildren();
    const tree=currentTree(),id=nodeSelect.value===''?-1:Number(nodeSelect.value),n=tree?.nodes[id];
    replay.disabled=!n;
    if(!tree)return;
    const counts={};for(const x of tree.nodes)for(const c of x.choices)counts[c.status]=(counts[c.status]||0)+1;
    stats.textContent=label(tree.root.id)+' · '+(tree.rootStatus==='blocked-root'?'시작 조건 미충족':tree.rootStatus==='produced'?'생산됨':'미생산')+
      ' · '+tree.nodes.length+'노드 · 미탐색 '+(counts.pending||0)+' · 동등 '+(counts.equivalent||0)+' · 거부 '+(counts.rejected||0);
    if(tree.root.missing?.functions?.length)el(detail,'p','시작 필요 기지 기능: '+tree.root.missing.functions.join(', '));
    if(tree.prelude.length)el(detail,'p','시작 가정: '+tree.prelude.map(stepText).join(' / '));
    if(!n){el(detail,'p',tree.nodes.length?'검색에 해당하는 노드가 없습니다.':'아직 생산된 경로가 없습니다.');return;}
    el(detail,'h3','선택 경로 · '+n.depth+'단계 · 활성 연구 '+n.activeCount+'개'+(n.conditional?' · 조건부':'')+(n.pendingFree?' · 무료 지급 처리 대기':''));
    const history=el(detail,'ol');
    for(const x of rootNodePath(tree,id)){
      const line=el(history,'li',stepText(x.step)+(x.conditional?' · 조건부':''));
      for(const [k,title] of [['added','완료'],['removed','제거'],['closed','폐쇄'],['reopened','재활성화']])
        if(x.trace[k].length)el(line,'div',title+': '+x.trace[k].map(name).join(' / '));
    }
    el(detail,'h3','후속 연구 분기');
    if(!n.choices.length)el(detail,'p','저장된 실행 후보가 없습니다. 전체 게임 연구 종료를 의미하지 않습니다.');
    const list=el(detail,'div');list.className='root-choices';
    for(const c of n.choices){
      const row=el(list,'div',stepText(c.step)+' · '+stateText[c.status]);
      if(c.status==='produced')btn(row,'후속 노드 보기',()=>jump(c.child));
      if(c.status==='equivalent')btn(row,'동등 상태의 별도 경로 보기',()=>jump(c.equivalentTo));
      if(c.status==='pending')el(row,'small','선택 노드 재생 후 자유 탐색에서 시도할 수 있습니다.');
    }
  }
  function jump(id){search.value='';fillNodes(id);}
  function fillNodes(preferred){
    const tree=currentTree(),q=search.value.trim().toLocaleLowerCase('ko');nodeSelect.replaceChildren();
    const hits=(tree?.nodes||[]).filter(n=>!q||[n.step.id,n.step.research,...n.trace.added].filter(Boolean).some(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q)));
    if(!hits.length)opt(nodeSelect,'','일치 노드 없음');
    for(const n of hits)opt(nodeSelect,n.id,'#'+n.id+' · '+n.depth+'단계 · '+stepText(n.step)+(n.conditional?' · 조건부':''));
    if(hits.some(n=>n.id===preferred))nodeSelect.value=String(preferred);
    show();
  }
  async function load(promise,source){
    const mine=++ticket;status.textContent='생산 묶음 불러오는 중: '+source;
    try{
      const candidate=validateRootPack(await promise,data);
      if(mine!==ticket)return;
      pack=candidate;rootSelect.replaceChildren();search.value='';
      for(const r of pack.roots)opt(rootSelect,r.root.id,label(r.root.id)+' ('+r.nodes.length+'노드)');
      const first=pack.roots.find(r=>r.nodes.length);
      if(first)rootSelect.value=first.root.id;
      controls.hidden=false;fillNodes();
      status.textContent=source+' · '+pack.roots.reduce((a,r)=>a+r.nodes.length,0)+'노드 · 생산기 '+(pack.engineRevision||'미표기')+' · 미완결 데이터';
    }catch(e){if(mine===ticket)status.textContent='불러오기 실패: '+e.message+(pack?' · 이전 묶음 유지':'');}
  }
  const loadSelected=()=>load(fetch('./generated/'+sources.value,{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status+' — 아직 게시되지 않았다면 파일로 불러오세요.');return r.json();
  }),sources.value);
  const loadButton=btn(host,'선택 묶음 불러오기',loadSelected);
  const file=field(host,'생산 JSON 파일','input');file.type='file';file.accept='.json,application/json';
  // Keep loading controls before the explorer.
  host.insertBefore(loadButton,status);host.insertBefore(file.parentElement,status);
  file.onchange=()=>{if(file.files[0])load(file.files[0].text().then(JSON.parse),file.files[0].name);};
  rootSelect.onchange=()=>{search.value='';fillNodes();};search.oninput=()=>fillNodes();nodeSelect.onchange=show;
  loadSelected();
}
+e.cost+' · 생산량 '+e.quantity);
        if(e.functionsAssumed?.length)el(info,'p','미확보 기지 기능 가정: '+e.functionsAssumed.join(', '));
        if(e.fundsAssumed)el(info,'p','추가 자금 확보 가정: 
    for(const x of rootNodePath(tree,id)){
      const line=el(history,'li',stepText(x.step)+(x.conditional?' · 조건부':''));
      for(const [k,title] of [['added','완료'],['removed','제거'],['closed','폐쇄'],['reopened','재활성화']])
        if(x.trace[k].length)el(line,'div',title+': '+x.trace[k].map(name).join(' / '));
    }
    el(detail,'h3','후속 연구 분기');
    if(!n.choices.length)el(detail,'p','저장된 실행 후보가 없습니다. 전체 게임 연구 종료를 의미하지 않습니다.');
    const list=el(detail,'div');list.className='root-choices';
    for(const c of n.choices){
      const row=el(list,'div',stepText(c.step)+' · '+stateText[c.status]);
      if(c.status==='produced')btn(row,'후속 노드 보기',()=>jump(c.child));
      if(c.status==='equivalent')btn(row,'동등 상태의 별도 경로 보기',()=>jump(c.equivalentTo));
      if(c.status==='pending')el(row,'small','선택 노드 재생 후 자유 탐색에서 시도할 수 있습니다.');
    }
  }
  function jump(id){search.value='';fillNodes(id);}
  function fillNodes(preferred){
    const tree=currentTree(),q=search.value.trim().toLocaleLowerCase('ko');nodeSelect.replaceChildren();
    const hits=(tree?.nodes||[]).filter(n=>!q||[n.step.id,n.step.research,...n.trace.added].filter(Boolean).some(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q)));
    if(!hits.length)opt(nodeSelect,'','일치 노드 없음');
    for(const n of hits)opt(nodeSelect,n.id,'#'+n.id+' · '+n.depth+'단계 · '+stepText(n.step)+(n.conditional?' · 조건부':''));
    if(hits.some(n=>n.id===preferred))nodeSelect.value=String(preferred);
    show();
  }
  async function load(promise,source){
    const mine=++ticket;status.textContent='생산 묶음 불러오는 중: '+source;
    try{
      const candidate=validateRootPack(await promise,data);
      if(mine!==ticket)return;
      pack=candidate;rootSelect.replaceChildren();search.value='';
      for(const r of pack.roots)opt(rootSelect,r.root.id,label(r.root.id)+' ('+r.nodes.length+'노드)');
      const first=pack.roots.find(r=>r.nodes.length);
      if(first)rootSelect.value=first.root.id;
      controls.hidden=false;fillNodes();
      status.textContent=source+' · '+pack.roots.reduce((a,r)=>a+r.nodes.length,0)+'노드 · 생산기 '+(pack.engineRevision||'미표기')+' · 미완결 데이터';
    }catch(e){if(mine===ticket)status.textContent='불러오기 실패: '+e.message+(pack?' · 이전 묶음 유지':'');}
  }
  const loadSelected=()=>load(fetch('./generated/'+sources.value,{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status+' — 아직 게시되지 않았다면 파일로 불러오세요.');return r.json();
  }),sources.value);
  const loadButton=btn(host,'선택 묶음 불러오기',loadSelected);
  const file=field(host,'생산 JSON 파일','input');file.type='file';file.accept='.json,application/json';
  // Keep loading controls before the explorer.
  host.insertBefore(loadButton,status);host.insertBefore(file.parentElement,status);
  file.onchange=()=>{if(file.files[0])load(file.files[0].text().then(JSON.parse),file.files[0].name);};
  rootSelect.onchange=()=>{search.value='';fillNodes();};search.oninput=()=>fillNodes();nodeSelect.onchange=show;
  loadSelected();
}
+s.funds.toLocaleString('ko-KR')]:[])].join(', '):
    s.type==='campaignContext'?'시작 난이도 가정: '+s.difficulty:
    (s.type==='freeResearch'?'무료 지급: ':s.type==='eventResearch'?'이벤트 지급 가정: ':s.type==='missionResearch'?'임무 승리 가정: ':'연구 단계: ')+label(s.research||s.id||s.type)+(s.event||s.deployment?' · 출처 '+(s.event||s.deployment)+' / '+s.script:'');
  el(host,'h2','시작 연구별 생산 경로');
  el(host,'p','저장된 시간순 경로를 탐색합니다. 경로 생산과 실제 게임 인증은 다르며 미탐색 분기는 불가능 판정이 아닙니다.');
  const sources=field(host,'생산 묶음','select');
  opt(sources,'root-routes-batch-004.json','4차 일반 경로 · 288노드');
  opt(sources,'root-routes-shop-001.json','SHOP 조건부 경로 · 24노드');
  opt(sources,'root-routes-awards-001.json','이벤트 보상 조건부 경로 · 12노드');
  opt(sources,'root-routes-mission-001.json','임무 승리 조건부 경로 · 24노드');
  opt(sources,'root-routes-batch-003.json','3차 일반 경로 · 이전 체크포인트');
  const status=el(host,'p','생산 묶음 미로딩');status.setAttribute('aria-live','polite');
  const controls=el(host,'div');controls.hidden=true;
  const rootSelect=field(controls,'시작 연구','select');
  const search=field(controls,'경로 내 연구 검색','input');search.type='search';search.placeholder='연구명 또는 STR_ID';
  const nodeSelect=field(controls,'도달 노드','select');
  const stats=el(controls,'p'),detail=el(controls,'div');
  const replay=btn(controls,'선택한 노드까지 실제 재생 후 자유 탐색',()=>{
    try{
      const tree=currentTree(),id=Number(nodeSelect.value);
      if(!tree||nodeSelect.value==='')throw Error('노드를 선택하세요.');
      const next=replayRootNode(data,newSession,tree,id);
      const accepted=onReplay(next,tree,id);
      if(accepted!==false)status.textContent='출처 및 전 단계 재생 일치 · '+label(tree.root.id)+' #'+id+' (게임 인증 아님)';
    }catch(e){status.textContent='경로 재생 거부: '+e.message;}
  });
  let pack=null,ticket=0;
  const currentTree=()=>pack?.roots.find(r=>r.root.id===rootSelect.value);
  const stateText={produced:'생산됨',pending:'미탐색',equivalent:'동등 상태',rejected:'재생 거부'};
  function show(){
    detail.replaceChildren();
    const tree=currentTree(),id=nodeSelect.value===''?-1:Number(nodeSelect.value),n=tree?.nodes[id];
    replay.disabled=!n;
    if(!tree)return;
    const counts={};for(const x of tree.nodes)for(const c of x.choices)counts[c.status]=(counts[c.status]||0)+1;
    stats.textContent=label(tree.root.id)+' · '+(tree.rootStatus==='blocked-root'?'시작 조건 미충족':tree.rootStatus==='produced'?'생산됨':'미생산')+
      ' · '+tree.nodes.length+'노드 · 미탐색 '+(counts.pending||0)+' · 동등 '+(counts.equivalent||0)+' · 거부 '+(counts.rejected||0);
    if(tree.root.missing?.functions?.length)el(detail,'p','시작 필요 기지 기능: '+tree.root.missing.functions.join(', '));
    if(tree.prelude.length)el(detail,'p','시작 가정: '+tree.prelude.map(stepText).join(' / '));
    if(!n){el(detail,'p',tree.nodes.length?'검색에 해당하는 노드가 없습니다.':'아직 생산된 경로가 없습니다.');return;}
    el(detail,'h3','선택 경로 · '+n.depth+'단계 · 활성 연구 '+n.activeCount+'개'+(n.conditional?' · 조건부':'')+(n.pendingFree?' · 무료 지급 처리 대기':''));
    const history=el(detail,'ol');
    for(const x of rootNodePath(tree,id)){
      const line=el(history,'li',stepText(x.step)+(x.conditional?' · 조건부':''));
      for(const [k,title] of [['added','완료'],['removed','제거'],['closed','폐쇄'],['reopened','재활성화']])
        if(x.trace[k].length)el(line,'div',title+': '+x.trace[k].map(name).join(' / '));
    }
    el(detail,'h3','후속 연구 분기');
    if(!n.choices.length)el(detail,'p','저장된 실행 후보가 없습니다. 전체 게임 연구 종료를 의미하지 않습니다.');
    const list=el(detail,'div');list.className='root-choices';
    for(const c of n.choices){
      const row=el(list,'div',stepText(c.step)+' · '+stateText[c.status]);
      if(c.status==='produced')btn(row,'후속 노드 보기',()=>jump(c.child));
      if(c.status==='equivalent')btn(row,'동등 상태의 별도 경로 보기',()=>jump(c.equivalentTo));
      if(c.status==='pending')el(row,'small','선택 노드 재생 후 자유 탐색에서 시도할 수 있습니다.');
    }
  }
  function jump(id){search.value='';fillNodes(id);}
  function fillNodes(preferred){
    const tree=currentTree(),q=search.value.trim().toLocaleLowerCase('ko');nodeSelect.replaceChildren();
    const hits=(tree?.nodes||[]).filter(n=>!q||[n.step.id,n.step.research,...n.trace.added].filter(Boolean).some(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q)));
    if(!hits.length)opt(nodeSelect,'','일치 노드 없음');
    for(const n of hits)opt(nodeSelect,n.id,'#'+n.id+' · '+n.depth+'단계 · '+stepText(n.step)+(n.conditional?' · 조건부':''));
    if(hits.some(n=>n.id===preferred))nodeSelect.value=String(preferred);
    show();
  }
  async function load(promise,source){
    const mine=++ticket;status.textContent='생산 묶음 불러오는 중: '+source;
    try{
      const candidate=validateRootPack(await promise,data);
      if(mine!==ticket)return;
      pack=candidate;rootSelect.replaceChildren();search.value='';
      for(const r of pack.roots)opt(rootSelect,r.root.id,label(r.root.id)+' ('+r.nodes.length+'노드)');
      const first=pack.roots.find(r=>r.nodes.length);
      if(first)rootSelect.value=first.root.id;
      controls.hidden=false;fillNodes();
      status.textContent=source+' · '+pack.roots.reduce((a,r)=>a+r.nodes.length,0)+'노드 · 생산기 '+(pack.engineRevision||'미표기')+' · 미완결 데이터';
    }catch(e){if(mine===ticket)status.textContent='불러오기 실패: '+e.message+(pack?' · 이전 묶음 유지':'');}
  }
  const loadSelected=()=>load(fetch('./generated/'+sources.value,{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status+' — 아직 게시되지 않았다면 파일로 불러오세요.');return r.json();
  }),sources.value);
  const loadButton=btn(host,'선택 묶음 불러오기',loadSelected);
  const file=field(host,'생산 JSON 파일','input');file.type='file';file.accept='.json,application/json';
  // Keep loading controls before the explorer.
  host.insertBefore(loadButton,status);host.insertBefore(file.parentElement,status);
  file.onchange=()=>{if(file.files[0])load(file.files[0].text().then(JSON.parse),file.files[0].name);};
  rootSelect.onchange=()=>{search.value='';fillNodes();};search.oninput=()=>fillNodes();nodeSelect.onchange=show;
  loadSelected();
}
+e.fundsAssumed);
      }else{
        el(info,'p','외부 입수 가정 · '+(e.kind||'공급 근거 미표기')+' · 실제 획득 단계 미검증');
        if(e.sourceCount)el(info,'p','맵 공급 기록 '+e.sourceCount+'건');
        if(e.buyCost)el(info,'p','구매가 
    for(const x of rootNodePath(tree,id)){
      const line=el(history,'li',stepText(x.step)+(x.conditional?' · 조건부':''));
      for(const [k,title] of [['added','완료'],['removed','제거'],['closed','폐쇄'],['reopened','재활성화']])
        if(x.trace[k].length)el(line,'div',title+': '+x.trace[k].map(name).join(' / '));
    }
    el(detail,'h3','후속 연구 분기');
    if(!n.choices.length)el(detail,'p','저장된 실행 후보가 없습니다. 전체 게임 연구 종료를 의미하지 않습니다.');
    const list=el(detail,'div');list.className='root-choices';
    for(const c of n.choices){
      const row=el(list,'div',stepText(c.step)+' · '+stateText[c.status]);
      if(c.status==='produced')btn(row,'후속 노드 보기',()=>jump(c.child));
      if(c.status==='equivalent')btn(row,'동등 상태의 별도 경로 보기',()=>jump(c.equivalentTo));
      if(c.status==='pending')el(row,'small','선택 노드 재생 후 자유 탐색에서 시도할 수 있습니다.');
    }
  }
  function jump(id){search.value='';fillNodes(id);}
  function fillNodes(preferred){
    const tree=currentTree(),q=search.value.trim().toLocaleLowerCase('ko');nodeSelect.replaceChildren();
    const hits=(tree?.nodes||[]).filter(n=>!q||[n.step.id,n.step.research,...n.trace.added].filter(Boolean).some(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q)));
    if(!hits.length)opt(nodeSelect,'','일치 노드 없음');
    for(const n of hits)opt(nodeSelect,n.id,'#'+n.id+' · '+n.depth+'단계 · '+stepText(n.step)+(n.conditional?' · 조건부':''));
    if(hits.some(n=>n.id===preferred))nodeSelect.value=String(preferred);
    show();
  }
  async function load(promise,source){
    const mine=++ticket;status.textContent='생산 묶음 불러오는 중: '+source;
    try{
      const candidate=validateRootPack(await promise,data);
      if(mine!==ticket)return;
      pack=candidate;rootSelect.replaceChildren();search.value='';
      for(const r of pack.roots)opt(rootSelect,r.root.id,label(r.root.id)+' ('+r.nodes.length+'노드)');
      const first=pack.roots.find(r=>r.nodes.length);
      if(first)rootSelect.value=first.root.id;
      controls.hidden=false;fillNodes();
      status.textContent=source+' · '+pack.roots.reduce((a,r)=>a+r.nodes.length,0)+'노드 · 생산기 '+(pack.engineRevision||'미표기')+' · 미완결 데이터';
    }catch(e){if(mine===ticket)status.textContent='불러오기 실패: '+e.message+(pack?' · 이전 묶음 유지':'');}
  }
  const loadSelected=()=>load(fetch('./generated/'+sources.value,{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status+' — 아직 게시되지 않았다면 파일로 불러오세요.');return r.json();
  }),sources.value);
  const loadButton=btn(host,'선택 묶음 불러오기',loadSelected);
  const file=field(host,'생산 JSON 파일','input');file.type='file';file.accept='.json,application/json';
  // Keep loading controls before the explorer.
  host.insertBefore(loadButton,status);host.insertBefore(file.parentElement,status);
  file.onchange=()=>{if(file.files[0])load(file.files[0].text().then(JSON.parse),file.files[0].name);};
  rootSelect.onchange=()=>{search.value='';fillNodes();};search.oninput=()=>fillNodes();nodeSelect.onchange=show;
  loadSelected();
}
+s.funds.toLocaleString('ko-KR')]:[])].join(', '):
    s.type==='campaignContext'?'시작 난이도 가정: '+s.difficulty:
    (s.type==='freeResearch'?'무료 지급: ':s.type==='eventResearch'?'이벤트 지급 가정: ':s.type==='missionResearch'?'임무 승리 가정: ':'연구 단계: ')+label(s.research||s.id||s.type)+(s.event||s.deployment?' · 출처 '+(s.event||s.deployment)+' / '+s.script:'');
  el(host,'h2','시작 연구별 생산 경로');
  el(host,'p','저장된 시간순 경로를 탐색합니다. 경로 생산과 실제 게임 인증은 다르며 미탐색 분기는 불가능 판정이 아닙니다.');
  const sources=field(host,'생산 묶음','select');
  opt(sources,'root-routes-batch-004.json','4차 일반 경로 · 288노드');
  opt(sources,'root-routes-shop-001.json','SHOP 조건부 경로 · 24노드');
  opt(sources,'root-routes-awards-001.json','이벤트 보상 조건부 경로 · 12노드');
  opt(sources,'root-routes-mission-001.json','임무 승리 조건부 경로 · 24노드');
  opt(sources,'root-routes-batch-003.json','3차 일반 경로 · 이전 체크포인트');
  const status=el(host,'p','생산 묶음 미로딩');status.setAttribute('aria-live','polite');
  const controls=el(host,'div');controls.hidden=true;
  const rootSelect=field(controls,'시작 연구','select');
  const search=field(controls,'경로 내 연구 검색','input');search.type='search';search.placeholder='연구명 또는 STR_ID';
  const nodeSelect=field(controls,'도달 노드','select');
  const stats=el(controls,'p'),detail=el(controls,'div');
  const replay=btn(controls,'선택한 노드까지 실제 재생 후 자유 탐색',()=>{
    try{
      const tree=currentTree(),id=Number(nodeSelect.value);
      if(!tree||nodeSelect.value==='')throw Error('노드를 선택하세요.');
      const next=replayRootNode(data,newSession,tree,id);
      const accepted=onReplay(next,tree,id);
      if(accepted!==false)status.textContent='출처 및 전 단계 재생 일치 · '+label(tree.root.id)+' #'+id+' (게임 인증 아님)';
    }catch(e){status.textContent='경로 재생 거부: '+e.message;}
  });
  let pack=null,ticket=0;
  const currentTree=()=>pack?.roots.find(r=>r.root.id===rootSelect.value);
  const stateText={produced:'생산됨',pending:'미탐색',equivalent:'동등 상태',rejected:'재생 거부'};
  function show(){
    detail.replaceChildren();
    const tree=currentTree(),id=nodeSelect.value===''?-1:Number(nodeSelect.value),n=tree?.nodes[id];
    replay.disabled=!n;
    if(!tree)return;
    const counts={};for(const x of tree.nodes)for(const c of x.choices)counts[c.status]=(counts[c.status]||0)+1;
    stats.textContent=label(tree.root.id)+' · '+(tree.rootStatus==='blocked-root'?'시작 조건 미충족':tree.rootStatus==='produced'?'생산됨':'미생산')+
      ' · '+tree.nodes.length+'노드 · 미탐색 '+(counts.pending||0)+' · 동등 '+(counts.equivalent||0)+' · 거부 '+(counts.rejected||0);
    if(tree.root.missing?.functions?.length)el(detail,'p','시작 필요 기지 기능: '+tree.root.missing.functions.join(', '));
    if(tree.prelude.length)el(detail,'p','시작 가정: '+tree.prelude.map(stepText).join(' / '));
    if(!n){el(detail,'p',tree.nodes.length?'검색에 해당하는 노드가 없습니다.':'아직 생산된 경로가 없습니다.');return;}
    el(detail,'h3','선택 경로 · '+n.depth+'단계 · 활성 연구 '+n.activeCount+'개'+(n.conditional?' · 조건부':'')+(n.pendingFree?' · 무료 지급 처리 대기':''));
    const history=el(detail,'ol');
    for(const x of rootNodePath(tree,id)){
      const line=el(history,'li',stepText(x.step)+(x.conditional?' · 조건부':''));
      for(const [k,title] of [['added','완료'],['removed','제거'],['closed','폐쇄'],['reopened','재활성화']])
        if(x.trace[k].length)el(line,'div',title+': '+x.trace[k].map(name).join(' / '));
    }
    el(detail,'h3','후속 연구 분기');
    if(!n.choices.length)el(detail,'p','저장된 실행 후보가 없습니다. 전체 게임 연구 종료를 의미하지 않습니다.');
    const list=el(detail,'div');list.className='root-choices';
    for(const c of n.choices){
      const row=el(list,'div',stepText(c.step)+' · '+stateText[c.status]);
      if(c.status==='produced')btn(row,'후속 노드 보기',()=>jump(c.child));
      if(c.status==='equivalent')btn(row,'동등 상태의 별도 경로 보기',()=>jump(c.equivalentTo));
      if(c.status==='pending')el(row,'small','선택 노드 재생 후 자유 탐색에서 시도할 수 있습니다.');
    }
  }
  function jump(id){search.value='';fillNodes(id);}
  function fillNodes(preferred){
    const tree=currentTree(),q=search.value.trim().toLocaleLowerCase('ko');nodeSelect.replaceChildren();
    const hits=(tree?.nodes||[]).filter(n=>!q||[n.step.id,n.step.research,...n.trace.added].filter(Boolean).some(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q)));
    if(!hits.length)opt(nodeSelect,'','일치 노드 없음');
    for(const n of hits)opt(nodeSelect,n.id,'#'+n.id+' · '+n.depth+'단계 · '+stepText(n.step)+(n.conditional?' · 조건부':''));
    if(hits.some(n=>n.id===preferred))nodeSelect.value=String(preferred);
    show();
  }
  async function load(promise,source){
    const mine=++ticket;status.textContent='생산 묶음 불러오는 중: '+source;
    try{
      const candidate=validateRootPack(await promise,data);
      if(mine!==ticket)return;
      pack=candidate;rootSelect.replaceChildren();search.value='';
      for(const r of pack.roots)opt(rootSelect,r.root.id,label(r.root.id)+' ('+r.nodes.length+'노드)');
      const first=pack.roots.find(r=>r.nodes.length);
      if(first)rootSelect.value=first.root.id;
      controls.hidden=false;fillNodes();
      status.textContent=source+' · '+pack.roots.reduce((a,r)=>a+r.nodes.length,0)+'노드 · 생산기 '+(pack.engineRevision||'미표기')+' · 미완결 데이터';
    }catch(e){if(mine===ticket)status.textContent='불러오기 실패: '+e.message+(pack?' · 이전 묶음 유지':'');}
  }
  const loadSelected=()=>load(fetch('./generated/'+sources.value,{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status+' — 아직 게시되지 않았다면 파일로 불러오세요.');return r.json();
  }),sources.value);
  const loadButton=btn(host,'선택 묶음 불러오기',loadSelected);
  const file=field(host,'생산 JSON 파일','input');file.type='file';file.accept='.json,application/json';
  // Keep loading controls before the explorer.
  host.insertBefore(loadButton,status);host.insertBefore(file.parentElement,status);
  file.onchange=()=>{if(file.files[0])load(file.files[0].text().then(JSON.parse),file.files[0].name);};
  rootSelect.onchange=()=>{search.value='';fillNodes();};search.oninput=()=>fillNodes();nodeSelect.onchange=show;
  loadSelected();
}
+e.buyCost+' (실제 구매 미재생)');
        if(e.count)el(info,'p','지급 출처 기록 '+e.count+'건');
      }
    }
    const history=el(detail,'ol');
    for(const x of rootNodePath(tree,id)){
      const line=el(history,'li',stepText(x.step)+(x.conditional?' · 조건부':''));
      for(const [k,title] of [['added','완료'],['removed','제거'],['closed','폐쇄'],['reopened','재활성화']])
        if(x.trace[k].length)el(line,'div',title+': '+x.trace[k].map(name).join(' / '));
    }
    el(detail,'h3','후속 연구 분기');
    if(!n.choices.length)el(detail,'p','저장된 실행 후보가 없습니다. 전체 게임 연구 종료를 의미하지 않습니다.');
    const list=el(detail,'div');list.className='root-choices';
    for(const c of n.choices){
      const row=el(list,'div',stepText(c.step)+' · '+stateText[c.status]);
      if(c.status==='produced')btn(row,'후속 노드 보기',()=>jump(c.child));
      if(c.status==='equivalent')btn(row,'동등 상태의 별도 경로 보기',()=>jump(c.equivalentTo));
      if(c.status==='pending')el(row,'small','선택 노드 재생 후 자유 탐색에서 시도할 수 있습니다.');
    }
  }
  function jump(id){search.value='';fillNodes(id);}
  function fillNodes(preferred){
    const tree=currentTree(),q=search.value.trim().toLocaleLowerCase('ko');nodeSelect.replaceChildren();
    const hits=(tree?.nodes||[]).filter(n=>!q||[n.step.id,n.step.research,...n.trace.added].filter(Boolean).some(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q)));
    if(!hits.length)opt(nodeSelect,'','일치 노드 없음');
    for(const n of hits)opt(nodeSelect,n.id,'#'+n.id+' · '+n.depth+'단계 · '+stepText(n.step)+(n.conditional?' · 조건부':''));
    if(hits.some(n=>n.id===preferred))nodeSelect.value=String(preferred);
    show();
  }
  async function load(promise,source){
    const mine=++ticket;status.textContent='생산 묶음 불러오는 중: '+source;
    try{
      const candidate=validateRootPack(await promise,data);
      if(mine!==ticket)return;
      pack=candidate;rootSelect.replaceChildren();search.value='';
      for(const r of pack.roots)opt(rootSelect,r.root.id,label(r.root.id)+' ('+r.nodes.length+'노드)');
      const first=pack.roots.find(r=>r.nodes.length);
      if(first)rootSelect.value=first.root.id;
      controls.hidden=false;fillNodes();
      status.textContent=source+' · '+pack.roots.reduce((a,r)=>a+r.nodes.length,0)+'노드 · 생산기 '+(pack.engineRevision||'미표기')+' · 미완결 데이터';
    }catch(e){if(mine===ticket)status.textContent='불러오기 실패: '+e.message+(pack?' · 이전 묶음 유지':'');}
  }
  const loadSelected=()=>load(fetch('./generated/'+sources.value,{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status+' — 아직 게시되지 않았다면 파일로 불러오세요.');return r.json();
  }),sources.value);
  const loadButton=btn(host,'선택 묶음 불러오기',loadSelected);
  const file=field(host,'생산 JSON 파일','input');file.type='file';file.accept='.json,application/json';
  // Keep loading controls before the explorer.
  host.insertBefore(loadButton,status);host.insertBefore(file.parentElement,status);
  file.onchange=()=>{if(file.files[0])load(file.files[0].text().then(JSON.parse),file.files[0].name);};
  rootSelect.onchange=()=>{search.value='';fillNodes();};search.oninput=()=>fillNodes();nodeSelect.onchange=show;
  loadSelected();
}
+s.funds.toLocaleString('ko-KR')]:[])].join(', '):
    s.type==='campaignContext'?'시작 난이도 가정: '+s.difficulty:
    (s.type==='freeResearch'?'무료 지급: ':s.type==='eventResearch'?'이벤트 지급 가정: ':s.type==='missionResearch'?'임무 승리 가정: ':'연구 단계: ')+label(s.research||s.id||s.type)+(s.event||s.deployment?' · 출처 '+(s.event||s.deployment)+' / '+s.script:'');
  el(host,'h2','시작 연구별 생산 경로');
  el(host,'p','저장된 시간순 경로를 탐색합니다. 경로 생산과 실제 게임 인증은 다르며 미탐색 분기는 불가능 판정이 아닙니다.');
  const sources=field(host,'생산 묶음','select');
  opt(sources,'root-routes-batch-004.json','4차 일반 경로 · 288노드');
  opt(sources,'root-routes-shop-001.json','SHOP 조건부 경로 · 24노드');
  opt(sources,'root-routes-awards-001.json','이벤트 보상 조건부 경로 · 12노드');
  opt(sources,'root-routes-mission-001.json','임무 승리 조건부 경로 · 24노드');
  opt(sources,'root-routes-batch-003.json','3차 일반 경로 · 이전 체크포인트');
  const status=el(host,'p','생산 묶음 미로딩');status.setAttribute('aria-live','polite');
  const controls=el(host,'div');controls.hidden=true;
  const rootSelect=field(controls,'시작 연구','select');
  const search=field(controls,'경로 내 연구 검색','input');search.type='search';search.placeholder='연구명 또는 STR_ID';
  const nodeSelect=field(controls,'도달 노드','select');
  const stats=el(controls,'p'),detail=el(controls,'div');
  const replay=btn(controls,'선택한 노드까지 실제 재생 후 자유 탐색',()=>{
    try{
      const tree=currentTree(),id=Number(nodeSelect.value);
      if(!tree||nodeSelect.value==='')throw Error('노드를 선택하세요.');
      const next=replayRootNode(data,newSession,tree,id);
      const accepted=onReplay(next,tree,id);
      if(accepted!==false)status.textContent='출처 및 전 단계 재생 일치 · '+label(tree.root.id)+' #'+id+' (게임 인증 아님)';
    }catch(e){status.textContent='경로 재생 거부: '+e.message;}
  });
  let pack=null,ticket=0;
  const currentTree=()=>pack?.roots.find(r=>r.root.id===rootSelect.value);
  const stateText={produced:'생산됨',pending:'미탐색',equivalent:'동등 상태',rejected:'재생 거부'};
  function show(){
    detail.replaceChildren();
    const tree=currentTree(),id=nodeSelect.value===''?-1:Number(nodeSelect.value),n=tree?.nodes[id];
    replay.disabled=!n;
    if(!tree)return;
    const counts={};for(const x of tree.nodes)for(const c of x.choices)counts[c.status]=(counts[c.status]||0)+1;
    stats.textContent=label(tree.root.id)+' · '+(tree.rootStatus==='blocked-root'?'시작 조건 미충족':tree.rootStatus==='produced'?'생산됨':'미생산')+
      ' · '+tree.nodes.length+'노드 · 미탐색 '+(counts.pending||0)+' · 동등 '+(counts.equivalent||0)+' · 거부 '+(counts.rejected||0);
    if(tree.root.missing?.functions?.length)el(detail,'p','시작 필요 기지 기능: '+tree.root.missing.functions.join(', '));
    if(tree.prelude.length)el(detail,'p','시작 가정: '+tree.prelude.map(stepText).join(' / '));
    if(!n){el(detail,'p',tree.nodes.length?'검색에 해당하는 노드가 없습니다.':'아직 생산된 경로가 없습니다.');return;}
    el(detail,'h3','선택 경로 · '+n.depth+'단계 · 활성 연구 '+n.activeCount+'개'+(n.conditional?' · 조건부':'')+(n.pendingFree?' · 무료 지급 처리 대기':''));
    const history=el(detail,'ol');
    for(const x of rootNodePath(tree,id)){
      const line=el(history,'li',stepText(x.step)+(x.conditional?' · 조건부':''));
      for(const [k,title] of [['added','완료'],['removed','제거'],['closed','폐쇄'],['reopened','재활성화']])
        if(x.trace[k].length)el(line,'div',title+': '+x.trace[k].map(name).join(' / '));
    }
    el(detail,'h3','후속 연구 분기');
    if(!n.choices.length)el(detail,'p','저장된 실행 후보가 없습니다. 전체 게임 연구 종료를 의미하지 않습니다.');
    const list=el(detail,'div');list.className='root-choices';
    for(const c of n.choices){
      const row=el(list,'div',stepText(c.step)+' · '+stateText[c.status]);
      if(c.status==='produced')btn(row,'후속 노드 보기',()=>jump(c.child));
      if(c.status==='equivalent')btn(row,'동등 상태의 별도 경로 보기',()=>jump(c.equivalentTo));
      if(c.status==='pending')el(row,'small','선택 노드 재생 후 자유 탐색에서 시도할 수 있습니다.');
    }
  }
  function jump(id){search.value='';fillNodes(id);}
  function fillNodes(preferred){
    const tree=currentTree(),q=search.value.trim().toLocaleLowerCase('ko');nodeSelect.replaceChildren();
    const hits=(tree?.nodes||[]).filter(n=>!q||[n.step.id,n.step.research,...n.trace.added].filter(Boolean).some(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q)));
    if(!hits.length)opt(nodeSelect,'','일치 노드 없음');
    for(const n of hits)opt(nodeSelect,n.id,'#'+n.id+' · '+n.depth+'단계 · '+stepText(n.step)+(n.conditional?' · 조건부':''));
    if(hits.some(n=>n.id===preferred))nodeSelect.value=String(preferred);
    show();
  }
  async function load(promise,source){
    const mine=++ticket;status.textContent='생산 묶음 불러오는 중: '+source;
    try{
      const candidate=validateRootPack(await promise,data);
      if(mine!==ticket)return;
      pack=candidate;rootSelect.replaceChildren();search.value='';
      for(const r of pack.roots)opt(rootSelect,r.root.id,label(r.root.id)+' ('+r.nodes.length+'노드)');
      const first=pack.roots.find(r=>r.nodes.length);
      if(first)rootSelect.value=first.root.id;
      controls.hidden=false;fillNodes();
      status.textContent=source+' · '+pack.roots.reduce((a,r)=>a+r.nodes.length,0)+'노드 · 생산기 '+(pack.engineRevision||'미표기')+' · 미완결 데이터';
    }catch(e){if(mine===ticket)status.textContent='불러오기 실패: '+e.message+(pack?' · 이전 묶음 유지':'');}
  }
  const loadSelected=()=>load(fetch('./generated/'+sources.value,{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status+' — 아직 게시되지 않았다면 파일로 불러오세요.');return r.json();
  }),sources.value);
  const loadButton=btn(host,'선택 묶음 불러오기',loadSelected);
  const file=field(host,'생산 JSON 파일','input');file.type='file';file.accept='.json,application/json';
  // Keep loading controls before the explorer.
  host.insertBefore(loadButton,status);host.insertBefore(file.parentElement,status);
  file.onchange=()=>{if(file.files[0])load(file.files[0].text().then(JSON.parse),file.files[0].name);};
  rootSelect.onchange=()=>{search.value='';fillNodes();};search.oninput=()=>fillNodes();nodeSelect.onchange=show;
  loadSelected();
}
