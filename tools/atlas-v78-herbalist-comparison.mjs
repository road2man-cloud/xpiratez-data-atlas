// Bounded comparison of ordered distinct trainings ending as an herbalist.
// Every row executes the existing source-pinned career engine; no stat arithmetic
// replaces a transformation. Keep the common campaign trace once, not per row.
import {createHash} from 'node:crypto';
import {produceForwardCareer} from './atlas-v53-career-engine.mjs';
const TARGET='STR_HERBALIST_TRAINING',BODY='STR_SOLDIER_NEKOMIMI_H',PROFILE='direct:STR_SOLDIER_NEKOMIMI';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const active=(node,ids)=>Array.isArray(ids)&&ids.every(k=>node.completed.includes(k)&&!node.disabled.includes(k));
const order=(a,b)=>a.localeCompare(b,'en');
function dominates(a,b,keys){
 if(a.cost>b.cost||a.recoveryDays>b.recoveryDays||keys.some(k=>a.stats[k]<b.stats[k]))return false;
 return a.cost<b.cost||a.recoveryDays<b.recoveryDays||keys.some(k=>a.stats[k]>b.stats[k]);
}
export function produceHerbalistComparison({data,snapshot,graph,graphFile,graphSha256,targetState,maxTrainings=5,maxAttempts=2000}){
 if(!Number.isSafeInteger(maxTrainings)||maxTrainings<1||maxTrainings>5||!Number.isSafeInteger(maxAttempts)||maxAttempts<1||maxAttempts>10000)throw Error('invalid-herbalist-comparison-bounds');
 const node=graph.nodes.find(n=>n.id===targetState),profile=data.profiles.find(p=>p.id===PROFILE);
 if(!node||node.pendingFree||!graph.herbalistReadyStates?.includes(targetState)||!profile||!active(node,profile.requires))throw Error('herbalist-ready-state-required');
 const startBody=profile.soldierType;
 const all=data.transformations.filter(t=>t.allowedSoldierTypes?.some(k=>k===startBody||k===BODY));
 const candidates=all.filter(t=>active(node,t.requires)&&(!t.producedSoldierType||t.producedSoldierType===BODY)&&!t.createsClone&&!t.producedItem)
   .sort((a,b)=>order(a.id,b.id));
 const target=candidates.find(t=>t.id===TARGET);
 if(target?.producedSoldierType!==BODY||!target.allowedSoldierTypes.includes(startBody)||candidates.length>5)throw Error('herbalist-candidate-scope-changed');
 const byId=new Map(candidates.map(t=>[t.id,t]));
 const sequences=[];
 function visit(body,ids){
  if(body===BODY&&ids.includes(TARGET))sequences.push(ids);
  if(ids.length===maxTrainings)return;
  for(const t of candidates){
   if(ids.includes(t.id)||!t.allowedSoldierTypes.includes(body))continue;
   visit(t.producedSoldierType||body,[...ids,t.id]);
  }
 }
 visit(startBody,[]);
 sequences.sort((a,b)=>a.length-b.length||order(a.join('|'),b.join('|')));
 const planned=sequences.flatMap(ids=>[[],...Array.from({length:ids.length+1},(_,slot)=>[slot])].map(growthSlots=>({trainingIds:ids,growthSlots,conditionalPromotion:ids.some(k=>byId.get(k).minRank>0)})));
 if(planned.length>maxAttempts)throw Error('herbalist-attempt-budget-too-small:'+planned.length);
 const prefixCache=new Map(),rows=[],failures=[];
 let prefixTrace=null,prefixTraceSha256=null;
 for(const [i,job] of planned.entries()){
  const id='H'+String(i+1).padStart(4,'0');
  let result;
  try{
   result=produceForwardCareer({data,snapshot,graph,graphFile,graphSha256,targetState,profileId:PROFILE,trainingIds:job.trainingIds,growthSlots:job.growthSlots,financeMode:'unlimited',conditionalPromotion:job.conditionalPromotion,prefixCache});
  }catch(err){failures.push({id,...job,reason:String(err.message??err)});continue;}
  if(result.body!==BODY||!result.history[TARGET]||result.gameCertified!==false)throw Error('herbalist-result-integrity:'+id);
  const trace=result.trace.slice(0,result.prefixLength);
  const hash=sha(trace);
  if(prefixTrace===null){prefixTrace=trace;prefixTraceSha256=hash;}
  else if(hash!==prefixTraceSha256)throw Error('herbalist-common-prefix-mismatch:'+id);
  const receipt=result.trainingResults.find(t=>t.id===TARGET);
  if(!receipt||Object.entries(target.requiredItems).some(([k,n])=>receipt.itemDelta[k]!==-n||receipt.materialReceipt[k].before-receipt.materialReceipt[k].after!==n))throw Error('herbalist-material-receipt-mismatch:'+id);
  const recoveryDays=result.trainingResults.reduce((n,t)=>n+t.recoveryTime,0);
  if(!Number.isSafeInteger(recoveryDays)||recoveryDays<0)throw Error('herbalist-recovery-days-unresolved:'+id);
  rows.push({id,...job,finalRank:result.finalRank,body:result.body,cost:result.totalCost,recoveryDays,
   stats:result.after.stats,raw:result.after.raw,bonus:result.after.bonus,
   finalStateHash:result.finalStateHash,history:result.history,materialReceipt:receipt.materialReceipt,
   trainingEffects:result.trainingResults.map(t=>({id:t.id,promotions:t.promotions,recoveryTime:t.recoveryTime,cost:t.cost,
    effectiveDelta:Object.fromEntries(Object.keys(t.after.stats).map(k=>[k,t.after.stats[k]-t.before.stats[k]]))})),
   suffix:result.trace.slice(result.prefixLength).map(t=>({action:t.action,conditional:t.conditional,notes:t.notes}))});
 }
 if(!rows.length)throw Error('herbalist-no-successful-comparison');
 const keys=Object.keys(rows[0].stats);
 const groups=[],groupMap=new Map();
 for(const row of rows){
  // Retain raw/bonus and assumptions so equal display vectors are not conflated.
  const scenario='rank-'+row.finalRank+(row.growthSlots.length?'-one-growth':'-no-growth');
  const key=JSON.stringify([scenario,row.cost,row.recoveryDays,row.stats,row.raw,row.bonus]);
  let g=groupMap.get(key);
  if(!g){g={id:'G'+String(groups.length+1).padStart(4,'0'),scenario,rank:row.finalRank,growthCount:row.growthSlots.length,cost:row.cost,recoveryDays:row.recoveryDays,stats:row.stats,raw:row.raw,bonus:row.bonus,representative:row.id,rowIds:[]};groupMap.set(key,g);groups.push(g);}
  g.rowIds.push(row.id);row.groupId=g.id;
 }
 const scenarios=[...new Set(groups.map(g=>g.scenario))].sort(order);
 const frontiers=scenarios.map(scenario=>{
  const gs=groups.filter(g=>g.scenario===scenario),rs=rows.filter(r=>gs.some(g=>g.id===r.groupId));
  const maxima=Object.fromEntries(keys.map(k=>{const value=Math.max(...gs.map(g=>g.stats[k]));return [k,{value,groupIds:gs.filter(g=>g.stats[k]===value).map(g=>g.id)}];}));
  return {scenario,rows:rs.length,groups:gs.length,nondominated:gs.filter(g=>!gs.some(h=>h!==g&&dominates(h,g,keys))).map(g=>g.id),maxima};
 });
 const failureCounts={};
 for(const f of failures)failureCounts[f.reason]=(failureCounts[f.reason]||0)+1;
 const trainingCatalog=candidates.map(t=>({id:t.id,koName:t.koName,enName:t.enName,allowedSoldierTypes:t.allowedSoldierTypes.filter(k=>k===startBody||k===BODY),producedSoldierType:t.producedSoldierType,minRank:t.minRank,cost:t.cost,recoveryTime:t.recoveryTime,requiredMinStats:t.requiredMinStats,requiredItems:t.requiredItems,requiredPreviousTransformations:t.requiredPreviousTransformations,forbiddenPreviousTransformations:t.forbiddenPreviousTransformations,sourceFiles:t.sourceFiles}));
 const unavailable=all.filter(t=>!candidates.includes(t)).map(t=>({id:t.id,koName:t.koName,missingResearch:t.requires.filter(k=>!active(node,[k])),otherBodyOrUnsupportedOutput:!!(t.createsClone||t.producedItem||t.producedSoldierType&&t.producedSoldierType!==BODY)}));
 return {schema:'ATLAS_HERBALIST_ORDERED_COMPARISON_V1',sourceMetadataSha256:snapshot.sourceFingerprint,graphFile,graphSha256,targetState,
  targetStateHash:node.stateHash,profileId:PROFILE,body:BODY,limits:{maxTrainings,maxAttempts,distinctTrainingIdsOnly:true,birthBand:'min',growth:'none or one cap checkpoint, every possible slot',promotion:'minimum required ranks conditionally assumed only when needed',financeMode:'unlimited',recovery:'sum of nominal training recovery days, not scheduled calendar',completeWithinDeclaredJobs:true,gameCertified:false,globalMaximum:false},
  summary:{candidateTrainings:candidates.length,sequences:sequences.length,attempts:planned.length,successful:rows.length,failed:failures.length,uniqueSuccessfulSequences:new Set(rows.map(r=>JSON.stringify(r.trainingIds))).size,uniqueEffectiveVectors:new Set(rows.map(r=>JSON.stringify(r.stats))).size,uniqueFinalStateHashes:new Set(rows.map(r=>r.finalStateHash)).size,comparisonGroups:groups.length,nondominatedGroups:frontiers.reduce((n,f)=>n+f.nondominated.length,0),failureCounts},
  trainingCatalog,unavailable,prefixTraceSha256,prefixTrace,rows,failures,groups,frontiers,
  limitations:['All rows inherit conditional campaign prefix, no native mission/research/recovery certification.','One birth vector, one cap growth checkpoint at most; repeated training and later research not explored.','No growth duration, rank achievements, transfer, calendar or funded economic feasibility.','Nominal cost excludes research/production/supply prefix and material costs.','Pareto comparisons use effective stats, nominal cost and recovery only within identical rank/growth assumptions.']};
}
