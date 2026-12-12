import assert from 'node:assert/strict';
import cp from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import './alt4-offline-gh-preload-native-v2.mjs';
const original=cp.execFileSync;
const dir=new URL('./.alt4-pinned-blob-cache/',import.meta.url);
mkdirSync(dir,{recursive:true});
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const root='D:/workspace/xpz-c-repro-67f89425.git';
const base='ba7b60805fe0bb059717d239ad7507fd4175cd45';
const opts={maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['ignore','pipe','pipe']};
const raw=original('git',['-C',root,'ls-tree','-r','-z',base],opts);
const tree=new Map();
for(const row of raw.toString('utf8').split('\0')){const m=/^\d+ blob ([a-f0-9]{40})\t([\s\S]+)$/.exec(row);if(m)tree.set(m[2],m[1]);}
assert(tree.size>0);
let treeHits=0,diskHits=0,misses=0;
cp.execFileSync=function(file,args,options){
 if(file==='git'&&Array.isArray(args)&&args[0]==='-C'&&args[1]===root&&args[2]==='rev-parse'&&args[3]?.startsWith(base+':')){
  const id=tree.get(args[3].slice(base.length+1));if(id){treeHits++;return Buffer.from(id+'\n');}
 }
 if(file==='git'&&Array.isArray(args)&&args[0]==='-C'&&[root,'D:/xpiratez-data-atlas'].includes(args[1])&&args[2]==='cat-file'&&args[3]==='blob'&&/^[a-f0-9]{40}$/.test(args[4]??'')){
  const id=args[4],path=new URL(id,dir);
  if(existsSync(path)){const b=readFileSync(path);assert.equal(sha(b),id,'cache corruption');diskHits++;return b;}
  const b=original.apply(this,arguments);assert.equal(sha(b),id);try{writeFileSync(path,b,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}misses++;return b;
 }
 return original.apply(this,arguments);
};
syncBuiltinESMExports();
console.log('ALT4 PINNED TREE '+tree.size);
process.on('exit',()=>console.log('ALT4 CACHE '+JSON.stringify({treeHits,diskHits,misses})));
