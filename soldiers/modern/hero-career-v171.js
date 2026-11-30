// X-Piratez v.o2: link preserved hero routes and their production/monthly evidence to the unified Soldier DB.
// Share the unified table without promoting conditional evidence.
const base=new URL('../../data/career-batches/',import.meta.url);
const specs=[
 {version:165,branch:'STR_REJECT_THE_POWER',label:'권능 거부',actionHash:'81c23a597541e8beefefe54a582abafcab24050f0bb8ff874806f76b23f2a843',folder:'v165-tu105-run1',route:'v165-extension-route.json',report:'v165-production-report.json'},
 {version:169,branch:'STR_EMBRACE_THE_POWER',label:'권능 수용',actionHash:'1fb0c6f768745aaa29b08759d297a3fbac8d4161e4f68984defcebf1a2f355b1',folder:'v169-gold-run2',route:'v169-extension-route.json',report:'v169-production-report.json',ledger:'v169-monthly-research-ledger.json'}
];
const keys=['tu','stamina','health','bravery','reactions','firing','throwing','strength','psiStrength','psiSkill','melee','mana'];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=x=>Array.isArray(x)?x:[];
const same=(a,b)=>keys.every(k=>Number(a?.[k])===Number(b?.[k]));
const labelOf=(id,data,names={})=>names[id]||data.transformations?.find(t=>t.id===id)?.koName||data.soldiers?.find(t=>t.id===id)?.koName||id;
async function readJson(path){
 const response=await fetch(new URL(path,base),{cache:'no-cache'});
 if(!response.ok)throw Error(path+' HTTP '+response.status);
 return response.json();
}
export function normalizeCareer(route,spec,data,report,ledger=null){
 if(route.version!==spec.version||route.actionHash!==spec.actionHash||route.sourceFingerprint!==data.meta.source.metadataSha256||route.conditionalModel!==true||route.gameCertified!==false||!Array.isArray(route.actions)||route.actions.length!==route.actionCount)throw Error('육성 경로 메타데이터 불일치');
 const birth=route.actions.find(a=>a.type==='conditionalHeroBirthV165'&&a.soldier==='origin');
 const profile=data.profiles.find(p=>p.id===birth?.profile);
 if(!birth||!profile)throw Error('출생처 연결 실패');
 const branches=route.actions.filter(a=>a.type==='research'&&specs.some(s=>s.branch===a.id));
 if(branches.length!==1||branches[0].id!==spec.branch)throw Error('권능 분기 충돌');
 if(!keys.every(k=>Number.isFinite(route.permanentStats?.[k])&&Number.isFinite(route.raw?.[k]))||keys.reduce((s,k)=>s+route.permanentStats[k],0)!==route.finalSum)throw Error('능력치 합계 불일치');
 const actionsHistory=route.actions.filter(a=>a.type==='transform'&&a.soldier==='origin').map(a=>a.transform);
 if(!Array.isArray(route.history)||route.history.length!==actionsHistory.length||route.history.some((id,i)=>id!==actionsHistory[i]))throw Error('변신 행동과 최종 이력 불일치');
 if(!report||report.version!==route.version||report.actionHash!==route.actionHash||report.sourceFingerprint!==route.sourceFingerprint||report.gameCertified!==false||report.finalSum!==route.finalSum||!same(report.permanentStats,route.permanentStats))throw Error('생산 보고서와 경로 결과 불일치');
 const research=route.completedResearch??report.completedResearch;
 if(!Array.isArray(research))throw Error('완료 연구 목록 누락');
 if(ledger){
  if(ledger.sourceFingerprint!==route.sourceFingerprint||ledger.recordedActions!==route.actionCount||ledger.currentMonth!==report.month||ledger.gameCertified!==false)throw Error('월별 연구 원장과 생산 경로 불일치');
 }
 return {...spec,profileId:profile.id,profileName:profile.sourceKoName||profile.sourceEnName||profile.id,birthTu:birth.tuRoll,otherStatsBand:birth.otherStatsBand,stats:route.permanentStats,raw:route.raw,total:route.finalSum,actionCount:route.actionCount,history:route.history,researchCount:new Set(research).size,researchIds:research,actions:route.actions,report,ledger};
}
export function pareto(rows){
 return rows.filter(a=>!rows.some(b=>b!==a&&b.total>=a.total&&b.stats.tu>=a.stats.tu&&(b.total>a.total||b.stats.tu>a.stats.tu)));
}
// Import conditional production evidence into the existing career table.
export function projectHeroCareerRow(record,data){
 const profile=data.profiles.find(p=>p.id===record.profileId);
 if(!profile?.soldierType)throw Error('출생 병종 미연결');
 let body=profile.soldierType;
 const transformations=new Map(data.transformations.map(t=>[t.id,t]));
 for(const id of record.history){
  const t=transformations.get(id);
  if(!t||t.createsClone||t.producedItem)throw Error('동일 대원 최종 병종 미해결: '+id);
  body=t.producedSoldierType||body;
 }
 if(!data.soldiers.some(s=>s.id===body))throw Error('최종 병종 미연결: '+body);
 const id='production:'+record.actionHash;
 return {id,key:id,hash:record.actionHash,origin:record.profileId,body,branch:null,
  powerChoice:record.branch,source:'production',order:record.history.slice(),
  traits:null,rank:null,medals:null,difficulties:[],current:keys.map(k=>record.stats[k]),cap:null,
  certified:false,complete:false,modelComplete:false,globalOptimal:false,actualGameCertified:false,
  production:{actions:record.actions,actionCount:record.actionCount,researchCount:record.researchCount,
   raw:record.raw,birthTu:record.birthTu,otherStatsBand:record.otherStatsBand,
   choice:record.branch,routePath:'data/career-batches/'+record.folder+'/'+record.routeName,
   reportPath:'data/career-batches/'+record.folder+'/'+record.reportName,
   ledgerPath:record.ledgerName?'data/career-batches/'+record.folder+'/'+record.ledgerName:null}};
}
export async function loadHeroCareerRows(data){
 const settled=await Promise.allSettled(specs.map(async spec=>{
  const folder=spec.folder+'/';
  const [route,report,ledger]=await Promise.all([readJson(folder+spec.route),readJson(folder+spec.report),spec.ledger?readJson(folder+spec.ledger):Promise.resolve(null)]);
  return projectHeroCareerRow({...normalizeCareer(route,spec,data,report,ledger),folder:spec.folder,routeName:spec.route,reportName:spec.report,ledgerName:spec.ledger},data);
 }));
 return {rows:settled.flatMap(x=>x.status==='fulfilled'?[x.value]:[]),
  errors:settled.flatMap((x,i)=>x.status==='rejected'?['영웅 '+specs[i].label+' 생산 원장 미연결: '+x.reason.message]:[])};
}
