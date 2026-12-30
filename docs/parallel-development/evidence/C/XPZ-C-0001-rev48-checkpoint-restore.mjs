// XPZ-C-0001 rev48: actual checkpoint serialization/recovery and direct planner caller test.
// No repository checkout, production file, or game state is modified.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
const ref='e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b';
const pathOrigin='public/soldiers/modern/origin-witness.js';
const pathForward='public/research-v2/forward/forward-core.js';
const pathSupply='public/soldiers/modern/specimen-supply.js';
const pins={[pathOrigin]:'ec0c405197f3ecdf476c0b046d04297541a4ef43',[pathForward]:'229444f907104e9767b6c16a2f77a59d1f44e639',[pathSupply]:'09d50354f298399314a1948975908f3ba3ba3820'};
const git=(...a)=>execFileSync('git',a,{maxBuffer:192*1024*1024});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const main='74be2feef55da3bdafcc2f3f93237ee59eb54bdf';
const direct='public/data/soldier-career-normalized-v1-direct.js',seed='public/soldiers/modern/precomputed-research-seeds-v10.js';
const modules=new Map(),cache=new Map();
const local='D:/xpiratez-data-atlas';
const options={maxBuffer:192*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}};
function objectBytes(h){
 try{return execFileSync('git',['-C',local,'cat-file','blob',h],{...options,stdio:['ignore','pipe','pipe']})}
 catch{return git('cat-file','blob',h)}
}
function bytes(p){
 if(!cache.has(p)){
  const source=p===direct||p===seed?main:ref;
  const h=git('rev-parse',source+':'+p).toString().trim(),b=objectBytes(h);
  assert.equal(hash(b),h);if(pins[p])assert.equal(h,pins[p]);
  if(p===direct)assert.equal(h,'6d30b4a4bbacb5c06d3b6226ce26136eb4ccb89c');
  if(p===seed)assert.equal(h,'d3e0e001e9ea2ead5fe92a8847875b93d8b9146d');
  modules.set(p,h);cache.set(p,b);
 }
 return cache.get(p)
}
function replaceOnce(s,from,to){assert.equal(s.split(from).length,2,'unique patch anchor '+from);return s.replace(from,to)}
const original=bytes(pathOrigin).toString('utf8');
let proposal=replaceOnce(original,'applySpecimenPurchase,checkMapSpecimenAssumption}', 'applySpecimenPurchase,checkMapSpecimenAssumption,mapSpecimenClaimKey}');
proposal=replaceOnce(proposal,"      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);", "      const hasMapClaim=Object.hasOwn(step,'mapLootEvidence');\n      if(hasMapClaim&&Object.hasOwn(step,'facilityEvidence'))throw Error('map/facility evidence mixed');\n      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);");
proposal=replaceOnce(proposal,'      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);', "      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);\n      const claimKey=hasMapClaim?mapSpecimenClaimKey(step.mapLootEvidence):null;\n      if(claimKey!==null&&world.mapClaimKeys?.includes(claimKey))throw Error('duplicate map claim: '+claimKey);");
proposal=replaceOnce(proposal,"      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};","      if(claimKey!==null)world.mapClaimKeys=[...(world.mapClaimKeys||[]),claimKey];\n      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};");
const proposedBytes=Buffer.from(proposal);
assert.equal(hash(proposedBytes),'3236dac8e093d8e27f8e482c24dc6f77b5bb888c');
const root='file:///xpz-c-rev40/';
registerHooks({
 resolve(s,c,next){if(s.startsWith(root))return {url:s,shortCircuit:true};if(c.parentURL?.startsWith(root)&&s.startsWith('.')){const url=new URL(s,c.parentURL).href;assert(url.startsWith(root));return {url,shortCircuit:true}}return next(s,c)},
 load(url,c,next){if(!url.startsWith(root))return next(url,c);const [,mode,...parts]=decodeURIComponent(new URL(url).pathname.slice('/xpz-c-rev40'.length)).split('/');const p=parts.join('/');assert(['base','candidate'].includes(mode));return {format:'module',source:mode==='candidate'&&p===pathOrigin?proposedBytes:bytes(p),shortCircuit:true}}
});
const load=(mode,p)=>import(root+mode+'/'+p);

