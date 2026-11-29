// Source-bound gap worklist; this never grants research.
export function buildAutoZeroWorklist(gaps){
 if(gaps?.schema!=="XPZ_VO2_RESEARCH_GAPS_V1"||!Array.isArray(gaps.rows)||gaps.rows.length!==gaps.remaining||gaps.discovered+gaps.remaining!==gaps.sourceResearchCount)throw Error("Invalid gap pack");
 const ord=(a,b)=>a<b?-1:a>b?1:0,uniq=a=>[...new Set(a)].sort(ord),arr=a=>Array.isArray(a)?a:[],byId=new Map(gaps.rows.map(r=>[r.id,r]));
 if(byId.size!==gaps.rows.length)throw Error("Duplicate gap ID");
 const zero=gaps.rows.filter(r=>Number(r.cost)===0&&["AUTO_ZERO","PROTECTED"].includes(r.category));
 const gateMap=new Map(),targets=[];
 function link(id,target,kind){if(!id||id===target)return;const g=gateMap.get(id)||{id,dependents:new Set(),edges:new Set()};g.dependents.add(target);g.edges.add(kind);gateMap.set(id,g);}
 for(const row of zero){
  const deps=uniq(arr(row.dependencies)),guards=uniq(arr(row.requires)),unlockers=uniq(arr(row.unlockers));
  const options=[];
  if(guards.length){for(const u of unlockers)options.push({kind:"PROTECTED_DIRECT_UNLOCK",required:uniq([...guards,u])});}
  else{
   options.push({kind:deps.length?"ALL_DEPENDENCIES":"ANY_COMPLETION",required:deps});
   for(const u of unlockers)options.push({kind:"DIRECT_UNLOCK",required:[u]});
  }
  for(const o of options)for(const id of o.required)link(id,row.id,o.kind);
  const unresolved=uniq(options.flatMap(o=>o.required.filter(id=>byId.has(id))));
  const minimumUnobserved=options.length?Math.min(...options.map(o=>o.required.filter(id=>byId.has(id)).length)):null;
  targets.push({id:row.id,category:row.category,item:row.item||null,supply:arr(row.supply),functions:arr(row.functions),
   options,unobservedGateIds:unresolved,minimumUnobserved,rankedParentScore:row.rankedParents?.[0]?.score??null,
   eligibleParents:row.eligibleParents??0});
 }
 const groups=[...gateMap.values()].map(g=>{const row=byId.get(g.id);return {id:g.id,coverageStatus:row?"UNOBSERVED":"NOT_IN_GAP_PACK",category:row?.category??null,
  dependentCount:g.dependents.size,dependentTargets:[...g.dependents].sort(ord),edgeKinds:[...g.edges].sort(ord),requiresItem:row?.item??null,sourceHints:arr(row?.supply)};})
  .sort((a,b)=>b.dependentCount-a.dependentCount||ord(a.id,b.id));
 const fanout=new Map(groups.map(g=>[g.id,g.dependentCount]));
 for(const t of targets){t.downstreamTargets=fanout.get(t.id)||0;t.sharedGateFanout=Math.max(0,...t.unobservedGateIds.map(id=>fanout.get(id)||0));t.hasUnmodeledItem=!!t.item&&!t.supply.length;}
 targets.sort((a,b)=>Number(a.hasUnmodeledItem)-Number(b.hasUnmodeledItem)||Number(a.minimumUnobserved===null)-Number(b.minimumUnobserved===null)||
  (a.rankedParentScore??999)-(b.rankedParentScore??999)||b.downstreamTargets-a.downstreamTargets||b.sharedGateFanout-a.sharedGateFanout||
  (a.minimumUnobserved??999)-(b.minimumUnobserved??999)||ord(a.id,b.id));
 return {schema:"XPZ_VO2_AUTO_ZERO_WORKLIST_V1",sourceVersion:"v.o2",sourceHash:gaps.sourceHash,libraryHash:gaps.libraryHash,actualGameCertified:false,
  scope:"Only gap-pack observations. A gate not in the gap pack is not proof that it is active in the chosen parent. Dependency alternatives are planning hints, not grants.",
  summary:{sourceResearchCount:gaps.sourceResearchCount,discovered:gaps.discovered,remaining:gaps.remaining,targets:targets.length,
   autoZero:targets.filter(t=>t.category==="AUTO_ZERO").length,protectedZero:targets.filter(t=>t.category==="PROTECTED").length,
   targetsWithoutUnmodeledItem:targets.filter(t=>!t.hasUnmodeledItem).length,
   targetsWithMultipleANDGates:targets.filter(t=>t.options.some(o=>o.kind==="ALL_DEPENDENCIES"&&o.required.length>1)).length,
   sharedGates:groups.filter(g=>g.dependentCount>1).length,unobservedGates:groups.filter(g=>g.coverageStatus==="UNOBSERVED").length,
   unobservedSharedGates:groups.filter(g=>g.coverageStatus==="UNOBSERVED"&&g.dependentCount>1).length},
  targets,groups};
}
