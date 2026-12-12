import assert from 'node:assert/strict';
import cp from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const original=cp.execFileSync;
const sha=b=>createHash('sha256').update(b).digest('hex');
const blobHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const prefix='repos/road2man-cloud/xpiratez-data-atlas/';
const repos=['D:/workspace/xpz-c-repro-67f89425.git','D:/xpiratez-data-atlas'];
export function offlineApi(path){
 const m=/^repos\/road2man-cloud\/xpiratez-data-atlas\/git\/blobs\/([a-f0-9]{40})$/.exec(path);
 if(m){
  for(const repo of repos){
   let b;
   try{b=original('git',['-C',repo,'cat-file','blob',m[1]],{env:{...process.env,GIT_NO_LAZY_FETCH:'1'},maxBuffer:192*1024*1024,timeout:90000,stdio:['ignore','pipe','pipe']});}catch{continue;}
   assert.equal(blobHash(b),m[1]);
   if(m[1]==='7b6de4c255e9fb712990fb8ffc92467cb2b8fb12')assert.equal(sha(b),'63616d795e0005b4fe7d568e04e1bb3f3ac570f283c5ba3327718887e70d2310');
   return Buffer.from(JSON.stringify({sha:m[1],size:b.length,encoding:'base64',content:b.toString('base64')}));
  }
  throw Error('OFFLINE_MISSING_BLOB '+m[1]);
 }
 if(path===prefix+'actions/artifacts/16080087626/zip'){
  let b;try{b=readFileSync(new URL('alt4-foundation-16080087626.zip',import.meta.url));}catch{throw Error('OFFLINE_MISSING_ARTIFACT 16080087626');}
  assert.equal(sha(b),'3bd09e8856ef3e4e158a2ac19d878d60e47db69f2fd52b937641c92ea346e0b3');return b;
 }
 const native=/^repos\/MeridianOXC\/OpenXcom\/contents\/(src\/[A-Za-z0-9_./-]+)\?ref=(f0134ef8065799c7723953d64b565f7832bfd782)$/.exec(path);
 if(native&&!native[1].split('/').includes('..')){
  const repo='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022';
  const args=['-c','safe.directory='+repo,'-C',repo];
  const pin=native[2]+':'+native[1];
  const gitOpts={env:{...process.env,GIT_NO_LAZY_FETCH:'1'},maxBuffer:192*1024*1024,timeout:90000,stdio:['ignore','pipe','pipe']};
  const id=original('git',[...args,'rev-parse',pin],gitOpts).toString().trim();
  const b=original('git',[...args,'cat-file','blob',id],gitOpts);
  assert.equal(blobHash(b),id);
  return Buffer.from(JSON.stringify({sha:id,size:b.length,encoding:'base64',content:b.toString('base64')}));
 }
 throw Error('OFFLINE_UNSUPPORTED_ENDPOINT '+path);
}
export function install(){
 cp.execFileSync=function(file,args,opts){if(file!=='gh')return original.apply(this,arguments);assert(Array.isArray(args)&&args.length===2&&args[0]==='api'&&typeof args[1]==='string');return offlineApi(args[1]);};
 syncBuiltinESMExports();
}
install();
