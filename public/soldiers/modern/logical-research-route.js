import {facilityProviders,facilityMaterials,facilityCapabilityStep,isFacilityCapabilityStep,readyFacilityCapabilityRoute} from './facility-capability.js';
import {pendingFreeOutcomes,eventTriggerState,incompatibleStartEvent,incompatibleEventStart} from './event-chronology.js';
import {itemOnlyEventIndex,itemOnlyEventScript,canReplayItemOnlyEvent} from './item-only-event.js?v=20261204-weighted-repeat';
import {fixedSpecimenEventRoutes,earliestSpecimenEventMonth,specimenGatePlans} from './specimen-event-route.js?v=20261204-gate-order-2';
import {reviewSeedSupply,upgradeSeedSupply,seedStockConflict,compactSeedResources} from './seed-supply-upgrade.js?v=20261202-batch-compaction-1';
import {specimenPurchase,indexedFiniteSupply,mapSpecimenRoutes,sameMapSpecimenSource,mapSpecimenClaimKey,isAbstractFundsStep} from './specimen-supply.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {RESEARCH_SEED_PACK as BASE_RESEARCH_SEED_PACK} from './precomputed-research-seeds-v10.js?v=xpz-c-whole-candidate-54-10';
import {PRIORITY_RESEARCH_PREFIXES} from './research-seed-priority-prefixes.js?v=3';
// Resolve explicit priority routes against canonical steps; native rows always win.
const priorityRows = {};
const priorityIndex = BASE_RESEARCH_SEED_PACK.prefixIndex;
const compatiblePriorityIndex = priorityIndex?.schema === 'ATLAS_RESEARCH_PREFIX_INDEX_V1' &&
 priorityIndex.sourceVersion === BASE_RESEARCH_SEED_PACK.sourceVersion &&
 !!priorityIndex.sourceMetadataSha256 &&
 priorityIndex.sourceMetadataSha256 === BASE_RESEARCH_SEED_PACK.sourceMetadataSha256;
for (const [id, {source, end, checkpoint, anchor, suffix}] of Object.entries(PRIORITY_RESEARCH_PREFIXES)) {
 if (BASE_RESEARCH_SEED_PACK.rows[id]) continue;
 const steps = BASE_RESEARCH_SEED_PACK.rows[source]?.steps;
 if (!Array.isArray(steps) || !Number.isSafeInteger(end) || end < 1 || end > steps.length) continue;
 const last = steps[end - 1];
 // Explicit new actions continue an anchored canonical prefix. They are
 // candidates only: the common chronological replay must accept every step.
 if (Array.isArray(suffix)) {
  if (!compatiblePriorityIndex || !anchor || typeof anchor !== 'object' ||
      !Object.keys(anchor).length || !Object.entries(anchor).every(([key,value])=>last?.[key]===value) ||
      !suffix.length || suffix.at(-1)?.type !== 'research' || suffix.at(-1)?.id !== id) continue;
  const route = [...steps.slice(0,end), ...suffix];
  priorityRows[id] = {steps:route, actions:route.length};
  continue;
 }
 // Checkpoints may end with a resolved free-research ticket or an automatic
 // grant, not the target itself. Only accept an exact canonical index entry.
 const indexed = checkpoint === true && compatiblePriorityIndex &&
  Array.isArray(priorityIndex.rows?.[id]) &&
  priorityIndex.rows[id].some(entry => entry.source === source && entry.end === end);
 if (last?.id !== id && last?.research !== id && !indexed) continue;
 priorityRows[id] = {steps: steps.slice(0, end), actions: end};
}
const RESEARCH_SEED_PACK = {...BASE_RESEARCH_SEED_PACK, rows: {...BASE_RESEARCH_SEED_PACK.rows, ...priorityRows}};
import {renderResearchRootTree} from './research-root-tree.mjs?v=20261201-free-tickets-1';
import {completionEvidence,renderCompletionEvidence,mountCompletionSearch,renderCompletionPath} from './research-completion-view-v6.js?v=20261202-primary-completion-2';
// One source-backed logical route; the existing forward replay is authoritative.
// Currency, personnel and actual research days are not simulated.
import {newForwardSession,restoreForwardSession,prepareForwardData,makeForwardIndex,forwardLabCandidates,forwardGrantCandidates} from '../../research-v2/forward/forward-core.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {repairResearchPrefix} from './research-prefix-repair.js';
import {foundationWorld,applyOriginWitnessStep,originEventScript} from './origin-witness.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
import {researchMethodIndex} from '../../research-methods-v173.js';
import {auditOriginCampaignContext} from './origin-campaign-context.js?v=20261130-item-event-1';
// Immutable forward snapshots let retry passes reuse the same base context.
const routeDifficultyMemo=new WeakMap();
import {indexedFixedProduction} from './campaign-proof.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
// A checkpoint is a count, not a request to allocate the entire action ledger.
const sessionActionCount=session=>typeof session.actionCount==='function'?session.actionCount():session.history().length;
// Retain established input/reverse priorities, then diversify large sets.
// At most 120 unique permutations; all orders are available for <=5 gates.
const orderCap=limit=>Math.max(1,Math.min(120,Number.isFinite(limit)?Math.floor(limit):24));
export function* researchOrderVariants(ids,limit=24){
 const xs=[...new Set(Array.isArray(ids)?ids:[])],seen=new Set(),cap=orderCap(limit);
 function* emit(order){const key=JSON.stringify(order);if(seen.size<cap&&!seen.has(key)){seen.add(key);yield order;}}
 yield* emit(xs);
 if(xs.length<2||seen.size>=cap)return;
 yield* emit(xs.slice().reverse());
 if(xs.length>5){
  for(let i=1;i<xs.length&&seen.size<cap;i++)yield* emit([...xs.slice(i),...xs.slice(0,i)]);
  for(let i=0;i<xs.length-1&&seen.size<cap;i++)for(let j=i+1;j<xs.length&&seen.size<cap;j++){
   const order=xs.slice();[order[i],order[j]]=[order[j],order[i]];yield* emit(order);
  }
 }
 // Lexicographic traversal by original index preserves the existing small-set
 // priorities. Iterative Heap traversal fills remaining large-set slots.
 if(xs.length<=5){
  function* permute(prefix,rest){
   if(seen.size>=cap)return;
   if(!rest.length){yield* emit(prefix);return;}
   for(let i=0;i<rest.length&&seen.size<cap;i++)yield* permute([...prefix,rest[i]],rest.filter((_,j)=>j!==i));
  }
  yield* permute([],xs);
 }else{
  const a=xs.slice(),counts=Array(xs.length).fill(0);let i=0;
  while(i<xs.length&&seen.size<cap){
   if(counts[i]<i){const j=i%2===0?0:counts[i];[a[j],a[i]]=[a[i],a[j]];yield* emit(a.slice());counts[i]++;i=0;}
   else{counts[i]=0;i++;}
  }
 }
}
function researchOrderCountAtLeast(length,limit){
 const cap=orderCap(limit);let n=1;for(let i=2;i<=length;i++)n=Math.min(cap+1,n*i);return n;
}
// Potential closure edges are a bounded ranking hint, not a grant or
// availability proof. Reuse the immutable index across milestone retries.
const closureGraphCache=new WeakMap();
function closureGraph(rules){
 let graph=closureGraphCache.get(rules);if(graph)return graph;
 graph=new Map();
 const ids=x=>typeof x==='string'?[x]:Array.isArray(x)?x:[];
 const add=(from,to)=>{if(!rules[from]||!rules[to]||from===to)return;
  if(!graph.has(from))graph.set(from,new Set());graph.get(from).add(to);};
 for(const [id,r] of Object.entries(rules)){
  for(const target of [...ids(r.lookup),...ids(r.getOneFree),...Object.values(r.getOneFreeProtected||{}).flatMap(ids)])add(id,target);
  for(const target of ids(r.unlocks))if(Number(rules[target]?.cost)===0)add(id,target);
  if(Number(r.cost)===0)for(const dep of [...ids(r.dependencies),...ids(r.requires)])add(dep,id);
 }
 closureGraphCache.set(rules,graph);return graph;
}
export function researchClosureRisk(rules,id,future,{maxDepth=5,maxNodes=128}={}){
 if(!future.size||!rules[id])return 0;
 const graph=closureGraph(rules),seen=new Set(),queue=[[id,0]],hits=new Map();
 for(let i=0;i<queue.length&&seen.size<maxNodes;i++){
  const [topic,depth]=queue[i];if(seen.has(topic))continue;seen.add(topic);
  const weight=Math.max(20,100-depth*15);
  for(const target of rules[topic]?.disables||[])if(future.has(target))hits.set(target,Math.max(weight,hits.get(target)||0));
  if(depth<maxDepth)for(const next of graph.get(topic)||[])if(!seen.has(next)&&queue.length<maxNodes*4)queue.push([next,depth+1]);
 }
 return [...hits.values()].reduce((sum,n)=>sum+n,0);
}
// XPZ_FORBIDDEN_MILESTONE_REPAIR_V1
// Ranking hint only: a topic can be completed and later disabled.
export function researchActivationRisk(rules,id,avoid,{maxDepth=5,maxNodes=128}={}){
 if(!avoid.size||!rules[id])return 0;
 const graph=closureGraph(rules),seen=new Set(),queue=[[id,0]],hits=new Map();
 for(let i=0;i<queue.length&&seen.size<maxNodes;i++){
  const [topic,depth]=queue[i];if(seen.has(topic))continue;seen.add(topic);
  if(avoid.has(topic))hits.set(topic,Math.max(20,100-depth*15));
  if(depth<maxDepth)for(const next of graph.get(topic)||[])if(!seen.has(next)&&queue.length<maxNodes*4)queue.push([next,depth+1]);
 }
 return [...hits.values()].reduce((sum,n)=>sum+n,0);
}
export function forbiddenMilestoneClosers(rules,conflicts,required,active,blocked=conflicts){
 const unwanted=new Set(conflicts),keep=new Set(required),avoid=new Set(blocked);
 const arr=x=>Array.isArray(x)?x:[];
 return Object.entries(rules).filter(([id,r])=>!active(id)&&!avoid.has(id)&&arr(r.disables).some(x=>unwanted.has(x)))
  .map(([id,r])=>({id,closes:arr(r.disables).filter(x=>unwanted.has(x)).length,risk:researchClosureRisk(rules,id,keep)+researchActivationRisk(rules,id,avoid)}))
  .sort((a,b)=>b.closes-a.closes||a.risk-b.risk||a.id.localeCompare(b.id,'en')).map(x=>x.id);
}
// Retain only replayed closures that preserve all positive gates.
export function repairForbiddenMilestone(session,rules,{required=[],blocked=[],produce,exhausted=()=>false,maxTrials=6}={}){
 const active=id=>session.current().researched.has(id)&&!session.current().disabled.has(id);
 const conflicts=()=>blocked.filter(active);
 const ready=()=>required.every(active)&&!session.current().pendingFree;
 const rollback=n=>{while(sessionActionCount(session)>n)session.undo();};
 const accepted=[];let trials=0;
 if(!ready())return {ok:false,trials,accepted,conflicts:conflicts()};
 while(conflicts().length&&trials<maxTrials&&!exhausted()){
  const before=conflicts(),closers=forbiddenMilestoneClosers(rules,before,required,active,blocked);
  let progress=false;
  for(const id of closers){
   if(trials>=maxTrials||exhausted())break;
   const n=sessionActionCount(session);trials++;
   let result;
   try{result=produce(id);}catch(e){rollback(n);throw e;}
   const after=conflicts();
   if(result?.kind==='conditional-replayed'&&ready()&&after.length<before.length&&after.every(x=>before.includes(x))){
    accepted.push({id,from:n,to:sessionActionCount(session),choicePoints:result.choicePoints||[]});progress=true;break;
   }
   rollback(n);
  }
  if(!progress)break;
 }
 return {ok:ready()&&!conflicts().length,trials,accepted,conflicts:conflicts()};
}
// Bounded combinations retain useful partial rewards in a single replay state.
export function combineSpecimenSources({stock,needed,checkpoint,rollback,sources,finish,exhausted=()=>false,maxDepth=3,maxExtraTrials=16,rankChoices=(choices)=>choices,onAccepted=()=>{},onTrial=()=>{}}){
 let extraTrials=0;
 function search(depth,branchBudget=null){
  const before=stock();
  if(before>=needed)return true;
  if(exhausted())return false;
  const choices=[...(depth<maxDepth?sources.map((run,index)=>({kind:'source',index,run})):[]),{kind:'finish',index:-1,run:finish}];
  for(const choice of rankChoices(choices,depth,before)){
   if(exhausted())break;
   if(choice.kind==='source'&&depth>0&&(extraTrials>=maxExtraTrials||branchBudget?.remaining<=0))continue;
   if(choice.kind==='source'&&depth>0){extraTrials++;if(branchBudget)branchBudget.remaining--;}
   // One promising but failing first receipt must not consume every
   // combination trial before the other root acquisition sources are seen.
   // A single-source pool keeps its full budget; multi-source pools reserve
   // a share for independent roots. The global extra-trial ceiling is unchanged.
   const nextBudget=depth===0?{remaining:Math.min(maxExtraTrials-extraTrials,Math.max(maxDepth-1,Math.ceil(maxExtraTrials/Math.max(1,Math.min(4,sources.length)))))}:branchBudget;
   const mark=checkpoint();
   onTrial(choice,choices,depth,before,mark);
   if(choice.run()&&(choice.kind==='finish'?stock()>=needed:stock()>before&&search(depth+1,nextBudget))){
    onAccepted(choice,choices,depth,before,mark);return true;
   }
   rollback(mark);
  }
  return false;
 }
 return search(0);
}

// Retry an earlier successful but incompatible choice without rewriting the
// original ledger. All alternatives are still evaluated by the same replay.
// Optional caller-provided partial progress uses the same ordered score as
// campaign admission. Ordinary research searches keep their length fallback.
function comparePartialProgress(a,b){
 const x=a?.partialProgress,y=b?.partialProgress;
 if(Array.isArray(x)&&Array.isArray(y))for(let i=0;i<Math.min(x.length,y.length);i++){
  if(x[i]!==y[i])return x[i]-y[i];
 }
 return (a?.history?.length||0)-(b?.history?.length||0);
}
export function retryResearchChoices(run,{maxAttempts=700,maxVisits=2400,maxChoiceRetries=3,initialChoiceBias=new Map(),retainChoicePoints=false,deadlineMs=Infinity,previouslyTriedBiases=()=>false}={}){
 const retries=Math.max(0,Math.min(6,Number.isFinite(maxChoiceRetries)?Math.floor(maxChoiceRetries):3));
 const signature=bias=>JSON.stringify([...bias].sort(([a],[b])=>a.localeCompare(b,'en')));
 const initial=new Map(initialChoiceBias),queue=[initial],seen=new Set([signature(initial)]);
 let attempts=0,visits=0,passes=0,best=null,bestPoints=[],initialReason=null,reserved=0;
 const executedBiases=[];
 // Failed passes may expose alternatives absent from the best partial route.
 // Bound evidence without changing the exact successful replay's choice trail.
 const failedFrontier=new Map();
 const rememberFailedPoints=points=>{
  for(const point of points){
   if(typeof point?.key!=='string'||point.key.length>1600||typeof point.selected!=='string'||point.selected.length>1000||!Array.isArray(point.alternatives))continue;
   const prior=failedFrontier.get(point.key);
   const alternatives=[...new Set([point.selected,...point.alternatives,...(prior?[prior.selected,...prior.alternatives]:[])])].filter(a=>typeof a==='string'&&a.length<=1000).slice(0,32);
   if(alternatives.length<2)continue;
   failedFrontier.delete(point.key);
   failedFrontier.set(point.key,{...point,alternatives});
   if(failedFrontier.size>24)failedFrontier.delete(failedFrontier.keys().next().value);
  }
 };
 while(queue.length&&passes<=retries){
  if(passes&&(attempts>=maxAttempts||visits>=maxVisits||Date.now()>=deadlineMs))break;
  const bias=queue.shift();
  const passAttempts=Math.max(0,maxAttempts-attempts),passVisits=Math.max(0,maxVisits-visits);
  const {choicePoints=[],reserveStopped=false,budgetStopped=false,reachedBiasKeys=[],...result}=run({choiceBias:bias,reserveChoices:passes<retries,maxAttempts:passAttempts,maxVisits:passVisits});
  // Only a reached, settled failed search is reusable evidence. A truncated
  // search or an unreached requested choice is not a completed alternative.
  if(result.kind!=='conditional-replayed'&&!reserveStopped&&!budgetStopped&&Date.now()<deadlineMs&&
    (result.attempts||0)<passAttempts&&(result.visits||0)<passVisits&&
    !(result.errors||[]).some(e=>/extension-action-limit|batch-deadline|탐색 한도|한도 초과/.test(String(e)))&&
    [...bias.keys()].every(k=>reachedBiasKeys.includes(k)))executedBiases.push(signature(bias));
  passes++;attempts+=result.attempts||0;visits+=result.visits||0;if(reserveStopped)reserved++;
  if(passes===1)initialReason=result.reason;
  if(!best||result.kind==='conditional-replayed'||comparePartialProgress(result,best)>0){best=result;bestPoints=choicePoints;}
  if(result.kind==='conditional-replayed')break;
  if(retainChoicePoints)rememberFailedPoints(choicePoints);
  // Prefer recent choices, but diversify points before trying a second
  // alternative at the same point; preserve the shared budget.
  const points=choicePoints.slice().reverse(),width=points.reduce((n,p)=>Math.max(n,p.alternatives.length),0);
  for(let j=0;j<width;j++)for(const point of points){
   const alternatives=point.alternatives.filter(a=>a!==point.selected&&bias.get(point.key)!==a);
   if(j>=alternatives.length)continue;
   const next=new Map(bias);next.set(point.key,alternatives[j]);const key=signature(next);
   if(!seen.has(key)&&queue.length<64){seen.add(key);if(!previouslyTriedBiases(key))queue.push(next);}
  }
 }
 // Preserve the best failed prefix's selections for shared keys, while
 // returning alternatives from the other failed passes as retry evidence.
 const retained=best.kind==='conditional-replayed'?bestPoints:[...failedFrontier.values()].map(point=>{
  const baseline=bestPoints.find(p=>p.key===point.key);
  if(!baseline)return point;
  return {...baseline,alternatives:[...new Set([baseline.selected,...point.alternatives,...baseline.alternatives])].filter(a=>typeof a==='string'&&a.length<=1000).slice(0,32)};
 });
 return {...best,attempts,visits,...(retainChoicePoints?{choicePoints:retained,executedBiases}:{}),deadlineStopped:best.kind!=='conditional-replayed'&&Date.now()>=deadlineMs,
  ...(passes>1||reserved?{choiceRetry:{passes,initialReason,selectedAlternative:best.kind==='conditional-replayed'&&passes>1,reservedPasses:reserved}}:{})};
}

export function stageChoiceVariants(points,limit=2){
 const unique=new Map();
 // Earlier successful choices are the baseline of this exact replay.
 for(const p of points)unique.set(p.key,p);
 const baseline=new Map([...unique].map(([k,p])=>[k,p.selected]));
 const ordered=[...unique.values()].reverse(),result=[],seen=new Set();
 const width=ordered.reduce((n,p)=>Math.max(n,p.alternatives.length),0);
 for(let j=0;j<width&&result.length<limit;j++)for(const p of ordered){
  if(result.length>=limit)break;
  const alternatives=[...new Set(p.alternatives)].filter(x=>x!==p.selected);
  if(j>=alternatives.length)continue;
  const bias=new Map(baseline);bias.set(p.key,alternatives[j]);
  const key=JSON.stringify([...bias].sort(([a],[b])=>a.localeCompare(b,'en')));
  if(!seen.has(key)){seen.add(key);result.push(bias);}
 }
 return result;
}

export function canReserveResearchRetry({attempts,visits,maxAttempts,maxVisits,prefixLength,choicePoints}){
 // Do not preempt a straight successful route, a tiny fixture, or a
 // retry whose known prefix cannot fit in the remaining action budget.
 if(!choicePoints.length||maxAttempts<40||maxVisits<80)return false;
 const remaining=maxAttempts-attempts;
 return remaining>=Math.max(8,prefixLength)&&maxVisits-visits>=8&&
  (attempts>=Math.ceil(maxAttempts*0.6)||visits>=Math.ceil(maxVisits*0.6));
}

function rankResearchChoices(values,key,bias,identify=x=>x){
 const want=bias.get(key);
 if(want===undefined)return values;
 const at=values.findIndex(x=>identify(x)===want);
 return at>0?[values[at],...values.slice(0,at),...values.slice(at+1)]:values;
}

// Scores are valid only during one synchronous sort: no append, undo or
// visiting-stack change can occur between comparisons. Do not reuse them
// across campaign states, dependency stacks or retry passes.
export function rankResearchCandidatesByCost(values,cost,tieCost=null){
 const scores=new Map(),ties=new Map();
 const read=(memo,fn,value)=>{
  if(!memo.has(value))memo.set(value,fn(value));
  return memo.get(value);
 };
 return values.sort((a,b)=>read(scores,cost,a)-read(scores,cost,b)||
  (tieCost?read(ties,tieCost,a)-read(ties,tieCost,b):0));
}

// V15: remember only deterministic action rejections, not failed research
// searches. The full ordered replay prefix includes reward receipts, campaign
// choices, stock and free-draw history. Scope the memo to one forward session.
export function createResearchActionFailureMemo(limit=256){
 const failures=new Map();
 let hits=0;
 const known=reason=>reason==='무료 지급 추첨을 처리하기 전 다른 단계 삽입 금지'||
  reason==='진행 중 난이도 변경 또는 시작 상태 재설정 금지'||
  (typeof reason==='string'&&reason.startsWith('연구 표본 소모 부족: '));
 return {
  run(session,step){
   // Canonical forward actionCount is O(1); history() copies the entire
   // ledger. Above the existing memo cap no key can be stored or hit.
   if(typeof session.actionCount==='function'&&session.actionCount()>128)
    return {result:session.append(step),cached:false};
   const history=session.history();
   // A conservative cap bounds both memory and serialization overhead.
   const key=history.length<=128?JSON.stringify([history.map(h=>h.step),step]):null;
   if(key!==null&&failures.has(key)){hits++;return {result:{ok:false,reason:failures.get(key)},cached:true};}
   const result=session.append(step);
   if(key!==null&&key.length<=32768&&!result.ok&&known(result.reason)&&limit>0){
    if(failures.size>=limit)failures.delete(failures.keys().next().value);
    failures.set(key,result.reason);
   }
   return {result,cached:false};
  },
  get hits(){return hits;}
 };
}

export function replayCompatibleResearchSeed(seed,session,{target,append=step=>session.append(step).ok,rollback=n=>{while(sessionActionCount(session)>n)session.undo();},maxAppend=64,protectedIds=[],awardSource=null,occurrenceEvent=null,stockGoal=null,allowMapSpecimens=false,closedResearch=()=>false,reuseActiveResearch=false}={}){
 const steps=seed?.steps;
 const history=session.history();
 const start=history.length;
 const fail=reason=>({ok:false,reason,matched:0,appended:0});
 if(!Array.isArray(steps)||!steps.length||(!target&&!occurrenceEvent&&!stockGoal)||session.current().pendingFree)return fail('seed-input');
 if(stockGoal&&(!stockGoal.item||!Number.isSafeInteger(stockGoal.count)||stockGoal.count<1))return fail('seed-stock-input');
 const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
 const allowed=new Set(['campaignContext','externalInputs','research','repeatResearch','freeResearch','eventResearch','eventItem','missionResearch','advanceMonth','manufacture','collectItemReward','purchaseSpecimen']);
 const active=id=>session.current().researched.has(id)&&!session.current().disabled.has(id);
 const preserve=[...new Set(protectedIds)].filter(active);
 const indices=new Map();
 let cursor=0,matched=0,appended=0,committed=false;
 const rebase=(step,i)=>{
  if(!allowed.has(step?.type))return null;
  if(step.type!=='collectItemReward')return step;
  const old=step.sourceIndex;
  if(!Number.isSafeInteger(old)||old<0||old>=i||!indices.has(old))return null;
  return {...step,sourceIndex:indices.get(old)};
 };
 try{
  for(let i=0;i<steps.length;i++){
   const step=rebase(steps[i],i);if(!step)return fail('seed-action');
   const key=canonical(step);let found=-1;
   for(let j=cursor;j<history.length;j++)if(canonical(history[j].step)===key){found=j;break;}
   if(found<0)break;
   indices.set(i,found);cursor=found+1;matched++;
  }
  // A plain lab completion already active in the live ledger need not be
  // executed twice. Never elide a receipt source or a pending free award.
  // This is a live-state optimization, not a substitute for replay.
  const receiptSources=new Set(steps.filter(x=>x?.type==='collectItemReward').map(x=>x.sourceIndex));
  const reusable=(step,i)=>reuseActiveResearch&&step?.type==='research'&&active(step.id)&&!receiptSources.has(i)&&!(steps[i+1]?.type==='freeResearch'&&steps[i+1].source===step.id)&&!session.current().pendingFree;
  const suffixCost=steps.slice(matched).reduce((n,step,j)=>n+(reusable(step,matched+j)?0:1),0);
  if(suffixCost>Math.max(0,maxAppend))return fail('seed-budget');
  // A requested free award must occur in the newly replayed suffix, from
  // the exact requested source. An old receipt or unrelated unlock is not proof.
  if(awardSource&&!steps.slice(matched).some(s=>s?.type==='freeResearch'&&s.source===awardSource&&s.research===target))return fail('seed-award-source');
  if(occurrenceEvent&&(Number(session.current().generatedEvents?.[occurrenceEvent]||0)>0||!steps.slice(matched).some(s=>['eventResearch','eventItem'].includes(s?.type)&&s.event===occurrenceEvent)))return fail('seed-event-source');
  // Reject a suffix with irreversibly closed targets before spending any
  // replay budget. The caller only supplies a no-reenabler closure test.
  const suffix=steps.slice(matched);
  if(suffix.some(step=>['research','repeatResearch','freeResearch','eventResearch','missionResearch'].includes(step?.type)&&closedResearch(step.id||step.research)))return fail('seed-closed-target');
  // A source-backed map receipt is different from unrestricted stock injection.
  // Admission is still checked by the current forward session on append.
  const mapReceipt=step=>allowMapSpecimens&&step.assumption===true&&!!step.mapLootEvidence&&Object.keys(step.items||{}).length===1&&Object.keys(step.items)[0]===step.mapLootEvidence.item&&!(step.functions||[]).length&&Number(step.funds||0)===0;
  if(suffix.some(step=>step?.type==='externalInputs'&&Object.keys(step.items||{}).length&&!mapReceipt(step)))return fail('seed-external-items');
  for(let i=matched;i<steps.length;i++){
   const step=rebase(steps[i],i);if(!step)return fail('seed-action');
   if(step.type==='campaignContext'&&sessionActionCount(session))return fail('seed-context');
   if(step.type==='externalInputs'&&Object.keys(step.items||{}).length&&!mapReceipt(step))return fail('seed-external-items');
   if(reusable(step,i))continue;
   if(appended>=Math.max(0,maxAppend))return fail('seed-budget');
   const n=sessionActionCount(session);
   if(!append(step)||sessionActionCount(session)!==n+1)return fail('seed-replay');
   indices.set(i,n);appended++;
  }
  if(session.current().pendingFree||target&&!active(target)||occurrenceEvent&&!(Number(session.current().generatedEvents?.[occurrenceEvent]||0)>0)||stockGoal&&!(Number(session.current().items?.[stockGoal.item]||0)>=stockGoal.count)||preserve.some(id=>!active(id)))return fail('seed-final-state');
  committed=true;return {ok:true,matched,appended};
 }finally{if(!committed)rollback(start);}
}

// Treat a locally completed but incompatible route as a rejected branch,
// retaining its choice points for the existing bounded retry mechanism.
export function runAcceptedPass(result,session,completionIssue){
 if(result.kind==='conditional-replayed'&&typeof completionIssue==='function'){
  const issue=completionIssue(session,result);
  if(issue)return {...result,kind:'unresolved',reason:issue,completionRejected:true};
 }
 return result;
}

export function produceLogicalResearchRoute(target,data,options={}){
 const session=(options.newSession||newForwardSession)(data),start=sessionActionCount(session);
 const actionFailureMemo=(!options.newSession||options.trustedForwardSession===true)?createResearchActionFailureMemo():null;
 const reset=()=>{while(sessionActionCount(session)>start)session.undo();};
 const result=retryResearchChoices(limits=>{
  reset();
  const result=produceLogicalResearchRoutePass(target,data,{...options,...limits,actionFailureMemo,newSession:()=>session});
  return runAcceptedPass(result,session,options.completionIssue);
 },options);
 if(result.kind!=='conditional-replayed')reset();
 return {...result,cachedActionFailures:actionFailureMemo?.hits||0};
}

// Continue an accepted ledger using the canonical planner on a replayed copy.
export function continueLogicalResearchRoute(current,data,target,options={}){
 const trial=restoreForwardSession(data,current.exportRoute());
 const prefixLength=sessionActionCount(trial);
 const result=produceLogicalResearchRoute(target,data,{...options,newSession:()=>trial,trustedForwardSession:true});
 const w=trial.current();
 if(result.kind!=='conditional-replayed'||!w.researched.has(target)||w.disabled.has(target)||w.pendingFree)
  return {ok:false,reason:result.reason||'목표 활성 상태 미해결',result,prefixLength,appended:0};
 return {ok:true,session:trial,result,prefixLength,appended:sessionActionCount(trial)-prefixLength};
}

// Enumerate only event actions that the shared forward replay supports.
// A research-bearing event can continue giving items after its verified
// sole research reward is settled. OXCE 8.7.1 GeoscapeEventState.cpp
// transfers items independently of the later research draw. The indexed
// item occurrence validator is authoritative; do not invent a fallback
// for an event with an outstanding or unknown research reward.
export function specimenEventContinuationStep(data,world,route,candidate){
 if(candidate)return candidate.step;
 const script=itemOnlyEventScript(data,route.event,route.script.script);
 if(!script?.settledResearch||script.settledResearch!==route.research||
    !canReplayItemOnlyEvent(world,route.event,script))return null;
 return {type:'eventItem',event:route.event,script:script.script,assumeOutcome:true};
}

export function indexedOccurrenceRoutes(data,event){
 const routes=[],list=x=>Array.isArray(x)?x:[];
 for(const [research,sources] of Object.entries(data.eventResearchSources||data.researchEventSources||{})){
  if(!data.researchRules?.[research]||research==='STR_UNAVAILABLE')continue;
  // Match forwardGrantCandidates: a topic can have multiple indexed
  // descriptors for the same event. Keep all distinct script alternatives.
  const seen=new Set();
  for(const source of list(sources).filter(x=>x.event===event))for(const script of list(source.scripts)){
   if(!script?.script||seen.has(script.script))continue;
   seen.add(script.script);
   routes.push({script,step:{type:'eventResearch',event,script:script.script,research,assumeOutcome:true}});
  }
 }
 for(const route of itemOnlyEventIndex(data))if(route.event===event)
  routes.push({script:route.script,step:{type:'eventItem',event,script:route.script.script,assumeOutcome:true}});
 return routes;
}

// Derive occurrence candidates from the existing research pack, not from
// completion flags. Stop at the event and its immediate mandatory payouts.
export function indexedEventOccurrencePrefixes(pack,event,metadata,{maxActions=512,maxCandidates=8}={}){
 if(!event||!metadata||pack?.sourceMetadataSha256!==metadata)return [];
 const candidates=[],seen=new Set();
 for(const [source,row] of Object.entries(pack.rows||{})){
  const steps=row?.steps;if(!Array.isArray(steps))continue;
  for(let i=0;i<Math.min(steps.length,maxActions);i++){
   const step=steps[i];
   if(!['eventResearch','eventItem'].includes(step?.type)||step.event!==event)continue;
   let end=i+1;
   while(end<steps.length&&end<maxActions&&steps[end]?.type==='freeResearch')end++;
   if(steps[end]?.type==='freeResearch')continue;
   const prefix=steps.slice(0,end),key=JSON.stringify(prefix);
   if(seen.has(key))continue;seen.add(key);
   candidates.push({source,steps:prefix});
  }
 }
 return candidates.sort((a,b)=>a.steps.length-b.steps.length||a.source.localeCompare(b.source,'en')).slice(0,maxCandidates);
}

// Locate actual inventory-producing actions in the existing seed ledger.
// The index only proposes prefixes: stock, receipts and recipes are checked
// again by the live forward session, including consumption of materials.
export function indexedStockPrefixes(pack,data,item,{maxActions=512,maxCandidates=6,acceptCandidate=null,diverse=false,allowMapSpecimens=false}={}){
 const metadata=data.meta?.source?.metadataSha256,supply=data.itemSupply?.[item];
 if(!metadata||pack?.sourceMetadataSha256!==metadata||!supply?.exists)return [];
 const research=new Set((supply.researchGrants||[]).map(g=>g.research));
 const events=new Set((supply.eventGrants||[]).filter(g=>(g.grants||[]).some(x=>['every','everyMulti'].includes(x.mode)&&x.count>0)).map(g=>g.event));
 const recipes=new Set((supply.manufacture||[]).map(g=>g.id));
 // Recorded conditional recoveries (newspaper, quest equipment, etc.) are
 // stock-prefix candidates too. Match an actual indexed placement, not an
 // unrestricted externalInputs grant. Live gates, occurrence claims and
 // final stock still have to pass the same chronological replay.
 const mapWitnesses=new Map();
 const mapTerminal=step=>{
  const e=step?.mapLootEvidence,n=step?.items?.[item];
  if(!allowMapSpecimens||step?.type!=='externalInputs'||step.assumption!==true||
     e?.item!==item||Object.keys(step.items||{}).length!==1||
     !Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(e.month)||e.month<0||
     (step.functions||[]).length||Number(step.funds||0)!==0||indexedFiniteSupply(data,item))return false;
  const key=JSON.stringify([e,n]);
  if(!mapWitnesses.has(key))mapWitnesses.set(key,
   mapSpecimenRoutes(data,item,n,e.month).some(route=>
    route.evidence.month===e.month&&sameMapSpecimenSource(route.evidence,e)));
  return mapWitnesses.get(key);
 };
 const candidates=[],seen=new Set();
 for(const [source,row] of Object.entries(pack.rows||{})){
  const steps=row?.steps;if(!Array.isArray(steps))continue;
  for(let i=0;i<Math.min(steps.length,maxActions);i++){
   const s=steps[i];
   if(!(s?.type==='purchaseSpecimen'&&s.item===item||
     s?.type==='manufacture'&&(s.item===item||recipes.has(s.recipe)||Number(indexedFixedProduction(data,s.recipe)?.[item]||0)>0)||
     s?.type==='collectItemReward'&&(s.sourceType==='research'&&research.has(s.source)||s.sourceType==='event'&&events.has(s.source))||
     mapTerminal(s)))continue;
   const prefix=steps.slice(0,i+1),key=JSON.stringify(prefix);
   if(seen.has(key))continue;seen.add(key);
   candidates.push({source,steps:prefix});
  }
 }
 const ordered=candidates.sort((a,b)=>a.steps.length-b.steps.length||a.source.localeCompare(b.source,'en'));
 if(!acceptCandidate&&!diverse)return ordered.slice(0,maxCandidates);
 // Apply the caller's campaign/assumption filter BEFORE consuming slots.
 // Keep distinct terminal acquisitions ahead of near-identical prefixes.
 const selected=[],extra=[],mechanisms=new Set();
 for(const row of ordered){
  if(acceptCandidate&&!acceptCandidate(row))continue;
  if(!diverse){selected.push(row);if(selected.length>=maxCandidates)break;continue;}
  const step=row.steps.at(-1);
  const key=step.mapLootEvidence?
   JSON.stringify(['map',step.mapLootEvidence.placement,step.mapLootEvidence.deployment,step.mapLootEvidence.script,step.mapLootEvidence.block,step.mapLootEvidence.deploymentRow]):
   JSON.stringify([step.type,step.recipe||step.source||step.item,step.sourceType||null]);
  if(!mechanisms.has(key)){
   mechanisms.add(key);selected.push(row);
   if(selected.length>=maxCandidates)break;
  }else if(extra.length<maxCandidates)extra.push(row);
 }
 return [...selected,...extra].slice(0,maxCandidates);
}

// Restore joint stock and research requirements through the same replay.
// Never accept a restored flag if its recovery consumed the target stock.
export function settleStockResearch({required,active,stockReady,restore,acquireStock,exhausted=()=>false,pending=()=>false,maxPasses=3}){
 const ready=()=>required.every(active)&&stockReady()&&!pending();
 if(ready())return true;
 for(let pass=0;pass<maxPasses;pass++){
  if(exhausted()||pending())return false;
  for(const id of required){
   if(active(id))continue;
   if(exhausted()||pending()||!restore(id))return false;
  }
  if(pending())return false;
  if(!stockReady()&&(exhausted()||!acquireStock()))return false;
  if(ready())return true;
 }
 return false;
}

