// X-Piratez v.o2: projection of the existing canonical replay, not a second engine.
export const START_ROOTS=Object.freeze(['STR_INSPECT_MACHINERY','STR_JACKSTOWN_SCOUTING','STR_RECRUIT_PEASANTS','STR_WAT_DO']);
const arr=x=>Array.isArray(x)?x:[];
const completed=e=>e?.kind==='complete'||e?.kind==='auto-zero';
export function buildResearchRootTree(history,rules={}){
 const roots=START_ROOTS.map(id=>({id,children:[],completed:0}));
 const nodes=[],independent=[],active=new Map(),latest=new Map(),pending=new Map();
 let ordinal=0,uncertain=false;
 for(const [i,row] of arr(history).entries()){
  const events=arr(row.chronology),known=new Set(events.filter(completed).map(e=>e.id));
  if(arr(row.trace?.added).some(id=>!known.has(id)))uncertain=true;
  for(const [j,e] of events.entries()){
   if(e.kind==='unordered-cascade'){uncertain=true;continue;}
   if(e.kind==='free-pending'){pending.set(e.id,i+1);continue;}
   if(!completed(e)&&e.kind!=='repeat')continue;
   const rule=rules[e.id]||{},parents=[],alternatives=[];
   const add=n=>{if(n&&!parents.includes(n))parents.push(n);};
   const method=e.method;
   if(['free','lookup','lab-after-free','auto-zero'].includes(method)){
    add(latest.get(e.source));
    if(method==='free'&&!arr(rules[e.source]?.getOneFree).includes(e.id)){
     const guards=Object.entries(rules[e.source]?.getOneFreeProtected||{}).filter(([g,ids])=>arr(ids).includes(e.id)&&active.has(g));
     if(guards.length===1)add(active.get(guards[0][0]));else alternatives.push(...guards.map(([g])=>g));
    }
   }else if(method==='research'||e.kind==='repeat'){
    const deps=arr(rule.dependencies),satisfied=deps.every(id=>active.has(id));
    const unlockers=[...active.values()].filter(n=>arr(rules[n.id]?.unlocks).includes(e.id));
    if(satisfied&&!unlockers.length)deps.forEach(id=>add(active.get(id)));
    else if(!satisfied&&unlockers.length===1)add(unlockers[0]);
    else if(unlockers.length)alternatives.push(...unlockers.map(n=>n.id),...(satisfied?deps:[]));
   }
   const n={id:e.id,key:(i+1)+':'+(j+1),index:nodes.length,ordinal:completed(e)?++ordinal:null,action:i+1,method,source:e.source,
    parents:parents.map(x=>x.key),parentIds:parents.map(x=>x.id),alternatives:[...new Set(alternatives)],children:[],
    closed:arr(e.disables),reopened:arr(e.reenables),conditional:e.conditional===true||row.trace?.conditional===true,
    pendingSource:method==='free'&&!latest.has(e.source)?pending.get(e.source)||null:null};
   nodes.push(n);
   const root=roots.find(r=>r.id===n.id),primary=parents.length?parents.reduce((a,b)=>a.index>b.index?a:b):null;
   const pendingRoot=n.pendingSource?roots.find(r=>r.id===n.source):null;
   if(root&&root.completed===0&&completed(e)){
    root.completed++;n.rootId=root.id;
    if(primary?.rootId===root.id)primary.children.push(n);else root.children.push(n);
   }else if(primary){n.rootId=primary.rootId;primary.children.push(n);}
   else if(pendingRoot){n.rootId=pendingRoot.id;pendingRoot.children.push(n);}
   else independent.push(n);
   latest.set(e.id,n);if(completed(e))active.set(e.id,n);
   for(const id of n.closed)active.delete(id);
  }
  for(const id of [...arr(row.trace?.removed),...arr(row.trace?.closed)])active.delete(id);
 }
 return {roots,nodes,independent,uncertain,completed:ordinal};
}
const make=(p,t,s)=>{const n=p.ownerDocument.createElement(t);if(s!==undefined)n.textContent=s;p.append(n);return n;};
export function renderResearchRootTree(host,history,name=x=>x,rules={}){
 const model=buildResearchRootTree(history,rules);host.replaceChildren();host.dataset.researchRootTree='true';
 make(host,'h3','초기 4개 연구에서 시작하는 연구경로');
 make(host,'p','승인된 원장의 완료 기록입니다. #번호는 완료 순서이며 분기 사이의 독립 실행 순서는 원장을 참조하세요.');
 const byKey=new Map(model.nodes.map(n=>[n.key,n])),label=n=>(n.ordinal===null?'반복':'#'+n.ordinal)+' '+name(n.id);
 const cards=make(host,'div');cards.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;margin-block:12px';
 const branches=make(host,'div');
 for(const root of model.roots){
  const card=make(cards,'button',name(root.id)+' · '+(root.completed?'완료 기록 있음':'이 경로 미완료'));card.type='button';card.dataset.initialResearch=root.id;
  card.style.cssText='white-space:normal;text-align:left;overflow-wrap:anywhere;padding:10px';
  const group=make(branches,'details');group.open=root.completed>0||root.children.length>0;group.dataset.rootBranch=root.id;
  make(group,'summary',name(root.id)+' · '+root.id);
  if(!rules[root.id])make(group,'p','연구 규칙 미확인');
  const functions=arr(rules[root.id]?.requiresBaseFunc);if(functions.length)make(group,'p','필요 기지 기능: '+functions.join(' / '));
  if(!root.children.length)make(group,'p','현재 경로에서는 완료되지 않았습니다.');else draw(group,root.children,0);
  card.onclick=()=>{group.open=true;group.scrollIntoView?.({block:'nearest'});};
 }
 function draw(parent,children,depth){
  const ul=make(parent,'ul');ul.style.cssText='margin-block:6px;padding-inline-start:'+(depth<5?'18px':'4px')+';border-inline-start:1px solid currentColor;overflow-wrap:anywhere';
  for(const n of children){
   const li=make(ul,'li');li.dataset.researchId=n.id;li.dataset.completionKey=n.key;
   make(li,'strong',label(n));make(li,'small',' · '+n.id+' · 행동 #'+n.action+(n.conditional?' · 조건부':''));
   if(n.parents.length>1)make(li,'p','합류 선행: '+n.parents.map(k=>label(byKey.get(k))).join(' + '));
   if(n.alternatives.length)make(li,'p','해금 원천 대안 (선택 원천 미확정): '+n.alternatives.map(name).join(' / '));
   if(n.pendingSource)make(li,'p','원천 완료 전 무료 지급 · 행동 #'+n.pendingSource+' '+name(n.source));
   else if(n.source)make(li,'p','기록 원천: '+name(n.source));
   if(n.closed.length)make(li,'p','폐쇄: '+n.closed.map(name).join(' / '));
   if(n.reopened.length)make(li,'p','재활성화: '+n.reopened.map(name).join(' / '));
   if(n.children.length)draw(li,n.children,depth+1);
  }
 }
 if(model.independent.length){const g=make(host,'details');g.open=true;make(g,'summary','독립 지급 / 연결 근거 미확정');make(g,'p','연결 원천을 단정할 수 없는 기록을 초기 연구에 임의로 연결하지 않습니다.');draw(g,model.independent,0);}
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