const mode='candidate',page=new URL(root+mode+'/public/soldiers/modern/');
const missing=[],fetched=new Map();
globalThis.fetch=async input=>{
 const u=new URL(input instanceof Request?input.url:String(input),page);
 assert(u.href.startsWith(root+mode+'/public/'),'unsupported URL '+u);
 const p=decodeURIComponent(u.pathname.slice(('/xpz-c-rev40/'+mode+'/').length));
 let h;
 try{h=git('rev-parse',(p===direct||p===seed?main:ref)+':'+p).toString().trim()}catch{missing.push(p);return new Response(null,{status:404})}
 const b=bytes(p);fetched.set(p,h);return new Response(b,{status:200});
};
const directRows=s=>{const m='export const directCareerRows = ';assert(s.includes(m));return JSON.parse(s.slice(s.indexOf(m)+m.length).trim().replace(/;$/,''))};
const rows=directRows(bytes(direct).toString('utf8'));
const id=Object.keys(rows).find(k=>k.startsWith('alternating:ALT4:'));assert(id);
const row=rows[id],cp=row.extensionReplay.incrementalCheckpoint;
assert.equal(row.actions.length,2110);assert.equal(cp.state.researched.length,1416);assert.deepEqual(cp.chronologicalHistory.map(h=>h.step),row.actions);
console.log('INPUT '+JSON.stringify({id,actions:row.actions.length,research:cp.state.researched.length,direct:modules.get(direct)}));
const {loadRuntime}=await load(mode,'public/db-runtime.js');
const {loadOriginRows}=await load(mode,'public/soldiers/modern/comparison-main.js');
const {loadBranchSoldierResults}=await load(mode,'public/branch-soldier-catalog.js');
const {prepareForwardData,newForwardSession,restoreForwardSession}=await load(mode,pathForward);
const {mapSpecimenClaimKey}=await load(mode,pathSupply);
const modern=await loadRuntime('../../data/soldiers-modern-index.json');
const catalog=await (await fetch('../../data/soldier-source-catalog.json')).json();
const archive=await loadOriginRows(modern,catalog,{evidenceOnly:true});
assert.equal(archive.sourceVerified,true,JSON.stringify(archive.errors));assert(modern.originRows?.length>0);
const registry=await loadBranchSoldierResults();
const metadata=modern.meta.source.metadataSha256;
assert.equal(metadata,registry.sourceMetadataSha256);assert.equal(metadata,cp.sourceMetadataSha256);
const data={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
console.log('RUNTIME '+JSON.stringify({metadata,origins:modern.originRows.length,modules:modules.size,fetched:[...fetched.keys()],missing}));

const wf='.github/workflows/produce-soldier-chronology.yml';
const currentWorkflowBlob=git('rev-parse',main+':'+wf).toString().trim();
assert.equal(currentWorkflowBlob,'89c1bd6a47f9185f9a7d83590fb6144cc28ef690');
const currentWorkflowBytes=objectBytes(currentWorkflowBlob);
assert.equal(hash(currentWorkflowBytes),currentWorkflowBlob);
const pinnedWorkflowBytes=bytes(wf);
assert.equal(hash(pinnedWorkflowBytes),'f55199fb6fa50b7fcb317aa95cd28ad61bd91b83');
function extract(raw){
 const ls=raw.toString('utf8').split(/\r?\n/).map(s=>s.trimStart());
 const a=ls.findIndex(s=>s==="if(checkpoint.actionCount!==row.actions.length||checkpoint.sourceMetadataSha256!==metadata)throw Error('ALT4 checkpoint identity mismatch');");
 assert(a>=0);assert.equal(ls[a+1],'const session=newForwardSession(data,{contextual:true});');
 assert(ls[a+2].startsWith('for(const [i,action] of row.actions.entries())'));
 assert.equal(ls[a+5],'}');
 const z=ls.findIndex(s=>s==='const serialize=(_k,v)=>v instanceof Set?[...v]:v instanceof Map?Object.fromEntries(v):v;');
 assert(z>=0);assert.equal(ls[z+1],'const save=async next=>{');assert.equal(ls[z+4],'};');
 return {gate:ls.slice(a,a+6).join('\n'),save:ls.slice(z,z+5).join('\n')};
}
const current=extract(currentWorkflowBytes),pinned=extract(pinnedWorkflowBytes);
assert.deepEqual(current,pinned,'restore/save blocks differ from pinned A version');
const producerRestore=new Function('row','checkpoint','metadata','newForwardSession','data',current.gate+'\nreturn session;');
const producerSave=new Function('next','directCareerRows','directCareerMetadata','key','writeFile','rename','process',current.save+'\nreturn save(next);');
const allMap=row.actions.flatMap((step,index)=>step.type==='externalInputs'&&Object.hasOwn(step,'mapLootEvidence')?[{index,step,key:mapSpecimenClaimKey(step.mapLootEvidence)}]:[]);
assert.equal(allMap.length,19);assert.equal(new Set(allMap.map(x=>x.key)).size,19);
assert(!Object.hasOwn(cp.state,'mapClaimKeys'),'canonical snapshot already migrated');
const historyMap=cp.chronologicalHistory.flatMap(({step},index)=>step.type==='externalInputs'&&Object.hasOwn(step,'mapLootEvidence')?[{index,key:mapSpecimenClaimKey(step.mapLootEvidence)}]:[]);
assert.deepEqual(historyMap,allMap.map(({index,key})=>({index,key})));
const first=allMap[0],prefixLength=first.index+1,prefixSteps=row.actions.slice(0,prefixLength);
assert(prefixLength<2110);
console.log('CHECKPOINT '+JSON.stringify({actualActions:2110,storedMapKeys:cp.state.mapClaimKeys??null,derivedMapKeys:allMap.length,firstReceipt:{index:first.index,item:first.step.mapLootEvidence.item,month:first.step.mapLootEvidence.month,key:first.key},prefixLength}));
const legacyCheckpoint={...cp,actionCount:prefixLength,chronologicalHistory:cp.chronologicalHistory.slice(0,prefixLength)};
const legacyRow={...row,actions:prefixSteps,extensionReplay:{...row.extensionReplay,incrementalCheckpoint:legacyCheckpoint}};
const checks=[];
function check(label,fn){fn();checks.push(label);console.log('PASS '+label)}
function accept(r){assert.equal(r.ok,true,r.reason);return r}
function deny(r,pattern){assert.equal(r.ok,false);if(pattern)assert.match(r.reason,pattern);return r}
check('real latest-main and tested A producer save/replay blocks byte-equivalent after indentation removal',()=>assert.deepEqual(current,pinned));
check('legacy full checkpoint history and action list reconstruct exactly 19 distinct receipt identities',()=>assert.deepEqual(historyMap,allMap.map(({index,key})=>({index,key}))));
let invoked=false;const noSession=()=>{invoked=true;throw Error('must not create session')};
check('actual producer rejects wrong action count or source metadata before replay',()=>{
 assert.throws(()=>producerRestore(legacyRow,{...legacyCheckpoint,actionCount:prefixLength+1},metadata,noSession,data),/checkpoint identity mismatch/);
 assert.throws(()=>producerRestore(legacyRow,{...legacyCheckpoint,sourceMetadataSha256:'bad'},metadata,noSession,data),/checkpoint identity mismatch/);
 assert.equal(invoked,false);
});
// Deliberately stale diagnostic state: exact real legacy snapshot belongs to the FULL route.
// The exact producer must ignore it, rebuild only from the chosen actual prefix, and retain the claim.
const session=producerRestore(legacyRow,legacyCheckpoint,metadata,newForwardSession,data);
const world=session.current();
check('actual producer reconstructs legacy receipt from chronological prefix, ignoring stale diagnostic world',()=>{
 assert.equal(session.actionCount(),prefixLength);assert.deepEqual(session.exportRoute().steps,prefixSteps);
 assert.deepEqual(world.mapClaimKeys,[first.key]);assert.notEqual(world.researched.size,cp.state.researched.length);
});
const proposedOrigin=await load(mode,pathOrigin),oldOrigin=await load('base',pathOrigin);
const normalSource=oldOrigin.applyOriginWitnessStep(world,first.step,data);
const receiptStillEligible=normalSource.ok===true;
console.log('DIRECT_SOURCE '+JSON.stringify({eligible:receiptStillEligible,reason:normalSource.reason??null,item:first.step.mapLootEvidence.item}));
assert.equal(receiptStillEligible,true,'first actual receipt must still satisfy individual source rules for duplicate comparison');
const before=structuredClone(world);
check('common direct replay rejects already collected real receipt, without mutating current world',()=>{
 const r=deny(proposedOrigin.applyOriginWitnessStep(world,first.step,data),/duplicate map claim/);assert.equal(r.world,world);assert.deepEqual(world,before);
});
check('legacy snapshot-only world without receipt history is insufficient and can accept duplicate',()=>{
 const untracked=structuredClone(world);delete untracked.mapClaimKeys;
 const r=accept(proposedOrigin.applyOriginWitnessStep(untracked,first.step,data));
 const item=first.step.mapLootEvidence.item;
 assert.equal(r.world.items[item],Number(world.items[item]||0)+Number(first.step.items[item]));
 assert.deepEqual(r.world.mapClaimKeys,[first.key]);assert.deepEqual(world,before);
});
const {createFoundationResearchPlanner}=await load(mode,'public/soldiers/modern/foundation-research-planner.js');
const planner=createFoundationResearchPlanner(data,{maxSteps:2111,maxAttempts:1});
const node={world,steps:session.exportRoute().steps,trace:session.history(),diagnostics:[]};
const left=planner.clone(node),right=planner.clone(node);
check('actual foundation planner clone and append reject real duplicate without branch mutation',()=>{
 assert.equal(left.world,right.world);const len=left.steps.length,traceLen=left.trace.length;
 assert.throws(()=>planner.append(left,first.step),/duplicate map claim/);
 assert.equal(left.world,world);assert.equal(right.world,world);assert.equal(left.steps.length,len);assert.equal(left.trace.length,traceLen);assert.deepEqual(world,before);
});
const newCheckpoint={...legacyCheckpoint,state:world,chronologicalHistory:session.chronologicalHistory()};
const next={...legacyRow,extensionReplay:{...legacyRow.extensionReplay,incrementalCheckpoint:newCheckpoint}};
let temp=null,final=null;const operations=[];
const fakeWrite=async(p,content)=>{assert.equal(p,'in-memory-direct.js.tmp');assert.equal(temp,null);temp=content;operations.push('write temporary');};
const fakeRename=async(a,b)=>{assert.equal(a,'in-memory-direct.js.tmp');assert.equal(b,'in-memory-direct.js');assert(temp);final=temp;temp=null;operations.push('rename');};
await producerSave(next,rows,metadata,id,fakeWrite,fakeRename,{argv:['node','gate','in-memory-direct.js']});
const serializedRows=directRows(final);
const saved=serializedRows[id],savedCp=saved.extensionReplay.incrementalCheckpoint;
const serialize=(_k,v)=>v instanceof Set?[...v]:v instanceof Map?Object.fromEntries(v):v;
check('actual producer save serializer preserves new field and complete world in JS record',()=>{
 assert.deepEqual(operations,['write temporary','rename']);assert.deepEqual(saved.actions,prefixSteps);assert.deepEqual(savedCp.state,JSON.parse(JSON.stringify(world,serialize)));assert.deepEqual(savedCp.state.mapClaimKeys,[first.key]);assert.deepEqual(savedCp.chronologicalHistory.map(x=>x.step),prefixSteps);
});
const persistedRoute=JSON.parse(JSON.stringify(session.exportRoute()));
const restored=restoreForwardSession(data,persistedRoute);
check('actual forward JSON export/restore reconstructs exact prefix state and receipt identity',()=>{
 assert.deepEqual(restored.current(),world);assert.deepEqual(restored.exportRoute(),persistedRoute);
 const r=deny(proposedOrigin.applyOriginWitnessStep(restored.current(),first.step,data),/duplicate map claim/);
 assert.equal(r.world,restored.current());
});
check('real receipt undo/reappend survives restore and removes only popped receipt',()=>{
 const prior=restored.current();restored.undo();assert.deepEqual(restored.current().mapClaimKeys||[],[]);
 accept(restored.append(first.step));assert.deepEqual(restored.current(),prior);assert.deepEqual(restored.exportRoute(),persistedRoute);
});
assert.deepEqual(missing,[]);
console.log('RESULT '+JSON.stringify({schema:'XPZ_C_REV48_CHECKPOINT_RESTORE_V1',ok:true,main,base:ref,proposalBlob:hash(proposedBytes),mainWorkflowBlob:currentWorkflowBlob,pinnedWorkflowBlob:hash(pinnedWorkflowBytes),legacyFullActions:2110,legacyFullClaims:19,legacySnapshotHasClaimKeys:false,prefixLength,firstReceipt:{index:first.index,item:first.step.mapLootEvidence.item,month:first.step.mapLootEvidence.month,key:first.key},prefixResearch:world.researched.size,prefixClaims:world.mapClaimKeys.length,checks,passed:checks.length,sourceEligible:receiptStillEligible,serializerSha256:createHash('sha256').update(final).digest('hex'),verifiedBlobs:modules.size,missingFetchPaths:missing,fullCanonicalReplay:false,productionChanged:false,actualGameCertified:false,finalAdmission:false}));
