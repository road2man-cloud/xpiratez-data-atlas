import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSupplyV24} from './vo2-supply-admission-v24.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const raw=fs.readFileSync('public/data/supply-gate-projection-v24.json','utf8'),digest=s=>createHash('sha256').update(s).digest('hex');
const result=compileSupplyV24({projection:JSON.parse(raw),projectionSha256:digest(raw),digest,manufacture:read('public/data/manufacture-v2-index.json'),items:read('public/data/items-v2-index.json'),research:read('public/data/research-v2-index.json'),gaps:read('public/research-v2/forward/research-gaps-v23.json')});
const file='public/data/supply-admission-v24.json',content=JSON.stringify(result)+'\n';
if(process.argv.includes('--check')){if(fs.readFileSync(file,'utf8')!==content)throw Error('V24 compiled output mismatch');}else fs.writeFileSync(file,content);
console.log('SUPPLY_ADMISSION_V24_SUMMARY '+JSON.stringify(result.summary));
