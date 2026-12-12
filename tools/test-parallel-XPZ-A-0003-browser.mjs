import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {CareerStreamSHA256,openCareerTransport} from '../public/soldiers/modern/normalized-career-browser-transport.js';
const hash=b=>createHash('sha256').update(b).digest('hex');
const base='/data/soldier-career-normalized-v1';
const raw=Buffer.from(JSON.stringify({schema:'ATLAS_CAREER_NORMALIZED_V2',rows:{a:{actions:['research','acquire'],text:'sample'}},carryover:{b:{actions:['train']}}}));
const gz=gzipSync(raw);
const format='ATLAS_CAREER_TRANSPORT_SELECTOR_V1';
function fixture(kind='parts'){
 const partBytes=13,files=new Map(),calls=[];
 const manifest={format:'ATLAS_CAREER_GZIP_PARTS_V1',bytes:gz.length,partBytes,sha256:hash(gz),parts:[]};
 for(let i=0,at=0;at<gz.length;i++,at+=partBytes){const b=gz.subarray(at,at+partBytes),name='part-'+String(i).padStart(6,'0')+'.bin';manifest.parts.push({name,bytes:b.length,sha256:hash(b)});files.set(base+'.parts/'+name,b);}
 const selector={format,kind,...(kind==='parts'?{manifest}:{})};
 if(kind==='gzip')files.set(base+'.json.gz',gz);
 const fetcher=async url=>{calls.push(url);if(url===base+'.transport.json')return Response.json(selector);return files.has(url)?new Response(files.get(url)):new Response(null,{status:404});};
 return {manifest,selector,files,calls,fetcher};
}
async function decode(f,opts={}){const stream=await openCareerTransport(base,{fetcher:f.fetcher,...opts});if(!stream)return null;const chunks=[];for await(const b of stream)chunks.push(b);return Buffer.concat(chunks);}
test('incremental SHA256 matches Node at padding and chunk boundaries',()=>{
 for(const n of [0,1,55,56,63,64,65,127,128,129,1024,65537]){const bytes=randomBytes(n),h=new CareerStreamSHA256();for(let at=0;at<n;at+=17)h.update(bytes.subarray(at,at+17));assert.equal(h.digest(),hash(bytes));}
});
test('split gzip restores exact bytes through native stream',async()=>{const f=fixture();assert.deepEqual(await decode(f),raw);assert.deepEqual(f.calls,[base+'.transport.json',...f.manifest.parts.map(p=>base+'.parts/'+p.name)]);});
test('legacy gzip and missing selector do not probe absent formats',async()=>{const a=fixture('gzip'),b=fixture('missing');assert.deepEqual(await decode(a),raw);assert.deepEqual(a.calls,[base+'.transport.json',base+'.json.gz']);assert.equal(await decode(b),null);assert.deepEqual(b.calls,[base+'.transport.json']);});
test('fallback inflater receives complete verified compressed bytes',async()=>{const f=fixture();assert.deepEqual(await decode(f,{streaming:false,inflate:async b=>{assert.equal(hash(b),hash(gz));return gunzipSync(b);}}),raw);});
test('damaged, absent and oversized parts fail closed',async()=>{for(const kind of ['damaged','absent','oversized','truncated']){const f=fixture(),key=base+'.parts/'+f.manifest.parts[0].name,b=f.files.get(key);if(kind==='absent')f.files.delete(key);else if(kind==='oversized')f.files.set(key,Buffer.concat([b,Buffer.from([1])]));else if(kind==='truncated')f.files.set(key,b.subarray(1));else{const bad=Buffer.from(b);bad[0]^=1;f.files.set(key,bad);}await assert.rejects(()=>decode(f));}});
test('invalid manifest, path traversal and whole digest mismatch fail closed',async()=>{for(const kind of ['order','path','whole','size']){const f=fixture();if(kind==='order')f.manifest.parts.reverse();else if(kind==='path')f.manifest.parts[0].name='../manifest.json';else if(kind==='whole')f.manifest.sha256='0'.repeat(64);else f.manifest.partBytes=64*1024*1024+1;await assert.rejects(()=>decode(f));}});
