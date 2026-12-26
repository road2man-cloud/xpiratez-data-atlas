import {renderLogicalResearchRoute} from '../../soldiers/modern/logical-research-route.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {START_ROOTS,renderProducedRootChoices} from '../../soldiers/modern/research-root-tree.mjs?v=20261202-candidate-browser-1';
// Inspect persisted root-route checkpoints without treating them as gameplay certification.
import {auditStartGeography,geographyForTree} from '../../soldiers/modern/start-geography.mjs';
import {mountUnifiedRouteSearch} from './unified-route-search.mjs';
const allowedStep=new Set(['research','freeResearch','repeatResearch','externalInputs','campaignContext','eventResearch','eventItem','missionResearch','advanceMonth','manufacture','collectItemReward']);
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
// Candidate packs are action plans, not observed discoveries.
const candidateTrees=new WeakSet();
export function validateManualCandidatePack(pack,data){
  if(pack?.schema!=='XPZ_VO2_ROOT_FORWARD_V2'||pack.sourceVersion!==data.meta.mod.version||
    !equal(pack.sourceHashes,data.meta.source.rules)||pack.engineRevision!=='manual-classless-captain-candidate-v1'||
    pack.actualGameCertified!==false||pack.exhaustive!==false||!Array.isArray(pack.roots)||!pack.roots.length)
    throw Error('수동 후보 출처 또는 형식 불일치');
  const rules=data.researchRules,roots=new Set();
  const trees=pack.roots.map(tree=>{
    if(tree.rootStatus!=='candidate'||typeof tree.root?.id!=='string'||roots.has(tree.root.id)||
      !Array.isArray(tree.prelude)||tree.prelude.length>1||tree.prelude.some(s=>s?.type!=='campaignContext'||s.assumption!==true||!Number.isInteger(s.difficulty)||s.difficulty<0||s.difficulty>4||Object.keys(s).some(k=>!['type','difficulty','assumption'].includes(k)))||!Array.isArray(tree.nodes)||!tree.nodes.length)
      throw Error('수동 후보 시작 조건 오류');
    roots.add(tree.root.id);
    const nodes=tree.nodes.map((n,i)=>{
      const step=n.step,id=step?.type==='research'?step.id:step?.research;
      if(n.id!==i||typeof id!=='string'||!Object.hasOwn(rules,id)||n.trace!==undefined||n.choices!==undefined||
        (step?.type==='research'?Object.keys(step).some(k=>!['type','id'].includes(k)):
          step?.type==='freeResearch'?typeof step.source!=='string'||!Object.hasOwn(rules,step.source)||typeof step.assumeOutcome!=='boolean'||Object.keys(step).some(k=>!['type','source','research','assumeOutcome'].includes(k)):
          step?.type!=='eventResearch'||typeof step.event!=='string'||!step.event||typeof step.script!=='string'||!step.script||
          step.assumeOutcome!==true||Object.keys(step).some(k=>!['type','event','script','research','assumeOutcome'].includes(k)))||
        (i===0?n.parent!==null||n.depth!==1||id!==tree.root.id:
          !Number.isInteger(n.parent)||n.parent<0||n.parent>=i||n.depth!==tree.nodes[n.parent].depth+1))
        throw Error('수동 후보 노드 구조 오류: '+tree.root.id+' #'+i);
      return {...n,conditional:true,choices:[]};
    });
    for(const n of nodes)if(n.parent!==null)nodes[n.parent].choices.push({step:n.step,status:'candidate',child:n.id});
    const result={...tree,nodes};candidateTrees.add(result);return result;
  });
  return {...pack,roots:trees};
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
  const path=rootNodePath(tree,id);
  const geography=auditStartGeography([...tree.prelude,...path.map(n=>n.step)]);
  if(geography.kind==='unresolved')throw Error('시작 국가/지역 양립 미입증: '+geography.events.join(' / '));
  const session=newSession(data);
  for(const step of tree.prelude){
    const r=session.append(step);
    if(!r.ok)throw Error('시작 조건 재생 실패: '+r.reason);
  }
  for(const n of path){
    const r=session.append(n.step);
    if(!r.ok||(!candidateTrees.has(tree)&&!equal(r.trace,n.trace)))throw Error('노드 #'+n.id+(candidateTrees.has(tree)?' 후보 재생 실패: ':' 재생/저장 기록 불일치: ')+(r.reason||'trace mismatch'));
  }
  return session;
}
export function mountRootRouteBrowser({host,data,newSession,name,onReplay}){
  const el=(parent,tag,txt='')=>{const e=document.createElement(tag);e.textContent=txt;parent.append(e);return e;};
  const btn=(parent,txt,fn)=>{const e=el(parent,'button',txt);e.type='button';e.onclick=fn;return e;};
  const field=(parent,txt,tag)=>el(el(parent,'label',txt+' '),tag);
  const opt=(sel,value,txt)=>{const e=el(sel,'option',txt);e.value=String(value);return e;};
  const label=id=>name(id)+' · '+id;
  const stepText=s=>s.type==='collectItemReward'?'고정 아이템 보상 수령 가정: '+label(s.source):s.type==='manufacture'?'제조: '+label(s.item)+' ×'+s.count+' / '+s.recipe:s.type==='externalInputs'?'외부 자원 확보 가정: '+[...(s.functions||[]),...Object.entries(s.items||{}).map(([k,v])=>name(k)+' ×'+v),...(s.funds?['자금 $'+s.funds.toLocaleString('ko-KR')]:[])].join(', '):
    s.type==='campaignContext'?'시작 난이도 가정: '+s.difficulty:
    (s.type==='freeResearch'?'무료 지급: ':s.type==='eventResearch'?'이벤트 지급 가정: ':s.type==='missionResearch'?'임무 승리 가정: ':'연구 단계: ')+label(s.research||s.id||s.type)+(s.event||s.deployment?' · 출처 '+(s.event||s.deployment)+' / '+s.script:'');
  el(host,'h2','시작 연구별 생산 경로');
  el(host,'p','저장된 시간순 경로를 탐색합니다. 경로 생산과 실제 게임 인증은 다르며 미탐색 분기는 불가능 판정이 아닙니다.');
  const unifiedHost=el(host,'section');
  const sources=field(host,'생산 묶음','select');
  opt(sources,'four-roots','초기 4개 통합 · 일반 + SHOP 조건부');
  opt(sources,'root-routes-captain-classless-manual-001.json','선장·훈련 수동 연구경로 후보 (재생 필요)');
  opt(sources,'root-routes-fixed-specimen-001.json','고정 보상 표본 대체 경로 · 12노드');
  opt(sources,'root-routes-event-independent-001.json','독립 이벤트 및 선장 연구 재생 경로');
  opt(sources,'root-routes-reward-chain-australia-001.json','호주 독립 보상 경로 · 7노드');
  opt(sources,'root-routes-reward-chain-disk-001.json','교육 보상 → 디스크 제조 · 31노드');
  opt(sources,'root-routes-manufacture-002.json','제조 기반 표본 경로 · 신규 7노드');
  opt(sources,'root-routes-specimen-001.json','표본 포함 일반 경로 · 331노드');
  opt(sources,'root-routes-specimen-shop-001.json','표본 포함 SHOP 조건부 경로 · 54노드');
  opt(sources,'root-routes-batch-004.json','4차 일반 경로 · 288노드');
  opt(sources,'root-routes-shop-001.json','SHOP 조건부 경로 · 24노드');
  opt(sources,'root-routes-awards-001.json','이벤트 보상 기존 경로 · 미해결 노드 보류');
  opt(sources,'root-routes-reward-001.json','아이템 보상 기존 경로 · 미해결 노드 보류');
  opt(sources,'root-routes-mission-001.json','임무 승리 조건부 경로 · 24노드');
  opt(sources,'root-routes-batch-003.json','3차 일반 경로 · 이전 체크포인트');
  const status=el(host,'p','생산 묶음 미로딩');status.setAttribute('aria-live','polite');
  const controls=el(host,'div');controls.hidden=true;
  const rootCards=el(controls,'div');rootCards.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;margin-block:12px';
  const rootSelect=field(controls,'시작 연구','select');
  const search=field(controls,'경로 내 연구 검색','input');search.type='search';search.placeholder='연구명 또는 STR_ID';
  const nodeSelect=field(controls,'도달 노드','select');
  const heldLabel=el(controls,'label','');const showHeld=el(heldLabel,'input');showHeld.type='checkbox';heldLabel.append(' 시작 지리 미해결 원본 보기 (재생 금지)');
  const specimenPanel=el(controls,'section');specimenPanel.hidden=true;
  el(specimenPanel,'h3','표본 연구 목표 바로가기');
  const specimenSelect=field(specimenPanel,'표본 연구','select');
  const specimenInfo=el(specimenPanel,'p');
  const stats=el(controls,'p'),treeView=el(controls,'section'),detail=el(controls,'div');
  const replay=btn(controls,'선택한 노드까지 실제 재생 후 자유 탐색',()=>{
    try{
      const tree=currentTree(),id=Number(nodeSelect.value);
      if(!tree||nodeSelect.value==='')throw Error('노드를 선택하세요.');
      const next=replayRootNode(data,newSession,tree,id);
      const accepted=onReplay(next,tree,id);
      if(accepted!==false)status.textContent=(candidateTrees.has(tree)?'현재 모형의 후보 단계 재생 성공 · 저장 인증 없음':'출처 및 전 단계 재생 일치')+' · '+label(tree.root.id)+' #'+id+' (게임 인증 아님)';
    }catch(e){status.textContent='경로 재생 거부: '+e.message;}
  });
  let pack=null,ticket=0;
  const currentTree=()=>pack?.roots.find(r=>r.root.id===rootSelect.value);
  const isHeld=(tree,id)=>geographyForTree(tree)[id]?.kind==='unresolved';
  const stateText={candidate:'수동 후보 · 저장 재생 기록 없음',produced:'생산됨',pending:'미탐색',equivalent:'동등 상태',rejected:'재생 거부'};
  const specimenRows=()=>Array.isArray(pack?.specimenRoutes)?pack.specimenRoutes:[];
  const specimenKind=k=>({manufacture:'제조 기반','manufacture-with-external-ingredients':'외부 재료 + 제조','external-assumption':'표본 외부 입수 가정'}[k]||k);
  function fillSpecimens(){
    const rows=specimenRows();specimenPanel.hidden=!rows.length;specimenSelect.replaceChildren();
    opt(specimenSelect,'','표본 연구 선택');
    rows.forEach((t,i)=>opt(specimenSelect,i,label(t.research)+' · '+specimenKind(t.kind)));
    specimenInfo.textContent=rows.length?['manufacture','manufacture-with-external-ingredients','external-assumption'].map(k=>specimenKind(k)+' '+rows.filter(t=>t.kind===k).length+'종').join(' / ')+' · 실제 입수·시설·자금은 게임 내 확인 필요':'';
  }
  specimenSelect.onchange=()=>{
    if(specimenSelect.value==='')return;
    const t=specimenRows()[Number(specimenSelect.value)];
    if(!t||!pack.roots.find(r=>r.root.id===t.root)?.nodes[t.end])return;
    rootSelect.value=t.root;search.value='';if(isHeld(currentTree(),t.end))showHeld.checked=true;fillNodes(t.end);
  };
  function show(){
    detail.replaceChildren();rootCards.replaceChildren();
    for(const rid of START_ROOTS){const r=pack?.roots.find(x=>x.root.id===rid),button=btn(rootCards,name(rid)+' · '+(r?.nodes.length?r.nodes.length+'노드':'미생산'),()=>{rootSelect.value=rid;search.value='';fillNodes();});button.dataset.initialResearch=rid;button.setAttribute('aria-pressed',String(rootSelect.value===rid));button.style.cssText='text-align:left;white-space:normal;overflow-wrap:anywhere';if(rid==='STR_INSPECT_MACHINERY')button.append(' · SHOP 조건');}
    const tree=currentTree(),id=nodeSelect.value===''?-1:Number(nodeSelect.value),n=tree?.nodes[id];
    const held=n&&isHeld(tree,id);
    replay.disabled=!n||held;
    renderProducedRootChoices(treeView,pack,rootSelect.value,id,jump,name,{isHeld:node=>isHeld(tree,node),showHeld:showHeld.checked,onPending:(parent,choice)=>runPending(tree,parent,choice)});
    if(!tree)return;
    const counts={};for(const x of tree.nodes)for(const c of x.choices)counts[c.status]=(counts[c.status]||0)+1;
    stats.textContent=label(tree.root.id)+' · '+(tree.rootStatus==='blocked-root'?'시작 조건 미충족':tree.rootStatus==='produced'?'생산됨':candidateTrees.has(tree)?'수동 후보 (미인증)':'미생산')+
      ' · '+tree.nodes.length+'노드 · 미탐색 '+(counts.pending||0)+' · 동등 '+(counts.equivalent||0)+' · 거부 '+(counts.rejected||0);
    const withheld=geographyForTree(tree).filter(g=>g.kind==='unresolved').length;
    if(withheld)el(detail,'p','시작 지리 양립 미입증 '+withheld+'노드 · 기본 목록 제외 · 실제 불가능 판정 아님');
    if(tree.root.missing?.functions?.length)el(detail,'p','시작 필요 기지 기능: '+tree.root.missing.functions.join(', '));
    if(tree.prelude.length)el(detail,'p','시작 가정: '+tree.prelude.map(stepText).join(' / '));
    if(!n){el(detail,'p',tree.nodes.length?'검색에 해당하는 노드가 없습니다.':'아직 생산된 경로가 없습니다.');return;}
    el(detail,'h3','선택 경로 · '+n.depth+'단계'+(candidateTrees.has(tree)?' · 수동 후보 · 저장 활성 연구 수 없음':' · 활성 연구 '+n.activeCount+'개')+(n.conditional?' · 조건부':'')+(n.pendingFree?' · 무료 지급 처리 대기':''));
    if(held)el(detail,'p','재생 보류: '+geographyForTree(tree)[id].events.join(' / ')+' — 독립 시작 경로가 필요합니다.');
    const specimen=specimenRows().find(t=>t.root===tree.root.id&&t.end===id);
    if(specimen){
      const info=el(detail,'section');el(info,'h3','표본 공급 근거 · '+specimenKind(specimen.kind));
      el(info,'p',label(specimen.item)+' · 연구 직전 '+specimen.before+'개 → 직후 '+specimen.after+'개 · '+(specimen.destroyItem?'연구 시작 시 소모':'보존'));
      const e=specimen.evidence||{};
      if(specimen.kind==='manufacture'||specimen.kind==='manufacture-with-external-ingredients'){
        el(info,'p','최종 제조법 '+e.recipe+' · 총 제조비 $'+e.cost+' · 생산량 '+e.quantity);
        if(e.functionsAssumed?.length)el(info,'p','미확보 기지 기능 가정: '+e.functionsAssumed.join(', '));
        if(e.fundsAssumed)el(info,'p','추가 자금 확보 가정: $'+e.fundsAssumed);
        if(e.recipeChain?.length){
          const chain=el(info,'ol');
          for(const r of e.recipeChain)el(chain,'li',label(r.item)+' · '+r.recipe+' · '+r.batches+'회 / '+r.quantity+'개 · $'+r.cost+' · 재료 '+Object.entries(r.requiredItems||{}).map(([id,n])=>name(id)+' ×'+n).join(', '));
        }
        if(Object.keys(e.materialsAssumed||{}).length)el(info,'p','외부 재료 입수 미검증: '+Object.entries(e.materialsAssumed).map(([id,n])=>name(id)+' ×'+n+' ('+(e.ingredientSources?.[id]?.kind||'출처 미표기')+')').join(', '));
      }else{
        el(info,'p','외부 입수 가정 · '+(e.kind||'공급 근거 미표기')+' · 실제 획득 단계 미검증');
        if(e.sourceCount)el(info,'p','맵 공급 기록 '+e.sourceCount+'건');
        if(e.buyCost)el(info,'p','구매가 $'+e.buyCost+' (실제 구매 미재생)');
        if(e.count)el(info,'p','지급 출처 기록 '+e.count+'건');
      }
    }
    // Show alternative free-research awards as mutually exclusive siblings, not a linear route.
    if(n.step.type==='freeResearch'&&n.parent!==null){
      const siblings=tree.nodes.filter(x=>x.parent===n.parent&&x.step.type==='freeResearch'&&x.step.source===n.step.source&&(!isHeld(tree,x.id)||showHeld.checked));
      if(siblings.length>1){
        const alternatives=el(detail,'section');
        el(alternatives,'h3','동일 무료 연구 지급의 대체 분기');
        el(alternatives,'p','같은 지급 시점에서 하나를 선택하는 별도 경로입니다. 아래 저장 분기 '+siblings.length+'개는 전체 지급 후보 수나 확률이 아닙니다.');
        for(const x of siblings){
          const row=el(alternatives,'div');
          const b=btn(row,label(x.step.research)+' · #'+x.id+(x.id===id?' · 현재 선택':''),()=>jump(x.id));
          b.disabled=x.id===id;b.setAttribute('aria-current',x.id===id?'true':'false');
          if(isHeld(tree,x.id))el(row,'span',' · 지리 미해결');
          else el(row,'span',' · '+x.activeCount+'개 활성 연구');
        }
      }
    }
    const history=el(detail,'section');
    try{
      const verified=replayRootNode(data,newSession,tree,id);
      if(candidateTrees.has(tree))el(history,'p','현재 조건부 모형에서 재생한 이력입니다. 저장된 성공 경로나 실제 게임 인증이 아닙니다.');
      renderLogicalResearchRoute(history,{kind:verified.current().pendingFree?'unresolved':'conditional-replayed',history:verified.chronologicalHistory?.()||verified.history(),reason:verified.current().pendingFree?'무료 연구 지급 처리 대기: '+verified.current().pendingFree.source:null},name,data.researchRules);
    }catch(error){
      replay.disabled=true;
      renderLogicalResearchRoute(history,{kind:'unresolved',history:[],reason:error.message},name,data.researchRules);
    }
    el(detail,'h3','후속 연구 분기');
    if(!n.choices.length)el(detail,'p','저장된 실행 후보가 없습니다. 전체 게임 연구 종료를 의미하지 않습니다.');
    const list=el(detail,'div');list.className='root-choices';
    for(const c of n.choices){
      const row=el(list,'div',stepText(c.step)+' · '+stateText[c.status]);
      if(c.status==='produced'||c.status==='candidate')btn(row,c.status==='candidate'?'후속 후보 보기':'후속 노드 보기',()=>jump(c.child));
      if(c.status==='equivalent')btn(row,'동등 상태의 별도 경로 보기',()=>jump(c.equivalentTo));
      if(c.status==='pending'&&!held)btn(row,'이 분기 순방향 재생',()=>runPending(tree,id,c));
    }
  }
  function runPending(tree,parent,choice){
    try{
      if(!tree||choice.status!=='pending'||!tree.nodes[parent]?.choices.includes(choice))throw Error('생산 원본 분기 아님');
      const next=replayRootNode(data,newSession,tree,parent),r=next.append(choice.step);
      if(!r.ok)throw Error(r.reason||'후속 연구 조건 불충족');
      if(onReplay(next,tree,parent)!==false)status.textContent='현재 엔진으로 미탐색 분기 재생 성공 · '+stepText(choice.step)+' · 저장된 생산 묶음은 변경하지 않음';
    }catch(e){status.textContent='미탐색 분기 재생 보류: '+e.message;}
  }
  function jump(id){search.value='';if(isHeld(currentTree(),id))showHeld.checked=true;fillNodes(id);}
  function fillNodes(preferred){
    const tree=currentTree(),q=search.value.trim().toLocaleLowerCase('ko');nodeSelect.replaceChildren();
    const hits=(tree?.nodes||[]).filter(n=>(showHeld.checked||!isHeld(tree,n.id))&&(!q||[n.step.id,n.step.research,...(n.trace?.added||[])].filter(Boolean).some(id=>(id+' '+name(id)).toLocaleLowerCase('ko').includes(q))));
    if(!hits.length)opt(nodeSelect,'','일치 노드 없음');
    for(const n of hits)opt(nodeSelect,n.id,'#'+n.id+' · '+n.depth+'단계 · '+stepText(n.step)+(isHeld(tree,n.id)?' · 지리 미해결':n.conditional?' · 조건부':''));
    if(hits.some(n=>n.id===preferred))nodeSelect.value=String(preferred);
    show();
  }
  async function load(promise,source,selection=null){
    const mine=++ticket;status.textContent='생산 묶음 불러오는 중: '+source;
    try{
      const raw=await promise;
      const manual=raw?.engineRevision==='manual-classless-captain-candidate-v1';
      const candidate=manual?validateManualCandidatePack(raw,data):validateRootPack(raw,data);
      if(mine!==ticket)return;
      if(selection?.candidateResearch){
        if(!manual)throw Error('수동 후보 묶음 필요');
        const t=selection.root?candidate.roots.find(r=>r.root.id===selection.root):candidate.roots.find(r=>r.nodes.some(n=>(n.step.id||n.step.research)===selection.candidateResearch));
        const n=Number.isInteger(selection.node)?t?.nodes[selection.node]:t?.nodes.find(n=>(n.step.id||n.step.research)===selection.candidateResearch);
        if(!n||(n.step.id||n.step.research)!==selection.candidateResearch||isHeld(t,n.id))throw Error('수동 후보 목표 없음 또는 보류됨');
        const payout=t.nodes.find(x=>x.parent===n.id&&x.step.type==='freeResearch'&&x.step.source===selection.candidateResearch);
        selection={root:t.root.id,node:payout&&!isHeld(t,payout.id)?payout.id:n.id};
      }else if(selection){
        const t=candidate.roots.find(r=>r.root.id===selection.root),n=t?.nodes[selection.node];
        if(manual||!n||!n.trace.added.includes(selection.research)||isHeld(t,selection.node))throw Error('통합 인덱스 대상이 원본과 불일치하거나 보류됨');
      }
      pack=candidate;rootSelect.replaceChildren();search.value='';showHeld.checked=false;
      for(const id of [...new Set([...START_ROOTS,...pack.roots.map(r=>r.root.id)])]){const r=pack.roots.find(x=>x.root.id===id);opt(rootSelect,id,label(id)+' ('+(r?r.nodes.length+'노드':'이 묶음 미생산')+')');}
      const first=pack.roots.find(r=>r.nodes.length);
      if(selection)rootSelect.value=selection.root;else if(first)rootSelect.value=first.root.id;
      controls.hidden=false;fillSpecimens();fillNodes(selection?.node);
      status.textContent=source+' · '+pack.roots.reduce((a,r)=>a+r.nodes.length,0)+'노드'+(manual?' · 수동 후보 · 저장 재생 기록 없음':' · 생산기 '+(pack.engineRevision||'미표기'))+' · 미완결 데이터';
    }catch(e){if(mine===ticket)status.textContent='불러오기 실패: '+e.message+(pack?' · 이전 묶음 유지':'');}
  }
  const getPack=file=>fetch('./generated/'+file,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status+' · '+file);return r.json();});
  const loadSelected=(selection=null)=>{
    if(sources.value!=='four-roots')return load(getPack(sources.value),sources.value,selection);
    return load(Promise.all([getPack('root-routes-batch-004.json'),getPack('root-routes-shop-001.json')]).then(([a,b])=>{
      validateRootPack(a,data);validateRootPack(b,data);
      const shop=b.roots.find(r=>r.root.id==='STR_INSPECT_MACHINERY'&&r.nodes.length);
      if(!shop)throw Error('SHOP 시작 경로 미생산');
      return {...a,engineRevision:'batch-004 + shop-001',roots:a.roots.map(r=>r.root.id===shop.root.id?shop:r),exhaustive:false};
    }),'초기 4개 통합',selection);
  };
  const loadButton=btn(host,'선택 묶음 불러오기',()=>loadSelected());
  const file=field(host,'생산 JSON 파일','input');file.type='file';file.accept='.json,application/json';
  // Keep loading controls before the explorer.
  host.insertBefore(loadButton,status);host.insertBefore(file.parentElement,status);
  file.onchange=()=>{if(file.files[0])load(file.files[0].text().then(JSON.parse),file.files[0].name);};
  rootSelect.onchange=()=>{search.value='';fillNodes();};search.oninput=()=>fillNodes();nodeSelect.onchange=show;showHeld.onchange=()=>fillNodes();
  mountUnifiedRouteSearch({host:unifiedHost,data,name,initialQuery:new URL(location.href).searchParams.get('target')||'',onSelect(hit,research){
    if(![...sources.options].some(o=>o.value===hit.pack)){status.textContent='선택 묶음은 지원하지 않습니다.';return;}
    sources.value=hit.pack;loadSelected({...hit,research});
  }});
  // Search the same manual pack used by the explorer; never merge plans into observed discoveries.
  const candidatePanel=el(unifiedHost,'section');
  el(candidatePanel,'h3','미인증 연구경로 후보 검색');
  el(candidatePanel,'p','저장된 발견 기록과 별도로 표시합니다. 후보 선택 시 현재 공통 재생기로 검토합니다.');
  const candidateInput=field(candidatePanel,'후보 연구','input');
  candidateInput.type='search';candidateInput.placeholder='연구명 또는 STR_ID';
  candidateInput.value=new URL(location.href).searchParams.get('target')||'';
  const candidateResults=el(candidatePanel,'div');
  let manualSearchPack=null,manualSearchLoading=null;
  const manualFile='root-routes-captain-classless-manual-001.json';
  function renderManualHits(){
    candidateResults.replaceChildren();
    if(!manualSearchPack)return;
    const q=candidateInput.value.trim().toLocaleLowerCase('ko');
    if(!q){el(candidateResults,'p','연구명 또는 내부 ID를 입력하세요.');return;}
    const targets=new Set(manualSearchPack.candidateTargets||[]);
    const hits=manualSearchPack.roots.flatMap(t=>t.nodes.map(n=>({t,n,id:n.step.id||n.step.research})))
      .filter(h=>targets.has(h.id)&&!isHeld(h.t,h.n.id)&&(h.id+' '+name(h.id)).toLocaleLowerCase('ko').includes(q))
      .sort((a,b)=>Number(b.id.toLowerCase()===q)-Number(a.id.toLowerCase()===q)||a.n.depth-b.n.depth);
    el(candidateResults,'p',hits.length+'개 미인증 후보 · 실제 발견 기록 아님');
    for(const h of hits){
      const row=el(candidateResults,'p',label(h.id)+' · '+h.n.depth+'단계 · 재생 필요');
      btn(row,'공통 경로에서 보기',()=>{sources.value=manualFile;loadSelected({candidateResearch:h.id,root:h.t.root.id,node:h.n.id});});
    }
  }
  async function searchManual(){
    if(manualSearchPack){renderManualHits();return;}
    if(manualSearchLoading)return manualSearchLoading;
    candidateResults.textContent='후보 데이터 로딩 중…';
    manualSearchLoading=(async()=>{try{
      manualSearchPack=validateManualCandidatePack(await getPack(manualFile),data);
      renderManualHits();
    }catch(e){candidateResults.textContent='후보 로딩 실패: '+e.message;}
    finally{manualSearchLoading=null;}})();
    return manualSearchLoading;
  }
  btn(candidatePanel,'후보 검색',searchManual);
  candidateInput.addEventListener('input',renderManualHits);
  candidateInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchManual();}});
  if(candidateInput.value)searchManual();
  const candidateResearch=new URL(location.href).searchParams.get('candidate');
  if(candidateResearch){sources.value='root-routes-captain-classless-manual-001.json';loadSelected({candidateResearch});}
  else loadSelected();
}
