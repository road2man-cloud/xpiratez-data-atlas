// Source-bound education reference. This is not an executable training plan.
import {educationBranchReport,auditCandidateFutureChoices} from './education-endgame.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {DISPLAY_STATS} from './score-12.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'—';
const signed=n=>(n>0?'+':'')+fmt(n);
const valid=v=>Array.isArray(v)&&v.length===12&&v.every(Number.isSafeInteger);
const sum=v=>v.reduce((a,b)=>a+b,0);
function exact(r,label){const a=el('a',label);a.dataset.educationRoute=r.key;a.href='./?'+new URLSearchParams({q:r.key,origin:r.origin,body:r.body,careerClass:'ordinary',routeStatus:'all'})+'#originMaxima';return a;}
export function mountEducationReference(panel,{modern,catalog,registry,archive,initialOrigin}){
 const host=panel.querySelector('[data-education-reference-content]');panel.dataset.educationReferenceStatus='loading';
 try{
  if(modern?.meta?.mod?.version!=='v.o2'||!modern.meta.source.metadataSha256||registry?.sourceMetadataSha256!==modern.meta.source.metadataSha256||!archive?.sourceVerified||!archive.archiveIntegrityVerified||archive.errors?.length||archive.archiveCandidateCount!==archive.archiveStatVerified||!Array.isArray(archive.rows))throw Error('출생·등록 원장 지문 불일치');
  const byOrigin=new Map(modern.profiles.map(p=>[p.id,[]])),keys=new Set();
  let count=0;
  for(const r of archive.rows){
   if(!r.originWitness)continue;
   const c=r.originWitness;
   if(!byOrigin.has(r.origin)||c.profileId!==r.origin||r.body!==c.finalSoldierType||r.hash!==c.resultHash||r.key!=='origin-archive:'+r.origin+':'+c.id||!valid(r.current)||keys.has(r.key)||c.campaignContext?.kind!=='compatible'||JSON.stringify(c.transforms)!==JSON.stringify(r.order))throw Error('등록 교육 경로 근거 불일치: '+r.key);
   keys.add(r.key);count++;
   if(r.body!=='STR_SOLDIER_CHORT')byOrigin.get(r.origin).push(r);
  }
  if(count!==archive.archiveCandidateCount)throw Error('등록 교육 경로 수 불일치');
  const profiles=new Map(modern.profiles.map(p=>[p.id,p]));
  const names={...registry.labels,...catalog.names},rules=new Map(modern.transformations.map(r=>[r.id,r])),bodies=new Map(modern.soldiers.map(b=>[b.id,b]));
  const name=id=>names[id]||rules.get(id)?.koName||bodies.get(id)?.koName||id;
  const stat=k=>modern.statLabels?.[k]||k;
  const select=el('select');select.id='educationOrigin';const label=el('label','출생처');label.htmlFor=select.id;
  for(const p of modern.profiles){const option=el('option',(p.sourceKoName||p.id)+' / '+name(p.soldierType));option.value=p.id;select.append(option);}
  select.value=profiles.has(initialOrigin)?initialOrigin:profiles.has('direct:STR_SOLDIER_PEASANT')?'direct:STR_SOLDIER_PEASANT':modern.profiles[0].id;
  label.append(select);
  const content=el('div');content.id='educationReferenceResult';
  const scope=el('p','원시 statCaps에 정확히 도달한 가상 상태의 직접 변화 + 영구 특성입니다. 연구·재료·시설·계급·능력치·확률을 모두 충족한 실제 경로가 아닙니다. 등록 후보 수는 과거 원장 근거이며 현재 엔진 성공 건수가 아닙니다. 코르트는 일반 교육 경로에서 제외합니다.','scope-note');
  host.replaceChildren(scope,label,content);
  function locks(rows,kind){
   const list=el('ul');for(const r of rows){const li=el('li',name(r.id)+' ← '+r.causes.map(name).join(' / '));li.dataset.educationLock=r.id;li.dataset.lockKind=kind;li.dataset.causes=JSON.stringify(r.causes);list.append(li);}return list;
  }
  function render(){
   const p=profiles.get(select.value),rows=byOrigin.get(p.id),byKey=new Map(rows.map(r=>[r.originWitness.id,r]));
   const candidates=rows.map(r=>({...r.originWitness,growth:valid(r.cap)?{kind:'conditional-upper-envelope',total:sum(r.cap)}:null}));
   const choices=educationBranchReport(modern,p,candidates);
   const out=el('section',undefined,'education-endgame');out.dataset.educationEndgame='true';out.dataset.originId=p.id;out.dataset.bodyId=p.soldierType;
   const title=el('h3',name(p.soldierType)+' · 교육 3개 선택');const countText=el('p','일반 등록 경로 '+fmt(rows.length)+'건 · 경로 검증은 현재 시간순 재생에서 별도 확인','fine');countText.dataset.educationWitnessed=String(rows.length);
   out.append(title,countText);
   const cards=el('div',undefined,'education-options');
   for(const c of choices){
    const card=el('article',undefined,'education-option');card.dataset.educationOption=c.id;card.dataset.available=String(c.available);card.append(el('h4',c.name||name(c.id)));
    if(!c.available){card.classList.add('is-inapplicable');card.append(el('p','이 출생 병종에서는 교육 대상이 아닙니다.','fine'));cards.append(card);continue;}
    card.dataset.witnessCount=String(c.candidateCount);card.dataset.historyConflicts=JSON.stringify(c.historyConflicts);card.dataset.completed=String(c.alreadyCompleted);
    if(c.alreadyCompleted||c.historyConflicts.length){const warning=el('p',c.alreadyCompleted?'영입 시 이미 교육 이력이 있습니다.': '영입 시 훈련 이력 충돌: '+c.historyConflicts.map(x=>name(x.id)+' ← '+x.causes.map(name).join(' / ')).join('; ')+' · 해당 이력을 초기화하지 않으면 추가할 수 없습니다.','education-warning');warning.dataset.inheritedEducationBlock='true';card.append(warning);}
    const cap=c.capReference,effects=el('div',undefined,'education-effects');
    for(const k of DISPLAY_STATS){
     const effect=el('span',undefined,'education-effect');effect.dataset.educationStat=k;effect.dataset.raw=String(cap.raw[k]);effect.dataset.direct=String(cap.cappedDirect[k]);effect.dataset.permanent=String(cap.permanent[k]);effect.dataset.combined=String(cap.combined[k]);effect.hidden=cap.combined[k]===0&&cap.cappedDirect[k]===0&&cap.permanent[k]===0;effect.append(el('b',stat(k)+' '+signed(cap.combined[k])),el('small','직접 '+signed(cap.cappedDirect[k])+' / 영구 '+signed(cap.permanent[k])));effects.append(effect);
    }
    card.append(el('p','원시 성장캡 시점 가상 변화 · 직접 / 영구 분리','fine'),effects);
    if(cap.psiSkillActivationUnverified)card.append(el('p','Psi 기술 활성화 여부는 별도 확인','education-warning'));
    if(cap.requirementMayFail.length){const warning=el('p','성장캡 원시값만으로는 '+cap.requirementMayFail.map(stat).join(', ')+' 최소조건을 충족하지 못할 수 있습니다.','education-warning');warning.dataset.educationRequirementGap=JSON.stringify(cap.requirementMayFail);card.append(warning);}
    const req=el('div',undefined,'fine');req.dataset.educationRequirements=JSON.stringify({research:c.researchIds,functions:c.baseFunctions,items:c.requiredItems,cost:c.cost,minRank:c.minRank??null,stats:c.requiredStats,prerequisites:c.prerequisites.map(x=>x.id)});
    req.append(el('p','선행 훈련: '+(c.prerequisites.map(x=>name(x.id)).join(' → ')||'없음')),el('p','연구: '+(c.researchIds.map(name).join(' · ')||'없음')+' · 기지 기능: '+(c.baseFunctions.join(', ')||'없음')),el('p','비용 '+fmt(c.cost)+' · 재료 '+(c.requiredItems.map(([id,n])=>name(id)+' ×'+fmt(n)).join(' / ')||'없음')+' · 계급 '+(c.minRank??'별도 조건 없음')),el('p','최소 능력치: '+(c.requiredStats.map(([k,n])=>stat(k)+' '+fmt(n)+' 이상').join(' · ')||'없음')));card.append(req);
    const witness=el('p','과거 동일 최종 병종의 등록 후보 '+fmt(c.candidateCount)+'건. ','education-witness');if(c.bestCandidate){const r=byKey.get(c.bestCandidate.id);witness.append(exact(r,'등록 후보 상한 '+fmt(c.bestCandidate.growth.total)+' · 현재 경로 확인'));}else witness.append(el('strong',c.candidateCount?'수치 상한 미연결 — 불가능 판정 아님':'등록 후보 0건 — 불가능 판정 아님','education-gap'));card.append(witness);
    const detail=el('details');detail.append(el('summary','제한되는 후속 선택 · 직접 '+c.directBlocks.length+' / 필수 선행 '+c.prerequisiteBlocks.length+' / 연쇄 '+c.chainBlocks.length));
    for(const [title,rows,kind] of [['교육 자체의 직접 차단',c.directBlocks,'direct'],['필수 선행 훈련 추가 차단',c.prerequisiteBlocks,'prerequisite'],['선행조건 연쇄 차단',c.chainBlocks,'chain']])if(rows.length)detail.append(el('p',title),locks(rows,kind));
    detail.append(el('p','구조적 이력 제한입니다. 초기화 및 다른 최종 병종, 실제 연구 조건은 별도로 검증합니다.','fine'));card.append(detail);cards.append(card);
   }
   out.append(cards);
   const future=el('details');future.dataset.futureOptions='true';future.append(el('summary','등록 육성 경로별 후속 훈련 손실 (코르트 제외)'));
   const route=el('select');route.id='educationCandidate';const routeLabel=el('label','등록 경로 선택');routeLabel.htmlFor=route.id;
   const birth=el('option','출생 시 상속 이력만');birth.value='';route.append(birth);
   const ordered=[...rows].sort((a,b)=>(valid(b.cap)?sum(b.cap):-1)-(valid(a.cap)?sum(a.cap):-1)||a.key.localeCompare(b.key));
   for(const r of ordered){const opt=el('option',name(r.body)+' · '+r.order.length+'회 · 등록 상한 '+(valid(r.cap)?fmt(sum(r.cap)):'미연결')+' · '+r.originWitness.id);opt.value=r.key;route.append(opt);}
   const routeMap=new Map(rows.map(r=>[r.key,r])),audit=el('div');audit.dataset.futureAudit='true';
   function showFuture(){
    const r=routeMap.get(route.value),candidate=r?r.originWitness:{profileId:p.id,finalSoldierType:p.soldierType,transforms:[]};
    const a=auditCandidateFutureChoices(modern,candidate);if(a.kind!=='structural-only')throw Error('후속 훈련 원장 미연결');
    audit.dataset.routeKey=r?.key||'';audit.dataset.bodyId=a.body;audit.dataset.completed=JSON.stringify(a.completed);audit.dataset.directCount=String(a.direct.length);audit.dataset.indirectCount=String(a.indirect.length);
    const title=el('p',name(a.body)+' · 직접 '+a.direct.length+'건 / 연쇄 '+a.indirect.length+'건');
    const history=el('p','보유 이력: '+(a.completed.map(name).join(' · ')||'없음'),'fine');
    audit.replaceChildren(title,history,locks(a.direct,'direct'),locks(a.indirect,'chain'),el('p',a.caveat,'fine'));
    if(r)audit.append(exact(r,'이 등록 경로의 현재 재생 확인'));
   }
   route.onchange=showFuture;routeLabel.append(route);future.append(routeLabel,audit);showFuture();out.append(future);
   content.replaceChildren(out);
  }
  select.onchange=()=>{try{render()}catch(e){content.textContent='교육 표시 중단: '+e.message;panel.dataset.educationReferenceStatus='rejected';}};
  render();panel.dataset.educationReferenceStatus='loaded';return true;
 }catch(e){host.textContent='교육 근거 표시 중단: '+e.message;panel.dataset.educationReferenceStatus='rejected';return false;}
}