// Match the first recipe used by the existing replay, not a later duplicate
// outcome. Legacy rows with explicit quantity/cost are already usable.
// For v.o2 count-only rows, confirm the missing fields against the matching
// manufacture rule projection before allowing a conditional random outcome.
export function indexedRandomManufactureOptions(supply,item,definitions=null){
 const arr=x=>Array.isArray(x)?x:[];
 const seen=new Set(arr(supply?.manufacture).map(r=>r.id)),result=[];
 const ids=x=>x==null?[]:Array.isArray(x)&&x.every(y=>typeof y==='string')?[...new Set(x)].sort():null;
 const materials=x=>x==null?[]:typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([k,n])=>k&&Number.isSafeInteger(n)&&n>0)?Object.entries(x).sort(([a],[b])=>a.localeCompare(b,'en')):null;
 const equal=(a,b)=>a!==null&&b!==null&&JSON.stringify(a)===JSON.stringify(b);
 for(const row of arr(supply?.randomManufacture)){
  if(typeof row?.id!=='string'||seen.has(row.id))continue;seen.add(row.id);
  const quantity=row.quantity??row.count;
  if(!Number.isSafeInteger(quantity)||quantity<1||!Number.isSafeInteger(row.weight)||row.weight<1||!Number.isSafeInteger(row.weightTotal)||row.weightTotal<row.weight)continue;
  if(definitions){
   const f=definitions.get(row.id);
   if(!f||!Array.isArray(f.randomProducedItems)||!Number.isSafeInteger(f.cost)||f.cost<0||f.cost!==(row.cost??0)||
      !equal(ids(row.requires),ids(f.requires))||!equal(ids(row.requiresBaseFunc),ids(f.requiresBaseFunc))||
      !equal(materials(row.requiredItems),materials(f.requiredItems)))continue;
   const pool=f.randomProducedItems;
   if(!pool.every(x=>Array.isArray(x)&&Number.isSafeInteger(x[0])&&x[0]>=0&&x[1]&&typeof x[1]==='object')||
      pool.reduce((n,x)=>n+x[0],0)!==row.weightTotal||!pool.some(([weight,items])=>weight===row.weight&&items[item]===quantity))continue;
   result.push({...row,quantity,cost:f.cost});
  }else if(Number.isSafeInteger(row.quantity)&&row.quantity>0&&Number.isSafeInteger(row.cost)&&row.cost>=0)result.push(row);
 }
 return result;
}

// Preserve cheap candidates, but examine a different unresolved gate family
// before another recipe behind exactly the same research/facility gates.
// This changes search order only: every recipe still needs a successful replay.
export function prioritizeDistinctRecipeGates(values,{recipeOf=x=>x,active=()=>false,hasFunction=()=>false}={}){
 const seen=new Set(),first=[],rest=[];
 for(const [i,value] of values.entries()){
  const r=recipeOf(value);
  const research=(r?.requires||[]).filter(id=>!active(id)).slice().sort();
  const functions=(r?.requiresBaseFunc||[]).filter(id=>!hasFunction(id)).slice().sort();
  const key=research.length||functions.length?JSON.stringify([research,functions]):'ready:'+i;
  if(seen.has(key))rest.push(value);else{seen.add(key);first.push(value);}
 }
 return [...first,...rest];
}

// Plan production from live stock. A self-consuming recipe is a legal
// acquisition route only with a real seed and strictly positive net yield.
// Batch limits use the pre-batch inventory, just like campaign-proof replay.
export function specimenManufactureBatch(recipe,item,stock,goal){
 const gross=recipe.quantity??recipe.count,self=recipe.requiredItems?.[item]??0;
 if(!Number.isSafeInteger(gross)||gross<1||!Number.isSafeInteger(self)||self<0||
    !Number.isSafeInteger(stock)||stock<0||!Number.isSafeInteger(goal)||goal<=stock||
    gross<=self||stock<self)return null;
 const net=gross-self,remaining=Math.ceil((goal-stock)/net);
 const cap=recipe.weight!==undefined?1:Math.min(100,self?Math.floor(stock/self):100);
 return {net,remaining,needed:Math.min(cap,remaining)};
}

