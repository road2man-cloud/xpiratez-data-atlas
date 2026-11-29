// Publish the pinned V78 compact catalog, not a fresh simulation.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const input='campaign-career-v78-herbalist-catalog.json',ledger='campaign-career-v78-herbalist-comparison.json';
const out='public/soldiers/modern/herbalist-catalog-v78.json';
const sha=b=>createHash('sha256').update(b).digest('hex');
// Git checkouts may use CRLF. These JSON artifacts were generated with LF.
const canonical=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const source=canonical(input),d=JSON.parse(source);
if(d.schema!=='ATLAS_HERBALIST_COMPACT_CATALOG_V1'||d.comparisonFile!==ledger||
   sha(canonical(ledger))!==d.comparisonSha256||d.limits.gameCertified!==false||
   d.summary.attempts!==d.sequences.reduce((n,s)=>n+s.placements.length,0))throw Error('catalog-source-mismatch');
const payload=JSON.stringify({...d,publication:{catalogFile:input,catalogSha256:sha(source),version:'V78',nativeCertified:false}})+'\n';
if(process.argv.includes('--check')){
 if(canonical(out)!==payload)throw Error('public-herbalist-catalog-stale');
}else fs.writeFileSync(out,payload,'utf8');
console.log('Herbalist public catalog:',Buffer.byteLength(payload),'bytes');
