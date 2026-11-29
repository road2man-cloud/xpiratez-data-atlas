// Produce a small comparison catalog from the complete V78 replay ledger.
// All recommendations are references to actual successful rows.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const args=Object.fromEntries(process.argv.slice(2).filter(x=>x.includes('=')).map(x=>x.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
if(!args.input||!args.out)throw Error('require --input --out');
const bytes=fs.readFileSync(args.input),d=JSON.parse(bytes);
const sha=createHash('sha256').update(bytes).digest('hex');
if(d.schema!=='ATLAS_HERBALIST_ORDERED_COMPARISON_V1'||d.summary.attempts!==d.rows.length+d.failures.length||d.limits.gameCertified!==false)throw Error('unsupported-or-incomplete-comparison');
const rows=new Map(d.rows.map(r=>[r.id,r])),groups=new Map(d.groups.map(g=>[g.id,g])),seen=new Set();
const scenarios=d.frontiers.map(f=>{
 const gs=d.groups.filter(g=>g.scenario===f.scenario);
 const byCost=(a,b)=>a.cost-b.cost||a.recoveryDays-b.recoveryDays||a.id.localeCompare(b.id);
 const manaMax=gs.filter(g=>g.stats.mana===f.maxima.mana.value).sort(byCost)[0];
 const joint=gs.filter(g=>Object.entries(f.maxima).every(([k,v])=>g.stats[k]===v.value)).sort(byCost)[0];
 const cheapest=[...gs].sort(byCost)[0];
 return {...f,selection:{lowestNominalCost:cheapest.id,maximumManaAtLowestNominalCost:manaMax.id,jointStatMaximumAtLowestNominalCost:joint?.id??null}};
});
const compactGroups=d.groups.map(g=>{
 const r=rows.get(g.representative);
 if(!r||!g.rowIds.includes(r.id)||g.rowIds.some(id=>rows.get(id)?.groupId!==g.id||seen.has(id)))throw Error('invalid-group-membership:'+g.id);
 for(const id of g.rowIds)seen.add(id);
 return {id:g.id,scenario:g.scenario,rank:g.rank,growthCount:g.growthCount,cost:g.cost,recoveryDays:g.recoveryDays,
  stats:g.stats,raw:g.raw,bonus:g.bonus,routeCount:g.rowIds.length,
  nondominated:scenarios.find(s=>s.scenario===g.scenario).nondominated.includes(g.id),
  representative:{rowId:r.id,trainingIds:r.trainingIds,growthSlots:r.growthSlots,conditionalPromotion:r.conditionalPromotion,
   promotions:r.trainingEffects.flatMap(t=>t.promotions.map(rank=>({before:t.id,rank}))),materialReceipt:r.materialReceipt,
   finalStateHash:r.finalStateHash}};
});
if(seen.size!==rows.size)throw Error('missing-group-membership');
const seq=new Map();
for(const r of [...d.rows,...d.failures]){
 const key=JSON.stringify(r.trainingIds);let entry=seq.get(key);
 if(!entry){entry={trainingIds:r.trainingIds,conditionalPromotion:r.conditionalPromotion,placements:[]};seq.set(key,entry);}
 entry.placements.push({rowId:r.id,growthSlot:r.growthSlots[0]??null,...(r.groupId?{groupId:r.groupId}:{failure:r.reason})});
}
const sequences=[...seq.values()].sort((a,b)=>a.trainingIds.length-b.trainingIds.length||a.trainingIds.join('|').localeCompare(b.trainingIds.join('|')));
for(const s of sequences){
 s.placements.sort((a,b)=>(a.growthSlot??-1)-(b.growthSlot??-1));
 if(s.placements.length!==s.trainingIds.length+2||s.placements.some((p,i)=>(p.growthSlot??-1)!==i-1))throw Error('missing-growth-placement');
}
if(sequences.length!==d.summary.sequences)throw Error('sequence-count-mismatch');
const result={schema:'ATLAS_HERBALIST_COMPACT_CATALOG_V1',comparisonFile:path.basename(args.input),comparisonSha256:sha,sourceMetadataSha256:d.sourceMetadataSha256,graphFile:d.graphFile,graphSha256:d.graphSha256,targetState:d.targetState,profileId:d.profileId,body:d.body,limits:d.limits,summary:d.summary,trainingCatalog:d.trainingCatalog,unavailable:d.unavailable,scenarios,groups:compactGroups,sequences,limitations:d.limitations,
 interpretation:'Growth slot null = no cap growth; 0 = before first training; n = after nth training. Each group references successful rows in the full replay ledger. Select within rank and growth assumptions; no global weighting or real-calendar optimization.'};
fs.writeFileSync(args.out+'.tmp',JSON.stringify(result)+'\n');fs.renameSync(args.out+'.tmp',args.out);
console.log(JSON.stringify({groups:compactGroups.length,sequences:sequences.length,placements:sequences.reduce((n,s)=>n+s.placements.length,0),bytes:fs.statSync(args.out).size}));