function produceLogicalResearchRoutePass(target,data,{seedPack=RESEARCH_SEED_PACK,newSession=newForwardSession,methodIndex=researchMethodIndex,maxAttempts=700,maxDepth=36,maxMethods=20,maxVisits=2400,maxDependencyOrders=12,preferOpen=[],priorityGoals=[],choiceBias=new Map(),choiceScope='',reserveChoices=false,actionFailureMemo=null,requireAcquiredSpecimens=false,maxExternalUnits=Infinity,avoidActive=[],preferMapLootEvidence=false,stockGoal=null,eventGoals=null,labSupplyGoal=null,preserveStockResearch=[],seedProtectedResearch=[],partialRank=null,allowIndexedRandomManufacture=false,randomManufactureRules=null,deadlineMs=Infinity}={}){
 const rules=data.researchRules,reverse=methodIndex(rules),session=newSession(data),forwardIndex=makeForwardIndex(data);
 const arr=x=>Array.isArray(x)?x:[],active=id=>session.current().researched.has(id)&&!session.current().disabled.has(id);
 // A closed branch without an indexed reenabler cannot be activated by
 // the modeled executor. Keep recoverable branches and reversible event
 // conflicts; do not confuse an ordinary missing prerequisite with closure.
 const permanentlyClosed=id=>session.current().disabled.has(id)&&!(reverse.get(id)||[]).some(x=>x.kind==='reenable'&&x.source!==id);
 const permanentlyActive=id=>active(id)&&!(reverse.get(id)||[]).some(x=>x.kind==='disable'&&x.source!==id);
 const initialWorld=session.current();
 let allowedDifficulties=routeDifficultyMemo.get(initialWorld);
 if(!allowedDifficulties){
  const audit=auditOriginCampaignContext(session.history().map(x=>x.step),data);
  allowedDifficulties=audit.kind==='compatible'?audit.allowedDifficulties:[0,1,2,3,4];
  routeDifficultyMemo.set(initialWorld,allowedDifficulties);
 }
 // Future actions can narrow this range, never expand it. The existing
 // append audit still checks the complete candidate and its exact context.
 const difficultyImpossible=script=>{
  const c=script?.otherConditions||{},min=c.minDifficulty==null?0:Number(c.minDifficulty),max=c.maxDifficulty==null?4:Number(c.maxDifficulty);
  return Number.isInteger(min)&&Number.isInteger(max)&&!allowedDifficulties.some(n=>n>=min&&n<=max);
 };
 const impossibleEvent=(script,event)=>incompatibleEventStart(session.current(),script,event)||difficultyImpossible(script)||earliestSpecimenEventMonth(script,session.current().month||0)===null||arr(script.researchPositive).some(permanentlyClosed)||arr(script.researchNegative).some(permanentlyActive);
 const visiting=new Set(),errors=[],future=new Set(preferOpen),demand=new Map(),laterGoals=new Set(arr(priorityGoals));
 // This checks the indexed supply model, not in-game impossibility.
 const externalLimit=requireAcquiredSpecimens?0:Number.isFinite(maxExternalUnits)?Math.max(0,Math.floor(maxExternalUnits)):Infinity;
 const externalUsed=()=>externalSpecimenAssumptions(session.history()).reduce((n,x)=>n+x.count,0);
 const indexedRandomRecipes=(supply,item)=>allowIndexedRandomManufacture?indexedRandomManufactureOptions(supply,item,randomManufactureRules):[];
 const indexedAcquisition=item=>{
  const s=data.itemSupply?.[item];
  return !!(s?.exists&&(specimenPurchase(data,item,1)||arr(s.manufacture).length||
   arr(s.researchGrants).length||arr(s.eventGrants).length||indexedRandomRecipes(s,item).length))||
   (session.itemRewards?.(item)||[]).some(x=>Number(x.items?.[item])>0);
 };
 const samplePossible=(r,id)=>{
  if(!r?.needItem)return true;
  const item=r.neededItem||id,w=session.current();
  if(Number(w.items[item])>=1||indexedAcquisition(item))return true;
  if(!(externalLimit>externalUsed())||indexedFiniteSupply(data,item))return false;
  // The map-evidence lane cannot acquire an unlocated item. A dummy
  // needItem research (e.g. GDX_010) is not a cheap physical laboratory
  // path just because its placeholder exists in the projected index.
  // Preserve the real lookup/free/event routes in options().
  if(preferMapLootEvidence){
   if(!data.itemSupply?.[item]?.exists)return false;
   const claimed=new Set(session.history().filter(({step})=>step?.type==='externalInputs'&&step.mapLootEvidence?.item===item).map(({step})=>mapSpecimenClaimKey(step.mapLootEvidence)));
   return mapSpecimenRoutes(data,item,1,w.month||0,{excludeEvidence:e=>claimed.has(mapSpecimenClaimKey(e))})
    .some(route=>!arr(route.researchPositive).some(permanentlyClosed)&&!arr(route.researchNegative).some(permanentlyActive));
  }
  // Legacy permissive callers can retain explicitly disclosed assumptions
  // only for real source item IDs, not exists:false virtual research rows.
  return data.itemSupply?.[item]?.exists===true||data.sourceItemIds?.has(item)===true;
 };
 const enterDemand=ids=>{for(const id of ids)demand.set(id,(demand.get(id)||0)+1);};
 const leaveDemand=ids=>{for(const id of ids){const n=demand.get(id)||0;if(n<=1)demand.delete(id);else demand.set(id,n-1);}};
 // Ranking only: future gates may legitimately close/reopen later.
 // The authoritative replay, not this hint, decides what is executable.
 const closureScores=new Map(),avoid=new Set(arr(avoidActive));
 const closurePenalty=id=>{
  if(!future.size&&!avoid.size)return 0;
  if(!closureScores.has(id))closureScores.set(id,researchClosureRisk(rules,id,future)+researchActivationRisk(rules,id,avoid));
  return closureScores.get(id);
 };
 let attempts=0,visits=0,best=[],bestReason="",budget=false,bestChoices=[],choiceTrail=[],reserveStopped=false;
 const initialLength=sessionActionCount(session);
 // Charge non-append search work and stop even when a failed source never
 // reaches replay. The caller may reserve part of its batch for other targets.
 const stopRequested=()=>{if(Date.now()>=deadlineMs||visits>=maxVisits)budget=true;return budget;};
 const visitSupply=()=>{if(stopRequested())return false;visits++;return true;};
 const rankedPartial=typeof partialRank==='function';
 let bestProgress=rankedPartial?partialRank(session.current()):null;
 function rememberPartial(reason,h=null){
  if(!rankedPartial||session.current().pendingFree||sessionActionCount(session)<=initialLength)return;
  const progress=partialRank(session.current());
  if(!Array.isArray(progress))return;
  const comparison=Array.isArray(bestProgress)?comparePartialProgress({partialProgress:progress,history:{length:sessionActionCount(session)}},{partialProgress:bestProgress,history:best}):1;
  if(comparison>0){
   best=h||session.chronologicalHistory?.()||session.history();
   bestProgress=progress.slice();bestReason=reason||'부분 목표 진행';
   bestChoices=choiceTrail.slice();
  }else if(comparison===0&&choiceTrail.length>bestChoices.length)bestChoices=choiceTrail.slice();
 }
 const rollback=n=>{
  if(rankedPartial&&sessionActionCount(session)>n)rememberPartial(errors.at(-1));
  while(sessionActionCount(session)>n)session.undo();
  choiceTrail=choiceTrail.filter(p=>p.at<=n);
 };
 const choiceKey=(kind,id,preferred)=>JSON.stringify([choiceScope,kind,id,preferred??null,[...visiting]]);
 const methodKey=o=>JSON.stringify([o.kind,typeof o.source==='string'?o.source:o.source?.event??o.source?.deployment??null,o.guard??null,o.script?.script??null,o.deps]);
 const failedChoices=new Map(),reachedBiasKeys=new Set();
 const probeChoice=(key,selected,alternatives)=>{
  const ids=[...new Set(alternatives)];if(ids.length<2)return;
  if(choiceBias.get(key)===selected)reachedBiasKeys.add(key);
  if(failedChoices.size>=32&&!failedChoices.has(key))failedChoices.delete(failedChoices.keys().next().value);
  if(!failedChoices.has(key))failedChoices.set(key,{key,selected,alternatives:ids,at:sessionActionCount(session)});
 };
 const noteChoice=(key,selected,alternatives,start)=>{
  const at=sessionActionCount(session);
  if(at>start&&choiceBias.get(key)===selected)reachedBiasKeys.add(key);
  if(at>start&&new Set(alternatives).size>1)choiceTrail.push({key,selected,alternatives:[...new Set(alternatives)],at});
  return true;
 };
 function record(reason){
  if(errors.length<25&&!errors.includes(reason))errors.push(reason);
  const h=session.chronologicalHistory?.()||session.history();
  if(rankedPartial)rememberPartial(reason,h);
  else if(h.length>best.length){best=h;bestReason=reason;bestChoices=choiceTrail.slice();}
  else if(h.length===best.length&&choiceTrail.length>bestChoices.length)bestChoices=choiceTrail.slice();
  if(reserveChoices&&!budget&&canReserveResearchRetry({attempts,visits,maxAttempts,maxVisits,prefixLength:Math.max(0,h.length-initialLength),choicePoints:choiceTrail})){
   bestChoices=choiceTrail.slice();reserveStopped=true;budget=true;
  }
 }
 function append(step){if(stopRequested()||attempts>=maxAttempts){budget=true;return false;}if(step.type==='externalInputs'&&preferMapLootEvidence&&!step.mapLootEvidence&&!isFacilityCapabilityStep(step)&&!isAbstractFundsStep(step)){const ids=Object.keys(step.items||{});for(const id of ids)record('지도 근거 없는 표본 확보 제외: '+id);for(const id of arr(step.functions))record('기지 기능 확보 미해결: '+id);if(Number(step.funds||0)>0)record('자금 확보 미해결: '+step.funds);return false;}if(step.type==='externalInputs'&&Number.isFinite(externalLimit)){const units=Object.values(step.items||{}).reduce((n,x)=>n+Number(x||0),0);if(units>0&&externalUsed()+units>externalLimit){record('외부 표본·재료 확보 가정 한도 초과: '+Object.keys(step.items).join(', '));return false;}}const {result,cached}=actionFailureMemo?actionFailureMemo.run(session,step):{result:session.append(step),cached:false};if(!cached)attempts++;if(!result.ok){record((step.id||step.research||step.type)+": "+result.reason);return false;}if(rankedPartial)rememberPartial(null);return true;}
 // Prior occurrence goals share the same ledger, search budget and choice
 // rollback as research. A source-less event is never injected as a flag.
 const eventVisiting=new Set(),occurrenceCache=new Map(),eventSeedCache=new Map();
 const generated=event=>Number(session.current().generatedEvents?.[event]||0)>0;
 function ensureEarlierEvents(script,event,depth){
  if(script.mode!=='oneTimeSequential')return true;
  return arr(script.oneTimeEarlier).every(previous=>previous!==event&&ensureEvent(previous,depth+1));
 }
 function ensureEvent(event,depth=0){
  if(generated(event))return true;
  // Do not spend any replay/seed budget on a different starting selection.
  if(incompatibleStartEvent(session.current(),event)){record('캠페인 시작 선택과 양립 불가: '+event);return false;}
  if(!event||stopRequested()||depth>maxDepth||eventVisiting.size>=Math.min(24,maxDepth)||eventVisiting.has(event)||session.current().pendingFree){
   record('선행 이벤트 순환 또는 탐색 한도: '+event);return false;
  }
  if(visits>=maxVisits){budget=true;return false;}visits++;
  const start=sessionActionCount(session);
  if(!occurrenceCache.has(event))occurrenceCache.set(event,indexedOccurrenceRoutes(data,event));
  const key=choiceKey('event-occurrence',event,null),idOf=x=>JSON.stringify(x.step);
  const eligible=occurrenceCache.get(event).filter(x=>x.script.executionOdds!==0&&!impossibleEvent(x.script,event)).map((route,i)=>({route,i,cost:supplyScriptCost(route.script)+missingScriptItems(route.script).length*4})).sort((a,b)=>a.cost-b.cost||a.i-b.i).map(x=>x.route);
  const ranked=rankResearchChoices(eligible,key,choiceBias,idOf);
  const routes=ranked.slice(0,Math.max(24,Math.min(72,maxMethods*2)));
  const alternatives=[...new Set(ranked.map(idOf))].slice(0,32);
  if(!eventSeedCache.has(event))eventSeedCache.set(event,indexedEventOccurrencePrefixes(seedPack,event,data.meta?.source?.metadataSha256));
  const seeds=eventSeedCache.get(event).filter(candidate=>initialGroupSeedAllowed(candidate,data,{requireAcquiredSpecimens,maxExternalUnits:externalLimit,preferMapLootEvidence}));
  const seedKey=choiceKey('event-occurrence-seed',event,null),seedOptions=['seed','search'];
  const searchFirst=choiceBias.get(seedKey)==='search';
  const tryEventSeed=()=>{
   const previous=new Set([...avoid].filter(active));
   for(const candidate of seeds){
    if(budget||attempts>=maxAttempts)break;
    const replay=replayCompatibleResearchSeed(candidate,session,{reuseActiveResearch:true,allowMapSpecimens:preferMapLootEvidence&&!requireAcquiredSpecimens,closedResearch:permanentlyClosed,occurrenceEvent:event,append,rollback,maxAppend:Math.min(64,Math.floor((maxAttempts-attempts)/3)),protectedIds:[...visiting,...demand.keys(),...laterGoals,...arr(seedProtectedResearch)]});
    if(!replay.ok)continue;
    if([...avoid].some(id=>active(id)&&!previous.has(id))){rollback(start);continue;}
    return true;
   }
   return false;
  };
  eventVisiting.add(event);
  let success=false;
  try{
   if(!searchFirst&&tryEventSeed()){success=true;return noteChoice(seedKey,'seed',seedOptions,start);}
   for(const route of routes){
    if(!budget)probeChoice(key,idOf(route),alternatives);
    if(budget)break;
    rollback(start);
    const script=route.script;
    const obtained=()=>generated(event)&&!session.current().pendingFree;
    const acceptOccurrence=()=>{success=true;noteChoice(key,idOf(route),alternatives,start);return seeds.length?noteChoice(seedKey,'search',seedOptions,start):true;};
    const earlierReady=ensureEarlierEvents(script,event,depth);
    if(obtained())return acceptOccurrence();
    if(!earlierReady)continue;
    // The original event gates are conjunctive, but acquiring them in
    // one fixed order can consume a required specimen or close a later gate.
    // Explore a bounded set of orders on the same replay, not new grants.
    const gateMark=sessionActionCount(session);
    const orders=[...researchOrderVariants(arr(script.researchPositive),Math.min(4,maxDependencyOrders))];
    const plans=specimenGatePlans(orders,missingScriptItems(script).length>0);
    const gateKey=choiceKey('event-gate-order',event,idOf(route)),planId=p=>JSON.stringify([p.deps,p.at]),planIds=plans.map(planId);
    for(const plan of rankResearchChoices(plans,gateKey,choiceBias,planId)){
     rollback(gateMark);if(budget)break;
     probeChoice(gateKey,planId(plan),planIds);
     let ok=true;
     for(const [i,id] of plan.deps.entries()){
      if(i===plan.at)ok=ensureScriptItems(script,depth);
      if(obtained()){noteChoice(gateKey,planId(plan),planIds,gateMark);return acceptOccurrence();}
      if(!ok)break;
      ok=active(id)||ensure(id,depth+1);
      if(obtained()){noteChoice(gateKey,planId(plan),planIds,gateMark);return acceptOccurrence();}
      if(!ok)break;
     }
     if(!ok)continue;
     const supplied=ensureScriptItems(script,depth);
     if(obtained()){noteChoice(gateKey,planId(plan),planIds,gateMark);return acceptOccurrence();}
     if(!supplied)continue;
     const negativesReady=ensureScriptNegatives(script,depth);
     if(obtained()){noteChoice(gateKey,planId(plan),planIds,gateMark);return acceptOccurrence();}
     if(!negativesReady||!arr(script.researchPositive).every(active)||!ensureScriptItems(script,depth)||arr(script.researchNegative).some(active))continue;
     if(obtained()){noteChoice(gateKey,planId(plan),planIds,gateMark);return acceptOccurrence();}
     const w=session.current(),month=earliestSpecimenEventMonth(script,w.month);
     if(month===null||month>w.month&&!append({type:'advanceMonth',month,assumeContinuity:true}))continue;
     if(!append(route.step)||!drain(null)||!generated(event))continue;
     noteChoice(gateKey,planId(plan),planIds,gateMark);return acceptOccurrence();
    }
   }
   rollback(start);
   if(searchFirst&&tryEventSeed()){success=true;return noteChoice(seedKey,'seed',seedOptions,start);}
   record('선행 이벤트의 실행 가능한 색인 경로 미해결: '+event);return false;
  }finally{eventVisiting.delete(event);if(!success)rollback(start);}
 }
 // Prefer already-earned fixed rewards and executable deterministic recipes.
 // A failed supply branch is rolled back before trying another source.
 const acquiring=new Set(),stockSeedCache=new Map();
 // A source with a mandatory unresolved ancestor cannot close that ancestor.
 // Do not confuse this branch-local condition with permanent impossibility.
 const circularGates=ids=>arr(ids).some(id=>visiting.has(id)&&!active(id));
 const scriptStock=mission=>mission?session.current().items:eventTriggerState(session.current()).triggerItems;
 const missingScriptItems=(script,mission=false)=>{const stock=scriptStock(mission);return stock==null?[]:arr(script.itemPositive).filter(id=>Number(stock[id]||0)<=0);};
 function ensureScriptItems(script,depth,mission=false){
  const seen=new Set();
  const required=[...new Set(arr(script.itemPositive))];
  for(let pass=0;pass<Math.min(32,Math.max(4,required.length*3));pass++){
   const missing=[...new Set(missingScriptItems(script,mission))],stock=scriptStock(mission);
   if(!missing.length)return stock==null||!arr(script.itemNegative).some(id=>Number(stock[id]||0)>0);
   const state=JSON.stringify(required.map(id=>[id,Number(stock?.[id]||0)]));
   if(budget||seen.has(state))break;seen.add(state);
   const key=choiceKey('script-items',script.script||'',JSON.stringify([mission,required,missing,[...acquiring]]));
   const ordered=rankResearchChoices(missing,key,choiceBias);
   let progressed=false;
   for(const id of ordered){
    if(budget)break;
    const mark=sessionActionCount(session);probeChoice(key,id,ordered);
    if(acquireIndexedSample(id,1,depth+1)&&!missingScriptItems(script,mission).includes(id)){
     noteChoice(key,id,ordered,mark);progressed=true;break;
    }
    rollback(mark);
   }
   if(!progressed)break;
  }
  const missing=missingScriptItems(script,mission),stock=scriptStock(mission);
  if(missing.length)record('이벤트·임무 필수 표본 확보 미해결: '+missing.join(', '));
  return stock==null||(!missing.length&&!arr(script.itemNegative).some(id=>Number(stock[id]||0)>0));
 }
 // Negative research gates may be reversible in the current campaign.
 // Only an actual indexed disabler completion is tried; never delete a flag,
 // replay an already completed one-shot source, or alter the canonical prefix.
 const negativeVisiting=new Set();
 function ensureScriptNegatives(script,depth){
  const forbidden=[...new Set(arr(script.researchNegative))];
  const required=arr(script.researchPositive);
  const seen=new Set();
  for(let pass=0;pass<Math.min(12,Math.max(1,forbidden.length*3));pass++){
   const missing=forbidden.filter(active);
   if(!missing.length)return required.every(active);
   const state=JSON.stringify(missing);
   if(stopRequested()||depth>maxDepth||seen.has(state))return false;
   seen.add(state);
   let progress=false;
   for(const id of missing){
    if(negativeVisiting.has(id))continue;
    const sources=rankResearchCandidatesByCost(
     [...new Set((reverse.get(id)||[]).filter(x=>x.kind==='disable').map(x=>x.source))]
      .filter(src=>rules[src]&&!active(src)&&!visiting.has(src)&&!permanentlyClosed(src)&&
       !arr(rules[src].disables).some(k=>required.includes(k)||laterGoals.has(k)&&active(k)||demand.has(k)&&active(k))),
     supplyGateCost,closurePenalty);
    const key=choiceKey('script-negative',id,script.script||'');
    negativeVisiting.add(id);
    try{
     for(const src of rankResearchChoices(sources,key,choiceBias).slice(0,maxMethods)){
      if(!visitSupply())break;
      const mark=sessionActionCount(session);probeChoice(key,src,sources);
      const ok=ensure(src,depth+1);
      if(ok&&!active(id)&&required.every(active)&&!session.current().pendingFree){
       noteChoice(key,src,sources,mark);progress=true;break;
      }
      rollback(mark);
     }
    }finally{negativeVisiting.delete(id);}
    if(progress)break;
   }
   if(!progress)return false;
  }
  return !forbidden.some(active)&&required.every(active);
 }
 // Rank specimen routes using the LIVE campaign and current dependency
 // stack, before truncating candidate lists. This is a search hint only:
 // alternate grants remain eligible and every action still uses replay.
 function supplyGateCost(id,depth=0,seen=new Set()){
  if(active(id))return 0;
  if(permanentlyClosed(id)||visiting.has(id)||seen.has(id))return 200;
  const r=rules[id];if(!r)return 80;
  if(depth>=Math.min(5,Math.max(2,Math.floor(maxDepth/10))))return 3;
  const next=new Set([...seen,id]);
  const cost=ids=>arr(ids).reduce((n,k)=>n+supplyGateCost(k,depth+1,next),0);
  const sample=r.needItem?(r.neededItem||id):null;
  const stockCost=sample&&Number(session.current().items[sample]||0)<1?(acquiring.has(sample)?200:4):0;
  // Use the same physical-supply admission hint as options(). Otherwise
  // an unindexed dummy item appears cheaper than its actual lookup source.
  const lab=samplePossible(r,id);
  let best=lab&&r.cost>=0&&!arr(r.requires).length?1+stockCost+cost(r.dependencies):1000;
  for(const m of reverse.get(id)||[]){
   if(m.kind==='unlock'&&lab)best=Math.min(best,2+stockCost+cost([m.source,...arr(r.requires)]));
   else if(['free','free-protected','lookup'].includes(m.kind))best=Math.min(best,3+cost([m.source,...(m.guard?[m.guard]:[])]));
  }
  for(const map of [data.eventResearchSources||data.researchEventSources,data.missionResearchSources])
   for(const source of arr(map?.[id]))for(const script of arr(source.scripts)){
    if(script.executionOdds===0||impossibleEvent(script,source.event)||circularGates(script.researchPositive))continue;
    best=Math.min(best,4+cost(script.researchPositive)+arr(script.researchNegative).filter(active).length*40);
   }
  return Math.min(1000,best);
 }
 const supplyGatesCost=ids=>arr(ids).reduce((n,id)=>n+supplyGateCost(id),0);
 const facilityVisiting=new Set();
 function functionCost(func,seen=new Set()){
  if(session.current().baseFunctions.has(func))return 0;
  if(seen.has(func)||seen.size>=8)return 10000;
  const next=new Set([...seen,func]);
  return Math.min(10000,...facilityProviders(data,func).map(([,r])=>1+supplyGatesCost(r.research)+arr(r.requires).reduce((n,k)=>n+functionCost(k,next),0)));
 }
 function ensureBaseFunctions(functions,depth=0){
  for(const func of arr(functions)){
   if(session.current().baseFunctions.has(func))continue;
   if(depth>maxDepth||facilityVisiting.has(func)||!visitSupply())return false;
   const start=sessionActionCount(session);facilityVisiting.add(func);
   let ok=false;
   try{
    const ready=readyFacilityCapabilityRoute(data,session.current(),func);
    if(ready?.length&&ready.every(append)&&session.current().baseFunctions.has(func)){ok=true;continue;}
    rollback(start);
    const candidates=facilityProviders(data,func).map(([id,r])=>({id,r,cost:1+supplyGatesCost(r.research)+arr(r.requires).reduce((n,k)=>n+functionCost(k,new Set([func])),0)})).sort((a,b)=>a.cost-b.cost||a.id.localeCompare(b.id));
    const key=choiceKey('facility-provider',func,depth),ids=candidates.map(c=>c.id);
    for(const {id,r} of rankResearchChoices(candidates,key,choiceBias,c=>c.id)){
     rollback(start);
     if(!visitSupply())break;
     probeChoice(key,id,ids);
     const materials=facilityMaterials(r),construction=r.construction;
     if(!materials||construction?.fakeUnderwaterOnly||construction?.upgradeOnly||
        arr(construction?.buildOverFacilities).length||
        arr(construction?.forbiddenBaseFunc).some(k=>session.current().baseFunctions.has(k)))continue;
     // The three real construction gates are conjunctive, not an acquisition
     // order. A material source can unlock required research or capabilities.
     // Preserve the original order first and explore only missing gates.
     const hasFunction=()=>session.current().baseFunctions.has(func);
     const researchReady=()=>arr(r.research).every(active);
     const functionsReady=()=>arr(r.requires).every(k=>session.current().baseFunctions.has(k));
     const materialRows=Object.entries(materials);
     const missingMaterials=()=>materialRows.filter(([k,n])=>Number(session.current().items[k]||0)<n);
     const materialReady=()=>!missingMaterials().length;
     const stages=['research','functions','materials'].filter(stage=>
      stage==='research'?!researchReady():stage==='functions'?!functionsReady():!materialReady());
     const orders=stages.length?[...researchOrderVariants(stages,6)]:[[]];
     const orderKey=choiceKey('facility-gate-order',func,JSON.stringify([id,stages]));
     const orderId=order=>JSON.stringify(order),orderIds=orders.map(orderId);
     const failedGates=new Set();
     const getMaterials=()=>{
      const seen=new Set();
      for(let pass=0;pass<Math.min(16,Math.max(4,materialRows.length*3));pass++){
       if(hasFunction()||materialReady())return true;
       if(stopRequested())return false;
       const w=session.current(),missing=missingMaterials();
       const state=JSON.stringify([materialRows.map(([k])=>Number(w.items[k]||0)),
        [...w.researched].sort(),[...w.disabled].sort(),[...w.baseFunctions].sort(),w.month,w.generatedEvents]);
       if(seen.has(state))return false;
       seen.add(state);
       const materialKey=choiceKey('facility-material',func,JSON.stringify([id,missing]));
       const materialIds=missing.map(([k])=>k);
       let progress=false;
       for(const [k,n] of rankResearchChoices(missing,materialKey,choiceBias,x=>x[0])){
        if(stopRequested())break;
        const mark=sessionActionCount(session);
        probeChoice(materialKey,k,materialIds);
        if(acquireIndexedSample(k,n,depth+1)&&(Number(session.current().items[k]||0)>=n||hasFunction())){
         noteChoice(materialKey,k,materialIds,mark);progress=true;break;
        }
        rollback(mark);
       }
       if(!progress)return false;
      }
      return hasFunction()||materialReady();
     };
     for(const order of rankResearchChoices(orders,orderKey,choiceBias,orderId)){
      rollback(start);if(!visitSupply())break;
      probeChoice(orderKey,orderId(order),orderIds);
      let gatesReady=true;
      for(const stage of order){
       if(hasFunction())break;
       const ready=stage==='research'?researchReady:stage==='functions'?functionsReady:materialReady;
       if(ready())continue;
       // Do not repeat the identical failed stage at the identical prefix.
       const state=JSON.stringify([stage,session.history().slice(start).map(x=>x.step)]);
       if(failedGates.has(state)){gatesReady=false;break;}
       const passed=stage==='research'?arr(r.research).every(k=>active(k)||ensure(k,depth+1)):
        stage==='functions'?ensureBaseFunctions(r.requires,depth+1):getMaterials();
       if(!passed&&!hasFunction()){failedGates.add(state);gatesReady=false;break;}
      }
      // The original replay consumes construction materials and rechecks
      // every live gate. No new facility or stock admission is introduced.
      if(hasFunction()||gatesReady&&researchReady()&&functionsReady()&&materialReady()&&
         append(facilityCapabilityStep(id,r))&&hasFunction()){
       noteChoice(orderKey,orderId(order),orderIds,start);
       ok=true;noteChoice(key,id,ids,start);break;
      }
     }
     if(ok)break;
    }
   }finally{facilityVisiting.delete(func);if(!ok)rollback(start);}
   if(!ok){record('시설 제공 경로 미해결: '+func);return false;}
  }
  return arr(functions).every(k=>session.current().baseFunctions.has(k));
 }
 const supplyScriptCost=script=>impossibleEvent(script)?10000:supplyGatesCost(script.researchPositive)+arr(script.researchNegative).filter(active).length*40+Math.min(20,Math.max(0,(earliestSpecimenEventMonth(script,session.current().month||0)??1000)-(session.current().month||0)));
 const supplyRecipeCost=recipe=>supplyGatesCost(recipe.requires)+Object.entries(recipe.requiredItems||{}).reduce((n,[id,count])=>n+(Number(session.current().items[id]||0)>=count?0:acquiring.has(id)?200:4),0)+arr(recipe.requiresBaseFunc).filter(id=>!session.current().baseFunctions.has(id)).length*100+(Number(recipe.cost||0)>Number(session.current().funds||0)?100:0);
 function collectEarnedStock(item,count){
  if(!session.current().pendingFree)for(const reward of (session.itemRewards?.(item)||[]).filter(x=>Number(x.items?.[item])>0)){
   if(budget||Number(session.current().items[item]||0)>=count)break;
   const mark=sessionActionCount(session);
   if(!append(reward.step))rollback(mark);
  }
  return Number(session.current().items[item]||0)>=count;
 }
 function acquireSample(item,count,depth=0){
  const stock=()=>Number(session.current().items[item]||0);
  if(stock()>=count)return true;
  // Bound stock nesting separately from research dependency depth. A late
  // research prerequisite may request its first specimen at depth > 4.
  if(!visitSupply()||depth>maxDepth||acquiring.size>=Math.min(12,Math.max(4,Math.ceil(maxDepth/4)))||acquiring.has(item)||session.current().pendingFree)return false;
  acquiring.add(item);
  try{
   for(const reward of (session.itemRewards?.(item)||[]).filter(x=>Number(x.items?.[item])>0)){
    if(budget)break;
    const n=sessionActionCount(session);
    if(!append(reward.step))rollback(n);
    if(stock()>=count)return true;
   }
   const supply=data.itemSupply?.[item];
   if(!supply?.exists)return false;
   // Reuse a complete recorded acquisition before searching for new supply.
   // Never inject external items; the same receipt and stock replay rules apply.
   const seedMark=sessionActionCount(session);
   const seedAllowed=x=>initialGroupSeedAllowed(x,data,{requireAcquiredSpecimens,maxExternalUnits:externalLimit,preferMapLootEvidence});
   if(!stockSeedCache.has(item))stockSeedCache.set(item,indexedStockPrefixes(seedPack,data,item,{
    maxActions:Math.min(1024,Math.max(512,initialLength+64)),
    maxCandidates:Math.min(12,Math.max(6,Math.ceil(maxMethods/2))),
    acceptCandidate:seedAllowed,diverse:true,
    allowMapSpecimens:preferMapLootEvidence&&!requireAcquiredSpecimens
   }));
   const seedOptions=['seed','search'],seedKey=choiceKey('specimen-seed',item,JSON.stringify([count,depth,[...acquiring]]));
   const candidates=stockSeedCache.get(item);
   const tryStockSeed=()=>{
    const before=new Set([...avoid].filter(active));
    for(const candidate of candidates){
     if(budget||attempts>=maxAttempts)break;
     const result=replayCompatibleResearchSeed(candidate,session,{reuseActiveResearch:true,allowMapSpecimens:preferMapLootEvidence&&!requireAcquiredSpecimens,closedResearch:permanentlyClosed,stockGoal:{item,count},append,rollback,
      maxAppend:Math.min(64,Math.floor((maxAttempts-attempts)/3)),protectedIds:[...visiting,...demand.keys(),...laterGoals,...arr(seedProtectedResearch),...arr(preserveStockResearch)]});
     if(!result.ok)continue;
     if([...avoid].some(id=>active(id)&&!before.has(id))){rollback(seedMark);continue;}
     return noteChoice(seedKey,'seed',seedOptions,seedMark);
    }
    return false;
   };
   const searchFirst=choiceBias.get(seedKey)==='search';
   if(!searchFirst&&tryStockSeed())return true;
   const collect=predicate=>{
    if(stock()>=count||budget||session.current().pendingFree)return;
    for(const reward of (session.itemRewards?.(item)||[]).filter(x=>Number(x.items?.[item])>0&&predicate(x))){
     if(budget||stock()>=count)break;
     // A rejected receipt must not hide another independently earned receipt.
     append(reward.step);
    }
   };
   // Resolving an event gate may itself produce the requested specimen.
   // Collect only replay-proven receipts before testing the next gate.
   const prepareSpecimenEvent=route=>{
    const script=route.script;
    const earlier=ensureEarlierEvents(script,route.event,depth);
    collect(()=>true);
    if(stock()>=count)return 'supplied';
    if(!earlier)return 'blocked';
    // Conjunctive event triggers do not impose an acquisition order.
    // Use the same bounded choice frontier as ensureEvent and map supply.
    const mark=sessionActionCount(session);
    const orders=[...researchOrderVariants(arr(script.researchPositive),Math.max(1,Math.min(4,maxDependencyOrders)))];
    const plans=specimenGatePlans(orders,missingScriptItems(script).length>0);
    const key=choiceKey('specimen-event-gate-order',item,JSON.stringify([route.event,script.script,route.research??null]));
    const planId=p=>JSON.stringify([p.deps,p.at]),ids=plans.map(planId);
    for(const plan of rankResearchChoices(plans,key,choiceBias,planId)){
     rollback(mark);if(budget)break;
     probeChoice(key,planId(plan),ids);
     const accept=status=>{noteChoice(key,planId(plan),ids,mark);return status;};
     let ok=true;
     for(const [i,id] of plan.deps.entries()){
      if(i===plan.at)ok=ensureScriptItems(script,depth);
      collect(()=>true);
      if(stock()>=count)return accept('supplied');
      if(!ok)break;
      ok=active(id)||ensure(id,depth+1);
      collect(()=>true);
      if(stock()>=count)return accept('supplied');
      if(!ok)break;
     }
     if(!ok)continue;
     const supplied=ensureScriptItems(script,depth);
     collect(()=>true);
     if(stock()>=count)return accept('supplied');
     if(!supplied)continue;
     const negativesReady=ensureScriptNegatives(script,depth);
     collect(()=>true);
     if(stock()>=count)return accept('supplied');
     if(negativesReady&&arr(script.researchPositive).every(active)&&ensureScriptItems(script,depth)&&!arr(script.researchNegative).some(active))return accept('ready');
    }
    rollback(mark);return 'blocked';
   };
   // Rank the full compatible source set before applying saved biases.
   // The replay visit/action limits and combination-depth limit bound work.
   // Precutting each source class makes later indexed alternatives unreachable.
   const rankSources=(xs,cost)=>xs.map((x,i)=>({x,i,cost:cost(x)})).sort((a,b)=>a.cost-b.cost||a.i-b.i).map(v=>v.x);
   const grants=rankSources(arr(supply.researchGrants).filter(g=>!visiting.has(g.research)&&!permanentlyClosed(g.research)),g=>supplyGateCost(g.research));
   const itemRoutes=rankSources(itemOnlyEventIndex(data).filter(route=>(route.items[item]>0||route.randomItems?.includes(item))&&canReplayItemOnlyEvent(session.current(),route.event,route.script)&&!impossibleEvent(route.script,route.event)&&!circularGates(route.script.researchPositive)),r=>supplyScriptCost(r.script));
   const fixedRoutes=rankSources(fixedSpecimenEventRoutes(data,item,{allowRandomOneOf:true}).filter(r=>!visiting.has(r.research)&&!permanentlyClosed(r.research)&&!impossibleEvent(r.script,r.event)&&!circularGates(r.script.researchPositive)),r=>supplyScriptCost(r.script));
   // A placement can supply only part of a bill of materials. Keep it in
   // the existing bounded supply combination alongside actual receipts.
   const allowMapSource=preferMapLootEvidence&&!requireAcquiredSpecimens&&!indexedFiniteSupply(data,item)&&arr(supply.mapLoot?.sources).length>0;
   const sourceRanks=[
    ...grants.map(g=>supplyGateCost(g.research)),
    ...itemRoutes.map(r=>supplyScriptCost(r.script)),
    ...fixedRoutes.map(r=>supplyScriptCost(r.script)),
    ...(allowMapSource?[6]:[])
   ];
   const eligibleRecipe=recipe=>!arr(recipe.requires).some(permanentlyClosed)&&!!specimenManufactureBatch(recipe,item,stock(),count)&&!Object.entries(recipe.requiredItems||{}).some(([id,q])=>id!==item&&acquiring.has(id)&&Number(session.current().items[id]||0)<q);
   const productionRecipes=()=>[...arr(supply.manufacture),...indexedRandomRecipes(supply,item)].filter(eligibleRecipe);
   const productionCost=r=>supplyRecipeCost(r)+(r.weight!==undefined?6+Math.log2(r.weightTotal/r.weight):0);
   const eligiblePurchase=()=>{const p=specimenPurchase(data,item,Math.max(1,count-stock()));return p&&!arr(p.research).some(permanentlyClosed)?p:null;};
   const purchaseCost=p=>{
    const w=session.current();
    // Abstract funding is permitted by the replay guard; do not rank an otherwise valid purchase behind a circular source merely for lack of cash.
    return p?supplyGatesCost(p.research)+arr(p.functions).filter(id=>!w.baseFunctions.has(id)).length*100:10000;
   };
   const finishRank=()=>Math.min(purchaseCost(eligiblePurchase()),...productionRecipes().map(productionCost));
   const sourceKeys=[
    ...grants.map(x=>JSON.stringify(['research',x.research])),
    ...itemRoutes.map(x=>JSON.stringify(['eventItem',x.event,x.script.script])),
    ...fixedRoutes.map(x=>JSON.stringify(['eventResearch',x.research,x.event,x.script.script])),
    ...(allowMapSource?[JSON.stringify(['map',item])]:[])
   ];
   const sources=[
    ...grants.map(grant=>()=>{
     if(budget||visiting.has(grant.research))return false;
     const rule=rules[grant.research];if(!rule)return false;
     const sourceStartStock=stock();
     // A primary completion may spawn items without adding a discovery
     // flag, or on an eligible rerun. A consumed specimen can make an
     // otherwise repeatable source disappear from the current lab frontier.
     // Establish its actual prerequisites and re-query that frontier,
     // rather than treating a currently unavailable source as impossible.
     const runGrant=()=>{
      const source=grant.research,mark=sessionActionCount(session),initialStock=stock();
      const candidate=()=>forwardLabCandidates(forwardIndex,session.current()).find(c=>c.id===source);
      const hasSeed=()=>!rule.needItem||(rule.neededItem||source)!==item||stock()>0;
      const paid=()=>{collect(()=>true);return stock()>initialStock;};
      let c=candidate();
      if(c&&hasSeed()){
       // Merely completing a topic is not a stock source. The primary
       // completion must yield a new, collectable, net-positive receipt.
       if(manual(source,null,c.kind==='repeat')&&paid())return true;
       rollback(mark);
      }
      const repeatPossible=rule.repeatable===true||
       active(source)&&(arr(rule.getOneFree).length||Object.keys(rule.getOneFreeProtected||{}).length);
      if(repeatPossible&&rule.cost>0&&!arr(rule.requires).length&&hasSeed()&&!stopRequested()){
       // Guard the source against a dependency/supply recursion. All
       // successful actions still pass through the existing replay.
       visiting.add(source);
       try{
        const ready=arr(rule.dependencies).every(id=>active(id)||ensure(id,depth+1))&&supplies(rule,source);
        if(paid())return true;
        c=ready?candidate():null;
        if(c&&hasSeed()&&manual(source,null,c.kind==='repeat')&&paid())return true;
       }finally{visiting.delete(source);}
       rollback(mark);
      }
      // First primary lab completion can pay spawnedItem; a lookup/free
      // discovery need not do so. Prepare actual lab gates before ensure()
      // selects a cheaper but non-paying discovery. Use the same bounded
      // specimen/dependency insertion points as ordinary lab acquisition.
      if(!active(source)&&!session.current().disabled.has(source)&&rule.cost>0&&hasSeed()&&!stopRequested()){
       // A primary award can be blocked only by its sample or facility,
       // even when every research dependency is already discovered. Do not
       // discard that real lab route before trying supplies(); a subsequent
       // generic ensure() could choose a lookup/free discovery that pays no
       // primary item receipt. Deduplicate equivalent unmet gate sets.
       const labMethods=new Map();
       for(const method of options(source).filter(m=>m.kind==='lab')){
        const missing=[...new Set(method.deps.filter(id=>!active(id)))];
        const key=JSON.stringify(missing.slice().sort());
        if(!labMethods.has(key))labMethods.set(key,{...method,deps:missing});
       }
       const methods=[...labMethods.values()].slice(0,Math.min(4,maxMethods));
       for(const method of methods){
        const orders=method.deps.length?researchOrderVariants(method.deps,3):[[]];
        for(const deps of orders){
         for(const at of [...new Set([deps.length,0,Math.floor(deps.length/2)])]){
          rollback(mark);if(!visitSupply())break;
          visiting.add(source);
          try{
           let ready=true;
           for(let i=0;i<=deps.length;i++){
            if(i===at&&(!hasSeed()||!supplies(rule,source))){ready=false;break;}
            if(i<deps.length&&!active(deps[i])&&!ensure(deps[i],depth+1)){ready=false;break;}
           }
           if(paid())return true;
           if(!ready||!hasSeed())continue;
           c=candidate();
           if(c&&manual(source,null,c.kind==='repeat')&&paid())return true;
          }finally{visiting.delete(source);}
         }
         if(budget)break;
        }
        if(budget)break;
       }
       rollback(mark);
      }
      // A directly drawn free research topic is also a primary item
      // side-effect source (item-reward-replay.mjs / primaryResearchSources).
      // Generic ensure(source) may discover it via lookup or an automatic
      // unlock, without earning the actual receipt. Prepare its indexed
      // free-award parents independently and accept only a new receipt.
      // A parent already discovered may still have a legal repeat draw;
      // ensure(parent,...,source) and drain enforce its real live frontier.
      if(!active(source)&&!session.current().disabled.has(source)&&!stopRequested()){
       const parents=(reverse.get(source)||[]).filter(m=>
        ['free','free-protected'].includes(m.kind)&&rules[m.source]&&
        m.source!==source&&!visiting.has(m.source)&&!permanentlyClosed(m.source)&&
        (!m.guard||m.guard!==source&&!permanentlyClosed(m.guard)&&(!visiting.has(m.guard)||active(m.guard))));
       const parentKey=m=>JSON.stringify([m.kind,m.source,m.guard??null]);
       const distinct=rankResearchCandidatesByCost([...new Map(parents.map(m=>[parentKey(m),m])).values()],
        m=>supplyGateCost(m.source)+(m.guard?supplyGateCost(m.guard):0));
       const key=choiceKey('specimen-primary-free',item,source),alternatives=distinct.map(parentKey);
       for(const m of rankResearchChoices(distinct,key,choiceBias,parentKey).slice(0,maxMethods)){
        rollback(mark);if(!visitSupply())break;
        probeChoice(key,parentKey(m),alternatives);
        visiting.add(source);
        try{
         if(m.guard&&!active(m.guard)&&!ensure(m.guard,depth+1))continue;
         if(paid())return noteChoice(key,parentKey(m),alternatives,mark);
         if(active(source))continue;
         if(ensure(m.source,depth+1,source)&&paid())
          return noteChoice(key,parentKey(m),alternatives,mark);
         if(paid())return noteChoice(key,parentKey(m),alternatives,mark);
        }finally{visiting.delete(source);}
       }
       rollback(mark);
      }
      // A primary research can also be awarded by a real eligible event.
      // The shared receipt model distinguishes event completion from
      // mere discovery, lookup or a mission-only award.
      const triedEvents=new Set(),eventKey=(event,script)=>JSON.stringify([event,script]);
      for(const event of forwardGrantCandidates(forwardIndex,session.current(),{researchId:source,includeMissions:false})){
       if(stopRequested())break;
       if(event.step?.type!=='eventResearch')continue;
       triedEvents.add(eventKey(event.step.event,event.step.script));
       if(append(event.step)&&drain(null)&&paid())return true;
       rollback(mark);
      }
      // The live frontier omits events with unmet gates or future month
      // windows. Prepare only indexed events awarding this exact research.
      // The shared eligibility and receipt replay remain authoritative.
      const deferred=arr((data.eventResearchSources||data.researchEventSources)?.[source])
       .flatMap(row=>arr(row.scripts).map(script=>({event:row.event,research:source,script})))
       .filter(route=>route.script?.script&&!triedEvents.has(eventKey(route.event,route.script.script))&&
        route.script.executionOdds!==0&&!impossibleEvent(route.script,route.event)&&!circularGates(route.script.researchPositive))
       .sort((a,b)=>supplyScriptCost(a.script)-supplyScriptCost(b.script)).slice(0,Math.min(8,maxMethods));
      for(const route of deferred){
       rollback(mark);if(!visitSupply())break;
       visiting.add(source);
       try{
        const prep=prepareSpecimenEvent(route);
        if(paid())return true;
        if(prep!=='ready')continue;
        const w=session.current(),month=earliestSpecimenEventMonth(route.script,w.month||0);
        if(month===null||month>w.month&&!append({type:'advanceMonth',month,assumeContinuity:true}))continue;
        const c=forwardGrantCandidates(forwardIndex,session.current(),{researchId:source,includeMissions:false})
         .find(c=>c.step?.type==='eventResearch'&&c.step.event===route.event&&c.step.script===route.script.script);
        if(c&&append(c.step)&&drain(null)&&paid())return true;
       }finally{visiting.delete(source);}
      }
      rollback(mark);
      return false;
     };
     // A repeatable topic may still be undiscovered and have unmet gates.
     // Try its available completion, then establish its initial prerequisites.
     const checkpoint=sessionActionCount(session);
     if(!runGrant()){
      rollback(checkpoint);
      if(active(grant.research)||!ensure(grant.research,depth+1))return false;
     }
     collect(()=>true);
     // Repeatable research may award fewer specimens than a downstream
     // recipe needs. Each extra completion must be available in the live
     // research frontier and must earn a distinct, stock-increasing receipt.
     // Explicitly repeatable topics can produce primary receipts without
     // becoming discovered. Do not require a discovery flag for those
     // topics; runGrant still enforces actual availability each time.
     for(let run=0;run<Math.min(64,Math.max(16,count-sourceStartStock))&&stock()<count&&(active(grant.research)||rule.repeatable===true)&&!stopRequested();run++){
      const mark=sessionActionCount(session),prior=stock();
      if(!runGrant()){rollback(mark);break;}
      collect(()=>true);
      if(stock()<=prior){rollback(mark);break;}
     }
     if(stock()>sourceStartStock)return true;
     // Discovery alone is not a completed supply branch.
     rollback(checkpoint);return false;
    }),
    ...itemRoutes.map(route=>()=>{
     if(budget)return false;
     const before=stock(),script=route.script;
     collect(()=>true);
     if(stock()>=count||!canReplayItemOnlyEvent(session.current(),route.event,script))return stock()>before;
     const prep=prepareSpecimenEvent(route);
     if(prep!=='ready'||!canReplayItemOnlyEvent(session.current(),route.event,script))return stock()>before;
     // Repeated weighted receipts are separate replayed occurrences, not
     // a deeper chain of unrelated sources. Match the bounded research-event
     // supply lane; stop on a failed gate or a non-increasing stock balance.
     let progressed=stock()>before;
     for(let run=0;run<Math.min(64,Math.max(16,count-before))&&stock()<count&&!stopRequested();run++){
      const mark=sessionActionCount(session),prior=stock(),w=session.current();
      if(!canReplayItemOnlyEvent(w,route.event,script))break;
      const month=earliestSpecimenEventMonth(script,w.month||0);
      if(month===null||month>w.month&&!append({type:"advanceMonth",month,assumeContinuity:true})){rollback(mark);break;}
      if(!append({type:"eventItem",event:route.event,script:script.script,assumeOutcome:true})){rollback(mark);break;}
      collect(x=>x.sourceType==='event'&&x.source===route.event);
      if(stock()<=prior){rollback(mark);break;}
      progressed=true;
     }
     return progressed;
    }),
    ...fixedRoutes.map(route=>()=>{
     if(budget||visiting.has(route.research)||permanentlyClosed(route.research))return false;
     const before=stock(),script=route.script;
     const prep=prepareSpecimenEvent(route);
     if(prep!=='ready'||session.current().disabled.has(route.research))return stock()>before;
     // A previously discovered event topic can still be selected while
     // it has an available getOneFree award. Use the common live frontier,
     // never bypass one-time, closure, month or event trigger checks.
     let progressed=stock()>before;
     for(let run=0;run<Math.min(64,Math.max(16,count-before))&&stock()<count&&!stopRequested();run++){
      const mark=sessionActionCount(session),before=stock();
      const w=session.current(),month=earliestSpecimenEventMonth(script,w.month||0);
      if(month===null||month>w.month&&!append({type:"advanceMonth",month,assumeContinuity:true})){rollback(mark);break;}
      const candidate=forwardGrantCandidates(forwardIndex,session.current(),{researchId:route.research,includeMissions:false})
       .find(c=>c.step.event===route.event&&c.step.script===script.script);
      const step=specimenEventContinuationStep(data,session.current(),route,candidate);
      if(!step||!append(step)||!drain(null)){rollback(mark);break;}
      collect(x=>x.sourceType==='event'&&x.source===route.event);
      if(stock()<=before){rollback(mark);break;}
      progressed=true;
     }
     return progressed;
    }),
    ...(allowMapSource?[()=>assumeMapSample(item,count,false,false,true)]:[])
   ];
   const finish=(goal=count)=>{
   const count=goal;
   if(stock()>=count)return true;
   // Purchase and manufacture are alternatives for the same stock goal.
   // Rank all eligible sources before applying retry preferences. Do not
   // discard valid later recipes merely because a cheaper route exists.
   // Existing append/visit/depth budgets still bound actual exploration.
   const purchase=eligiblePurchase();
   const finishOptions=prioritizeDistinctRecipeGates([...productionRecipes().map(recipe=>({kind:'recipe',recipe,key:JSON.stringify(['manufacture',recipe.id]),cost:productionCost(recipe)})),...(purchase?[{kind:'purchase',key:'purchase',cost:purchaseCost(purchase)}]:[])].sort((a,b)=>a.cost-b.cost),{
    recipeOf:o=>o.recipe||{requires:purchase?.research||[],requiresBaseFunc:purchase?.functions||[]},active,hasFunction:id=>session.current().baseFunctions.has(id)
   });
   // The complete ledger prefix up to finishBase is identical for all these
   // candidates. Memoize only failed shared gates at an identical suffix;
   // material acquisition and a changed history remain independent trials.
   const finishBase=sessionActionCount(session),sharedGateFailures=new Set();
   const finishKey=choiceKey('specimen-finish',item,JSON.stringify([count,depth,stock(),[...acquiring]]));
   for(const option of rankResearchChoices(finishOptions,finishKey,choiceBias,x=>x.key)){
    if(!budget)probeChoice(finishKey,option.key,finishOptions.map(x=>x.key));
    if(budget)break;
    if(option.kind==='purchase'){
     const n=sessionActionCount(session);
     let ok=purchase.research.every(id=>active(id)||ensure(id,depth+1));
     collect(()=>true);
     if(stock()>=count)return noteChoice(finishKey,option.key,finishOptions.map(x=>x.key),n);
     const facilityReady=ok&&ensureBaseFunctions(purchase.functions,depth+1);
     collect(()=>true);
     if(stock()>=count)return noteChoice(finishKey,option.key,finishOptions.map(x=>x.key),n);
     ok=facilityReady;
     const remainingPurchase=specimenPurchase(data,item,count-stock());
     const w=session.current(),functions=(remainingPurchase?.functions||[]).filter(id=>!w.baseFunctions.has(id));
     const funds=Math.max(0,(remainingPurchase?.cost||0)-Number(w.funds||0));
     if(ok&&remainingPurchase&&remainingPurchase.research.every(active)&&!functions.length){
      if(funds)ok=append({type:"externalInputs",items:{},functions:[],funds,assumption:true,reason:"표본 구매의 논리적 자금 조건: "+item});
      if(ok&&append({type:"purchaseSpecimen",item,count:remainingPurchase.count,assumeAvailability:true})&&stock()>=count)return noteChoice(finishKey,option.key,finishOptions.map(x=>x.key),n);
     }
     rollback(n);continue;
    }
    const recipe=option.recipe,random=recipe.weight!==undefined;
    if(budget||!recipe.id||!Number.isSafeInteger(recipe.quantity)||recipe.quantity<1||
      !Number.isSafeInteger(recipe.cost)||recipe.cost<0)continue;
    const n=sessionActionCount(session);
    const materials=Object.entries(recipe.requiredItems||{});
    if(materials.some(([,q])=>!Number.isSafeInteger(q)||q<1))continue;
    // All recipe gates are conjunctive; they do not prescribe the order
    // in which the campaign must obtain research, facilities and inputs.
    // A material route can itself unlock a research or facility prerequisite.
    // Try the original order first and only expand the genuinely missing gates.
    const requires=arr(recipe.requires),baseFuncs=arr(recipe.requiresBaseFunc);
    const researchReady=()=>requires.every(active);
    const facilityReady=()=>baseFuncs.every(id=>session.current().baseFunctions.has(id));
    const firstBatch=specimenManufactureBatch(recipe,item,stock(),count);
    const canPrefetch=!!firstBatch&&firstBatch.needed>0&&firstBatch.needed<=100&&
      materials.some(([id,q])=>id!==item&&!acquiring.has(id)&&q*firstBatch.needed<=1000000&&Number(session.current().items[id]||0)<q*firstBatch.needed);
    const gateOrders=[['research','facility']];
    if(!researchReady()&&!facilityReady())gateOrders.push(['facility','research']);
    if(canPrefetch&&(!researchReady()||!facilityReady())){
     gateOrders.push(['materials','research','facility']);
     if(!researchReady()&&!facilityReady())gateOrders.push(['materials','facility','research']);
     if(!facilityReady())gateOrders.push(['research','materials','facility']);
     if(!researchReady())gateOrders.push(['facility','materials','research']);
    }
    const gateKey=choiceKey('specimen-manufacture-gates',item,JSON.stringify([recipe.id,count,depth,stock(),[...acquiring]]));
    const gateId=order=>order.join('|'),gateIds=gateOrders.map(gateId);
    // Never repeat a failed gate in the same actual campaign state merely
    // because a different ordering reached that same checkpoint.
    const gateFailures=new Set();
    const gateState=(stage)=>{
     const w=session.current();
     return JSON.stringify([stage,w.month,w.funds,[...w.researched].sort(),[...w.disabled].sort(),
      [...w.baseFunctions].sort(),w.items,w.otherItems,w.generatedEvents,w.globalFacilities,
      w.pendingFree,sessionActionCount(session)]);
    };
    const prefetch=()=>{
     let progress=false;
     const batch=specimenManufactureBatch(recipe,item,stock(),count);
     if(!batch||batch.needed<1||batch.needed>100)return false;
     const candidates=materials.filter(([id,q])=>id!==item&&!acquiring.has(id)&&q*batch.needed<=1000000&&Number(session.current().items[id]||0)<q*batch.needed);
     const key=choiceKey('specimen-prefetch-material',item,JSON.stringify([recipe.id,batch.needed,depth,stock(),[...acquiring]]));
     const ids=candidates.map(([id])=>id);
     for(const [id,q] of rankResearchChoices(candidates,key,choiceBias,x=>x[0])){
      if(stopRequested())break;
      const current=specimenManufactureBatch(recipe,item,stock(),count);
      if(!current||current.needed<1||current.needed>100||q*current.needed>1000000)continue;
      const wanted=q*current.needed;
      if(Number(session.current().items[id]||0)>=wanted)continue;
      const mark=sessionActionCount(session);probeChoice(key,id,ids);
      const obtained=acquireIndexedSample(id,wanted,depth+1);
      collect(()=>true);
      if(stock()>=count||obtained&&Number(session.current().items[id]||0)>=wanted){
       noteChoice(key,id,ids,mark);progress=true;
       if(stock()>=count)break;
      }else rollback(mark);
     }
     const current=specimenManufactureBatch(recipe,item,stock(),count);
     return progress||stock()>=count||!!current&&current.needed>0&&materials.every(([id,q])=>Number(session.current().items[id]||0)>=q*current.needed);
    };
    const finishMaterials=()=>{
    let ok=true;
    // Size remaining batches from live inventory, including any actual
    // coproducts or event receipts earned while resolving the gates.
    if(stock()>=count)return noteChoice(finishKey,option.key,finishOptions.map(x=>x.key),n);
    // Intermediate recipes may consume previously acquired ingredients.
    // Re-evaluate the whole bill of materials against the live ledger.
    const materialStates=new Set();
    for(let pass=0;ok&&stock()<count;pass++){
     const plan=specimenManufactureBatch(recipe,item,stock(),count);
     if(!plan||plan.needed<1){ok=false;break;}
     const {remaining:remainingBatches,needed}=plan;
     // Each random draw remains an explicit conditional outcome. For a
     // recycling recipe, never spend stock that has not yet been produced.
     if(budget||needed>100||materials.some(([,q])=>q*needed>1000000)){ok=false;break;}
     const inventory=session.current().items;
     const missing=materials.filter(([id,q])=>Number(inventory[id]||0)<q*needed);
     if(!missing.length){
      if(remainingBatches<=needed)break;
      // Large fixed orders and repeated random draws use bounded batches.
      // Each random draw remains a separate explicit conditional outcome.
      const w=session.current(),before=stock();
      if(pass>=64||!arr(recipe.requires).every(active)||
        arr(recipe.requiresBaseFunc).some(id=>!w.baseFunctions.has(id))){ok=false;break;}
      const batchFunds=Math.max(0,recipe.cost*needed-Number(w.funds||0));
      if(!Number.isSafeInteger(batchFunds)||batchFunds>1000000000||
        batchFunds>0&&!append({type:"externalInputs",items:{},functions:[],funds:batchFunds,assumption:true,reason:"표본 제조의 기지 기능·자금 가정: "+recipe.id})||
        !append({type:"manufacture",item,recipe:recipe.id,count:needed,...(random?{assumeOutcome:true}:{})})||
        stock()<=before){ok=false;break;}
      if(stock()>=count)return noteChoice(finishKey,option.key,finishOptions.map(x=>x.key),n);
      continue;
     }
     const materialWorld=session.current();
     // Equal bill-of-material balances need not mean equal acquisition
     // eligibility: research, event and mission progress can open a source.
     const state=JSON.stringify([needed,stock(),materialWorld.month,materialWorld.funds,
      [...materialWorld.researched].sort(),[...materialWorld.disabled].sort(),
      [...materialWorld.baseFunctions].sort(),materialWorld.items,materialWorld.otherItems,
      materialWorld.generatedEvents,materialWorld.globalFacilities,materialWorld.pendingFree,
      materialWorld.completedMissions instanceof Set?[...materialWorld.completedMissions].sort():materialWorld.completedMissions]);
     if(pass>=Math.min(64,Math.max(8,materials.length*4))||materialStates.has(state)){ok=false;break;}
     materialStates.add(state);
     // Material order matters when acquisition consumes another ingredient
     // or changes the availability of a later research/event gate. Try the
     // other missing inputs before abandoning this indexed recipe, and retain
     // the accepted order in the same bounded research-choice frontier.
     const materialKey=choiceKey('specimen-material',item,JSON.stringify([recipe.id,needed,depth,materials.map(([id])=>[id,Number(inventory[id]||0)]),[...acquiring]]));
     const materialId=([id])=>id;
     const ordered=rankResearchChoices(missing,materialKey,choiceBias,materialId);
     const alternatives=ordered.map(materialId);
     let supplied=false;
     for(const [id,q] of ordered){
      if(budget)break;
      // A recycling recipe must retain its real seed; never recursively
      // manufacture the very input it is currently trying to acquire.
      if(id===item)continue;
      const mark=sessionActionCount(session);
      probeChoice(materialKey,id,alternatives);
      const acquired=acquireIndexedSample(id,q*needed,depth+1);
      collect(()=>true);
      if(stock()>=count||acquired&&Number(session.current().items[id]||0)>=q*needed){
       noteChoice(materialKey,id,alternatives,mark);supplied=true;break;
      }
      rollback(mark);
     }
     if(!supplied){ok=false;break;}
    }
    if(ok&&stock()>=count)return noteChoice(finishKey,option.key,finishOptions.map(x=>x.key),n);
    const finalPlan=specimenManufactureBatch(recipe,item,stock(),count);
    const units=finalPlan?.remaining??0;
    if(!finalPlan||units<1||units>finalPlan.needed||materials.some(([id,q])=>q*units>1000000))return false;
    const w=session.current();
    const functions=arr(recipe.requiresBaseFunc).filter(id=>!w.baseFunctions.has(id));
    const funds=Math.max(0,recipe.cost*units-Number(w.funds||0));
    if(ok&&materials.every(([id,q])=>Number(w.items[id]||0)>=q*units)&&arr(recipe.requires).every(active)&&!functions.length&&funds<=1000000000){
     if(funds)ok=append({type:"externalInputs",items:{},functions:[],funds,assumption:true,reason:"표본 제조의 논리적 자금 조건: "+recipe.id});
     if(ok&&append({type:"manufacture",item,recipe:recipe.id,count:units,...(random?{assumeOutcome:true}:{})})&&stock()>=count)return noteChoice(finishKey,option.key,finishOptions.map(x=>x.key),n);
    }
    return false;
    };
    for(const order of rankResearchChoices(gateOrders,gateKey,choiceBias,gateId)){
     rollback(n);
     if(stopRequested())break;
     probeChoice(gateKey,gateId(order),gateIds);
     let ready=true;
     for(const stage of order){
      if(stage==='research'&&researchReady()||stage==='facility'&&facilityReady())continue;
      const state=gateState(stage);
      const sharedState=stage==='materials'?null:JSON.stringify([stage,stage==='research'?requires:baseFuncs,session.history().slice(finishBase).map(x=>x.step)]);
      if(gateFailures.has(state)||sharedState!==null&&sharedGateFailures.has(sharedState)){ready=false;break;}
      const passed=stage==='research'?requires.every(id=>active(id)||ensure(id,depth+1)):
        stage==='facility'?ensureBaseFunctions(baseFuncs,depth+1):prefetch();
      collect(()=>true);
      if(stock()>=count){
       noteChoice(gateKey,gateId(order),gateIds,n);
       return noteChoice(finishKey,option.key,finishOptions.map(x=>x.key),n);
      }
      if(!passed){gateFailures.add(state);if(sharedState!==null&&!budget)sharedGateFailures.add(sharedState);ready=false;break;}
     }
     if(ready&&researchReady()&&facilityReady()){
      // A ready research/facility prefix is not a successful recipe.
      // If material settlement fails, explore the next real gate ordering.
      if(finishMaterials())return noteChoice(gateKey,gateId(order),gateIds,n);
     }
    }
    rollback(n);
   }
   return stock()>=count;
   };
   // A finite lootbox recipe may produce the initial real stock for a
   // net-positive recycling recipe, without producing the entire demand.
   // Preserve that seed as one bounded supply choice and replay its
   // acquisition; never fabricate a seed or relax the material checks.
   const seedGoals=()=>[...new Set([...arr(supply.manufacture),...indexedRandomRecipes(supply,item)].flatMap(r=>{
    const self=r.requiredItems?.[item]??0,gross=r.quantity??r.count;
    return Number.isSafeInteger(self)&&Number.isSafeInteger(gross)&&self>stock()&&self<count&&gross>self&&
      !arr(r.requires).some(permanentlyClosed)?[self]:[];
   }))].sort((a,b)=>a-b);
   const seedSourceIndex=sources.length;
   if(seedGoals().length){
    sourceKeys.push(JSON.stringify(['manufactureSeed',item]));
    sourceRanks.push(10000);
    sources.push(()=>{
     const before=stock();
     for(const goal of seedGoals()){
      if(stopRequested())break;
      const mark=sessionActionCount(session);
      if(finish(goal)&&stock()>before)return true;
      rollback(mark);
     }
     return false;
    });
   }
   const keyOf=choice=>choice.kind==='finish'?'finish':sourceKeys[choice.index];
   const sourceChoiceKey=(level,before)=>choiceKey('specimen-source',item,JSON.stringify([count,depth,level,before,[...acquiring]]));
   const acquired=combineSpecimenSources({stock,needed:count,checkpoint:()=>sessionActionCount(session),rollback,sources,finish,exhausted:stopRequested,
    maxDepth:Math.min(8,Math.max(3,allowMapSource?count-stock():Math.ceil((count-stock())/16))),maxExtraTrials:allowMapSource||count-stock()>48?24:16,
    rankChoices:(choices,level,before)=>{
     const finishCost=finishRank();
     const cost=c=>c.kind==='finish'?finishCost:c.index===seedSourceIndex&&seedGoals().length?finishCost-0.5:(sourceRanks[c.index]??10000);
     const ranked=rankResearchChoices(choices.slice().sort((a,b)=>cost(a)-cost(b)),sourceChoiceKey(level,before),choiceBias,keyOf);
     return ranked;
    },
    onTrial:(choice,choices,level,before)=>probeChoice(sourceChoiceKey(level,before),keyOf(choice),choices.map(keyOf)),
    onAccepted:(choice,choices,level,before,mark)=>noteChoice(sourceChoiceKey(level,before),keyOf(choice),choices.map(keyOf),mark)});
   if(acquired)return candidates.length?noteChoice(seedKey,'search',seedOptions,seedMark):true;
   if(searchFirst){rollback(seedMark);return tryStockSeed();}
   return false;
  }finally{acquiring.delete(item);}
 }
 // A map-supported route remains an external item assumption and spends
 // the same external-unit budget. Only add it after the indexed mission
 // gates have been established in this continuous campaign.
 // The conditional-map lane must not exhaust its search on a cyclic
 // manufacture/research source before trying an already eligible placement.
 // Strict replay still uses only recorded receipts, purchases and recipes.
 function acquireIndexedSample(item,count,depth=0){
  if(Number(session.current().items[item]||0)>=count)return true;
  if(stopRequested()||depth>maxDepth||acquiring.has(item))return false;
  // Prefer already earned receipts over a new conditional recovery.
  if(collectEarnedStock(item,count))return true;
  if(preferMapLootEvidence&&!requireAcquiredSpecimens){
   if(assumeMapSample(item,count,true))return true;
   // Try a small shortlist of noncyclic, low-cost indexed placements before
   // recursively exploring a supply chain that may require this same topic.
   if(!budget&&assumeMapSample(item,count,false,true))return true;
  }
  if(acquireSample(item,count,depth))return true;
  return !budget&&assumeMapSample(item,count);
 }
 function assumeMapSample(item,count,readyOnly=false,lowCostOnly=false,partialSource=false){
  const remaining=()=>Math.max(0,count-Number(session.current().items[item]||0));
  if(!remaining())return true;
  const recoverable=()=>Math.min(remaining(),Math.max(0,Math.floor(externalLimit-externalUsed())));
  // A partial source is called inside acquireSample's existing cycle guard.
  // All standalone callers still require the full requested stock.
  const ownedByCaller=acquiring.has(item);
  if(!preferMapLootEvidence||requireAcquiredSpecimens||!visitSupply()||recoverable()<1||(!partialSource&&recoverable()<remaining())||ownedByCaller!==partialSource||indexedFiniteSupply(data,item))return false;
  const start=sessionActionCount(session);
  if(!ownedByCaller)acquiring.add(item);
  try{
   const initial=session.current();
   // Match the cloud admission rule before spending search budget on a
   // placement/month already claimed in the accepted or trial ledger.
   const claimedKey=mapSpecimenClaimKey;
   const unclaimedMapRoutes=(n,month)=>{
    const claimed=new Set(session.history().filter(({step})=>step?.type==='externalInputs'&&step.mapLootEvidence).map(({step})=>claimedKey(step.mapLootEvidence)));
    return mapSpecimenRoutes(data,item,n,month,{excludeEvidence:e=>claimed.has(claimedKey(e)),allowPartial:partialSource});
   };
   const hasInitially=id=>Number(initial.items?.[id]||0)>0||Number(initial.otherItems?.[id]||0)>0;
   const mapRoutes=unclaimedMapRoutes(recoverable(),initial.month||0)
    .filter(route=>!arr(route.researchPositive).some(permanentlyClosed)&&!arr(route.researchNegative).some(permanentlyActive)&&!circularGates(route.researchPositive)&&!arr(route.itemPositive).some(id=>acquiring.has(id)&&!hasInitially(id)))
    .filter(route=>!readyOnly||(route.evidence.month===initial.month&&arr(route.researchPositive).every(active)&&!arr(route.researchNegative).some(active)&&arr(route.itemPositive).every(hasInitially)&&!arr(route.itemNegative).some(hasInitially)))
    .map((route,i)=>({route,i,score:supplyGatesCost(route.researchPositive)+arr(route.researchNegative).filter(active).length*100+Math.max(0,Number(route.evidence.month||0)-Number(session.current().month||0))}))
    .filter(x=>!lowCostOnly||x.score<40&&arr(x.route.itemPositive).every(hasInitially))
    .sort((a,b)=>a.score-b.score||(b.route.quantity||0)-(a.route.quantity||0)||a.i-b.i).map(x=>x.route);
   // Keep map-source choices in the existing retry frontier. Apply a
   // saved preference before truncation so a different source can enter
   // the bounded shortlist on a subsequent cloud pass.
   const sourceKey=route=>JSON.stringify([route.evidence.terrain,route.evidence.block,route.evidence.deployment,route.evidence.mission,route.evidence.script,route.researchPositive,route.researchNegative,route.itemPositive,route.itemNegative,...(route.evidence.placement==='randomOnBlock'?['randomOnBlock']:[])]);
   const key=choiceKey('specimen-map',item,JSON.stringify([count,readyOnly,lowCostOnly,partialSource,remaining(),[...acquiring]]));
   // A dozen placements behind the same unresolved mission gate must not
   // exhaust the shortlist before an independent acquisition route is tried.
   // Do not discard any placement; ready routes remain separate candidates.
   const distinct=[],sameGates=[],gateFamilies=new Set();
   for(const route of mapRoutes){
    const gates=[arr(route.researchPositive).filter(id=>!active(id)).sort(),
      arr(route.researchNegative).filter(active).sort(),
      arr(route.itemPositive).filter(id=>!hasInitially(id)).sort(),
      arr(route.itemNegative).filter(hasInitially).sort()];
    const family=gates.some(g=>g.length)?JSON.stringify(gates):null;
    if(family!==null&&gateFamilies.has(family))sameGates.push(route);
    else{if(family!==null)gateFamilies.add(family);distinct.push(route);}
   }
   const ranked=rankResearchChoices([...distinct,...sameGates],key,choiceBias,sourceKey);
   const alternatives=[...new Set(ranked.map(sourceKey))].slice(0,32);
   const limit=lowCostOnly?3:Math.max(8,Math.min(24,maxMethods));
   for(const route of ranked.slice(0,limit)){
    rollback(start);if(budget)break;
    probeChoice(key,sourceKey(route),alternatives);
    // Research and item gates are conjunctive, not chronological.
    // A research gate can require one of the indexed mission gate items,
    // and item acquisition can consume stock or change research state.
    // Explore both gate orders on the existing replay before rejecting a
    // map source; all placement and live trigger checks remain mandatory.
    const has=id=>Number(session.current().items?.[id]||0)>0||Number(session.current().otherItems?.[id]||0)>0;
    const required=[...new Set(route.itemPositive)];
    const prepareItems=()=>{
     const gateStates=new Set();
     for(let pass=0;pass<Math.min(32,Math.max(4,required.length*3));pass++){
      const missing=required.filter(id=>!has(id));
      if(!missing.length)return 'ready';
      const w=session.current();
      const state=JSON.stringify([required.map(id=>[id,Number(w.items?.[id]||0),Number(w.otherItems?.[id]||0)]),route.researchPositive.map(active)]);
      if(budget||gateStates.has(state))return 'blocked';
      gateStates.add(state);
      const gateKey=choiceKey('specimen-map-gate-item',item,JSON.stringify([sourceKey(route),missing]));
      const ordered=rankResearchChoices(missing,gateKey,choiceBias);
      let progressed=false;
      for(const id of ordered){
       if(budget)break;
       const mark=sessionActionCount(session);
       probeChoice(gateKey,id,ordered);
       const ok=acquireIndexedSample(id,1,1);
       if(collectEarnedStock(item,count))return 'supplied';
       if(ok&&has(id)){noteChoice(gateKey,id,ordered,mark);progressed=true;break;}
       rollback(mark);
      }
      if(!progressed)return 'blocked';
     }
     return required.every(has)?'ready':'blocked';
    };
    const gateMark=sessionActionCount(session);
    const orders=researchOrderVariants(route.researchPositive,readyOnly?1:Math.max(1,Math.min(4,maxDependencyOrders)));
    // Reuse the event specimen planner's intermediate item boundaries.
    // Keep the legacy choice IDs for before/after to preserve saved biases.
    const plans=specimenGatePlans(orders,!readyOnly&&required.some(id=>!has(id)));
    const gateOrderKey=choiceKey('specimen-map-gate-order',item,sourceKey(route));
    const planId=p=>JSON.stringify([p.deps,p.at===p.deps.length?false:p.at===0?true:p.at]),planIds=plans.map(planId);
    for(const plan of rankResearchChoices(plans,gateOrderKey,choiceBias,planId)){
     rollback(gateMark);if(budget)break;
     probeChoice(gateOrderKey,planId(plan),planIds);
     const accept=()=>{noteChoice(gateOrderKey,planId(plan),planIds,gateMark);return noteChoice(key,sourceKey(route),alternatives,start);};
     let gatesReady=true;
     for(const [i,id] of plan.deps.entries()){
      if(i===plan.at){
       const result=prepareItems();
       if(result==='supplied')return accept();
       if(result!=='ready'){gatesReady=false;break;}
      }
      const ok=active(id)||ensure(id,1);
      if(collectEarnedStock(item,count))return accept();
      if(!ok){gatesReady=false;break;}
     }
     if(!gatesReady||!route.researchPositive.every(active))continue;
     const result=prepareItems();
     if(result==='supplied')return accept();
     if(result!=='ready'||!required.every(has))continue;
     // Resolve negative gates only through an indexed research completion
     // that actually disables the forbidden topic. Existing protection for
     // campaign goals, required research and permanent closures stays intact.
     if(route.researchNegative.some(active)){
      if(readyOnly)continue;
      const negativesReady=ensureScriptNegatives({...route,script:route.evidence.script},1);
      if(collectEarnedStock(item,count))return accept();
      if(!negativesReady)continue;
      const recheck=prepareItems();
      if(recheck==='supplied')return accept();
      if(recheck!=='ready')continue;
     }
     if(!remaining())return accept();
     const deficit=recoverable();
     if(deficit<1||(!partialSource&&deficit<remaining())||!route.researchPositive.every(active)||route.researchNegative.some(active)||!required.every(has)||route.itemNegative.some(has))continue;
     const w=session.current(),next=unclaimedMapRoutes(deficit,w.month||0).filter(x=>sameMapSpecimenSource(x.evidence,route.evidence)&&x.researchPositive.every(active)&&!x.researchNegative.some(active)&&x.itemPositive.every(has)&&(!x.itemNegative.length||w.otherItems!=null&&!x.itemNegative.some(has))).sort((a,b)=>(b.quantity||0)-(a.quantity||0)||a.evidence.month-b.evidence.month)[0];
     if(!next)continue;
     const quantity=partialSource?next.quantity:deficit;
     if(!Number.isSafeInteger(quantity)||quantity<1||quantity>deficit)continue;
     if(next.evidence.month>w.month&&!append({type:'advanceMonth',month:next.evidence.month,assumeContinuity:true}))continue;
     if(append({type:'externalInputs',items:{[item]:quantity},functions:[],funds:0,assumption:true,
      reason:'색인 임무 선행조건 충족 후 지도 표본 회수 가정: '+item,mapLootEvidence:next.evidence}))return accept();
    }
   }
   rollback(start);return false;
  }finally{if(!ownedByCaller)acquiring.delete(item);}
 }
 function supplies(rule,id){
  const sample=rule.needItem?(rule.neededItem||id):null;
  const functions=arr(rule.requiresBaseFunc);
  const sampleReady=()=>!sample||Number(session.current().items[sample]||0)>=1;
  const facilitiesReady=()=>functions.every(k=>session.current().baseFunctions.has(k));
  if(sampleReady()&&facilitiesReady())return true;
  // Research needs both live stock and real facility capabilities, but
  // OXCE does not impose an order on acquiring those prerequisites.
  // A sample can unlock a provider, and a provider can unlock a recipe
  // for the sample. Facility construction can also consume that sample.
  const mark=sessionActionCount(session);
  const missingSample=!sampleReady(),missingFacilities=!facilitiesReady();
  const orders=missingSample&&missingFacilities?['facility-first','sample-first']:
   [missingFacilities?'facility-first':'sample-first'];
  const key=choiceKey('research-supply-gate-order',id,JSON.stringify([sample,functions,missingSample,missingFacilities]));
  const failures=new Set();
  const stateKey=stage=>JSON.stringify([stage,session.history().slice(mark).map(h=>h.step)]);
  const attempt=(stage,ready,run)=>{
   if(ready())return true;
   if(stopRequested())return false;
   const state=stateKey(stage);
   if(failures.has(state))return false;
   const ok=run()&&ready();
   if(!ok)failures.add(state);
   return ok;
  };
  const getSample=()=>attempt('sample',sampleReady,()=>acquireIndexedSample(sample,1));
  const getFunctions=()=>attempt('facility',facilitiesReady,()=>ensureBaseFunctions(functions));
  let fallback=null;
  for(const order of rankResearchChoices(orders,key,choiceBias)){
   rollback(mark);
   if(stopRequested())break;
   if(orders.length>1)probeChoice(key,order,orders);
   // A failed first sample attempt does not rule out a later facility.
   // After a construction consumes stock, check the actual new inventory.
   if(order==='sample-first')getSample();
   if(!getFunctions())continue;
   if(!sampleReady())getSample();
   if(sampleReady()&&facilitiesReady())
    return orders.length>1?noteChoice(key,order,orders,mark):true;
   // Retain the previous permissive witness mode, but only after every
   // real supply ordering has failed. Never use this lane in strict mode.
   if(!requireAcquiredSpecimens&&!preferMapLootEvidence&&facilitiesReady()&&!fallback)
    fallback={order,steps:session.history().slice(mark).map(h=>h.step)};
  }
  if(fallback&&!stopRequested()&&sample&&
     (data.itemSupply?.[sample]?.exists===true||data.sourceItemIds?.has(sample)===true)&&!indexedFiniteSupply(data,sample)){
   const same=JSON.stringify(session.history().slice(mark).map(h=>h.step))===JSON.stringify(fallback.steps);
   if(!same)rollback(mark);
   const ready=same||fallback.steps.every(append);
   if(ready&&facilitiesReady()){
    if(sampleReady())return true;
    if(append({type:"externalInputs",items:{[sample]:1},functions:[],funds:0,assumption:true,reason:"원본 필요 표본의 외부 확보 가정: "+id}))
     return orders.length>1?noteChoice(key,fallback.order,orders,mark):true;
   }
  }
  rollback(mark);
  if(sample&&!sampleReady()){
   if(requireAcquiredSpecimens)record('외부 표본 주입 없이 확보할 경로 미해결: '+sample);
   else if(data.itemSupply?.[sample]?.exists!==true&&!data.sourceItemIds?.has(sample))record("표본 공급 근거 없음: "+sample);
   else if(indexedFiniteSupply(data,sample))record('한정 이벤트 공급 표본의 실제 수령 경로 미해결: '+sample);
   else record('실제 표본·시설 동시 충족 경로 미해결: '+sample);
  }
  return false;
 }
 function drain(preferred,round=0){
  const w=session.current(),t=w.pendingFree;
  if(!t)return true;
  if(round>=16){record("무료 지급 연쇄 제한");return false;}
  const outcomes=pendingFreeOutcomes(t,w);
  const possible=outcomes.map(a=>a.id);
  if(!possible.length){record("무료 지급 후보 없음: "+t.source);return false;}
  // Laboratory free awards run before source completion; allow temporary closures
  // that the still-active source explicitly reopens. Forward replay remains authoritative.
  const restoredBySource=(award,closed)=>t.phase==="before-source"&&!arr(rules[award]?.disables).includes(t.source)&&arr(rules[t.source]?.reenables).includes(closed);
  const safe=[...new Set(possible)].filter(id=>id!=="STR_UNAVAILABLE"&&!arr(rules[id]?.disables).some(x=>visiting.has(x)&&!(id===preferred&&x===t.source)&&!restoredBySource(id,x)));
  if(!safe.length){record("현재 목표와 충돌하는 무료 지급만 남음: "+t.source);return false;}
  const rank=id=>id===preferred?0:visiting.has(id)?1:demand.has(id)?2:laterGoals.has(id)?3:4;
  safe.sort((a,b)=>rank(a)-rank(b)||closurePenalty(a)-closurePenalty(b));
  const start=sessionActionCount(session),key=choiceKey('free',t.source,preferred);
  for(const id of rankResearchChoices(safe,key,choiceBias)){
   if(!budget)probeChoice(key,id,safe);
   if(budget)break;
   rollback(start);
   if(append({type:"freeResearch",source:t.source,research:id,assumeOutcome:outcomes.find(a=>a.id===id).conditional})&&drain(preferred,round+1))return noteChoice(key,id,safe,start);
  }
  rollback(start);return false;
 }
 function manual(id,preferred,repeat=false){
  const r=rules[id];if(!r||!(r.cost>0)||arr(r.requires).length||!supplies(r,id))return false;
  if(!append(repeat?{type:"repeatResearch",id,assumeAvailability:true}:{type:"research",id}))return false;
  return drain(preferred);
 }
 // Sequential getOneFree may put several mandatory payouts ahead of a
 // requested topic. Replay each legal repetition instead of skipping the
 // earlier payouts or abandoning a valid path after the first draw.
 function finishPreferred(source,preferred){
  if(!preferred||active(preferred))return true;
  while(!budget&&active(source)&&!active(preferred)){
   const before=session.current(),known=new Set(before.researched),closed=new Set(before.disabled);
   const mark=sessionActionCount(session);
   const changed=()=>{
    const after=session.current();
    return !after.pendingFree&&(active(preferred)||known.size!==after.researched.size||closed.size!==after.disabled.size||
     [...known].some(x=>!after.researched.has(x))||[...closed].some(x=>!after.disabled.has(x)));
   };
   // A lab rerun that produces no useful award must not hide other
   // acquisition methods for the same already discovered source.
   let ran=manual(source,preferred,true)&&changed();
   if(!ran){
    rollback(mark);
    for(const c of forwardGrantCandidates(forwardIndex,session.current(),{researchId:source,includeMissions:false})){
     if(budget)break;
     if(append(c.step)&&drain(preferred)&&changed()){ran=true;break;}
     rollback(mark);
    }
   }
   if(!ran&&!budget){
    // A repeat payout may be locked behind a later event window or another
    // indexed occurrence. Derive candidates only from the source's own
    // event scripts and submit the actual eligible action to the engine.
    const sources=arr((data.eventResearchSources||data.researchEventSources)?.[source]);
    const now=session.current().month||0;
    const routes=sources.flatMap(s=>arr(s.scripts).filter(script=>script.script&&!impossibleEvent(script,s.event)&&!circularGates(script.researchPositive)).map(script=>({
     event:s.event,script,month:earliestSpecimenEventMonth(script,now),
     cost:arr(script.researchPositive).filter(id=>!active(id)).length*10+arr(script.researchNegative).filter(active).length*100
    }))).filter(x=>x.month!==null).sort((a,b)=>a.cost-b.cost||a.month-b.month).slice(0,Math.max(4,Math.min(24,maxMethods)));
    for(const route of routes){
     rollback(mark);if(budget)break;
     if(!ensureEarlierEvents(route.script,route.event,visiting.size))continue;
     if(!arr(route.script.researchPositive).every(id=>active(id)||ensure(id,visiting.size+1))||
        !arr(route.script.researchPositive).every(active)||arr(route.script.researchNegative).some(active))continue;
     if(active(preferred)&&changed()){ran=true;break;}
     // Repeat event payouts must establish the same positive item gates as
     // the initial event path. Acquire only through the indexed planner;
     // item acquisition itself may fulfill the outstanding award.
     const supplied=ensureScriptItems(route.script,visiting.size);
     if(active(preferred)&&changed()){ran=true;break;}
     if(!supplied||!arr(route.script.researchPositive).every(active)||arr(route.script.researchNegative).some(active))continue;
     const current=session.current().month||0;
     // The current month is tried first; a later legal month can enable
     // a repeated occurrence whose current-month trigger is unavailable.
     const months=[...new Set([earliestSpecimenEventMonth(route.script,current),earliestSpecimenEventMonth(route.script,current+1)])].filter(m=>m!==null);
     const gateMark=sessionActionCount(session);
     for(const month of months){
      rollback(gateMark);if(budget)break;
      if(month>session.current().month&&!append({type:'advanceMonth',month,assumeContinuity:true}))continue;
      const c=forwardGrantCandidates(forwardIndex,session.current(),{researchId:source,includeMissions:false})
       .find(x=>x.step.event===route.event&&x.step.script===route.script.script);
      if(c&&append(c.step)&&drain(preferred)&&changed()){ran=true;break;}
     }
     if(ran)break;
    }
   }
   if(!ran){rollback(mark);record("반복 무료 지급의 실행 가능한 원천 미해결: "+source+" / "+preferred);return false;}
  }
  if(!active(preferred))record("순차 무료 지급 목표 미해결: "+preferred);
  return active(preferred);
 }
 function options(id){
  const rule=rules[id],out=[],inbound=reverse.get(id)||[];
  if(rule&&samplePossible(rule,id)){
   if(rule.cost>0&&!arr(rule.requires).length)out.push({kind:"lab",deps:arr(rule.dependencies),rank:0});
   else if(rule.cost===0&&!arr(rule.requires).length)out.push({kind:"auto",deps:arr(rule.dependencies),rank:2});
   for(const m of inbound.filter(x=>x.kind==="unlock")){
    if(rule.cost>0&&!arr(rule.requires).length)out.push({kind:"lab",deps:[m.source],rank:1,source:m.source});
    else if(rule.cost===0)out.push({kind:"auto",deps:[...arr(rule.requires),m.source],rank:2,source:m.source});
   }
  }
  for(const m of inbound.filter(x=>["free","free-protected","lookup"].includes(x.kind)))out.push({kind:m.kind,deps:[...(m.guard?[m.guard]:[]),m.source],source:m.source,guard:m.guard,rank:m.kind==="lookup"?2:4});
  for(const [kind,map] of [["event",data.eventResearchSources||data.researchEventSources],["mission",data.missionResearchSources]])for(const s of arr(map?.[id]))for(const script of arr(s.scripts)){
   if(script.executionOdds===0||kind==="mission"&&s.reward!=="mission-success"||impossibleEvent(script,s.event)||circularGates(script.researchPositive))continue;
   out.push({kind,deps:arr(script.researchPositive),rank:kind==="event"?5:8,source:s,script});
  }
  const estimates=new Map();
  function estimate(topic){
   if(active(topic))return 0;if(permanentlyClosed(topic))return 10000;if(visiting.has(topic))return 50;
   if(estimates.has(topic))return estimates.get(topic);
   const r=rules[topic];if(!r)return 60;
   const incoming=reverse.get(topic)||[],w=session.current();
   const lab=samplePossible(r,topic)&&(!arr(r.requires).length||r.cost===0);
   const missing=deps=>arr(deps).reduce((n,k)=>n+(active(k)?0:visiting.has(k)?12:1),0);
   const baseCost=1+(r.needItem?2:0)+(r.cost===0?2:0);
   let score=lab?baseCost+Math.min(20,missing(r.dependencies)+missing(r.requires)):45;
   for(const m of incoming){
    if(m.kind==="disable"||m.kind==="reenable"||visiting.has(m.source)||permanentlyClosed(m.source)||m.guard&&permanentlyClosed(m.guard))continue;
    if(m.kind==="unlock"){if(lab)score=Math.min(score,baseCost+(active(m.source)?0:3)+missing(r.requires));continue;}
    const source=rules[m.source];if(!source)continue;
    const sourceCost=active(m.source)?1:samplePossible(source,m.source)?2+(source.needItem?2:0)+Math.min(12,missing(source.dependencies)):14;
    score=Math.min(score,sourceCost+(m.guard&&!active(m.guard)?3:0)+(m.kind==="lookup"?1:3));
   }
   for(const map of [data.eventResearchSources||data.researchEventSources,data.missionResearchSources])for(const source of arr(map?.[topic]))for(const script of arr(source.scripts)){
    if(script.executionOdds===0||impossibleEvent(script,source.event)||arr(script.researchNegative).some(active))continue;
    score=Math.min(score,4+missing(script.researchPositive)+Math.min(5,Math.max(0,(Number(script.firstMonth)||0)-(w.month||0))));
   }
   if(w.disabled.has(topic))score+=incoming.some(x=>x.kind==="reenable")?6:30;
   estimates.set(topic,score);return score;
  }
  const score=o=>o.rank+o.deps.reduce((n,id)=>n+estimate(id),0)+(o.kind==="lab"&&rule.needItem?2:0)+
    [...new Set(o.deps)].reduce((n,id)=>n+closurePenalty(id),0);
  // Remove impossible mandatory dependencies BEFORE the method budget.
  // Otherwise numerous mutually exclusive role/event routes can consume
  // every slot, hiding a valid alternative even on larger retry tiers.
  const distinct=new Map(),blocked=new Set();
  for(const method of out){
   const closed=method.deps.filter(permanentlyClosed);
   if(closed.length){for(const dep of closed)blocked.add(dep);continue;}
   // An unresolved ancestor cannot be established recursively in this
   // pass. Preserve active ancestors and all noncyclic alternative methods.
   if(method.deps.some(dep=>visiting.has(dep)&&!active(dep)))continue;
   const key=JSON.stringify(method);if(!distinct.has(key))distinct.set(key,method);
  }
  if(!distinct.size&&blocked.size)record('현 캠페인에서 복구 불가능한 선행 연구: '+[...blocked].sort().join(' / '));
  return rankResearchCandidatesByCost([...distinct.values()],score);
 }
 // The live explorer and target search consume the same laboratory candidates.
 // A real completion can requeue a discovered zero-cost protected unlocker.
 // Lazy reverse completion graph: only actual ruleset relationships.
 let completionPredecessors=null;
 function runCompletionTrigger(id,preferred,accept,{sourceIds=[]}={}){
  if(budget||session.current().pendingFree)return false;
  const sourceSet=new Set(sourceIds),graph=closureGraph(rules);
  function related(src){
   if(sourceSet.has(src))return 0;
   const seen=new Set([src]),q=[[src,0]];
   for(let i=0;i<q.length&&i<128;i++){
    const [topic,depth]=q[i];
    if(topic===id||sourceSet.has(topic))return depth+1;
    if(depth>=Math.min(10,Math.max(4,Math.ceil(maxDepth/8))))continue;
    for(const next of graph.get(topic)||[])if(!seen.has(next)){seen.add(next);q.push([next,depth+1]);}
   }
   return 20;
  }
  const w=session.current(),candidates=[];
  for(const c of forwardLabCandidates(forwardIndex,w)){
   const src=c.id,r=rules[src],distance=related(src),direct=sourceSet.has(src);
   if(src===id||visiting.has(src)&&!direct)continue;
   if(distance===20&&(c.kind==='repeat'||r.repeatable||Object.keys(c.missing.items).length||c.missing.functions.length))continue;
   if(!samplePossible(r,src))continue;
   if(arr(r.disables).some(x=>x===id||visiting.has(x)&&x!==src))continue;
   const missing=Object.keys(c.missing.items).length+c.missing.functions.length;
   const score=distance*20+closurePenalty(src)+missing*4+arr(r.getOneFree).length+
    Object.keys(r.getOneFreeProtected||{}).length*3+arr(r.disables).length*5;
   candidates.push({c,score});
  }
  // Event and mission grants also invoke the common completion queue.
  // Consider only related, currently eligible grants; append remains authoritative.
  for(const c of forwardGrantCandidates(forwardIndex,w)){
   const src=c.id,r=rules[src],distance=related(src);
   if(!r||distance===20||src===id||visiting.has(src)&&!sourceSet.has(src))continue;
   if(arr(r.disables).some(x=>x===id||visiting.has(x)&&x!==src))continue;
   candidates.push({c,score:distance*20+closurePenalty(src)+3+arr(r.getOneFree).length+Object.keys(r.getOneFreeProtected||{}).length*3+arr(r.disables).length*5});
  }
  const candidateKey=({c})=>c.kind==='prepare-trigger'?JSON.stringify(['prepare-trigger',c.id]):
   c.kind==='event'||c.kind==='mission'?JSON.stringify([c.kind,c.id,c.source,c.script]):c.id;
  // A currently unavailable related completion may become executable
  // after a real dependency, specimen, or mission/event prerequisite.
  // Previously only the current frontier and unrelated cheap labs were
  // considered, so such completions were never attempted from this state.
  if(!completionPredecessors){
   completionPredecessors=new Map();
   for(const [src,targets] of graph)for(const target of targets){
    const incoming=completionPredecessors.get(target)||[];
    incoming.push(src);completionPredecessors.set(target,incoming);
   }
  }
  const liveSources=new Set(candidates.map(x=>x.c.id));
  const roots=[...new Set([id,...sourceIds])],seen=new Set(roots);
  const queue=roots.map(topic=>({topic,depth:0}));
  const relatedUnavailable=[];
  for(let i=0;i<queue.length&&i<128&&!stopRequested();i++){
   const {topic,depth}=queue[i],r=rules[topic];
   if(r&&topic!==id&&!liveSources.has(topic)&&!active(topic)&&!visiting.has(topic)&&!permanentlyClosed(topic)&&
      !arr(r.disables).some(x=>x===id||visiting.has(x)&&x!==topic)){
    relatedUnavailable.push({c:{kind:'prepare-trigger',id:topic},score:depth*20+supplyGateCost(topic)+closurePenalty(topic)+8});
   }
   if(depth>=Math.min(6,Math.max(3,Math.ceil(maxDepth/8))))continue;
   for(const src of completionPredecessors.get(topic)||[]){
    if(seen.size>=128||seen.has(src))continue;
    seen.add(src);queue.push({topic:src,depth:depth+1});
   }
  }
  const cap=Math.max(12,Math.min(48,maxMethods));
  candidates.sort((a,b)=>a.score-b.score||candidateKey(a).localeCompare(candidateKey(b),'en'));
  relatedUnavailable.sort((a,b)=>a.score-b.score||candidateKey(a).localeCompare(candidateKey(b),'en'));
  // Reserve a bounded portion of the existing shortlist for real related
  // sources that need preparation. Preserve all currently executable
  // candidates as alternatives in subsequent retries, not just cheap labs.
  const prepared=relatedUnavailable.slice(0,Math.max(2,Math.min(8,Math.floor(cap/3))));
  const shortlist=[...candidates.slice(0,cap-prepared.length),...prepared];
  const key=choiceKey('automatic-trigger',id,preferred),alternatives=shortlist.map(candidateKey);
  for(const candidate of rankResearchChoices(shortlist,key,choiceBias,candidateKey)){
   const {c}=candidate,selected=candidateKey(candidate);
   if(!budget)probeChoice(key,selected,alternatives);
   const n=sessionActionCount(session);
   let completed=false;
   if(c.kind==='prepare-trigger'){
    // No synthetic completion: use the same recursive acquisition planner.
    // A collateral target can be completed even if the source itself is
    // not discovered (e.g. a repeatable completion's side effects).
    ensure(c.id,Math.max(1,visiting.size));
    completed=sessionActionCount(session)>n&&!session.current().pendingFree;
   }else completed=c.kind==='event'||c.kind==='mission'?append(c.step)&&drain(preferred):manual(c.id,preferred,c.kind==='repeat');
   if(completed&&accept())return noteChoice(key,selected,alternatives,n);
   rollback(n);if(budget)break;
  }
  return false;
 }
 function activateAutomatic(id,preferred){
  if(active(id))return true;
  if(session.current().pendingFree)return false;
  const w=session.current(),rule=rules[id];
  const sources=(reverse.get(id)||[]).filter(x=>x.kind==='unlock').map(x=>x.source);
  if(!arr(rule.requires).every(d=>w.researched.has(d)))return false;
  if(!arr(rule.dependencies).every(d=>w.researched.has(d))&&!sources.some(s=>w.researched.has(s)))return false;
  if(runCompletionTrigger(id,preferred,()=>active(id),{sourceIds:sources}))return true;
  record("자동 연구를 발생시키는 실제 완료·재완료 단계 미해결: "+id);return false;
 }
 // Already discovered reenablers are NOT guaranteed to be repeatable.
 // Reopen only through a successful real completion, never a fabricated flag.
 function runReenabler(source,target,depth,preferred){
  const rule=rules[source];
  if(!rule||!arr(rule.reenables).includes(target))return false;
  const mark=sessionActionCount(session),opened=()=>!session.current().disabled.has(target)&&!session.current().pendingFree;
  // Discovery is not evidence that the reopening completion ran.
  // If generic discovery did not open the target, try a primary source.
  if(!active(source)&&!rule.repeatable){
   if(ensure(source,depth)&&opened())return true;
   rollback(mark);
  }
  if(rule.cost>0&&!arr(rule.requires).length){
   for(const method of options(source).filter(m=>m.kind==='lab').slice(0,maxMethods)){
    rollback(mark);if(stopRequested())break;
    if(!method.deps.every(id=>active(id)||ensure(id,depth+1)))continue;
    if(opened())return true;
    if(!supplies(rule,source))continue;
    if(opened())return true;
    const c=forwardLabCandidates(forwardIndex,session.current()).find(c=>c.id===source);
    if(c&&manual(source,preferred,c.kind==='repeat')&&opened())return true;
   }
   rollback(mark);
  }
  // Reopen only through actual indexed event/mission-success completion.
  // Existing admission, one-shot, month and negative-gate checks still apply.
  const routes=[
   ...arr((data.eventResearchSources||data.researchEventSources)?.[source]).flatMap(s=>arr(s.scripts).map(script=>({kind:'event',event:s.event,script}))),
   ...arr(data.missionResearchSources?.[source]).filter(s=>s.reward==='mission-success').flatMap(s=>arr(s.scripts).map(script=>({kind:'mission',deployment:s.deployment,script})))
  ].filter(r=>!impossibleEvent(r.script,r.event)&&!circularGates(r.script.researchPositive))
   .sort((a,b)=>supplyScriptCost(a.script)-supplyScriptCost(b.script));
  const routeKey=r=>JSON.stringify([r.kind,r.event??r.deployment,r.script.script]);
  const key=choiceKey('reenabler-occurrence',source,target),alternatives=routes.map(routeKey);
  for(const route of rankResearchChoices(routes,key,choiceBias,routeKey).slice(0,maxMethods)){
   rollback(mark);if(stopRequested())break;
   const script=route.script,mission=route.kind==='mission';
   if(mission&&session.current().completedMissions?.has(route.deployment))continue;
   probeChoice(key,routeKey(route),alternatives);
   if(!mission&&!ensureEarlierEvents(script,route.event,depth))continue;
   const plans=specimenGatePlans([...researchOrderVariants(arr(script.researchPositive),Math.min(4,maxDependencyOrders))],missingScriptItems(script,mission).length>0);
   const gateMark=sessionActionCount(session);
   for(const plan of plans){
    rollback(gateMark);if(!visitSupply())break;
    let ready=true;
    for(const [i,id] of plan.deps.entries()){
     if(i===plan.at&&!ensureScriptItems(script,depth,mission)){ready=false;break;}
     if(opened())return true;
     if(!active(id)&&!ensure(id,depth+1)){ready=false;break;}
     if(opened())return true;
    }
    if(!ready||!ensureScriptItems(script,depth,mission))continue;
    if(opened())return true;
    const negativesReady=ensureScriptNegatives(script,depth);
    if(opened())return true;
    if(!negativesReady||!ensureScriptItems(script,depth,mission)||!arr(script.researchPositive).every(active)||arr(script.researchNegative).some(active))continue;
    const now=session.current().month||0,month=earliestSpecimenEventMonth(script,now);
    if(month===null||month>now&&!append({type:"advanceMonth",month,assumeContinuity:true}))continue;
    const candidate=forwardGrantCandidates(forwardIndex,session.current(),{researchId:source,includeMissions:mission}).find(c=>c.step.script===script.script&&(mission?c.step.type==='missionResearch'&&c.step.deployment===route.deployment:c.step.type==='eventResearch'&&c.step.event===route.event));
    if(candidate&&append(candidate.step)&&drain(preferred)&&opened())return noteChoice(key,routeKey(route),alternatives,mark);
   }
  }
  rollback(mark);
  if(rule.cost===0&&runCompletionTrigger(target,preferred,opened,{sourceIds:[source]}))return true;
  rollback(mark);return false;
 }
 // Reopening a topic is not sufficient: the same recovery branch must
 // also leave an executable route to its completion (or desired payout).
 // Keep each reenabler trial independent and roll back the whole branch
 // before trying another. A completed reenabler is not a fresh grant.
 function acquireOpenResearch(id,depth,preferred){
   if(active(id)&&finishPreferred(id,preferred))return true;
   const branch=sessionActionCount(session);
   const methods=options(id),key=choiceKey('method',id,preferred),keys=methods.map(methodKey);
   // Apply the persisted alternative before the bounded method shortlist.
   // Otherwise a valid but lower-ranked acquisition can never be retried.
   for(const o of rankResearchChoices(methods,key,choiceBias,methodKey).slice(0,maxMethods)){
   if(!budget)probeChoice(key,methodKey(o),keys);
   // Dependency order can alter closures and mandatory payouts even when
   // the acquisition method is identical. Retain it as a retry choice.
   const orderKey=choiceKey('dependency-order',id,methodKey(o));
   const orders=[...researchOrderVariants(o.deps,maxDependencyOrders)];
   // A specimen can be supplied by an earlier prerequisite, yet must
   // exist before the completion that triggers automatic research.
   // Explore actual gate/supply ordering, never grant the research directly.
   const needsSupply=o.kind==="auto"&&(rules[id].needItem||arr(rules[id].requiresBaseFunc).length);
   const rule=rules[id],world=session.current();
   const sample=rule.needItem?(rule.neededItem||id):null;
   // Ordinary laboratory access has conjunctive prerequisites too.
   // Acquiring the actual specimen or facility first can unlock one of
   // the nominal dependencies; insisting on every dependency first
   // hides that valid acquisition order. Preserve the existing default
   // and require manual() to recheck live supplies at completion.
   const labNeedsSupply=o.kind==='lab'&&o.deps.some(dep=>!active(dep))&&
    (sample&&Number(world.items?.[sample]||0)<1||arr(rule.requiresBaseFunc).some(k=>!world.baseFunctions.has(k)));
   const plans=orders.map(deps=>({deps,at:needsSupply?0:-1}));
   const scripted=o.kind==='event'||o.kind==='mission';
   // Establish item gates before, between or after research prerequisites.
   // A fixed research-first order can exhaust a finite item source or cause
   // an exclusive choice before the needed specimen has been recovered.
   if(scripted&&missingScriptItems(o.script,o.kind==='mission').length){
    const extra=orders.slice(0,3).flatMap(deps=>[...new Set([0,Math.max(0,deps.length-1)])].filter(at=>at<deps.length).map(at=>({deps,at,scriptItems:true})));
    plans.splice(1,0,...extra.slice(0,6));
   }
   if(needsSupply){
    const alternatives=orders.slice(0,3).flatMap(deps=>[...new Set([Math.max(1,deps.length-1),deps.length,1])].filter(at=>at<=deps.length).map(at=>({deps,at})));
    plans.splice(1,0,...alternatives.slice(0,8));
   }
   if(labNeedsSupply){
    // Use only existing dependency orders and bounded insertion points.
    // Do not repeat the original research-first / manual supply plan.
    const extra=orders.slice(0,3).flatMap(deps=>[...new Set([0,1,Math.floor(deps.length/2),deps.length-1])]
     .filter(at=>at>=0&&at<deps.length).map(at=>({deps,at,labSupply:true})));
    plans.splice(1,0,...extra.slice(0,8));
   }
   const planKey=p=>p.scriptItems?JSON.stringify(['script-items',p.deps,p.at]):
    p.labSupply?JSON.stringify(['lab-supply',p.deps,p.at]):
    needsSupply?JSON.stringify([p.deps,p.at]):JSON.stringify(p.deps);
   const orderIds=plans.map(planKey);
   for(const plan of rankResearchChoices(plans,orderKey,choiceBias,planKey)){
    if(!budget)probeChoice(orderKey,planKey(plan),orderIds);
    const {deps,at}=plan;
    const accepted=()=>{
     noteChoice(key,methodKey(o),keys,branch);
     return noteChoice(orderKey,planKey(plan),orderIds,branch);
    };
    if(budget)break;
    rollback(branch);let ok=true;
    // The selected prerequisite boundary determines when supplies are acquired.
    // A protected draw is a separate action from obtaining its source.
    // In particular, guard===source or a guard discovered by the source
    // cannot be satisfied by the initial laboratory payout.
    if(o.kind==="free-protected"){
     const guard=o.guard,src=o.source;
     const sourceFirst=guard===src||deps[0]===src;
     if(sourceFirst){
      if(!ensure(src,depth+1)||!ensure(guard,depth+1))continue;
     }else if(!ensure(guard,depth+1))continue;
     if(!active(id)&&!ensure(src,depth+1,id))continue;
     if(active(id)&&finishPreferred(id,preferred))return accepted();
     continue;
    }
    if(o.kind==='event'){
     const earlierReady=ensureEarlierEvents(o.script,o.source.event,depth);
     if(active(id)&&finishPreferred(id,preferred))return accepted();
     if(!earlierReady)continue;
    }
    enterDemand(deps);
    try{
     for(const [i,dep] of deps.entries()){
      if(active(id)&&!preferred)break;
      if(i===at&&!(plan.scriptItems?ensureScriptItems(o.script,depth,o.kind==='mission'):supplies(rules[id],id))){
       // A prerequisite completed while acquiring supplies can activate
       // the target itself. Only accept the actual active target below.
       if(active(id)&&!preferred)break;
       ok=false;break;
      }
      if(active(id)&&!preferred)break;
      const want=["free","free-protected"].includes(o.kind)&&dep===o.source?id:null;
      if(!ensure(dep,depth+1,want)){ok=false;break;}
     }
     if(ok&&at===deps.length&&!active(id)&&!(plan.scriptItems?ensureScriptItems(o.script,depth,o.kind==='mission'):supplies(rules[id],id)))ok=false;
    }finally{leaveDemand(deps);}
    if(!ok)continue;
    if(active(id)&&!preferred)return accepted();
    if(o.kind==="lab")ok=manual(id,preferred);
    else if(o.kind==="auto")ok=activateAutomatic(id,preferred);
    else if(o.kind==="event"||o.kind==="mission"){
     const script=o.script;
     if(!ensureScriptItems(script,depth,o.kind==='mission')||!arr(script.researchPositive).every(active))continue;
     if(active(id)&&finishPreferred(id,preferred))return accepted();
     const negativesReady=ensureScriptNegatives(script,depth);
     if(active(id)&&finishPreferred(id,preferred))return accepted();
     if(!negativesReady||!ensureScriptItems(script,depth,o.kind==='mission')||!arr(script.researchPositive).every(active)||arr(script.researchNegative).some(active)){
      record("배타 연구 조건 충돌: "+id);continue;
     }
     const w=session.current();
     const month=earliestSpecimenEventMonth(script,w.month||0);
     if(month===null){record("이벤트·임무 발생 기간 또는 가중치 미충족: "+id);continue;}
     if(month>w.month&&!append({type:"advanceMonth",month,assumeContinuity:true}))continue;
     const step=o.kind==="event"?{type:"eventResearch",research:id,event:o.source.event,script:script.script,assumeOutcome:true}:{type:"missionResearch",research:id,deployment:o.source.deployment,script:script.script,assumeOutcome:true};
     ok=append(step)&&drain(preferred);
    }else ok=active(id);
    if(ok&&preferred&&active(preferred))return accepted();
    if(ok&&active(id)&&finishPreferred(id,preferred))return accepted();
    if(ok&&!active(id))record("원천 완료 후에도 대상 활성화 안 됨: "+id);
   }
   }
   record("실행 가능한 획득 대안 미해결: "+id);return false;
 }
 function ensure(id,depth=0,preferred=null){
  if(!stopRequested())visits++;
  if(preferred&&active(preferred))return true;
  if(active(id)&&!preferred)return true;
  if(id==="STR_UNAVAILABLE"||!rules[id]||budget||depth>maxDepth||visiting.has(id)){record("미해결/순환/탐색 한도: "+id);return false;}
  if(permanentlyClosed(id)){record('현 캠페인에서 복구 불가능한 폐쇄 연구: '+id);return false;}
  const start=sessionActionCount(session);visiting.add(id);
  try{
   // Reuse a source-backed sequence only in the same continuous campaign.
   const metadata=data.meta?.source?.metadataSha256;
   const seedTarget=preferred||id;
   const seed=metadata&&seedPack?.sourceMetadataSha256===metadata?seedPack.rows?.[seedTarget]:null;
   const seedAllowed=candidate=>initialGroupSeedAllowed(candidate,data,{requireAcquiredSpecimens,maxExternalUnits:externalLimit,preferMapLootEvidence})&&
    (!preferred||candidate.steps.some(s=>s?.type==='freeResearch'&&s.source===id&&s.research===preferred));
   const seedActions=Math.min(1024,Math.max(512,initialLength+64));
   const seedCandidates=[seed,...indexedResearchPrefixes(seedPack,seedTarget,metadata,{
    maxActions:seedActions,maxCandidates:Math.min(6,Math.max(3,Math.ceil(maxMethods/6))),maxTotalActions:seedActions*3,acceptCandidate:seedAllowed
   })].filter(Boolean);
   const uniqueSeeds=new Set();
   const usableSeeds=seedCandidates.filter(candidate=>{
    if(!initialGroupSeedAllowed(candidate,data,{requireAcquiredSpecimens,maxExternalUnits:externalLimit,preferMapLootEvidence}))return false;
    if(preferred&&!candidate.steps.some(s=>s?.type==='freeResearch'&&s.source===id&&s.research===preferred))return false;
    const key=JSON.stringify(candidate.steps);
    if(uniqueSeeds.has(key))return false;
    uniqueSeeds.add(key);return true;
   });
   const usable=usableSeeds.length>0;
   const seedKey=choiceKey('research-seed',id,preferred),seedOptions=['seed','search'];
   let heldSeed=null;
   const trySeed=(allowConflict=false)=>{
    if(!usable||budget)return false;
    const previous=new Set([...avoid].filter(active));
    // A successful target alone is insufficient: another indexed prefix
    // may establish it without opening a forbidden branch. Reject only
    // the offending candidate and continue from the identical checkpoint.
    for(const candidate of allowConflict&&heldSeed?[heldSeed]:usableSeeds){
     if(budget||attempts>=maxAttempts)break;
     const r=replayCompatibleResearchSeed(candidate,session,{reuseActiveResearch:true,allowMapSpecimens:preferMapLootEvidence&&!requireAcquiredSpecimens,closedResearch:permanentlyClosed,target:seedTarget,awardSource:preferred?id:null,append,rollback,maxAppend:Math.min(64,Math.floor((maxAttempts-attempts)/3)),protectedIds:[...visiting,...demand.keys(),...laterGoals,...arr(seedProtectedResearch)]});
     if(!r.ok)continue;
     if(!allowConflict&&[...avoid].some(x=>active(x)&&!previous.has(x))){
      heldSeed??=candidate;rollback(start);continue;
     }
     return noteChoice(seedKey,'seed',seedOptions,start);
    }
    return false;
   };
   const searchFirst=choiceBias.get(seedKey)==='search';
   if(!searchFirst&&trySeed())return true;
   if(active(id)){
    if(finishPreferred(id,preferred))return usable?noteChoice(seedKey,'search',seedOptions,start):true;
    rollback(start);
    if(searchFirst&&trySeed())return true;
    if(heldSeed&&trySeed(true))return true;
    return false;
   }
   if(session.current().disabled.has(id)){
    const recovery=(reverse.get(id)||[]).filter(x=>x.kind==="reenable"&&x.source!==id&&!visiting.has(x.source));
    // Ranking remains a hint; the forward session checks actual reopening.
    recovery.sort((a,b)=>closurePenalty(a.source)-closurePenalty(b.source));
    const key=choiceKey('reenable',id,preferred),alternatives=recovery.map(x=>x.source);
    const accepted=x=>{noteChoice(key,x.source,alternatives,start);return usable?noteChoice(seedKey,'search',seedOptions,start):true;};
    for(const x of rankResearchChoices(recovery,key,choiceBias,x=>x.source)){
     if(!budget)probeChoice(key,x.source,alternatives);
     if(budget)break;
     rollback(start);
     if(!runReenabler(x.source,id,depth+1,preferred))continue;
     if(preferred&&active(preferred)&&!session.current().pendingFree)return accepted(x);
     if(session.current().disabled.has(id)){
      record("재활성화 원천 이후에도 폐쇄 상태: "+id+" / "+x.source);continue;
     }
     if(acquireOpenResearch(id,depth,preferred))return accepted(x);
     record("재활성화 이후 획득 경로 미해결: "+id+" / "+x.source);
    }
    rollback(start);
    // Reuse the same canonical candidates even for a disabled target. A
    // candidate must actually reopen AND acquire it in this live campaign.
    // A valid reenable-only history is not sufficient for acceptance.
    if(searchFirst&&trySeed())return true;
    if(heldSeed&&trySeed(true))return true;
    record("폐쇄 연구 재활성화·획득 경로 미해결: "+id);return false;
   }
   if(acquireOpenResearch(id,depth,preferred))return usable?noteChoice(seedKey,'search',seedOptions,start):true;
   rollback(start);
   // Even a search-first retry should exhaust compatible nonconflicting
   // prefixes before falling back to a route requiring closure repair.
   if(searchFirst&&trySeed())return true;
   if(heldSeed&&trySeed(true))return true;
   return false;
  }finally{visiting.delete(id);}
 }
 // Resolve a continued prefix's pending mandatory award before any other action.
 const acquireStockGoal=()=>{
  const {item,count}=stockGoal,stock=()=>Number(session.current().items[item]||0);
  if(stock()>=count)return true;
  if(visits>=maxVisits){record('실물 확보 탐색 한도: '+item);return false;}
  visits++;
  // Reuse indexed rewards, purchases, recipes and map-backed assumptions.
  // No arbitrary external item injection for the new birth stock gate.
  acquireIndexedSample(item,count);
  if(stock()>=count)return true;
  record('필요 실물 확보 미해결: '+item+' ×'+(count-stock()));return false;
 };
 // A stock extension may temporarily close an original topic. Reopen and,
 // where necessary, finish it again with the SAME ensure() and remaining
 // budget. A closed flag is never directly edited.
 const settleStockGoal=()=>{
  if(!acquireStockGoal())return false;
  const required=[...new Set(arr(preserveStockResearch))];
  const missing=required.filter(id=>!active(id));
  if(!missing.length)return true;
  const start=sessionActionCount(session),key=choiceKey('stock-restore-order',stockGoal.item,JSON.stringify(missing));
  const orders=[...researchOrderVariants(missing,4)],orderIds=orders.map(x=>JSON.stringify(x));
  const stockReady=()=>Number(session.current().items[stockGoal.item]||0)>=stockGoal.count;
  for(const order of rankResearchChoices(orders,key,choiceBias,x=>JSON.stringify(x))){
   if(!budget)probeChoice(key,JSON.stringify(order),orderIds);
   if(budget)break;
   rollback(start);
   const joint=[...order,...required.filter(id=>!missing.includes(id))];
   if(settleStockResearch({required:joint,active,stockReady,restore:id=>ensure(id),acquireStock:acquireStockGoal,
      exhausted:()=>budget||attempts>=maxAttempts||visits>=maxVisits,pending:()=>!!session.current().pendingFree}))
    return noteChoice(key,JSON.stringify(order),orderIds,start);
   record('표본 확보 후 기존 연구 재활성화·재고 동시 충족 미해결: '+required.filter(id=>!active(id)).join(' / '));
  }
  rollback(start);return false;
 };
 // Prepare the inputs of an original lab action without executing it.
 // The same supplies() routine serves target search and career repair.
 const prepareLabSupplies=()=>{
  const r=rules[labSupplyGoal];
  if(!r||!(r.cost>0)||arr(r.requires).length)return false;
  visiting.add(labSupplyGoal);
  try{return supplies(r,labSupplyGoal);}finally{visiting.delete(labSupplyGoal);}
 };
 const complete=(!session.current().pendingFree||drain(target))&&(labSupplyGoal?prepareLabSupplies():eventGoals?eventGoals.every(id=>ensureEvent(id)):stockGoal?settleStockGoal():ensure(target)&&active(target))&&!session.current().pendingFree;
 const history=complete?(session.chronologicalHistory?.()||session.history()):best;
 return {kind:complete?"conditional-replayed":"unresolved",target,history,attempts,visits,...(rankedPartial?{partialProgress:complete?partialRank(session.current()):bestProgress}:{}),...(stockGoal?{stockGoal}:{}),remaining:complete||stockGoal||eventGoals?[]:[target],reason:complete?null:bestReason||errors.at(-1)||"획득 경로 미해결",errors:complete?[]:errors,actualGameCertified:false,finalAdmission:false,choicePoints:complete?choiceTrail:[...new Map([...failedChoices,...bestChoices.map(p=>[p.key,p])]).values()].slice(-24),reserveStopped,budgetStopped:budget,reachedBiasKeys:[...reachedBiasKeys]};
}

