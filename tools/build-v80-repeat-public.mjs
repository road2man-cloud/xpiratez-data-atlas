import fs from 'node:fs';
import {createHash} from 'node:crypto';
const input='campaign-career-v80-herbalist-nepotism-repeat.json',out='public/soldiers/modern/herbalist-repeat-v80.json';
const source=fs.readFileSync(input,'utf8').replace(/\r\n/g,'\n'),d=JSON.parse(source);
if(d.schema!=='ATLAS_HERBALIST_NEPOTISM_REPEAT_V1'||d.limits.gameCertified!==false||d.rows.length+d.failures.length!==d.summary.attempts)throw Error('repeat-source-invalid');
const rows=d.rows.map(({id,family,count,cost,recoveryDays,finalRank,raw,bonus,stats,finalStateHash})=>({id,family,count,cost,recoveryDays,finalRank,raw,bonus,stats,finalStateHash}));
const payload=JSON.stringify({schema:'ATLAS_HERBALIST_REPEAT_PUBLIC_V1',sourceFile:input,sourceSha256:createHash('sha256').update(source).digest('hex'),sourceCommit:d.sourceCommit,graphSha256:d.graphSha256,targetState:d.targetState,limits:d.limits,summary:d.summary,summaries:d.summaries,families:d.families,rows,failures:d.failures,limitations:d.limitations})+'\n';
if(process.argv.includes('--check')){
 if(fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n')!==payload)throw Error('repeat-public-stale');
}else fs.writeFileSync(out,payload);
console.log('Repeat public catalog:',Buffer.byteLength(payload),'bytes');
