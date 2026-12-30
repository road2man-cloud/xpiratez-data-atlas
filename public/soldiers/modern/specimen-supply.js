// Explicit, conditional store acquisitions for the common chronology replay.
// Only the indexed research/function/price gates are modeled. Actual stock,
// country, monthly quotas and adjusted prices are NOT certified.
const list=x=>Array.isArray(x)?x:typeof x==='string'?[x]:[];
const unique=x=>[...new Set(x)];
const own=(o,id)=>Number(o?.[id]||0);
const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
// Logical research routes intentionally ignore money, but never infer items
// or base functions from a cash allowance. Keep this exception narrow.
export function isAbstractFundsStep(step){
 return step?.type==='externalInputs'&&step.assumption===true&&typeof step.reason==='string'&&!!step.reason.trim()&&
   !Object.hasOwn(step,'mapLootEvidence')&&step.items!=null&&typeof step.items==='object'&&!Array.isArray(step.items)&&
   Object.keys(step.items).length===0&&Array.isArray(step.functions)&&step.functions.length===0&&
   Number.isSafeInteger(step.funds)&&step.funds>0&&step.funds<=1000000000;
}
export function specimenPurchase(data,item,count){
 const s=data.itemSupply?.[item];
 if(!s?.exists||!valid(count)||!Number.isSafeInteger(s.buyCost)||s.buyCost<=0)return null;
 // Country and additional opaque requirements must be dealt with separately.
 const extra=s.buyRequirements;
 if(s.buyRequiresCountry||extra!=null&&(Array.isArray(extra)?extra.length:typeof extra==='object'?Object.keys(extra).length:!!extra))return null;
 const fields=[s.generalRequires,s.buyRequires,s.buyRequiresBaseFunc];
 if(fields.some(x=>x!=null&&(!Array.isArray(x)||x.some(id=>typeof id!=='string'))))return null;
 const cost=s.buyCost*count;if(!Number.isSafeInteger(cost)||cost>1000000000)return null;
 return {item,count,cost,research:unique([...list(s.generalRequires),...list(s.buyRequires)]),functions:unique(list(s.buyRequiresBaseFunc))};
}
export function applySpecimenPurchase(world,step,data){
 const p=specimenPurchase(data,step.item,step.count);
 const fail=reason=>({ok:false,world,reason});
 if(!p||step.assumeAvailability!==true)return fail('구매 규칙 또는 상점 공급·가격 가정 미확인');
 if(world.pendingFree)return fail('무료 지급 처리 전 구매 불가');
 const missing=p.research.filter(id=>!world.researched.has(id)||world.disabled.has(id));
 if(missing.length)return fail('구매 선행 연구 미완료/폐쇄: '+missing.join(', '));
 if(p.functions.some(id=>!world.baseFunctions.has(id)))return fail('구매 기지 기능 미확보');
 if(!Number.isSafeInteger(world.funds)||world.funds<p.cost)return fail('구매 기준 자금 부족');
 const total=own(world.items,p.item)+p.count;if(!Number.isSafeInteger(total)||total<1)return fail('구매 재고 범위 오류');
 const next=structuredClone(world);next.items[p.item]=total;next.funds-=p.cost;
 return {ok:true,world:next,assumed:true,notes:['색인 구매 조건 충족: '+p.item+' ×'+p.count+' · 기본 구매가 합계 '+p.cost,'실제 상점 재고·월별 구매 한도·조정 가격·수송 완료는 가정이며 게임 구매 인증 아님']};
}
// Detect an indexed finite-only supply pool conservatively. This is NOT an
// assertion that all in-game acquisition sources have been indexed.
const finiteCache=new WeakMap();
export function indexedFiniteSupply(data,item){
 let memo=finiteCache.get(data);if(!memo){memo=new Map();finiteCache.set(data,memo);}
 if(memo.has(item))return memo.get(item);
 const s=data.itemSupply?.[item],rules=data.researchRules||{};
 let result=null;
 if(s?.exists&&!s.legacyPartialEventSupply&&!(s.buyCost>0)&&!list(s.manufacture).length&&!list(s.randomManufacture).length&&!list(s.researchGrants).length&&
    !s.mapLoot?.sourceCount&&!list(s.mapLoot?.sources).length&&!s.mapLoot?.possiblyTruncated&&list(s.eventGrants).length){
  const grants=[];let complete=true;
  for(const g of s.eventGrants){
   const fixed=list(g.grants);
   const scripts=list(g.scriptIds);
   const routes=new Map(list(g.scriptRoutes).map(x=>[x.script,x]));
   const awards=new Set(list(g.directResearchAwards));
   for(const [id,rows] of Object.entries(data.eventResearchSources||{}))for(const e of list(rows))if(e.event===g.event){
    awards.add(id);for(const script of list(e.scripts))routes.set(script.script,script);
   }
   const viable=scripts.map(id=>routes.get(id));
   if(!fixed.length||fixed.some(x=>!['every','everyMulti'].includes(x.mode)||!valid(x.count))||!scripts.length||viable.some(x=>!x)){complete=false;break;}
   const live=viable.filter(x=>x.executionOdds!==0);
   if(!live.length||live.some(x=>!['oneTimeRandom','oneTimeSequential'].includes(x.mode)&&!list(x.researchNegative).some(id=>awards.has(id)&&rules[id]&&!rules[id].repeatable&&!Object.values(rules).some(r=>list(r.reenables).includes(id))))){complete=false;break;}
   const qty=fixed.reduce((a,x)=>a+x.count,0);
   grants.push({event:g.event,qty,maxOccurrences:new Set(live.map(x=>x.script)).size});
  }
  if(complete&&grants.length)result={grants,cap:grants.reduce((a,g)=>a+g.qty*g.maxOccurrences,0)};
 }
 memo.set(item,result);return result;
}

