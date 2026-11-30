// Produce the existing canonical research seed pack from the shared forward
// replay. No independent availability model or inferred completion flags.
import {readFileSync,writeFileSync,renameSync,readdirSync} from 'node:fs';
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
  Number((pack.priorityTargets||[]).includes(b))-Number((pack.priorityTargets||[]).includes(a))||Number(priority.has(b))-Number(priority.has(a))||a.localeCompare(b,'en'));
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

// Import existing forward-producer results into the same canonical site pack.
// Rebuild each tree from its prelude; never join sibling campaign states.
export function ingestGeneratedResearchRoutes(pack,data,generated,index,{
 newSession=newForwardSession,finite=indexedFiniteSupply,maxActions=512,maxRows=160,maxBytes=1200000,
 maxMs=120000,now=Date.now
}={}){
 const rows={...pack.rows},covered=new Set([...Object.keys(index.rows||{}),
  ...(index.sources||[]).filter(r=>r.targetActive).map(r=>r.source)]);
 const initial=covered.size,started=now(),candidates=[];
 const stats={packs:0,accepted:0,rejected:0,added:0,newCoverage:0};
 const rules=data.researchRules,expired=()=>now()-started>=maxMs;
 for(const g of generated){
  if(expired())break;
  if(!['XPZ_VO2_ROOT_FORWARD_V1','XPZ_VO2_ROOT_FORWARD_V2'].includes(g?.schema)||
   g.sourceVersion!=='v.o2'||JSON.stringify(g.sourceHashes)!==JSON.stringify(data.meta?.source?.rules)||
   !Array.isArray(g.roots))continue;
  stats.packs++;
  for(const tree of g.roots){
   if(expired())break;
   if(!Array.isArray(tree.nodes)||!tree.nodes.length)continue;
   const session=newSession(data),path=[],children=new Map(),seen=new Set();
   let units=0;
   const itemUnits=step=>step?.type==='externalInputs'?Object.entries(step.items||{}):[];
   const countUnits=step=>itemUnits(step).reduce((n,[,v])=>n+(Number(v)>0?Number(v):0),0);
   function append(step){
    if(!step||path.length>=maxActions||itemUnits(step).some(([id,n])=>Number(n)>0&&finite(data,id)))return null;
    const a=session.append(step);if(!a.ok){stats.rejected++;return null;}
    stats.accepted++;path.push(step);units+=countUnits(step);return a;
   }
   function undo(){units-=countUnits(path.pop());session.undo();}
   function observe(a,observed,pending){
    for(const id of [...(a.trace?.added||[]),...(a.trace?.reopened||[])])pending.add(id);
    const w=session.current();
    if(!w.pendingFree){
     for(const id of pending)if(w.researched.has(id)&&!w.disabled.has(id)&&rules[id]&&id!=='STR_UNAVAILABLE'&&!covered.has(id))observed.add(id);
     pending.clear();
    }
   }
   function capture(observed){
    const w=session.current();if(w.pendingFree||!observed.size||!path.length)return;
    const live=[...observed].filter(id=>!Object.hasOwn(rows,id)&&w.researched.has(id)&&!w.disabled.has(id));
    if(!live.length)return;
    const steps=path.slice();candidates.push({steps,live,targets:[...observed],units,size:JSON.stringify(steps).length+80});
   }
   const start=new Set(),waiting=new Set();let valid=true;
   for(const p of tree.prelude||[]){const a=append(p?.step||p);if(!a){valid=false;break;}observe(a,start,waiting);}
   if(!valid)continue;
   for(const node of tree.nodes){
    if(!Number.isSafeInteger(node.id)||node.parent!==null&&(!Number.isSafeInteger(node.parent)||node.parent>=node.id))continue;
    const list=children.get(node.parent)||[];list.push(node);children.set(node.parent,list);
   }
   function visit(node,prior,pending){
    if(expired()||seen.has(node.id))return;seen.add(node.id);
    const a=append(node.step);if(!a)return;
    try{
     const observed=new Set(prior),wait=new Set(pending);observe(a,observed,wait);
     if(observed.size>prior.size||a.trace?.reopened?.length)capture(observed);
     for(const child of children.get(node.id)||[])visit(child,observed,wait);
    }finally{undo();}
   }
   capture(start);
   for(const node of children.get(null)||[])visit(node,start,waiting);
  }
 }
 let bytes=JSON.stringify({...pack,rows}).length;
 while(stats.added<maxRows){
  let best=null;
  for(const c of candidates){
   const id=c.live.find(id=>!covered.has(id)&&!Object.hasOwn(rows,id));
   if(!id||bytes+c.size>maxBytes)continue;
   const gain=c.targets.reduce((n,id)=>n+Number(!covered.has(id)),0);
   if(!gain)continue;
   if(!best||c.units<best.c.units||c.units===best.c.units&&gain/c.size>best.gain/best.c.size)best={id,c,gain};
  }
  if(!best)break;
  rows[best.id]={steps:best.c.steps,actions:best.c.steps.length};
  bytes+=best.c.size;stats.added++;for(const id of best.c.targets)covered.add(id);
 }
 stats.newCoverage=covered.size-initial;
 return {pack:{...pack,rows},stats};
}

function main(){
 const base=new URL('../public/',import.meta.url);
 const modern=JSON.parse(gunzipSync(readFileSync(new URL('data/soldiers-modern-index.json.gz',base))));
 const catalog=JSON.parse(readFileSync(new URL('data/soldier-source-catalog.json',base),'utf8'));
 const data=prepareForwardData(modern,catalog);
 const seed=RESEARCH_SEED_PACK;
 const initialIndex=produceResearchPrefixIndex(seed,data);
 const dir=new URL('research-v2/forward/generated/',base);
 const generated=readdirSync(dir).filter(name=>/^root-routes-.*\.json$/.test(name)).sort()
  .map(name=>JSON.parse(readFileSync(new URL(name,dir),'utf8')));
 const imported=ingestGeneratedResearchRoutes(seed,data,generated,initialIndex);
 const importedIndex=imported.stats.added?produceResearchPrefixIndex(imported.pack,data):initialIndex;
 const priorityTargets=seed.priorityTargets||seed.targets||[];
 const targets=[...new Set([...priorityTargets,...Object.keys(data.researchRules).filter(id=>id!=='STR_UNAVAILABLE')])];
 const expanded=expandCanonicalResearchSeeds({...imported.pack,priorityTargets,targets},data,importedIndex,{
  maxTargets:24,maxMs:90000,maxPackChars:1800000
 });
 const pack=expanded.pack;
 const prefixIndex=expanded.added?produceResearchPrefixIndex(pack,data):importedIndex;
 if(!Object.keys(prefixIndex.rows).length)throw Error('No replayable chronological prefixes; preserve existing pack');
 const out=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('soldiers/modern/precomputed-research-seeds-v10.js',base));
 const text='// Canonical seed routes; replay every action before use.\nexport const RESEARCH_SEED_PACK='+JSON.stringify({...pack,prefixIndex})+';\n';
 writeFileSync(out+'.tmp',text,'utf8');renameSync(out+'.tmp',out);
 console.log(JSON.stringify({imported:imported.stats,productionTargets:targets.length,expanded:expanded.added,attempted:expanded.tried,missingBefore:expanded.missing,sourceRows:prefixIndex.sourceRows,targets:Object.keys(prefixIndex.rows).length,
  references:Object.values(prefixIndex.rows).reduce((n,v)=>n+v.length,0),sources:prefixIndex.sources},null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main();
