// Source-bound recovery of missing branch prerequisites; no unrestricted planner rerun.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const [input,out]=process.argv.slice(2);assert(input&&out);
const workflow='.github/workflows/produce-soldier-chronology.yml';
const pins={'public/data/soldier-career-normalized-v1-direct.js':'6d30b4a4bbacb5c06d3b6226ce26136eb4ccb89c','public/soldiers/modern/precomputed-research-seeds-v10.js':'d3e0e001e9ea2ead5fe92a8847875b93d8b9146d','public/research-v2/forward/forward-core.js':'229444f907104e9767b6c16a2f77a59d1f44e639','public/soldiers/modern/logical-research-route.js':'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7',[workflow]:'f55199fb6fa50b7fcb317aa95cd28ad61bd91b83'};
const blob=p=>{const b=fs.readFileSync(p);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
const report={schema:'XPZ_A_RED_KEYCARD_SOURCE_RECOVERY_V1',base:'8c38aa9c0571da59253aca2ce52e34d6242fef06',sourceArtifact:16046913545,checks:[],attempts:[],eventAudit:[],actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),stock=(w,id)=>Number(w.items?.[id]??0),arr=x=>Array.isArray(x)?x:[];
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const RED='STR_KEYCARD_RED',KNOW='STR_ACADEMY_COM_KNOWHOW',COMMANDER='STR_SECTOID_COMMANDER',GNOME='STR_GNOME';
try{
 check('exact pinned runtime source blobs',()=>{for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p)});
 const old=JSON.parse(fs.readFileSync(input,'utf8'));assert(old.ok&&!old.actualGameCertified&&!old.productionChanged);assert.equal(old.embraceExtended.actions,2052);assert.equal(old.embraceExtended.research,1377);
 const root=pathToFileURL(resolve('public')+sep),page=new URL('soldiers/modern/',root),missing=[];
 globalThis.fetch=async input=>{const u=new URL(input instanceof Request?input.url:String(input),page);if(u.protocol!=='file:'||!u.pathname.startsWith(root.pathname))throw Error('Unsupported source '+u);try{return new Response(await readFile(fileURLToPath(u)),{status:200})}catch{missing.push(u.pathname.slice(root.pathname.length));return new Response(null,{status:404})}};
 const {loadRuntime}=await import('../public/db-runtime.js'),{loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js'),{loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
 const {prepareForwardData,restoreForwardSession}=await import('../public/research-v2/forward/forward-core.js');
 const {eventScriptVerdict,eventTriggerState,pendingFreeOutcomes}=await import('../public/soldiers/modern/event-chronology.js');
 const {indexedOccurrenceRoutes}=await import('../public/soldiers/modern/logical-research-route.js');
 const {mapSpecimenClaimKey}=await import('../public/soldiers/modern/specimen-supply.js');
 const modern=await loadRuntime('../../data/soldiers-modern-index.json'),catalog=await (await fetch('../../data/soldier-source-catalog.json')).json(),archive=await loadOriginRows(modern,catalog);
 assert(modern.originRows?.length,archive.errors.join('; '));const registry=await loadBranchSoldierResults(),metadata=modern.meta.source.metadataSha256;assert.equal(metadata,registry.sourceMetadataSha256);
 const data={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
 const lines=fs.readFileSync(workflow,'utf8').split('\n').map(s=>s.trimStart()),i=lines.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);
 assert(lines[i+3].startsWith('const acquisitionVersion='));assert(lines[i+4].startsWith('const stable='));assert(lines[i+5].startsWith('const receiptState='));assert(lines[i+6].startsWith('const stateKey='));
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const acquisitionVersion=await new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;')(createHash,readFile,metadata);assert.equal(acquisitionVersion,old.acquisitionVersion);
 const identity=new Function('createHash','acquisitionVersion','session',lines.slice(i+4,i+7).join('\n')+'\nreturn stateKey;');
 const key=s=>identity(createHash,acquisitionVersion,s)(s.current());
 const prefix=old.routes.embrace,baseline=restoreForwardSession(data,prefix);
 const serialize=(_k,v)=>v instanceof Set?[...v]:v instanceof Map?Object.fromEntries(v):v;
 const snapshot=s=>JSON.stringify(s.current(),serialize);
 const active0=[...baseline.current().researched].filter(id=>active(baseline.current(),id));
 const summary=s=>{const w=s.current(),keys=s.exportRoute().steps.filter(x=>x.type==='externalInputs'&&Object.hasOwn(x,'mapLootEvidence')).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));assert.equal(keys.length,new Set(keys).size);return {actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty,pendingFree:!!w.pendingFree,stateKey:key(s),goals:goals.filter(id=>active(w,id)),gnomeStock:stock(w,GNOME),commanderStock:stock(w,COMMANDER),red:active(w,RED),knowhow:active(w,KNOW),gdx010:active(w,'STR_GDX_010'),mapClaims:keys.length}};
 report.before=summary(baseline);report.acquisitionVersion=acquisitionVersion;
 check('exact refreshed Embrace baseline',()=>{assert.equal(key(baseline),old.embraceExtended.stateKey);assert.equal(baseline.actionCount(),2052);assert.equal(baseline.current().researched.size,1377);assert(active(baseline.current(),'STR_EMBRACE_THE_POWER')&&active(baseline.current(),'STR_GDX_010'));assert(!active(baseline.current(),'STR_REJECT_THE_POWER'));assert.deepEqual(baseline.exportRoute(),prefix)});
 const targetRule=id=>{const r=data.researchRules[id];return {id,needItem:!!r?.needItem,neededItem:r?.neededItem??id,dependencies:r?.dependencies??[],requires:r?.requires??[],getOneFree:r?.getOneFree??[],getOneFreeProtected:r?.getOneFreeProtected??{},eventGrants:arr(data.itemSupply?.[id]?.eventGrants).map(x=>({event:x.event,scriptIds:x.scriptIds,grants:x.grants}))}};
 report.rules=[GNOME,COMMANDER,KNOW,RED].map(targetRule);
 const protectedState=s=>{const w=s.current();return w.difficulty===1&&!w.pendingFree&&active(w,'STR_EMBRACE_THE_POWER')&&!active(w,'STR_REJECT_THE_POWER')&&active(w,'STR_GDX_010')&&active0.every(id=>active(w,id))};
 function atomic(s,label,run,goal){
  const n=s.actionCount(),w=s.current(),oldKey=key(s),prior=snapshot(s),executed=[],tickets=[];
  const add=st=>{const r=s.append(st);if(!r.ok)throw Error(r.reason);executed.push(st)};
  const draw=(source,id)=>{const token=s.current().pendingFree,t=pendingFreeOutcomes(token,s.current()).find(x=>x.id===id);if(token?.source!==source||!t||!t.provenanceKnown)throw Error('exact free ticket absent '+source+' -> '+id);tickets.push(t);add({type:'freeResearch',source,research:id,assumeOutcome:t.conditional})};
  try{run(add,draw);if(!goal(s.current()))throw Error('goal not attained');if(!protectedState(s)||s.current().month!==w.month)throw Error('protected state or calendar changed');report.attempts.push({label,month:w.month,ok:true,steps:executed,tickets,added:[...s.current().researched].filter(id=>!w.researched.has(id)).sort()});return true}
  catch(e){while(s.actionCount()>n)s.undo();assert.equal(s.current(),w);assert.equal(snapshot(s),prior);assert.equal(key(s),oldKey);report.attempts.push({label,month:w.month,ok:false,reason:String(e.message),rolledBack:executed.length,unchanged:true});return false}
 }
 const used=(s,script)=>{let month=0;for(const st of s.exportRoute().steps){if(st.type==='advanceMonth')month=st.month;else if(month===s.current().month&&['eventItem','eventResearch'].includes(st.type)&&st.script===script)return true}return false};
 const rewards=(s,item)=>{const rows=[...s.itemRewards(),...s.itemRewards(item)].filter(x=>Number(x.items?.[item])>0),seen=new Set();return rows.filter(x=>{const k=x.receiptKey+'|'+(x.randomItem??'');if(seen.has(k))return false;seen.add(k);return true})};
 function redLab(s,add,draw){
  if(active(s.current(),RED))return;
  if(!active(s.current(),KNOW)){
   add({type:active(s.current(),COMMANDER)?'repeatResearch':'research',id:COMMANDER,...(active(s.current(),COMMANDER)?{assumeAvailability:true}:{})});
   if(s.current().pendingFree)draw(COMMANDER,KNOW);
  }
  if(!active(s.current(),KNOW))throw Error('academy knowhow not granted');
  add({type:'research',id:RED});
 }
 function sourceSearch(s,item,finish,goal){
  const start=stock(s.current(),item);
  for(const r of rewards(s,item)){
   if(atomic(s,'existing receipt '+item+' '+r.receiptKey,(add,draw)=>{add(r.step);assert(stock(s.current(),item)>start);finish(add,draw)},goal))return true;
  }
  const eventIds=[...new Set(arr(data.itemSupply?.[item]?.eventGrants).map(x=>x.event))].sort();
  for(const event of eventIds){
   const routes=indexedOccurrenceRoutes(data,event);
   if(!routes.length)report.eventAudit.push({item,event,month:s.current().month,reason:'no indexed occurrence'});
   for(const {script,step} of routes){
    const w=s.current(),sid=script.script;
    const verdict=eventScriptVerdict({...script,eventId:event},eventTriggerState(w),{mode:'current'}),alreadyUsed=used(s,sid);
    const audit={item,event,script:sid,month:w.month,mode:script.mode,alreadyUsed,verdict};
    report.eventAudit.push(audit);
    if(alreadyUsed||!['eligible','conditional'].includes(verdict.kind)||arr(verdict.unknown).length)continue;
    if(atomic(s,'unused indexed event '+item+' '+event+' '+sid,(add,draw)=>{
     const at=s.actionCount();add(step);
     if(s.current().pendingFree)throw Error('event has unrelated unsettled free research; no arbitrary selection');
     const options=rewards(s,item).filter(x=>x.sourceType==='event'&&x.source===event&&x.sourceIndex===at&&x.script===sid);
     if(!options.length)throw Error('event does not expose actual item receipt');
     // Prefer fixed-only receipt to an unnecessary random award.
     const r=options.find(x=>!x.randomItem)||options[0];add(r.step);if(stock(s.current(),item)<=start)throw Error('receipt did not increase target stock');
     finish(add,draw);
    },goal))return true;
   }
  }
  return false;
 }
 function recover(s){
  if(!active(s.current(),RED)){
   const goal=w=>active(w,RED);
   const finish=(add,draw)=>redLab(s,add,draw);
   // First try existing stock / an already satisfied prerequisite.
   if(!atomic(s,'red keycard from existing world',finish,goal))sourceSearch(s,COMMANDER,finish,goal);
  }
  if(stock(s.current(),GNOME)<1)sourceSearch(s,GNOME,()=>{},w=>stock(w,GNOME)>=1);
 }
 // The original month30 route is immutable; the new month30 attempt is
 // another candidate even if the search fails. Later months are separate.
 recover(baseline);const same=baseline.exportRoute();report.month30=summary(baseline);
 const future=restoreForwardSession(data,same);report.laterMonths=[];
 for(let month=31;month<=33&&(!active(future.current(),RED)||stock(future.current(),GNOME)<1);month++){
  const n=future.actionCount(),w=future.current();const r=future.append({type:'advanceMonth',month});assert.equal(r.ok,true,r.reason);assert(protectedState(future));recover(future);
  report.laterMonths.push({month,actions:future.actionCount(),red:active(future.current(),RED),gnomeStock:stock(future.current(),GNOME),newNonCalendarActions:future.actionCount()-n-1});
 }
 report.later=summary(future);report.routes={month30:same,later:future.exportRoute()};
 report.month30Added=[...baseline.current().researched].filter(id=>!active0.includes(id)).sort();
 report.laterAdded=[...future.current().researched].filter(id=>!active0.includes(id)).sort();
 report.lostActive=active0.filter(id=>!active(future.current(),id));
 report.remainingMars=[...(data.researchRules.STR_MARS_CAPSULE?.dependencies??[])].filter(id=>!active(future.current(),id));
 check('new event slots unique, exact original prefix and no research loss',()=>{
  for(const route of Object.values(report.routes)){assert.deepEqual(route.steps.slice(0,prefix.steps.length),prefix.steps);let month=0;const seen=new Set();for(const [j,st] of route.steps.entries()){if(st.type==='advanceMonth')month=st.month;else if(['eventResearch','eventItem'].includes(st.type)&&st.script){const k=month+':'+st.script;if(j>=prefix.steps.length)assert(!seen.has(k),k);seen.add(k)}}}
  assert(protectedState(baseline)&&protectedState(future));assert.deepEqual(report.lostActive,[]);
 });
 check('both month30 and later candidates fully reproduce actual state keys',()=>{for(const [s,route] of [[baseline,report.routes.month30],[future,report.routes.later]]){const r=restoreForwardSession(data,route);assert.deepEqual(r.current(),s.current());assert.equal(key(r),key(s));assert.deepEqual(r.exportRoute(),route)}assert.deepEqual(missing,[])});
 report.ok=true;
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {routes,eventAudit,rules,attempts,...compact}=report;console.log('RESULT '+JSON.stringify({...compact,attempts:attempts.filter(x=>x.ok),failedAttempts:attempts.filter(x=>!x.ok).length,eventAuditCount:eventAudit.length,failedSample:attempts.filter(x=>!x.ok).slice(0,8)}))}
