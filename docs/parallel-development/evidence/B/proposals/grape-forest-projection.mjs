// Isolated B proposal. Restore one raw-verified conditional map source only.
// The expanded 1..10 month rows are derived from a single original 0:100
// bucket and the inclusive script window, not ten original rule buckets.
const item='STR_GRAPES',mission='STR_LOC_ZOMBIE_OUTBREAK',script='zombieOutbreak';
export const grapeSourcePins=Object.freeze({
 'Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95',
 'Piratez_Mapscripts.rul':'3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b',
 'Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a'
});
const norm=x=>Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,norm(x[k])])):x;
const same=(a,b)=>JSON.stringify(norm(a))===JSON.stringify(norm(b));
const rawPath={deployment:mission,mission,script,executionOdds:18,firstMonth:1,lastMonth:10,researchPositive:[],researchNegative:[],itemPositive:[],itemNegative:[],monthWeights:[{month:0,weight:100}]};
const selectors=[{step:8,type:'addBlock',groups:null,size:1,executions:5,candidateCount:31,soleCandidate:false}];
const draws=[[7,4,0],[2,7,0]].map(positions=>({positions,itemDraws:1,occurrences:1,poolLength:17,mixed:true}));
const source={terrain:'FOREST',mapScript:'STANDARDMAX',block:'FOREST02',blockWidth:10,blockLength:10,blockSelection:'conditional',selectors,
 missionPaths:[{...rawPath,monthWeights:Array.from({length:10},(_,i)=>({month:i+1,weight:100}))}],missionPathsTruncated:true,
 evidence:'raw v.o2 forest block, script and deployment; original 0:100 weight expanded over verified 1..10 window',
 recovery:'conditional generated mission, eligible terrain/block, random draw and extracted loot',placement:'randomOnBlock',draws,
 verifiedExpansion:{originalMonthWeights:rawPath.monthWeights,firstMonth:1,lastMonth:10,scope:'only zombieOutbreak'}};
export function restoreGrapeForestProjection(data){
 const fail=reason=>({ok:false,reason,added:0});
 if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||
 !Object.entries(grapeSourcePins).every(([file,sha256])=>data.meta?.source?.rules?.some(x=>x.file===file&&x.sha256===sha256))||
 !(data.sourceItemIds instanceof Set)||!data.sourceItemIds.has(item)||!data.itemSupply?.[item]?.exists)return fail('source pin or item unavailable');
 const witness=data.itemSupply.STR_SHROOM_RED?.mapLoot?.sources?.filter(x=>x.terrain==='FOREST'&&x.block==='FOREST02'&&x.mapScript==='STANDARDMAX')??[];
 if(witness.length!==1)return fail('shared block witness unavailable');
 const w=witness[0],paths=w.missionPaths?.filter(p=>p.script===script&&p.deployment===mission)??[];
 if(w.placement!=='randomOnBlock'||w.blockWidth!==10||w.blockLength!==10||!same(w.selectors,selectors)||
 !same(w.draws,draws.map(d=>({...d,occurrences:2})))||paths.length!==1||!same(paths[0],rawPath))return fail('shared block or mission witness conflict');
 const old=data.itemSupply[item],loot=old.mapLoot||{},sources=loot.sources||[];
 if(!Array.isArray(sources))return fail('invalid map source');
 const matches=sources.filter(s=>s.terrain==='FOREST'&&s.block==='FOREST02'&&s.missionPaths?.some(p=>p.script===script));
 if(matches.length)return matches.length===1&&same(matches[0],source)?{ok:true,added:0}:fail('existing grape source conflicts');
 data.itemSupply[item]={...old,mapLoot:{...loot,sourceCount:Math.max(sources.length,Number(loot.sourceCount)||0)+1,possiblyTruncated:true,sources:[...sources,structuredClone(source)]}};
 return {ok:true,added:1};
}
