// A-only integration of B's verified research frontier into the refreshed guarded candidate.
// Do not change the existing campaign choice or manufacture a missing specimen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const [pupil,bReport,out]=process.argv.slice(2);assert(pupil&&bReport&&out);
const sha=(p,alg='sha256')=>createHash(alg).update(fs.readFileSync(p)).digest('hex');
const blob=p=>{const bytes=fs.readFileSync(p);return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};
const workflow='.github/workflows/produce-soldier-chronology.yml';
const pins={'public/data/soldier-career-normalized-v1-direct.js':'2140a395e8ddfae6d430045b84b185a51a78cc22','public/soldiers/modern/precomputed-research-seeds-v10.js':'ea427199777c68d207c7ae6fe3e471c39cfb94ab','public/research-v2/forward/forward-core.js':'229444f907104e9767b6c16a2f77a59d1f44e639','public/soldiers/modern/logical-research-route.js':'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7',[workflow]:'f55199fb6fa50b7fcb317aa95cd28ad61bd91b83'};
const report={schema:'XPZ_A_HYPERWAVE_FRONTIER_INTEGRATION_V1',base:'e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b',b:'f70f62a1eee261be13edd4ed8304de4234dd7d20',sourceArtifact:16003883711,pins,checks:[],attempts:[],actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
const ids=['STR_SOULSENSE','STR_ANUS','STR_UK','STR_HYPERWAVE_MYSTICISM','STR_GDX_009','STR_HIDDEN_DESIRES','STR_SLAVE_MAGICAL','STR_HOSTAGE_LOVER_OF_DR_X','STR_GDX_010','STR_DOCTOR_X','STR_GDX_011','STR_GDX_012','STR_DOCTOR_X_HIRE','STR_GDX_LAB','STR_UBER_BELTER','STR_SPACE_SURVIVAL','STR_MARS_CAPSULE','STR_REJECT_THE_POWER','STR_EMBRACE_THE_POWER','STR_SHADOW_CHASING','STR_SHADOW_CHASING_DEP','STR_HYPERWAVES','STR_SECTOWEED','STR_HIDDEN_DESIRES_PREQ'];
try{
 check('exact candidate and B report pins',()=>{for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p);assert.equal(blob(bReport),'c4eaf0f1762b8f09acbd93628a729ceb6ee152f8');assert.equal(sha(bReport),'fdfa1100fde79f1e3c0473b11ed27f5e1fa36bbbf5433037c7f3852425573eb5')});
 const prior=JSON.parse(fs.readFileSync(pupil,'utf8')),b=JSON.parse(fs.readFileSync(bReport,'utf8'));
 assert.equal(prior.ok,true);assert.equal(prior.fullReplay,true);assert.equal(prior.actualGameCertified,false);
 assert.equal(b.schema,'XPZ_B_GDX_HYPERWAVE_CONTINUATION_V1');assert.equal(b.end.actions,566);assert.equal(b.end.research,656);assert.equal(b.end.month,22);assert.equal(b.end.difficulty,1);assert.deepEqual(b.lost,[]);assert.equal(b.actualGameCertified,false);
 assert.deepEqual(b.suffix.map(x=>x.id??x.research),['STR_SOULSENSE','STR_ANUS','STR_HUMAN_MALE_3','STR_UK','STR_HYPERWAVE_MYSTICISM']);
 const root=pathToFileURL(resolve('public')+sep),page=new URL('soldiers/modern/',root),missing=[];
 globalThis.fetch=async input=>{const u=new URL(input instanceof Request?input.url:String(input),page);if(u.protocol!=='file:'||!u.pathname.startsWith(root.pathname))throw Error('Unsupported source '+u);try{return new Response(await readFile(fileURLToPath(u)),{status:200})}catch{missing.push(u.pathname.slice(root.pathname.length));return new Response(null,{status:404})}};
 const {loadRuntime}=await import('../public/db-runtime.js');
 const {loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js');
 const {loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
 const {prepareForwardData,restoreForwardSession}=await import('../public/research-v2/forward/forward-core.js');
 const modern=await loadRuntime('../../data/soldiers-modern-index.json');
 const catalog=await (await fetch('../../data/soldier-source-catalog.json')).json(),archive=await loadOriginRows(modern,catalog);
 assert(modern.originRows?.length,archive.errors.join('; '));
 const registry=await loadBranchSoldierResults(),metadata=modern.meta.source.metadataSha256;
 assert.equal(metadata,registry.sourceMetadataSha256);
 const data={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
 const lines=fs.readFileSync(workflow,'utf8').split('\n').map(x=>x.trimStart()),i=lines.findIndex(x=>x==="const engineHash=createHash('sha256');");assert(i>=0);
 assert(lines[i+3].startsWith('const acquisitionVersion='));assert(lines[i+4].startsWith('const stable='));assert(lines[i+5].startsWith('const receiptState='));assert(lines[i+6].startsWith('const stateKey='));
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const acquisitionVersion=await new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;')(createHash,readFile,metadata);
 assert.equal(acquisitionVersion,'4d40c505fbd53335e6ce8bc2a196ab58356083054aa8a3f4b07987f32b8b3d4a');
 const identity=new Function('createHash','acquisitionVersion','session',lines.slice(i+4,i+7).join('\n')+'\nreturn stateKey;');
 const s=restoreForwardSession(data,prior.route),key=()=>identity(createHash,acquisitionVersion,s)(s.current());
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 const stock=id=>Number(s.current().items[id]??0);
 const summary=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pendingFree:!!s.current().pendingFree,stateKey:key()});
 const frontier=id=>{const r=data.researchRules[id],w=s.current();return {id,active:active(id),disabled:w.disabled.has(id),stock:stock(r?.neededItem??id),needItem:!!r?.needItem,requires:r?.requires??[],dependencies:r?.dependencies??[],missing:[...(r?.requires??[]),...(r?.dependencies??[])].filter(x=>!active(x)),requiresBaseFunc:r?.requiresBaseFunc??[],missingFunctions:(r?.requiresBaseFunc??[]).filter(x=>!w.baseFunctions.has(x)),rulePresent:!!r}};
 report.before=summary();report.acquisitionVersion=acquisitionVersion;report.beforeFrontier=ids.map(frontier);
 const oldResearch=new Set(s.current().researched),oldActive=[...oldResearch].filter(active),oldDisabled=[...s.current().disabled].sort();
 check('exact prior A route and live state identity',()=>{assert.deepEqual(report.before,{actions:2134,research:1427,month:30,difficulty:1,pendingFree:false,stateKey:'20bf55215967f65b79f502e4f086dd79ba434bddd7acd50770c81314f46c15ec'});assert.deepEqual(s.exportRoute(),prior.route);assert(active('STR_REJECT_THE_POWER'));assert(!active('STR_EMBRACE_THE_POWER'));assert(active('STR_GDX_008'));for(const id of ['STR_SOULSENSE','STR_ANUS','STR_UK'])assert(active(id),id)});
 const serialize=(_k,v)=>v instanceof Set?[...v]:v instanceof Map?Object.fromEntries(v):v;
 const snapshot=()=>JSON.stringify(s.current(),serialize);
 const rollback=n=>{while(s.actionCount()>n)s.undo()};
 function attempt(step,tag){
  const n=s.actionCount(),before=snapshot(),oldKey=key(),r=s.append(step);
  if(!r.ok){assert.equal(s.actionCount(),n);assert.equal(snapshot(),before);assert.equal(key(),oldKey);report.attempts.push({tag,step,ok:false,reason:r.reason??null,unchanged:true});return false}
  const lost=oldActive.filter(id=>!active(id)),lostResearch=[...oldResearch].filter(id=>!s.current().researched.has(id));
  if(lost.length||lostResearch.length||s.current().pendingFree){
   rollback(n);assert.equal(snapshot(),before);assert.equal(key(),oldKey);
   report.attempts.push({tag,step,ok:false,reason:'unsafe extension: prior research loss or unsettled free draw',lost,lostResearch,unchanged:true});return false;
  }
  report.attempts.push({tag,step,ok:true,added:r.trace?.added??[],afterActions:s.actionCount()});return true;
 }
 function lab(id,tag){
  if(active(id)){report.attempts.push({tag,id,skipped:'already active'});return true}
  return attempt({type:'research',id},tag);
 }
 // B's first four actions are already represented by three active A topics.
 report.bReconciliation=b.suffix.slice(0,4).map(step=>({step,disposition:'existing active research; do not replay duplicate'}));
 lab('STR_HYPERWAVE_MYSTICISM','B final lab in actual A branch');
 const startGdx=s.actionCount(),gdxNew=!active('STR_GDX_009');
 const gdx=lab('STR_GDX_009','A GDX associate continuation');
 const hostage='STR_HOSTAGE_LOVER_OF_DR_X';
 if(gdx&&gdxNew&&s.actionCount()===startGdx+1){
  const rewards=s.itemRewards().filter(x=>x.sourceType==='research'&&x.source==='STR_GDX_009'&&x.sourceIndex===startGdx&&Number(x.items?.[hostage])>0);
  report.gdxReceipt={sourceIndex:startGdx,options:rewards.map(x=>({step:x.step,items:x.items}))};
  if(rewards.length===1)attempt(rewards[0].step,'indexed GDX_009 hostage delivery');
  else report.gdxReceipt.blocker='no unique indexed source receipt; no assumed delivery';
 }
 lab('STR_HIDDEN_DESIRES','B frontier prerequisites in A campaign');
 // A does not search for a new magical-slave acquisition: B owns that supply audit.
 if(active('STR_SLAVE_MAGICAL')||stock(data.researchRules.STR_SLAVE_MAGICAL?.neededItem??'STR_SLAVE_MAGICAL')>0)lab('STR_SLAVE_MAGICAL','existing A specimen only');
 else report.attempts.push({id:'STR_SLAVE_MAGICAL',skipped:'no existing specimen; B supply audit'});
 lab(hostage,'hostage research only with actual current dependencies and stock');
 if(active('STR_GDX_010')){
  lab('STR_DOCTOR_X','already unlocked Doctor X route');
  if(active('STR_DOCTOR_X'))lab('STR_GDX_011','Doctor X follow-up');
  if(active('STR_GDX_011'))lab('STR_GDX_012','Doctor X follow-up');
 }
 report.after=summary();report.afterFrontier=ids.map(frontier);report.added=[...s.current().researched].filter(id=>!oldResearch.has(id)).sort();report.lost=[...oldResearch].filter(id=>!s.current().researched.has(id));report.lostActive=oldActive.filter(id=>!active(id));report.disabledAdded=[...s.current().disabled].filter(id=>!oldDisabled.includes(id)).sort();
 report.route=s.exportRoute();report.suffix=report.route.steps.slice(2134);
 report.bHyperwaveIntegrated=active('STR_HYPERWAVE_MYSTICISM');
 check('all existing A actions, research and branch preserved',()=>{assert.deepEqual(report.route.steps.slice(0,2134),prior.route.steps);assert.deepEqual(report.lost,[]);assert.deepEqual(report.lostActive,[]);assert(active('STR_REJECT_THE_POWER'));assert(!active('STR_EMBRACE_THE_POWER'));assert.equal(report.after.month,30);assert.equal(report.after.difficulty,1);assert(!report.after.pendingFree);assert.deepEqual(missing,[])});
 // Newly produced candidate, not a repeat of the unchanged baseline.
 const replay=restoreForwardSession(data,report.route);
 check('new suffix independently replayable and exact live state reproduced',()=>{assert.deepEqual(replay.exportRoute(),report.route);assert.deepEqual(replay.current(),s.current());assert.equal(identity(createHash,acquisitionVersion,replay)(replay.current()),report.after.stateKey)});
 report.ok=true;
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {route,...compact}=report;console.log('RESULT '+JSON.stringify(compact))}
