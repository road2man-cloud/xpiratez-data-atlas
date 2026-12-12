import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
const candidate='e86e88b0c78e28ff599d3cfd7aa656f24562788c',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',local='D:/xpiratez-data-atlas';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const tree=new Map(git(['ls-tree','-r','-z',candidate]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const cache=new Map(),pending=new Map(),asyncExec=promisify(execFile),requests=[],serverErrors=[],httpErrors=[],consoleErrors=[],messages=[],diagnostics=[];
const result={schema:'XPZ_C_REV54_CHORT_REFERENCE_CONTRACT_V1',candidate,main,gate:tree.get('tools/check-atlas-completion-browser.mjs'),ok:false,scopeOnly:false,productionPublished:false};
async function exact(p){const h=tree.get(p);assert(h,p);if(cache.has(h))return cache.get(h);if(pending.has(h))return pending.get(h);
 const task=(async()=>{let b;try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}for(const l of [true,false]){if(b)break;try{const x=git([...(l?['-C',local]:[]),'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){try{const {stdout}=await asyncExec('git',['cat-file','blob',h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'buffer',env:{...process.env,GIT_NO_LAZY_FETCH:'0'}});if(hash(stdout)===h)b=stdout}catch{}}
 if(!b){const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const j=JSON.parse(stdout);assert.equal(j.sha,h);assert.equal(j.encoding,'base64');b=Buffer.from(j.content,'base64');assert.equal(b.length,j.size)}
 assert.equal(hash(b),h,p);cache.set(h,b);return b;})();pending.set(h,task);try{return await task}finally{pending.delete(h)}
}

const dir=path.resolve('XPZ-C-0001-rev54-score-exact-source-e86e88b0');
const copied=new Set();
async function copy(p){
 if(copied.has(p))return;copied.add(p);
 const bytes=await exact(p),out=path.join(dir,p);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,bytes);
 if(/\.(m?js)$/.test(p)){
  const code=bytes.toString('utf8');
  for(const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"]([.][^'"]+)['"]/g)){
   const dep=path.posix.normalize(path.posix.join(path.posix.dirname(p),m[1].split('?')[0]));if(tree.has(dep))await copy(dep);
  }
 }
}
try{
 for(const p of ['package.json','tools/check-soldier-origin-score-source-contract.mjs','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/data/soldier-origin-candidates.json'])await copy(p);
 const {pathToFileURL}=await import('node:url');
 const {checkOriginScoreSource}=await import(pathToFileURL(path.join(dir,'tools/check-soldier-origin-score-source-contract.mjs')).href);
 const source=checkOriginScoreSource();
 const out={schema:'XPZ_C_REV54_ORIGIN_SCORE_SOURCE_EXACT_V1',candidate,ok:true,source,assets:[...copied].map(p=>[p,tree.get(p)])};
 fs.writeFileSync('XPZ-C-0001-rev54-score-source-result.json',JSON.stringify(out,null,2)+'\n');
 console.log(JSON.stringify({ok:true,candidate,assets:copied.size,origins:source.origins,archive:source.archived,ordinary:source.ordinary,growthCount:source.growthCount,farmer:source.all['direct:STR_SOLDIER_PEASANT'].summary,catgirl:source.all['manufacture:STR_CATGIRL_WARRIOR_RECRUITMENT'].summary}));
}catch(e){console.error(e.stack);process.exitCode=1}
