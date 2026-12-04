import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,unlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {randomBytes} from 'node:crypto';
import {splitCareerTransport,joinCareerTransport,validateCareerTransport,MAX_PART_BYTES} from './normalized-career-transport.mjs';
async function fixture(fn){const d=await mkdtemp(join(tmpdir(),'career-parts-test-'));try{
 const original=randomBytes(8192),input=join(d,'source.gz'),parts=join(d,'parts'),output=join(d,'restored.gz');
 const compressed=gzipSync(original);await writeFile(input,compressed);
 const manifest=await splitCareerTransport(input,parts,{partBytes:1024});
 await fn({original,compressed,input,parts,output,manifest});
 }finally{await rm(d,{recursive:true,force:true});}}
test('lossless multi-part gzip, bounded parts and exact final bytes',()=>fixture(async f=>{
 assert.ok(f.manifest.parts.length>1);assert.ok(f.manifest.parts.every(p=>p.bytes<=1024));
 assert.deepEqual(await joinCareerTransport(f.parts,f.output),f.manifest);
 const result=await readFile(f.output);assert.deepEqual(result,f.compressed);assert.deepEqual(gunzipSync(result),f.original);
}));
test('missing or corrupted part never replaces existing output',()=>fixture(async f=>{
 const keep=Buffer.from('previous valid output');await writeFile(f.output,keep);
 const path=join(f.parts,f.manifest.parts[0].name);const original=await readFile(path);const corrupted=Buffer.from(original);corrupted[0]^=1;await writeFile(path,corrupted);
 await assert.rejects(joinCareerTransport(f.parts,f.output),/digest mismatch/);assert.deepEqual(await readFile(f.output),keep);
 await unlink(path);await assert.rejects(joinCareerTransport(f.parts,f.output),/ENOENT/);assert.deepEqual(await readFile(f.output),keep);
}));
test('reject traversal, reordered parts, oversized part limit, incorrect aggregate digest',()=>fixture(async f=>{
 for(const patch of [{partBytes:MAX_PART_BYTES+1},{parts:[{...f.manifest.parts[0],name:'../escape'},...f.manifest.parts.slice(1)]},{parts:[...f.manifest.parts].reverse()}])assert.throws(()=>validateCareerTransport({...f.manifest,...patch}));
 await writeFile(join(f.parts,'manifest.json'),JSON.stringify({...f.manifest,sha256:'0'.repeat(64)}));
 await assert.rejects(joinCareerTransport(f.parts,f.output),/Archive digest mismatch/);
}));
test('refuse to overwrite a nonempty existing generation',()=>fixture(async f=>{
 await assert.rejects(splitCareerTransport(f.input,f.parts,{partBytes:1024}));
 await joinCareerTransport(f.parts,f.output);assert.deepEqual(await readFile(f.output),f.compressed);
}));
