// V22: source-bound graph scheduling; no gate or item is granted.
export function buildGatePriority(gaps){
 if(gaps?.schema!=='XPZ_VO2_RESEARCH_GAPS_V1'||!Array.isArray(gaps.rows)||gaps.rows.length!==gaps.remaining||gaps.discovered+gaps.remaining!==gaps.sourceResearchCount)throw Error('Invalid gap pack');
 const arr=x=>Array.isArray(x)?x:[],ord=(a,b)=>a<b?-1:a>b?1:0,uniq=x=>[...new Set(x.filter(v=>typeof v==='string'&&v.length))].sort(ord);
 const byId=new Map(gaps.rows.map(r=>[r.id,r]));if(byId.size!==gaps.rows.length)throw Error('Duplicate gap ID');
 const graphs=new Map(),optsById=new Map();
 for(const r of gaps.rows){
  if(r.category==='SENTINEL')continue;
  const options=[],add=(kind,positive,negative=[])=>options.push({kind,positive:uniq(positive),negative:uniq(negative)});
  if(!arr(r.requires).length&&r.cost!==null&&Number(r.cost)>=0)add('DEPENDENCIES',arr(r.dependencies));
  for(const id of arr(r.unlockers))add('DIRECT_UNLOCK',[id,...arr(r.requires)]);
  for(const id of arr(r.lookup))if(id!==r.id)add('LOOKUP_SOURCE',[id]);
  for(const f of arr(r.free))if(f.source!==r.id)add('FREE_SOURCE',[f.source,...arr(f.guards)]);
  for(const e of arr(r.events))add('EVENT_OR_MISSION',arr(e.positive),arr(e.negative));
  const distinct=[...new Map(options.map(o=>[JSON.stringify(o),o])).values()];
  optsById.set(r.id,distinct);
  const gateIds=uniq(distinct.flatMap(o=>o.positive));
  for(const gate of gateIds){
   if(gate===r.id||!byId.has(gate))continue;
   const a=graphs.get(gate)||new Map();
   a.set(r.id,{target:r.id,category:r.category,allListedAlternatives:distinct.length>0&&distinct.every(o=>o.positive.includes(gate)),kinds:uniq(distinct.filter(o=>o.positive.includes(gate)).map(o=>o.kind))});
   graphs.set(gate,a);
  }
 }
 const rows=[];
 for(const r of gaps.rows){
  if(r.category==='SENTINEL')continue;
  const direct=[...(graphs.get(r.id)?.values()||[])].sort((a,b)=>ord(a.target,b.target));
  const reach=new Set(direct.map(d=>d.target));reach.delete(r.id);
  let frontier=[...reach];
  for(let depth=2;depth<=3&&frontier.length;depth++){
   const next=[];for(const id of frontier)for(const child of graphs.get(id)?.keys()||[]){
    if(child!==r.id&&!reach.has(child)){reach.add(child);next.push(child);}
   }frontier=next;
  }
  const alternatives=optsById.get(r.id)||[];
  const modeledSupply=arr(r.supply).length>0,unmodeledItem=!!r.item&&!modeledSupply;
  const sourceAlternative=alternatives.some(o=>['FREE_SOURCE','LOOKUP_SOURCE','EVENT_OR_MISSION'].includes(o.kind));
  const feasibleHint=!unmodeledItem||sourceAlternative;
  rows.push({id:r.id,category:r.category,cost:r.cost,item:r.item||null,modeledSupply,unmodeledItem,sourceAlternative,
   feasibleHint,rankedParentScore:r.rankedParents?.[0]?.score??null,eligibleParents:r.eligibleParents??0,
   directDependents:direct.length,allListedAlternativesDependents:direct.filter(d=>d.allListedAlternatives).length,
   directAutoZeroDependents:direct.filter(d=>d.category==='AUTO_ZERO'||d.category==='PROTECTED').length,
   withinThreeHops:reach.size,dependents:direct,reachableIds:[...reach].sort(ord),alternatives});
 }
 rows.sort((a,b)=>Number(b.feasibleHint)-Number(a.feasibleHint)||Number(a.rankedParentScore===null)-Number(b.rankedParentScore===null)||
  b.allListedAlternativesDependents-a.allListedAlternativesDependents||b.directDependents-a.directDependents||b.withinThreeHops-a.withinThreeHops||
  (a.rankedParentScore??999)-(b.rankedParentScore??999)||ord(a.id,b.id));
 return {schema:'XPZ_VO2_GATE_PRIORITY_V22',sourceVersion:'v.o2',sourceHash:gaps.sourceHash,libraryHash:gaps.libraryHash,actualGameCertified:false,
  policy:'Graph of listed positive gate references between unobserved topics. All-listed-alternatives is not proven necessity; three-hop reach is not an unlock prediction. Feasible hint does not prove available items or a campaign route.',
  summary:{sourceResearchCount:gaps.sourceResearchCount,discovered:gaps.discovered,remaining:gaps.remaining,indexedTopics:rows.length,
   sharedGates:rows.filter(r=>r.directDependents>1).length,sharedGatesWithFeasibleHint:rows.filter(r=>r.directDependents>1&&r.feasibleHint&&r.rankedParentScore!==null).length,
   sharedLabGates:rows.filter(r=>r.directDependents>1&&r.category==='LAB'&&r.feasibleHint&&r.rankedParentScore!==null).length,
   singleGateCandidates:rows.filter(r=>r.directDependents===1).length,zeroDependentsGates:rows.filter(r=>r.directAutoZeroDependents>0).length},rows};
}
export function chooseGatePriorityQueue(gaps,index,history,{limit=240}={}){
 const byId=new Map(gaps.rows.map(r=>[r.id,r])),ord=(a,b)=>a<b?-1:a>b?1:0;
 const eligible=index.rows.filter(g=>g.rankedParentScore!==null&&g.eligibleParents>0);
 const shared=eligible.filter(g=>g.feasibleHint&&g.directDependents>1&&['LAB','EVENT_MISSION','SPECIMEN_SOURCE','FREE_LOOKUP'].includes(g.category));
 const sharedIds=new Set(shared.map(r=>r.id));
 const ordinary=eligible.filter(g=>g.feasibleHint&&!sharedIds.has(g.id)&&['LAB','EVENT_MISSION','SPECIMEN_SOURCE'].includes(g.category))
  .sort((a,b)=>Number(history.attemptedTargets.has(a.id))-Number(history.attemptedTargets.has(b.id))||
   a.rankedParentScore-b.rankedParentScore||b.withinThreeHops-a.withinThreeHops||ord(a.id,b.id));
 const ordinaryIds=new Set(ordinary.map(r=>r.id));
 const other=eligible.filter(g=>g.feasibleHint&&!sharedIds.has(g.id)&&!ordinaryIds.has(g.id))
  .sort((a,b)=>Number(history.attemptedTargets.has(a.id))-Number(history.attemptedTargets.has(b.id))||
   a.rankedParentScore-b.rankedParentScore||b.withinThreeHops-a.withinThreeHops||ord(a.id,b.id));
 const deferred=eligible.filter(g=>!g.feasibleHint).sort((a,b)=>b.directDependents-a.directDependents||a.rankedParentScore-b.rankedParentScore||ord(a.id,b.id));
 const lanes=[{rows:shared,n:3},{rows:ordinary,n:3},{rows:other,n:1},{rows:deferred,n:1}],result=[],seen=new Set();
 while(result.length<limit&&lanes.some(l=>l.rows.length)){
  for(const l of lanes)for(let n=0;n<l.n&&l.rows.length&&result.length<limit;n++){
   const g=l.rows.shift(),row=byId.get(g.id);if(row&&!seen.has(g.id)){seen.add(g.id);result.push(row);}
  }
 }
 return result;
}