// Each milestone must be satisfied in one continuous research session.
// Alternative orders are explored in independent trials from the SAME accepted prefix.
// Initial multi-goal seeds must obey the same specimen policy as a
// single-goal route. Prefer fresh acquisition over retaining an avoidable
// external item assumption; finite-only stock must never be injected.
export function initialGroupSeedAllowed(seed,data,{requireAcquiredSpecimens=false,maxExternalUnits=Infinity,preferMapLootEvidence=false}={}){
 if(!Array.isArray(seed?.steps))return false;
 const history=seed.steps.map(step=>({step})),review=reviewSeedSupply(history,data,indexedFiniteSupply);
 const limit=requireAcquiredSpecimens?0:Math.max(0,maxExternalUnits);
 return review.externalUnits<=limit&&review.upgradeableUnits===0&&(!preferMapLootEvidence||!hasUnconditionedMapSpecimen(history,data));
}
export function researchLookaheadTopics(data,targets,initial=[],{includeInbound=true,maxNodes=256,methodIndex=researchMethodIndex,reverse=null}={}){
 const rules=data.researchRules||{},future=new Set(initial),seen=new Set(),queue=[];
 const ids=x=>typeof x==='string'?[x]:Array.isArray(x)?x:[];
 const add=id=>{
  if(typeof id!=='string'||id==='STR_UNAVAILABLE'||!rules[id]||seen.has(id)||seen.size>=maxNodes)return;
  seen.add(id);queue.push(id);future.add(id);
 };
 // Preserve direct requirements before spending the remaining budget on
 // alternative acquisition sources. Initial ranking hints still get expanded.
 for(const id of targets)add(id);
 for(const id of initial)add(id);
 let at=0;
 const nominal=()=>{
  while(at<queue.length){const r=rules[queue[at++]];for(const dep of [...ids(r.dependencies),...ids(r.requires)])add(dep);}
 };
 nominal();
 if(!includeInbound)return future;
 const index=reverse||methodIndex(rules);
 for(let i=0;i<queue.length&&seen.size<maxNodes;i++){
  const id=queue[i];
  for(const m of index.get(id)||[]){
   if(!['unlock','free','free-protected','lookup','reenable'].includes(m.kind))continue;
   add(m.source);add(m.guard);
  }
  for(const [kind,map] of [['event',data.eventResearchSources||data.researchEventSources],['mission',data.missionResearchSources]]){
   for(const source of ids(map?.[id]))for(const script of ids(source.scripts)){
    if(script.executionOdds===0||kind==='mission'&&source.reward!=='mission-success')continue;
    for(const dep of ids(script.researchPositive))add(dep);
   }
  }
  nominal();
 }
 return future;
}

