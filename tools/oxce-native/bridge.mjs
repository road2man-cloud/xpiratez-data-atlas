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
export function nativeInput(rules,initial,{target,limit=3000,depth=24}){
 const lines=[],known=new Set(Object.keys(rules)),assertId=id=>{if(!known.has(id))throw Error('Unindexed research '+id);return q(id);};
 const flag=(r,k)=>{if(r[k]!=null&&typeof r[k]!=='boolean')throw Error('Invalid boolean '+k);return Number(r[k]===true);};
 for(const [id,r] of Object.entries(rules)){
  const opaque=['spawnedItem','spawnedItemList','spawnedEvent','events','increaseCounter','decreaseCounter','cutscene','unlockFinalMission'].some(k=>Array.isArray(r[k])?r[k].length>0:typeof r[k]==='object'&&r[k]?Object.keys(r[k]).length>0:!!r[k]);
  lines.push(['R',q(id),count(r.cost,'cost '+id),flag(r,'repeatable'),flag(r,'sequentialGetOneFree'),flag(r,'needItem'),flag(r,'destroyItem'),flag(r,'returnsItem'),Number(opaque),q(r.neededItem||id)].join(' '));
 }
 for(const [id,r] of Object.entries(rules)){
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
 lines.push('PLAN '+assertId(target)+' '+count(limit,'limit')+' '+count(depth,'depth'));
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
export function appendNativeResearch(binary,target,data,session,{limit=1200,depth=12,timeoutMs=3500}={}){
 const initial=nativeSnapshot(session.current());
 if(!initial)return {ok:false,reason:'unsupported-native-snapshot'};
 const start=session.history().length;
 let accepted=false;
 try{
  const native=runNative(binary,data.researchRules,initial,{target,limit,depth,timeoutMs});
  if(native.status!=='replayed'||!Array.isArray(native.steps)||!native.steps.length)return {ok:false,reason:native.status||'native-empty'};
  for(const a of native.steps){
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
  }
  const end=nativeSnapshot(session.current());
  if(!end||!end.researched.includes(target)||end.disabled.includes(target)||
    !equal(end.researched,sorted(native.researched))||!equal(end.disabled,sorted(native.disabled))||
    !equal(end.items,stock(native.items))||!equal(end.baseFunctions,initial.baseFunctions)||
    !equal(end.activeResearch,initial.activeResearch))return {ok:false,reason:'native-state-mismatch'};
  accepted=true;
  return {ok:true,kind:'conditional-replayed',history:session.chronologicalHistory?.()||session.history(),
   nativeEvidence:{engineCommit:pin,scope:'native-lab-suffix',prefixActions:start,nativeActions:native.steps.length,
    attempts:native.attempted,actualGameCertified:false}};
 }catch(e){return {ok:false,reason:String(e?.message||e).slice(0,160)};}
 finally{if(!accepted)while(session.history().length>start)session.undo();}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [binary,mode,arg]=process.argv.slice(2);
 if(mode==='--smoke'){
  const rules={SOURCE:{cost:1,needItem:true,neededItem:'SPECIMEN',getOneFree:['AWARD'],sequentialGetOneFree:true,unlocks:['GOAL']},AWARD:{cost:0,requires:['NEVER']},NEVER:{cost:1},GOAL:{cost:1,dependencies:['NEVER']},CLOSE:{cost:1,disables:['SOURCE']}};
  const out=runNative(binary,rules,{items:{SPECIMEN:1}},{target:'GOAL',limit:100,depth:2});
  if(out.status!=='replayed'||out.steps.length!==2||out.steps[0].id!=='SOURCE'||out.steps[0].bonus!=='AWARD'||!out.researched.includes('GOAL'))throw Error('Native source regression failed: '+JSON.stringify(out));
  console.log(JSON.stringify(out)); 
 }else{
  if(!binary||!mode||!arg)throw Error('usage: node bridge.mjs BINARY --smoke | BINARY TARGET INITIAL.json');
  const data=JSON.parse(gunzipSync(readFileSync(new URL('public/data/soldiers-modern-index.json.gz',root))));
  const catalog=readJson(new URL('public/data/soldier-source-catalog.json',root));
  if(data.meta?.mod?.version!=='v.o2'||catalog.sourceVersion!=='v.o2'||JSON.stringify(data.meta.source.rules)!==JSON.stringify(catalog.sourceHashes))throw Error('Source identity mismatch');
  const initial=readJson(arg);
  console.log(JSON.stringify({...runNative(binary,data.researchRules,initial,{target:mode}),target:mode,sourceMetadataSha256:data.meta.source.metadataSha256,sourceHashes:data.meta.source.rules},null,2));
 }
}
