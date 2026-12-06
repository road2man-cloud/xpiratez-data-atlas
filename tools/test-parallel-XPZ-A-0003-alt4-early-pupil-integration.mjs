// Integrate the immutable B early-pupil route with A's difficulty split.
// Separate month-30 candidate; never replace the validated month-44 variants.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
import {auditOriginCampaignContext} from '../public/soldiers/modern/origin-campaign-context.js';
const [dir,repairPath,out]=process.argv.slice(2);assert(dir&&repairPath&&out);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const filePins={
 'XPZ-B-0001-gdx-early-continuation-report.json':'bd6ee9226589c29cc613ba6eb795ced1be2a32ff',
 'XPZ-B-0001-gdx-persuasion-probe-report.json':'bbbe0b2a43b44be345c5fd5bffd3f637f107585d',
 'XPZ-B-0001-gdx-pupil-school-rejoin-report.json':'6d2043130a8419c22c0071c7cf229b45d68066b1',
 'XPZ-B-0001-gdx-rejoin-month30-report.json':'43cbf2e5692e106aa0c0fd926e3475b880871773'
};
const paths=Object.keys(filePins);
for(const p of paths)assert.equal(blob(dir+'/'+p),filePins[p],p);
const [early,persuasion,school,rejoin]=paths.map(p=>read(dir+'/'+p));
const repair=read(repairPath);
assert.equal(repair.fullReplay,true);assert.equal(repair.phase,'complete');assert.equal(repair.result.actions,2115);assert.equal(repair.actualGameCertified,false);
for(const [p,h] of Object.entries(repair.pins))assert.equal(blob(p),h,p);
for(const report of [early,persuasion,school,rejoin]){
 assert.equal(report.actualGameCertified,false);assert.equal(report.productionChanged,false);
 for(const [p,h] of Object.entries(report.source.pin))assert.equal(blob(p),h,p);
}
assert.equal(rejoin.end.actions,2129);assert.equal(rejoin.end.research,1423);assert.equal(rejoin.end.month,30);
assert.deepEqual(rejoin.missingFromOriginalFinal,[]);assert.deepEqual(rejoin.blocked,[]);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack),missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const text=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ';
const row=JSON.parse(text.slice(text.indexOf(marker)+marker.length).trim().replace(/;$/,''))[rejoin.source.id];
assert.equal(row.actions.length,2110);
const original=[...row.actions.slice(0,188),...early.newActions,...persuasion.suffix,...school.suffix,...rejoin.rejoinedActions];
assert.equal(original.length,2129);
const rank='STR_CAPTAINS_RANK_04',cloak='STR_CLOAKING_DEVICE';
assert.equal(original[269].id,'STR_GDX_190');assert.equal(original[270].id,'STR_SCHOOL_BOOKS');
assert.equal(original[543].event,'STR_ENJOYING_THE_DREAM');assert.equal(original[543].research,cloak);
assert.equal(original[1664].research,rank);
assert.equal(original[2128].id,'STR_GDX_008');
assert(!original.some(s=>s.type==='collectItemReward'&&s.sourceIndex===543));
assert.equal(original.filter(s=>s.type==='collectItemReward').length,326);
const tec=repair.route.steps.slice(2111);
assert.deepEqual(tec.map(s=>s.research),['STR_WASTELAND_SORCERESS','STR_PINUP_128','STR_TEC_036','STR_TEC_051']);
const expected=new Set([...row.extensionReplay.incrementalCheckpoint.state.researched,...rejoin.addedOverOriginalFinal]);
assert.equal(expected.size,1423);
const target=new Set([...expected,...tec.map(s=>s.research)]);assert.equal(target.size,1427);
const report={schema:'XPZ_ALT4_EARLY_PUPIL_DIFFICULTY_INTEGRATION_V1',sourceB:'20f4a71373ef078c20f36798b1d1cf31639601c5',filePins,sourceRepairArtifact:16001128430,difficulty:1,actualGameCertified:false,finalAdmission:false,productionChanged:false,fullReplay:false,phase:'strict-prefix',rounds:[],blocked:[],receipts:[]};
const session=newForwardSession(data,{contextual:true}),mapped=new Map();
const active=id=>session.current().researched.has(id)&&!session.current().disabled.has(id);
const diff=(a,b)=>[...a].filter(x=>!b.has(x)).sort();
const strip=s=>{const {sourceIndex,receiptKey,...rest}=s;return rest;};
const randomMode=k=>k.endsWith(':randomOneOf');
const groups=[];
for(let i=0;i<original.length;i++){
 const s=original[i];assert.notEqual(s.type,'freeResearch','unpaired free award '+i);
 const g=[i],next=original[i+1];
 if(next?.type==='freeResearch'){assert.equal(next.source,s.id??s.research);g.push(++i);}
 groups.push(g);
}
function attempt(g){
 const before=session.actionCount(),local=[],receipts=[];
 const fail=(index,reason)=>{while(session.actionCount()>before)session.undo();assert.equal(session.actionCount(),before);return {index,reason:String(reason)};};
 for(const i of g){
  let step=i===543?{type:'research',id:cloak}:structuredClone(original[i]);
  if(i===543&&!active(rank))return fail(i,'normal cloak requires active rank04');
  if(step.type==='collectItemReward'){
   const sourceIndex=mapped.get(step.sourceIndex);
   if(sourceIndex===undefined)return fail(i,'deferred source '+step.sourceIndex);
   const choices=session.itemRewards(step.randomItem??null).filter(x=>x.sourceIndex===sourceIndex&&x.source===step.source&&x.sourceType===step.sourceType&&x.script===step.script&&x.randomItem===step.randomItem&&randomMode(x.receiptKey)===randomMode(step.receiptKey));
   if(choices.length!==1)return fail(i,'engine receipt count '+choices.length);
   assert.deepEqual(strip(choices[0].step),strip(step));
   receipts.push({oldIndex:i,oldSource:step.sourceIndex,newSource:sourceIndex,oldKey:step.receiptKey,newKey:choices[0].receiptKey});
   step=choices[0].step;
  }
  const at=session.actionCount(),r=session.append(step);
  if(!r.ok)return fail(i,r.reason);
  local.push([i,at]);
 }
 if(session.current().pendingFree)return fail(g.at(-1),'unsettled free research');
 for(const [i,at] of local){assert(!mapped.has(i));mapped.set(i,at);}
 report.receipts.push(...receipts);return null;
}
try{
 assert.equal(session.append({type:'campaignContext',difficulty:1,assumption:true}).ok,true);
 for(const g of groups.filter(g=>g[0]<543)){
  const f=attempt(g);if(f){report.blocked=[f];throw Error('strict early-pupil prefix rejected '+f.index);}
 }
 assert.equal(mapped.size,543);assert.equal(session.current().month,20);
 assert(active('STR_GDX_190')&&active('STR_SCHOOL_BOOKS'));
 assert(mapped.get(269)<mapped.get(270));
 report.phase='same-month-repair';let window=[];
 function flush(){
  let pending=window;window=[];
  for(let pass=1;pending.length&&pass<=8;pass++){
   const rest=[],blocked=[];let accepted=0;
   for(const g of pending){const f=attempt(g);if(f){rest.push(g);blocked.push(f);}else accepted+=g.length;}
   const round={month:session.current().month,pass,accepted,remaining:rest.reduce((n,g)=>n+g.length,0)};
   report.rounds.push(round);report.blocked=blocked;console.log('ROUND '+JSON.stringify(round));
   pending=rest;if(!accepted)break;
  }
  if(pending.length)throw Error('unresolved within original month; no calendar crossing');
 }
 for(const g of groups.filter(g=>g[0]>=543)){
  if(original[g[0]].type==='advanceMonth'){flush();const f=attempt(g);if(f){report.blocked=[f];throw Error('month barrier rejected');}}
  else window.push(g);
 }
 flush();report.phase='compare-early-pupil';
 const w=session.current();
 assert.equal(mapped.size,2129);assert.equal(session.actionCount(),2130);assert.equal(w.month,30);
 assert.equal(report.receipts.length,326);assert(active('STR_GDX_190')&&active('STR_GDX_008')&&active(cloak)&&active(rank));
 assert(mapped.get(1664)<mapped.get(543));assert.deepEqual(diff(expected,w.researched),[]);assert.deepEqual(diff(w.researched,expected),[]);
 report.fullReplay=true;
 report.phase='append-verified-TEC';
 for(const s of tec){const r=session.append(s);if(!r.ok){report.blocked=[{step:s,reason:r.reason}];throw Error('TEC event rejected');}}
 assert.equal(session.actionCount(),2134);assert.equal(session.current().month,30);
 assert.deepEqual(diff(target,session.current().researched),[]);assert.deepEqual(diff(session.current().researched,target),[]);
 assert(active('STR_TEC_051'));assert(!session.current().pendingFree);
 assert.deepEqual(missing,[]);
 const ctx=auditOriginCampaignContext(session.exportRoute().steps,data);assert.equal(ctx.kind,'compatible');assert.deepEqual(ctx.allowedDifficulties,[1]);
 const soldier=session.current().soldiers.find(s=>s.id==='origin');assert.equal(soldier.state.soldierType,row.body);
 assert.deepEqual(session.history().filter(x=>x.step.type==='transform'&&x.step.soldier==='origin').map(x=>x.step.transform),row.order);
 report.phase='complete';report.ok=true;
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=2;}
finally{
 const w=session.current();
 report.result={actions:session.actionCount(),mappedOriginal:mapped.size,research:w.researched.size,month:w.month,pupil:active('STR_GDX_190'),associate:active('STR_GDX_008'),cloak:active(cloak),tec051:active('STR_TEC_051'),pendingFree:!!w.pendingFree,lostBResearch:diff(expected,w.researched),gainedOverB:diff(w.researched,expected),spaceSurvivalPrerequisites:Object.fromEntries((data.researchRules.STR_SPACE_SURVIVAL.dependencies||[]).map(id=>[id,active(id)?'active':w.disabled.has(id)?'disabled':'undiscovered']))};
 report.mapped=[...mapped.entries()].sort((a,b)=>a[0]-b[0]);
 report.route=session.exportRoute();
 fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('RESULT '+JSON.stringify({phase:report.phase,ok:report.ok,error:report.error,result:report.result,rounds:report.rounds,blocked:report.blocked.slice(0,10),fullReplay:report.fullReplay,receipts:report.receipts.length}));
}
