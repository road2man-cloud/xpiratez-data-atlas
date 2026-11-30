// Produce the existing comparison table's pre-replayed rows in the cloud build.
// The source archive is never rewritten; row keys and original action hashes
// bind every replacement to its exact input. Only complete replay successes ship.
import {readFile,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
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
const {prepareForwardData,repairLogicalResearchRoute}=await import('../public/soldiers/modern/logical-research-route.js');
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
const cache=new Map(),rows=Object.create(null),summary={eligible:eligible.length,attempted:0,replayed:0,repaired:0,unresolved:0,unavailable:0,projectionMismatch:0,ogreAttempted:0,ogreAccepted:0};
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
for(const r of eligible){
 if(summary.attempted>=maxRows||Date.now()-start>=maxMs)break;
 summary.attempted++;if(priority(r)===0)summary.ogreAttempted++;
 try{
  const actions=await input(r);if(!Array.isArray(actions)){summary.unavailable++;continue;}
  const result=repairLogicalResearchRoute(actions,prepared,{contextual:true});
  if(result.kind!=='conditional-replayed'){summary.unresolved++;continue;}
  const steps=result.history.map(x=>x.step),projection=result.careerProjection;
  const order=steps.filter(a=>a.type==='transform'&&a.soldier==='origin').map(a=>a.transform);
  if(!projection||projection.origin!==r.origin||projection.body!==r.body||JSON.stringify(order)!==JSON.stringify(r.order)){summary.projectionMismatch++;continue;}
  const repairChanges=result.repairChanges||[],kind=repairChanges.length?'repaired':'replayed';
  rows[r.key]={hash:r.hash,origin:r.origin,body:r.body,order,kind,projection,actions:steps,repairChanges};
  summary[kind]++;if(priority(r)===0)summary.ogreAccepted++;
 }catch(e){summary.unavailable++;if(errors.length<80)errors.push(r.key+': '+e.message);}
 if(summary.attempted%25===0)console.log(JSON.stringify(summary));
}
summary.remaining=summary.eligible-summary.attempted;
const output=resolve(process.argv[2]||'public/data/soldier-career-normalized-v1.json.gz');
const pack={schema:'ATLAS_CAREER_NORMALIZED_V1',sourceMetadataSha256:metadata,sourceHashes:modern.meta.source.rules,sourceCommit:process.env.GITHUB_SHA||null,summary,errors,rows};
await writeFile(output+'.tmp',gzipSync(JSON.stringify(pack),{level:6}));await rename(output+'.tmp',output);
console.log(JSON.stringify({output,summary,errors:errors.slice(0,10)}));
