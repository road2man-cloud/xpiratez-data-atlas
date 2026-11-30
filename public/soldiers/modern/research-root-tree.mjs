// X-Piratez v.o2: projection of the existing canonical replay, not a second engine.
export const START_ROOTS=Object.freeze(['STR_INSPECT_MACHINERY','STR_JACKSTOWN_SCOUTING','STR_RECRUIT_PEASANTS','STR_WAT_DO']);
const arr=x=>Array.isArray(x)?x:[];
const completed=e=>e?.kind==='complete'||e?.kind==='auto-zero';
export function buildResearchRootTree(history,rules={}){
 const roots=START_ROOTS.map(id=>({id,children:[],completed:0}));
 const nodes=[],independent=[],active=new Map(),latest=new Map(),pending=new Map(),support=[];
 let ordinal=0,uncertain=false;
 function gate(id){
  const rule=rules[id]||{},deps=arr(rule.dependencies),satisfied=deps.every(d=>active.has(d));
  const unlockers=[...active.values()].filter(n=>arr(rules[n.id]?.unlocks).includes(id));
  const methods=[];
  if(satisfied)methods.push({kind:'dependencies',nodes:deps.map(d=>active.get(d))});
  for(const n of unlockers)methods.push({kind:'unlock',nodes:[n]});
  return methods;
 }
 function supportFor(id){
  const rule=rules[id]||{},item=rule.needItem?(rule.neededItem||id):null,functions=arr(rule.requiresBaseFunc);
  return support.filter(s=>(item&&Object.hasOwn(s.items,item))||s.functions.some(f=>functions.includes(f))).map(s=>({action:s.action,items:Object.fromEntries(Object.entries(s.items).filter(([k])=>k===item)),functions:s.functions.filter(f=>functions.includes(f))}));
 }
 for(const [i,row] of arr(history).entries()){
  const events=arr(row.chronology),known=new Set(events.filter(completed).map(e=>e.id));
  if(row.step?.type==='externalInputs')support.push({action:i+1,items:row.step.items||{},functions:arr(row.step.functions)});
  if(arr(row.trace?.added).some(id=>!known.has(id)))uncertain=true;
  for(const [j,e] of events.entries()){
   if(e.kind==='unordered-cascade'){uncertain=true;continue;}
   if(e.kind==='source-blocked'){pending.delete(e.id);continue;}
   const waiting=e.kind==='free-pending'&&e.phase==='before-source';
   if(!waiting&&!completed(e)&&e.kind!=='repeat')continue;
   const rule=rules[e.id]||{},parents=[],methods=[];
   const add=n=>{if(n&&!parents.includes(n))parents.push(n);};
   const method=waiting?'research':e.method;
   if(method==='free'){
    // A repeat or a before-source award must reference the current lab attempt,
    // never an older completion of the same topic.
    add(pending.get(e.source)||latest.get(e.source));pending.delete(e.source);
    if(!arr(rules[e.source]?.getOneFree).includes(e.id)){
     const guards=Object.entries(rules[e.source]?.getOneFreeProtected||{}).filter(([g,ids])=>arr(ids).includes(e.id)&&active.has(g));
     if(guards.length===1)add(active.get(guards[0][0]));
     else for(const [g] of guards)methods.push({kind:'protected',nodes:[active.get(g)]});
    }
   }else if(['lookup','lab-after-free','auto-zero'].includes(method)){
    add(latest.get(e.source));
   }else if(method==='research'||e.kind==='repeat'){
    const choices=gate(e.id);
    if(choices.length===1)choices[0].nodes.forEach(add);
    else if(choices.length>1)methods.push(...choices);
   }
   const n={id:e.id,key:(i+1)+':'+(j+1),index:nodes.length,kind:waiting?'pending':e.kind,ordinal:completed(e)?++ordinal:null,action:i+1,method,source:e.source,
    parents:parents.map(x=>x.key),parentIds:parents.map(x=>x.id),methods:methods.map(m=>({kind:m.kind,keys:m.nodes.map(x=>x.key),ids:m.nodes.map(x=>x.id)})),children:[],
    support:method==='research'||method==='lab-after-free'?supportFor(e.id):[],needsItem:rule.needItem?(rule.neededItem||e.id):null,
    closed:arr(e.disables),reopened:arr(e.reenables),conditional:e.conditional===true||row.trace?.conditional===true};
   nodes.push(n);
   const root=roots.find(r=>r.id===n.id),primary=parents.length?parents.reduce((a,b)=>a.index>b.index?a:b):null;
   // OR alternatives are visual references, not a fabricated mandatory edge.
   const optional=!primary&&methods.length&&methods.every(m=>m.nodes.length)?methods.flatMap(m=>m.nodes).reduce((a,b)=>a.index>b.index?a:b):null;
   if(root&&completed(e))root.completed++;
   if(primary){n.rootId=primary.rootId;primary.children.push(n);}
   else if(root){n.rootId=root.id;root.children.push(n);}
   else if(optional){n.rootId=optional.rootId;n.visualAlternative=true;optional.children.push(n);}
   else independent.push(n);
   if(waiting){pending.set(e.id,n);continue;}
   latest.set(e.id,n);if(completed(e))active.set(e.id,n);
   for(const id of n.closed)active.delete(id);
  }
  for(const id of [...arr(row.trace?.removed),...arr(row.trace?.closed)])active.delete(id);
 }
 return {roots,nodes,independent,uncertain,completed:ordinal};
}
const make=(p,t,s)=>{const n=p.ownerDocument.createElement(t);if(s!==undefined)n.textContent=s;p.append(n);return n;};
export function renderResearchRootTree(host,history,name=x=>x,rules={},{candidates=[],onAdvance=null,startCandidates=[],onStartRoot=null}={}){
 const model=buildResearchRootTree(history,rules);host.replaceChildren();host.dataset.researchRootTree='true';
 make(host,'h3','초기 4개 연구에서 시작하는 연구경로');
 make(host,'p','게임 시작 → 초기 연구 4개. 아래 분기는 승인된 원장의 기록입니다. #번호는 완료 순서입니다. 무료 지급 대기는 완료로 세지 않습니다. 표본·이벤트 독립 출발은 별도로 표시합니다.');
 const byKey=new Map(model.nodes.map(n=>[n.key,n])),label=n=>(n.kind==='pending'?'무료 지급 대기 (완료 전)':n.ordinal===null?'반복':'#'+n.ordinal)+' '+name(n.id);
 const cards=make(host,'div');cards.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;margin-block:12px';
 const branches=make(host,'div');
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
   const missing=candidate.missing||{},items=missing.items||{},functions=arr(missing.functions);
   if(Object.keys(items).length||functions.length){const p=make(slot,'small','필요 조건: '+[...Object.keys(items).map(name),...functions].join(' / '));if(!Object.keys(items).length){const b=make(slot,'button','기지 기능 확보 가정 추가');b.type='button';b.onclick=()=>onAdvance({type:'externalInputs',items:{},functions,assumption:true,reason:'초기 연구 필요 기지 기능 확보 가정: '+root.id});}}
   else{const b=make(slot,'button','이 연구 진행');b.type='button';b.onclick=()=>onAdvance(candidate.step);}
  }
 }
 function draw(parent,children,depth){
  const ul=make(parent,'ul');ul.style.cssText='margin-block:6px;padding-inline-start:'+(depth<5?'18px':'4px')+';border-inline-start:1px solid currentColor;overflow-wrap:anywhere';
  for(const n of children){
   const li=make(ul,'li');li.dataset.researchId=n.id;li.dataset.completionKey=n.key;
   make(li,'strong',label(n));make(li,'small',' · '+n.id+' · 행동 #'+n.action+(n.conditional?' · 조건부':''));
   if(n.parents.length>1)make(li,'p','합류 선행: '+n.parents.map(k=>label(byKey.get(k))).join(' + '));
   if(n.methods.length)make(li,'p',(n.visualAlternative?'점선 의미: 가능한 연결 중 표시 위치만 선택 · ':'')+'해금 경로 대안 (OR): '+n.methods.map(m=>m.kind==='dependencies'?(m.keys.length?'선행 모두 충족: '+m.keys.map(k=>label(byKey.get(k))).join(' + '):'선행 연구 없음'): (m.kind==='protected'?'보호 조건: ':'직접 해금: ')+m.keys.map(k=>label(byKey.get(k))).join(' + ')).join(' / '));
   if(n.kind==='pending')make(li,'p','연구 완료 플래그를 기록하기 전 무료 지급을 먼저 처리해야 합니다.');
   if(n.source)make(li,'p','기록 원천: '+name(n.source));
   if(n.needsItem&&(n.method==='research'||n.method==='lab-after-free'))make(li,'p','필요 실물 표본: '+name(n.needsItem));
   for(const s of n.support)make(li,'p','앞선 외부 확보 가정 · 행동 #'+s.action+': '+[...Object.entries(s.items).map(([id,count])=>name(id)+' ×'+count),...s.functions].join(' / ')+' (실제 입수 근거 아님)');
   if(n.closed.length)make(li,'p','폐쇄: '+n.closed.map(name).join(' / '));
   if(n.reopened.length)make(li,'p','재활성화: '+n.reopened.map(name).join(' / '));
   if(n.children.length)draw(li,n.children,depth+1);
  }
 }
 if(model.independent.length){const g=make(host,'details');g.open=true;make(g,'summary','초기 연구 외의 출발 조건 · 표본 / 이벤트 / 미확정');make(g,'p','선행 연구 없이 표본이나 이벤트로 시작하는 경로도 있습니다. 실제 입수·이벤트 발생을 증명하지 않은 경로를 초기 4개 연구에 강제로 연결하지 않습니다.');draw(g,model.independent,0);}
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
  const children=arr(n.choices).filter(c=>c.status==='produced'&&tree.nodes[c.child]?.parent===id);
  const remaining=arr(n.choices).filter(c=>c.status!=='produced');
  if(children.length){const d=make(li,'details');d.open=id===0||id===selected||containsSelected(id);make(d,'summary','재생 생산 분기 '+children.length+'개');const ul=make(d,'ul');for(const c of children)draw(ul,c.child);}
  if(remaining.length){const d=make(li,'details');make(d,'summary','미탐색·동등·거부 후보 '+remaining.length+'개');const ul=make(d,'ul');for(const c of remaining){const item=make(ul,'li',name(c.step?.research||c.step?.id||c.step?.type||'?')+' · '+({pending:'미탐색',equivalent:'동등 상태',rejected:'거부'}[c.status]||c.status));if(c.status==='pending'&&onPending&&!isHeld(id)){const b=make(item,'button','이 분기 순방향 재생');b.type='button';b.onclick=()=>onPending(id,c);}}}
 }
 function containsSelected(id){for(let n=tree.nodes[selected];n&&n.parent!==null;n=tree.nodes[n.parent])if(n.parent===id)return true;return false;}
 const ul=make(host,'ul');draw(ul,0);
}
