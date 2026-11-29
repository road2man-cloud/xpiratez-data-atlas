import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {buildPublicSpecimenCandidates} from './vo2-public-specimen-candidates-core.mjs';
const opt=(key,fallback)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3)||fallback;
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const manifestBytes=fs.readFileSync(opt('manifest','public/ruleset/manifest.json'));
const index=buildPublicSpecimenCandidates({manifest:JSON.parse(manifestBytes),manifestHash:createHash('sha256').update(manifestBytes).digest('hex'),
 inventory:read(opt('inventory','public/research-v2/forward/specimen-target-inventory-v18.json')),
 items:read(opt('items','public/data/items-v2-index.json')),research:read(opt('research','public/data/research-v2-index.json')),
 manufacture:read(opt('manufacture','public/data/manufacture-v2-index.json'))});
const out=opt('out','public/research-v2/forward/specimen-public-candidates-v18.json');
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(index)+'\n');
console.log('PUBLIC_SPECIMEN_CANDIDATES_SUMMARY '+JSON.stringify(index.summary));
