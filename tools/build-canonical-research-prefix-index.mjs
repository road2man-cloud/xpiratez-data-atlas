// Produce the existing canonical research seed pack from the shared forward
// replay. No independent availability model or inferred completion flags.
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {RESEARCH_SEED_PACK} from '../public/soldiers/modern/precomputed-research-seeds-v10.js';
import {newForwardSession,prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {indexedFiniteSupply} from '../public/soldiers/modern/specimen-supply.js';

export function produceResearchPrefixIndex(pack,data,{newSession=newForwardSession,finite=indexedFiniteSupply,maxCandidates=3,maxActions=512}={}){
 if(pack?.schema!=='ATLAS_CANONICAL_RESEARCH_SEEDS_V10'||pack.sourceVersion!=='v.o2'||
    pack.sourceMetadataSha256!==data.meta?.source?.metadataSha256)throw Error('Canonical seed source mismatch');
 const rows=new Map(),sources=[],rules=data.researchRules;
 const add=(id,source,end,externalUnits)=>{
  if(id===source||id==='STR_UNAVAILABLE'||!rules[id])return;
  let list=rows.get(id);if(!list){list=[];rows.set(id,list);}
  if(!list.some(x=>x.source===source&&x.end===end))list.push({source,end,externalUnits});
 };
 for(const [source,row] of Object.entries(pack.rows||{}).sort(([a],[b])=>a.localeCompare(b,'en'))){
  if(!Array.isArray(row.steps))continue;
  const session=newSession(data),pending=new Set();
  let end=0,externalUnits=0,stopped=null;
  for(const step of row.steps.slice(0,maxActions)){
   if(step.type==='externalInputs'){
    const inputs=Object.entries(step.items||{});
    if(inputs.some(([id,n])=>Number.isSafeInteger(n)&&n>0&&finite(data,id))){stopped='finite-external-input';break;}
    externalUnits+=inputs.reduce((sum,[,n])=>sum+(Number.isSafeInteger(n)&&n>0?n:0),0);
   }
   const result=session.append(step);
   if(!result.ok){stopped='forward-rejected';break;}
   end++;
   // A free award, lookup, zero-cost cascade or reopening can complete
   // more research than the ID written on the action. Wait for mandatory
   // draws to finish, then index only currently active topics.
   for(const id of [...(result.trace?.added||[]),...(result.trace?.reopened||[])])pending.add(id);
   const world=session.current();
   if(world.pendingFree)continue;
   for(const id of pending)if(world.researched.has(id)&&!world.disabled.has(id))add(id,source,end,externalUnits);
   pending.clear();
  }
  if(!stopped&&row.steps.length>maxActions)stopped='action-cap';
  if(!stopped&&session.current().pendingFree)stopped='pending-free';
  sources.push({source,actions:end,...(stopped?{stopped}:{})});
 }
 const ranked=Object.fromEntries([...rows].sort(([a],[b])=>a.localeCompare(b,'en')).map(([id,list])=>{
  list.sort((a,b)=>a.externalUnits-b.externalUnits||a.end-b.end||a.source.localeCompare(b.source,'en'));
  // Keep diverse source routes instead of filling all slots with later
  // reactivations of the same topic in a single original ledger.
  const seen=new Set(),unique=list.filter(row=>{if(seen.has(row.source))return false;seen.add(row.source);return true;});
  return [id,unique.slice(0,maxCandidates)];
 }));
 return {schema:'ATLAS_RESEARCH_PREFIX_INDEX_V1',sourceVersion:pack.sourceVersion,
  sourceMetadataSha256:pack.sourceMetadataSha256,requiresCurrentReplay:true,
  method:'shared-forward-session',sourceRows:Object.keys(pack.rows||{}).length,sources,rows:ranked};
}
function main(){
 const base=new URL('../public/',import.meta.url);
 const modern=JSON.parse(gunzipSync(readFileSync(new URL('data/soldiers-modern-index.json.gz',base))));
 const catalog=JSON.parse(readFileSync(new URL('data/soldier-source-catalog.json',base),'utf8'));
 const data=prepareForwardData(modern,catalog),pack=RESEARCH_SEED_PACK;
 const prefixIndex=produceResearchPrefixIndex(pack,data);
 if(!Object.keys(prefixIndex.rows).length)throw Error('No replayable chronological prefixes; preserve existing pack');
 const out=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('soldiers/modern/precomputed-research-seeds-v10.js',base));
 const text='// Canonical seed routes; replay every action before use.\nexport const RESEARCH_SEED_PACK='+JSON.stringify({...pack,prefixIndex})+';\n';
 writeFileSync(out+'.tmp',text,'utf8');renameSync(out+'.tmp',out);
 console.log(JSON.stringify({sourceRows:prefixIndex.sourceRows,targets:Object.keys(prefixIndex.rows).length,
  references:Object.values(prefixIndex.rows).reduce((n,v)=>n+v.length,0),sources:prefixIndex.sources},null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main();