// XPZ_EVENT_MILESTONE_WINDOW_V1
// A valid month is not proof of event occurrence. Advance only via replay.
// XPZ_STOCK_MILESTONE_V1
// Simultaneous inventory gate; readiness is not recruitment or consumption.
function normalizeMilestoneStock(items){
 if(items==null)return {};
 if(typeof items!=='object'||Array.isArray(items))throw Error('필요 실물 수량 형식 불일치');
 const entries=Object.entries(items);
 if(entries.some(([id,n])=>!id||!Number.isSafeInteger(n)||n<1||n>1000000))throw Error('필요 실물 수량 범위 오류');
 return Object.fromEntries(entries.sort(([a],[b])=>a.localeCompare(b,'en')));
}
export function missingMilestoneStock(world,items){
 return Object.fromEntries(Object.entries(items||{}).map(([id,n])=>[id,Math.max(0,n-Number(world.items?.[id]||0))]).filter(([,n])=>n>0));
}
export function produceLogicalStockRoute(item,count,data,options={}){
 const stock=normalizeMilestoneStock({[item]:count});
 return produceLogicalResearchRoute(null,data,{...options,stockGoal:{item,count:stock[item]}});
}
// Existing seed upgrades delegate gated supply to this same stock planner.
// A live prefix may already contain conditional external items; strict mode
// forbids NEW item injections rather than discarding that accepted history.
export function extendSeedStock(session,data,item,count,hints={}){
 const start=sessionActionCount(session),world=session.current();
 const preserved=[...world.researched].filter(id=>!world.disabled.has(id));
 const keepUndiscovered=(hints.keepUndiscovered||[]).filter(id=>!world.researched.has(id));
 return produceLogicalStockRoute(item,count,data,{
  newSession:()=>session,trustedForwardSession:true,requireAcquiredSpecimens:true,
  maxAttempts:120,maxVisits:420,maxChoiceRetries:2,
  preferOpen:[...new Set([...preserved,...(hints.preferOpen||[])])],avoidActive:hints.avoidActive||[],
  preserveStockResearch:preserved,
  completionIssue:s=>seedStockConflict(s,item,count,start,preserved,keepUndiscovered),
 });
}
// XPZ_FIXED_PRODUCTION_MILESTONE_V1
// The planner selects batches; the existing campaign executor is authoritative.
// Never substitute a different output recipe or silently discard a missing stage.
function normalizeMilestoneProduction(p){
 if(p==null)return null;
 if(typeof p!=='object'||Array.isArray(p)||typeof p.recipeId!=='string'||!p.recipeId||!Number.isSafeInteger(p.batches)||p.batches<1||p.batches>1000000)
  throw Error('제조 단계 ID/횟수 형식 불일치');
 const base={recipeId:p.recipeId,batches:p.batches};
 if(typeof p.issue==='string'&&p.issue)return {...base,issue:p.issue};
 if(!Number.isSafeInteger(p.cost)||p.cost<0||!Number.isSafeInteger(p.cost*p.batches)||!Array.isArray(p.functions)||p.functions.some(id=>typeof id!=='string'||!id))
  throw Error('제조 단계 비용/기지 기능 원본 미해결: '+p.recipeId);
 const outputs=normalizeMilestoneStock(p.outputs),requiredItems=normalizeMilestoneStock(p.requiredItems);
 if(!Object.keys(outputs).length)throw Error('고정 산출 원본 누락: '+p.recipeId);
 return {...base,outputs,requiredItems,cost:p.cost,functions:[...new Set(p.functions)].sort()};
}
function normalizeLogicalMilestone(g){
 const production=normalizeMilestoneProduction(g.production);
 const items=production&&!production.issue?normalizeMilestoneStock(Object.fromEntries(Object.entries(production.requiredItems).map(([id,n])=>[id,n*production.batches]))):normalizeMilestoneStock(g.items);
 return {label:g.label||'목표',ids:[...new Set(Array.isArray(g.ids)?g.ids:[])],blocked:[...new Set(Array.isArray(g.blocked)?g.blocked:[])],eventWindow:normalizeMilestoneWindow(g.eventWindow),items,...(production?{production}:{})};
}
export function fixedProductionMilestoneGate(data,g){
 const p=g.production;
 if(!p)return null;
 const fail=reason=>({ok:false,reason:'제조 '+p.recipeId+' · '+reason});
 if(p.issue)return fail(p.issue);
 const sorted=x=>JSON.stringify(Object.entries(x||{}).sort(([a],[b])=>a.localeCompare(b,'en')));
 const ids=x=>JSON.stringify([...(new Set(Array.isArray(x)?x:[]))].sort());
 const outputs=indexedFixedProduction(data,p.recipeId);
 if(!outputs||sorted(outputs)!==sorted(p.outputs))return fail('고정 산출 원본과 공통 재생 색인 불일치');
 if(data.sourceItemIds instanceof Set&&[...Object.keys(p.outputs),...Object.keys(p.requiredItems)].some(id=>!data.sourceItemIds.has(id)))return fail('일반 아이템 이외 또는 미색인 재료/산출물');
 const item=Object.keys(outputs).sort()[0],recipe=(data.itemSupply?.[item]?.manufacture||[]).find(r=>r.id===p.recipeId);
 if(!recipe||sorted(recipe.requiredItems)!==sorted(p.requiredItems)||ids(recipe.requires)!==ids(g.ids)||ids(recipe.requiresBaseFunc)!==ids(p.functions)||recipe.cost!==p.cost)
  return fail('재료·연구·비용·기지 기능 원본과 공통 재생 색인 불일치');
 if(Object.entries(p.outputs).some(([,n])=>!Number.isSafeInteger(n*p.batches)))return fail('산출량 범위 초과');
 return {ok:true,item,recipe:p.recipeId,count:p.batches,cost:p.cost*p.batches,functions:p.functions};
}
function replayFixedProductionMilestone(session,gate,{append}){
 const mark=sessionActionCount(session),w=session.current();
 const functions=gate.functions.filter(id=>!w.baseFunctions.has(id));
 const funds=Math.max(0,gate.cost-Number(w.funds||0));
 const fail=reason=>{while(sessionActionCount(session)>mark)session.undo();return {ok:false,reason};};
 if(!Number.isSafeInteger(funds)||funds>1000000000)return fail('제조 자금 가정 범위 초과');
 if(functions.length||funds){
  const supplied=append({type:'externalInputs',items:{},functions,funds,assumption:true,reason:'선택 제조의 기지 기능·자금 가정: '+gate.recipe});
  if(!supplied.ok)return fail(supplied.reason||'제조 기능·자금 조건 미해결');
 }
 const made=append({type:'manufacture',item:gate.item,recipe:gate.recipe,count:gate.count});
 return made.ok?{ok:true}:fail(made.reason||'선택 제조 실행 미승인');
}
function normalizeMilestoneWindow(window){
 if(window==null)return null;
 if(typeof window!=='object'||Array.isArray(window))throw Error('이벤트 시점 조건 형식 불일치');
 if(window.mode==='weighted'&&!Array.isArray(window.monthWeights))throw Error('월별 이벤트 가중치 원본 누락');
 const sequence=window.oneTimeEarlier;
 if(sequence!=null&&(!Array.isArray(sequence)||sequence.some(id=>typeof id!=='string'||!id)))throw Error('선행 이벤트 순서 형식 불일치');
 if(window.eventId!=null&&(typeof window.eventId!=='string'||!window.eventId))throw Error('이벤트 목표 ID 형식 불일치');
 return {firstMonth:window.firstMonth??null,lastMonth:window.lastMonth??null,
  executionOdds:window.executionOdds??null,mode:window.mode??null,
  monthWeights:Array.isArray(window.monthWeights)?window.monthWeights.map(w=>({month:w.month,weight:w.weight})):[],
  ...(window.eventId==null?{}:{eventId:window.eventId,oneTimeEarlier:[...new Set(sequence||[])]})};
}
// This is only an eligibility checkpoint. Never manufacture an occurrence
// in order to make a later one-time script eligible.
export function milestoneEventSequence(world,window){
 if(!window?.eventId||!['oneTimeSequential','oneTimeRandom'].includes(window.mode))return {ok:true};
 const generated=world.generatedEvents;
 if(generated==null)return {ok:false,reason:'일회성 이벤트 발생 이력 미확인: '+window.eventId};
 const has=id=>Number(generated[id]||0)>0;
 if(has(window.eventId))return {ok:false,reason:'이미 발생한 일회성 이벤트: '+window.eventId};
 const missing=(window.oneTimeEarlier||[]).filter(id=>!has(id));
 if(missing.length)return {ok:false,missing,reason:'선행 일회성 이벤트 발생 원장 미확인: '+missing.join(' / ')};
 return {ok:true};
}
export function replayMilestoneWindow(session,window,{append=step=>session.append(step)}={}){
 if(!window)return {ok:true,month:null};
 const before=session.current().month,month=earliestSpecimenEventMonth(window,before);
 if(month===null)return {ok:false,month:before,reason:'현재 '+before+'개월 이후 원본 이벤트 발생 가능 월 미해결'};
 if(month>before){
  const result=append({type:'advanceMonth',month,assumeContinuity:true});
  if(!result?.ok)return {ok:false,month:before,reason:result?.reason||'월 경과 재생 미승인'};
 }
 const reached=session.current().month;
 if(reached!==month||session.current().pendingFree)return {ok:false,month:reached,reason:'이벤트 발생 가능 월 또는 무료 연구 지급 상태 미충족'};
 const sequence=milestoneEventSequence(session.current(),window);
 if(!sequence.ok)return {...sequence,month:reached};
 return {ok:true,month:reached};
}
// The same canonical prefix index used by individual research details also
// supplies joint milestones. Each alternative starts from an empty world;
// retain only ONE independently replayed session, never combine research flags.
export function selectInitialGroupResearchSeed(data,ids,g,options,{maxAttempts,newSession=()=>newForwardSession(data)}={}){
 const target=ids[0],pack=options.seedPack||RESEARCH_SEED_PACK,metadata=data.meta?.source?.metadataSha256;
 const shared=options.initialResearchRoute;
 const direct=metadata&&pack.sourceMetadataSha256===metadata?pack.rows?.[target]:null;
 const candidates=[shared?.id===target?shared:null,direct,...indexedResearchPrefixes(pack,target,metadata,{maxCandidates:3})];
 const seen=new Set();
 let chosen=null,coverage=0,attempts=0;
 const active=(s,id)=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 for(const candidate of candidates){
  if(!Array.isArray(candidate?.steps)||!candidate.steps.length)continue;
  const key=JSON.stringify(candidate.steps);
  if(seen.has(key))continue;seen.add(key);
  if(attempts+candidate.steps.length>=maxAttempts||!initialGroupSeedAllowed(candidate,data,options))continue;
  const session=newSession();let ok=true;
  for(const step of candidate.steps){attempts++;if(!session.append(step).ok){ok=false;break;}}
  const world=session.current();
  if(!ok||world.pendingFree||!active(session,target)||g.blocked.some(id=>active(session,id))||
    g.eventWindow&&(earliestSpecimenEventMonth(g.eventWindow,world.month)===null||
    ['oneTimeSequential','oneTimeRandom'].includes(g.eventWindow.mode)&&g.eventWindow.eventId&&world.generatedEvents?.[g.eventWindow.eventId]))continue;
  const count=ids.filter(id=>active(session,id)).length;
  // Preserve the single-detail preference on ties. A broader prefix can
  // replace it only if it does not increase assumed external item units.
  const units=reviewSeedSupply(candidate.steps.map(step=>({step})),data,indexedFiniteSupply).externalUnits;
  if(!chosen||count>coverage&&units<=chosen.units||count===coverage&&units<chosen.units){
   chosen={session,units};coverage=count;
  }
  if(coverage===ids.length&&chosen.units===0)break;
 }
 return {session:chosen?.session||null,attempts,coverage};
}
function produceLogicalResearchGroupsPass(groups,data,{maxTotalAttempts=4200,maxTotalVisits=12000,maxGoalOrders=120,maxGoalRepairPasses=2,lookahead=false,stageChoiceBias=new Map(),reserveStageChoices=false,...options}={}){
 const arr=x=>Array.isArray(x)?x:[],stages=[],active=(s,id)=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 const goals=groups.map(normalizeLogicalMilestone);
 let accepted=[],acceptedPoints=[],failed=false,reason=null,attempts=0,visits=0;
 for(const [stageIndex,g] of goals.entries()){
  // On the retry, include future targets and their nominal dependencies.
  // This bounded hint never grants research or prohibits a valid branch.
  const future=lookahead?researchLookaheadTopics(data,goals.slice(stageIndex).flatMap(x=>x.ids),options.preferOpen||[],{includeInbound:options.lookaheadInbound!==false,methodIndex:options.methodIndex||researchMethodIndex}):new Set(options.preferOpen||[]);
  if(failed){stages.push({...g,status:'unprocessed',remaining:g.ids});continue;}
  const productionGate=fixedProductionMilestoneGate(data,g);
  if(productionGate&&!productionGate.ok){failed=true;reason=productionGate.reason;stages.push({...g,status:'unresolved',remaining:g.ids,missingItems:g.items,productionReplayed:false,from:accepted.length,to:accepted.length});continue;}
  let winner=null,best=null,ordersTried=0;
  const ordersAvailableAtLeast=researchOrderCountAtLeast(g.ids.length,maxGoalOrders);
  for(const ids of researchOrderVariants(g.ids,maxGoalOrders)){
   if(attempts>=maxTotalAttempts||visits>=maxTotalVisits){reason='공통 경로 탐색 한도';break;}
   ordersTried++;
   let trial=newForwardSession(data);let error=null;const trialPoints=[];
   for(const step of accepted){const a=trial.append(step);if(!a.ok){error=a.reason;break;}}
   if(!error&&!accepted.length&&!lookahead&&!stageChoiceBias.size&&!options.newSession&&ids.length){
    const selected=selectInitialGroupResearchSeed(data,ids,g,options,{maxAttempts:maxTotalAttempts-attempts});
    attempts+=selected.attempts;
    if(selected.session)trial=selected.session;
   }
   if(error){reason=error;break;}
   // Establish indexed earlier events before the target's research gates
   // (which may close those earlier event windows). Recheck all gates below.
   const earlier=g.eventWindow?.mode==='oneTimeSequential'?g.eventWindow.oneTimeEarlier||[]:[];
   if(earlier.some(id=>!trial.current().generatedEvents?.[id])){
    const result=produceLogicalResearchRoute(null,data,{...options,eventGoals:earlier,retainChoicePoints:true,initialChoiceBias:stageChoiceBias,
     choiceScope:JSON.stringify([stageIndex,'prior-events']),preferOpen:[...new Set([...future,...g.ids])],avoidActive:g.blocked,
     priorityGoals:g.ids,newSession:()=>trial,trustedForwardSession:true,
     maxAttempts:Math.min(options.maxAttempts??700,maxTotalAttempts-attempts),
     maxVisits:Math.min(options.maxVisits??2400,maxTotalVisits-visits)});
    attempts+=result.attempts||0;visits+=result.visits||0;trialPoints.push(...(result.choicePoints||[]));
    if(result.kind!=='conditional-replayed')error=result.reason||'선행 일회성 이벤트 경로 미해결';
   }
   // Later requirements may close an earlier one and then reopen it.
   // Reacquire only the missing flags in this same world, with a bounded
   // number of passes. Never splice together mutually exclusive histories.
   const passes=Math.max(0,Math.min(4,Number.isFinite(maxGoalRepairPasses)?Math.floor(maxGoalRepairPasses):2));
   let closureRepair=[];
   for(let pass=0;pass<=passes&&!error;pass++){
    const before=sessionActionCount(trial),deferredResearch=new Map(),deferredStock=new Map();
    for(const id of ids){
    if(active(trial,id))continue;
    if(attempts>=maxTotalAttempts||visits>=maxTotalVisits){error='공통 경로 탐색 한도';break;}
    const n=sessionActionCount(trial);
    const result=produceLogicalResearchRoute(id,data,{...options,retainChoicePoints:true,initialChoiceBias:stageChoiceBias,choiceScope:JSON.stringify([stageIndex,id]),preferOpen:future,avoidActive:[...new Set([...arr(options.avoidActive),...g.blocked])],priorityGoals:[...new Set([...arr(options.priorityGoals),...ids.filter(x=>x!==id&&!active(trial,x))])],seedProtectedResearch:[...new Set([...arr(options.seedProtectedResearch),...g.ids])],newSession:()=>trial,trustedForwardSession:true,
     maxAttempts:Math.min(options.maxAttempts??700,maxTotalAttempts-attempts),
     maxVisits:Math.min(options.maxVisits??2400,maxTotalVisits-visits)});
    attempts+=result.attempts||0;visits+=result.visits||0;
    trialPoints.push(...(result.choicePoints||[]));
    if(result.kind!=='conditional-replayed'){
     while(sessionActionCount(trial)>n)trial.undo();
     // A later goal or its specimen supply can unlock the deferred research.
     deferredResearch.set(id,result.reason||'목표 연구 미해결: '+id);
    }
   }
    if(!error){
     const itemOrder=Object.entries(g.items);
     if(lookahead)itemOrder.reverse();
     for(const [item,count] of itemOrder){
      if(!missingMilestoneStock(trial.current(),{[item]:count})[item])continue;
      if(attempts>=maxTotalAttempts||visits>=maxTotalVisits){error='공통 실물 경로 탐색 한도';break;}
      const mark=sessionActionCount(trial);
      const result=produceLogicalStockRoute(item,count,data,{...options,retainChoicePoints:true,initialChoiceBias:stageChoiceBias,
       choiceScope:JSON.stringify([stageIndex,'stock',item]),preferOpen:[...new Set([...future,...g.ids])],avoidActive:[...new Set([...arr(options.avoidActive),...g.blocked])],
       priorityGoals:g.ids,newSession:()=>trial,trustedForwardSession:true,
       maxAttempts:Math.min(options.maxAttempts??700,maxTotalAttempts-attempts),maxVisits:Math.min(options.maxVisits??2400,maxTotalVisits-visits)});
      attempts+=result.attempts||0;visits+=result.visits||0;trialPoints.push(...(result.choicePoints||[]));
      if(result.kind!=='conditional-replayed'){
       // Another requested item can supply this one as a fixed coproduct.
       // Drop only the failed branch and keep searching in the same world.
       while(sessionActionCount(trial)>mark)trial.undo();
       deferredStock.set(item,result.reason||'필요 실물 확보 미해결: '+item);
      }
     }
     // Recheck actual simultaneous stock. A later successful route can
     // satisfy an earlier deferred item, or consume a previously held one.
    }
    // A legal later completion can close a forbidden flag before the milestone.
    if(!error&&g.blocked.some(id=>active(trial,id))&&g.ids.every(id=>active(trial,id))&&!trial.current().pendingFree){
     const repair=repairForbiddenMilestone(trial,data.researchRules,{required:g.ids,blocked:g.blocked,
      exhausted:()=>attempts>=maxTotalAttempts||visits>=maxTotalVisits,
      produce:id=>{
       const result=produceLogicalResearchRoute(id,data,{...options,retainChoicePoints:true,initialChoiceBias:stageChoiceBias,
        choiceScope:JSON.stringify([stageIndex,'close-forbidden',id]),preferOpen:[...new Set([...future,...g.ids])],avoidActive:g.blocked,
        priorityGoals:g.ids,newSession:()=>trial,trustedForwardSession:true,
        maxAttempts:Math.min(options.maxAttempts??700,maxTotalAttempts-attempts),maxVisits:Math.min(options.maxVisits??2400,maxTotalVisits-visits)});
       attempts+=result.attempts||0;visits+=result.visits||0;return result;
      }});
     closureRepair.push(...repair.accepted.map(x=>x.id));
     for(const x of repair.accepted)trialPoints.push(...x.choicePoints);
    }
    const missingResearch=ids.filter(id=>!active(trial,id));
    const missingStock=Object.keys(missingMilestoneStock(trial.current(),g.items));
    const stillBlocked=g.blocked.filter(id=>active(trial,id));
    const stalled=sessionActionCount(trial)===before;
    if(!error&&(missingResearch.length||missingStock.length)&&(pass===passes||stalled)){
     error=[...missingResearch.map(id=>deferredResearch.get(id)||'목표 연구 미해결: '+id),
      ...missingStock.map(id=>deferredStock.get(id)||'필요 실물 확보 미해결: '+id)].join(' / ');
    }
    // Closure research can consume a specimen; acquiring it again can reopen
    // a forbidden flag. All gates must coexist at the end of the same pass.
    if(error||(!missingResearch.length&&!missingStock.length&&!stillBlocked.length)||stalled)break;
   }
   let windowCheck=null;
   if(!error&&g.eventWindow&&g.ids.every(id=>active(trial,id))&&!g.blocked.some(id=>active(trial,id))){
    windowCheck=replayMilestoneWindow(trial,g.eventWindow,{append:step=>{
     if(attempts>=maxTotalAttempts||visits>=maxTotalVisits)return {ok:false,reason:'이벤트 시점 재생 탐색 한도'};
     attempts++;return trial.append(step);
    }});
    if(!windowCheck.ok)error=windowCheck.reason;
   }
   const remaining=g.ids.filter(id=>!active(trial,id)),conflicts=g.blocked.filter(id=>active(trial,id)),missingItems=missingMilestoneStock(trial.current(),g.items);
   if(Object.keys(missingItems).length&&!error)error='목표 시점 필요 실물 부족: '+Object.entries(missingItems).map(([id,n])=>id+' ×'+n).join(' / ');
   // A forbidden research is a milestone-state constraint, not a blanket
   // historical ban: a previously completed but now disabled topic is allowed.
   if(conflicts.length&&!error)error='금지 연구 활성 상태: '+conflicts.join(' / ');
   let productionReplayed=false;
   if(productionGate&&!error&&!remaining.length&&!conflicts.length&&!Object.keys(missingItems).length&&!trial.current().pendingFree){
    const made=replayFixedProductionMilestone(trial,productionGate,{append:step=>{
     if(attempts>=maxTotalAttempts||visits>=maxTotalVisits)return {ok:false,reason:'제조 실행 재생 탐색 한도'};
     attempts++;return trial.append(step);
    }});
    productionReplayed=made.ok;
    if(!made.ok)error=made.reason;
   }
   const history=trial.chronologicalHistory?.()||trial.history();
   const candidate={history,remaining,conflicts,error,points:trialPoints,closureRepair,windowCheck,missingItems,productionReplayed};
   const gap=x=>x.remaining.length+x.conflicts.length+Object.keys(x.missingItems).length+Number(!!x.windowCheck&&!x.windowCheck.ok);
   if(!best||gap(candidate)<gap(best)||gap(candidate)===gap(best)&&trialPoints.length>best.points.length)best=candidate;
   if(!error&&!remaining.length&&!conflicts.length&&!Object.keys(missingItems).length&&!trial.current().pendingFree&&(!productionGate||productionReplayed)){winner=candidate;break;}
   if(reserveStageChoices&&canReserveResearchRetry({attempts,visits,maxAttempts:maxTotalAttempts,maxVisits:maxTotalVisits,prefixLength:history.length,choicePoints:[...acceptedPoints,...trialPoints]})){
    reason='이전 해금 대안 재탐색 예산 확보';break;
   }
  }
  const chosen=winner||best,from=accepted.length;
  if(chosen){accepted=chosen.history.map(x=>x.step);acceptedPoints.push(...chosen.points);}
  const complete=!!winner,orderSearchTruncated=!complete&&ordersTried<ordersAvailableAtLeast;
  stages.push({...g,status:complete?'ready':'unresolved',from,to:accepted.length,remaining:chosen?.remaining||g.ids,conflicts:chosen?.conflicts||[],closureRepair:chosen?.closureRepair||[],windowCheck:chosen?.windowCheck||null,missingItems:chosen?.missingItems||g.items,...(g.production?{productionReplayed:complete&&chosen?.productionReplayed===true}:{}),
   orderCandidatesTried:ordersTried,orderCandidatesAvailableAtLeast:ordersAvailableAtLeast,orderSearchTruncated});
  if(!complete){failed=true;const cause=reason||chosen?.error||'같은 시점에 모든 요구 연구를 활성 상태로 유지하지 못함';
   reason=orderSearchTruncated?'미탐색 연구 순서 존재 ('+ordersTried+'/'+ordersAvailableAtLeast+'개 이상) · '+cause:cause;}
 }
 const replay=replayLogicalResearchRoute(accepted,data,{contextual:false});
 if(replay.kind!=='conditional-replayed'){
  const n=replay.history.length;
  for(const g of stages)if(g.to>n||g.from>=n&&(g.ids.length||g.production)){g.status='unprocessed';g.remaining=g.ids;if(g.production)g.productionReplayed=false;}
 }
 return {...replay,kind:!failed&&replay.kind==='conditional-replayed'?'conditional-replayed':'unresolved',
   reason:replay.reason||reason,stages,scope:'research-gates-only',attempts,visits,
   remaining:[...new Set(stages.flatMap(x=>x.remaining))],choicePoints:acceptedPoints};
}
// Restart from the original campaign rather than combining incompatible
// stage histories. The second pass shares the same total search budget.
export function produceLogicalResearchGroups(groups,data,{maxTotalAttempts=4200,maxTotalVisits=12000,maxStageChoiceRetries=2,...options}={}){
 const limit=Math.max(0,Math.min(4,Number.isFinite(maxStageChoiceRetries)?Math.floor(maxStageChoiceRetries):2));
 const multipleGoals=groups.length>1||groups.some(g=>new Set(Array.isArray(g.ids)?g.ids:[]).size>1||Array.isArray(g.blocked)&&g.blocked.length>0||g.eventWindow!=null||Object.keys(g.items||{}).length>0||g.production!=null);
 const first=produceLogicalResearchGroupsPass(groups,data,{...options,maxTotalAttempts,maxTotalVisits,reserveStageChoices:multipleGoals&&limit>0});
 let chosen=first,attempts=first.attempts,visits=first.visits,passes=1,directed=0;
 const available=()=>attempts<maxTotalAttempts&&visits<maxTotalVisits;
 const ready=x=>x.stages.filter(s=>s.status==='ready').length;
 const gap=x=>x.remaining.length+x.stages.reduce((n,s)=>n+(s.conflicts?.length||0)+Object.keys(s.missingItems||{}).length+Number(!!s.windowCheck&&!s.windowCheck.ok),0);
 const better=x=>x.kind==='conditional-replayed'||ready(x)>ready(chosen)||ready(x)===ready(chosen)&&gap(x)<gap(chosen);
 const run=(stageChoiceBias,reserveStageChoices)=>{
  const next=produceLogicalResearchGroupsPass(groups,data,{...options,lookahead:true,stageChoiceBias,reserveStageChoices,
   maxTotalAttempts:maxTotalAttempts-attempts,maxTotalVisits:maxTotalVisits-visits});
  passes++;attempts+=next.attempts;visits+=next.visits;
  if(better(next))chosen=next;
  return next;
 };
 if(first.kind!=='conditional-replayed'&&multipleGoals&&available()){
  const lookahead=run(new Map(),limit>0);
  if(chosen.kind!=='conditional-replayed'&&available()&&limit>0){
   const points=lookahead.choicePoints?.length?lookahead.choicePoints:first.choicePoints;
   for(const bias of stageChoiceVariants(points||[],limit)){
    if(!available()||chosen.kind==='conditional-replayed')break;
    directed++;run(bias,false);
   }
  }
 }
 const {choicePoints,...result}=chosen;
 return {...result,attempts,visits,...(passes>1?{crossStageRetry:{attempted:true,selected:chosen!==first,initialReason:first.reason,passes,directed}}:{})};
}
// All existing detail entry points share the same prepared dataset and route.
const sharedRouteCache=new WeakMap();
function routeCache(data,catalog){
 let cache=sharedRouteCache.get(data);
 // The same rules object can be mounted with a different validated catalog
 // (or raw adapter input). Do not reuse specimen-dependent results across it.
 if(!cache||cache.catalog!==catalog){
  cache={catalog,prepared:catalog?prepareForwardData(data,catalog):data,rows:new Map(),groups:new Map()};sharedRouteCache.set(data,cache);
 }
 return cache;
}
// V50 hand-recovered, source-bound medical branch. No externalInputs.
// The prior handoff reported replay of the first 24 actions; the recovered
// objects and medical receipt extension must pass the CURRENT replay before
// they can be selected. No completion flags or prefix coverage are assumed.
const MEDICAL_BRANCH_ACTIONS=Object.freeze([
 {type:'research',id:'STR_JACKSTOWN_SCOUTING'},
 {type:'freeResearch',source:'STR_JACKSTOWN_SCOUTING',research:'CIV_ARMOR_LOKNAR_1',assumeOutcome:false},
 {type:'research',id:'STR_WAT_DO'},
 {type:'research',id:'STR_PIRATE_STYLE'},
 {type:'research',id:'STR_KULTUR'},
 {type:'research',id:'STR_WEIRDNESS'},
 {type:'freeResearch',source:'STR_WEIRDNESS',research:'STR_LABORATORY',assumeOutcome:false},
 {type:'research',id:'STR_HARDWARE_SHOPPING'},
 {type:'research',id:'STR_SCHOOLING_1'},
 {type:'research',id:'STR_CUNNING'},
 {type:'freeResearch',source:'STR_CUNNING',research:'STR_GROG_BARREL',assumeOutcome:false},
 {type:'research',id:'STR_THE_PHARMACIST'},
 {type:'research',id:'STR_GUN_SHOPPING'},
 {type:'research',id:'STR_CONTACT_GENERAL_SUPPLIES'},
 {type:'research',id:'STR_SURVIVAL'},
 {type:'research',id:'STR_LOOT_DISTRIBUTION'},
 {type:'research',id:'STR_RECRUITMENT'},
 {type:'freeResearch',source:'STR_RECRUITMENT',research:'STR_DIVERGING_PATHS',assumeOutcome:false},
 {type:'research',id:'STR_WE_NEED_MALE_TOUCH_PREQ'},
 {type:'freeResearch',source:'STR_WE_NEED_MALE_TOUCH_PREQ',research:'STR_SLAVE_SOLDIERS',assumeOutcome:false},
 {type:'research',id:'STR_SS_OPERATIONS'},
 {type:'freeResearch',source:'STR_SS_OPERATIONS',research:'STR_LOOTBOX_PREPPER',assumeOutcome:false},
 {type:'research',id:'STR_MASH'},
 {type:'freeResearch',source:'STR_MASH',research:'STR_PATIENT_OUTFIT',assumeOutcome:false},
 {type:'collectItemReward',sourceType:'research',source:'STR_MASH',sourceIndex:23,receiptKey:'research:STR_MASH',assumeDelivery:true},
 {type:'research',id:'STR_LOOTBOX_MEDICAL'},
 {type:'freeResearch',source:'STR_LOOTBOX_MEDICAL',research:'STR_NURSE_OUTFIT',assumeOutcome:false}
]);
// Source-backed shorter alternatives; retain the original chronological route.
// Removing Schooling and Survival is conservative; the more compact alternative
// additionally omits Weirdness and its Laboratory award. All remain candidates
// until the current engine confirms the requested target and specimen supply.
function medicalBranchPrefixes(pack,id,metadata){
 if(pack!==RESEARCH_SEED_PACK||metadata!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||pack.sourceMetadataSha256!==metadata)return [];
 // V58: source-backed branches from the same v.o2 research declarations
 // (public/data/research-v2-index.json). Farmer recruitment is a root;
 // zero-cost research flags are established only by chronological replay.
 const peasantStart=['STR_RECRUIT_PEASANTS','STR_PEASANTS_ZZZ','STR_TAC_VEST_PEASANT_UC','STR_PEASANT_NURSE_OUTFIT_UC'].includes(id);
 // Protective gear requires Survival alone. Survival needs Kultur,
 // which the first five actions establish; no school or supplies gate.
 const survivalSteps=()=>[...MEDICAL_BRANCH_ACTIONS.slice(0,5),MEDICAL_BRANCH_ACTIONS[14]].map(step=>({...step}));
 if(id==='STR_PROTECTIVE_GEAR')return [{
  source:'manual-v58-survival-gear',
  steps:[...survivalSteps(),{type:'research',id:'STR_PROTECTIVE_GEAR'}]
 }];
 // V59: hand-composed, mutually exclusive early career branches.
 // Source: research-v2-index.json v.o2 declarations. The farmer revolution
 // must branch BEFORE WE_NEED_MALE_TOUCH_PREQ; never append it to the
 // nurse/Slave Soldiers path, which disables the revolution.
 const cloneSteps=steps=>steps.map(step=>({...step}));
 const farmerOpening=[
  {type:'research',id:'STR_RECRUIT_PEASANTS'},
  ...MEDICAL_BRANCH_ACTIONS.slice(0,3),
  ...MEDICAL_BRANCH_ACTIONS.slice(15,18),
  {type:'research',id:'STR_PEASANT_REVOLUTION_PREQ'}
 ];
 const farmerRite=[
  ...farmerOpening,
  {type:'research',id:'STR_REVOLUTIONARY_TRAINING'},
  {type:'freeResearch',source:'STR_REVOLUTIONARY_TRAINING',research:'STR_TRAININGS',assumeOutcome:false}
 ];
 const kinship=[
  MEDICAL_BRANCH_ACTIONS[2],MEDICAL_BRANCH_ACTIONS[15],
  {type:'research',id:'STR_NEPOTISM'},
  {type:'freeResearch',source:'STR_NEPOTISM',research:'STR_TRAININGS',assumeOutcome:false}
 ];
 const bonding=[
  ...MEDICAL_BRANCH_ACTIONS.slice(0,20),
  {type:'research',id:'STR_BONDING_CEREMONY'},
  {type:'freeResearch',source:'STR_BONDING_CEREMONY',research:'STR_TRAININGS',assumeOutcome:false}
 ];
 if(['STR_PEASANT_REVOLUTION_PREQ','STR_PEASANT_REVOLUTION','STR_LAMIA_RECRUITMENT_PREQ'].includes(id))
  return [{source:'manual-v59-farmer-revolution',steps:cloneSteps(farmerOpening)}];
 if(['STR_REVOLUTIONARY_TRAINING','STR_REVOLUTIONARY'].includes(id))
  return [{source:'manual-v59-farmer-rite',steps:cloneSteps(farmerRite)}];
 if(id==='STR_NEPOTISM')return [{source:'manual-v59-kinship',steps:cloneSteps(kinship)}];
 if(id==='STR_TRAININGS')return [
  {source:'manual-v59-kinship',steps:cloneSteps(kinship)},
  {source:'manual-v59-farmer-rite',steps:cloneSteps(farmerRite)},
  {source:'manual-v59-bonding',steps:cloneSteps(bonding)}
 ];
 // V61: chronological farmer continuation. SHOP acquisition remains
 // an explicit assumption, not a certified facility construction.
 const machinery=[
  {type:'externalInputs',functions:['SHOP'],assumption:true,reason:'기계류 조사에 필요한 SHOP 시설 기능 확보 조건 (시설 건설 미검증)'},
  {type:'research',id:'STR_INSPECT_MACHINERY'},
  {type:'freeResearch',source:'STR_INSPECT_MACHINERY',research:'STR_WELL',assumeOutcome:false}
 ];
 const contact={type:'research',id:'STR_CONTACT_SCAVENGERS'};
 const science={type:'research',id:'STR_SCI_REP'};
 const radar={type:'research',id:'STR_SMALL_RADAR_SYSTEM'};
 const comm={type:'research',id:'STR_COMMUNICATIONS'};
 const farmerContact=[...farmerOpening,...machinery,contact];
 const festival=[...farmerRite,...MEDICAL_BRANCH_ACTIONS.slice(3,7),...machinery,contact,science,{type:'research',id:'STR_PEASANT_PARTY'}];
 const candidate=(source,steps)=>({source:'manual-v61-'+source,steps:cloneSteps(steps)});
 if(['STR_INSPECT_MACHINERY','STR_WELL'].includes(id))return [candidate('machinery',machinery)];
 if(id==='STR_SCI_REP')return [candidate('science',[...MEDICAL_BRANCH_ACTIONS.slice(0,7),...machinery,science])];
 if(['STR_CONTACT_SCAVENGERS','STR_LOOTBOX_SCAVENGING'].includes(id))return [candidate('scavengers',farmerContact)];
 if(['STR_PEASANT_PARTY','STR_OFFICER_TRAINING_PREQ','STR_DURASUIT_PROCUREMENT_PREQ'].includes(id))return [candidate('festival',festival)];
 if(id==='STR_FARMING')return [candidate('agriculture',[{type:'research',id:'STR_RECRUIT_PEASANTS'},{type:'research',id:'STR_UBER_WHEAT'},...machinery,{type:'research',id:'STR_FARMING'}])];
 if(id==='STR_SMALL_RADAR_SYSTEM')return [candidate('radar',[...machinery,radar])];
 if(id==='STR_COMMUNICATIONS')return [candidate('communications',[...MEDICAL_BRANCH_ACTIONS.slice(0,5),...MEDICAL_BRANCH_ACTIONS.slice(9,11),...machinery,radar,comm])];
 if(id==='STR_PROPAGANDA')return [candidate('propaganda',[...festival,...MEDICAL_BRANCH_ACTIONS.slice(9,11),radar,comm,{type:'research',id:'STR_PROPAGANDA'}])];
 if(id==='STR_POLAR_OUTFIT')return [candidate('polar',[{type:'research',id:'STR_RECRUIT_PEASANTS'},...MEDICAL_BRANCH_ACTIONS.slice(0,5),MEDICAL_BRANCH_ACTIONS[7],...MEDICAL_BRANCH_ACTIONS.slice(9,15),{type:'research',id:'STR_POLAR_OUTFIT'}])];
 if(id==='STR_BONDING_CEREMONY')return [{source:'manual-v59-bonding',steps:cloneSteps(bonding)}];
 if(['STR_PARTY_DEP','STR_RECRUITMENT_DEP'].includes(id))return [
  {source:'manual-v59-bonding',steps:cloneSteps(bonding)},candidate('festival',festival)
 ];
 if(id==='STR_CEREMONY_DEP')return [
  {source:'manual-v59-farmer-rite',steps:cloneSteps(farmerRite)},
  {source:'manual-v59-bonding',steps:cloneSteps(bonding)}
 ];
 if(id==='STR_FIRST_AID_KIT_SMALL')return [{
  source:'manual-v59-bandage',steps:[...survivalSteps(),{type:'research',id:'STR_FIRST_AID_KIT_SMALL'}]
 }];
 if(['STR_CAMOUFLAGE','STR_CAMO_PAINT'].includes(id))return [{
  source:'manual-v59-camouflage',steps:[...survivalSteps(),
   {type:'research',id:'STR_CAMOUFLAGE'},
   {type:'freeResearch',source:'STR_CAMOUFLAGE',research:'STR_CAMO_PAINT',assumeOutcome:false}]
 }];
 if(id==='STR_MUTANT_ABILITIES')return [{
  source:'manual-v59-mutant-abilities',steps:cloneSteps([...MEDICAL_BRANCH_ACTIONS.slice(0,7),MEDICAL_BRANCH_ACTIONS[14],
   {type:'research',id:'STR_MUTANT_ABILITIES'}])
 }];
 if(id==='STR_UBER_WHEAT')return [{
  source:'manual-v59-farmer-wheat',steps:[{type:'research',id:'STR_RECRUIT_PEASANTS'},{type:'research',id:'STR_UBER_WHEAT'}]
 }];
 if(id==='STR_VIOLENCE')return [{
  source:'manual-v59-violence',steps:cloneSteps([...MEDICAL_BRANCH_ACTIONS.slice(0,5),{type:'research',id:'STR_VIOLENCE'}])
 }];
 if(id==='STR_SMITHING')return [{
  source:'manual-v59-smithing',steps:[...survivalSteps(),{...MEDICAL_BRANCH_ACTIONS[7]},
   {type:'research',id:'STR_VIOLENCE'},{type:'research',id:'STR_SMITHING'}]
 }];
 // V57: expose all explicit milestones of the same recovered action ledger.
 // Stop after the recorded free award when research opens a pending award.
 const ends={
  STR_JACKSTOWN_SCOUTING:2,CIV_ARMOR_LOKNAR_1:2,STR_WAT_DO:3,
  STR_PIRATE_STYLE:4,STR_KULTUR:5,STR_WEIRDNESS:7,STR_LABORATORY:7,
  STR_HARDWARE_SHOPPING:8,STR_SCHOOLING_1:9,STR_CUNNING:11,
  STR_GROG_BARREL:11,STR_THE_PHARMACIST:12,STR_GUN_SHOPPING:13,
  STR_CONTACT_GENERAL_SUPPLIES:14,STR_SURVIVAL:15,STR_LOOT_DISTRIBUTION:16,
  STR_RECRUITMENT:18,STR_DIVERGING_PATHS:18,STR_WE_NEED_MALE_TOUCH_PREQ:20,
  STR_SLAVE_SOLDIERS:20,STR_SS_OPERATIONS:22,STR_LOOTBOX_PREPPER:22,
  STR_MASH:24,STR_PATIENT_OUTFIT:24,STR_IV_STAND:24,
  STR_LOOTBOX_MEDICAL:27,STR_NURSE_OUTFIT:27,AUX_MEDIPACK:27,
  STR_RECRUIT_PEASANTS:0,STR_PEASANTS_ZZZ:0,
  STR_TAC_VEST_PEASANT_UC:2,STR_PEASANT_NURSE_OUTFIT_UC:27
 };
 const end=ends[id];
 if(!Number.isSafeInteger(end))return [];
 const variants=[
  {source:'manual-v53-compact-medical',omit:[5,6,8,14]},
  {source:'manual-v54-laboratory-medical',omit:[8,14]},
  {source:'manual-v50-medical-branch',omit:[]}
 ];
 // Do not offer a truncated alternative that explicitly omits its target.
 // Identical early prefixes share one candidate slot instead of crowding out
 // the persisted witnesses. Implicit awards (e.g. IV stand) still use replay.
 const targetIndex=MEDICAL_BRANCH_ACTIONS.findIndex(step=>
  (step.type==='research'&&step.id===id)||(step.type==='freeResearch'&&step.research===id));
 const seen=new Set(),result=id==='STR_SURVIVAL'
  ?[{source:'manual-v58-survival-gear',steps:survivalSteps()}]:[];
 for(const {source,omit} of variants){
  if(targetIndex>=0&&omit.includes(targetIndex))continue;
  const key=omit.filter(i=>i<end).join(',');
  if(seen.has(key))continue;
  seen.add(key);
  const steps=MEDICAL_BRANCH_ACTIONS.slice(0,end).flatMap((step,i)=>{
   if(omit.includes(i))return [];
   const copy={...step};
   if(copy.type==='collectItemReward'){
    copy.sourceIndex-=omit.filter(j=>j<copy.sourceIndex).length;
    if(peasantStart)copy.sourceIndex++;
   }
   return [copy];
  });
  if(peasantStart)steps.unshift({type:'research',id:'STR_RECRUIT_PEASANTS'});
  result.push({source:peasantStart?'manual-v58-peasant-'+source:source,steps});
 }
 return result;
}
// Reuse immutable prefixes from the canonical seed pack only after current
// forward replay. The index is a hint, not proof of a completed research.
export function indexedResearchPrefixes(pack,id,metadata,{maxActions=512,maxCandidates=3,maxTotalActions=1024,acceptCandidate=null}={}){
 const index=pack?.prefixIndex;
 if(!metadata||pack?.sourceMetadataSha256!==metadata||index?.sourceMetadataSha256!==metadata||
    index.schema!=='ATLAS_RESEARCH_PREFIX_INDEX_V1'||index.sourceVersion!==pack.sourceVersion)return [];
 const rows=index.rows?.[id];
 const result=[];
 let total=0;
 const medicalCandidates=medicalBranchPrefixes(pack,id,metadata);
 for(const entry of Array.isArray(rows)?rows:[]){
  if(result.length>=maxCandidates)break;
  if(!entry||typeof entry.source!=='string')continue;
  const steps=pack.rows?.[entry.source]?.steps;
  if(!Array.isArray(steps)||!Number.isSafeInteger(entry.end)||entry.end<1||entry.end>steps.length||entry.end>maxActions)continue;
  if(total+entry.end>maxTotalActions)continue;
  const candidate={source:entry.source,steps:steps.slice(0,entry.end)};
  if(acceptCandidate&&!acceptCandidate(candidate))continue;
  total+=entry.end;
  result.push(candidate);
 }
 // Keep persisted witnesses ahead of optional, not-yet-replayed candidates.
 for(const medical of medicalCandidates){
  if(result.length>=maxCandidates)break;
  if(medical.steps.length>maxActions||total+medical.steps.length>maxTotalActions||acceptCandidate&&!acceptCandidate(medical))continue;
  result.push(medical);total+=medical.steps.length;
 }
 return result;
}

