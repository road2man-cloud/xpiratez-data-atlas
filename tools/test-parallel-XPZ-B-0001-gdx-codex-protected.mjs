// B-only protected codex source verification. Fork before Reject; never replace a candidate.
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

import {verifyCampaignSequence} from '../public/soldiers/modern/campaign-proof.js';
import {freeResearchTickets,pendingFreeOutcomes,researchAvailability} from '../public/soldiers/modern/event-chronology.js';
const codices=['STR_CODEX_GOLD','STR_CODEX_GRAY','STR_CODEX_GREEN','STR_CODEX_RED'],gold=codices[0],reject='STR_REJECT_THE_POWER',embrace='STR_EMBRACE_THE_POWER',chase='STR_SHADOW_CHASING',dark='STR_DARK_STAR',dep='STR_SHADOW_CHASING_DEP',hyper='STR_HYPERWAVE_MYSTICISM';
const engineRoot=process.env.XPZ_ENGINE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
const enginePins={'Savegame/SavedGame.cpp':'ea740bca12f3fc678f4122bedcb1c14c8c4f0f1ad3cb3494805723125d747bd5','Geoscape/GeoscapeState.cpp':'1a2f7181917954c750c1cd6b54b3f55ffd55e8a025c120133cb84b8887ff3027','Basescape/NewResearchListState.cpp':'51981b30d4f64298d1a538434eb310fadf0d864ef4e57bc899fed80b76ce7b97'};
const engine=Object.fromEntries(Object.entries(enginePins).map(([p,h])=>{const b=fs.readFileSync(engineRoot+'/'+p);assert.equal(sha(b),h);return [p,b.toString('utf8')];}));
assert.match(engine['Savegame/SavedGame.cpp'],/if \(hasUndiscoveredGetOneFree\(research, true\)\)/);
assert.match(engine['Savegame/SavedGame.cpp'],/if \(isResearched\(pair.first, false\)\)/);
assert.match(engine['Savegame/SavedGame.cpp'],/research->needItem\(\) && base->getStorageItems\(\)->getItem\(research->getNeededItem\(\)\) == 0/);
assert.match(engine['Geoscape/GeoscapeState.cpp'],/selectGetOneFree\(research\)[\s\S]*?addFinishedResearch\(bonus, mod, xbase\)[\s\S]*?addFinishedResearch\(research, mod, xbase\)/);
const rawCodices=Object.fromEntries(codices.map(id=>[id,block(ruleBytes,'name',id)]));
for(const id of codices){const r=data.researchRules[id];assert.match(rawCodices[id],/STR_SHADOW_CHASING:\s*- STR_DARK_STAR/);assert.deepEqual(r.getOneFreeProtected[chase],[dark]);assert(r.needItem&&!r.destroyItem&&r.cost>0);assert.deepEqual(r.requiresBaseFunc,['CPU']);}
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const beforeChoice=route.steps.findIndex(x=>x.type==='research'&&x.id===reject);
assert(beforeChoice>0);const fork=restoreForwardSession(data,{...route,steps:route.steps.slice(0,beforeChoice)});
assert(!active(fork.current(),reject)&&!active(fork.current(),embrace)&&!fork.current().disabled.has(embrace));
const forkBase=new Set(fork.current().researched),forkStart={actions:fork.actionCount(),research:forkBase.size,month:fork.current().month,difficulty:fork.current().difficulty};
const forkLog=[];const tryFork=(step,tag)=>{const n=fork.actionCount(),r=fork.append(step);if(!r.ok)assert.equal(fork.actionCount(),n);forkLog.push({tag,step,ok:r.ok,reason:r.reason??null,actions:fork.actionCount(),added:r.trace?.added??[]});return r.ok;};
assert(tryFork({type:'research',id:embrace},'separate original choice'));
assert(fork.current().disabled.has(reject));
const shadowIndex=route.steps.findIndex((x,i)=>i>beforeChoice&&x.type==='research'&&x.id==='STR_SHADOWTECH');assert(shadowIndex>beforeChoice);
let firstOriginalBlock=null;
for(let i=beforeChoice+1;i<=shadowIndex;i++){const a=route.steps[i];if(!tryFork(a,'unchanged original action '+i)){firstOriginalBlock={index:i,step:a,reason:forkLog.at(-1).reason};break;}}
if(!firstOriginalBlock&&active(fork.current(),'STR_SHADOWTECH')&&tryFork({type:'research',id:chase},'shadow chasing')){
 if(tryFork({type:'repeatResearch',id:gold,assumeAvailability:true},'source codex repeat')){
  const ticket=pendingFreeOutcomes(fork.current().pendingFree,fork.current()).find(x=>x.id===dark);
  if(ticket)tryFork({type:'freeResearch',source:gold,research:dark,assumeOutcome:ticket.conditional},'protected award');
 }
}
const fw=fork.current(),forkEnd={actions:fork.actionCount(),research:fw.researched.size,month:fw.month,difficulty:fw.difficulty,active:Object.fromEntries([reject,embrace,chase,dark,dep,hyper,gold,'STR_SHADOWTECH'].map(id=>[id,active(fw,id)])),goldStock:fw.items[gold]??0,pending:fw.pendingFree??null,lostFromPrefix:[...forkBase].filter(x=>!fw.researched.has(x))};
const t=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ',row=JSON.parse(t.slice(t.indexOf(marker)+marker.length).trim().replace(/;$/,''))['alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0'];
const observed=row.extensionReplay.incrementalCheckpoint.state;
const ids=[...new Set([gold,'STR_QUEEN_GOLD',...data.researchRules[gold].getOneFree,...data.researchRules[gold].getOneFreeProtected.STR_SHADOW_PLOT,...data.researchRules[embrace].dependencies,...data.researchRules[chase].dependencies.filter(x=>x!==embrace),...data.researchRules[hyper].dependencies.filter(x=>x!==dep)])];
assert(ids.every(x=>observed.researched.includes(x)));assert(observed.items[gold]===1&&observed.baseFunctions.includes('CPU'));
const fixture={researched:new Set(ids),disabled:new Set(data.researchRules[gold].disables),items:{[gold]:observed.items[gold]},baseFunctions:new Set(['CPU']),activeResearch:new Set(),soldiers:[],month:30,autoZeroScenario:true,inventoryKnown:true,baseFunctionsKnown:true};
// A scoped regression fixture, not a campaign or a grant. Only verified
// checkpoint prerequisites are seeded; incompatible choice intentionally absent.
const tests=[];const run=(w,steps)=>verifyCampaignSequence(w,steps,data,{includeChronology:true});
const rep={type:'repeatResearch',id:gold,assumeAvailability:true},award={type:'freeResearch',source:gold,research:dark,assumeOutcome:true};
const denied=(name,w,steps)=>{const r=run(w,steps);assert(['blocked','conditional'].includes(r.kind),name);assert.notEqual(r.trace?.at(-1)?.kind,'applied',name);tests.push({name,kind:r.kind,trace:r.trace,message:r.message});return r;};
const accepted=(name,w,steps)=>{const r=run(w,steps);assert(r.trace.every(x=>x.kind==='applied'),JSON.stringify({name,trace:r.trace}));tests.push({name,kind:r.kind,trace:r.trace,chronology:r.chronology,pending:r.world.pendingFree??null});return r;};
assert(!freeResearchTickets(data.researchRules[gold],fixture).some(x=>x.id===dark));
denied('no protected guard: repeat unavailable',fixture,[rep]);denied('direct Dark Star without priestess4',fixture,[{type:'research',id:dark}]);denied('no pending reward: direct free injection',fixture,[award]);
const rejectWorld=accepted('Reject choice negative control',fixture,[{type:'research',id:reject}]).world;
assert(rejectWorld.disabled.has(embrace));denied('Embrace blocked after Reject',rejectWorld,[{type:'research',id:embrace}]);denied('Shadow Chasing blocked after Reject',rejectWorld,[{type:'research',id:chase}]);
const ew=accepted('Embrace choice',fixture,[{type:'research',id:embrace}]).world;
assert(ew.disabled.has(reject));denied('Reject blocked after Embrace',ew,[{type:'research',id:reject}]);
const cw=accepted('Shadow Chasing with all original prerequisites',ew,[{type:'research',id:chase}]).world;
assert(active(cw,chase));assert(!active(cw,dark));assert(!active(cw,'STR_WASTELAND_PRIESTESS_4'));
const tickets=freeResearchTickets(data.researchRules[gold],cw);assert(tickets.some(x=>x.id===dark&&x.guard===chase));
const beforeDark={depActive:active(cw,dep),hyperGate:researchAvailability(cw,hyper,data.researchRules,{mode:'lab'}).reasons};
denied('repeat without lab availability assumption',cw,[{type:'repeatResearch',id:gold}]);
denied('missing physical codex', {...cw,items:{...cw.items,[gold]:0}},[rep]);
denied('missing CPU', {...cw,baseFunctions:new Set()},[rep]);
denied('codex already under research', {...cw,activeResearch:new Set([gold])},[rep]);
const rw=accepted('repeat gold codex with protected free reward',cw,[rep]).world;
assert.equal(rw.pendingFree.source,gold);assert(rw.pendingFree.tickets.some(x=>x.id===dark&&x.guard===chase));
denied('wrong free source',rw,[{...award,source:'STR_CODEX_RED'}]);
const outcomes=pendingFreeOutcomes(rw.pendingFree,rw);const selected=outcomes.find(x=>x.id===dark);assert(selected);
const dw=accepted('protected Dark Star award',rw,[{...award,assumeOutcome:selected.conditional}]).world;
assert(active(dw,dark));assert(!active(dw,'STR_WASTELAND_PRIESTESS_4'));assert.equal(dw.items[gold],1);assert(!dw.pendingFree);
denied('duplicate Dark Star award',dw,[award]);
const afterDark={depActive:active(dw,dep),hyperGate:researchAvailability(dw,hyper,data.researchRules,{mode:'lab'}).reasons};
const hr=run(dw,[{type:'research',id:hyper}]);const hyperApplied=hr.trace?.at(-1)?.kind==='applied';tests.push({name:'hyperwave mysticism after reward',kind:hr.kind,trace:hr.trace,chronology:hr.chronology});
const result={schema:'XPZ_B_GDX_CODEX_PROTECTED_V1',source:{main:'28e92941da97d35adf5f0dbdf8b6dbf7e674a465',a:'e87b8ae81ac223b583ce013c8ed9a12452ed4e8b',b:'20f4a71373ef078c20f36798b1d1cf31639601c5',artifactId,artifactSha256:expectedDigest,pins,enginePins,ruleSha256:sha(ruleBytes)},rawCodices,originalChoiceIndex:beforeChoice,shadowIndex,forkStart,forkEnd,firstOriginalBlock,forkLog,forkNewSteps:fork.exportRoute().steps.slice(beforeChoice),fixture:{kind:'isolated prerequisite regression, not full campaign',observedCheckpointResearch:observed.researched.length,seededIds:ids,stock:1,CPU:true,tickets,outcomes,beforeDark,afterDark,hyperApplied,tests},actualGameCertified:false,fullCampaignReplayed:false,productionChanged:false,missingOptionalGzip:missing};
assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({forkStart,forkEnd,firstOriginalBlock,forkAccepted:forkLog.filter(x=>x.ok).length,fixture:{beforeDark,afterDark,hyperApplied,outcomes,tests:tests.map(t=>({name:t.name,kind:t.kind}))}}));
