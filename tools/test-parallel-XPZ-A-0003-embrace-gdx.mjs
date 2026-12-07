// Independent ALT4 alternative; preserve the verified Reject route.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const [input,bInput,out]=process.argv.slice(2);assert(input&&bInput&&out);
const blob=p=>{const b=fs.readFileSync(p);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const workflow='.github/workflows/produce-soldier-chronology.yml';
const pins={'public/data/soldier-career-normalized-v1-direct.js':'2140a395e8ddfae6d430045b84b185a51a78cc22','public/soldiers/modern/precomputed-research-seeds-v10.js':'ea427199777c68d207c7ae6fe3e471c39cfb94ab','public/research-v2/forward/forward-core.js':'229444f907104e9767b6c16a2f77a59d1f44e639','public/soldiers/modern/logical-research-route.js':'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7',[workflow]:'f55199fb6fa50b7fcb317aa95cd28ad61bd91b83'};
const report={schema:'XPZ_A_EMBRACE_GDX_V1',base:'55c0e3806b283aa5dab519b33d5241a5fcd38967',b:'5e92630a1d6ef2601d10aa1fd2db431cf883b9f5',sourceArtifact:16038711537,observedMain:'774755aa10f160b7e6356819c9113c9a0d892d31',latestMainInputsIntegrated:false,checks:[],blocked:[],months:[],bridges:[],actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),stock=(w,id)=>Number(w.items?.[id]??0);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
try{
 check('exact candidate and B report pins',()=>{for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p);assert.equal(blob(bInput),'c45810f33bf102f6d89797c6bb77b78814e8afa5');assert.equal(createHash('sha256').update(fs.readFileSync(bInput)).digest('hex'),'0d000c96e012f64dcffcd299197a00431cd7dae65c561a3531bf901f8c771cb2')});
 const old=read(input),br=read(bInput);assert(old.ok&&!old.actualGameCertified&&!old.finalAdmission);assert.equal(old.after.actions,2137);assert.equal(old.after.research,1429);assert.equal(br.end.actions,589);assert.equal(br.end.research,672);assert(!br.actualGameCertified);
 const magic=br.suffix.slice(-2);assert.deepEqual(magic.map(x=>x.research),['STR_SMUGGLER_CATGIRL','STR_SLAVE_MAGICAL']);
 const root=pathToFileURL(resolve('public')+sep),page=new URL('soldiers/modern/',root),missing=[];
 globalThis.fetch=async input=>{const u=new URL(input instanceof Request?input.url:String(input),page);if(u.protocol!=='file:'||!u.pathname.startsWith(root.pathname))throw Error('Unsupported source '+u);try{return new Response(await readFile(fileURLToPath(u)),{status:200})}catch{missing.push(u.pathname.slice(root.pathname.length));return new Response(null,{status:404})}};
 const {loadRuntime}=await import('../public/db-runtime.js'),{loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js'),{loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
 const {prepareForwardData,restoreForwardSession}=await import('../public/research-v2/forward/forward-core.js');
 const {pendingFreeOutcomes,eventScriptVerdict,eventTriggerState}=await import('../public/soldiers/modern/event-chronology.js');
 const {mapSpecimenClaimKey}=await import('../public/soldiers/modern/specimen-supply.js');
 const modern=await loadRuntime('../../data/soldiers-modern-index.json'),catalog=await (await fetch('../../data/soldier-source-catalog.json')).json(),archive=await loadOriginRows(modern,catalog);
 assert(modern.originRows?.length,archive.errors.join('; '));const registry=await loadBranchSoldierResults(),metadata=modern.meta.source.metadataSha256;assert.equal(metadata,registry.sourceMetadataSha256);
 const data={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
 const lines=fs.readFileSync(workflow,'utf8').split('\n').map(s=>s.trimStart()),i=lines.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);
 assert(lines[i+3].startsWith('const acquisitionVersion='));assert(lines[i+4].startsWith('const stable='));assert(lines[i+5].startsWith('const receiptState='));assert(lines[i+6].startsWith('const stateKey='));
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const acquisitionVersion=await new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;')(createHash,readFile,metadata);
 assert.equal(acquisitionVersion,old.acquisitionVersion);
 const identity=new Function('createHash','acquisitionVersion','session',lines.slice(i+4,i+7).join('\n')+'\nreturn stateKey;');
 const key=s=>identity(createHash,acquisitionVersion,s)(s.current());
 const summary=s=>{const w=s.current();return {actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty,pendingFree:!!w.pendingFree,stateKey:key(s),goals:goals.filter(x=>active(w,x)),hostageStock:stock(w,'STR_HOSTAGE_LOVER_OF_DR_X')}};
 const original=old.route.steps,baseline=restoreForwardSession(data,old.route);
 report.before=summary(baseline);assert.equal(report.before.stateKey,old.after.stateKey);assert.equal(report.before.research,1429);
 const choice=original.findIndex(x=>x.type==='research'&&x.id==='STR_REJECT_THE_POWER');assert.equal(choice,428);
 const s=restoreForwardSession(data,{...old.route,steps:original.slice(0,choice)}),a=id=>active(s.current(),id);
 const originalResearch=new Set(baseline.current().researched),originalActive=[...originalResearch].filter(id=>active(baseline.current(),id));
 const mapping=new Map(Array.from({length:choice},(_,i)=>[i,i])),receiptRemaps=[];
 check('pupil and books before exclusive choice',()=>{assert(a('STR_GDX_190')&&a('STR_SCHOOL_BOOKS'));assert(!a('STR_REJECT_THE_POWER')&&!a('STR_EMBRACE_THE_POWER'));assert.equal(s.current().month,18)});
 const c=s.append({type:'research',id:'STR_EMBRACE_THE_POWER'});assert.equal(c.ok,true,c.reason);assert(!s.current().pendingFree);mapping.set(choice,choice);
 const protectedState=()=>a('STR_EMBRACE_THE_POWER')&&!a('STR_REJECT_THE_POWER')&&a('STR_GDX_190');
 assert(protectedState());
 const groups=[];for(let n=choice+1;n<original.length;n++){const st=original[n];assert.notEqual(st.type,'freeResearch');const g=[n];if(original[n+1]?.type==='freeResearch'){assert.equal(original[n+1].source,st.id??st.research);g.push(++n)}groups.push(g)}
 const rollback=n=>{while(s.actionCount()>n)s.undo()},strip=x=>{const {sourceIndex,receiptKey,...rest}=x;return rest},randomMode=k=>k.endsWith(':randomOneOf');
 function group(g){
  const n=s.actionCount(),w=s.current(),local=[],receipts=[];
  function fail(index,reason){rollback(n);assert.equal(s.current(),w);return {indices:g,index,step:original[index],reason:String(reason),month:w.month}}
  for(const index of g){
   let step=structuredClone(original[index]);
   if(step.type==='collectItemReward'){
    const sourceIndex=mapping.get(step.sourceIndex);if(sourceIndex===undefined)return fail(index,'unreplayed original source '+step.sourceIndex);
    const opts=s.itemRewards(step.randomItem??null).filter(x=>x.sourceIndex===sourceIndex&&x.source===step.source&&x.sourceType===step.sourceType&&x.script===step.script&&x.randomItem===step.randomItem&&randomMode(x.receiptKey)===randomMode(step.receiptKey));
    if(opts.length!==1)return fail(index,'source-bound receipt option count '+opts.length);
    assert.deepEqual(strip(opts[0].step),strip(step));
    receipts.push({oldIndex:index,oldSource:step.sourceIndex,newSource:sourceIndex,oldKey:step.receiptKey,newKey:opts[0].receiptKey});step=opts[0].step;
   }
   const at=s.actionCount(),r=s.append(step);if(!r.ok)return fail(index,r.reason);local.push([index,at]);
  }
  if(s.current().pendingFree||!protectedState())return fail(g.at(-1),'unsettled or lost protected branch/pupil');
  for(const [old,at] of local){assert(!mapping.has(old));mapping.set(old,at)}
  receiptRemaps.push(...receipts);return null;
 }
 let window=[];
 function flush(){let pending=window;window=[];if(!pending.length)return;const month=s.current().month;
  for(let pass=1;pending.length&&pass<=3;pass++){const rest=[],failures=[];let accepted=0;
   for(const g of pending){const f=group(g);if(f){rest.push(g);failures.push(f)}else accepted+=g.length}
   report.months.push({month,pass,accepted,remaining:rest.reduce((n,g)=>n+g.length,0)});
   if(!rest.length)break;if(!accepted||pass===3){report.blocked.push(...failures);break}pending=rest;
  }
 }
 for(const g of groups){if(original[g[0]].type==='advanceMonth'){flush();const f=group(g);assert.equal(f,null,JSON.stringify(f))}else window.push(g)}flush();
 report.receiptRemaps=receiptRemaps;report.mappedOriginal=mapping.size;report.blockedOriginalActions=report.blocked.reduce((n,x)=>n+x.indices.length,0);
 report.afterRejoin=summary(s);report.lostActiveBeforeBridges=originalActive.filter(id=>!a(id)).sort();
 check('all old action dispositions accounted for without calendar crossing',()=>{assert.equal(mapping.size+report.blockedOriginalActions,original.length);assert.equal(s.actionCount(),mapping.size);assert.equal(s.current().month,30);assert.equal(s.current().difficulty,1);assert(protectedState());assert(!s.current().pendingFree)});
 function bridge(steps,label,goal){
  const n=s.actionCount(),w=s.current(),executed=[];let reason=null;
  for(const raw of steps){let step=structuredClone(raw);
   if(step.type==='freeResearch'){const ticket=pendingFreeOutcomes(s.current().pendingFree,s.current()).find(x=>x.id===step.research);if(!ticket){reason='target absent from actual pending tickets';break}step.assumeOutcome=ticket.conditional}
   const r=s.append(step);if(!r.ok){reason=r.reason;break}executed.push(step);
  }
  if(!reason&&(s.current().pendingFree||goal&&!a(goal)||!protectedState()))reason='unsettled or lost protected goal';
  if(reason){rollback(n);assert.equal(s.current(),w);report.bridges.push({label,ok:false,reason,steps});return false}
  report.bridges.push({label,ok:true,steps:executed,addedActions:s.actionCount()-n});return true;
 }
 const lab=id=>a(id)||bridge([{type:'research',id}],id,id);
 lab('STR_GDX_008');lab('STR_GDX_009');lab('STR_HIDDEN_DESIRES');
 if(!a('STR_HOSTAGE_LOVER_OF_DR_X')&&stock(s.current(),'STR_HOSTAGE_LOVER_OF_DR_X')===0){const rs=s.itemRewards().filter(x=>x.sourceType==='research'&&x.source==='STR_GDX_009'&&Number(x.items?.STR_HOSTAGE_LOVER_OF_DR_X)>0);if(rs.length===1)bridge([rs[0].step],'GDX_009 hostage receipt')}
 if(!a('STR_SHADOWTECH')&&a('STR_CLOAKING_DEVICE'))bridge([{type:'repeatResearch',id:'STR_GNOME',assumeAvailability:true},{type:'freeResearch',source:'STR_GNOME',research:'STR_SHADOWTECH',assumeOutcome:true}],'B GNOME award','STR_SHADOWTECH');
 if(lab('STR_SHADOW_CHASING')&&!a('STR_DARK_STAR'))bridge([{type:'repeatResearch',id:'STR_CODEX_GOLD',assumeAvailability:true},{type:'freeResearch',source:'STR_CODEX_GOLD',research:'STR_DARK_STAR',assumeOutcome:true}],'B protected Gold Codex award','STR_DARK_STAR');
 lab('STR_HYPERWAVE_MYSTICISM');
 if(!a('STR_SLAVE_MAGICAL')){
  const chosen=magic[0];let month=0,used=false;for(const {step} of s.history()){if(step.type==='advanceMonth')month=step.month;else if(month===s.current().month&&step.script===chosen.script&&['eventItem','eventResearch'].includes(step.type))used=true}
  const event=data.eventResearchSources[chosen.research]?.find(x=>x.event===chosen.event),sc=event?.scripts.find(x=>x.script===chosen.script),verdict=sc?eventScriptVerdict({...sc,eventId:chosen.event},eventTriggerState(s.current()),{mode:'current'}):null;
  report.magicGate={used,verdict};if(!used&&verdict&&verdict.kind!=='blocked'&&!verdict.unknown?.length)bridge(magic,'B exact magical free research pair','STR_SLAVE_MAGICAL');else report.bridges.push({label:'B magical research pair',ok:false,reason:'monthly script used or eligibility unknown/blocked'});
 }
 if(a('STR_GDX_009')&&a('STR_HYPERWAVE_MYSTICISM')&&a('STR_SLAVE_MAGICAL')&&a('STR_HIDDEN_DESIRES'))lab('STR_HOSTAGE_LOVER_OF_DR_X');
 if(a('STR_GDX_010')&&stock(s.current(),'STR_DOCTOR_X')>0)lab('STR_DOCTOR_X');
 if(a('STR_DOCTOR_X')){lab('STR_GDX_011');lab('STR_GDX_012')}
 report.after=summary(s);report.acquisitionVersion=acquisitionVersion;report.added=[...s.current().researched].filter(id=>!originalResearch.has(id)).sort();report.lostResearch=[...originalResearch].filter(id=>!s.current().researched.has(id)).sort();report.lostActive=originalActive.filter(id=>!a(id)).sort();
 const ids=['STR_EMBRACE_THE_POWER','STR_REJECT_THE_POWER','STR_GDX_190','STR_GDX_008','STR_GDX_009','STR_HIDDEN_DESIRES','STR_SHADOWTECH','STR_CLOAKING_DEVICE','STR_SHADOW_CHASING','STR_DARK_STAR','STR_SHADOW_CHASING_DEP','STR_HYPERWAVE_MYSTICISM','STR_SLAVE_MAGICAL','STR_HOSTAGE_LOVER_OF_DR_X','STR_GDX_010','STR_DOCTOR_X','STR_GDX_011','STR_GDX_012','STR_DOCTOR_X_HIRE','STR_GDX_LAB','STR_UBER_BELTER','STR_SPACE_SURVIVAL',...goals];
 report.frontier=[...new Set(ids)].map(id=>{const r=data.researchRules[id];return {id,active:a(id),disabled:s.current().disabled.has(id),stock:stock(s.current(),r?.neededItem??id),missing:[...(r?.requires??[]),...(r?.dependencies??[])].filter(x=>!a(x)),missingFunctions:(r?.requiresBaseFunc??[]).filter(x=>!s.current().baseFunctions.has(x)),needItem:!!r?.needItem}});
 report.route=s.exportRoute();const claims=report.route.steps.filter(x=>x.type==='externalInputs'&&Object.hasOwn(x,'mapLootEvidence')).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));report.mapClaims={total:claims.length,distinct:new Set(claims).size};
 check('immutable prefix and exclusive branch, no duplicate map claims',()=>{assert.deepEqual(report.route.steps.slice(0,choice),original.slice(0,choice));assert.equal(claims.length,new Set(claims).size);assert(protectedState());assert(!s.current().pendingFree);assert.deepEqual(missing,[])});
 const replay=restoreForwardSession(data,report.route);check('new alternate route full replay and exact state identity',()=>{assert.deepEqual(replay.current(),s.current());assert.equal(key(replay),report.after.stateKey);assert.deepEqual(replay.exportRoute(),report.route)});
 report.ok=true;
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {route,blocked,receiptRemaps,lostActive,lostResearch,lostActiveBeforeBridges,...compact}=report;console.log('RESULT '+JSON.stringify({...compact,blockedGroups:blocked.length,firstBlocked:blocked.slice(0,8),receiptRemapCount:receiptRemaps?.length,lostActiveCount:lostActive?.length,lostResearchCount:lostResearch?.length,lostActiveBeforeBridgesCount:lostActiveBeforeBridges?.length}))}
