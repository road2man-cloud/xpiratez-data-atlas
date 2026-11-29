// V176: supplemental branch-local forward production panel in the existing soldier DB.
// Never changes the certified/conditional route table or its ranking.
const BRANCH_LABELS={existing:'기존 남성 병종',hybrid:'혼종 · 선택 보존',priest:'성직자',culture:'혼종 · 권능 거부'};
const list=x=>Array.isArray(x)?x:[];
export function validateProgress(d){
 if(d?.schema!=='ATLAS_FORWARD_TRAIT_GOAL_PROGRESS_V1'||d.finalAdmission!==0||d.actualGameCertified!==0)throw Error('지원 자료 스키마 또는 인증 상태 불일치');
 const map=(rows,k)=>{const m=new Map(rows.map(x=>[x[k],x]));if(m.size!==rows.length)throw Error('중복 ID');return m;};
 const groups=map(d.groups,'id'),goals=map(d.goals,'id'),branches=map(d.branches,'id'),acquisitions=map(d.acquisitions,'id'),partials=map(d.partialRoutes,'id'),hybridPartials=map(d.hybridPartialRoutes||[],'id'),culturePartials=map(d.culturePartialRoutes||[],'id'),profileRoutes=map(d.profileTrainingRoutes||[],'id'),profileGrowthRoutes=map(d.profileGrowthRoutes||[],'id'),profilePromotionRoutes=map(d.profilePromotionRoutes||[],'id');
 if(goals.size!==d.preservedGoals||!['existing','hybrid','priest'].every(id=>branches.has(id))||[...branches.keys()].some(id=>!Object.hasOwn(BRANCH_LABELS,id)))throw Error('목표 또는 분기 누락');
 for(const a of acquisitions.values())if(a.branches.length!==branches.size||new Set(a.branches.map(x=>x.id)).size!==branches.size||a.branches.some(x=>!branches.has(x.id)))throw Error('출생처 분기 연결 누락');
 for(const g of groups.values()){
  if(!acquisitions.has(g.acquisition)||g.branches.length!==branches.size||new Set(g.branches.map(x=>x.id)).size!==branches.size)throw Error('그룹 연결 누락');
  for(const b of g.branches)if(!branches.has(b.id)||b.missing.some(x=>!g.required.includes(x))||b.disabled.some(x=>!b.missing.includes(x)))throw Error('연구 조건 연결 불일치');
 }
 for(const g of goals.values())if(!groups.has(g.group)||g.finalAdmission!==false||(g.partialRoute&&!partials.has(g.partialRoute))||(g.hybridPartialRoute&&!hybridPartials.has(g.hybridPartialRoute))||(g.culturePartialRoute&&(!branches.has('culture')||!culturePartials.has(g.culturePartialRoute))))throw Error('목표 연결 누락');
 for(const p of [...partials.values(),...hybridPartials.values(),...culturePartials.values()])if(p.finalAdmission!==false||p.statKeys.length!==12||p.effective.length!==12)throw Error('부분 능력치 연결 불일치');
 for(const p of profileRoutes.values())if(p.finalAdmission!==false||!p.profileId||!p.soldierType||!Array.isArray(p.trainingApplied)||p.statKeys.length!==12||p.effective.length!==12||!Array.isArray(p.trainingBlocked))throw Error('추가 병종 육성 경로 불일치');
 for(const p of profileGrowthRoutes.values())if(p.finalAdmission!==false||p.actualGameCertified!==false||!profileRoutes.has(p.parentRoute)||p.statKeys.length!==12||p.effectiveBefore.length!==12||p.effective.length!==12||!Array.isArray(p.growthSteps)||!Array.isArray(p.newTraining)||p.seedHash!==profileRoutes.get(p.parentRoute).stateHash)throw Error('병종 성장 경로 연결 불일치');
 for(const p of profilePromotionRoutes.values())if(p.finalAdmission!==false||p.actualGameCertified!==false||!profileGrowthRoutes.has(p.parentRoute)||p.seedHash!==profileGrowthRoutes.get(p.parentRoute).stateHash||p.rankBefore!==0||p.rank!==2||p.promotion?.assumption!==true||p.promotion?.eligibleCount!==5||p.supportRecruitIds?.length!==3||p.statKeys?.length!==12||p.effectiveBefore?.length!==12||p.effective?.length!==12||p.salary?.accrued!==false)throw Error('병종 승급 경로 연결 불일치');
 const weapon=d.profileWeaponResearch||null;
 if(weapon&&(weapon.finalAdmission!==false||weapon.actualGameCertified!==false||weapon.seedHash!==profileGrowthRoutes.get('v182-loknar')?.stateHash||weapon.policy?.moneySufficient!==true||!Array.isArray(weapon.blockers)||!Array.isArray(weapon.newResearch)||weapon.summary.newResearch!==weapon.newResearch.length||weapon.summary.directPrerequisitesAfter>weapon.summary.directPrerequisitesTotal))throw Error('건카타 연구 연결 불일치');
 const collection=d.profileCollection||null;
 if(collection&&(!weapon||collection.seedHash!==weapon.stateHash||collection.finalAdmission!==false||collection.actualGameCertified!==false||collection.policy?.moneySufficient!==true||!Array.isArray(collection.blockers)||collection.summary.newResearch!==collection.newResearch?.length||collection.summary.finishAfter>collection.summary.finishTotal||collection.summary.bookMissingAfter>collection.summary.bookTotal||collection.summary.rank4Score!==collection.batchScore?.modelScore))throw Error('총기 수집 연구 연결 불일치');
 return {groups,goals,branches,acquisitions,partials,hybridPartials,culturePartials,profileRoutes,profileGrowthRoutes,profilePromotionRoutes,weapon,collection};
}
export function rowsFor(d,filter={},index=validateProgress(d)){
 const name=id=>d.names?.[id]||id;
 const branch=filter.branch||'existing',q=(filter.query||'').trim().toLowerCase();
 if(!index.branches.has(branch))throw Error('분기 ID 없음');
 return d.goals.flatMap(goal=>{
  const group=index.groups.get(goal.group),b=group.branches.find(x=>x.id===branch),acq=index.acquisitions.get(group.acquisition).branches.find(x=>x.id===branch);
  if(!b||!acq)throw Error('분기 연결 누락');
  const partialId=branch==='existing'?goal.partialRoute:branch==='hybrid'?goal.hybridPartialRoute:branch==='culture'?goal.culturePartialRoute:null;
  const applied=partialId?(branch==='culture'?index.culturePartials:branch==='hybrid'?index.hybridPartials:index.partials).get(partialId):null;
  if(filter.origin&&group.origin!==filter.origin||filter.partialOnly&&!applied)return [];
  if(filter.difficultyMatch&&goal.difficulty!==index.branches.get(branch).difficulty)return [];
  const search=[goal.id,goal.body,name(goal.body),group.origin,name(group.origin),...goal.traits.flatMap(x=>[x.id,name(x.id)]),...group.transformations.flatMap(x=>[x,name(x)])].join(' ').toLowerCase();
  if(q&&!search.includes(q))return [];
  return [{goal,group,branch:b,acq,met:group.required.length-b.missing.length,total:group.required.length,partial:applied,difficultyMatch:goal.difficulty===index.branches.get(branch).difficulty}];
 }).sort((a,b)=>a.branch.missing.length-b.branch.missing.length||a.goal.id.localeCompare(b.goal.id));
}
function node(tag,text,attrs={}){
 const n=document.createElement(tag);
 if(text!==null&&text!==undefined)n.textContent=String(text);
 for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
 return n;
}
function loadPanel(panel){
 const status=panel.querySelector('[data-forward-status]'),body=panel.querySelector('[data-forward-content]');
 let loading=false,loaded=false;
 async function load(){
  if(loading||loaded)return;loading=true;status.textContent='순방향 연구 연결 자료를 불러오는 중…';
  try{
   const response=await fetch(new URL('../../data/soldier-forward-trait-progress-v185.json',import.meta.url));
   if(!response.ok)throw Error('HTTP '+response.status);
   const d=await response.json(),index=validateProgress(d);
   render(d,index,body,status);loaded=true;
  }catch(e){status.textContent='순방향 자료를 열 수 없습니다: '+e.message+' · 다시 펼쳐 재시도할 수 있습니다.';}
  finally{loading=false;}
 }
 panel.addEventListener('toggle',()=>{if(panel.open)void load();});
 document.querySelector('[data-forward-open]')?.addEventListener('click',()=>{panel.open=true;void load();});
 if(panel.open||location.hash==='#forwardTraitProgress'){panel.open=true;void load();}
}
function render(d,index,root,status){
 root.replaceChildren();
 const name=id=>d.names?.[id]||id;
 const names=ids=>list(ids).map(name).join(' · ')||'없음';
 const traits=xs=>list(xs).map(x=>Array.isArray(x)?name(x[0])+' ×'+x[1]:name(x.id)+' ×'+x.count).join(' · ')||'없음';
 const fields=node('div',null,{class:'route-toolbar'}),branch=node('select',null,{'aria-label':'독립 캠페인'}),origin=node('select',null,{'aria-label':'출생처'}),query=node('input',null,{type:'search',placeholder:'병종 · 특성 · 목표 ID', 'aria-label':'목표 검색'});
 const opt=(parent,value,label)=>parent.append(node('option',label,{value}));
 for(const b of d.branches)opt(branch,b.id,(BRANCH_LABELS[b.id]||b.id)+' · '+b.month+'개월차 · 난이도 '+b.difficulty);
 opt(origin,'','모든 출생처');
 for(const id of [...new Set(d.groups.map(x=>x.origin))])opt(origin,id,name(id));
 const checkbox=(label)=>{const wrap=node('label',null,{class:'tick'}),input=node('input',null,{type:'checkbox'});wrap.append(input,document.createTextNode(' '+label));fields.append(wrap);return input;};
 fields.append(branch,origin,query);
 const partial=checkbox('선택 분기 부분 적용 이력만'),same=checkbox('목표 난이도 일치만');
 const counter=node('p',null,{role:'status','aria-live':'polite'});
 const note=node('p','정렬 기준은 선택한 한 캠페인의 미충족 연구 수입니다. 실제 시술 가능 여부와 최종 능력치 순위가 아닙니다.',{class:'scope-note'});
 const checkpoint=node('p',null,{class:'scope-note','aria-live':'polite'});
 const shell=node('div',null,{class:'table-shell',role:'region',tabindex:'0','aria-label':'순방향 목표 연결 비교'}),table=node('table'),head=node('thead'),tbody=node('tbody'),tr=node('tr');
 for(const h of ['기존 목표 / 출생처','목표 특성 (미인증)','연구 충족 / 미충족','신규 획득 조건','선택 분기의 부분 적용 이력'])tr.append(node('th',h,{scope:'col'}));
 head.append(tr);table.append(head,tbody);shell.append(table);
 const controls=node('div',null,{class:'route-toolbar'}),prev=node('button','이전',{type:'button'}),next=node('button','다음',{type:'button'}),pageLabel=node('span');
 controls.append(prev,pageLabel,next);root.append(fields,counter,checkpoint,note,controls,shell);
 const profilePanel=node('section',null,{class:'scope-note'});
 if(index.profileRoutes.size){
  profilePanel.append(node('h3','추가 병종별 훈련 생산'));
  profilePanel.append(node('p','아래 4개는 기존 출생 대원 목표와 별도로 같은 V180 연구 체크포인트에서 각각 독립 고용·육성한 병종입니다. 상태를 서로 합산하지 않았으며 최종 인증은 아닙니다.'));
  for(const p of index.profileRoutes.values()){
   const details=node('details'),statText=p.statKeys.map((k,i)=>(d.statLabels?.[k]||k)+' '+p.effective[i]).join(' · ');
   details.append(node('summary',p.label+' · 훈련 '+p.trainingApplied.length+'회 · 잔액 $'+p.finalBalance.toLocaleString('en-US')));
   details.append(node('p','고용 경로: '+p.profileId+' · 병종: '+name(p.soldierType)+' · 계급 '+p.rank));
   details.append(node('p','적용 훈련: '+names(p.trainingApplied)));
   details.append(node('p','훈련 직후 모델 능력치: '+statText));
   details.append(node('p','월급: '+(p.monthlySalary==null?'별도 없음':'$'+p.monthlySalary.toLocaleString('en-US')+'/월')+' · 수송/제조 시간: '+(p.transferTimeHours??'미정')+'시간 · '+p.month+'개월차'));
   if(p.materialPurchase)details.append(node('p','훈련 재료 구매: '+name(p.materialPurchase.item)+' '+p.materialPurchase.count+'개 · $'+p.materialPurchase.totalCost.toLocaleString('en-US')));
   if(p.cashEvent)details.append(node('p','자금 이벤트: +$'+p.cashEvent.funds.toLocaleString('en-US')+' · 점수 '+p.cashEvent.points+' · 스크립트 실행 확률 '+p.cashEvent.executionOdds+'% (이벤트 가중치·조건 별도)'));
   if(p.trainingBlocked.length)details.append(node('p','미적용 후보: '+p.trainingBlocked.map(x=>name(x.transform)+' — '+x.reason).join(' · ')));
   profilePanel.append(details);
  }
  if(d.profileTrainingAlternatives?.length)profilePanel.append(node('p','버그아이 대안 비교: 외톨이 사이오닉 기술 '+d.profileTrainingAlternatives[0].psiSkill+' (요구 21 미달) · 하이브 '+d.profileTrainingAlternatives[1].psiSkill+' (요구 충족)'));
  root.append(profilePanel);
 }
 if(index.profileGrowthRoutes.size){
  const section=node('section',null,{class:'scope-note'});
  section.append(node('h3','V182 · 최소 능력치 성장 후 훈련'));
  section.append(node('p','각각 V181의 동일 병종 독립 경로를 이어서 최소 요구 능력치만 올린 조건부 모델입니다. 실제 전투 경험치·사이오닉 강도 성장·소요 기간은 입증되지 않았습니다.'));
  for(const p of index.profileGrowthRoutes.values()){
   const details=node('details');
   details.append(node('summary',p.label+' · 신규 훈련 '+p.newTraining.length+'회 · 잔액 $'+p.finalBalance.toLocaleString('en-US')));
   details.append(node('p','추가 적용: '+names(p.newTraining)));
   for(const g of p.growthSteps)for(const c of g.changes)details.append(node('p',(d.statLabels?.[c.stat]||c.stat)+' 원수치 '+c.before+' → '+c.after+' · 훈련 판정 '+c.effectiveBefore+' → '+c.effectiveAfter+' / 요구 '+c.required+' · 성장캡 '+c.sourceCap+' · 훈련캡 '+(c.trainingCap??'미확인')+(c.assumption==='PSI_STRENGTH_IMPROVEMENT_UNVERIFIED'?' · 사이오닉 강도 성장 미입증':' · 경험치 획득 미입증')));
   const tbl=node('table'),head=node('thead'),hr=node('tr'),body=node('tbody');
   for(const h of ['능력치','V181','V182','증감'])hr.append(node('th',h,{scope:'col'}));head.append(hr);tbl.append(head,body);
   for(let i=0;i<p.statKeys.length;i++){const r=node('tr'),v=p.effective[i]-p.effectiveBefore[i];r.append(node('th',d.statLabels?.[p.statKeys[i]]||p.statKeys[i],{scope:'row'}),node('td',p.effectiveBefore[i]),node('td',p.effective[i]),node('td',(v>0?'+':'')+v));body.append(r);}
   details.append(tbl,node('p','추가 훈련 지출 $'+p.careerSpendDelta.toLocaleString('en-US')+' · 승급 없음 · 최종 인증 없음'));
   if(p.trainingBlocked.length)details.append(node('p','남은 제한: '+p.trainingBlocked.map(x=>name(x.transform)+' — '+x.reason).join(' · ')));
   section.append(details);
  }
  root.append(section);
 }
 if(index.profilePromotionRoutes.size){
  const section=node('section',null,{class:'scope-note'});
  section.append(node('h3','V183 · 승급 정원과 농부 성직자 훈련'));
  section.append(node('p','각각 독립된 5인 편성입니다. 보조 병사 고용 및 훈련비는 차감했습니다. 실제 전투·경험치 획득·승급 발생·급여 지급은 아직 입증되지 않았습니다.'));
  for(const p of index.profilePromotionRoutes.values()){
   const details=node('details');
   details.append(node('summary',p.label+' · 조건부 계급 '+p.rankBefore+' → '+p.rank+' · 성직자 훈련 · 잔액 $'+p.finalBalance.toLocaleString('en-US')));
   details.append(node('p','승급 대상 병사 '+p.promotion.eligibleCount+'명 / 계급 2 자리 '+p.promotion.sergeantOpenings+'개 · 보조 고용 '+p.supportRecruitIds.length+'명 · 고용비 $'+p.supportCost.toLocaleString('en-US')+' · 훈련비 $'+p.trainingCost.toLocaleString('en-US')));
   details.append(node('p','전투 참가 1명, 사격 경험치 1, 무사 귀환, 성장 RNG 0, 자동·현장 승급 활성 및 전체 병력 일치를 가정했습니다. 계급 순서 '+p.promotion.rankSequence.join(' → ')+' · 후보 점수 '+p.promotion.rawCandidateScore));
   details.append(node('p','유효 능력치 변화: '+p.statKeys.map((k,i)=>({k,v:p.effective[i]-p.effectiveBefore[i]})).filter(x=>x.v).map(x=>(d.statLabels?.[x.k]||x.k)+' '+(x.v>0?'+':'')+x.v).join(' · ')));
   details.append(node('p','고용 수송 '+p.supportTransferHours+'시간 · 훈련 회복 '+p.trainingRecoveryDays+'일 (시간 경과 미재생)'));
   details.append(node('p','모델 편성 월급 $'+p.salary.monthlyTotal.toLocaleString('en-US')+' · 다음 급여 부족액 $'+p.monthlyPayrollShortfall.toLocaleString('en-US')+' (다른 기지·시설 비용 미포함, 실제 급여 미차감)'));
   if(p.trainingBlocked.length)details.append(node('p','남은 제한: '+p.trainingBlocked.map(x=>name(x.transform)+' — '+x.reason).join(' · ')));
   section.append(details);
  }
  root.append(section);
 }
 if(index.weapon){
  const p=index.weapon,q=p.summary,section=node('section',null,{class:'scope-note'});
  section.append(node('h3','V184 · 로크\'나르 건카타 연구 생산'));
  section.append(node('p','자금 충분 가정 적용. 비용은 기록하며 부족액만 별도 가정 자금으로 분리합니다. 연구·재료·병종 조건은 면제하지 않습니다.'));
  section.append(node('p','직접 선행 연구 '+q.directPrerequisitesBefore+' → '+q.directPrerequisitesAfter+' / '+q.directPrerequisitesTotal+' · 신규 연구 '+q.newResearch+'개 · 신규 행동 '+q.newActions+'개 · 건카타 '+(q.kata?'연구 완료':'미완료')));
  section.append(node('p','총기 잡지 회수 '+q.bookRecoveries+'회 · 선택된 무료 연구: '+names(q.bookOutcomes)+' · 실제 임무 발생 및 전리품 회수 미인증'));
  const detail=node('details');detail.append(node('summary','신규 연구 '+p.newResearch.length+'개 / 남은 선행 조건'));
  detail.append(node('p',names(p.newResearch)));
  for(const b of p.blockers.filter(x=>!x.active)){
   const missing=[...b.missingDependencies.map(name),...b.missingRequires.map(name),...b.missingFunctions.map(k=>'시설 '+k),...(b.missingSample?['견본 '+name(b.missingSample)]:[])];
   detail.append(node('p',name(b.id)+' — '+(missing.join(' · ')||'별도 해금·이벤트 조건 확인 필요')));
  }
  detail.append(node('p','가정 자금 $'+q.assumedFunding.toLocaleString('en-US')+' · 연구 체크포인트 '+p.month+'개월차 · 기존 병종 육성 경로와 별도 분기'));
  section.append(detail);root.append(section);
 }
 if(index.collection){
  const p=index.collection,q=p.summary,section=node('section',null,{class:'scope-note'});
  section.append(node('h3','V185 · 총기 잡지 수집 및 선장 승급'));
  section.append(node('p','총기 잡지 무료 연구 '+(q.bookTotal-q.bookMissingAfter)+'/'+q.bookTotal+' · 수집 조건 '+q.finishBefore+' → '+q.finishAfter+'/'+q.finishTotal+' · 총기 수집 트로피 '+(q.trophy?'완료':'미완료')+' · 건카타 선행 '+q.kataPrerequisites+'/'+q.kataTotal));
  section.append(node('p','신규 연구 '+q.newResearch+'개 · 행동 '+q.newActions+'개 · 잡지 회수 '+q.bookRecoveries+'회 / 소비 '+q.bookConsumed+'개 · 후원 이벤트 '+q.sponsorEvents+'회 · 현상금 보상 '+q.prizes.length+'개'));
  section.append(node('p','집중 연구 월 '+p.batchScore.month+'개월차 · 연구·이벤트 점수 '+p.batchScore.researchAndEventScore.toLocaleString('en-US')+' + 기본 '+p.batchScore.baseBonus+' = '+q.rank4Score.toLocaleString('en-US')+' / 5,000 · 선장 4단계 '+(q.rank4?'완료':'미완료')+' · 선장 5단계 '+(q.rank5?'완료':'미완료')));
  section.append(node('p','별도 가정 자금 $'+q.assumedFunding.toLocaleString('en-US')+' · 실제 수입으로 계산하지 않음. 임무·후원 발생, 선택 연구 보상과 월내 완료는 조건부이며 실제 전투 및 소요 기간 미인증.'));
  const detail=node('details');
  detail.append(node('summary','현상금 보상 및 남은 연구 조건'),node('p','획득 보상: '+names(q.prizes)),node('p','신규 연구: '+names(p.newResearch)));
  for(const b of p.blockers.filter(x=>!x.active)){
   const missing=[...b.missingDependencies.map(name),...b.missingRequires.map(name),...b.missingFunctions.map(k=>'시설 '+k),...(b.missingSample?['견본 '+name(b.missingSample)]:[]),...(b.minimumScore?['별도 월간 점수 '+b.minimumScore]:[])];
   detail.append(node('p',name(b.id)+' — '+(missing.join(' · ')||'별도 해금 조건 확인 필요')));
  }
  section.append(detail);root.append(section);
 }
 let page=0;const size=25;
 function refresh(reset=false){
  if(reset)page=0;
  const rows=rowsFor(d,{branch:branch.value,origin:origin.value,query:query.value,partialOnly:partial.checked,difficultyMatch:same.checked},index);
  const pages=Math.max(1,Math.ceil(rows.length/size));page=Math.min(page,pages-1);
  const b=index.branches.get(branch.value),cp=b.checkpoint;
  checkpoint.textContent=cp?.version>=176?'V'+cp.version+' · 신규 행동 '+cp.newActions+'개 · 신규 연구 '+cp.newResearch+'개 · '+(cp.decision?'권능 거부 선택 · 독립 분기':'권능 선택 미정 · 공통 경로')+' · 노움 고문서 '+cp.tomes+'/5 · 박물관 '+cp.museumDone+'/'+cp.museumTotal+' · 문화인 훈련 '+cp.cultureDone+'/'+cp.cultureTotal+' · 훈련 재료 '+cp.cultureStock+'/25개 · 금속 방어구 '+(cp.metalArmor?'연구 완료':'미완료')+(cp.version>=177?' · 문화인 적용 '+cp.cultureApplications+'개 · 연결 목표 '+cp.linkedGoals+'개':'')+' · 조건부 재생 결과':cp?'V'+cp.version+' · 신규 행동 '+cp.newActions+'개 · 신규 활성 연구 '+cp.newResearch+'개 · GDX '+cp.gdx.length+'/6 · 도서관 '+(cp.library?'건설':'미건설')+' · 마법기술 개론 '+(cp.magitech?'완료':'미완료')+' · 사이오닉 교감 '+cp.psiDone+'/'+cp.psiTotal+' · 섹토위드 재고 '+cp.weed+'개'+(cp.version>=174?' · 신규 시설 '+names(cp.facilities)+' · 부분 경로 '+cp.partialRoutes+'개'+(cp.version>=175?' · 검투사 적용 목표 '+cp.gladiatorGoals+'개':''):'')+' · 조건부 재생 결과':'선택한 분기의 독립 체크포인트 · '+b.actionCount+'개 누적 행동';
  if(cp?.version>=178)checkpoint.textContent+=' · 약리학/심문 경로 · 심문 '+(cp.interrogation?'완료':'미완료')+' · 아카데미 의학 '+(cp.academyMedicine?'완료':'미완료')+' · 돌연변이 생리학 '+(cp.mutantPhysiology?'완료':'미완료')+' · MED '+(cp.medicalFacilityExisting?'기존 시설 확보':'미확보');
  if(cp?.version>=179)checkpoint.textContent+=' · 자동차 절도단 '+(cp.contactCarThieves?'접촉':'미접촉')+' · 라퓨타 '+(cp.laputa?'완료':'미완료')+' · 은행 우호 '+(cp.bankFavor?'완료':'미완료')+' · 선장 3단계 '+(cp.rank3?'완료':'미완료');
  if(cp?.version>=180)checkpoint.textContent+=' · 기본 트로피 '+(cp.basicTrophy?'완료':'미완료')+' · 조건부 월간 점수 '+cp.rank3Score+'/'+cp.rank3ScoreMin+' (실제 게임 점수 미인증)';
  if(d.profileTrainingVersion>=181)checkpoint.textContent+=' · 추가 병종 '+index.profileRoutes.size+'종 · 신규 훈련 '+[...index.profileRoutes.values()].reduce((n,p)=>n+p.trainingApplied.length,0)+'회';
  if(d.profileGrowthVersion>=182)checkpoint.textContent+=' · V182 성장 경로 '+index.profileGrowthRoutes.size+'개 · 후속 훈련 '+[...index.profileGrowthRoutes.values()].reduce((n,p)=>n+p.newTraining.length,0)+'회 (조건부)';
  if(d.profilePromotionVersion>=183)checkpoint.textContent+=' · V183 승급 경로 '+index.profilePromotionRoutes.size+'개 · 성직자 훈련 '+[...index.profilePromotionRoutes.values()].reduce((n,p)=>n+p.newTraining.length,0)+'회 (조건부)';
  if(d.profileWeaponResearchVersion>=184)checkpoint.textContent+=' · V184 건카타 선행 '+index.weapon.summary.directPrerequisitesAfter+'/'+index.weapon.summary.directPrerequisitesTotal+' · 신규 연구 '+index.weapon.summary.newResearch+'개 (조건부)';
  if(d.profileCollectionVersion>=185)checkpoint.textContent+=' · V185 총기 수집 '+index.collection.summary.finishAfter+'/'+index.collection.summary.finishTotal+' · 건카타 선행 '+index.collection.summary.kataPrerequisites+'/'+index.collection.summary.kataTotal+' · 선장 4단계 '+(index.collection.summary.rank4?'완료':'미완료')+' (조건부)';
  counter.textContent=rows.length+'개 목표 · '+(BRANCH_LABELS[branch.value]||branch.value)+' 단독 · 최종 인증 0건';
  pageLabel.textContent=(page+1)+' / '+pages;prev.disabled=page===0;next.disabled=page+1>=pages;tbody.replaceChildren();
  for(const r of rows.slice(page*size,(page+1)*size)){
   const row=node('tr'),g=r.goal,group=r.group,b=r.branch,a=r.acq,m=a.missing;
   const c1=node('td'),title=node('strong',name(g.body)),meta=node('p',name(group.origin)+' · 목표 난이도 '+g.difficulty+(r.difficultyMatch?'':' (불일치)'));
   const detail=node('details'),summary=node('summary','목표 ID / 원래 훈련 순서');detail.append(summary,node('p',g.id),node('p',names(group.transformations)));c1.append(title,meta,detail);
   const c2=node('td',traits(g.traits)),c3=node('td');c3.append(node('strong',r.met+' / '+r.total),node('p','미완료: '+names(b.missing)));
   if(b.disabled.length)c3.append(node('p','현재 분기에서 비활성: '+names(b.disabled)));
   const c4=node('td');c4.append(node('p',a.originAlreadyRecruited?'이 분기에서 해당 출생처 고용 이력 있음':'해당 출생처 고용 이력 없음'));
   const shortage=[...(m.research||[]).map(x=>'연구 '+name(x)),...(m.functions||[]).map(x=>'시설 '+x),...Object.entries(m.items||{}).map(([k,v])=>name(k)+' '+v+'개'),...(m.funds?['자금 $'+m.funds.toLocaleString('en-US')]:[])];
   c4.append(node('p','현재 신규 획득 부족: '+(shortage.join(' · ')||'기록된 부족 없음')));
   const c5=node('td');
   if(r.partial){const p=r.partial,det=node('details');det.append(node('summary','조건부 적용 '+p.applied.length+'회 · '+name(p.body)),node('p','시술: '+names(p.applied)),node('p','실제 모델 특성: '+traits(p.traits)),node('p','조건부 성장 수치: '+p.statKeys.map((k,i)=>(d.statLabels?.[k]||k)+' '+p.effective[i]).join(' · ')),node('p','선택한 분기에서 별도 재생한 부분 경로입니다. 최종 육성 목표를 달성했다는 뜻이 아닙니다.'));c5.append(det);}
   else c5.textContent='부분 적용 이력 없음';
   row.append(c1,c2,c3,c4,c5);tbody.append(row);
  }
  if(!rows.length){const empty=node('tr');empty.append(node('td','조건에 맞는 목표가 없습니다.',{colspan:5}));tbody.append(empty);}
 }
 for(const x of [branch,origin,partial,same])x.addEventListener('change',()=>refresh(true));
 query.addEventListener('input',()=>refresh(true));prev.addEventListener('click',()=>{page--;refresh();});next.addEventListener('click',()=>{page++;refresh();});
 status.textContent=d.preservedGoals+'개 기존 목표 · '+d.groups.length+'개 육성 그룹 · '+d.branches.length+'개 독립 분기 · '+d.goals.filter(g=>g.partialRoute||g.hybridPartialRoute||g.culturePartialRoute).length+'개 고유 목표의 부분 적용 이력 · 추가 병종 '+index.profileRoutes.size+'종 · 최종 인증 0건';
 refresh(true);
}
if(typeof document!=='undefined'){
 const panel=document.getElementById('forwardTraitProgress');if(panel)loadPanel(panel);
}
