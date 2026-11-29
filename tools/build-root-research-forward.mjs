import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as adapter from '../public/research-v2/forward/forward-core.js';
import {produceRootRoutes} from '../public/research-v2/forward/root-route-producer.mjs';
const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz')));
const option=(name,fallback)=>process.argv.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3)??fallback;
const raw=read('public/data/soldiers-modern-index.json');
const catalog=read('public/data/soldier-source-catalog.json');
const data=adapter.prepareForwardData(raw,catalog);
const result=produceRootRoutes(data,adapter,{
 maxDepth:Number(option('depth','24')),maxNodes:Number(option('nodes','96')),width:Number(option('width','2')),
 assumeRootFunctions:process.argv.includes('--assume-root-functions')
});
result.sourceResearchCount=Object.keys(data.researchRules).length;
const out=option('out','build/research-forward/root-routes.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
console.log('ROOT_PRODUCTION_SUMMARY '+JSON.stringify(result.summary));
if(!result.summary.producedRoots)process.exitCode=1;