// A fixed map placement is evidence for a CONDITIONAL recovery assumption,
// not an executed mission or a reward. Old indexes omit zero-weight buckets,
// so only explicitly recorded positive months are used, never extrapolated.
const mapKeys=['item','terrain','block','deployment','mission','script'];
const deploymentKeys=['item','deployment','mission','script','race','wave','deploymentRow'];
// Keep legacy recurring placement/month keys unchanged. A bounded quest
// supplies at most one indexed equipment recovery or capture per item per campaign.
const deploymentPlacement=p=>p==='deploymentItemSet'||p==='deploymentLiveCapture';
// Original v.o2 prison quest: Planet.rul 18640-18648, Mapscripts.rul
// 2990-3015, Factions.rul 32964-32977 and 60386-60408.
// This exact fixed-map receipt is deliberately bounded to one per campaign.
// The complete original mission weights are 0:100 with no lastMonth, and
// mission completion closes the script. Other legacy projections may omit
// zero-weight buckets; never extrapolate them.
const prisonDatabaseReceipt=e=>e?.item==='STR_GDX_005'&&
 (e.placement??'fixedOnBlock')==='fixedOnBlock'&&e.terrain==='GDX_PRISON'&&e.block==='ABASE_03'&&
 e.deployment==='STR_LOC_GDX_PRISON'&&e.mission==='STR_LOC_GDX_PRISON'&&e.script==='gdxPrisonMission';
function verifiedPrisonDatabasePath(data,source,path,evidence){
 const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const selector=source.selectors?.[0];
 return prisonDatabaseReceipt(evidence)&&data.meta?.mod?.version==='v.o2'&&
  data.meta?.source?.metadataSha256==='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'&&
  source.placement==='fixedOnBlock'&&source.count===1&&source.mapScript==='GDX_PRISON'&&
  source.blockWidth===20&&source.blockLength===20&&source.blockSelection==='soleCandidateForAddBlock'&&
  source.selectors?.length===1&&selector?.step===4&&selector.type==='addBlock'&&selector.groups===7&&
  selector.size===2&&selector.executions===1&&selector.candidateCount===1&&selector.soleCandidate===true&&
  source.missionPathsTruncated===false&&source.missionPaths?.length===1&&
  path.executionOdds===100&&path.firstMonth===0&&path.lastMonth===null&&
  exact(path.monthWeights,[{month:0,weight:100}])&&
  exact(path.researchPositive,['STR_GDX_004'])&&exact(path.researchNegative,['STR_LOC_GDX_PRISON_DONE'])&&
  exact(path.itemPositive,[])&&exact(path.itemNegative,[]);
}
const residenceBookReceipt=e=>e?.item==='STR_BOOK_OF_SORCERY'&&
 (e.placement??'fixedOnBlock')==='fixedOnBlock'&&e.terrain==='GDX_HOUSE'&&e.block==='GDX_HOUSE'&&
 e.deployment==='STR_LOC_GDX_HOUSE'&&e.mission==='STR_LOC_GDX_CANYON_OF_DEATH'&&e.script==='gdxResidenceMission';

