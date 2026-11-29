import fs from 'node:fs';
import {createHash} from 'node:crypto';
const input='campaign-career-v82-herbalist-partial-growth.json',out='public/soldiers/modern/herbalist-partial-v82.json';
const bytes=fs.readFileSync(input,'utf8').replace(/\r\n/g,'\n'),d=JSON.parse(bytes);
if(d.schema!=='ATLAS_HERBALIST_PARTIAL_GROWTH_V1'||d.limits.gameCertified!==false||d.rows.length!==d.summary.rows||
 d.groups.length!==d.summary.groups||d.groups.reduce((n,g)=>n+g.rowIds.length,0)!==d.rows.length)throw Error('partial-growth-source-invalid');
const rows=new Map(d.rows.map(r=>[r.id,r]));
const groups=d.groups.map(({rowIds,representative,...g})=>{
 const r=rows.get(representative);
 if(!r||r.groupId!==g.id||!rowIds.includes(r.id)||rowIds.some(id=>rows.get(id)?.groupId!==g.id))throw Error('partial-growth-group-reference-invalid');
 return {...g,stateCount:rowIds.length,representative:{rowId:r.id,trainingIds:r.trainingIds,missionEvents:r.missionEvents,
  suffix:r.suffix,materialReceipt:r.materialReceipt,finalStateHash:r.finalStateHash}};
});
const failures={};
for(const f of d.failures){const key=f.reason||'unknown';failures[key]=(failures[key]||0)+1;}
const payload=JSON.stringify({schema:'ATLAS_HERBALIST_PARTIAL_PUBLIC_V1',sourceFile:input,sourceSha256:createHash('sha256').update(bytes).digest('hex'),
 graphFile:d.graphFile,graphSha256:d.graphSha256,targetState:d.targetState,birthEvidence:d.birthEvidence,
 missionGrowthEvidence:d.missionGrowthEvidence,limits:d.limits,summary:d.summary,counters:d.counters,candidates:d.candidates,
 profiles:d.profiles.map(p=>({id:p.id,label:p.label,missions:p.missions})),scenarios:d.scenarios,groups,failures,limitations:d.limitations})+'\n';
if(process.argv.includes('--check')){if(fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n')!==payload)throw Error('partial-growth-public-stale');}
else fs.writeFileSync(out,payload);
console.log('V82 partial-growth public catalog:',Buffer.byteLength(payload),'bytes');