function hasUnconditionedMapSpecimen(history,data){
 return history.some(({step})=>step?.type==='externalInputs'&&!step.mapLootEvidence&&Object.entries(step.items||{}).some(([id,n])=>mapSpecimenRoutes(data,id,n).length));
}
function mapConditionedUnits(history){
 return history.reduce((n,{step})=>n+(step?.type==='externalInputs'&&step.mapLootEvidence?Number(step.items?.[step.mapLootEvidence.item]||0):0),0);
}
export function preferAcquiredResearchRoute(baseline,data,run){
 if(data.meta?.mod?.version!=='v.o2'||baseline.kind!=='conditional-replayed')return baseline;
 const initial=reviewSeedSupply(baseline.history,data,indexedFiniteSupply);
 if(!initial.externalUnits)return baseline;
 const strict=run({requireAcquiredSpecimens:true,maxExternalUnits:0});
 const sr=reviewSeedSupply(strict.history,data,indexedFiniteSupply);
 if(strict.kind==='conditional-replayed'&&!sr.externalUnits)
  return {...strict,specimenSearch:{attempted:true,selected:true,initialUnits:initial.externalUnits,remainingUnits:0}};
 // If all inputs cannot be removed, a fully replayed route with fewer
 // unknown units is still a useful improvement. The cap applies to the
 // entire continuous history, including any first-stage seed.
 let selected=baseline,remaining=initial.externalUnits,partial=null;
 if(initial.externalUnits>1){
  partial=run({requireAcquiredSpecimens:false,maxExternalUnits:initial.externalUnits-1,partial:true});
  const pr=reviewSeedSupply(partial.history,data,indexedFiniteSupply);
  if(partial.kind==='conditional-replayed'&&pr.firstFiniteAt===null&&pr.externalUnits<remaining){
   selected=partial;remaining=pr.externalUnits;
  }
 }
 // When direct acquisition is unresolved, prefer a source-conditioned
 // recovery assumption over an unlocated specimen, without reducing its
 // external unit count. Retry only if a concrete fixed placement is indexed.
 let mapEvidenceSearch=null;
 if(remaining&&hasUnconditionedMapSpecimen(selected.history,data)){
  const candidate=run({requireAcquiredSpecimens:false,maxExternalUnits:remaining,partial:true,preferMapLootEvidence:true});
  const review=reviewSeedSupply(candidate.history,data,indexedFiniteSupply);
  const before=mapConditionedUnits(selected.history),after=mapConditionedUnits(candidate.history);
  const improved=candidate.kind==='conditional-replayed'&&review.firstFiniteAt===null&&review.externalUnits<=remaining&&after>before;
  if(improved){selected=candidate;remaining=review.externalUnits;}
  mapEvidenceSearch={attempted:true,selected:improved,conditionedUnits:improved?after:before};
 }
 return {...selected,specimenSearch:{attempted:true,selected:remaining<initial.externalUnits,initialUnits:initial.externalUnits,remainingUnits:remaining,
  reason:remaining?strict.reason||'외부 표본 없이 승인된 경로 미발견':null,partialAttempted:!!partial},...(mapEvidenceSearch?{mapEvidenceSearch}:{})};
}
export function getLogicalResearchRoute(data,id,catalog=null){
 const cache=routeCache(data,catalog);
 if(!cache.rows.has(id)){
  if(cache.rows.size>=64)cache.rows.delete(cache.rows.keys().next().value);
  const seed=RESEARCH_SEED_PACK.sourceMetadataSha256===cache.prepared.meta?.source?.metadataSha256?RESEARCH_SEED_PACK.rows[id]:null;
  let result=null;
  if(seed){
   // A seed is only a search shortcut; the current replay state is authoritative.
   const input=cache.prepared,replay=replayLogicalResearchRoute(seed.steps,input,{contextual:false});
   const targetReady=candidate=>candidate?.kind==='conditional-replayed'&&candidate.activeResearch?.includes(id)===true;
   const accept=candidate=>{
    if(!targetReady(candidate))return false;
    result={...candidate,target:id,remaining:[],precomputed:true};return true;
   };
   accept(replay);
   // Before expensive repair/continuation of a stale direct row, try the
   // already-produced canonical prefix alternatives in the same world.
   // Every action is replayed; no completion flag is imported from the index.
   if(!result){
    for(const candidate of indexedResearchPrefixes(RESEARCH_SEED_PACK,id,input.meta?.source?.metadataSha256)){
     if(!initialGroupSeedAllowed(candidate,input))continue;
     const checked=replayLogicalResearchRoute(candidate.steps,input,{contextual:false});
     if(targetReady(checked)&&reviewSeedSupply(checked.history,input,indexedFiniteSupply).firstFiniteAt===null){
      result={...checked,target:id,remaining:[],precomputed:true,prefixSource:candidate.source};
      break;
     }
    }
   }
   if(!result&&Array.isArray(seed.steps)&&seed.steps.length<=128){
    const repairedPrefixes=[];
    // Receipt pointers follow their exact original source occurrences.
    if(replay.kind==='unresolved'){
     const repairs=[
      // Preserve the recorded free outcome before trying a newly chosen draw.
      ()=>repairDeferredFreeAwards(seed.steps,input,{contextual:false,maxMoves:6,returnProgress:true}),
      ()=>repairClosedResearchWindow(seed.steps,input,{contextual:false,initialReplay:replay,maxTrials:12,maxMoves:3,returnProgress:true,acceptRepair:targetReady}),
      ()=>repairDeferredResearch(seed.steps,input,{contextual:false,maxTrials:12,maxMoves:3,returnProgress:true,acceptRepair:targetReady})
     ];
     for(const repair of repairs){
      try{
       const candidate=repair();
       if(accept(candidate))break;
       // Preserve actual replayed progress, not flags reconstructed from the seed.
       if(candidate?.repairChanges?.length&&candidate.history?.length)repairedPrefixes.push(candidate);
      }catch(e){/* optional repair: retain fresh search fallback */}
     }
    }
    // If reordering did not recover the target, continue the genuinely accepted
    // prefix in the same campaign, rather than injecting its completion flags.
    const resumeCandidates=[replay,...repairedPrefixes.sort((a,b)=>b.history.length-a.history.length)];
    const resumedKeys=new Set();
    let resumeCount=0;
    for(const candidate of resumeCandidates){
     if(result||resumeCount>=2)break;
     const prefix=(candidate.history||[]).map(row=>row.step);
     if(!prefix.length||!initialGroupSeedAllowed({steps:prefix},input))continue;
     const key=JSON.stringify(prefix);
     if(resumedKeys.has(key))continue;
     resumedKeys.add(key);resumeCount++;
     {
      try{
       const resumed=newForwardSession(input);
       const ok=prefix.every(step=>resumed.append(step).ok);
       if(ok){
        // Resolve mandatory payouts before resuming; each candidate starts
        // from the identical accepted prefix, never a merged research state.
        const checkpoint=sessionActionCount(resumed),pending=!!resumed.current().pendingFree;
        const count=pending?3:1;
        let attempts=140,visits=500;
        for(let choice=0;choice<count&&!result&&attempts>0&&visits>0;choice++){
         while(sessionActionCount(resumed)>checkpoint)resumed.undo();
         let awards=0;
         if(pending){
          const draw=repairPendingResearchAwards(resumed,input.researchRules,{preferred:[id],offset:choice,maxTrials:Math.min(12,attempts),risk:(topic,wanted)=>researchClosureRisk(input.researchRules,topic,wanted)});
          attempts-=draw.attempts;
          if(!draw.ok)break;
          awards=draw.actions.length;
         }
         if(resumed.current().pendingFree||attempts<=0)break;
         const continued=produceLogicalResearchRoute(id,input,{newSession:()=>resumed,trustedForwardSession:true,maxAttempts:Math.ceil(attempts/(count-choice)),maxVisits:Math.ceil(visits/(count-choice)),maxChoiceRetries:1});
         attempts-=continued.attempts||0;visits-=continued.visits||0;
         if(continued.kind==='conditional-replayed'){
          const verified=replayLogicalResearchRoute(continued.history.map(row=>row.step),input,{contextual:false});
          accept({...continued,...verified,seedContinuation:prefix.length,seedPendingAwards:awards,seedPrefixRepaired:candidate!==replay});
         }
        }
       }
      }catch(e){/* optional continuation: retain fresh search fallback */}
     }
    }
   }
  }
  // Prefer the recovered medical prefix only when it genuinely replays,
  // reaches the requested active topic, and improves the existing route.
  {
   const input=cache.prepared;
   for(const medical of medicalBranchPrefixes(RESEARCH_SEED_PACK,id,input.meta?.source?.metadataSha256)){
    const checked=replayLogicalResearchRoute(medical.steps,input,{contextual:false});
    if(checked.kind==='conditional-replayed'&&checked.activeResearch?.includes(id)){
     const supply=reviewSeedSupply(checked.history,input,indexedFiniteSupply);
     const previous=result?reviewSeedSupply(result.history,input,indexedFiniteSupply):null;
     const assumedFunctions=history=>new Set(history.flatMap(({step})=>step?.type==='externalInputs'?(step.functions||[]):[]));
     const extraFunctions=result&&[...assumedFunctions(checked.history)].some(fn=>!assumedFunctions(result.history).has(fn));
     if(supply.firstFiniteAt===null&&supply.externalUnits===0&&(!result||!extraFunctions&&(previous.firstFiniteAt!==null||previous.externalUnits>0||checked.history.length<result.history.length)))
      result={...checked,target:id,remaining:[],precomputed:true,prefixSource:medical.source};
    }
   }
  }
  // Existing target details, single-goal milestones and acquisition screens
  // all use this same route. Never combine independently completed flags.
  {
   const input=cache.prepared,review=x=>reviewSeedSupply(x.history,input,indexedFiniteSupply);
   let current=result?review(result):null;
   // A valid but assumption-heavy direct seed must not mask an existing
   // prefix that establishes the same active target with fewer unknown items.
   if(!result||current.externalUnits>0||current.firstFiniteAt!==null){
    for(const candidate of indexedResearchPrefixes(RESEARCH_SEED_PACK,id,input.meta?.source?.metadataSha256)){
     const replay=replayLogicalResearchRoute(candidate.steps,input,{contextual:false});
     if(replay.kind!=='conditional-replayed'||!replay.activeResearch?.includes(id))continue;
     const checked=review(replay);
     if(checked.firstFiniteAt!==null)continue;
     if(result&&current.firstFiniteAt===null&&checked.externalUnits>=current.externalUnits)continue;
     result={...replay,target:id,remaining:[],precomputed:true,prefixSource:candidate.source};current=checked;
     if(!checked.externalUnits)break;
    }
   }
  }
  if(result){
   const input=cache.prepared,review=x=>reviewSeedSupply(x.history,input,indexedFiniteSupply);
   const initial=review(result);
   if(initial.upgradeableUnits){
    const upgraded=upgradeSeedSupply(result.history.map(row=>row.step),input,id,newForwardSession,specimenPurchase,indexedFiniteSupply,{acquireStock:(session,item,count,hints)=>extendSeedStock(session,input,item,count,hints),canReuseResearch:step=>plainMovableResearch(step,input.researchRules)});
    if(upgraded&&review(upgraded).externalUnits<initial.externalUnits)result=upgraded;
    const remaining=review(result);
    if(remaining.firstFiniteAt!==null||remaining.upgradeableUnits){
     const fresh=produceLogicalResearchRoute(id,input);
     const checked=review(fresh);
     if(fresh.kind==='conditional-replayed'&&checked.firstFiniteAt===null&&(remaining.firstFiniteAt!==null||checked.externalUnits<remaining.externalUnits))result=fresh;
     else if(remaining.firstFiniteAt!==null){
      result={...result,kind:'unresolved',history:result.history.slice(0,remaining.firstFiniteAt),remaining:[id],reason:'사전 계산 경로의 한정 표본 공급 근거 미해결 · 신규 탐색에서도 해결되지 않음'};
     }
    }
   }
  }
  const input=cache.prepared;
  result=result||produceLogicalResearchRoute(id,input);
  // One preference policy for every existing acquisition screen.
  result=preferAcquiredResearchRoute(result,input,({partial,...limits})=>produceLogicalResearchRoute(id,input,{
   ...limits,maxAttempts:partial?200:350,maxVisits:partial?700:1200,maxChoiceRetries:partial?1:3}));
  // Optimize the existing single-target display result, not the authored
  // career ledger or a multi-milestone stock contract.
  result=compactSeedResources(result,input,newForwardSession);
  cache.rows.set(id,result);
 }
 return {result:cache.rows.get(id),rules:cache.prepared.researchRules};
}
// A one-topic milestone is the exact same acquisition question as the
// existing single research detail. Reuse its seed/replay and unresolved
// prefix instead of presenting a second independently chosen chronology.
export function getLogicalResearchGroups(data,groups,catalog=null){
 const cache=routeCache(data,catalog),input=cache.prepared;
 if(!catalog&&!(input.sourceItemIds instanceof Set))throw Error('동일 버전 원본 표본 색인 미연결');
 const normalized=groups.map(normalizeLogicalMilestone);
 const key=JSON.stringify(normalized);
 if(!cache.groups.has(key)){
  let result;
  if(normalized.length===1&&normalized[0].ids.length===1&&!normalized[0].blocked.length&&!normalized[0].eventWindow&&!Object.keys(normalized[0].items).length&&!normalized[0].production){
   const g=normalized[0],id=g.ids[0],single=getLogicalResearchRoute(data,id,catalog).result;
   const ready=single.kind==='conditional-replayed',remaining=ready?[]:[id];
   result={...single,scope:'research-gates-only',remaining,
    stages:[{...g,status:ready?'ready':'unresolved',from:0,to:single.history.length,remaining,
     orderCandidatesTried:1,orderCandidatesAvailableAtLeast:1,orderSearchTruncated:false}]};
  }else{
   // Seed at most one initial target from the exact same route used by the
   // single research detail. All remaining requirements are solved jointly.
   const first=normalized.find(g=>g.ids.length)?.ids[0];
   let initialResearchRoute=null;
   if(first&&!normalized.some(g=>g.blocked.length||g.eventWindow||Object.keys(g.items).length||g.production)&&input.meta?.mod?.version==='v.o2'&&input.researchRules[first]){
    const single=getLogicalResearchRoute(data,first,catalog).result;
    if(single.kind==='conditional-replayed'&&single.history.length<=128){
     const candidate={id:first,steps:single.history.map(row=>row.step)};
     if(initialGroupSeedAllowed(candidate,input))initialResearchRoute=candidate;
    }
   }
   result=produceLogicalResearchGroups(normalized,input,{initialResearchRoute});
   // Retry the entire milestone sequence, never concatenate separate routes.
   result=preferAcquiredResearchRoute(result,input,({partial,...limits})=>produceLogicalResearchGroups(normalized,input,{
    ...limits,maxTotalAttempts:partial?800:1400,maxTotalVisits:partial?2400:4000,
    maxAttempts:partial?200:350,maxVisits:partial?700:1200,maxStageChoiceRetries:1}));
  }
  if(cache.groups.size>=32)cache.groups.delete(cache.groups.keys().next().value);
  cache.groups.set(key,result);
 }
 return {result:cache.groups.get(key),rules:input.researchRules};
}
export function mountLogicalResearchRoute(host,data,groups,name=x=>x,catalog=null){
 host.textContent='원본 순방향 연구 경로 재생 중…';host.dataset.logicalResearchStatus='loading';let disposed=false;
 const run=()=>{if(disposed||!host.isConnected)return;
  try{
   const {result,rules}=getLogicalResearchGroups(data,groups,catalog);
   renderLogicalResearchRoute(host,result,name,rules);
  }catch(e){renderLogicalResearchRoute(host,{kind:'unresolved',history:[],reason:e.message},name,data.researchRules);}
 };
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>setTimeout(run,0));else run();
 return {back:()=>false,getPath:()=>[],dispose:()=>{disposed=true;}};
}

