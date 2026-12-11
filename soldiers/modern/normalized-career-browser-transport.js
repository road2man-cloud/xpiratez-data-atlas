// A publication selector prevents probing absent legacy/part URLs. The archive codec is unchanged.
const SELECTOR='ATLAS_CAREER_TRANSPORT_SELECTOR_V1';
const PARTS='ATLAS_CAREER_GZIP_PARTS_V1';
const MAX=64*1024*1024;
const check=(ok,message)=>{if(!ok)throw Error(message);};
const positive=n=>Number.isSafeInteger(n)&&n>0;
const validHash=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const sha=async bytes=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
// Incremental SHA-256 for the whole compressed stream; Web Crypto has no incremental digest API.
const K=Uint32Array.from([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const rotr=(x,n)=>(x>>>n)|(x<<(32-n));
export class CareerStreamSHA256{
 constructor(){this.h=Uint32Array.from([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);this.w=new Uint32Array(64);this.tail=new Uint8Array(64);this.used=0;this.bytes=0;this.done=false;}
 block(v,at){
  const w=this.w;
  for(let i=0;i<16;i++)w[i]=v.getUint32(at+4*i);
  for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(rotr(x,7)^rotr(x,18)^(x>>>3))+w[i-7]+(rotr(y,17)^rotr(y,19)^(y>>>10)))>>>0;}
  let [a,b,c,d,e,f,g,h]=this.h;
  for(let i=0;i<64;i++){const t1=(h+(rotr(e,6)^rotr(e,11)^rotr(e,25))+((e&f)^(~e&g))+K[i]+w[i])>>>0,t2=((rotr(a,2)^rotr(a,13)^rotr(a,22))+((a&b)^(a&c)^(b&c)))>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
  const out=[a,b,c,d,e,f,g,h];for(let i=0;i<8;i++)this.h[i]=(this.h[i]+out[i])>>>0;
 }
 update(bytes){
  check(!this.done&&bytes instanceof Uint8Array&&Number.isSafeInteger(this.bytes+bytes.length),'Invalid SHA-256 input');this.bytes+=bytes.length;let at=0;
  if(this.used){const n=Math.min(64-this.used,bytes.length);this.tail.set(bytes.subarray(0,n),this.used);this.used+=n;at=n;if(this.used===64){this.block(new DataView(this.tail.buffer),0);this.used=0;}}
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for(;at+64<=bytes.length;at+=64)this.block(view,at);
  if(at<bytes.length){this.tail.set(bytes.subarray(at),0);this.used=bytes.length-at;}
 }
 digest(){
  check(!this.done,'SHA-256 already finalized');this.done=true;
  const pad=new Uint8Array(this.used<56?64:128);pad.set(this.tail.subarray(0,this.used));pad[this.used]=128;
  const view=new DataView(pad.buffer);view.setUint32(pad.length-8,Math.floor(this.bytes/0x20000000));view.setUint32(pad.length-4,(this.bytes*8)>>>0);
  for(let at=0;at<pad.length;at+=64)this.block(view,at);
  return Array.from(this.h,n=>n.toString(16).padStart(8,'0')).join('');
 }
}
function validateManifest(m){
 check(m?.format===PARTS&&positive(m.bytes)&&validHash(m.sha256),'Invalid archive manifest');
 check(positive(m.partBytes)&&m.partBytes<=MAX,'Invalid part size');
 check(Array.isArray(m.parts)&&m.parts.length===Math.ceil(m.bytes/m.partBytes)&&m.parts.length<=1000000,'Invalid part count');
 for(const [i,p] of m.parts.entries())check(p?.name==='part-'+String(i).padStart(6,'0')+'.bin'&&p.bytes===Math.min(m.partBytes,m.bytes-i*m.partBytes)&&validHash(p.sha256),'Invalid part '+i);
 return m;
}
async function* readBody(body){
 const reader=body.getReader();
 try{while(true){const n=await reader.read();if(n.done)break;yield n.value;}}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
async function exactBody(r,size){
 if(!r.body){const b=new Uint8Array(await r.arrayBuffer());check(b.length===size,'Part size mismatch');return b;}
 const bytes=new Uint8Array(size);let at=0;
 for await(const b of readBody(r.body)){check(at+b.length<=size,'Oversized part');bytes.set(b,at);at+=b.length;}
 check(at===size,'Truncated part');return bytes;
}
function asStream(iterable){
 const it=iterable[Symbol.asyncIterator]();
 return new ReadableStream({async pull(c){try{const n=await it.next();if(n.done)c.close();else c.enqueue(n.value);}catch(e){c.error(e);}},async cancel(){await it.return?.();}});
}
export async function openCareerTransport(base,{fetcher=fetch,inflate,streaming=typeof DecompressionStream==='function'}={}){
 const get=async url=>{const r=await fetcher(url,{cache:'no-store'});check(r.ok,'Career archive HTTP '+r.status+' '+url);return r;};
 const selector=await (await get(base+'.transport.json')).json();
 check(selector?.format===SELECTOR&&['missing','gzip','parts'].includes(selector.kind),'Invalid career transport selector');
 if(selector.kind==='missing')return null;
 let compressed;
 if(selector.kind==='gzip'){
  const r=await get(base+'.json.gz');
  compressed=r.body||new Blob([await r.arrayBuffer()]).stream();
 }else{
  const manifest=validateManifest(selector.manifest);
  async function* parts(){const whole=new CareerStreamSHA256();let seen=0;
   for(const p of manifest.parts){const b=await exactBody(await get(base+'.parts/'+p.name),p.bytes);check(await sha(b)===p.sha256,'Part digest mismatch '+p.name);whole.update(b);seen+=b.length;yield b;}
   check(seen===manifest.bytes&&whole.digest()===manifest.sha256,'Archive digest mismatch');
  }
  compressed=asStream(parts());
 }
 if(streaming)return readBody(compressed.pipeThrough(new DecompressionStream('gzip')));
 check(typeof inflate==='function','Offline gzip reader is unavailable');
 const bytes=await inflate(new Uint8Array(await new Response(compressed).arrayBuffer()));
 return (async function*(){for(let i=0;i<bytes.length;i+=262144)yield bytes.subarray(i,i+262144);})();
}
