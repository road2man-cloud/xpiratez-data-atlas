// XPZ-C-0001 rev46: verify saved Reject/Embrace artifacts with exact rev40 common guard.
// Inputs are the A artifact's pinned rev42 overlay, not a claim of latest-main adoption.
// No repository checkout, production file, or game state is modified.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import {inflateRawSync} from 'node:zlib';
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

assert.equal(oldVersion,'6f4b65b88a498d27f451f66db480733adc68a23cb776253e876759689390d4a3');
assert.equal(proposedVersion,'bdfd6067656e123447d838dddb8729b9df5808afb22cee5e2b040940f110931a');
const artifactPins=[
 {id:16046913545,sha:'92514bf8c004cd09e186cbdd98148356d9e9a67cce75d1011992fb6d3f6b3a2d',run:47793220936},
 {id:16050233134,sha:'3e9cca2134d9ebdb7f76d5010753eec21cff9a0a74a052719b8795716314fdcd',run:47800911561}
];
const artifactEvidence=[];
function loadArtifact(pin){
 const zip=execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/artifacts/'+pin.id+'/zip'],{maxBuffer:32*1024*1024,timeout:60000});
 const digest=createHash('sha256').update(zip).digest('hex');
 assert.equal(digest,pin.sha,'artifact '+pin.id+' digest');
 // Parse the ordinary ZIP central directory; no extraction onto disk.
 let end=-1;
 for(let q=zip.length-22;q>=Math.max(0,zip.length-65557);q--)if(zip.readUInt32LE(q)===0x06054b50&&q+22+zip.readUInt16LE(q+20)===zip.length){end=q;break}
 assert(end>=0,'zip EOCD');assert.equal(zip.readUInt16LE(end+4),0);assert.equal(zip.readUInt16LE(end+6),0);
 const count=zip.readUInt16LE(end+10),size=zip.readUInt32LE(end+12),offset=zip.readUInt32LE(end+16);
 assert(count>0&&count<100&&offset+size<=end);
 let pos=offset;const entries=[],reports=[];
 for(let n=0;n<count;n++){
  assert.equal(zip.readUInt32LE(pos),0x02014b50);
  const flags=zip.readUInt16LE(pos+8),method=zip.readUInt16LE(pos+10),compressed=zip.readUInt32LE(pos+20),plain=zip.readUInt32LE(pos+24);
  const nl=zip.readUInt16LE(pos+28),xl=zip.readUInt16LE(pos+30),cl=zip.readUInt16LE(pos+32),localOffset=zip.readUInt32LE(pos+42);
  const name=zip.toString('utf8',pos+46,pos+46+nl);pos+=46+nl+xl+cl;
  entries.push({name,bytes:plain});
  if(!name.endsWith('.json'))continue;
  assert(!(flags&1));assert(plain<64*1024*1024);
  assert.equal(zip.readUInt32LE(localOffset),0x04034b50);
  const start=localOffset+30+zip.readUInt16LE(localOffset+26)+zip.readUInt16LE(localOffset+28);
  assert(start+compressed<=offset);
  const chunk=zip.subarray(start,start+compressed),body=method===0?chunk:method===8?inflateRawSync(chunk,{maxOutputLength:64*1024*1024}):null;
  assert(body&&body.length===plain);
  const report=JSON.parse(body.toString('utf8'));
  if(report?.ok===true&&report.routes)reports.push({report,name,jsonSha256:createHash('sha256').update(body).digest('hex')});
 }
 assert.equal(pos,offset+size);assert.equal(reports.length,1,'expected single result report');
 const {report,name,jsonSha256}=reports[0];assert.equal(report.actualGameCertified,false);assert.equal(report.productionChanged,false);
 assert.equal(report.acquisitionVersion,oldVersion);
 const evidence={id:pin.id,run:pin.run,zipSha256:digest,zipBytes:zip.length,name,jsonSha256,entries};
 artifactEvidence.push(evidence);console.log('ARTIFACT '+JSON.stringify(evidence));return report;
}
const dual=loadArtifact(artifactPins[0]),red=loadArtifact(artifactPins[1]);
assert.deepEqual(red.routes.month30.steps.slice(0,dual.routes.embrace.steps.length),dual.routes.embrace.steps,'source prefix differs');
assert.deepEqual(red.routes.later.steps.slice(0,red.routes.month30.steps.length),red.routes.month30.steps,'later prefix differs');
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const stock=(w,id)=>Number(w.items?.[id]||0);
const results=[];
const cases=[
 {label:'Reject month30',route:dual.routes.reject,expected:dual.rejectExtended,actions:2140,research:1430,month:30,claims:20,key:'f5b877e39ffcfeece389d5630d3f45e494f6061d643a69f38f3900c24278963e',branch:'STR_REJECT_THE_POWER'},
 {label:'Embrace month30',route:red.routes.month30,expected:red.month30,actions:2054,research:1377,month:30,claims:17,key:'3a8e7aeeb52d485bcee140db5f7e864bd30a7656371f9cdada22df5940f6595f',branch:'STR_EMBRACE_THE_POWER'},
 {label:'Embrace month33',route:red.routes.later,expected:red.later,actions:2057,research:1377,month:33,claims:17,key:'cdb13218b4e4047d377dc65602a069d62bac119d084b97990788b8cb4dd11778',branch:'STR_EMBRACE_THE_POWER'}
];
function extend(session,route,start,claims,label){
 assert.deepEqual(route.steps.slice(0,start),session.exportRoute().steps);
 for(let n=start;n<route.steps.length;n++){
  const step=route.steps[n],res=session.append(step);
  assert.equal(res.ok,true,label+' step '+n+' '+step.type+' '+(res.reason||''));
  if(step.type==='externalInputs'&&Object.hasOwn(step,'mapLootEvidence'))claims.push(mapSpecimenClaimKey(step.mapLootEvidence));
  assert.deepEqual(session.current().mapClaimKeys||[],claims,label+' ordered map keys step '+n);
  if((n+1)%500===0)console.log('REPLAY '+label+' '+(n+1));
 }
}
function verify(c,session,claims,executed){
 const w=session.current();
 assert.equal(c.route.steps.length,c.actions);assert.equal(c.expected.actions,c.actions);assert.equal(c.expected.research,c.research);assert.equal(c.expected.stateKey,c.key);
 assert.equal(session.actionCount(),c.actions);assert.equal(w.researched.size,c.research);assert.equal(w.month,c.month);assert.equal(w.difficulty,1);assert(!w.pendingFree);
 assert.equal(claims.length,c.claims);assert.equal(new Set(claims).size,c.claims);assert.deepEqual(w.mapClaimKeys,claims);
 assert.deepEqual(session.exportRoute(),c.route);
 assert(active(w,c.branch));assert(!active(w,c.branch==='STR_EMBRACE_THE_POWER'?'STR_REJECT_THE_POWER':'STR_EMBRACE_THE_POWER'));
 if(c.branch==='STR_EMBRACE_THE_POWER'){
  assert(active(w,'STR_GDX_010'));assert.equal(stock(w,'STR_GNOME'),c.expected.gnomeStock);assert.equal(stock(w,'STR_SECTOID_COMMANDER'),c.expected.commanderStock);assert.equal(c.expected.commanderStock,0);assert(!active(w,'STR_KEYCARD_RED'));
 }
 const oldKey=identity(createHash,oldVersion,session)(w),newKey=identity(createHash,proposedVersion,session)(w);
 assert.equal(oldKey,c.key,label(c)+' original producer identity');assert.notEqual(newKey,oldKey);
 // The producer hashes exact receipt history and selected world fields, not the new mapClaimKeys field.
 const last=c.route.steps.at(-1);session.undo();assert.equal(session.append(last).ok,true);
 assert.equal(identity(createHash,proposedVersion,session)(session.current()),newKey);
 assert.deepEqual(session.current().mapClaimKeys,claims);assert.deepEqual(session.exportRoute(),c.route);
 const result={label:c.label,actions:c.actions,executedActions:executed,research:c.research,month:w.month,difficulty:w.difficulty,mapClaims:claims.length,distinctClaims:new Set(claims).size,oldStateKey:oldKey,newStateKey:newKey,sourceKeyMatches:true,routeUnchanged:true,orderedClaimMetadataEveryStep:true,undoReappendIdentity:true,activeBranch:c.branch,gnomeStock:stock(w,'STR_GNOME'),gdx010:active(w,'STR_GDX_010'),redKeycard:active(w,'STR_KEYCARD_RED'),pendingFree:!!w.pendingFree};
 results.push(result);console.log('CANDIDATE '+JSON.stringify(result));
}
function label(c){return c.label}
const embraceOnly=process.argv.includes('--embrace-only');
if(!embraceOnly){let reject=newForwardSession(data,{contextual:true}),claims=[];
 extend(reject,cases[0].route,0,claims,cases[0].label);verify(cases[0],reject,claims,cases[0].actions);
 reject=null;claims=null;global.gc?.();
}
const embrace=newForwardSession(data,{contextual:true}),ec=[];
extend(embrace,cases[1].route,0,ec,cases[1].label);verify(cases[1],embrace,ec,cases[1].actions);
const prefixLength=embrace.actionCount();
extend(embrace,cases[2].route,prefixLength,ec,cases[2].label);verify(cases[2],embrace,ec,cases[2].actions-prefixLength);
assert.deepEqual(missing,[]);
assert.equal(results.length,embraceOnly?2:3);assert.equal(results.reduce((a,b)=>a+b.executedActions,0),embraceOnly?2057:4197);
console.log('RESULT '+JSON.stringify({schema:'XPZ_C_REV46_DUAL_FRONTIER_COMMON_GUARD_V1',ok:true,executionMode:embraceOnly?'embrace-only':'all',observedMain:'d2d553bd9f404ce86d88df241d93066e39d99e25',pinnedInputMain:main,base:ref,proposalBlob:hash(proposedBytes),metadata,oldVersion,proposedVersion,artifacts:artifactEvidence,results,distinctVerifiedBlobs:modules.size,missingFetchPaths:missing,actualGameCertified:false,productionChanged:false,finalAdmission:false,canonicalRerun:false,branchSearchRerun:false}));
