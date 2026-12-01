// Node adapter for the shared browser/producer career archive codec.
import {createReadStream,createWriteStream} from 'node:fs';
import {createGunzip,createGzip} from 'node:zlib';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {readCareerArchive,iterateCareerArchive,encodeCareerArchive,decodeCareerBytes} from '../public/soldiers/modern/normalized-career-archive.js';
async function readGzip(source,options){
 const stream=source.pipe(createGunzip());
 source.on('error',error=>stream.destroy(error));
 try{return await readCareerArchive(decodeCareerBytes(stream),options);}
 finally{stream.destroy();source.destroy();}
}
export const readCareerArchiveFile=(file,options)=>readGzip(createReadStream(file),options);
export const readCareerArchiveBytes=(bytes,options)=>readGzip(Readable.from([bytes]),options);
export async function* iterateCareerArchiveFile(file,options){
 const source=createReadStream(file),stream=source.pipe(createGunzip());
 source.on('error',error=>stream.destroy(error));
 try{yield* iterateCareerArchive(decodeCareerBytes(stream),options);}
 finally{stream.destroy();source.destroy();}
}
export async function writeCareerArchiveFile(file,pack){
 await pipeline(Readable.from(encodeCareerArchive(pack)),createGzip({level:6}),createWriteStream(file));
}
// Compact identity projection for merging/publishing checks; never a replay substitute.
export const careerIdentity=(_section,_key,v)=>v&&({hash:v.hash,origin:v.origin,body:v.body,order:v.order,kind:v.kind,tries:v.tries});
