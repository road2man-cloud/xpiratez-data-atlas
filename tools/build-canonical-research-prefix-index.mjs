// Produce the existing canonical research seed pack from the shared forward
// replay. No independent availability model or inferred completion flags.
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {RESEARCH_SEED_PACK} from '../public/soldiers/modern/precomputed-research-seeds-v10.js';
import {newForwardSession,prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {indexedFiniteSupply} from '../public/soldiers/modern/specimen-supply.js';
import {produceLogicalResearchRoute,replayLogicalResearchRoute} from '../public/soldiers/modern/logical-research-route.js';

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
  const world=session.current();
  const targetActive=!stopped&&world.researched.has(source)&&!world.disabled.has(source)&&!world.pendingFree;
  sources.push({source,actions:end,targetActive,...(stopped?{stopped}:{})});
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
// Extend the canonical pack itself, not a parallel candidate database.
// Previously replayed prefixes already answer their target; spend fresh
// search on the missing targets. Preserve old source rows and never splice
// paths or promote a result from completion flags without replaying actions.
export function expandCanonicalResearchSeeds(pack,data,index,{
 produce=produceLogicalResearchRoute,replay=replayLogicalResearchRoute,
 finite=indexedFiniteSupply,maxTargets=6,maxMs=45000,maxActions=512,
 maxPackChars=600000,now=Date.now
}={}){
 const rows={...pack.rows},attempts={...pack.seedExpansion?.attempts},started=now();
 const priority=new Set((pack.attempts||[]).filter(x=>x.kind==='unresolved').map(x=>x.id));
 // Stored rows are not proof that the current engine still accepts them.
 // Repair an invalid existing direct seed only if no alternate prefix already
 // establishes that target. Retain the old row unless replacement replay succeeds.
 const sourceStates=new Map((index.sources||[]).map(x=>[x.source,x.targetActive]));
 const missing=[...new Set(pack.targets||[])].filter(id=>typeof id==='string'&&
  id!=='STR_UNAVAILABLE'&&data.researchRules[id]&&(!rows[id]||sourceStates.get(id)===false)&&!index.rows[id]?.length);
 const searchTiers=[
  {maxAttempts:700,maxVisits:2400,maxChoiceRetries:2},
  {maxAttempts:1400,maxVisits:4800,maxChoiceRetries:3,maxDepth:48,maxMethods:30,maxDependencyOrders:20},
  {maxAttempts:2600,maxVisits:8500,maxChoiceRetries:4,maxDepth:60,maxMethods:40,maxDependencyOrders:32}
 ];
 missing.sort((a,b)=>(attempts[a]?.tries||0)-(attempts[b]?.tries||0)||
  Number(priority.has(b))-Number(priority.has(a))||a.localeCompare(b,'en'));
 let tried=0,added=0,chars=JSON.stringify(pack).length;
 for(const id of missing){
  if(tried>=maxTargets||now()-started>=maxMs||chars>=maxPackChars)break;
  if((attempts[id]?.tries||0)>=3)continue;
  tried++;
  const tries=(attempts[id]?.tries||0)+1;
  let result;
  try{
   const limits=searchTiers[Math.min(tries-1,searchTiers.length-1)];
   const route=produce(id,data,limits);
   const steps=route.history?.map(row=>row.step);
   if(route.kind!=='conditional-replayed'||!Array.isArray(steps)||!steps.length||steps.length>maxActions){
    attempts[id]={tries,kind:'unresolved',reason:route.reason||'bounded-search'};
    continue;
   }
   if(steps.some(step=>step.type==='externalInputs'&&Object.entries(step.items||{}).some(([item,n])=>Number(n)>0&&finite(data,item)))){
    attempts[id]={tries,kind:'unresolved',reason:'finite-external-input'};continue;
   }
   result=replay(steps,data,{contextual:false});
   if(result.kind!=='conditional-replayed'||!result.activeResearch?.includes(id)){
    attempts[id]={tries,kind:'unresolved',reason:result.reason||'target-not-active'};continue;
   }
   // Keep action indices unchanged (receipts refer to their original prefix).
   const candidate={steps,actions:steps.length};
   const bytes=JSON.stringify([id,candidate]).length-(rows[id]?JSON.stringify([id,rows[id]]).length:0);
   if(chars+bytes>maxPackChars)break;
   chars+=bytes;rows[id]=candidate;added++;
   attempts[id]={tries,kind:'replayable',actions:steps.length};
  }catch(e){attempts[id]={tries,kind:'unresolved',reason:String(e?.message||e).slice(0,240)};}
 }
 return {pack:{...pack,rows,seedExpansion:{schema:'ATLAS_RESEARCH_SEED_EXPANSION_V1',attempts}},tried,added,missing:missing.length};
}

function main(){
 const base=new URL('../public/',import.meta.url);
 const modern=JSON.parse(gunzipSync(readFileSync(new URL('data/soldiers-modern-index.json.gz',base))));
 const catalog=JSON.parse(readFileSync(new URL('data/soldier-source-catalog.json',base),'utf8'));
 const data=prepareForwardData(modern,catalog);
 const initialIndex=produceResearchPrefixIndex(RESEARCH_SEED_PACK,data);
 const expanded=expandCanonicalResearchSeeds(RESEARCH_SEED_PACK,data,initialIndex);
 const pack=expanded.pack;
 const prefixIndex=expanded.added?produceResearchPrefixIndex(pack,data):initialIndex;
 if(!Object.keys(prefixIndex.rows).length)throw Error('No replayable chronological prefixes; preserve existing pack');
 const out=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('soldiers/modern/precomputed-research-seeds-v10.js',base));
 const text='// Canonical seed routes; replay every action before use.\nexport const RESEARCH_SEED_PACK='+JSON.stringify({...pack,prefixIndex})+';\n';
 writeFileSync(out+'.tmp',text,'utf8');renameSync(out+'.tmp',out);
 console.log(JSON.stringify({expanded:expanded.added,attempted:expanded.tried,missingBefore:expanded.missing,sourceRows:prefixIndex.sourceRows,targets:Object.keys(prefixIndex.rows).length,
  references:Object.values(prefixIndex.rows).reduce((n,v)=>n+v.length,0),sources:prefixIndex.sources},null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main();
