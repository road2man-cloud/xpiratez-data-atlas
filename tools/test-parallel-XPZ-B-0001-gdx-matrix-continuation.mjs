// B-only GDX suffix diagnostic: restore A's immutable difficulty-1 matrix witness,
// then attempt new source-bound actions. Never overwrite candidate or game rules.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {inflateRawSync} from 'node:zlib';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,restoreForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const pins={'public/data/soldier-career-normalized-v1-direct.js':'a2b534fcefcae84626c7fd4eda1c73944af75ff1','public/data/soldiers-modern-index.json':'270fd95ec03e1c8b64d6d538173afec6f86fb1ed','public/db-runtime.js':'ddb120b0c7def5a639116e9c085799013ae7a819','public/soldiers/modern/specimen-supply.js':'09d50354f298399314a1948975908f3ba3ba3820','public/research-v2/forward/forward-core.js':'3d32a3dbab22f0d3fa310447eacb8254f699baf4','public/research-v2/forward/registered-routes.json':'1ab5cece900a6a609072aae6b2387caa1133fb0b','public/soldiers/modern/logical-research-route.js':'1cd4b19942f12500b2e052fcea279f6c9a8e9134'};
for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p);
const root=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const ruleBytes=fs.readFileSync(root+'/Piratez.rul'),eventBytes=fs.readFileSync(root+'/Piratez_Events.rul');
assert.equal(sha(ruleBytes),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
assert.equal(sha(eventBytes),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const block=(bytes,tag,id)=>{const t=bytes.toString('utf8').replace(/\r\n/g,'\n'),k='\n  - '+tag+': '+id+'\n',i=t.indexOf(k);assert(i>=0,id);return t.slice(i+1).split(/\n  - (?:name|type|id): |\n\S/)[0];};
const ruleIds=['STR_REJECT_THE_POWER','STR_EMBRACE_THE_POWER','STR_SHADOW_CHASING','STR_SHADOW_CHASING_DEP','STR_DARK_STAR','STR_CODEX_GOLD','STR_GDX_008','STR_GDX_190','STR_SCHOOL_BOOKS','STR_HOSTAGE_LOVER_OF_DR_X'];
const rawRules=Object.fromEntries(ruleIds.map(id=>[id,block(ruleBytes,'name',id)]));
const scripts=['STR_BLESSINGS','STR_BLESSINGS_ACCEL','STR_SIVALINGA_RESURRECTION_EVENT','STR_BLESSINGS_2','STR_BLESSINGS_2B'];
const rawScripts=Object.fromEntries(scripts.map(id=>[id,block(eventBytes,'type',id)]));
assert.match(rawRules.STR_REJECT_THE_POWER,/disables:\s*- STR_EMBRACE_THE_POWER/);
assert.match(rawRules.STR_EMBRACE_THE_POWER,/disables:\s*- STR_REJECT_THE_POWER/);
assert.match(rawRules.STR_SHADOW_CHASING,/dependencies:[\s\S]*- STR_EMBRACE_THE_POWER/);
assert.match(rawRules.STR_CODEX_GOLD,/STR_SHADOW_CHASING:\s*- STR_DARK_STAR/);
for(const id of ['STR_BLESSINGS_2','STR_BLESSINGS_2B'])assert.match(rawScripts[id],/STR_REJECT_THE_POWER: true/);
const artifactId=16002053942,expectedDigest='7122e0161adba3529c51c78402e7a02d78ff569eff6c71f6589cb65fa1a486c4';
const zip=process.env.XPZ_MATRIX_ZIP?fs.readFileSync(process.env.XPZ_MATRIX_ZIP):execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/artifacts/'+artifactId+'/zip'],{maxBuffer:4*1024*1024});
assert.equal(zip.length,104208);assert.equal(sha(zip),expectedDigest);
function unzipJson(b,suffix){
 const e=b.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));assert(e>=0);let p=b.readUInt32LE(e+16);const n=b.readUInt16LE(e+10),matches=[];
 for(let i=0;i<n;i++){assert.equal(b.readUInt32LE(p),0x02014b50);const method=b.readUInt16LE(p+10),len=b.readUInt32LE(p+20),size=b.readUInt32LE(p+24),nl=b.readUInt16LE(p+28),el=b.readUInt16LE(p+30),cl=b.readUInt16LE(p+32),off=b.readUInt32LE(p+42),name=b.subarray(p+46,p+46+nl).toString();if(name===suffix||name.endsWith('/'+suffix)){assert.equal(b.readUInt32LE(off),0x04034b50);const start=off+30+b.readUInt16LE(off+26)+b.readUInt16LE(off+28);const bytes=b.subarray(start,start+len);assert([0,8].includes(method));const out=method===8?inflateRawSync(bytes):bytes;assert.equal(out.length,size);matches.push(JSON.parse(out.toString('utf8')));}p+=46+nl+el+cl;}
 assert.equal(matches.length,1,suffix);return matches[0];
}
const matrix=unzipJson(zip,'difficulty-1.json'),summary=unzipJson(zip,'summary.json');
assert(summary.allPassed&&matrix.ok&&matrix.phase==='complete');assert.equal(matrix.result.actions,2163);assert.equal(matrix.result.research,1425);assert.equal(matrix.result.month,44);assert.equal(matrix.difficulty,1);assert.deepEqual(matrix.result.lostResearch,[]);assert.equal(matrix.actualGameCertified,false);
const {route,...envelope}=matrix;assert.deepEqual(envelope,summary.reports[0]);assert.equal(route.steps.length,2163);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack),missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const s=restoreForwardSession(data,route);assert.equal(s.actionCount(),2163);assert.equal(s.current().researched.size,1425);assert.equal(s.current().month,44);assert.equal(s.current().difficulty,1);
const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id), stock=id=>s.current().items[id]??0;
const targets=['STR_GDX_190_PREQ','STR_GDX_190','STR_GDX_007','STR_GDX_008','STR_GDX_009','STR_SCHOOL_BOOKS','STR_WASTELAND_SORCERESS','STR_HIDDEN_DESIRES','STR_SLAVE_MAGICAL','STR_WASTELAND_PRIESTESS','STR_SIVALINGA','STR_OFFERING_TO_PURPLE_BLOOM','STR_SIVALINGA_RESURRECTION','STR_WASTELAND_PRIESTESS_2','STR_WASTELAND_PRIESTESS_3','STR_WASTELAND_PRIESTESS_4','STR_REJECT_THE_POWER','STR_EMBRACE_THE_POWER','STR_SHADOW_CHASING','STR_DARK_STAR','STR_SHADOW_CHASING_DEP','STR_HYPERWAVE_MYSTICISM','STR_HOSTAGE_LOVER_OF_DR_X','STR_GDX_010','STR_DOCTOR_X','STR_GDX_011','STR_CODEX_GOLD'];
const snapshot=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pending:s.current().pendingFree??null,targets:Object.fromEntries(targets.map(id=>[id,{active:active(id),disabled:s.current().disabled.has(id),stock:stock(id),missing:[...(data.researchRules[id]?.dependencies??[]),...(data.researchRules[id]?.requires??[])].filter(x=>!active(x)),missingFunctions:(data.researchRules[id]?.requiresBaseFunc??[]).filter(x=>!s.current().baseFunctions.has(x))}])),lizardmanStatue:stock('STR_LIZARDMAN_STATUE')});
const start=snapshot(),base=new Set(s.current().researched),log=[];
assert(active('STR_REJECT_THE_POWER'));assert(s.current().disabled.has('STR_EMBRACE_THE_POWER'));
function attempt(step,tag){const before=snapshot(),r=s.append(step),after=snapshot();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;}
const lab=id=>active(id)||attempt({type:'research',id},'lab');
const event=(id,event,script)=>active(id)||attempt({type:'eventResearch',research:id,event,script,assumeOutcome:true},'source event');
lab('STR_GDX_190');lab('STR_GDX_008');lab('STR_GDX_009');lab('STR_HIDDEN_DESIRES');lab('STR_SLAVE_MAGICAL');
if(!active('STR_WASTELAND_PRIESTESS')){assert(attempt({type:'advanceMonth',month:45},'next monthly scheduling opportunity'));event('STR_WASTELAND_PRIESTESS','STR_BLESSINGS','STR_BLESSINGS_ACCEL');}
lab('STR_SIVALINGA');
if(!active('STR_SIVALINGA_RESURRECTION')&&active('STR_WASTELAND_PRIESTESS')&&active('STR_SIVALINGA')&&active('STR_OFFERING_TO_PURPLE_BLOOM'))assert(attempt({type:'advanceMonth',month:s.current().month+1},'separate resurrection scheduling opportunity'));
event('STR_SIVALINGA_RESURRECTION','STR_SIVALINGA_RESURRECTION_EVENT','STR_SIVALINGA_RESURRECTION_EVENT');
if(active('STR_SIVALINGA_RESURRECTION'))assert(attempt({type:'advanceMonth',month:s.current().month+1},'separate priestess scheduling opportunity'));
const b2=active('STR_CAPTAIN_DOUBLEGREEN')?'STR_BLESSINGS_2B':'STR_BLESSINGS_2';
event('STR_WASTELAND_PRIESTESS_2','STR_WASTELAND_PRIESTESS_2',b2);
if(active('STR_WASTELAND_PRIESTESS_2')&&lab('STR_WASTELAND_PRIESTESS_3')&&s.current().pendingFree?.source==='STR_WASTELAND_PRIESTESS_3')attempt({type:'freeResearch',source:'STR_WASTELAND_PRIESTESS_3',research:'STR_WASTELAND_PRIESTESS_4',assumeOutcome:true},'source free research');
assert(!lab('STR_EMBRACE_THE_POWER'));assert(!lab('STR_SHADOW_CHASING'));
lab('STR_DARK_STAR');lab('STR_HYPERWAVE_MYSTICISM');lab('STR_HOSTAGE_LOVER_OF_DR_X');
const reenable=Object.entries(data.researchRules).filter(([,r])=>(r.reenables??[]).some(x=>['STR_REJECT_THE_POWER','STR_EMBRACE_THE_POWER'].includes(x))).map(([id])=>id);
assert.deepEqual(reenable,[]);assert.deepEqual(data.researchRules.STR_CODEX_GOLD.getOneFreeProtected.STR_SHADOW_CHASING,['STR_DARK_STAR']);
const end=snapshot(),added=[...s.current().researched].filter(x=>!base.has(x)).sort(),lost=[...base].filter(x=>!s.current().researched.has(x)).sort();
assert.deepEqual(lost,[]);assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz')); // pinned uncompressed JSON fallback only
const result={schema:'XPZ_B_GDX_MATRIX_CONTINUATION_V1',source:{main:'9b4fdf1779b640990111a1d6b051d3ef7ff4414d',a:'05d749ec6926c8f9ff05e38389ac735e697aafae',b:'ffb62a932686e15b7ef0ce3f5ae769c6dd033615',artifactId,artifactSha256:expectedDigest,pins,plannerDifference:'local main planner 1cd4b199 differs from A matrix planner 7eb6d075; actual baseline restored and counts verified',ruleSha256:sha(ruleBytes),eventSha256:sha(eventBytes)},rawRules,rawScripts,missingOptionalGzip:missing,start,end,added,lost,log,reenable,suffix:s.exportRoute().steps.slice(2163),actualGameCertified:false,productionChanged:false,fullDifficultyMatrixExtended:false,limitations:['User assumes sufficient funds; no funding or construction-time certification.','Single difficulty-1 suffix replay only; event outcomes conditional.','No modifications to either original candidate.','No permission to replace the existing Reject choice with Embrace in this witness.']};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start,end,added,lost,log,reenable,actualGameCertified:false}));
