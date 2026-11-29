// Rebuild compact free-order evidence from the existing version-isolated raw detail chunks.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const base='public/items/data/',index=JSON.parse(fs.readFileSync('public/research/acquisition-index.json','utf8'));
assert.equal(index.meta.sourceVersion,'v.o1.1.1');
for(const [part,ids] of [['0-7','01234567'],['8-f','89abcdef']]){
 const buckets=[];
 for(const bucket of ids){
  const rawBytes=fs.readFileSync(base+'research-chunks/'+bucket+'.json');
  const sha256=crypto.createHash('sha256').update(rawBytes).digest('hex');
  assert.equal(sha256,index.meta.chunkSha256[bucket],'Source chunk differs from research index');
  const details=JSON.parse(rawBytes).details,flags={},unknown=[];
  for(const [id,d] of Object.entries(details)){
   const raw=d.raw,free=(d.getOneFree||raw?.getOneFree||[]).length||Object.keys(d.getOneFreeProtected||raw?.getOneFreeProtected||{}).length;
   if(!free)continue;
   if(!raw||raw.name!==id||raw.sequentialGetOneFree!==undefined&&typeof raw.sequentialGetOneFree!=='boolean'){unknown.push(id);continue;}
   flags[id]=raw.sequentialGetOneFree===true;
  }
  buckets.push({bucket,sha256,topics:Object.keys(details).length,flags,unknown});
 }
 const s=JSON.stringify({schema:'XPZ_LEGACY_FREE_ORDER_V1',sourceVersion:index.meta.sourceVersion,sourceMetadataSha256:index.meta.sourceMetadataSha256,buckets})+'\n';
 const file='public/research/legacy-free-order-'+part+'.json';
 if(process.argv.includes('--check'))assert.equal(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),s);
 else fs.writeFileSync(file,s);
 console.log(part,buckets.reduce((n,b)=>n+Object.keys(b.flags).length,0),'free-order rules');
}