// Narrow immutable, raw-backed B35 projection bundle; no extrapolation to
// other missions, arbitrary months, or source versions. Object key ordering
// is immaterial; all array contents and relevant data fields must match.
const residenceExpected={"bounty":{"initialDeployment":"STR_LOC_GDX_CANYON_OF_DEATH","secondStage":"STR_LOC_GDX_HOUSE","script":"gdxResidenceMission","trigger":"STR_GDX_104","successResearch":"STR_LOC_GDX_HOUSE_DONE","bounty":"STR_FOWLER_SWORD","count":1,"book":"STR_BOOK_OF_SORCERY"},"mission":[{"deployment":"STR_LOC_GDX_HOUSE","reward":"mission-success","startingCondition":"STR_STARCON_NOLANDTANKS","scripts":[{"script":"gdxResidenceMission","firstMonth":0,"lastMonth":null,"executionOdds":100,"researchPositive":["STR_GDX_104"],"researchNegative":["STR_LOC_GDX_HOUSE_DONE"],"itemPositive":[],"itemNegative":[],"facilityPositive":[],"facilityNegative":[],"otherConditions":{},"initialDeployment":"STR_LOC_GDX_CANYON_OF_DEATH","nextStages":["STR_LOC_GDX_HOUSE"]}]}],"map":{"sourceCount":1,"sources":[{"placement":"fixedOnBlock","terrain":"GDX_HOUSE","block":"GDX_HOUSE","mapScript":"MONOBLOCK_3","blockWidth":30,"blockLength":30,"count":1,"blockSelection":"soleCandidateForAddBlock","missionPathsTruncated":false,"missionPaths":[{"script":"gdxResidenceMission","firstMonth":0,"lastMonth":null,"executionOdds":100,"researchPositive":["STR_GDX_104"],"researchNegative":["STR_LOC_GDX_HOUSE_DONE"],"itemPositive":[],"itemNegative":[],"facilityPositive":[],"facilityNegative":[],"otherConditions":{},"initialDeployment":"STR_LOC_GDX_CANYON_OF_DEATH","nextStages":["STR_LOC_GDX_HOUSE"],"deployment":"STR_LOC_GDX_HOUSE","mission":"STR_LOC_GDX_CANYON_OF_DEATH","monthWeights":[{"month":0,"weight":100},{"month":34,"weight":100},{"month":35,"weight":100}]}]}],"possiblyTruncated":false}};
const residenceStable=x=>Array.isArray(x)?x.map(residenceStable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,residenceStable(x[k])])):x;
const residenceEqual=(a,b)=>JSON.stringify(residenceStable(a))===JSON.stringify(residenceStable(b));
export function residenceProjectionVerified(data){
 return data?.meta?.mod?.version==='v.o2'&&
 data?.meta?.source?.metadataSha256==='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'&&
 data.sourceItemIds instanceof Set&&data.sourceItemIds.has('STR_BOOK_OF_SORCERY')&&data.sourceItemIds.has('STR_FOWLER_SWORD')&&
 data.itemSupply?.STR_BOOK_OF_SORCERY?.exists===true&&
 residenceEqual(data.b35Residence,residenceExpected.bounty)&&
 residenceEqual(data.missionResearchSources?.STR_LOC_GDX_HOUSE_DONE,residenceExpected.mission)&&
 residenceEqual(data.itemSupply.STR_BOOK_OF_SORCERY.mapLoot,residenceExpected.map);
}
// Connect only the reviewed B35 effective projection after source/catalog admission.
// Keep original missionResearchSources and itemSupply untouched (origin report
// hashes bind the raw index). Never repair a partial or conflicting overlay.
export function prepareResidenceProjection(data){
 const source=data?.meta?.source;
 if(data?.meta?.mod?.version!=='v.o2'||source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return data;
 const pins={'Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a','Piratez_Mapscripts.rul':'3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b'};
 if(!Array.isArray(source.rules)||!Object.entries(pins).every(([file,sha256])=>source.rules.filter(x=>x.file===file).length===1&&source.rules.some(x=>x.file===file&&x.sha256===sha256)))return data;
 if(residenceProjectionVerified(data))return data;
 const house='STR_LOC_GDX_HOUSE_DONE',book='STR_BOOK_OF_SORCERY',sword='STR_FOWLER_SWORD';
 const raw=[{deployment:'STR_LOC_GDX_HOUSE',reward:'mission-success',startingCondition:null,scripts:[]}];
 if(Object.hasOwn(data,'b35Residence')||!data.itemSupply||!data.researchRules?.STR_GDX_104||!data.researchRules?.[house]||
    !(data.sourceItemIds instanceof Set)||!data.sourceItemIds.has(book)||!data.sourceItemIds.has(sword)||
    !residenceEqual(data.missionResearchSources?.[house],raw))return data;
 const existing=data.itemSupply[book];
 if(existing!=null&&(existing.exists!==true||existing.mapLoot!=null))return data;
 const effective={...data,b35Residence:structuredClone(residenceExpected.bounty),
    missionResearchSources:{...data.missionResearchSources,[house]:structuredClone(residenceExpected.mission)},
    itemSupply:{...data.itemSupply,[book]:{...existing,exists:true,mapLoot:structuredClone(residenceExpected.map)}}};
 return residenceProjectionVerified(effective)?effective:data;
}
export function mapSpecimenClaimKey(e){
 // Bounded deployment paths are alternative triggers for the same receipt.
 // Do not turn a different script or month into another campaign entitlement.
 // Legacy fixed/random placements never declare this flag.
 const deployed=deploymentPlacement(e?.placement),bounded=deployed&&e?.oncePerCampaign===true;
 // Terrain/block are not part of deployment-source validation. Ignore them
 // here too, so noncanonical decoration cannot create a second receipt.
 return JSON.stringify([e?.item,deployed?null:e?.terrain,deployed?null:e?.block,e?.deployment,e?.mission,bounded?null:e?.script,(bounded||prisonDatabaseReceipt(e)||residenceBookReceipt(e))?null:e?.month]);
}
// OXCE 8.7.1 RuleAlienMission::generateRace and RuleMissionScript
// choose the last weight bucket at or before the campaign month. Unlike
// the legacy truncated map index, the targeted deployment witness stores
// the complete selected-race buckets, including explicit zero.
function deploymentRecoveryMonth(path,currentMonth,exclude){
 const first=path.firstMonth??0,last=path.lastMonth??-1;
 if(!Number.isSafeInteger(first)||!Number.isSafeInteger(last)||!Number.isFinite(path.executionOdds)||path.executionOdds<=0||path.executionOdds>100)return null;
 const weights=[path.monthWeights,path.raceWeights];
 if(weights.some(xs=>!Array.isArray(xs)||!xs.length||xs.some(x=>!Number.isSafeInteger(x.month)||x.month<0||!Number.isFinite(x.weight)||x.weight<0)||new Set(xs.map(x=>x.month)).size!==xs.length))return null;
 const sorted=weights.map(xs=>xs.slice().sort((a,b)=>a.month-b.month));
 const start=Math.max(0,currentMonth,first);
 // Abstract waiting: inspect the actual weight boundaries, not each
 // elapsed month. A positive future interval can be arbitrarily distant.
 // Preserve the explicit lastMonth and every zero-weight bucket.
 const boundaries=[...new Set([start,...sorted.flatMap(xs=>xs.map(x=>x.month)).filter(m=>m>start&&(last<0||m<=last))])].sort((a,b)=>a-b);
 for(let i=0;i<boundaries.length;i++){
  const from=boundaries[i];
  if(last>=0&&from>last)break;
  if(!sorted.every(xs=>(xs.filter(x=>x.month<=from).at(-1)?.weight||0)>0))continue;
  // Bound only the already-claimed receipt probes within a positive
  // interval, not how far in the future the interval may start.
  const to=Math.min(from+12,boundaries[i+1]===undefined?Infinity:boundaries[i+1]-1,last<0?Infinity:last);
  for(let month=from;month<=to;month++)if(!exclude(month))return month;
 }
 return null;
}

export function mapSpecimenRoutes(data,item,count,currentMonth=0,{excludeEvidence=()=>false,allowPartial=false}={}){
 if(!valid(count)||!Number.isSafeInteger(currentMonth)||currentMonth<0)return [];
 const out=[],seen=new Set(),s=data.itemSupply?.[item];
 if(!s?.exists)return out;
 for(const source of list(s.mapLoot?.sources)){
  if(deploymentPlacement(source.placement)){
   // Equipment and a live capture are distinct conditional witnesses.
   // A live capture is limited to one identified unit in a bounded quest.
   const capture=source.placement==='deploymentLiveCapture';
   if(source.count!==1||(!allowPartial&&count!==1)||
      (capture?(source.oncePerCampaign!==true||source.captureUnit!==item||!Number.isSafeInteger(source.captureRank)||source.captureRank<0):
       (!Array.isArray(source.itemLevels)||JSON.stringify(source.itemLevels)!=='[0,1,2,3,4]'))||
      !Number.isSafeInteger(source.deploymentRow)||source.deploymentRow<1)continue;
   for(const path of list(source.missionPaths)){
    const evidence={item,placement:source.placement,deployment:source.deployment,deploymentRow:source.deploymentRow,
      mission:path.mission,script:path.script,race:path.race,wave:path.wave,...(source.oncePerCampaign===true?{oncePerCampaign:true}:{}),
      ...(capture?{captureUnit:source.captureUnit,captureRank:source.captureRank}:{})};
    if(path.deployment!==source.deployment||!Number.isSafeInteger(path.wave)||path.wave<1||
       ['item','deployment','mission','script','race'].some(k=>typeof evidence[k]!=='string'||!evidence[k]))continue;
    const fields=['researchPositive','researchNegative','itemPositive','itemNegative'];
    if(fields.some(k=>path[k]!=null&&(!Array.isArray(path[k])||path[k].some(id=>typeof id!=='string'||!id))))continue;
    const month=deploymentRecoveryMonth(path,currentMonth,m=>excludeEvidence({...evidence,month:m}));
    if(month===null)continue;
    const row={evidence:{...evidence,month},...Object.fromEntries(fields.map(k=>[k,list(path[k])])),...(allowPartial?{quantity:1}:{})};
    const key=JSON.stringify(row);if(!seen.has(key)){seen.add(key);out.push(row);}
   }
   continue;
  }
  const random=source.placement==='randomOnBlock';
  const quantity=random?1:Math.min(count,source.count);
  // A positive indexed draw proves a possible outcome, not guaranteed loot.
  // Limit random placements to one item per source/month, independently of
  // draw count; never extrapolate an omitted month or credit an entire pool.
  if(random){
   if((!allowPartial&&count!==1)||!list(source.draws).some(d=>valid(d?.itemDraws)&&valid(d?.occurrences)&&valid(d?.poolLength)&&d.occurrences<=d.poolLength))continue;
  }else if(source.placement!=='fixedOnBlock'||!valid(source.count)||(!allowPartial&&source.count<count))continue;
  for(const path of list(source.missionPaths)){
   const evidence={item,terrain:source.terrain,block:source.block,deployment:path.deployment,mission:path.mission,script:path.script};
   if(mapKeys.some(k=>typeof evidence[k]!=='string'||!evidence[k]))continue;
   if(random)evidence.placement='randomOnBlock';
   if(!Number.isFinite(path.executionOdds)||path.executionOdds<=0||path.executionOdds>100)continue;
   const first=path.firstMonth??0,last=path.lastMonth??-1;
   if(!Number.isSafeInteger(first)||!Number.isSafeInteger(last))continue;
   const provenPrison=verifiedPrisonDatabasePath(data,source,path,evidence);
   const month=provenPrison?(excludeEvidence({...evidence,month:currentMonth})?undefined:currentMonth):list(path.monthWeights).filter(x=>Number.isSafeInteger(x.month)&&x.month>=Math.max(0,first,currentMonth)&&(last<0||x.month<=last)&&Number.isFinite(x.weight)&&x.weight>0).map(x=>x.month).sort((a,b)=>a-b).find(month=>!excludeEvidence({...evidence,month}));
   // A claimed eligible month must not hide a later explicitly indexed month.
   // The default (replay validation) still checks the earliest positive month.
   if(month===undefined)continue;
   const fields=['researchPositive','researchNegative','itemPositive','itemNegative'];
   if(fields.some(k=>path[k]!=null&&(!Array.isArray(path[k])||path[k].some(id=>typeof id!=='string'||!id))))continue;
   const row={evidence:{...evidence,month},...Object.fromEntries(fields.map(k=>[k,list(path[k])])),...(allowPartial?{quantity}:{})};
   const key=JSON.stringify(row);if(!seen.has(key)){seen.add(key);out.push(row);}
  }
 }
 return out.sort((a,b)=>a.evidence.month-b.evidence.month);
}
export function sameMapSpecimenSource(a,b){
 if(deploymentPlacement(a?.placement)||deploymentPlacement(b?.placement))
  return !!a&&!!b&&a.placement===b.placement&&(a.oncePerCampaign===true)===(b.oncePerCampaign===true)&&deploymentKeys.every(k=>a[k]===b[k])&&
   (a.placement!=='deploymentLiveCapture'||(a.captureUnit===b.captureUnit&&a.captureRank===b.captureRank));
 return !!a&&!!b&&a.oncePerCampaign!==true&&b.oncePerCampaign!==true&&mapKeys.every(k=>a[k]===b[k])&&(a.placement??'fixedOnBlock')===(b.placement??'fixedOnBlock');
}
export function checkMapSpecimenAssumption(world,step,data){
 const e=step.mapLootEvidence,entries=Object.entries(step.items||{});
 if(e?.item==='STR_BOOK_OF_SORCERY'&&(data.meta?.mod?.version==='v.o2'||data.b35Residence!=null||e.deployment==='STR_LOC_GDX_HOUSE'||e.mission==='STR_LOC_GDX_CANYON_OF_DEATH'||e.script==='gdxResidenceMission')&&(!residenceBookReceipt(e)||!residenceProjectionVerified(data)))
  return {ok:false,reason:'residence projection package mismatch'};
 if(!e||step.assumption!==true||entries.length!==1||entries[0][0]!==e.item||e.month!==world.month||world.pendingFree)
  return {ok:false,reason:'지도 표본 확보 가정의 물품·월·무료 지급 조건 불일치'};
 // A map receipt proves only the indexed item, never unrelated cash or base functions.
 if((step.functions!=null&&(!Array.isArray(step.functions)||step.functions.length!==0))||
    (step.funds!=null&&step.funds!==0))
  return {ok:false,reason:'지도 표본 확보에 별도 자금·기지 기능 가정을 혼합할 수 없음'};
 const count=entries[0][1];
 const active=id=>world.researched.has(id)&&!world.disabled.has(id);
 const has=id=>own(world.items,id)>0||own(world.otherItems,id)>0;
 const routes=mapSpecimenRoutes(data,e.item,count,world.month).filter(x=>sameMapSpecimenSource(x.evidence,e)&&x.evidence.month===e.month);
 const route=routes.find(x=>x.researchPositive.every(active)&&!x.researchNegative.some(active)&&x.itemPositive.every(has)&&(!x.itemNegative.length||world.otherItems!=null&&!x.itemNegative.some(has)));
 if(!route)return {ok:false,reason:'지도 표본 출처·수량·임무 연구/아이템 조건 미충족'};
 if(e.placement==='deploymentLiveCapture')return {ok:true,notes:['색인 임무 생포: '+e.mission+' / '+e.script+' · '+e.month+'개월 · '+e.race+' / '+e.captureUnit+' 계급 '+e.captureRank,'색인상 확정 배치된 1명을 생포하고 수용 가능한 기지로 귀환한다는 조건부 가정. 기본 liveAlien 매핑을 사용하며 실제 임무 생성·생포·수용·회수 및 별도 매핑 재정의는 미검증']};
 if(e.placement==='deploymentItemSet')return {ok:true,notes:['색인 임무 장비 회수: '+e.mission+' / '+e.script+' · '+e.month+'개월 · '+e.race+' / '+e.deployment+' 편성 '+e.deploymentRow+'번', '색인 장비 1개를 회수한다는 조건부 가정. 실제 임무 생성·적 배치·전투 승리·장비 보존 및 회수는 미검증']};
 return {ok:true,notes:['색인 임무 조건: '+e.deployment+' / '+e.script+' · '+e.month+'개월 · '+e.terrain+' / '+e.block,e.placement==='randomOnBlock'?'색인 확률 배치에서 1개를 뽑아 회수한다는 조건부 가정. 실제 임무·배치·회수 미검증':'지도 고정 배치 수량 이내의 회수 가정. 실제 임무 생성·추가 조건·맵 배치·생포/회수는 미검증']};
}
