// Git tree adapter for the unchanged gzip archive. No game or codec changes.
import {execFileSync,spawnSync} from 'node:child_process';
import {openSync,closeSync} from 'node:fs';
import {mkdtemp,writeFile,readFile,stat,rename,rm} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {MAX_PART_BYTES,splitCareerTransport,joinCareerTransport,validateCareerTransport} from './normalized-career-transport.mjs';
const git=(args,options={})=>execFileSync('git',args,{encoding:'utf8',stdio:['pipe','pipe','pipe'],...options}).trim();
const ensure=(ok,message)=>{if(!ok)throw Error(message);};
const paths=base=>{
 ensure(/^(public\/)?data\/soldier-career-normalized-v1[.]json[.]gz$/.test(base),'Invalid career archive path');
 return {legacy:base,parts:base.replace(/[.]json[.]gz$/,'.parts')};
};
const treeRef=ref=>git(['rev-parse','--verify','--end-of-options',ref+'^{tree}']);
function find(tree,path){
 try{return git(['rev-parse','--verify','-q',tree+':'+path]);}
 catch(e){if(e.status===1)return null;throw e;}
}
function locate(tree,base){
 const {legacy,parts}=paths(base),old=find(tree,legacy),split=find(tree,parts);
 ensure(!(old&&split),'Ambiguous legacy and split archive');
 if(old)ensure(git(['cat-file','-t',old])==='blob','Invalid legacy archive object');
 if(split)ensure(git(['cat-file','-t',split])==='tree','Invalid parts archive object');
 return {legacy,parts,old,split,identity:split?'parts:'+split:old?'gzip:'+old:'missing'};
}
export function careerGitIdentity(ref,base){return locate(treeRef(ref),base).identity;}
function copyBlob(sha,file){
 const fd=openSync(file,'wx');
 try{
  const child=spawnSync('git',['cat-file','blob',sha],{stdio:['ignore',fd,'pipe']});
  if(child.error)throw child.error;
  ensure(child.status===0,'Git blob read failed: '+String(child.stderr));
 }finally{closeSync(fd);}
}
export async function restoreCareerGit(ref,base,output){
 const tree=treeRef(ref),info=locate(tree,base);
 ensure(info.identity!=='missing','Career archive not found');
 const work=await mkdtemp(join(dirname(resolve(output)),'.career-git-restore-'));
 try{
  if(info.old){const file=join(work,'archive.gz');copyBlob(info.old,file);await rename(file,output);}
  else{
   const manifest=validateCareerTransport(JSON.parse(git(['show',tree+':'+info.parts+'/manifest.json'])));
   const actual=git(['ls-tree','--name-only','-z',info.split]).split('\0').filter(Boolean).sort();
   const expected=['manifest.json',...manifest.parts.map(p=>p.name)].sort();
   ensure(JSON.stringify(actual)===JSON.stringify(expected),'Unexpected archive tree entries');
   await writeFile(join(work,'manifest.json'),JSON.stringify(manifest));
   for(const p of manifest.parts){
    const sha=find(tree,info.parts+'/'+p.name);
    ensure(sha&&Number(git(['cat-file','-s',sha]))===p.bytes,'Git part size mismatch '+p.name);
    copyBlob(sha,join(work,p.name));
   }
   await joinCareerTransport(work,output);
  }
  return info.identity;
 }finally{await rm(work,{recursive:true,force:true});}
}
// Caller supplies a temporary index initialized to the intended parent tree.
// Remove the entire preceding representation, then stage exactly one new one.
export async function stageCareerGit(file,base,{partBytes=MAX_PART_BYTES}={}){
 ensure(process.env.GIT_INDEX_FILE,'Refusing to stage archive in the ordinary Git index');
 ensure(Number.isSafeInteger(partBytes)&&partBytes>0&&partBytes<=MAX_PART_BYTES,'Invalid part limit');
 const {legacy,parts}=paths(base),size=(await stat(file)).size;
 ensure(Number.isSafeInteger(size)&&size>0,'Invalid archive size');
 const work=await mkdtemp(join(tmpdir(),'career-git-stage-'));
 try{
  let entries;
  if(size<=partBytes)entries=[[legacy,file]];
  else{
   const directory=join(work,'parts'),manifest=await splitCareerTransport(file,directory,{partBytes});
   entries=[['manifest.json',join(directory,'manifest.json')],...manifest.parts.map(p=>[p.name,join(directory,p.name)])].map(([name,local])=>[parts+'/'+name,local]);
  }
  // Hash every new object before changing the index. Never write an oversized blob.
  const blobs=[];
  for(const [path,local] of entries){
   ensure((await stat(local)).size<=MAX_PART_BYTES,'Oversized Git blob '+path);
   blobs.push([path,git(['hash-object','-w',local])]);
  }
  const obsolete=execFileSync('git',['ls-files','-z','--',legacy,parts],{stdio:['ignore','pipe','pipe']});
  if(obsolete.length)git(['update-index','--force-remove','-z','--stdin'],{input:obsolete});
  for(const [path,sha] of blobs)git(['update-index','--add','--cacheinfo','100644',sha,path]);
  return careerGitIdentity(git(['write-tree']),base);
 }finally{await rm(work,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [command,first,base,output]=process.argv.slice(2);
 ensure((['identity','stage'].includes(command)&&process.argv.length===5)||(command==='restore'&&process.argv.length===6),'Usage: normalized-career-git-transport.mjs identity REF PATH | stage FILE PATH | restore REF PATH OUTPUT');
 console.log(command==='identity'?careerGitIdentity(first,base):command==='stage'?await stageCareerGit(first,base):await restoreCareerGit(first,base,output));
}
