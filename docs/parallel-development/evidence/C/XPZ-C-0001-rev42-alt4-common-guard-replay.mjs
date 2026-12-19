// XPZ-C-0001 rev42: replay current canonical ALT4 with exact rev40 isolated common guard.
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
const main='5ed6e15c88f3d890e908ffb16aca079cfe431e8f';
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
const lines=bytes(wf).toString('utf8').split('\n').map(s=>s.trimStart());
const i=lines.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);
assert(lines[i+3].startsWith('const acquisitionVersion='));assert(lines[i+4].startsWith('const stable='));assert(lines[i+5].startsWith('const receiptState='));assert(lines[i+6].startsWith('const stateKey='));
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const calculate=new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;');
const proposedVersion=await calculate(createHash,async p=>p===pathOrigin?proposedBytes:bytes(p),metadata);
const oldVersion=await calculate(createHash,async p=>bytes(p),metadata);
assert.notEqual(proposedVersion,oldVersion);
const identity=new Function('createHash','acquisitionVersion','session',lines.slice(i+4,i+7).join('\n')+'\nreturn stateKey;');
const session=newForwardSession(data,{contextual:true}),claims=[];
const serialize=(_k,v)=>v instanceof Set?[...v]:v instanceof Map?Object.fromEntries(v):v;
let lostAt=null;
for(const [index,step] of row.actions.entries()){
 const r=session.append(step);assert.equal(r.ok,true,'ALT4 step '+(index+1)+' '+JSON.stringify(step)+': '+r.reason);
 if(step.type==='externalInputs'&&Object.hasOwn(step,'mapLootEvidence'))claims.push(mapSpecimenClaimKey(step.mapLootEvidence));
 try{assert.deepEqual(session.current().mapClaimKeys||[],claims)}catch(e){lostAt={index:index+1,type:step.type,expected:claims,actual:session.current().mapClaimKeys};console.log('CLAIM_METADATA_LOSS '+JSON.stringify(lostAt));throw e}
 if((index+1)%500===0)console.log('REPLAY '+(index+1));
}
const w=session.current(),actual=JSON.parse(JSON.stringify(w,serialize));
const {mapClaimKeys,...legacy}=actual;
assert.equal(claims.length,19);assert.equal(new Set(claims).size,19);
assert.equal(session.actionCount(),2110);assert.equal(w.researched.size,1416);assert(!w.pendingFree);
assert.deepEqual(session.exportRoute().steps,row.actions);
const fields=[...new Set([...Object.keys(legacy),...Object.keys(cp.state)])];
const diff=fields.filter(k=>JSON.stringify(legacy[k])!==JSON.stringify(cp.state[k]));
assert.deepEqual(diff,[],'checkpoint fields differ excluding exact new metadata');
const key=identity(createHash,proposedVersion,session)(w),prior=identity(createHash,oldVersion,session)(w);
assert.notEqual(key,prior);
const last=row.actions.at(-1),exported=session.exportRoute();session.undo();assert.equal(session.append(last).ok,true);
assert.equal(identity(createHash,proposedVersion,session)(session.current()),key);
assert.deepEqual(session.exportRoute(),exported);
assert.deepEqual(session.current().mapClaimKeys,claims);
const attempts=row.extensionReplay.cloudAttempts;
console.log('RESULT '+JSON.stringify({schema:'XPZ_C_REV42_ALT4_COMMON_GUARD_REPLAY_V1',ok:true,main,base:ref,proposalBlob:hash(proposedBytes),metadata,actions:session.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty??null,claims:claims.length,distinct:new Set(claims).size,checkpointDiffExcludingNewMetadata:diff,allHistoryPreserved:true,undoReappendIdentity:true,acquisitionVersion:proposedVersion,withoutProposalVersion:oldVersion,stateKey:key,withoutProposalKeyOnSameWorld:prior,historySignatureMatches:Object.values(attempts.targets).filter(t=>t.stateSignature===key).length,historicalTries:Object.values(attempts.targets).reduce((s,t)=>s+Number(t.tries||0),0),pendingCascade:attempts.pendingCascadeTasks.length,verifiedBlobs:Object.fromEntries(modules),missingFetchPaths:missing,productionChanged:false,actualGameCertified:false}));
