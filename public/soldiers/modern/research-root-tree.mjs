// X-Piratez v.o2: projection of the existing canonical replay, not a second engine.
export const START_ROOTS=Object.freeze(['STR_INSPECT_MACHINERY','STR_JACKSTOWN_SCOUTING','STR_RECRUIT_PEASANTS','STR_WAT_DO']);
const arr=x=>Array.isArray(x)?x:[];
const completed=e=>e?.kind==='complete'||e?.kind==='auto-zero';
export function buildResearchRootTree(history,rules={}){
 const roots=START_ROOTS.map(id=>({id,children:[],completed:0}));
 // Discovery flags and disabled status are separate in OXCE. A topic
 // already queued can be discovered after it was disabled.
 const nodes=[],independent=[],discovered=new Map(),active=new Map(),disabled=new Set(),latest=new Map(),pending=new Map(),support=[];
 let ordinal=0,uncertain=false;
 function gate(id,snapshot,evidence){
  const rule=rules[id]||{},deps=arr(evidence?.dependencies||rule.dependencies),req=arr(evidence?.requires||rule.requires);
  const depOK=evidence?.dependenciesMet??deps.every(d=>snapshot.has(d));
  const sources=evidence?arr(evidence.unlockSources):[...snapshot.keys()].filter(src=>arr(rules[src]?.unlocks).includes(id));
  const methods=[];
  if(depOK)methods.push({kind:'dependencies',ids:deps});
  for(const src of sources)methods.push({kind:'unlock',ids:[src]});
  if(evidence?.externalUnlock)methods.push({kind:'external-unlock',ids:[]});
  return {methods,req};
 }
 function supportFor(id){
  const rule=rules[id]||{},item=rule.needItem?(rule.neededItem||id):null,functions=arr(rule.requiresBaseFunc);
  return support.filter(s=>(item&&Object.hasOwn(s.items,item))||s.functions.some(f=>functions.includes(f))).map(s=>({action:s.action,items:Object.fromEntries(Object.entries(s.items).filter(([k])=>k===item)),functions:s.functions.filter(f=>functions.includes(f))}));
 }
 function close(id){disabled.add(id);discovered.delete(id);active.delete(id);}
 function reopen(id){disabled.delete(id);if(discovered.has(id))active.set(id,discovered.get(id));}
 for(const [i,row] of arr(history).entries()){
  const events=arr(row.chronology),known=new Set(events.filter(completed).map(e=>e.id));
  const triggerIds=new Set(events.filter(e=>e.method==='auto-zero').map(e=>e.source)),snapshots=new Map();
  if(row.step?.type==='externalInputs')support.push({action:i+1,items:row.step.items||{},functions:arr(row.step.functions)});
  if(arr(row.trace?.added).some(id=>!known.has(id)))uncertain=true;
  for(const [j,e] of events.entries()){
   if(e.kind==='unordered-cascade'){uncertain=true;continue;}
   const waiting=e.kind==='free-pending'&&e.phase==='before-source',blocked=e.kind==='source-blocked';
   if(!waiting&&!blocked&&!completed(e)&&e.kind!=='repeat')continue;
   const rule=rules[e.id]||{},parents=[],methods=[],missingIds=new Set();
   const add=n=>{if(n&&!parents.includes(n))parents.push(n);};
   const resolve=(id,snapshot)=>{const n=snapshot.get(id);if(!n)missingIds.add(id);return n;};
   const method=waiting?'research':blocked?'source-blocked':e.method;
   let trigger=null,gateKnown=true;
   function addGate(snapshot,evidence){
    const g=gate(e.id,snapshot,evidence);
    for(const id of g.req)add(resolve(id,snapshot));
    if(g.methods.length===1)for(const id of g.methods[0].ids)add(resolve(id,snapshot));
    else if(g.methods.length>1)for(const opt of g.methods)methods.push({kind:opt.kind,ids:opt.ids,nodes:opt.ids.map(id=>resolve(id,snapshot)).filter(Boolean)});
    if(!g.methods.length)gateKnown=false;
   }
   if(method==='free'){
    trigger=pending.get(e.source)||latest.get(e.source)||null;
    if(!trigger)gateKnown=false;
    const award=e.eligibility?.kind==='free'&&e.eligibility.provenanceKnown?e.eligibility:null;
    if(award){
     // Direct and protected tickets are alternatives, never cumulative
     // requirements. For sequential draws the selected first ticket is known.
     const guards=arr(award.guards);
     if(!award.direct&&guards.length===1)add(resolve(guards[0],discovered));
     else if(guards.length){
      if(award.direct)methods.push({kind:'direct-free',ids:[],nodes:[]});
      for(const g of guards)methods.push({kind:'protected',ids:[g],nodes:[resolve(g,discovered)].filter(Boolean)});
     }
    }else if(!arr(rules[e.source]?.getOneFree).includes(e.id)){
     const guards=Object.entries(rules[e.source]?.getOneFreeProtected||{}).filter(([g,ids])=>arr(ids).includes(e.id)&&discovered.has(g));
     if(guards.length===1)add(discovered.get(guards[0][0]));
     else if(guards.length>1)for(const [g] of guards)methods.push({kind:'protected',ids:[g],nodes:[discovered.get(g)]});
     else gateKnown=false;
    }
   }else if(method==='auto-zero'){
    trigger=latest.get(e.source)||null;
    const registered=trigger&&snapshots.get(trigger.key);
    if(registered)addGate(registered,e.eligibility);
    else gateKnown=false;
    // The trigger is the queue-registration cause, not proof of a required
    // dependency or of a direct unlock. Preserve the captured gate separately.
   }else if(method==='lab-after-free'||method==='source-blocked'){
    trigger=latest.get(e.source)||null;
    const attempt=pending.get(e.id);if(attempt)add(attempt);else gateKnown=false;
    pending.delete(e.id);
   }else if(method==='lookup'){
    trigger=latest.get(e.source)||null;if(!trigger)gateKnown=false;
   }else if(method==='event'||method==='mission'){
    if(e.eligibility)for(const id of arr(e.eligibility.positive))add(resolve(id,active));
    else gateKnown=false;
   }else if(method==='research'){
    addGate(discovered,e.eligibility);
   }
   const n={id:e.id,key:(i+1)+':'+(j+1),index:nodes.length,kind:waiting?'pending':blocked?'source-blocked':e.kind,ordinal:completed(e)?++ordinal:null,action:i+1,method,source:e.source,
    parents:parents.map(x=>x.key),parentIds:parents.map(x=>x.id),triggerKey:trigger?.key||null,gateKnown,missingIds:[...missingIds],eligibility:e.eligibility||null,
    methods:methods.map(m=>({kind:m.kind,keys:m.nodes.map(x=>x.key),ids:m.ids})),children:[],
    support:method==='research'||method==='lab-after-free'?supportFor(e.id):[],needsItem:rule.needItem?(rule.neededItem||e.id):null,
    closed:arr(e.disables),reopened:arr(e.reenables),disabledWhenPopped:e.disabledWhenPopped===true,conditional:e.conditional===true||row.trace?.conditional===true};
   nodes.push(n);
   const root=roots.find(r=>r.id===n.id),primary=trigger||(parents.length?parents.reduce((a,b)=>a.index>b.index?a:b):null);
   const optional=!primary&&methods.length&&methods.every(m=>m.nodes.length)?methods.flatMap(m=>m.nodes).reduce((a,b)=>a.index>b.index?a:b):null;
   if(root&&completed(e))root.completed++;
   if(primary){n.rootId=primary.rootId;primary.children.push(n);}
   else if(root){n.rootId=root.id;root.children.push(n);}
   else if(optional){n.rootId=optional.rootId;n.visualAlternative=true;optional.children.push(n);}
   else independent.push(n);
   if(waiting){pending.set(e.id,n);continue;}
   latest.set(e.id,n);
   if(completed(e)){
    discovered.set(e.id,n);
    if(n.disabledWhenPopped)disabled.add(e.id);
    if(!disabled.has(e.id))active.set(e.id,n);
   }
   for(const id of n.closed)close(id);
   for(const id of n.reopened)reopen(id);
   if(triggerIds.has(e.id))snapshots.set(n.key,new Map(discovered));
  }
  for(const id of arr(row.trace?.removed)){discovered.delete(id);active.delete(id);}
  // A disabled topic can still have a discovery flag after its queued turn.
  for(const id of arr(row.trace?.closed)){disabled.add(id);active.delete(id);}
  for(const id of arr(row.trace?.reopened))reopen(id);
 }
 return {roots,nodes,independent,uncertain,completed:ordinal,active,discovered,disabled,pending,latest};
}
const make=(p,t,s)=>{const n=p.ownerDocument.createElement(t);if(s!==undefined)n.textContent=s;p.append(n);return n;};
export function renderResearchRootTree(host,history,name=x=>x,rules={},{candidates=[],visibleCandidates=candidates,onAdvance=null,startCandidates=[],onStartRoot=null,activeResearch=null,discoveredResearch=null,newlyOpened=new Set(),researchHref=null}={}){
 const model=buildResearchRootTree(history,rules);host.replaceChildren();host.dataset.researchRootTree='true';
 make(host,'h3','초기 4개 연구에서 시작하는 연구경로');
 make(host,'p','게임 시작 → 초기 연구 4개. 아래 분기는 승인된 원장의 기록입니다. #번호는 완료 순서입니다. 무료 지급 대기는 완료로 세지 않습니다. 표본·이벤트 독립 출발은 별도로 표시합니다.');
 const byKey=new Map(model.nodes.map(n=>[n.key,n])),label=n=>(n.kind==='pending'?'무료 지급 대기 (완료 전)':n.kind==='source-blocked'?'원천 완료 거부':n.ordinal===null?'재처리 (신규 발견 없음)':'#'+n.ordinal)+' '+name(n.id);
 const cards=make(host,'div');cards.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;margin-block:12px';
 const branches=make(host,'div'),nodeHosts=new Map(),rootButtons=new Set();
 for(const root of model.roots){
  const slot=make(cards,'div');slot.style.cssText='display:grid;gap:4px;align-content:start';
  const card=make(slot,'button',name(root.id)+' · '+(root.completed?'완료 기록 있음':'이 경로 미완료'));card.type='button';card.dataset.initialResearch=root.id;
  card.style.cssText='white-space:normal;text-align:left;overflow-wrap:anywhere;padding:10px';
  const group=make(branches,'details');group.open=root.completed>0||root.children.length>0;group.dataset.rootBranch=root.id;
  make(group,'summary',name(root.id)+' · '+root.id);
  if(!rules[root.id])make(group,'p','연구 규칙 미확인');
  const functions=arr(rules[root.id]?.requiresBaseFunc);if(functions.length)make(group,'p','필요 기지 기능: '+functions.join(' / '));
  if(!root.children.length)make(group,'p',root.completed?'완료 기록은 다른 분기의 합류 위치에 표시됩니다.':'현재 경로에서는 완료되지 않았습니다.');else draw(group,root.children,0);
  card.onclick=()=>{group.open=true;group.scrollIntoView?.({block:'nearest'});};
  if(onStartRoot){
   const start=startCandidates.find(c=>c.id===root.id&&c.kind==='lab');
   const missing=start?.missing||{},items=Object.keys(missing.items||{}),functions=arr(missing.functions);
   const assumptions=[...items.map(name),...functions];
   const b=make(slot,'button',!start?'독립 시작 미해결':assumptions.length?'독립 시작 · '+assumptions.join(' / ')+' 확보 가정':'독립 분기 시작');
   b.type='button';b.disabled=!start;b.dataset.startIndependentRoot=root.id;
   if(start)b.onclick=()=>onStartRoot(root.id);
  }
  const candidate=candidates.find(c=>c.id===root.id&&c.kind==='lab');
  if(candidate&&onAdvance){
   rootButtons.add(candidate);
   const missing=candidate.missing||{},items=missing.items||{},functions=arr(missing.functions);
   if(Object.keys(items).length||functions.length){const p=make(slot,'small','필요 조건: '+[...Object.keys(items).map(name),...functions].join(' / '));if(!Object.keys(items).length){const b=make(slot,'button','기지 기능 확보 가정 추가');b.type='button';b.onclick=()=>onAdvance({type:'externalInputs',items:{},functions,assumption:true,reason:'초기 연구 필요 기지 기능 확보 가정: '+root.id});}}
   else{const b=make(slot,'button','이 연구 진행');b.type='button';b.onclick=()=>onAdvance(candidate.step);}
  }
 }
 function draw(parent,children,depth){
  const ul=make(parent,'ul');ul.style.cssText='margin-block:6px;padding-inline-start:'+(depth<5?'18px':'4px')+';border-inline-start:1px solid currentColor;overflow-wrap:anywhere';
  for(const n of children){
   const li=make(ul,'li');li.dataset.researchId=n.id;li.dataset.completionKey=n.key;nodeHosts.set(n.key,li);
   make(li,'strong',label(n));make(li,'small',' · '+n.id+' · 행동 #'+n.action+(n.conditional?' · 조건부':''));
   if(n.parents.length)make(li,'p',(n.method==='lab-after-free'||n.method==='source-blocked'?'이전 연구 실행: ':'필수 연구 조건 (AND): ')+n.parents.map(k=>label(byKey.get(k))).join(' + '));
   if(n.methods.length)make(li,'p',(n.visualAlternative?'표시 위치는 가능한 연결 중 하나 · ':'')+'해금 경로 대안 (OR): '+n.methods.map(m=>(m.kind==='dependencies'?(m.ids.length?'선행 모두 충족: ':'선행 연구 없음'):m.kind==='protected'?'보호 조건: ':m.kind==='direct-free'?'일반 무료 지급 (보호 조건 없음)':m.kind==='external-unlock'?'외부 해금 가정':'직접 해금: ')+m.ids.map(id=>name(id)).join(' + ')).join(' / '));
   if(n.triggerKey)make(li,'p',(n.method==='auto-zero'?'자동 큐 등록을 발생시킨 처리 (필수 선행과 별개): ':'직접 처리 원천: ')+label(byKey.get(n.triggerKey)));
   if(!n.gateKnown||n.missingIds.length)make(li,'p','일부 연결 근거 미확정'+(n.missingIds.length?' · '+n.missingIds.map(name).join(' / '):''));
   if(n.disabledWhenPopped)make(li,'p','큐 등록 후 폐쇄되었으나 처리됨. 사용 가능한 연구와 구별됩니다.');
   if(arr(n.eligibility?.negative).length)make(li,'p','발생 시 미완료·폐쇄 조건: '+n.eligibility.negative.map(name).join(' / '));
   if(n.kind==='pending')make(li,'p','연구 완료 플래그를 기록하기 전 무료 지급을 먼저 처리해야 합니다.');
   if(n.eligibility?.kind==='free')make(li,'p',n.eligibility.sequential?'순차 지급 · 첫 번째 유효 보상':'지급 추첨권 '+n.eligibility.ticketCount+'/'+n.eligibility.totalTickets+' · '+(100*n.eligibility.probability).toFixed(1)+'% (해당 추첨 시점)');
   if(n.source&&!n.triggerKey)make(li,'p','기록 원천: '+name(n.source));
   if(n.needsItem&&(n.method==='research'||n.method==='lab-after-free'))make(li,'p','필요 실물 표본: '+name(n.needsItem));
   for(const s of n.support)make(li,'p','앞선 외부 확보 가정 · 행동 #'+s.action+': '+[...Object.entries(s.items).map(([id,count])=>name(id)+' ×'+count),...s.functions].join(' / ')+' (실제 입수 근거 아님)');
   if(n.closed.length)make(li,'p','폐쇄: '+n.closed.map(name).join(' / '));
   if(n.reopened.length)make(li,'p','재활성화: '+n.reopened.map(name).join(' / '));
   if(n.children.length)draw(li,n.children,depth+1);
  }
 }
 if(model.independent.length){const g=make(host,'details');g.open=true;make(g,'summary','초기 연구 외의 출발 조건 · 표본 / 이벤트 / 미확정');make(g,'p','선행 연구 없이 표본이나 이벤트로 시작하는 경로도 있습니다. 실제 입수·이벤트 발생을 증명하지 않은 경로를 초기 4개 연구에 강제로 연결하지 않습니다.');draw(g,model.independent,0);}
 // Candidate placement is a projection of the live session, not a second engine.
 if(onAdvance){
  const groups=new Map(),activeIds=activeResearch||new Set(model.active.keys()),discoveredIds=discoveredResearch||new Set(model.discovered.keys());
  const kindLabel={lab:'연구실 후보',repeat:'반복 연구 후보',free:'무료 지급 후보',event:'이벤트 지급 가정',mission:'임무 승리 지급 가정'};
  function place(c){
   if(c.kind==='free'){
    const n=model.pending.get(c.source)||model.latest.get(c.source);
    const a=c.eligibility;
    const conditions=a?.provenanceKnown?[...(a.direct?['일반 지급']:[]),...arr(a.guards).map(id=>'보호 조건: '+name(id))]:[];
    return {anchor:n||null,explain:['지급 원천: '+name(c.source),a?(a.sequential?'순차 지급 · 첫 유효 보상':'추첨권 '+a.ticketCount+'/'+a.totalTickets+' · '+(100*a.probability).toFixed(1)+'%'):'',conditions.join(' / ')].filter(Boolean).join(' · '),missing:!n,alternative:conditions.length>1};
   }
   if(c.kind==='lab'||c.kind==='repeat'){
    const deps=arr(c.dependencies),unlocks=arr(c.sources),depOK=c.eligibility?.dependenciesMet??deps.every(id=>discoveredIds.has(id));
    const options=[...(depOK?[{ids:deps,text:deps.length?'선행 모두 충족: '+deps.map(name).join(' + '):'연구 선행 조건 없음'}]:[]),...unlocks.map(id=>({ids:[id],text:'직접 해금: '+name(id)}))];
    const viable=options.filter(o=>o.ids.length&&o.ids.every(id=>model.discovered.has(id)));
    const anchor=options.some(o=>!o.ids.length)?null:viable.flatMap(o=>o.ids.map(id=>model.discovered.get(id))).sort((a,b)=>b.index-a.index)[0]||null;
    return {anchor,explain:options.map(o=>o.text).join(' / '),missing:!anchor&&options.some(o=>o.ids.length)&&!options.some(o=>!o.ids.length),alternative:options.length>1};
   }
   const required=arr(c.eligibility?.positive),eligible=required.filter(id=>activeIds.has(id)&&model.active.has(id));
   const anchor=eligible.length===required.length?eligible.map(id=>model.active.get(id)).sort((a,b)=>b.index-a.index)[0]||null:null;
   return {anchor,explain:[c.source?'조건부 지급 출처: '+name(c.source):'',required.length?'필수 연구 (AND): '+required.map(name).join(' + '):'',arr(c.eligibility?.negative).length?'미완료·폐쇄 조건: '+c.eligibility.negative.map(name).join(' / '):''].filter(Boolean).join(' · '),missing:eligible.length!==required.length};
  }
  for(const c of arr(visibleCandidates)){
   // Starting research buttons are displayed on the four root cards.
   if(rootButtons.has(c))continue;
   const p=place(c),parent=p.anchor&&nodeHosts.get(p.anchor.key),key=parent?p.anchor.key:'independent';
   if(!groups.has(key))groups.set(key,{parent,rows:[]});
   groups.get(key).rows.push({c,p});
  }
  for(const {parent,rows} of groups.values()){
   const section=make(parent||host,'details');section.open=true;section.dataset.liveResearchFrontier='true';
   section.style.cssText='margin:8px 0;padding:8px;border:1px dashed #84909d;border-radius:6px;overflow-wrap:anywhere';
   make(section,'summary',(parent?'현재 이어서 진행할 수 있는 분기':'독립 출발 / 별도 조건의 현재 후보')+' '+rows.length+'개');
   for(const {c,p} of rows){
    const card=make(section,'div');card.dataset.candidateResearch=c.id;card.style.cssText='margin:6px 0;padding:6px 0;border-top:1px solid #777';
    make(card,'strong',(newlyOpened.has(JSON.stringify(c.step))?'새 해금 · ':'')+name(c.id)+' · '+(kindLabel[c.kind]||c.kind));
    make(card,'small',' · '+c.id+(c.conditional?' · 조건부':''));
    if(p.explain)make(card,'p',(p.alternative?'선택 가능한 해금 방법 (OR) · ':'')+p.explain);
    if(p.missing)make(card,'p','현재 조건은 충족하나 완료 기록 연결은 미확정입니다.');
    if(arr(c.conditions).length)make(card,'p','추가 조건: '+c.conditions.join(' / '));
    const missing=c.missing||{},items=missing.items||{},functions=arr(missing.functions);
    if(Object.keys(items).length||functions.length){
     make(card,'p','미확보 조건: '+[...Object.entries(items).map(([id,count])=>name(id)+' ×'+count),...functions].join(' / '));
     const b=make(card,'button','필요 표본·기지 기능 확보 가정 추가');b.type='button';
     b.onclick=()=>onAdvance({type:'externalInputs',items,functions,assumption:true,reason:'연구 표본·기지 기능 확보 가정: '+c.id});
    }else{
     const b=make(card,'button',c.kind==='free'?'이 무료 지급 결과로 진행':c.conditional?'조건부 단계 재생':'이 연구 진행');b.type='button';b.onclick=()=>onAdvance(c.step);
    }
    if(researchHref){const link=make(card,'a',' · 연구 원본 보기');link.href=researchHref(c.id);}
   }
  }
 }
 if(model.uncertain)make(host,'p','일부 완료 기록의 순서 미확정: 행동 원장을 확인하세요.');
 return model;
}
export function renderProducedRootChoices(host,pack,rootId,selected,onSelect,name=x=>x,{isHeld=()=>false,showHeld=false,onPending=null}={}){
 host.replaceChildren();host.dataset.producedRootTree='true';
 const tree=pack?.roots?.find(r=>r.root.id===rootId);
 if(!tree?.nodes?.length){make(host,'p','선택한 시작 연구의 생산 노드 없음 (미생산 또는 시작 조건 미충족).');return;}
 const nodeLabel=n=>name(n.step.research||n.step.id||n.step.item||n.step.event||n.step.type);
 function draw(p,id){
  const n=tree.nodes[id];if(!n||(!showHeld&&isHeld(id)))return;
  const li=make(p,'li');li.dataset.rootNode=String(id);
  const b=make(li,'button','#'+id+' '+nodeLabel(n)+(isHeld(id)?' · 지리 미해결':n.conditional?' · 조건부':''));b.type='button';b.onclick=()=>onSelect(id);if(id===selected)b.setAttribute('aria-current','true');
  const linked=c=>(c.status==='produced'||tree.rootStatus==='candidate'&&c.status==='candidate')&&tree.nodes[c.child]?.parent===id;
  const children=arr(n.choices).filter(linked);
  const remaining=arr(n.choices).filter(c=>!linked(c));
  if(children.length){const d=make(li,'details');d.open=id===0||id===selected||containsSelected(id);make(d,'summary',(tree.rootStatus==='candidate'?'수동 후보 분기 ':'재생 생산 분기 ')+children.length+'개');const ul=make(d,'ul');for(const c of children)draw(ul,c.child);}
  if(remaining.length){const d=make(li,'details');make(d,'summary','미탐색·동등·거부 후보 '+remaining.length+'개');const ul=make(d,'ul');for(const c of remaining){const item=make(ul,'li',name(c.step?.research||c.step?.id||c.step?.type||'?')+' · '+({pending:'미탐색',equivalent:'동등 상태',rejected:'거부'}[c.status]||c.status));if(c.status==='pending'&&onPending&&!isHeld(id)){const b=make(item,'button','이 분기 순방향 재생');b.type='button';b.onclick=()=>onPending(id,c);}}}
 }
 function containsSelected(id){for(let n=tree.nodes[selected];n&&n.parent!==null;n=tree.nodes[n.parent])if(n.parent===id)return true;return false;}
 const ul=make(host,'ul');draw(ul,0);
}
