import fs from 'node:fs';
import {createHash} from 'node:crypto';
const input='campaign-career-v81-herbalist-birth-growth.json',out='public/soldiers/modern/herbalist-birth-v81.json';
const bytes=fs.readFileSync(input,'utf8').replace(/\r\n/g,'\n'),d=JSON.parse(bytes);
if(d.schema!=='ATLAS_HERBALIST_BIRTH_GROWTH_V1'||d.limits.gameCertified!==false||d.rows.length!==d.summary.rows||d.groups.length!==d.summary.groups)throw Error('birth catalog source invalid');
const rows=new Map(d.rows.map(r=>[r.id,r])),groups=d.groups.map(({rowIds,representative,...g})=>{
 const r=rows.get(representative);
 if(!r||r.groupId!==g.id||!rowIds.includes(r.id)||rowIds.some(id=>rows.get(id)?.groupId!==g.id))throw Error('group reference invalid');
 return {...g,routeCount:rowIds.length,representative:{rowId:r.id,trainingIds:r.trainingIds,growthSlots:r.growthSlots,suffix:r.suffix,materialReceipt:r.materialReceipt,finalStateHash:r.finalStateHash}};
});
const payload=JSON.stringify({schema:'ATLAS_HERBALIST_BIRTH_PUBLIC_V1',sourceFile:input,sourceSha256:createHash('sha256').update(bytes).digest('hex'),graphSha256:d.graphSha256,targetState:d.targetState,birthVectors:d.birthEvidence.vectors,limits:d.limits,summary:d.summary,counters:d.counters,candidates:d.candidates,scenarios:d.scenarios,groups,limitations:d.limitations})+'\n';
if(process.argv.includes('--check')){if(fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n')!==payload)throw Error('public birth catalog stale');}
else fs.writeFileSync(out,payload);
console.log('V81 birth public catalog:',Buffer.byteLength(payload),'bytes');
