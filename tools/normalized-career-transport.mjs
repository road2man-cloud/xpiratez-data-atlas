// Lossless Git transport for the existing normalized career gzip archive.
// The producer and archive codec keep their existing binary format.
import {createReadStream,createWriteStream} from 'node:fs';
import {mkdtemp,readFile,writeFile,rename,rm,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export const MAX_PART_BYTES=64*1024*1024;
const format='ATLAS_CAREER_GZIP_PARTS_V1';
const hash=()=>createHash('sha256');
const digest=h=>h.digest('hex');
const validHash=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const partName=i=>`part-${String(i).padStart(6,'0')}.bin`;
const positive=n=>Number.isSafeInteger(n)&&n>0;
const ensure=(condition,message)=>{if(!condition)throw Error(message);};
export function validateCareerTransport(m){
 ensure(m?.format===format&&positive(m.bytes)&&validHash(m.sha256),'Invalid archive manifest');
 ensure(positive(m.partBytes)&&m.partBytes<=MAX_PART_BYTES,'Invalid part size');
 ensure(Array.isArray(m.parts)&&m.parts.length===Math.ceil(m.bytes/m.partBytes)&&m.parts.length<=1000000,'Invalid part count');
 for(const [i,p] of m.parts.entries()){
  ensure(p?.name===partName(i)&&p.bytes===Math.min(m.partBytes,m.bytes-i*m.partBytes)&&validHash(p.sha256),'Invalid part '+i);
 }
 return m;
}
export async function splitCareerTransport(file,directory,{partBytes=MAX_PART_BYTES}={}){
 ensure(positive(partBytes)&&partBytes<=MAX_PART_BYTES,'Invalid part size');
 const before=await stat(file);
 ensure(before.isFile()&&positive(before.size)&&Math.ceil(before.size/partBytes)<=1000000,'Invalid archive size');
 const stage=await mkdtemp(join(dirname(resolve(directory)),'.career-split-'));
 try{
  const whole=hash(),parts=[];
  for(let start=0,i=0;start<before.size;start+=partBytes,i++){
   const bytes=Math.min(partBytes,before.size-start),name=partName(i),h=hash();let seen=0;
   await pipeline(createReadStream(file,{start,end:start+bytes-1}),async function*(source){for await(const b of source){seen+=b.length;h.update(b);whole.update(b);yield b;}},createWriteStream(join(stage,name),{flags:'wx'}));
   ensure(seen===bytes,'Archive changed during split');parts.push({name,bytes,sha256:digest(h)});
  }
  const after=await stat(file);
  ensure(['size','mtimeMs','ctimeMs','ino','dev'].every(k=>before[k]===after[k]),'Archive changed during split');
  const manifest=validateCareerTransport({format,bytes:before.size,sha256:digest(whole),partBytes,parts});
  await writeFile(join(stage,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
  // Destination must be new; never replace an existing nonempty generation.
  await rename(stage,directory);
  return manifest;
 }finally{await rm(stage,{recursive:true,force:true});}
}
export async function joinCareerTransport(directory,file){
 const manifest=validateCareerTransport(JSON.parse(await readFile(join(directory,'manifest.json'),'utf8')));
 const stage=await mkdtemp(join(dirname(resolve(file)),'.career-join-'));
 const output=join(stage,'archive.gz'),whole=hash();let seen=0;
 try{
  await pipeline(async function*(){for(const p of manifest.parts){const h=hash();let size=0;
   for await(const b of createReadStream(join(directory,p.name))){size+=b.length;seen+=b.length;ensure(size<=p.bytes,'Oversized part '+p.name);h.update(b);whole.update(b);yield b;}
   ensure(size===p.bytes&&digest(h)===p.sha256,'Part digest mismatch '+p.name);
  }}(),createWriteStream(output,{flags:'wx'}));
  ensure(seen===manifest.bytes&&digest(whole)===manifest.sha256,'Archive digest mismatch');
  await rename(output,file);
  return manifest;
 }finally{await rm(stage,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [command,source,target]=process.argv.slice(2);
 ensure(process.argv.length===5&&['split','join'].includes(command),'Usage: normalized-career-transport.mjs split ARCHIVE DIR | join DIR ARCHIVE');
 const m=await (command==='split'?splitCareerTransport(source,target):joinCareerTransport(source,target));
 console.log(JSON.stringify({format:m.format,bytes:m.bytes,sha256:m.sha256,parts:m.parts.length}));
}
