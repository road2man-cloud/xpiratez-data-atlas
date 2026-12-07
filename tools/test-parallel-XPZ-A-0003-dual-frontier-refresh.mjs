// Validate refreshed inputs and independently preserve both branches. No production writes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const [oldDirect,oldSeed,rejectFile,embraceFile,bFile,out]=process.argv.slice(2);assert(out&&bFile);
const direct='public/data/soldier-career-normalized-v1-direct.js',seed='public/soldiers/modern/precomputed-research-seeds-v10.js',workflow='.github/workflows/produce-soldier-chronology.yml';
const pins={[direct]:'6d30b4a4bbacb5c06d3b6226ce26136eb4ccb89c',[seed]:'d3e0e001e9ea2ead5fe92a8847875b93d8b9146d',[oldDirect]:'2140a395e8ddfae6d430045b84b185a51a78cc22',[oldSeed]:'ea427199777c68d207c7ae6fe3e471c39cfb94ab',[workflow]:'f55199fb6fa50b7fcb317aa95cd28ad61bd91b83','public/research-v2/forward/forward-core.js':'229444f907104e9767b6c16a2f77a59d1f44e639','public/soldiers/modern/logical-research-route.js':'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7',[bFile]:'4870e2b5a3e20eacd14ac0b7ae538a7a2b492571'};
const report={schema:'XPZ_A_DUAL_FRONTIER_REFRESH_V1',base:'8971f1a10458b94e9051959b2dedd334c705f23f',main:'5ed6e15c88f3d890e908ffb16aca079cfe431e8f',b:'258cb84bdac828db94ffe54140892a0c5ce18cb2',checks:[],attempts:[],actualGameCertified:false,productionChanged:false,finalAdmission:false};
const sha=(p,algorithm='sha256')=>createHash(algorithm).update(fs.readFileSync(p)).digest('hex'),blob=p=>{const b=fs.readFileSync(p);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const parseDirect=p=>{const s=fs.readFileSync(p,'utf8');return JSON.parse(s.split('export const directCareerRows = ')[1].trim().replace(/;$/,''))};
const parseSeed=p=>{const s=fs.readFileSync(p,'utf8');return JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1))};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),stock=(w,id)=>Number(w.items?.[id]??0);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const serialize=(_k,v)=>v instanceof Set?[...v]:v instanceof Map?Object.fromEntries(v):v;
try{
 check('exact latest and old blobs, immutable B evidence',()=>{for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p);assert.equal(sha(bFile),'8f5dd2bfe7d3f98abde246dcd384f01f223fd6272e3a78cd067982dfc1032e28')});
 const oldRows=parseDirect(oldDirect),rows=parseDirect(direct),id=Object.keys(rows)[0];assert.deepEqual(Object.keys(rows),Object.keys(oldRows));assert.equal(Object.keys(rows).length,1);
 const row=rows[id],previous=oldRows[id],cp=row.extensionReplay.incrementalCheckpoint,attempts=row.extensionReplay.cloudAttempts,prior=previous.extensionReplay.cloudAttempts;
 const count=a=>Object.values(a.targets).reduce((n,r)=>n+Number(r.tries||0),0);
 const previousSeed=parseSeed(oldSeed),newSeed=parseSeed(seed);
 report.inputDelta={actions:row.actions.length,research:cp.state.researched.length,triesOld:count(prior),triesNew:count(attempts),targets:Object.keys(attempts.targets).length,cascade:attempts.pendingCascadeTasks.length,oldSeedRows:Object.keys(previousSeed.rows).length,newSeedRows:Object.keys(newSeed.rows).length,changedSeedRows:Object.keys(newSeed.rows).filter(k=>JSON.stringify(newSeed.rows[k])!==JSON.stringify(previousSeed.rows[k])).length,seedPrefixIndexUnchanged:JSON.stringify(previousSeed.prefixIndex)===JSON.stringify(newSeed.prefixIndex)};
 check('canonical checkpoint and all historical trial counters retained',()=>{assert.deepEqual(row.actions,previous.actions);assert.deepEqual(cp,previous.extensionReplay.incrementalCheckpoint);assert.equal(row.actions.length,2110);assert.equal(count(prior),11874);assert.equal(count(attempts),12030);for(const [k,v] of Object.entries(prior.targets)){assert(Object.hasOwn(attempts.targets,k));assert(Number(attempts.targets[k].tries||0)>=Number(v.tries||0),k)}assert.equal(Object.keys(attempts.targets).length,935);assert.equal(Object.keys(newSeed.rows).length,463);assert.deepEqual(previousSeed.rows,newSeed.rows);assert.deepEqual(previousSeed.prefixIndex,newSeed.prefixIndex)});
 const root=pathToFileURL(resolve('public')+sep),page=new URL('soldiers/modern/',root),missing=[];
 globalThis.fetch=async input=>{const u=new URL(input instanceof Request?input.url:String(input),page);if(u.protocol!=='file:'||!u.pathname.startsWith(root.pathname))throw Error('Unsupported source '+u);try{return new Response(await readFile(fileURLToPath(u)),{status:200})}catch{missing.push(u.pathname.slice(root.pathname.length));return new Response(null,{status:404})}};
 const {loadRuntime}=await import('../public/db-runtime.js'),{loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js'),{loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
 const {prepareForwardData,newForwardSession,restoreForwardSession}=await import('../public/research-v2/forward/forward-core.js');
 const {mapSpecimenClaimKey,mapSpecimenRoutes,checkMapSpecimenAssumption,specimenPurchase}=await import('../public/soldiers/modern/specimen-supply.js');
 const {produceLogicalStockRoute,produceLogicalResearchRoute}=await import('../public/soldiers/modern/logical-research-route.js');
 const modern=await loadRuntime('../../data/soldiers-modern-index.json'),catalog=await (await fetch('../../data/soldier-source-catalog.json')).json(),archive=await loadOriginRows(modern,catalog);
 assert(modern.originRows?.length,archive.errors.join('; '));const registry=await loadBranchSoldierResults(),metadata=modern.meta.source.metadataSha256;
 assert.equal(metadata,registry.sourceMetadataSha256);assert.equal(metadata,cp.sourceMetadataSha256);
 const data={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
 const lines=fs.readFileSync(workflow,'utf8').split('\n').map(s=>s.trimStart()),i=lines.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);
 assert(lines[i+3].startsWith('const acquisitionVersion='));assert(lines[i+4].startsWith('const stable='));assert(lines[i+5].startsWith('const receiptState='));assert(lines[i+6].startsWith('const stateKey='));
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const version=new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;');
 const acquisitionVersion=await version(createHash,readFile,metadata),oldVersion=await version(createHash,p=>readFile(p===seed?oldSeed:p),metadata);
 assert.equal(oldVersion,'4d40c505fbd53335e6ce8bc2a196ab58356083054aa8a3f4b07987f32b8b3d4a');assert.notEqual(acquisitionVersion,oldVersion);
 report.acquisitionVersion=acquisitionVersion;report.oldAcquisitionVersion=oldVersion;
 const identity=new Function('createHash','acquisitionVersion','session',lines.slice(i+4,i+7).join('\n')+'\nreturn stateKey;');
 const key=(s,v=acquisitionVersion)=>identity(createHash,v,s)(s.current());
 const claims=s=>s.exportRoute().steps.filter(x=>x.type==='externalInputs'&&Object.hasOwn(x,'mapLootEvidence')).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));
 const summary=s=>{const w=s.current(),keys=claims(s);assert.equal(keys.length,new Set(keys).size);return {actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty??null,pendingFree:!!w.pendingFree,stateKey:key(s),goals:goals.filter(x=>active(w,x)),mapClaims:keys.length,distinctClaims:new Set(keys).size,hostageStock:stock(w,'STR_HOSTAGE_LOVER_OF_DR_X')}};
 const canonical=newForwardSession(data,{contextual:true});
 for(const [n,st] of row.actions.entries()){const r=canonical.append(st);assert.equal(r.ok,true,'canonical '+n+' '+r.reason)}
 report.canonical=summary(canonical);
 check('canonical full serialized world and action history unchanged',()=>{assert.deepEqual(canonical.exportRoute().steps,row.actions);assert.deepEqual(JSON.parse(JSON.stringify(canonical.current(),serialize)),cp.state);assert.equal(report.canonical.research,1416);assert(!report.canonical.pendingFree)});
 report.historicalSignatureMatches=Object.values(attempts.targets).filter(x=>x.stateSignature===report.canonical.stateKey).length;assert.equal(report.historicalSignatureMatches,0);
 const oldR=read(rejectFile),oldE=read(embraceFile),b=read(bFile);assert(oldR.ok&&oldE.ok&&!oldR.actualGameCertified&&!oldE.actualGameCertified);assert.equal(b.end.actions,2140);assert.equal(b.end.research,1430);assert.deepEqual(b.lost,[]);
 const reject=restoreForwardSession(data,oldR.route),embrace=restoreForwardSession(data,oldE.route);
 report.reject=summary(reject);report.embrace=summary(embrace);
 check('both existing branches replay with new acquisition identity',()=>{for(const [s,old,counts] of [[reject,oldR,[2137,1429]],[embrace,oldE,[2044,1371]]]){assert.equal(s.actionCount(),counts[0]);assert.equal(s.current().researched.size,counts[1]);assert.equal(key(s,oldVersion),old.after.stateKey);assert.notEqual(key(s),old.after.stateKey);assert.deepEqual(s.exportRoute(),old.route);assert.equal(s.current().month,30);assert.equal(s.current().difficulty,1);assert(!s.current().pendingFree)}assert(active(reject.current(),'STR_REJECT_THE_POWER'));assert(active(embrace.current(),'STR_EMBRACE_THE_POWER'));assert(active(embrace.current(),'STR_GDX_010'))});
 // Integrate B's already verified three-action witness into the new guarded
 // environment, not another supply search. Preserve the exact B actions.
 const beforeR=reject.current(),baseResearch=[...beforeR.researched],baseActive=baseResearch.filter(id=>active(beforeR,id));
 assert.deepEqual(b.suffix.map(x=>x.type),['externalInputs','manufacture','research']);assert.equal(b.suffix[0].funds,5000);assert.deepEqual(b.suffix[0].items,{});assert.deepEqual(b.suffix[0].functions,[]);assert.equal(b.suffix[1].recipe,'STR_SECTOID_LEADER_SALVAGE');assert.equal(b.suffix[2].id,'STR_SLAVE_MAGICAL');
 for(const st of b.suffix){const r=reject.append(st);assert.equal(r.ok,true,r.reason)}
 report.rejectExtended=summary(reject);
 check('B exact fixed manufacture and magical research replay under refreshed guard',()=>{assert.equal(reject.actionCount(),2140);assert.equal(reject.current().researched.size,1430);assert.deepEqual(baseActive.filter(id=>!active(reject.current(),id)),[]);assert.deepEqual(baseResearch.filter(id=>!reject.current().researched.has(id)),[]);assert(active(reject.current(),'STR_SLAVE_MAGICAL'));assert.equal(stock(reject.current(),'STR_HOSTAGE_LOVER_OF_DR_X'),1);assert.equal(stock(reject.current(),'STR_SECTOID_LEADER'),stock(beforeR,'STR_SECTOID_LEADER')-1);assert.equal(stock(reject.current(),'STR_SECTOID_COMMANDER'),stock(beforeR,'STR_SECTOID_COMMANDER'));assert.deepEqual(reject.exportRoute().steps.slice(2137),b.suffix)});
 // A-only branch loss recovery: bounded strict planner, never grant external
 // item/facility stock, never change branch or month, no new opaque event draw.
 const w0=embrace.current(),active0=[...w0.researched].filter(id=>active(w0,id)),lostBefore=oldE.lostActive??[];
 const snapshot=s=>JSON.stringify(s.current(),serialize);
 const auditIds=['STR_GNOME','STR_DATA_DISK_B','STR_MARS_TUNNELS','STR_KEYCARD_BLUE','STR_KEYCARD_RED'];
 report.frontierBefore=auditIds.map(id=>{const w=embrace.current(),r=data.researchRules[id],s=data.itemSupply?.[id];return {id,active:active(w,id),stock:stock(w,id),rulePresent:!!r,disabled:w.disabled.has(id),missing:[...(r?.requires??[]),...(r?.dependencies??[])].filter(x=>!active(w,x)),purchase:specimenPurchase(data,id,1),mapSourceCount:s?.mapLoot?.sourceCount??0,eventGrants:(s?.eventGrants??[]).map(x=>x.event),mapRoutes:mapSpecimenRoutes(data,id,1,w.month).length}});
 const allowed=new Set(['research','repeatResearch','freeResearch','eventResearch','eventItem','missionResearch','manufacture','collectItemReward','purchaseSpecimen']);
 const tryTarget=(target,kind)=>{
  if(kind==='stock'?stock(embrace.current(),target)>0:active(embrace.current(),target)){report.attempts.push({target,kind,skipped:'already satisfied'});return}
  const n=embrace.actionCount(),before=snapshot(embrace),beforeKey=key(embrace),w=embrace.current(),priorActive=[...w.researched].filter(id=>active(w,id));
  const rollback=()=>{while(embrace.actionCount()>n)embrace.undo();assert.equal(snapshot(embrace),before);assert.equal(key(embrace),beforeKey)};
  let result;
  const opts={newSession:()=>embrace,trustedForwardSession:true,requireAcquiredSpecimens:true,maxExternalUnits:0,avoidActive:['STR_REJECT_THE_POWER'],seedProtectedResearch:priorActive,preserveStockResearch:priorActive,priorityGoals:goals,maxAttempts:180,maxVisits:600,maxDepth:30,maxMethods:12,maxChoiceRetries:1,deadlineMs:Date.now()+12000};
  try{result=kind==='stock'?produceLogicalStockRoute(target,1,data,opts):produceLogicalResearchRoute(target,data,opts)}catch(e){rollback();report.attempts.push({target,kind,ok:false,reason:String(e.message)});return}
  const steps=embrace.exportRoute().steps.slice(n),after=embrace.current(),lost=priorActive.filter(id=>!active(after,id));
  let reason=result.kind!=='conditional-replayed'?(result.reason??result.kind):null;
  if(!reason&&(kind==='stock'?stock(after,target)<1:!active(after,target)))reason='target not satisfied';
  if(!reason&&(after.pendingFree||after.month!==30||after.difficulty!==1||!active(after,'STR_EMBRACE_THE_POWER')||active(after,'STR_REJECT_THE_POWER')||lost.length))reason='unsafe calendar, branch, pending or research loss';
  if(!reason&&steps.some(x=>!allowed.has(x.type)))reason='unadmitted new action type (including external inputs/month change)';
  // Audit newly proposed event use against original month history; no
  // extra same-script occurrences admitted during this incremental search.
  if(!reason){
   let month=0;const seen=new Set();
   for(const [j,st] of embrace.exportRoute().steps.entries()){
    if(st.type==='advanceMonth')month=st.month;
    else if(['eventResearch','eventItem'].includes(st.type)&&st.script){const k=month+':'+st.script;if(j>=n&&seen.has(k)){reason='new same-month event script repeat';break}seen.add(k)}
   }
  }
  if(reason){rollback();report.attempts.push({target,kind,ok:false,reason:String(reason).slice(0,1000),attempts:result.attempts??null,visits:result.visits??null,deadlineStopped:!!result.deadlineStopped,unchanged:true});return}
  report.attempts.push({target,kind,ok:true,actions:steps.length,steps,added:[...after.researched].filter(id=>!w.researched.has(id)).sort(),lost});
 };
 tryTarget('STR_GNOME','stock');tryTarget('STR_DATA_DISK_B','stock');for(const id of auditIds.slice(2))tryTarget(id,'research');
 report.embraceExtended=summary(embrace);report.recoveredOldLosses=lostBefore.filter(id=>active(embrace.current(),id)).sort();report.embraceNewResearch=[...embrace.current().researched].filter(id=>!w0.researched.has(id)).sort();report.embraceLostActive=active0.filter(id=>!active(embrace.current(),id));
 report.routes={reject:reject.exportRoute(),embrace:embrace.exportRoute()};
 check('both refreshed extended candidates independently reproduce exact worlds',()=>{for(const [label,s] of [['reject',reject],['embrace',embrace]]){const x=restoreForwardSession(data,report.routes[label]);assert.deepEqual(x.current(),s.current());assert.equal(key(x),key(s));assert.deepEqual(x.exportRoute(),report.routes[label]);assert(!x.current().pendingFree)}assert.deepEqual(report.embraceLostActive,[]);assert.deepEqual(missing,[])});
 report.ok=true;
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {routes,...compact}=report;console.log('RESULT '+JSON.stringify(compact))}
