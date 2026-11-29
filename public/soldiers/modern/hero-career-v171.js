// Conditional production evidence only; never insert into certified maxima.
const paths=['v165-tu105-run1/v165-extension-route.json','v169-gold-run2/v169-extension-route.json'];
const base=new URL('../../data/career-batches/',import.meta.url);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const keys=['tu','stamina','health','bravery','reactions','firing','throwing','strength','psiStrength','psiSkill','melee','mana'];
const specs=[{version:165,branch:'STR_REJECT_THE_POWER',label:'권능 거부',actionHash:'81c23a597541e8beefefe54a582abafcab24050f0bb8ff874806f76b23f2a843'},{version:169,branch:'STR_EMBRACE_THE_POWER',label:'권능 수용',actionHash:'1fb0c6f768745aaa29b08759d297a3fbac8d4161e4f68984defcebf1a2f355b1'}];
export function normalizeCareer(route,spec,data,report){
 if(route.version!==spec.version||route.actionHash!==spec.actionHash||route.sourceFingerprint!==data.meta.source.metadataSha256||route.conditionalModel!==true||route.gameCertified!==false||!Array.isArray(route.actions)||route.actions.length!==route.actionCount)throw Error('육성 경로 메타데이터 불일치');
 const birth=route.actions.find(a=>a.type==='conditionalHeroBirthV165'&&a.soldier==='origin');
 if(!birth||!data.profiles.some(p=>p.id===birth.profile))throw Error('출생처 연결 실패');
 const branches=route.actions.filter(a=>a.type==='research'&&specs.some(s=>s.branch===a.id));
 if(branches.length!==1||branches[0].id!==spec.branch)throw Error('권능 분기 충돌');
 if(!keys.every(k=>Number.isFinite(route.permanentStats?.[k])&&Number.isFinite(route.raw?.[k]))||keys.reduce((s,k)=>s+route.permanentStats[k],0)!==route.finalSum)throw Error('능력치 합계 불일치');
 const history=route.actions.filter(a=>a.type==='transform'&&a.soldier==='origin').map(a=>a.transform);
 if(!Array.isArray(route.history)||route.history.some(id=>!history.includes(id)))throw Error('훈련 이력 불일치');
 if(report&&(report.actionHash!==route.actionHash||report.sourceFingerprint!==route.sourceFingerprint||report.gameCertified!==false||report.finalSum!==route.finalSum))throw Error('생산 보고서 불일치');
 const research=route.completedResearch??report?.completedResearch;
 return {...spec,profile:birth.profile,birthTu:birth.tuRoll,otherStatsBand:birth.otherStatsBand,stats:route.permanentStats,raw:route.raw,total:route.finalSum,actionCount:route.actionCount,history:route.history,researchCount:Array.isArray(research)?new Set(research).size:null,actions:route.actions};
}
export function pareto(rows){return rows.filter(a=>!rows.some(b=>b!==a&&b.total>=a.total&&b.stats.tu>=a.stats.tu&&(b.total>a.total||b.stats.tu>a.stats.tu)));}
export async function mountHeroCareer(data,{openTraining,names={}}={}){
 const anchor=document.getElementById('originMaxima');if(!anchor||document.getElementById('heroCareerEvidence'))return;
 const root=document.createElement('section');root.id='heroCareerEvidence';root.className='card';root.textContent='영웅 정방향 육성 생산 자료 읽는 중…';anchor.before(root);
 const read=async path=>{const r=await fetch(new URL(path,base));if(!r.ok)throw Error('HTTP '+r.status);return r.json();};
 const settled=await Promise.allSettled(paths.map(async(p,i)=>normalizeCareer(await read(p),specs[i],data,i===0?await read('v165-tu105-run1/v165-production-report.json'):null)));
 const rows=settled.flatMap((x,i)=>x.status==='fulfilled'?[{...x.value,path:paths[i]}]:[]);
 const errors=settled.flatMap((x,i)=>x.status==='rejected'?['V'+specs[i].version+' '+x.reason.message]:[]);
 const label=id=>names[id]||data.transformations.find(t=>t.id===id)?.koName||id;
 const frontier=new Set(pareto(rows));
 root.innerHTML='<h2>영웅 · 정방향 육성 생산 경로</h2><p class="scope-note">실제 저장된 조건부 생산 결과. 기존 전체 병종 최대치·인증 경로 집계에는 합산하지 않습니다. 권능 수용/거부는 별개 경로이며 월별 이벤트·출생 RNG 등 가정이 있습니다.</p>'+ (errors.length?'<p role="status">'+esc(errors.join(' / '))+'</p>':'')+
 (rows.length?'<div class="table-wrap"><table><thead><tr><th>구분</th>'+rows.map(r=>'<th>V'+r.version+' · '+esc(r.label)+'</th>').join('')+'</tr></thead><tbody>'+[['행동 수',r=>r.actionCount],['완료 연구',r=>r.researchCount??'미확인'],['출생 TU',r=>r.birthTu],['영구 능력치 합계',r=>r.total],...keys.map(k=>[data.statLabels[k]||k,r=>r.stats[k]+' (원시 '+r.raw[k]+')']),['훈련·변신',r=>r.history.length],['비교 결과',r=>frontier.has(r)?'두 지표 비지배 경로':'비교 대상 내 지배됨']].map(([k,f])=>'<tr><th scope="row">'+esc(k)+'</th>'+rows.map(r=>'<td>'+esc(f(r))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'')+
 rows.map(r=>'<details data-career-version="'+r.version+'"><summary>V'+r.version+' · 훈련 순서 및 연구 행동 '+r.actionCount+'단계</summary><p>적용된 훈련:</p><ol>'+r.history.map(id=>'<li><button type="button" data-hero-training="'+esc(id)+'">'+esc(label(id))+'</button></li>').join('')+'</ol><p><a href="'+esc(new URL(r.path,base).href)+'">전체 생산 JSON 원본</a></p><label>행동 검색 <input type="search" data-hero-search placeholder="연구 ID · 이름 · 행동 종류"></label><div data-hero-actions></div></details>').join('');
 function draw(d){const r=rows.find(x=>String(x.version)===d.dataset.careerVersion);const q=d.querySelector('[data-hero-search]').value.trim().toLowerCase();const hits=r.actions.map((a,i)=>({a,i})).filter(({a})=>[JSON.stringify(a),label(a.id||a.research||a.transform||'')].some(v=>String(v).toLowerCase().includes(q)));d.querySelector('[data-hero-actions]').innerHTML='<p>'+hits.length+'건 · 원래 순번 유지</p><ol>'+hits.slice(0,200).map(({a,i})=>'<li value="'+(i+1)+'">'+esc(a.type)+' · '+esc(label(a.id||a.research||a.transform||a.event||a.profile||''))+'</li>').join('')+'</ol>'+(hits.length>200?'<p>앞 200건 표시. 검색 또는 전체 JSON으로 확인.</p>':'');}
 root.querySelectorAll('[data-career-version]').forEach(d=>{d.addEventListener('toggle',()=>{if(d.open)draw(d)});d.querySelector('[data-hero-search]').addEventListener('input',()=>draw(d));});
 root.addEventListener('click',e=>{const b=e.target.closest?.('[data-hero-training]');if(b)openTraining?.(b.dataset.heroTraining);});
}
