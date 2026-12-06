// Isolated, bounded difficulty-1 ALT4 repair diagnostic. Never admits or publishes a row.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
import {auditOriginCampaignContext} from '../public/soldiers/modern/origin-campaign-context.js';
const pins={
 'public/data/soldier-career-normalized-v1-direct.js':'a2b534fcefcae84626c7fd4eda1c73944af75ff1',
 'public/data/soldiers-modern-index.json':'270fd95ec03e1c8b64d6d538173afec6f86fb1ed',
 'public/db-runtime.js':'ddb120b0c7def5a639116e9c085799013ae7a819',
 'public/soldiers/modern/specimen-supply.js':'09d50354f298399314a1948975908f3ba3ba3820',
 'public/soldiers/modern/logical-research-route.js':'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7',
 'public/research-v2/forward/forward-core.js':'3d32a3dbab22f0d3fa310447eacb8254f699baf4',
 'public/research-v2/forward/registered-routes.json':'1ab5cece900a6a609072aae6b2387caa1133fb0b'
};
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const id='alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const out=process.argv[2];assert(out,'explicit evidence output path required');
const report={schema:'XPZ_ALT4_DIFFICULTY_REPAIR_DIAGNOSTIC_V1',pins,row:id,difficulty:1,actualGameCertified:false,productionChanged:false,fullReplay:false,phase:'init'};
let session,original,expected,accepted=new Map(),receipts=[],blocked=[],rounds=[],missing=[];
const rank='STR_CAPTAINS_RANK_04',cloak='STR_CLOAKING_DEVICE';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function snapshot(){
 if(!session)return;
 const w=session.current();
 report.result={actions:session.actionCount(),originalAccepted:accepted.size,research:w.researched.size,month:w.month,rank04:w.researched.has(rank),cloak:w.researched.has(cloak),pendingFree:!!w.pendingFree,lostResearch:expected?[...expected].filter(x=>!w.researched.has(x)).sort():null,gainedResearch:expected?[...w.researched].filter(x=>!expected.has(x)).sort():null};
 report.originalIndices=[...accepted.entries()].sort((a,b)=>a[0]-b[0]);
 report.unaccepted=original?original.map((_,i)=>i).filter(i=>!accepted.has(i)):[];
 report.blocked=blocked;report.rounds=rounds;report.receipts=receipts;report.missingInputs=missing;
 report.route=session.exportRoute();
}
try{
 for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p);
 const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
 const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
 globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
 const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
 const t=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),m='export const directCareerRows = ';
 const row=JSON.parse(t.slice(t.indexOf(m)+m.length).trim().replace(/;$/,''))[id],cp=row.extensionReplay.incrementalCheckpoint;
 original=row.actions;assert.equal(original.length,2110);assert.equal(cp.actionCount,2110);
 assert(Array.isArray(cp.state.researched));expected=new Set(cp.state.researched);assert.equal(expected.size,1416);
 assert.deepEqual(original[508],{type:'eventResearch',research:cloak,event:'STR_ENJOYING_THE_DREAM',script:'STR_ENJOYING_THE_DREAM',assumeOutcome:true});
 assert.equal(original[1638].research,rank);
 assert(!original.some(x=>x.type==='collectItemReward'&&x.sourceIndex===508),'old cloak source has dependent receipt');
 assert.deepEqual(data.researchRules[cloak].dependencies,['STR_SHADOWS',rank]);
 assert.equal(data.researchRules[cloak].cost,20);
 session=newForwardSession(data,{contextual:true});
 assert.equal(session.append({type:'campaignContext',difficulty:1,assumption:true}).ok,true);
 // Pair each source with its immediate free award. Roll back failed pairs as a unit.
 const groups=[];
 for(let i=0;i<original.length;i++){
  const s=original[i];assert.notEqual(s.type,'freeResearch','unpaired free award at '+i);
  const g=[i];const next=original[i+1];
  if(next?.type==='freeResearch'){assert.equal(next.source,s.id??s.research,'free source '+i);g.push(++i);}
  groups.push(g);
 }
 assert.equal(groups.filter(g=>g.length===2).length,318);
 const randomMode=k=>k.endsWith(':randomOneOf');
 function attempt(g){
  const before=session.actionCount(),mapped=[],localReceipts=[];
  function fail(index,reason){
   while(session.actionCount()>before)session.undo();
   assert.equal(session.actionCount(),before);
   return {index,reason:String(reason)};
  }
  for(const i of g){
   let step=i===508?{type:'research',id:cloak}:structuredClone(original[i]);
   if(i===508&&!session.current().researched.has(rank))return fail(i,'normal cloaking requires rank04');
   if(step.type==='collectItemReward'){
    const sourceIndex=accepted.get(step.sourceIndex);
    if(sourceIndex===undefined)return fail(i,'source action deferred: '+step.sourceIndex);
    const candidates=session.itemRewards(step.randomItem??null).filter(r=>r.sourceIndex===sourceIndex&&r.sourceType===step.sourceType&&r.source===step.source&&r.script===step.script&&r.randomItem===step.randomItem&&randomMode(r.receiptKey)===randomMode(step.receiptKey));
    if(candidates.length!==1)return fail(i,'unique engine receipt unavailable: '+candidates.length);
    const newStep=candidates[0].step;
    localReceipts.push({originalIndex:i,oldSource:step.sourceIndex,newSource:sourceIndex,oldKey:step.receiptKey,newKey:newStep.receiptKey});
    step=newStep;
   }
   const newIndex=session.actionCount(),result=session.append(step);
   if(!result.ok)return fail(i,result.reason);
   mapped.push([i,newIndex]);
  }
  if(session.current().pendingFree)return fail(g.at(-1),'unexpected pending free award');
  for(const [i,n] of mapped){assert(!accepted.has(i));accepted.set(i,n);}
  receipts.push(...localReceipts);return null;
 }
 report.phase='strict-prefix';
 for(const g of groups.filter(g=>g[0]<508)){
  const failure=attempt(g);if(failure){blocked=[failure];throw Error('strict prefix blocked at '+failure.index);}
 }
 assert.equal(accepted.size,508);assert.equal(session.current().month,20);
 report.phase='same-month-repair';
 // Preserve the original month barriers. Retry only inside each window,
 // including source/reward pairs. Never invent inputs or cross month gates.
 let window=[];
 function flush(){
  let pending=window;window=[];
  for(let pass=1;pending.length&&pass<=8;pass++){
   const rest=[],failures=[];let count=0;
   for(const g of pending){const failure=attempt(g);if(failure){rest.push(g);failures.push(failure);}else count+=g.length;}
   rounds.push({month:session.current().month,pass,accepted:count,remaining:rest.reduce((n,g)=>n+g.length,0)});
   console.log('ROUND '+JSON.stringify(rounds.at(-1)));
   pending=rest;blocked=failures;if(!count)break;
  }
  if(pending.length)throw Error('unresolved within original month; no calendar crossing');
 }
 for(const g of groups.filter(g=>g[0]>=508)){
  if(original[g[0]].type==='advanceMonth'){
   flush();const failure=attempt(g);if(failure){blocked=[failure];throw Error('month barrier rejected');}
  }else window.push(g);
 }
 flush();report.phase='check-repaired-prefix';
 assert.equal(accepted.size,2110);
 assert.equal(session.actionCount(),2111);
 assert.equal(receipts.length,322);
 assert.equal(session.current().month,30);
 assert.equal(session.current().researched.has(cloak),true);
 assert.equal(session.current().researched.has(rank),true);
 assert(accepted.get(1638)<accepted.get(508),'rank must precede cloak');
 assert.deepEqual([...expected].filter(x=>!session.current().researched.has(x)),[]);
 assert.deepEqual([...session.current().researched].filter(x=>!expected.has(x)),[]);
 assert.deepEqual(missing,[]);
 report.fullReplay=true;
 const steps=session.history().map(x=>x.step);
 report.compatibility=[1,2,3,4].map(difficulty=>({difficulty,...auditOriginCampaignContext([{...steps[0],difficulty},...steps.slice(1)],data)}));
 assert(report.compatibility.every(x=>x.kind==='compatible'),'not all difficulty contexts compatible');
 report.phase='tec051-diagnostic';
 // Only after the repaired prefix has passed. This is not a repeat of the
 // incompatible old prefix join, nor the B prison/red suffix.
 const tec=[
  {type:'eventResearch',event:'STR_WASTELAND_SORCERESS',script:'STR_WASTELAND_SORCERESS_ACCEL',research:'STR_WASTELAND_SORCERESS',assumeOutcome:true},
  {type:'eventResearch',event:'STR_TEC_EVENT_FIRST_CONTACT',script:'STR_TEC_EVENT_FIRST_CONTACT',research:'STR_PINUP_128',assumeOutcome:true},
  {type:'eventResearch',event:'STR_TEC_EVENT_SECOND_CONTACT',script:'STR_TEC_EVENT_FIRST_CONTACT',research:'STR_TEC_036',assumeOutcome:true},
  {type:'eventResearch',event:'STR_ALERT_COMMS_DISRUPTION',script:'STR_ALERT_COMMS_DISRUPTION',research:'STR_TEC_051',assumeOutcome:true}
 ];
 report.tecAccepted=[];
 for(const step of tec){const r=session.append(step);if(!r.ok){blocked=[{step,reason:r.reason}];throw Error('TEC diagnostic rejected');}report.tecAccepted.push(step.research);}
 assert.equal(session.current().researched.has('STR_TEC_051'),true);
 report.phase='complete';
}catch(e){report.error=String(e.stack??e);process.exitCode=2;}
finally{snapshot();fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify({phase:report.phase,error:report.error,result:report.result,rounds,blocked:blocked.slice(0,8),fullReplay:report.fullReplay,tecAccepted:report.tecAccepted}));}
