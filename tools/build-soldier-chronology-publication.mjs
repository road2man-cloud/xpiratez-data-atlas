// Produce the existing comparison table's pre-replayed rows in the cloud build.
// The source archive is never rewritten; row keys and original action hashes
// bind every replacement to its exact input. Only complete replay successes ship.
import {readFile,writeFile,rename,readdir,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const publicRoot=new URL('../public/',import.meta.url);
const page=new URL('soldiers/modern/',publicRoot);
globalThis.fetch=async input=>{
 const u=new URL(input instanceof Request?input.url:String(input),page);
 if(u.protocol!=='file:'||!u.pathname.startsWith(publicRoot.pathname))throw Error('Unsupported source URL '+u);
 try{return new Response(await readFile(fileURLToPath(u)),{status:200});}catch{return new Response(null,{status:404});}
};
const {loadRuntime}=await import('../public/db-runtime.js');
const {loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js');
const {loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
const {ledgers,loadCareerRows,loadExplorationRows,readResearchWitness}=await import('../public/branch-soldier-atlas-career-core.js');
const {loadHeroCareerRows}=await import('../public/soldiers/modern/hero-career-v171.js');
const {loadOvercapRows,loadOvercapSuccessorRows,loadOvercapEvidence}=await import('../public/branch-soldier-overcap-unified.js');
const {unifyCareerRows}=await import('../public/branch-soldier-unified-career-core.js');
const {prepareForwardData,repairLogicalResearchRoute,replayLogicalResearchRoute}=await import('../public/soldiers/modern/logical-research-route.js');
const modern=await loadRuntime('../../data/soldiers-modern-index.json');
const catalog=await (await fetch('../../data/soldier-source-catalog.json')).json();
const archive=await loadOriginRows(modern,catalog);
if(!modern.originRows?.length)throw Error('Origin source archive not connected: '+archive.errors.join('; '));
const registry=await loadBranchSoldierResults();
const metadata=modern.meta.source.metadataSha256;
if(registry.sourceMetadataSha256!==metadata)throw Error('Registry source mismatch');
const prepared={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
const errors=[...archive.errors],load=async(fn,label)=>{try{const x=await fn();errors.push(...(x.errors||[]));return x.rows||x;}catch(e){errors.push(label+': '+e.message);return [];}};
const final=await load(()=>loadCareerRows(modern,registry),'final');
const exploration=await load(()=>loadExplorationRows(modern,registry),'exploration');
const production=await load(()=>loadHeroCareerRows(modern),'production');
const overcap=await load(()=>loadOvercapRows(modern),'overcap');
const successor=await load(()=>loadOvercapSuccessorRows(modern),'successor');
const all=unifyCareerRows(final,[...exploration,...production,...overcap,...successor],archive.rows);
const names=new Map(modern.soldiers.map(x=>[x.id,x.koName||x.enName||x.id]));
const priority=r=>/OGRE|오우거/i.test(r.body+' '+names.get(r.body)+' '+r.origin)?0:r.originWitness?1:r.complete?2:3;
const eligible=all.filter(r=>r.hash&&!r.birthOnly&&!r.missing&&(r.originWitness||r.production||r.overcapEvidence||ledgers.find(s=>s.key===r.source)?.index));
eligible.sort((a,b)=>priority(a)-priority(b)||a.key.localeCompare(b.key));
const output=resolve(process.argv[2]||'public/data/soldier-career-normalized-v1.json.gz');
// Exact engine identity invalidates previous negative results, not the source row identity.
// Previously accepted actions remain retry hints; the current browser replays them before display.
const engine=createHash('sha256');
for(const dir of ['soldiers/modern/','research-v2/forward/']){
 const base=new URL(dir,publicRoot);
 for(const file of (await readdir(base)).filter(x=>/\.(js|mjs)$/.test(x)).sort()){
  engine.update(dir+file+'\0').update(await readFile(new URL(file,base)));
 }
}
for(const file of ['research-methods-v173.js','branch-soldier-atlas-career-core.js','branch-soldier-overcap-unified.js']){
 engine.update(file+'\0').update(await readFile(new URL(file,publicRoot)));
}
engine.update(JSON.stringify(prepared.careerReplayPolicies||null));
const engineHash=engine.digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let previous=null;
for(const file of [process.env.ATLAS_NORMALIZE_PREVIOUS_PACK,output,fileURLToPath(new URL('data/soldier-career-normalized-v1.json.gz',publicRoot))].filter(Boolean)){
 try{const x=JSON.parse((await new Response((await readFile(file))).body.pipeThrough(new DecompressionStream('gzip')).text()));
  if(x.schema==='ATLAS_CAREER_NORMALIZED_V1'&&x.sourceMetadataSha256===metadata&&same(x.sourceHashes,modern.meta.source.rules)&&x.rows&&typeof x.rows==='object'){previous=x;break;}
 }catch{}
}
const rows=Object.create(null),attempts=Object.create(null),cache=new Map();
const matches=(r,v)=>v&&v.hash===r.hash&&v.origin===r.origin&&v.body===r.body&&same(v.order,r.order)&&Array.isArray(v.actions)&&Array.isArray(v.repairChanges)&&['replayed','repaired'].includes(v.kind);
for(const r of eligible){
 const old=previous?.rows?.[r.key],a=previous?.attempts?.[r.key];
 if(matches(r,old))rows[r.key]=old;
 if(a?.hash===r.hash)attempts[r.key]=a;
 else if(matches(r,old))attempts[r.key]={hash:r.hash,engineHash:old.engineHash||previous.engineHash||null,status:old.kind};
}
const pending=eligible.filter(r=>attempts[r.key]?.engineHash!==engineHash);
const fresh=r=>!attempts[r.key],band=r=>priority(r)===0?0:fresh(r)?1:2;
// Round-robin by origin within each band, so a large first archive cannot starve other origins.
const queue=[];
for(const b of [0,1,2]){
 const groups=new Map();
 for(const r of pending.filter(r=>band(r)===b)){if(!groups.has(r.origin))groups.set(r.origin,[]);groups.get(r.origin).push(r);}
 const bins=[...groups.values()];
 for(let i=0;bins.some(x=>i<x.length);i++)for(const bin of bins)if(bin[i])queue.push(bin[i]);
}
const summary={eligible:eligible.length,attempted:0,replayed:0,repaired:0,unresolved:0,unavailable:0,projectionMismatch:0,ogreAttempted:0,ogreAccepted:0,previousStored:Object.keys(rows).length,previousAttempted:Object.keys(attempts).length};
const maxRows=Number(process.env.ATLAS_NORMALIZE_MAX_ROWS||600),maxMs=Number(process.env.ATLAS_NORMALIZE_MAX_MS||180000);
const start=Date.now();
async function input(r){
 if(r.originWitness){const w=r.originWitness,hash=createHash('sha256').update(JSON.stringify({steps:w.steps,raw:w.raw,stats:w.stats,total:w.total,branches:w.branchChoices})).digest('hex');if(hash!==r.hash)throw Error('Origin witness hash mismatch');return w.steps;}
 if(r.production)return r.production.actions;
 if(r.overcapEvidence)return (await loadOvercapEvidence(modern,r)).actions;
 const src=ledgers.find(s=>s.key===r.source);if(!src?.index)return null;
 if(!cache.has(src.index)){const res=await fetch(new URL('data/'+src.index+'.json.gz',publicRoot));if(!res.ok)throw Error('Index '+src.index+' unavailable');cache.set(src.index,await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json());}
 return readResearchWitness(cache.get(src.index),r,metadata).fullActions;
}
function mark(r,status,reason=null){
 attempts[r.key]={hash:r.hash,engineHash,status,...(reason?{reason:String(reason).slice(0,300)}:{})};
 summary[status]++;
}
function accepted(r,result){
 const projection=result?.careerProjection;
 const steps=result?.history?.map(x=>x.step)||[];
 const order=steps.filter(a=>a.type==='transform'&&a.soldier==='origin').map(a=>a.transform);
 return result?.kind==='conditional-replayed'&&projection?.origin===r.origin&&projection?.body===r.body&&same(order,r.order)?{steps,projection,order}:null;
}
for(const r of queue){
 if(summary.attempted>=maxRows||Date.now()-start>=maxMs)break;
 summary.attempted++;if(priority(r)===0)summary.ogreAttempted++;
 const old=rows[r.key];delete rows[r.key];
 try{
  const actions=await input(r);if(!Array.isArray(actions)){mark(r,'unavailable');continue;}
  let result=null;
  if(matches(r,old)){
   const replay=replayLogicalResearchRoute(old.actions,prepared,{contextual:true});
   if(accepted(r,replay))result={...replay,repairChanges:old.repairChanges};
  }
  result??=repairLogicalResearchRoute(actions,prepared,{contextual:true});
  if(result.kind!=='conditional-replayed'){mark(r,'unresolved',result.reason);continue;}
  const a=accepted(r,result);
  if(!a){mark(r,'projectionMismatch');continue;}
  const repairChanges=result.repairChanges||[],kind=repairChanges.length?'repaired':'replayed';
  rows[r.key]={hash:r.hash,origin:r.origin,body:r.body,order:a.order,kind,projection:a.projection,actions:a.steps,repairChanges,engineHash};
  mark(r,kind);if(priority(r)===0)summary.ogreAccepted++;
 }catch(e){mark(r,'unavailable',e.message);if(errors.length<80)errors.push(r.key+': '+e.message);}
 if(summary.attempted%25===0)console.log(JSON.stringify(summary));
}
summary.remaining=eligible.filter(r=>attempts[r.key]?.engineHash!==engineHash).length;
summary.totalAttempted=Object.keys(attempts).length;
summary.stored=Object.keys(rows).length;
summary.currentEngineStored=Object.values(rows).filter(x=>x.engineHash===engineHash).length;
summary.ogreStored=eligible.filter(r=>priority(r)===0&&rows[r.key]).length;
const pack={schema:'ATLAS_CAREER_NORMALIZED_V1',sourceMetadataSha256:metadata,sourceHashes:modern.meta.source.rules,sourceCommit:process.env.GITHUB_SHA||null,engineHash,summary,errors,attempts,rows};
await mkdir(dirname(output),{recursive:true});
await writeFile(output+'.tmp',gzipSync(JSON.stringify(pack),{level:6}));await rename(output+'.tmp',output);
console.log(JSON.stringify({output,summary,errors:errors.slice(0,10)}));