// The public comparison uses the same 12-stat order and medal exclusion as
// branch-soldier-stat-comparison-policy.js. No independently optimized axes.
import {bonusStats} from './eligibility.js';
import {scalarGrowth} from './career-context-step.js?v=xpz-c-whole-candidate-54-10-b35-effective1';
const careerKeys=['tu','stamina','health','bravery','reactions','firing','throwing','strength','psiStrength','psiSkill','melee','mana'];
export function projectReplayedCareer(world,data){
 const member=world?.soldiers?.find(x=>x.id==='origin'),s=member?.state;
 if(!s?.exactStats||s.retired||s.status!=='healthy'||!s.sourceId)return null;
 const body=data.soldiers.find(x=>x.id===s.soldierType);
 if(!body||!careerKeys.every(k=>Number.isSafeInteger(s.currentStats?.[k])))return null;
 const traits=[...(s.bonusIds||[])],counts=Object.fromEntries(s.bonusCounts||[]);
 if(traits.some(id=>!data.bonuses?.some(b=>b.id===id)))return null;
 const bonus=bonusStats(s,data),raw=careerKeys.map(k=>s.currentStats[k]);
 const capRaw=careerKeys.map(k=>scalarGrowth(body,k,s.currentStats[k],data));
 const permanent=careerKeys.map(k=>bonus[k]||0);
 if(![raw,capRaw,permanent].every(v=>v.every(Number.isSafeInteger)))return null;
 const effective=v=>v.map((n,i)=>i===9&&n<=0&&permanent[i]>0?n:Math.max(i===2?1:0,n+permanent[i]));
 return {origin:s.sourceId,body:s.soldierType,current:effective(raw),cap:effective(capRaw),
  raw,capRaw,permanent,traits,traitCounts:counts,rank:s.rank,medals:{...member.commendations},
  disabled:[...world.disabled],active:[...world.researched].filter(x=>!world.disabled.has(x)),
  difficulty:world.difficulty??null,scope:'CONDITIONAL_REPLAY_NO_COMMENDATION_BONUS'};
}

export function replayLogicalResearchRoute(actions,data,{contextual=true}={}){
 if(!Array.isArray(actions))return {kind:'unresolved',history:[],reason:'전체 행동 원장 미연결',actualGameCertified:false,finalAdmission:false};
 const s=newForwardSession(data,{contextual});let failedAt=null,reason=null;
 for(const [i,a] of actions.entries()){const r=s.append(a);if(!r.ok){failedAt=i+1;reason=r.reason;break;}}
 if(failedAt===null&&s.current().pendingFree){failedAt=actions.length+1;reason='마지막 무료 연구 지급 미해결: '+s.current().pendingFree.source;}
 return {kind:failedAt===null?'conditional-replayed':'unresolved',history:s.chronologicalHistory?.()||s.history(),failedAt,reason,activeResearch:[...s.current().researched].filter(id=>!s.current().disabled.has(id)),careerProjection:failedAt===null&&contextual?projectReplayedCareer(s.current(),data):null,actualGameCertified:false,finalAdmission:false};
}

// Repair only conservative laboratory prefixes, then revalidate the entire
// candidate with the authoritative contextual forward session. Never certify
// the original career ledger or replace its hash with the display candidate.
// A plain one-time lab completion may be moved, never a draw, event, repeat,
// lookup or action with explicit parameters. Replaying the entire candidate is mandatory.
export function plainMovableResearch(action,rules){
 const r=rules[action?.id],arr=x=>Array.isArray(x)?x:[];
 return action?.type==="research"&&typeof action.id==="string"&&Object.keys(action).every(k=>k==="type"||k==="id")&&r&&r.cost>0&&!r.repeatable&&!arr(r.requires).length&&!arr(r.getOneFree).length&&!Object.values(r.getOneFreeProtected||{}).some(v=>arr(v).length)&&!r.lookup&&!arr(r.disables).length&&!arr(r.reenables).length;
}
// Repair a missing research gate inside the same campaign. Preserve every
// non-research action and every draw; a moved completion is represented once.
// Future gates are ranking hints, never fabricated activations. Retain
// explicit event/mission conditions and the original irreversible choices.
// Use the exact event/script selected by the original action. Birth events
// share the same trigger conversion as recruit() in origin-witness.
export function careerActionEventScript(step,data){
 if(!step||!step.assumeOutcome)return null;
 const arr=x=>Array.isArray(x)?x:[];
 if(step.type==='recruit'){
  const p=arr(data.profiles).find(x=>x.id===step.profile&&x.sourceType==='event');
  const row=p&&arr(data.originRows).find(x=>x.id===p.id&&x.kind==='SOURCE_SPAWN');
  const alt=arr(row?.prerequisites?.event?.alternatives).find(a=>a.script===step.script);
  return alt&&p.sourceId?originEventScript(alt,p.sourceId):null;
 }
 if(step.type==='eventResearch'){
  const script=arr((data.eventResearchSources||data.researchEventSources)?.[step.research]).filter(x=>x.event===step.event).flatMap(x=>arr(x.scripts)).find(x=>x.script===step.script);
  return script?{...script,eventId:step.event}:null;
 }
 if(step.type==='eventItem'){
  const route=itemOnlyEventIndex(data).find(x=>x.event===step.event&&x.script.script===step.script);
  return route?{...route.script,eventId:step.event}:null;
 }
 return null;
}
function careerEventPreparation(script,world){
 if(!script)return null;
 const earlier=script.mode==='oneTimeSequential'&&Array.isArray(script.oneTimeEarlier)?script.oneTimeEarlier:[];
 const missing=earlier.filter(id=>Number(world.generatedEvents?.[id]||0)<=0);
 const month=earliestSpecimenEventMonth(script,world.month);
 const used=['oneTimeSequential','oneTimeRandom'].includes(script.mode)&&Number(world.generatedEvents?.[script.eventId]||0)>0;
 const items=world.otherItems==null?[]:(Array.isArray(script.itemPositive)?script.itemPositive:[]).filter(id=>Number(world.items?.[id]||0)+Number(world.otherItems[id]||0)<=0);
 const blocked=(Array.isArray(script.researchNegative)?script.researchNegative:[]).filter(id=>world.researched.has(id)&&!world.disabled.has(id));
 return {missing,items,blocked,month,possible:month!==null&&!used&&!earlier.includes(script.eventId),
  needed:missing.length>0||items.length>0||blocked.length>0||month!==null&&month>world.month};
}
export function careerStepResearchGates(step,data){
 if(!step)return [];
 const arr=x=>Array.isArray(x)?x:[];
 const r=data.researchRules?.[step.id];
 if(step.type==='research'||step.type==='repeatResearch')return [step.id,...arr(r?.dependencies)];
 if(step.type==='transform')return arr(arr(data.transformations).find(x=>x.id===step.transform)?.requires);
 if(step.type==='recruit')return [...new Set([...arr(arr(data.profiles).find(x=>x.id===step.profile)?.requires),...arr(careerActionEventScript(step,data)?.researchPositive)])];
 if(step.type==='manufacture'){const q=data.itemSupply?.[step.item];return arr([...arr(q?.manufacture),...arr(q?.randomManufacture)].find(x=>x.id===step.recipe)?.requires);}
 // Use the same eligibility parser and exact event/script as the executor.
 if(step.type==='purchaseSpecimen'&&step.assumeAvailability===true)
  return specimenPurchase(data,step.item,step.count)?.research||[];
 if(step.type==='eventItem'&&step.assumeOutcome===true)
  return arr(itemOnlyEventIndex(data).find(x=>x.event===step.event&&x.script.script===step.script)?.script?.researchPositive);
 if(step.type==='eventResearch'||step.type==='missionResearch'){
  const sources=step.type==='eventResearch'?arr((data.eventResearchSources||data.researchEventSources)?.[step.research]).filter(x=>x.event===step.event):arr(data.missionResearchSources?.[step.research]).filter(x=>x.deployment===step.deployment);
  return arr(sources.flatMap(x=>arr(x.scripts)).find(x=>x.script===step.script)?.researchPositive);
 }
 return [];
}
export function repairPendingResearchAwards(session,rules,{remaining=[],preferred=[],offset=0,maxTrials=32,maxDepth=16,risk=()=>0}={}){
 const start=sessionActionCount(session);
 const rollback=n=>{while(sessionActionCount(session)>n)session.undo();};
 const wanted=new Set(preferred);
 const explicit=new Set(remaining.filter(a=>a?.type==='freeResearch').map(a=>a.source));
 let attempts=0,completeChoices=0;
 function visit(depth){
  const w=session.current(),t=w.pendingFree;
  if(!t)return completeChoices++>=offset;
  // Do not manufacture a second draw where the original ledger already
  // records a payout for the same source. Leave such ambiguity unresolved.
  if(depth>=maxDepth||explicit.has(t.source)||attempts>=maxTrials)return false;
  const outcomes=pendingFreeOutcomes(t,w);
  const options=outcomes.map(a=>a.id).filter(id=>id!=='STR_UNAVAILABLE'&&rules[id]);
  options.sort((a,b)=>Number(wanted.has(b))-Number(wanted.has(a))||risk(a,wanted)-risk(b,wanted));
  const n=sessionActionCount(session);
  for(const id of options){
   if(attempts>=maxTrials)break;
   rollback(n);attempts++;
   if(session.append({type:'freeResearch',source:t.source,research:id,assumeOutcome:outcomes.find(a=>a.id===id).conditional}).ok&&visit(depth+1))return true;
  }
  rollback(n);return false;
 }
 if(visit(0))return {ok:true,attempts,choice:completeChoices-1,actions:session.history().slice(start).map(x=>x.step)};
 rollback(start);return {ok:false,attempts,actions:[]};
}

export function repairJointResearchGates(order,{active,produce,exhausted=()=>false,pending=()=>false,maxPasses=3}){
 let last=null;
 for(let pass=0;pass<maxPasses;pass++){
  const missing=order.filter(id=>!active(id));
  if(!missing.length)return pending()?{ok:false,reason:'복합 선행 연구의 무료 지급 미해결'}:{ok:true,reason:null};
  for(const id of missing){
   if(active(id))continue;
   if(exhausted())return {ok:false,reason:'복합 선행 연구 탐색 한도'};
   const result=produce(id,order.filter(x=>x!==id&&!active(x)));
   if(result.kind!=='conditional-replayed')return {ok:false,reason:result.reason};
  }
  if(pending())return {ok:false,reason:'복합 선행 연구의 무료 지급 미해결'};
  const remaining=order.filter(id=>!active(id));
  if(!remaining.length)return {ok:true,reason:null};
  // Allow another pass even with the same missing set; legitimate state
  // changes may unlock a different acquisition method.
  last=remaining;
 }
 return {ok:false,reason:'복합 선행 연구 동시 활성화 미해결: '+(last||[]).join(' / ')};
}

// Source-backed inputs for original recruitment and treatment actions.
function careerActionSupplyRequirements(step,data,world){
 let rule,items={},funds=0;
 if(step.type==='recruit'){
  rule=data.profiles?.find(x=>x.id===step.profile);
  if(!rule)return null;
  if(rule.sourceType!=='event'){items=rule.acquisitionRequiredItems??{};funds=Number(rule.cost??0);}
 }else if(step.type==='transform'){
  rule=data.transformations?.find(x=>x.id===step.transform);
  if(!rule||rule.createsClone)return null;
  items=rule.requiredItems??{};funds=Number(rule.cost??0);
 }else if(step.type==='manufacture'){
  const supply=data.itemSupply?.[step.item],qty=step.count??1;
  if(!Number.isSafeInteger(qty)||qty<1||qty>1000000)return null;
  const arr=x=>Array.isArray(x)?x:[];
  const fixed=arr(supply?.manufacture).find(r=>r.id===step.recipe);
  rule=fixed||arr(supply?.randomManufacture).find(r=>r.id===step.recipe);
  if(!rule||rule.weight!==undefined&&!step.assumeOutcome)return null;
  // Match the shared executor: an ambiguous fixed coproduct recipe is
  // not a valid basis for spending material acquisition search time.
  const outputs=fixed?indexedFixedProduction(data,rule.id):{[step.item]:rule.quantity??rule.count??1};
  if(!outputs||!Object.hasOwn(outputs,step.item)||outputs[step.item]!== (rule.quantity??rule.count??1)||
     Object.values(outputs).some(n=>!Number.isSafeInteger(n)||n<1||n>1000000||!Number.isSafeInteger(n*qty)))return null;
  const materials=rule.requiredItems??{};
  if(!materials||typeof materials!=='object'||Array.isArray(materials)||Object.entries(materials).some(([id,n])=>!id||!Number.isSafeInteger(n)||n<1||n>1000000||!Number.isSafeInteger(n*qty)))return null;
  items=Object.fromEntries(Object.entries(materials).map(([id,n])=>[id,n*qty]));
  funds=Number(rule.cost??0)*qty;
 }else if(step.type==='equip'){
  const member=world?.soldiers?.find(x=>x.id===step.soldier);
  const armor=data.armorCatalog?.find(x=>x.id===step.armor);
  if(!member?.state||!armor||!Array.isArray(armor.soldierTypes)||!armor.soldierTypes.includes(member.state.soldierType))return null;
  if(member.state.armorId===armor.id||!armor.storeItem||armor.storeItem==='STR_NONE')return null;
  // Only the actual stored armor item is acquired. Do not add inferred
  // research or change the soldier's body/equipment before the original step.
  items={[armor.storeItem]:1};rule={};
 }else return null;
 const functions=rule.requiresBaseFunc??[];
 if(!Array.isArray(functions)||functions.some(id=>typeof id!=='string'||!id)||!Number.isSafeInteger(funds)||funds<0||
    typeof items!=='object'||!items||Array.isArray(items)||Object.entries(items).some(([id,n])=>!id||!Number.isSafeInteger(n)||n<1||n>1000000))return null;
 return {items,functions:[...new Set(functions)],funds};
}
function missingCareerActionSupplies(requirements,w){
 if(!requirements)return null;
 const items=Object.fromEntries(Object.entries(requirements.items).filter(([id,n])=>Number(w.items?.[id]||0)<n));
 const functions=requirements.functions.filter(id=>!w.baseFunctions.has(id));
 const funds=Math.max(0,requirements.funds-Number(w.funds||0));
 return {items,functions,funds,needed:Object.keys(items).length>0||functions.length>0||funds>0};
}

export function repairMissingResearchGates(actions,data,{contextual=true,maxAttempts=1800,maxVisits=5000,maxGateOrders=8,choiceOffsets={}}={}){
 const session=newForwardSession(data,{contextual}),rules=data.researchRules,reverse=researchMethodIndex(rules);
 const arr=x=>Array.isArray(x)?x:[],changes=[],gateDecisions=[],history=()=>session.chronologicalHistory?.()||session.history();
 const movedLater=new Map(),originalResearch=new Map(),originalToCurrent=new Map(),movedAwards=new Set();
 // Record only committed original actions. Inserted steps cannot become
 // the source of an original receipt unless they relocate its exact source.
 function appendOriginal(i,step){
  let actual=step;
  if(step.type==='collectItemReward'){
   const source=step.sourceIndex,index=originalToCurrent.get(source);
   if(!Number.isSafeInteger(source)||source<0||source>=i||index===undefined||actions[source]?.type==='collectItemReward')return {ok:false,reason:'원본 보상 출처 행동 미확보'};
   actual=index===source?step:{...step,sourceIndex:index};
  }
  return session.append(actual);
 }
 for(const [i,a] of actions.entries())if(a.type==="research"||a.type==="repeatResearch"){if(!originalResearch.has(a.id))originalResearch.set(a.id,[]);originalResearch.get(a.id).push(i);}
 const futureMatch=(action,i)=>{
  if(!plainMovableResearch(action,rules))return null;
  const positions=originalResearch.get(action.id)||[];
  if(positions.length!==1||positions[0]<=i||movedLater.has(positions[0]))return null;
  const j=positions[0];
  if(!plainMovableResearch(actions[j],rules)||actions.slice(i+1,j).some(a=>a.type==="campaignContext"))return null;
  return j;
 };
 const active=id=>session.current().researched.has(id)&&!session.current().disabled.has(id);
 let attempts=0,visits=0,processed=0;
 const rollback=n=>{while(sessionActionCount(session)>n)session.undo();};
 // A gate insertion can expose a payout window which did not exist in
 // the first replay. Move the exact recorded award here, rather than
 // treating it as missing or generating a replacement draw.
 function moveRecordedAward(i){
  const pending=session.current().pendingFree;
  if(!pending||attempts>=maxAttempts||i>=actions.length)return false;
  const last=sessionActionCount(session)-1;
  const originalSource=[...originalToCurrent].find(([,at])=>at===last)?.[0];
  if(originalSource===undefined)return false;
  const source=actions[originalSource];
  const topic=['research','repeatResearch'].includes(source?.type)?source.id:
   ['eventResearch','missionResearch','freeResearch'].includes(source?.type)?source.research:null;
  if(topic!==pending.source)return false;
  const candidates=[];
  for(let j=i;j<actions.length;j++){
   if(movedAwards.has(j))continue;
   const a=actions[j];
   if(a.type==='campaignContext'||(['research','repeatResearch'].includes(a.type)&&a.id===pending.source)||
      (['eventResearch','missionResearch','freeResearch'].includes(a.type)&&a.research===pending.source&&a.source!==pending.source))break;
   if(a.type==='freeResearch'&&a.source===pending.source)candidates.push(j);
  }
  // The current action has already failed. Never substitute a different
  // recorded outcome, cross a second source run, or guess among duplicates.
  if(candidates.length!==1||candidates[0]===i)return false;
  const from=candidates[0],award=actions[from];
  if(!pendingFreeOutcomes(pending,session.current()).some(x=>x.id===award.research))return false;
  attempts++;
  if(!appendOriginal(from,award).ok)return false;
  movedAwards.add(from);originalToCurrent.set(from,sessionActionCount(session)-1);
  changes.push({kind:'moved',id:award.research,from,before:i,reason:'recorded-free-award-window'});
  return true;
 }
 function fillMissingAwards(i){
  if(!session.current().pendingFree)return true;
  if(moveRecordedAward(i))return true;
  const key='free:'+i,remaining=actions.slice(i).filter((_,j)=>!movedAwards.has(i+j));
  const preferred=[...new Set(remaining.slice(0,25).flatMap(a=>careerStepResearchGates(a,data)))];
  // Indirect prerequisites are ranking hints, never mandatory additions.
  const protectedTopics=researchLookaheadTopics(data,preferred,[],{maxNodes:96,reverse});
  const result=repairPendingResearchAwards(session,rules,{remaining,preferred,offset:choiceOffsets[key]||0,maxTrials:Math.min(32,Math.max(0,maxAttempts-attempts)),risk:id=>researchClosureRisk(rules,id,protectedTopics)});
  attempts+=result.attempts;
  if(!result.ok)return false;
  gateDecisions.push({index:key,choice:result.choice});
  for(const action of result.actions)changes.push({kind:'inserted',id:action.research,before:i,action,reason:'missing-free-award'});
  return true;
 }
 function output(reason=null,originalReason=null){
  return {kind:reason?"unresolved":"conditional-replayed",history:history(),failedAt:reason?processed+1:null,
   reason,originalReason,originalProcessed:processed,repairChanges:changes,gateDecisions,repairActions:session.history().map(x=>x.step),scope:"repaired-ledger",
   actualGameCertified:false,finalAdmission:false};
 }
 function needsLabSupplies(step){
  if(!['research','repeatResearch'].includes(step.type))return false;
  const r=rules[step.id],w=session.current();
  return !!r&&((r.needItem&&Number(w.items[r.neededItem||step.id]||0)<1)||arr(r.requiresBaseFunc).some(id=>!w.baseFunctions.has(id)));
 }
 function alternatives(step){
  let groups=[],target=null;
  if(step.type==="research"){
   target=step.id;const r=rules[target];
   if(!r||!(r.cost>0)||arr(r.requires).length||active(target))return [];
   groups=[arr(r.dependencies),...(reverse.get(target)||[]).filter(x=>x.kind==="unlock").map(x=>[x.source])];
   if(session.current().disabled.has(target)){
    const recovery=(reverse.get(target)||[]).filter(x=>x.kind==="reenable"&&!active(x.source));
    groups=groups.flatMap(g=>recovery.map(x=>[x.source,...g]));
   }
  }else if(step.type==="repeatResearch"){
   // A recorded repeat is not a movable ordinary lab discovery. Restore
   // its original source through the same forward acquisition engine,
   // then replay the exact repeat action and its remaining payout window.
   const source=rules[step.id];
   if(step.assumeAvailability!==true||!source||!(source.cost>0)||source.repeatable||arr(source.requires).length)return [];
   if(!active(step.id)){
    groups=[[step.id]];
   }else{
    // The repeat executor still checks lab eligibility and available
    // protected awards. Establish missing gates, never invent a draw.
    groups=[arr(source.dependencies),...(reverse.get(step.id)||[]).filter(x=>x.kind==="unlock").map(x=>[x.source])];
    for(const [guard,awards] of Object.entries(source.getOneFreeProtected||{})){
     if(!active(guard)&&arr(awards).some(id=>rules[id]&&!active(id)))groups.push([guard]);
    }
    for(const id of arr(source.unlocks)){
     if(rules[id]&&!active(id)&&arr(rules[id].requires).length)groups.push(arr(rules[id].requires));
    }
   }
  }else if(['transform','recruit','manufacture','purchaseSpecimen','eventItem','eventResearch','missionResearch'].includes(step.type)){
   groups=[careerStepResearchGates(step,data)];
  }
  const uniq=new Map();
  // Ordinary lab alternatives retain gates that are already active: later
  // completions may close them. Reenable/repeat triggers remain sequential.
  const simultaneous=step.type==='research'&&!session.current().disabled.has(target);
  for(const group of groups){
   const gates=[...new Set(group)],missing=gates.filter(x=>!active(x));
   if(!missing.length)continue;
   const candidate=simultaneous?gates:missing;
   if(candidate.every(x=>rules[x]&&x!=="STR_UNAVAILABLE"&&x!==target))uniq.set(JSON.stringify(candidate),candidate);
  }
  // A lab action with no missing research gates may still lack its specimen
  // or base function. An empty alternative means prepare supplies and retry,
  // not fabricate research completion. The original executor remains final.
  const event=careerEventPreparation(careerActionEventScript(step,data),session.current());
  if(needsLabSupplies(step)||missingCareerActionSupplies(careerActionSupplyRequirements(step,data,session.current()),session.current())?.needed||event?.possible&&event.needed)uniq.set('[]',[]);
  return [...uniq.values()].sort((a,b)=>a.filter(x=>!active(x)).length-b.filter(x=>!active(x)).length||a.length-b.length).slice(0,8);
 }
 for(const [i,step] of actions.entries()){
  if(movedAwards.has(i)){processed++;continue;}
  if(movedLater.has(i)){
   if(session.current().pendingFree||!active(step.id))return output("앞으로 이동한 연구가 원래 시점에서 비활성 또는 지급 대기: "+step.id);
   processed++;continue;
  }
  let direct=appendOriginal(i,step);
  if(direct.ok){originalToCurrent.set(i,sessionActionCount(session)-1);processed++;continue;}
  // A recorded payout may itself expose another mandatory award. Retry
  // the unchanged current action after each committed payout.
  for(let chain=0;session.current().pendingFree&&chain<16;chain++){
   const before=sessionActionCount(session);
   if(!fillMissingAwards(i)||sessionActionCount(session)<=before)return output(direct.reason,direct.reason);
   direct=appendOriginal(i,step);
   if(direct.ok)break;
  }
  if(direct.ok){originalToCurrent.set(i,sessionActionCount(session)-1);processed++;continue;}
  if(session.current().pendingFree||attempts>=maxAttempts||visits>=maxVisits)return output(direct.reason,direct.reason);
  const groups=alternatives(step),n=sessionActionCount(session);let repaired=false,last=direct.reason,localChoices=0;
  const future=[...new Set(actions.slice(i+1,i+25).flatMap(a=>careerStepResearchGates(a,data)))].filter(id=>rules[id]).slice(0,96);
  // Gate-order retries alone cannot replace a locally valid acquisition
  // method or free-award choice that closes a later original action.
  const localWitnesses=new Set();
  for(const group of groups){
   for(const order of researchOrderVariants(group,maxGateOrders)){
    if(attempts>=maxAttempts||visits>=maxVisits)break;
    const methodQueue=[new Map()],methodSeen=new Set(['[]']);
    // Try the established order first, then up to two distinct acquisition
    // variants from exactly the same prefix and the same shared budget.
    for(let trial=0;trial<3&&methodQueue.length;trial++){
    if(attempts>=maxAttempts||visits>=maxVisits)break;
    const bias=methodQueue.shift(),points=[];let call=0;
    rollback(n);let ok=true;
    const produce=(id,priorityGoals)=>{
     const result=produceLogicalResearchRoute(id,data,{preferOpen:[...new Set([...future,...order.filter(x=>x!==id)])],priorityGoals,newSession:()=>session,retainChoicePoints:true,initialChoiceBias:bias,choiceScope:JSON.stringify(['career-gate',i,id,call++]),maxAttempts:Math.min(700,maxAttempts-attempts),maxVisits:Math.min(2400,maxVisits-visits)});
     attempts+=result.attempts||0;visits+=result.visits||0;
     points.push(...(result.choicePoints||[]));
     return result;
    };
    const exhausted=()=>attempts>=maxAttempts||visits>=maxVisits;
    const labJoint=step.type==='research'&&!session.current().disabled.has(step.id);
    const joint=labJoint||['transform','recruit','manufacture','purchaseSpecimen','eventItem','eventResearch','missionResearch'].includes(step.type);
    if(joint){
     // Lab dependencies and direct unlock alternatives are OR, not AND.
     // Lifecycle actions still require the complete set of declared gates.
     const gates=labJoint?order:[...new Set([...order,...careerStepResearchGates(step,data)])];
     const result=repairJointResearchGates(gates,{active,produce,exhausted,pending:()=>!!session.current().pendingFree});
     ok=result.ok;if(!ok)last=result.reason;
    }else for(const id of order){
     if(active(id))continue;
     if(exhausted()){ok=false;break;}
     const result=produce(id,order.filter(x=>x!==id&&!active(x)));
     if(result.kind!=="conditional-replayed"){last=result.reason;ok=false;break;}
    }
    // Stock and research gates must hold together in the original campaign.
    // Use the existing milestone acquisition engine, not a new material model.
    const careerSupply=careerActionSupplyRequirements(step,data,session.current());
    const eventScript=careerActionEventScript(step,data);
    const simultaneousGates=labJoint?order:careerSupply||eventScript?careerStepResearchGates(step,data):null;
    for(let pass=0;ok&&!session.current().pendingFree&&pass<3;pass++){
     const event=careerEventPreparation(eventScript,session.current());
     if(event&&!event.possible){ok=false;last='원본 이벤트 발생 기간 종료 또는 일회성 이벤트 중복: '+eventScript.eventId;break;}
     if(event?.missing.length){
      if(exhausted()){ok=false;last='선행 이벤트 탐색 한도';break;}
      // Execute actual indexed occurrence actions, never inject flags or
      // recruit another soldier as a substitute for the original birth.
      const result=produceLogicalResearchRoute(null,data,{eventGoals:event.missing,preferOpen:[...new Set([...future,...(simultaneousGates||[])])],newSession:()=>session,retainChoicePoints:true,initialChoiceBias:bias,choiceScope:JSON.stringify(['career-event-earlier',i,pass]),maxAttempts:Math.min(700,maxAttempts-attempts),maxVisits:Math.min(2400,maxVisits-visits)});
      attempts+=result.attempts||0;visits+=result.visits||0;points.push(...(result.choicePoints||[]));
      if(result.kind!=='conditional-replayed'){ok=false;last=result.reason;break;}
     }
     // Resolve actual event inventory triggers through the shared stock producer.
     for(const item of event?.items||[]){
      if(Number(session.current().items?.[item]||0)+Number(session.current().otherItems?.[item]||0)>0)continue;
      if(exhausted()){ok=false;last='이벤트 필수 아이템 탐색 한도';break;}
      const result=produceLogicalStockRoute(item,1,data,{preferMapLootEvidence:true,preferOpen:[...new Set([...future,...(simultaneousGates||[])])],avoidActive:arr(eventScript.researchNegative),newSession:()=>session,retainChoicePoints:true,initialChoiceBias:bias,choiceScope:JSON.stringify(['career-event-stock',i,pass,item]),maxAttempts:Math.min(700,maxAttempts-attempts),maxVisits:Math.min(2400,maxVisits-visits)});
      attempts+=result.attempts||0;visits+=result.visits||0;points.push(...(result.choicePoints||[]));
      if(result.kind!=='conditional-replayed'){ok=false;last=result.reason;break;}
     }
     if(!ok||session.current().pendingFree)break;
     const missing=missingCareerActionSupplies(careerSupply,session.current());
     if(missing?.needed){
      for(const [item,count] of Object.entries(missing.items)){
       if(Number(session.current().items[item]||0)>=count)continue;
       if(exhausted()){ok=false;last='육성 재료 확보 탐색 한도';break;}
       const result=produceLogicalStockRoute(item,count,data,{preferMapLootEvidence:true,preferOpen:[...new Set([...future,...(simultaneousGates||[])])],newSession:()=>session,retainChoicePoints:true,initialChoiceBias:bias,choiceScope:JSON.stringify(['career-stock',i,pass,item]),maxAttempts:Math.min(700,maxAttempts-attempts),maxVisits:Math.min(2400,maxVisits-visits)});
       attempts+=result.attempts||0;visits+=result.visits||0;points.push(...(result.choicePoints||[]));
       if(result.kind!=='conditional-replayed'){ok=false;last=result.reason;break;}
      }
      if(!ok||session.current().pendingFree)break;
      const remaining=missingCareerActionSupplies(careerSupply,session.current());
      if(remaining.functions.length||remaining.funds){
       if(exhausted()){ok=false;last='육성 기지 기능·자금 확보 한도';break;}
       attempts++;
       // Explicit conditional inputs, not acquired items or completed research.
       const result=session.append({type:'externalInputs',items:{},functions:remaining.functions,funds:remaining.funds,assumption:true,reason:'원본 행동의 필요 기지 기능 및 자금 확보 가정: '+(step.profile||step.transform||step.recipe||step.armor)});
       if(!result.ok){ok=false;last=result.reason;break;}
      }
     }
     if(needsLabSupplies(step)){
      if(exhausted()){ok=false;last='연구 표본 확보 탐색 한도';break;}
      const result=produceLogicalResearchRoute(step.id,data,{labSupplyGoal:step.id,preferOpen:[...new Set([...future,...order])],newSession:()=>session,retainChoicePoints:true,initialChoiceBias:bias,choiceScope:JSON.stringify(['career-lab-supply',i,pass]),maxAttempts:Math.min(700,maxAttempts-attempts),maxVisits:Math.min(2400,maxVisits-visits)});
      attempts+=result.attempts||0;visits+=result.visits||0;
      points.push(...(result.choicePoints||[]));
      ok=result.kind==='conditional-replayed';if(!ok){last=result.reason;break;}
     }
     // Ordinary lab alternatives and explicit lifecycle requirements must
     // remain active together. Repeat/reenable triggers retain their rules.
     if(simultaneousGates?.some(id=>!active(id))){
      const result=repairJointResearchGates(simultaneousGates,{active,produce,exhausted,pending:()=>!!session.current().pendingFree});
      ok=result.ok;if(!ok){last=result.reason;break;}
     }
     if(eventScript){
      // Close forbidden research only by replaying a legal closing discovery.
      const blocked=arr(eventScript.researchNegative);
      if(blocked.some(active)){
       const closed=repairForbiddenMilestone(session,rules,{required:simultaneousGates||[],blocked,exhausted,produce:id=>{
        const result=produceLogicalResearchRoute(id,data,{preferOpen:[...new Set([...future,...(simultaneousGates||[])])],avoidActive:blocked,newSession:()=>session,retainChoicePoints:true,initialChoiceBias:bias,choiceScope:JSON.stringify(['career-event-close',i,pass,id]),maxAttempts:Math.min(700,maxAttempts-attempts),maxVisits:Math.min(2400,maxVisits-visits)});
        attempts+=result.attempts||0;visits+=result.visits||0;return result;
       }});
       for(const x of closed.accepted)points.push(...x.choicePoints);
       if(!closed.ok){ok=false;last='이벤트 금지 연구 폐쇄 미해결: '+closed.conflicts.join(' / ');break;}
      }
      const event=careerEventPreparation(eventScript,session.current());
      if(!event.possible){ok=false;last='원본 이벤트 발생 기간 종료 또는 일회성 이벤트 중복: '+eventScript.eventId;break;}
      if(!event.missing.length&&event.month>session.current().month){
       if(exhausted()){ok=false;last='원본 이벤트 월 경과 탐색 한도';break;}
       attempts++;
       const advanced=session.append({type:'advanceMonth',month:event.month,assumeContinuity:true});
       if(!advanced.ok){ok=false;last=advanced.reason;break;}
      }
     }
     const readyEvent=careerEventPreparation(eventScript,session.current());
     if(!needsLabSupplies(step)&&!missingCareerActionSupplies(careerSupply,session.current())?.needed&&(!simultaneousGates||simultaneousGates.every(active))&&(!readyEvent||readyEvent.possible&&!readyEvent.needed))break;
     if(pass===2){ok=false;last='원본 행동의 재료·기지 기능·선행 연구·이벤트 동시 확보 미해결';}
    }
    // Biases are preferences, not asserted state changes. The actual
    // producer, original action retry and full ledger replay still decide.
    for(const alternative of stageChoiceVariants(points,2)){
     const next=new Map([...bias,...alternative]),key=JSON.stringify([...next].sort(([a],[b])=>a.localeCompare(b,'en')));
     if(!methodSeen.has(key)&&methodQueue.length<2){methodSeen.add(key);methodQueue.push(next);}
    }
    if(!ok||session.current().pendingFree)continue;
    // The original action, not a stale list of prerequisite flags, is the
    // authority. A reenabler may have fired and subsequently become inactive.
    const inserted=session.history().slice(n).map(x=>x.step);
    if(!inserted.length)continue;
    const retry=appendOriginal(i,step);
    if(!retry.ok){last=retry.reason;continue;}
    // The complete forward replay and original-action admission still
    // decide whether a repaired repeat and its recorded payout can ship.
    const signature=JSON.stringify(inserted);
    if(localWitnesses.has(signature))continue;
    localWitnesses.add(signature);
    const choice=localChoices++;
    if(choice<(choiceOffsets[i]||0))continue;
    gateDecisions.push({index:i,choice});
    for(const [offset,action] of inserted.entries()){
     const from=futureMatch(action,i);
     if(from!==null){movedLater.set(from,i);originalToCurrent.set(from,n+offset);changes.push({kind:"moved",id:action.id,from,before:i,action});}
     else changes.push({kind:"inserted",id:action.id||action.research||action.type,before:i,action});
    }
    originalToCurrent.set(i,sessionActionCount(session)-1);
    repaired=true;break;
    }
    if(repaired)break;
   }
   if(repaired)break;
  }
  if(!repaired){rollback(n);return output("선행 연구 보충 후에도 원본 행동 미해결: "+last,direct.reason);}
  processed++;
 }
 for(let chain=0;session.current().pendingFree&&chain<16;chain++){
  const before=sessionActionCount(session);
  if(!fillMissingAwards(actions.length)||sessionActionCount(session)<=before)break;
 }
 if(session.current().pendingFree)return output("마지막 무료 연구 지급 미해결: "+session.current().pendingFree.source);
 const result=output();
 const replay=replayLogicalResearchRoute(result.repairActions,data,{contextual});
 return replay.kind==="conditional-replayed"?{...result,history:replay.history,activeResearch:replay.activeResearch,careerProjection:replay.careerProjection}:{...result,kind:"unresolved",history:replay.history,activeResearch:replay.activeResearch,careerProjection:null,failedAt:replay.failedAt,reason:replay.reason};
}

// Preserve the exact reward source occurrence through a permutation.
export function reindexCareerReceiptActions(sequence){
 const positions=new Map();
 for(const [i,row] of sequence.entries()){
  if(!Number.isSafeInteger(row.index)||positions.has(row.index))return null;
  positions.set(row.index,i);
 }
 const result=[];
 for(const [i,row] of sequence.entries()){
  const a=row.action;
  if(a?.type!=='collectItemReward'){result.push(a);continue;}
  if(!Number.isSafeInteger(a.sourceIndex)||a.sourceIndex<0||a.sourceIndex>=row.index)return null;
  const index=positions.get(a.sourceIndex);
  if(index===undefined||index>=i||sequence[index].action?.type==='collectItemReward')return null;
  result.push(index===a.sourceIndex?a:{...a,sourceIndex:index});
 }
 return result;
}

