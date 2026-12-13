import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs';
const repo='D:/workspace/xpz-c-repro-67f89425.git',base='ba7b60805fe0bb059717d239ad7507fd4175cd45';
const dir=new URL('./.alt4-pinned-blob-cache/',import.meta.url);mkdirSync(dir,{recursive:true});
const opts={maxBuffer:256*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}};
const git=(args,extra={})=>execFileSync('git',['-c','safe.directory='+repo,'-C',repo,...args],{...opts,...extra});
const rows=git(['ls-tree','-r','-l','-z',base,'public']).toString().split('\0');
const chosen=new Map();
for(const row of rows){const m=/^\d+ blob ([a-f0-9]{40}) +([0-9]+)\t(.+)$/.exec(row);if(!m)continue;
const [,id,size,p]=m;if(!(/^public\/soldiers\/modern\/.*\.(?:js|mjs)$/.test(p)||/^public\/research-v2\/forward\/.*\.(?:js|mjs)$/.test(p)||/^public\/[^/]+\.js$/.test(p)||/^public\/data\/(?:soldiers-modern-|soldier-source-catalog|branch-soldier-results|soldier-origin-)/.test(p)))continue;
if(!existsSync(new URL(id,dir)))chosen.set(id,Number(size));}
const batches=[];let batch=[],size=0;for(const [id,n] of chosen){if(batch.length&&(size+n>32*1024*1024||batch.length>=64)){batches.push(batch);batch=[];size=0;}batch.push(id);size+=n;}if(batch.length)batches.push(batch);
let written=0,bytes=0,missing=[];
for(const ids of batches){const buf=git(['cat-file','--batch'],{input:ids.join('\n')+'\n'});let off=0;
for(const id of ids){const end=buf.indexOf(10,off);assert(end>=off);const line=buf.subarray(off,end).toString();off=end+1;if(line===id+' missing'){missing.push(id);continue;}const [hash,kind,len]=line.split(' ');assert.equal(hash,id);assert.equal(kind,'blob');const n=Number(len);assert.equal(n,chosen.get(id));const b=buf.subarray(off,off+n);off+=n;assert.equal(buf[off++],10);assert.equal(createHash('sha1').update('blob '+n+'\0').update(b).digest('hex'),id);const path=new URL(id,dir);try{writeFileSync(path,b,{flag:'wx'});written++;bytes+=n;}catch(e){if(e.code!=='EEXIST')throw e;}}assert.equal(off,buf.length);}
const result={schema:'ALT4_PINNED_BATCH_WARM_V1',base,selected:chosen.size,batches:batches.length,written,bytes,missing};
writeFileSync(new URL('alt4-pinned-batch-warm-v1-result.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
