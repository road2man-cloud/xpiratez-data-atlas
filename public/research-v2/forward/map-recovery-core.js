// Conditional fixed map specimen recovery. Only a matching previously
// replayed mission-success action can authorize the recovery assumption.
// The map projection is partial: block placement, extraction and survival
// remain conditional. Never create a mission completion flag here.
const arr=x=>Array.isArray(x)?x:[];
const pos=n=>Number.isSafeInteger(n)&&n>0;
const key=x=>JSON.stringify(x);
const same=(a,b)=>key([...arr(a)].sort())===key([...arr(b)].sort());
export function mapRecoverySources(data,item){
 const s=data.itemSupply?.[item];
 if(!s?.exists||!data.sourceItemIds?.has(item))return [];
 const rows=[];
 for(const block of arr(s.mapLoot?.sources)){
  if(block.placement!=='fixedOnBlock'||!pos(block.count)||!block.terrain||!block.block||!block.mapScript||
    !arr(block.selectors).some(x=>x.type==='addBlock'&&pos(x.candidateCount)&&pos(x.executions)))continue;
  for(const path of arr(block.missionPaths)){
   // A deployment linked only through a wave is not sufficient to identify
   // the same victory-reward mission in the existing chronological model.
   if(path.mission!==path.deployment||!path.script||!(path.executionOdds>0)||!arr(path.monthWeights).some(x=>pos(x.weight)))continue;
   for(const [research,sources] of Object.entries(data.missionResearchSources||{}))for(const source of arr(sources)){
    if(source.deployment!==path.deployment||source.reward!=='mission-success')continue;
    for(const script of arr(source.scripts)){
     if(script.script!==path.script||Number(script.executionOdds)!==Number(path.executionOdds)||
       Number(script.firstMonth??0)!==Number(path.firstMonth??0)||Number(script.lastMonth??-1)!==Number(path.lastMonth??-1)||
       !['researchPositive','researchNegative','itemPositive','itemNegative'].every(k=>same(script[k],path[k])))continue;
     rows.push({item,research,deployment:path.deployment,script:path.script,terrain:block.terrain,block:block.block,mapScript:block.mapScript,
       cap:block.count,blockSelection:block.blockSelection,firstMonth:path.firstMonth??0,lastMonth:path.lastMonth??null,
       monthWeights:path.monthWeights});
    }
   }
  }
 }
 return [...new Map(rows.map(x=>[key(x),x])).values()];
}
function priorUnits(data,history,item){
 let n=0;
 for(const s of history){
  if(s.type==='externalInputs'&&pos(s.items?.[item]))n+=s.items[item];
  if(s.type==='manufacture'&&s.item===item){
   const rec=[...arr(data.itemSupply?.[item]?.manufacture),...arr(data.itemSupply?.[item]?.randomManufacture)].find(r=>r.id===s.recipe);
   const qty=rec?.quantity??rec?.count;if(pos(qty)&&pos(s.count))n+=qty*s.count;
  }
 }
 return n;
}
export function mapRecoveryAllowance(data,w,history,item){
 if(w.pendingFree||!Array.isArray(history)||!(w.completedMissions instanceof Set))return [];
 const used=Math.max(priorUnits(data,history,item),Number(w.items?.[item]||0));
 const sources=mapRecoverySources(data,item),found=[];
 let month=0;
 for(const [sourceStep,s] of history.entries()){
  if(s.type==='advanceMonth')month=s.month;
  if(s.type!=='missionResearch'||s.assumeOutcome!==true||!w.completedMissions.has(s.deployment))continue;
  for(const source of sources){
   if(source.research!==s.research||source.deployment!==s.deployment||source.script!==s.script||source.cap<=used||
      month<source.firstMonth||source.lastMonth!=null&&source.lastMonth>=0&&month>source.lastMonth||
      !source.monthWeights.some(x=>Number.isSafeInteger(x.month)&&x.month<=month&&pos(x.weight)))continue;
   // The projection omits zero-weight rows, so this is only an additional
   // positive-table hint. The actual witnessed mission action is mandatory.
   const {monthWeights,firstMonth,lastMonth,...proof}=source;
   found.push({...proof,kind:'mapRecovery',sourceStep,missionMonth:month,remaining:source.cap-used});
  }
 }
 return found.sort((a,b)=>b.remaining-a.remaining||a.sourceStep-b.sourceStep||a.block.localeCompare(b.block,'en'));
}
export function planMapRecovery(data,w,history,item,qty){
 if(!pos(qty))return null;
 const row=mapRecoveryAllowance(data,w,history,item).find(x=>x.remaining>=qty);
 if(!row)return null;
 const {remaining,...proof}=row;
 return {type:'externalInputs',items:{[item]:qty},functions:[],assumption:true,
  reason:'조건부 전투 지도 고정 전리품 회수 (지도 배치·생존·반출 가정): '+proof.deployment+' / '+proof.block,
  resourceEvidence:{...proof,quantity:qty}};
}
export function validateMapRecovery(data,w,step,history){
 const e=step.resourceEvidence,q=step.items?.[e?.item];
 if(e?.kind!=='mapRecovery'||!pos(q)||e.quantity!==q||Object.keys(step.items||{}).length!==1||step.functions?.length!==0)return false;
 return mapRecoveryAllowance(data,w,history,e.item).some(({remaining,...proof})=>remaining>=q&&key({...proof,quantity:q})===key(e));
}