// Move an existing deterministic lab action before its first unmet gate.
// Never cross a campaign-context boundary, move a draw or delete an action.
// Accept only a complete replay, not a sorted dependency list.
export function repairDeferredResearch(actions,data,{contextual=true,maxTrials=32,maxMoves=8,returnProgress=false,acceptRepair=()=>true}={}){
 if(!Array.isArray(actions))return null;
 const rules=data.researchRules||{},arr=x=>Array.isArray(x)?x:[];
 const safe=a=>plainMovableResearch(a,rules);
 const reverse=researchMethodIndex(rules);
 let sequence=actions.map((action,index)=>({action,index})),changes=[],trials=0;
 let result=replayLogicalResearchRoute(actions,data,{contextual});const initialAt=result.failedAt||0;
 for(let move=0;move<maxMoves&&result.kind!=='conditional-replayed';move++){
  const at=result.failedAt-1,step=sequence[at]?.action;
  if(!step||at<0)break;
  // Same action-to-gate mapping as missing-gate repair.
  const gates=step.type==='research'?arr(rules[step.id]?.dependencies):
    careerStepResearchGates(step,data).filter(id=>step.type!=='repeatResearch'||id!==step.id);
  if(!gates.length)break;
  const targets=new Set(),visit=id=>{if(targets.has(id)||targets.size>=128)return;targets.add(id);for(const dep of arr(rules[id]?.dependencies))visit(dep);for(const m of reverse.get(id)||[])if(m.kind==='unlock'||m.kind==='reenable')visit(m.source);};for(const id of gates)visit(id);
  let best=null;
  for(let j=at+1;j<sequence.length&&trials<maxTrials;j++){
   const candidate=sequence[j];if(candidate.action.type==='campaignContext')break;
   if(!safe(candidate.action)||!targets.has(candidate.action.id))continue;
   if(sequence.slice(0,j).some(x=>x.action.type==='research'&&x.action.id===candidate.action.id))continue;
   const next=sequence.slice();next.splice(j,1);next.splice(at,0,candidate);trials++;
   const steps=reindexCareerReceiptActions(next);if(!steps)continue;
   const replay=replayLogicalResearchRoute(steps,data,{contextual});
   if(replay.kind==='conditional-replayed'){
    const repaired={...replay,scope:'repaired-ledger',repairChanges:[...changes,{kind:'moved',id:candidate.action.id,from:candidate.index,before:sequence[at].index}],repairActions:steps,originalPositions:next.map(x=>x.index)};
    if(acceptRepair(repaired))return repaired;
    continue;
   }
   // A move may unlock another unmet gate at the same original action.
   // Require the moved action itself to have succeeded.
   if(replay.failedAt>at+1&&(!best||replay.failedAt>best.replay.failedAt))best={next,replay,candidate};
  }
  if(!best)break;
  changes.push({kind:'moved',id:best.candidate.action.id,from:best.candidate.index,before:sequence[at].index});
  sequence=best.next;result=best.replay;
 }
 if(returnProgress&&changes.length&&(result.failedAt||0)>initialAt)return {...result,scope:'repaired-ledger',repairChanges:changes,repairActions:reindexCareerReceiptActions(sequence),originalPositions:sequence.map(x=>x.index)};
 return null;
}

// Move a recorded free award into its pending window without inventing a
// draw, deleting an action, or changing the recorded outcome. Only move a
// unique matching payout before the next occurrence of the same source.
export function repairDeferredFreeAwards(actions,data,{contextual=true,maxMoves=12,returnProgress=false}={}){
 if(!Array.isArray(actions)||!actions.length)return null;
 const seq=actions.map((action,index)=>({action,index})),changes=[];
 let result=replayLogicalResearchRoute(actions,data,{contextual});
 const initialAt=result.failedAt||0;
 for(let move=0;move<maxMoves&&result.kind!=='conditional-replayed';move++){
  const at=result.failedAt-1;
  if(at<1||at>=seq.length||result.history?.length!==at)break;
  // Rebuild the exact accepted prefix to read its pending payout state.
  const session=newForwardSession(data,{contextual});
  let ok=true;
  const currentSteps=reindexCareerReceiptActions(seq);if(!currentSteps)break;
  for(let i=0;i<at;i++)if(!session.append(currentSteps[i]).ok){ok=false;break;}
  const pending=ok?session.current().pendingFree:null;
  if(!pending)break;
  const matches=[];
  for(let j=at+1;j<seq.length;j++){
   const a=seq[j].action;
   if(a.type==='campaignContext'||(['research','repeatResearch'].includes(a.type)&&a.id===pending.source)||
      (['eventResearch','missionResearch','freeResearch'].includes(a.type)&&a.research===pending.source))break;
   if(a.type==='freeResearch'&&a.source===pending.source)matches.push(j);
  }
  if(matches.length!==1)break;
  const from=matches[0],candidate=seq[from],a=candidate.action;
  if(!session.append(a).ok)break;
  const next=seq.slice();next.splice(from,1);next.splice(at,0,candidate);
  const steps=reindexCareerReceiptActions(next);if(!steps)break;
  const replay=replayLogicalResearchRoute(steps,data,{contextual});
  if(replay.kind!=='conditional-replayed'&&!(replay.failedAt>at+1))break;
  changes.push({kind:'moved',id:a.research,from:candidate.index,before:seq[at].index,reason:'recorded-free-award-window'});
  seq.splice(0,seq.length,...next);result=replay;
 }
 if(!changes.length||result.kind!=='conditional-replayed'&&(!returnProgress||result.failedAt<=initialAt))return null;
 return {...result,scope:'repaired-ledger',repairChanges:changes,repairActions:reindexCareerReceiptActions(seq),originalPositions:seq.map(x=>x.index)};
}

// Recover the research window that actually closed in the replay, including
// closures caused by automatic research. Do not infer a closure from an edge
// alone. Never reorder recruits, transformations, events or random grants.
export function repairClosedResearchWindow(actions,data,{contextual=true,initialReplay=null,replay=replayLogicalResearchRoute,maxTrials=32,maxMoves=4,beamWidth=4,returnProgress=false,acceptRepair=()=>true}={}){
 if(!Array.isArray(actions)||!actions.length)return null;
 const rules=data.researchRules||{},arr=x=>Array.isArray(x)?x:[];
 const reverse=researchMethodIndex(rules);
 const initial=initialReplay||replay(actions,data,{contextual});
 if(initial.kind==='conditional-replayed')return null;
 const isPlainLab=a=>{
  const r=rules[a?.id];
  return a?.type==='research'&&typeof a.id==='string'&&Object.keys(a).every(k=>k==='type'||k==='id')&&r&&r.cost>0&&!r.repeatable&&!arr(r.requires).length&&!arr(r.getOneFree).length&&!Object.values(r.getOneFreeProtected||{}).some(v=>arr(v).length)&&!r.lookup;
 };
 // Do not move the closing action away from its own free/lookup/repeat
 // block. Automatic closures without a draw remain subject to full replay.
 const mayMove=(seq,from,to)=>isPlainLab(seq[from]?.action)&&
  !seq.slice(Math.min(from,to),Math.max(from,to)+1).some(x=>x.action.type==='campaignContext')&&
  !seq.slice(from+1,from+2).some(x=>x.action.type==='freeResearch'&&x.action.source===seq[from].action.id)&&
  seq.filter(x=>['research','repeatResearch'].includes(x.action.type)&&x.action.id===seq[from].action.id).length===1;
 function goals(step){
  const found=new Set();
  // Both the awarded topic and actual script gates can be closed.
  const roots=[...careerStepResearchGates(step,data),
   ...(['freeResearch','eventResearch','missionResearch'].includes(step.type)?[step.research]:[])];
  function walk(id){if(typeof id!=='string'||found.has(id)||found.size>=128)return;found.add(id);for(const x of arr(rules[id]?.dependencies))walk(x);for(const x of reverse.get(id)||[])if(x.kind==='unlock')walk(x.source);}
  for(const id of roots)walk(id);return found;
 }
 const sequence=actions.map((action,index)=>({action,index}));
 const seen=new Set([sequence.map(x=>x.index).join(',')]);let trials=0;
 let beam=[{sequence,result:initial,changes:[]}],best=null;
 for(let depth=0;depth<maxMoves&&beam.length&&trials<maxTrials;depth++){
  const nextBeam=[];
  for(const state of beam){
   const seq=state.sequence,at=state.result.failedAt-1,step=seq[at]?.action;
   if(!step||at<1||state.result.history?.length!==at)continue;
   const target=goals(step),closedAt=new Map();
   for(const [i,row] of state.result.history.entries()){
    const t=row.trace||{};
    for(const id of [...arr(t.closed),...arr(t.removed)])closedAt.set(id,i);
    for(const id of [...arr(t.reopened),...arr(t.added)])if(!arr(t.closed).includes(id)&&!arr(t.removed).includes(id))closedAt.delete(id);
   }
   const cuts=[...new Set([...target].filter(id=>closedAt.has(id)).map(id=>closedAt.get(id)))].sort((a,b)=>b-a);
   const moves=[];
   for(const cut of cuts){
    // Complete the failed ordinary lab research while the gate is open.
    if(plainMovableResearch(step,rules)&&mayMove(seq,at,cut))moves.push([at,cut,cut,'before-closure']);
    // Alternatively postpone the closing research until after the blocked
    // action. All other original actions keep their relative order.
    if(mayMove(seq,cut,at))moves.push([cut,at,at,'delay-closure']);
   }
   for(const [from,to,cut,why] of moves){
    if(trials>=maxTrials)break;
    const candidate=seq.slice(),[moved]=candidate.splice(from,1);candidate.splice(to,0,moved);
    const key=candidate.map(x=>x.index).join(',');if(seen.has(key))continue;seen.add(key);trials++;
    const steps=reindexCareerReceiptActions(candidate);if(!steps)continue;
    const result=replay(steps,data,{contextual});
    const changes=[...state.changes,{kind:'moved',id:moved.action.id,from:moved.index,before:candidate[to+1]?.index??actions.length,closureAt:seq[cut]?.index,reason:why}];
    if(result.kind==='conditional-replayed'){
     const repaired={...result,repairActions:steps,repairChanges:changes,scope:'repaired-ledger',originalPositions:candidate.map(x=>x.index)};
     if(acceptRepair(repaired))return repaired;
     continue;
    }
    // Keep bounded alternative branches, including equal-length prefixes
    // when two independent closures must be postponed together.
    if(result.failedAt>=at&&result.history?.length>=at-1){
     const trial={sequence:candidate,result,changes};nextBeam.push(trial);
     if((result.failedAt||0)>(initial.failedAt||0)&&(!best||result.failedAt>best.result.failedAt))best=trial;
    }
   }
  }
  nextBeam.sort((a,b)=>(b.result.failedAt||0)-(a.result.failedAt||0)||a.changes.length-b.changes.length);
  beam=nextBeam.slice(0,beamWidth);
 }
 if(returnProgress&&best)return {...best.result,scope:'repaired-ledger',repairChanges:best.changes,repairActions:reindexCareerReceiptActions(best.sequence),originalPositions:best.sequence.map(x=>x.index)};
 return null;
}

// Revisit earlier locally valid gate choices if a later irreversible
// research action fails. All candidates start from the original campaign.
export function repairCareerGateAlternatives(actions,data,{contextual=true,first=null,maxRetries=3,acceptRepair=()=>true,extended=false}={}){
 // The cloud producer may deepen a previously failed search. The same
 // forward engine, original actions and admission predicate remain mandatory.
 const search=extended?{maxAttempts:2700,maxVisits:7500,maxGateOrders:20}:{};
 const retrySearch=extended?{maxAttempts:1500,maxVisits:4000,maxGateOrders:20}:{maxAttempts:900,maxVisits:2500};
 const initial=first||repairMissingResearchGates(actions,data,{contextual,...search});
 const accepted=r=>r.kind==='conditional-replayed'&&acceptRepair(r);
 if(accepted(initial))return initial;
 // A successful simulation can still violate the original career ledger.
 // Its gate decisions remain useful for searching other valid alternatives.
 let best=initial.kind==='conditional-replayed'?{...initial,kind:'unresolved',careerProjection:null,reason:'재생된 경로가 원본 승인 조건과 불일치'}:initial;
 const queue=[],seen=new Set(['{}']),queueLimit=extended?24:12;
 function enqueue(result,plan){
  for(const d of [...(result.gateDecisions||[])].reverse()){
   const next={...plan,[d.index]:d.choice+1},key=JSON.stringify(next);
   if(!seen.has(key)){seen.add(key);queue.push(next);}
   if(queue.length>=queueLimit)break;
  }
 }
 enqueue(initial,{});
 for(let i=0;i<maxRetries&&queue.length;i++){
  const plan=queue.shift();
  const candidate=repairMissingResearchGates(actions,data,{contextual,choiceOffsets:plan,...retrySearch});
  if(accepted(candidate))return {...candidate,gateAlternativeRetry:true};
  if(candidate.kind!=='conditional-replayed'&&(candidate.failedAt||0)>(best.failedAt||0))best=candidate;
  enqueue(candidate,plan);
 }
 return best;
}

// Compose full permutations in original-ledger coordinates, including receipt references.
export function composeCareerReorder(original,first,next){
 const n=original.length,a=first?.originalPositions,b=next?.originalPositions;
 const valid=p=>Array.isArray(p)&&p.length===n&&new Set(p).size===n&&p.every(i=>Number.isInteger(i)&&i>=0&&i<n);
 if(!valid(a)||!valid(b)||!Array.isArray(first.repairActions)||!Array.isArray(next.repairActions))return null;
 const initial=reindexCareerReceiptActions(a.map(index=>({index,action:original[index]})));
 if(!initial||JSON.stringify(initial)!==JSON.stringify(first.repairActions))return null;
 const positions=b.map(i=>a[i]),steps=reindexCareerReceiptActions(positions.map(index=>({index,action:original[index]})));
 if(!steps||JSON.stringify(steps)!==JSON.stringify(next.repairActions))return null;
 if(!Array.isArray(first.repairChanges)||!Array.isArray(next.repairChanges))return null;
 const extra=[];
 for(const change of next.repairChanges){
  if(change.kind!=='moved')return null;
  const remapped={...change};
  for(const k of ['from','before','closureAt']){
   if(change[k]===undefined)continue;
   if(!Number.isInteger(change[k])||change[k]<0||change[k]>n||(change[k]===n&&k!=='before'))return null;
   remapped[k]=change[k]===n?n:a[change[k]];
  }
  extra.push(remapped);
 }
 return {...next,repairActions:steps,originalPositions:positions,repairChanges:[...first.repairChanges,...extra],scope:'repaired-ledger',combinedRepair:true,actualGameCertified:false,finalAdmission:false};
}

export function repairLogicalResearchRoute(actions,data,{contextual=true,acceptRepair=()=>true,extended=false}={}){
 const original=replayLogicalResearchRoute(actions,data,{contextual});
 if(!Array.isArray(actions))return original;
 let partial=original,rejected=0;
 const accepts=result=>{
  if(result?.kind!=='conditional-replayed')return false;
  if(acceptRepair(result))return true;
  rejected++;return false;
 };
 if(accepts(original))return original;
 if(original.kind==='conditional-replayed')partial={...original,kind:'unresolved',careerProjection:null,reason:'최초 재생 경로가 원본 병종·행동 원장 승인 조건과 불일치'};
 const reorderCandidates=[];
 try{
  const awards=repairDeferredFreeAwards(actions,data,{contextual,returnProgress:true});
  if(accepts(awards))return awards;
  if(awards&&awards.kind!=='conditional-replayed')reorderCandidates.push(awards);
 }catch(e){partial={...partial,repairReason:String(e.message||e)};}
 try{
  const recovered=repairClosedResearchWindow(actions,data,{contextual,initialReplay:original,returnProgress:true,acceptRepair:accepts,...(extended?{maxTrials:64,maxMoves:6,beamWidth:6}:{})});
  if(recovered?.kind==='conditional-replayed')return recovered;
  if(recovered&&recovered.kind!=='conditional-replayed')reorderCandidates.push(recovered);
 }catch(e){partial={...partial,repairReason:String(e.message||e)};}
 try{
  const moved=repairDeferredResearch(actions,data,{contextual,returnProgress:true,acceptRepair:accepts,...(extended?{maxTrials:64,maxMoves:12}:{})});
  if(moved?.kind==='conditional-replayed')return moved;
  if(moved&&moved.kind!=='conditional-replayed')reorderCandidates.push(moved);
 }catch(e){partial={...partial,repairReason:String(e.message||e)};}
 // Continue a locally valid permutation through different failure types.
 // A repaired payout can expose a closure, and a repaired closure can
 // expose a missing dependency. Preserve every original action and receipt.
 const seenReorders=new Set();
 const frontier=reorderCandidates.slice().sort((a,b)=>(b.failedAt||0)-(a.failedAt||0));
 const reorderBudget=extended?4:2;
 for(let turn=0;turn<reorderBudget&&frontier.length;){
  const first=frontier.shift(),positions=first.originalPositions,steps=first.repairActions;
  if(!Array.isArray(positions)||!Array.isArray(steps)||positions.length!==actions.length||steps.length!==actions.length||new Set(positions).size!==actions.length||!positions.every(i=>Number.isInteger(i)&&i>=0&&i<actions.length))continue;
  const expected=reindexCareerReceiptActions(positions.map(index=>({index,action:actions[index]})));
  if(!expected||JSON.stringify(expected)!==JSON.stringify(steps))continue;
  const key=positions.join(',');if(seenReorders.has(key))continue;seenReorders.add(key);turn++;
  const acceptNext=next=>{const combined=composeCareerReorder(actions,first,next);return combined!==null&&accepts(combined);};
  const options=[
   ()=>repairDeferredFreeAwards(steps,data,{contextual,maxMoves:extended?12:6,returnProgress:true}),
   ()=>repairClosedResearchWindow(steps,data,{contextual,initialReplay:first,maxTrials:extended?32:12,maxMoves:extended?4:3,beamWidth:extended?4:3,returnProgress:true,acceptRepair:acceptNext}),
   ()=>repairDeferredResearch(steps,data,{contextual,maxTrials:extended?32:12,maxMoves:extended?6:4,returnProgress:true,acceptRepair:acceptNext})
  ];
  for(const run of options)try{
   const next=run(),combined=next&&composeCareerReorder(actions,first,next);
   if(!combined)continue;
   if(combined.kind==='conditional-replayed'){
    if(accepts(combined))return combined;
   }else if((combined.failedAt||0)>(first.failedAt||0)){
    reorderCandidates.push(combined);frontier.push(combined);
   }
  }catch(e){partial={...partial,repairReason:String(e.message||e)};}
  frontier.sort((a,b)=>(b.failedAt||0)-(a.failedAt||0));
 }
 try{
  // Legacy prefix repair does not track positional receipt references.
  const candidate=actions.some(a=>a?.type==='collectItemReward')?{changes:[]}:repairResearchPrefix(actions,data,{initial:foundationWorld(),applyStep:applyOriginWitnessStep});
  if(candidate.changes.length){
   const repaired=replayLogicalResearchRoute(candidate.actions,data,{contextual});
   if(repaired.kind==='conditional-replayed'){
    const result={...repaired,repairChanges:candidate.changes,scope:'repaired-ledger'};
    if(candidate.kind!=='blocked'&&accepts(result))return result;
    if(candidate.failedAt+1>(original.failedAt||0))partial={...result,kind:'unresolved',failedAt:candidate.failedAt+1,reason:candidate.reason};
   }
  }
 }catch(e){partial={...partial,repairReason:String(e.message||e)};}
 try{
  const stateful=repairCareerGateAlternatives(actions,data,{contextual,acceptRepair:accepts,extended,maxRetries:extended?6:3});
  if(stateful.kind==='conditional-replayed')return stateful;
  if(stateful.kind!=='conditional-replayed'&&stateful.repairChanges?.length&&(stateful.failedAt||0)>(partial.failedAt||0))partial=stateful;
  // Continue a complete reordered ledger, never a truncated prefix.
  // A later independent gate must not discard an earlier valid order repair.
  reorderCandidates.sort((a,b)=>(b.failedAt||0)-(a.failedAt||0));
  // Preserve distinct complete permutations: the longest local prefix can
  // still close a gate needed later. Try one additional original-ledger order.
  const triedOrders=new Set();
  for(const reordered of reorderCandidates){
   const orderKey=JSON.stringify(reordered.originalPositions);
   if(triedOrders.has(orderKey))continue;
   if(triedOrders.size>=2)break;
   triedOrders.add(orderKey);
   const positions=reordered.originalPositions,steps=reordered.repairActions;
   if(!Array.isArray(steps)||!Array.isArray(positions)||positions.length!==actions.length||steps.length!==actions.length||new Set(positions).size!==actions.length||!positions.every(j=>Number.isInteger(j)&&j>=0&&j<actions.length))continue;
   const expected=reindexCareerReceiptActions(positions.map(index=>({index,action:actions[index]})));
   if(!expected||JSON.stringify(expected)!==JSON.stringify(steps))continue;
   const originalIndex=i=>i===steps.length?actions.length:positions[i];
   const remap=combined=>{
    const extra=(combined.repairChanges||[]).map(change=>({...change,...(Number.isInteger(change.from)?{from:originalIndex(change.from)}:{}),...(Number.isInteger(change.before)?{before:originalIndex(change.before)}:{})}));
    return {...combined,repairChanges:[...reordered.repairChanges,...extra],scope:'repaired-ledger',combinedRepair:true,actualGameCertified:false,finalAdmission:false};
   };
   const combined=repairCareerGateAlternatives(steps,data,{contextual,extended,maxRetries:extended?2:1,acceptRepair:candidate=>accepts(remap(candidate))});
   if(combined.kind==='conditional-replayed')return remap(combined);
  }
  return {...partial,repairReason:rejected?'재생에 성공한 복구 대안 '+rejected+'개가 기존 병종·시술 조건과 불일치: '+(stateful.reason||'일치하는 대안 미발견'):stateful.reason,rejectedRepairCandidates:rejected};
 }catch(e){return {...partial,repairReason:String(e.message||e)};}
}

export function researchTimelineRows(history,rules={}){
 return history.map(({step,trace,chronology=[]},i)=>{
  const research=['research','repeatResearch','freeResearch','eventResearch','missionResearch'].includes(step.type),id=step.research||step.id||step.transform||step.profile||step.type;
  const added=trace.added||[],unlocks=[...new Set(added.flatMap(x=>rules[x]?.unlocks||[]))];
  const completed=chronology.filter(e=>e.kind==='complete'||e.kind==='auto-zero');
  const ownCompletion=completed.some(e=>e.id===id);
  const pendingBefore=chronology.some(e=>e.kind==='free-pending'&&e.id===id&&e.phase==='before-source');
  const previousEvents=history[i-1]?.chronology||[];
  const preSource=step.type==='freeResearch'&&(chronology.some(e=>e.id===id&&e.method==='free'&&e.eligibility?.phase==='before-source')||
    chronology.some(e=>e.id===step.source&&e.method==='lab-after-free')||
    previousEvents.some(e=>e.kind==='free-pending'&&e.id===step.source&&e.phase==='before-source'));
  const label={research:pendingBefore?'연구실 처리 · 무료 지급 대기 (원 연구 미완료)':ownCompletion?'연구실 처리 · 완료 기록 있음':'연구실 처리 · 완료 미확인',repeatResearch:pendingBefore?'반복 연구 처리 · 무료 지급 대기':'반복 연구 처리',freeResearch:preSource?'무료 연구 지급 · 원 연구 완료 전 처리':'무료 연구 지급 처리',eventResearch:'이벤트 지급 가정',eventItem:'아이템 전용 이벤트 발생 가정',missionResearch:'임무 승리 지급 가정',externalInputs:'필요 실물·기지 기능 외부 확보 가정',advanceMonth:'이벤트 발생 가능 월 조건',recruit:'모집',transform:'훈련·변신',manufacture:'제조',purchaseSpecimen:'조건부 상점 구매',campaignContext:'시작 조건',collectItemReward:'아이템 보상',conditionalCapGrowth:'전투캡 성장 가정',conditionalPromotion:'승급 가정',conditionalMedal:'훈장 수여 가정'}[step.type]||step.type;
  return {index:i+1,step,id,label,research,added,unlocks,preSource,chronology,ownCompletion,pendingBefore,removed:trace.removed||[],closed:trace.closed||[],reopened:trace.reopened||[],notes:trace.notes||[],conditional:trace.conditional===true};
 });
}
export function renderLogicalResearchTimeline(ol,history,name=x=>x,rules={}){
 const el=(p,t,s)=>{const n=document.createElement(t);if(s!==undefined)n.textContent=s;p.append(n);return n;};ol.replaceChildren();const evidence=completionEvidence(history);
 for(const r of researchTimelineRows(history,rules)){
  const a=r.step;const label=r.research||a.type==='recruit'||a.type==='transform'?name(r.id):a.type==='externalInputs'?[...Object.entries(a.items||{}).map(([id,n])=>name(id)+' ×'+n),...(a.functions||[])].join(' · '):a.type==='purchaseSpecimen'||a.type==='manufacture'?name(a.item)+' ×'+(a.count||1)+(a.recipe?' · '+name(a.recipe):''):a.type==='eventItem'?name(a.event):a.type==='collectItemReward'?name(a.source):a.type==='advanceMonth'?'최소 '+a.month+'개월 조건':a.type==='conditionalCapGrowth'?'현재 병종 성장캡':a.type==='conditionalPromotion'?'계급 '+a.rank:a.type==='conditionalMedal'?name(a.medal)+' · 단계 '+a.level:r.id;
  const li=el(ol,'li','행동 #'+r.index+' · '+r.label+' · '+label+(r.research?' · '+r.id:'')+(r.conditional?' · 조건부':''));
  renderCompletionEvidence(li,r,evidence,name);
  if(r.notes.length){const details=el(li,'details');el(details,'summary','처리 근거 및 조건 ('+r.notes.length+')');for(const note of r.notes)el(details,'p',note);}
 }
}
// Report actual external item injections, independently of logical replay.
export function externalSpecimenAssumptions(history=[]){
 const rows=[];
 for(const [i,row] of history.entries()){
  if(row.step?.type!=='externalInputs')continue;
  for(const [id,count] of Object.entries(row.step.items||{})){
   if(Number.isSafeInteger(count)&&count>0)rows.push({index:i+1,id,count});
  }
 }
 return rows;
}
export function renderLogicalResearchRoute(host,result,name=x=>x,rules={}){
 const el=(p,t,s)=>{const n=document.createElement(t);if(s!==undefined)n.textContent=s;p.append(n);return n;};host.replaceChildren();
 host.dataset.logicalResearchStatus=result.kind;
 const external=externalSpecimenAssumptions(result.history);
 host.dataset.externalSpecimenStatus=external.length?'assumed':'no-external-item-injection';
 host.dataset.researchAcquisitionStatus=result.kind!=='conditional-replayed'?'unresolved':external.length?'specimen-unresolved':'no-external-item-injection';
 el(host,'p',result.kind==='conditional-replayed'?(external.length?'조건부 연구 순서 재생 · 실물 확보 미해결 (게임 미인증)':'원본 규칙 순방향 재생 · 외부 실물 주입 없음 (시설·자금·이벤트 등의 가정 및 실제 게임 미인증)'):'미해결 경로 · 승인된 접두부까지만 표시');
 if(external.length){
  const warning=el(host,'p','실물 표본·재료 확보 미해결: '+external.map(x=>'#'+x.index+' '+name(x.id)+' ('+x.id+') ×'+x.count).join(' / ')+'. 아래 순서는 해당 물품을 이미 확보했다는 가정에서만 성립합니다.');
  warning.className='warning';
  if(result.mapEvidenceSearch?.selected)el(host,'p','지도·임무 조건을 시간순으로 연결한 표본 '+result.mapEvidenceSearch.conditionedUnits+'개 · 회수는 여전히 외부 가정입니다. 각 확보 단계의 처리 근거를 확인하세요.');
  if(result.specimenSearch?.selected)el(host,'p','공급 경로 개선: 외부 실물 확보 가정 '+result.specimenSearch.initialUnits+'개 → '+result.specimenSearch.remainingUnits+'개. 아직 남은 가정은 위에 표시했습니다.');
  if(result.specimenSearch?.attempted)el(host,'p','외부 물품 주입 없는 대체 경로를 제한 탐색했으나 발견하지 못했습니다. 게임 내 획득 불가능 판정은 아닙니다.');
 }else if(result.specimenSearch?.selected)el(host,'p','외부 물품 주입이 없는 대체 경로를 재생하여 기존 조건부 경로를 교체했습니다. 이벤트·구매 등의 실제 실행은 여전히 별도 가정입니다.');
 if(result.seedContinuation)el(host,'p','기존 경로의 승인된 '+result.seedContinuation+'단계에서 이어서 목표를 탐색하고 전체 순서를 다시 재생했습니다.');
 if(result.seedPendingAwards)el(host,'p','기존 경로 끝에서 대기 중이던 무료 연구 지급 '+result.seedPendingAwards+'건을 원본 지급 규칙에 따라 처리했습니다. 무작위 지급은 조건부 가정입니다.');
 if(result.supplySubstitutions)el(host,'p','사전 계산 경로의 외부 표본 '+result.supplySubstitutions+'개를 보상 수령·조건부 구매·제조 등으로 대체했습니다.');
 if(result.resourceCompaction){const c=result.resourceCompaction;el(host,'p','동일 연구 효과 재생 후 불필요한 외부 표본 '+c.removedUnits+'개 · 자금 가정 '+c.fundsReduced.toLocaleString('ko-KR')+' · 자원 가정 단계 '+c.removedSteps+'개 제거. 제조 '+(c.manufactureBatchesReduced||0)+'회 · 구매 '+(c.purchaseUnitsReduced||0)+'개 축소 (색인 비용 '+(c.indexedCostAvoided||0).toLocaleString('ko-KR')+' 감소). 실제 획득 및 자금 조달은 별도 가정입니다.');}
 if(result.repairChanges?.length)el(host,'p','기존 연구경로 수정 '+result.repairChanges.length+'건 · 표시 경로는 전체 재생 결과이며 원본 행동 해시와 과거 원장은 보존합니다. 기존 최고치·육성 종결을 재인증하지 않습니다.');
 if(result.repairReason)el(host,'p','선행 연구 보충 재생 실패: '+result.repairReason);
 if(result.choiceRetry?.selectedAlternative)el(host,'p','이전 해금 방식 또는 무료 지급 후보를 변경하여 동일 시작 상태부터 다시 재생했습니다.');
 if(result.crossStageRetry?.selected)el(host,'p','동일 단계 및 후속 연구 요구의 폐쇄 위험을 고려해 처음부터 다시 재생한 경로입니다.');
 else if(result.crossStageRetry?.attempted&&result.kind==='unresolved')el(host,'p','후속 폐쇄를 줄이는 대체 경로도 탐색했으나 미해결 구간이 남아 있습니다.');
 if(result.legacyEventReplayCount)el(host,'p','구버전 동일 출처 이벤트 연결: 연구 지급 '+result.legacyEventReplayCount.researchRoutes+'건 · 고정 물품 지급 '+result.legacyEventReplayCount.itemRoutes+'건 (조건부 재생)');
 if(result.legacyEventReplayWarning)el(host,'p','구버전 이벤트 상세 연결 미해결: '+result.legacyEventReplayWarning);
 if(result.reason)el(host,'p','미해결: '+result.reason+(result.failedAt?' · 원장 #'+result.failedAt:''));
 if(result.scope==='research-gates-only')el(host,'p','출생·훈련 시점별 연구 요구를 같은 연구 상태에서 처리합니다. 실제 모집·시술·자원·계급 충족은 별도이며 게임 인증이 아닙니다.');
 if(result.scope==='manufacture-research-gates')el(host,'p','제조식의 연구 요구를 동일한 상태에서 순차 검사합니다. 제조 재료·시설·생산·자금 및 실제 게임 날짜는 이 경로에 포함되지 않습니다.');
 const manufactureReplay=result.scope==='manufacture-production-replay';
 const manufactureStock=result.scope==='manufacture-stock-gates'||manufactureReplay;
 if(manufactureReplay)el(host,'p','선택된 고정 산출 제조식을 같은 원장에서 순차 재생합니다. 재료·자금 차감 및 산출은 모형 내에서 적용하며 외부 확보·시설·자금 가정, 실제 작업 시간 및 세이브 상태는 별도입니다.');
 else if(manufactureStock)el(host,'p','제조 연구와 명시 재료를 동일 원장에서 검사합니다. 목표 제조식의 실행·재료 소비·시설·자금은 별도이며, 실물 확보 가정은 실제 입수 인증이 아닙니다.');
 if(result.stages?.length){const stages=el(host,'ul');stages.dataset.researchMilestones='true';for(const g of result.stages){
  const assumed=g.status==='ready'&&external.some(x=>x.index<=g.to);
  const li=el(stages,'li',g.label+' · '+(g.ids.map(name).join(' / ')||'연구 요구 없음')+' · '+(g.status==='ready'?(assumed?'조건부 충족 · 앞선 실물 확보 가정 포함':manufactureStock?'연구·명시 재료 충족 (조건부 재생)':'요구 연구 충족 (논리 재생)'):g.status==='unprocessed'?'앞 단계 미해결로 미재생':'미해결: '+(g.remaining.map(name).join(' / ')||result.reason||'같은 시점 충족 실패'))+(g.to>g.from?' · 행동 #'+(g.from+1)+'–'+g.to:'')+(g.orderSearchTruncated?' · 미탐색 순서 있음 '+g.orderCandidatesTried+'/'+g.orderCandidatesAvailableAtLeast+'개 이상 (불가능 판정 아님)':''));
  if(Object.keys(g.items||{}).length)el(li,'p','목표 시점 필요 실물: '+Object.entries(g.items).map(([id,n])=>name(id)+' ×'+n).join(' / ')+(g.status==='ready'?(manufactureReplay&&g.productionReplayed?' · 제조 직전 보유 및 소비 재생':manufactureStock?' · 동시 보유 조건 충족 (목표 제조·소비 미실행)':' · 동시 보유 확인 (모집·소비 미실행)'):Object.keys(g.missingItems||{}).length?' · 부족: '+Object.entries(g.missingItems).map(([id,n])=>name(id)+' ×'+n).join(' / '):' · 미확정'));
  if(g.production)el(li,'p','선택 제조: '+name(g.production.recipeId)+' ×'+g.production.batches+'회 · '+(g.productionReplayed?'동일 원장 제조 실행 재생 (재료·자금 차감, 산출 반영)':g.status==='unprocessed'?'미재생':'미해결')+(g.production.issue?' · '+g.production.issue:''));
  if(g.eventWindow)el(li,'p','원본 이벤트 발생 가능 월 조건: '+(g.eventWindow.firstMonth??0)+'개월부터 '+(g.eventWindow.lastMonth==null||g.eventWindow.lastMonth<0?'종료 제한 없음':g.eventWindow.lastMonth+'개월까지')+(g.windowCheck?.ok?' · 동일 원장 '+g.windowCheck.month+'개월 도달 (발생 미인증)':g.windowCheck?.reason?' · '+g.windowCheck.reason:' · 시점 미해결'));
  if(g.eventWindow?.oneTimeEarlier?.length)el(li,'p','먼저 발생해야 하는 이벤트 (원본 순서): '+g.eventWindow.oneTimeEarlier.map(name).join(' → '));
  if(g.blocked?.length)el(li,'p','이 시점에 비활성이어야 하는 연구: '+g.blocked.map(name).join(' / '));
  if(g.conflicts?.length)el(li,'p','금지 연구 활성 충돌: '+g.conflicts.map(name).join(' / '));
  if(g.closureRepair?.length)el(li,'p','금지 연구 폐쇄를 위해 실제 재생한 연구: '+g.closureRepair.map(name).join(' / '));
  li.dataset.milestoneStatus=g.status;li.dataset.milestoneAcquisition=assumed?'specimen-unresolved':g.status==='ready'?'no-external-item-injection':'unresolved';
 }}
 const modern=result.sourceVersion!=='v.o1.1.1';
 const primary=el(host,'section');
 const ledger=el(host,'details');ledger.open=false;ledger.dataset.canonicalChronology='true';el(ledger,'summary','시간순 연구 완료·행동 원장');
 el(ledger,'p','행동 번호와 연구 완료 번호는 다릅니다. 실제 완료 순서는 각 행동 아래의 기록 완료 번호를 따릅니다. 무료 지급 대기는 완료가 아니며 한 행동에서 여러 연구가 순차 완료될 수 있습니다.');
 const ol=el(ledger,'ol');ol.className='dialog-list';renderLogicalResearchTimeline(ol,result.history,name,rules);
 renderCompletionPath(primary,result.history,name,{unresolved:result.kind==='unresolved',onAction:index=>{ledger.open=true;const row=ol.children[index-1];if(row){row.hidden=false;row.scrollIntoView?.({block:'nearest'});}}});
 mountCompletionSearch(primary,ol,result.history,name,{unresolved:result.kind==='unresolved',primaryList:primary.querySelector('.research-completion-primary')});
 if(modern){const branch=el(host,'details');el(branch,'summary','초기 연구별 분기 보기 (시간순 아님)');const body=el(branch,'section');renderResearchRootTree(body,result.history,name,rules);}
 if(!result.history.length)el(host,'p','아직 재생된 연구 단계 없음.');
}
export {prepareForwardData};
