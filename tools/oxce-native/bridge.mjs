// SPDX-License-Identifier: GPL-3.0-or-later
// Native research-only witness producer for the existing v.o2 source index.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=new URL('../../',import.meta.url);
const readJson=p=>JSON.parse(readFileSync(p,'utf8'));
const pin='f0134ef8065799c7723953d64b565f7832bfd782';
const q=id=>{if(typeof id!=='string'||!id||/[\x00-\x1f\x7f]/.test(id))throw Error('Invalid ID');return JSON.stringify(id);};
const arr=(v,k)=>{if(v==null)return [];if(typeof v==='string')return [v];if(!Array.isArray(v)||v.some(x=>typeof x!=='string'||!x))throw Error('Unsupported '+k);return v;};
const count=(n,k)=>{if(!Number.isSafeInteger(n)||n<0||n>2147483647)throw Error('Invalid '+k);return n;};
// Same conservative indexed quantities as availableItemRewards. Raw
// deterministic grants, when retained by the source index, must agree.
function indexedResearchRewards(rules,itemSupply){
 const out=new Map();
 for(const [item,supply] of Object.entries(itemSupply||{})){
  if(!supply?.exists)continue;
  for(const g of supply.researchGrants||[]){
   if(!Object.hasOwn(rules,g.research)||!Number.isSafeInteger(g.count)||g.count<=0||g.count>1000000)continue;
   const items=out.get(g.research)||{};
   items[item]=Math.max(items[item]||0,g.count);out.set(g.research,items);
  }
 }
 return out;
}
function declaredRewards(rule){
 const items={};
 if(rule.spawnedItem)items[rule.spawnedItem]=Math.max(1,count(rule.spawnedItemCount??1,'spawned item count'));
 for(const item of arr(rule.spawnedItemList,'spawned item list'))items[item]=(items[item]||0)+1;
 return items;
}
export function nativeInput(rules,initial,{target,limit=3000,depth=24,itemSupply,timeoutMs=120000,trace=null}){
 const lines=[],known=new Set(Object.keys(rules)),assertId=id=>{if(!known.has(id))throw Error('Unindexed research '+id);return q(id);};
 const rewards=indexedResearchRewards(rules,itemSupply),acceptedRewards=new Map();
 const flag=(r,k)=>{if(r[k]!=null&&typeof r[k]!=='boolean')throw Error('Invalid boolean '+k);return Number(r[k]===true);};
 for(const [id,r] of Object.entries(rules)){
  const indexed=rewards.get(id)||{},declared=declaredRewards(r);
  const unsupportedGrant=Object.keys(declared).length>0&&!equal(stock(declared),stock(indexed));
  const opaque=unsupportedGrant||['spawnedEvent','events','increaseCounter','decreaseCounter','cutscene','unlockFinalMission'].some(k=>Array.isArray(r[k])?r[k].length>0:typeof r[k]==='object'&&r[k]?Object.keys(r[k]).length>0:!!r[k]);
  if(!opaque&&Object.keys(indexed).length)acceptedRewards.set(id,indexed);
  lines.push(['R',q(id),count(r.cost,'cost '+id),flag(r,'repeatable'),flag(r,'sequentialGetOneFree'),flag(r,'needItem'),flag(r,'destroyItem'),flag(r,'returnsItem'),Number(opaque),q(r.neededItem||id)].join(' '));
 }
 for(const [id,r] of Object.entries(rules)){
  for(const [item,n] of Object.entries(acceptedRewards.get(id)||{}))lines.push('G '+q(id)+' '+q(item)+' '+count(n,'item grant'));
  for(const k of ['dependencies','requires','unlocks','disables','reenables','getOneFree','lookup'])for(const t of arr(r[k],k))lines.push('E '+q(id)+' '+q(k)+' '+assertId(t));
  if(r.getOneFreeProtected!=null&&(typeof r.getOneFreeProtected!=='object'||Array.isArray(r.getOneFreeProtected)))throw Error('Invalid protected awards');
  for(const [guard,ids] of Object.entries(r.getOneFreeProtected||{}))for(const t of arr(ids,'protected award'))lines.push('P '+q(id)+' '+assertId(guard)+' '+assertId(t));
  for(const f of arr(r.requiresBaseFunc,'base function'))lines.push('F '+q(id)+' '+q(f));
 }
 for(const id of arr(initial.researched,'initial researched'))lines.push('K '+assertId(id));
 for(const id of arr(initial.disabled,'initial disabled'))lines.push('D '+assertId(id));
 for(const [id,n] of Object.entries(initial.items||{}))lines.push('I '+q(id)+' '+count(n,'stock'));
 for(const f of arr(initial.baseFunctions,'initial functions'))lines.push('B '+q(f));
 for(const id of arr(initial.activeResearch,'initial ongoing'))lines.push('O '+assertId(id));
 if(trace!==null){
  if(!Array.isArray(trace)||!trace.length||trace.length>512)throw Error('Invalid native trace');
  lines.push('TRACE '+trace.length);
  for(const a of trace)lines.push('L '+assertId(a.id)+' '+(a.bonus?assertId(a.bonus):'""'));
 }else lines.push('PLAN '+assertId(target)+' '+count(limit,'limit')+' '+count(depth,'depth')+' '+Math.max(1,Math.min(120000,Math.floor(timeoutMs*0.75))));
 return lines.join('\n')+'\n';
}
export function runNative(binary,rules,initial,options){
 const run=spawnSync(binary,[],{input:nativeInput(rules,initial,options),encoding:'utf8',timeout:options.timeoutMs??120000,maxBuffer:8*1024*1024});
 if(run.error||run.status!==0)throw Error(run.error?.message||run.stderr||'Native execution failed');
 return {...JSON.parse(run.stdout),engineCommit:pin,engineVersion:'8.7.1',scope:'native-research-subset',actualGameCertified:false,initial};
}
// The current browser ledger is the only input. Never synthesize stock,
// researched flags, base functions, or a new campaign to make a path pass.
const sorted=xs=>[...new Set(xs)].sort();
const stock=x=>Object.fromEntries(Object.entries(x||{}).filter(([,n])=>n!==0).sort(([a],[b])=>a.localeCompare(b,'en')));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function nativeSnapshot(world){
 if(!world||world.pendingFree||!(world.researched instanceof Set)||!(world.disabled instanceof Set)||
    !(world.baseFunctions instanceof Set)||!(world.activeResearch instanceof Set)||world.inventoryKnown===false||world.baseFunctionsKnown===false)return null;
 return {researched:sorted(world.researched),disabled:sorted(world.disabled),items:stock(world.items),
  baseFunctions:sorted(world.baseFunctions),activeResearch:sorted(world.activeResearch)};
}
// A native route is a suffix of one continuous accepted ledger. The JS
// replay remains a compatibility gate during migration. Check both final
// research state and inventory; disagreement is not an accepted witness.
export function appendNativeResearch(binary,target,data,session,{limit=1200,depth=12,timeoutMs=3500,trace=null,expectedSteps=null}={}){
 const initial=nativeSnapshot(session.current());
 if(!initial)return {ok:false,reason:'unsupported-native-snapshot'};
 const start=session.history().length;
 const rewards=indexedResearchRewards(data.researchRules,data.itemSupply);
 let accepted=false,deliveryAssumptions=0;
 try{
  const native=runNative(binary,data.researchRules,initial,{target,limit,depth,timeoutMs,itemSupply:data.itemSupply,trace});
  const complete=native.status==='replayed'||native.status==='trace-replayed';
  if(trace&&native.status!=='trace-replayed')return {ok:false,reason:native.status};
  if(!['replayed','trace-replayed','bounded-unresolved','subset-exhausted'].includes(native.status)||!Array.isArray(native.steps)||!native.steps.length)return {ok:false,reason:native.status||'native-empty'};
  for(const a of native.steps){
   const actionStart=session.history().length;
   if(typeof a.id!=='string'||!data.researchRules[a.id])return {ok:false,reason:'native-action'};
   const action=a.repeated?{type:'repeatResearch',id:a.id,assumeAvailability:true}:{type:'research',id:a.id};
   if(!session.append(action).ok)return {ok:false,reason:'native-lab-replay'};
   if(a.bonus){
    const w=session.current(),token=w.pendingFree;
    if(!token||token.source!==a.id)return {ok:false,reason:'native-award-source'};
    const choices=token.tickets?token.tickets.map(t=>t.id):token.choices;
    const live=(choices||[]).filter(id=>!w.researched.has(id)&&!w.disabled.has(id));
    const conditional=!token.sequential&&new Set(live).size>1;
    if(!session.append({type:'freeResearch',source:a.id,research:a.bonus,assumeOutcome:conditional}).ok)return {ok:false,reason:'native-award-replay'};
   }
   if(session.current().pendingFree)return {ok:false,reason:'native-pending-mismatch'};
   const expected=[...new Set([a.id,a.bonus].filter(id=>rewards.has(id)))].sort();
   if(!equal(expected,sorted(a.rewardSources||[])))return {ok:false,reason:'native-item-source-mismatch'};
   for(const id of expected){
    const receipt=session.itemRewards?.().find(r=>r.sourceType==='research'&&r.source===id&&r.sourceIndex>=actionStart&&equal(stock(r.items),stock(rewards.get(id))));
    if(!receipt||!session.append(receipt.step).ok)return {ok:false,reason:'native-item-receipt-mismatch'};
    deliveryAssumptions++;
   }
  }
  const end=nativeSnapshot(session.current());
  if(!end||(complete&&!trace&&(!end.researched.includes(target)||end.disabled.includes(target)))||
    !equal(end.researched,sorted(native.researched))||!equal(end.disabled,sorted(native.disabled))||
    !equal(end.items,stock(native.items))||!equal(end.baseFunctions,initial.baseFunctions)||
    !equal(end.activeResearch,initial.activeResearch))return {ok:false,reason:'native-state-mismatch'};
  const route={ok:true,kind:'conditional-replayed',history:session.chronologicalHistory?.()||session.history(),
   newlyActive:end.researched.filter(id=>!end.disabled.includes(id)&&(!initial.researched.includes(id)||initial.disabled.includes(id))),
   nativeEvidence:{engineCommit:pin,scope:'native-lab-suffix',prefixActions:start,nativeActions:native.steps.length,
    attempts:native.attempted,deliveryAssumptions,mode:trace?'exact-trace':'search',actualGameCertified:false}};
  if(expectedSteps&&!equal(route.history.slice(start).map(x=>x.step),expectedSteps))
   return {ok:false,reason:'native-trace-ledger-mismatch'};
  // Partial routes are returned only after the same final state comparison.
  // Undo them in the caller's session; the ledger is independently reusable.
  if(!complete)return {ok:false,reason:native.status,progress:route};
  accepted=true;
  return route;
 }catch(e){return {ok:false,reason:String(e?.message||e).slice(0,160)};}
 finally{if(!accepted)while(session.history().length>start)session.undo();}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [binary,mode,arg]=process.argv.slice(2);
 if(mode==='--smoke'){
  const rules={SOURCE:{cost:1,needItem:true,neededItem:'SPECIMEN',getOneFree:['AWARD'],sequentialGetOneFree:true,unlocks:['GOAL']},AWARD:{cost:0,requires:['NEVER']},NEVER:{cost:1,needItem:true,neededItem:'MISSING_SPECIMEN'},GOAL:{cost:1,dependencies:['NEVER']},CLOSE:{cost:1,disables:['SOURCE']}};
  // The dependency must really be unavailable; otherwise NEVER -> GOAL
  // is a second valid route and does not exercise the unlock/free path.
  const out=runNative(binary,rules,{items:{SPECIMEN:1}},{target:'GOAL',limit:100,depth:2});
  if(out.status!=='replayed'||out.steps.length!==2||out.steps[0].id!=='SOURCE'||out.steps[0].bonus!=='AWARD'||!out.researched.includes('GOAL')||out.researched.includes('NEVER')||!out.researched.includes('AWARD'))throw Error('Native source regression failed: '+JSON.stringify(out));
  const itemRules={GIVER:{cost:1,spawnedItem:'SAMPLE'},GOAL:{cost:1,dependencies:['GIVER'],needItem:true,neededItem:'SAMPLE',destroyItem:true}};
  const itemSupply={SAMPLE:{exists:true,researchGrants:[{research:'GIVER',count:1}]}};
  const delivered=runNative(binary,itemRules,{}, {target:'GOAL',limit:100,depth:2,itemSupply});
  if(delivered.status!=='replayed'||delivered.steps[0]?.rewardSources?.[0]!=='GIVER'||delivered.items.SAMPLE)throw Error('Native transfer regression failed: '+JSON.stringify(delivered));
  const partial=runNative(binary,{A:{cost:1},GOAL:{cost:1,dependencies:['A'],needItem:true,neededItem:'ABSENT'}},{},{target:'GOAL',limit:20,depth:3});
  if(partial.status==='replayed'||!partial.researched.includes('A')||partial.researched.includes('GOAL'))throw Error('Native partial regression failed: '+JSON.stringify(partial));
  const traced=runNative(binary,rules,{items:{SPECIMEN:1}},{trace:[{id:'SOURCE',bonus:'AWARD'},{id:'GOAL'}]});
  const rejected=runNative(binary,rules,{items:{SPECIMEN:1}},{trace:[{id:'GOAL'}]});
  if(traced.status!=='trace-replayed'||!traced.researched.includes('GOAL')||rejected.status!=='trace-rejected')
   throw Error('Native exact trace regression failed: '+JSON.stringify({traced,rejected}));
  console.log(JSON.stringify({out,delivered,partial,traced,rejected}));
 }else{
  if(!binary||!mode||!arg)throw Error('usage: node bridge.mjs BINARY --smoke | BINARY TARGET INITIAL.json');
  const data=JSON.parse(gunzipSync(readFileSync(new URL('public/data/soldiers-modern-index.json.gz',root))));
  const catalog=readJson(new URL('public/data/soldier-source-catalog.json',root));
  if(data.meta?.mod?.version!=='v.o2'||catalog.sourceVersion!=='v.o2'||JSON.stringify(data.meta.source.rules)!==JSON.stringify(catalog.sourceHashes))throw Error('Source identity mismatch');
  const initial=readJson(arg);
  console.log(JSON.stringify({...runNative(binary,data.researchRules,initial,{target:mode,itemSupply:data.itemSupply}),target:mode,sourceMetadataSha256:data.meta.source.metadataSha256,sourceHashes:data.meta.source.rules},null,2));
 }
}
