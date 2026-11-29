import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as adapter from '../public/research-v2/forward/forward-core.js';
import {advanceRootRouteBatch} from '../public/research-v2/forward/root-route-batch.mjs';
const read=p=>JSON.parse(fs.existsSync(p)&&fs.statSync(p).size>0?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz')));
const option=(name,fallback)=>process.argv.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3)??fallback;
const data=adapter.prepareForwardData(read('public/data/soldiers-modern-index.json'),read('public/data/soldier-source-catalog.json'));
const checkpoint=option('checkpoint',null),previous=checkpoint?JSON.parse(fs.readFileSync(checkpoint,'utf8')):null;
const result=advanceRootRouteBatch(data,adapter,previous,{maxDepth:Number(option('depth','24')),
 additionalNodes:Number(option('nodes','96')),assumeRootFunctions:process.argv.includes('--assume-root-functions'),
 selection:option('selection','coverage'),
 deduplicate:process.argv.includes('--deduplicate'),
 awardKinds:option('awards','').split(',').filter(Boolean),
 campaignDifficulty:option('difficulty','')===''?null:Number(option('difficulty','')),
 contextual:process.argv.includes('--contextual'),
 initialFunctions:option('initial-functions','').split(',').filter(Boolean),
 rootIds:option('roots','').split(',').filter(Boolean).length?option('roots','').split(',').filter(Boolean):null,
 engineRevision:option('engine-revision',previous?.engineRevision??'v1')});
result.sourceResearchCount=Object.keys(data.researchRules).length;
const out=option('out','build/research-forward/root-routes.json');
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result)+'\n');
console.log('ROOT_PRODUCTION_SUMMARY '+JSON.stringify(result.summary));
