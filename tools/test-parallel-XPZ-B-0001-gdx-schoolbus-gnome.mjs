// B-only schoolbus alternative supply. Restore verified fork, preserve source identities.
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


import {pendingFreeOutcomes,freeResearchTickets,eventScriptVerdict,eventTriggerState} from '../public/soldiers/modern/event-chronology.js';
const priorBytes=fs.readFileSync(process.env.XPZ_B_FORK_RESULT||'XPZ-B-0001-gdx-codex-protected-result.json');
assert.equal(sha(priorBytes),'1fc76f1e9a2ab249e5e9f1d6aea26dfc5cb9ca599c1267cc43861cf65ae3f5f6');
const prior=JSON.parse(priorBytes);
assert.equal(prior.forkEnd.actions,539);assert.equal(prior.forkNewSteps.length,147);
const s=restoreForwardSession(data,{...route,steps:[...route.steps.slice(0,prior.originalChoiceIndex),...prior.forkNewSteps]});
const g='STR_GNOME',school='STR_SCHOOLBUS_EVENT',embrace='STR_EMBRACE_THE_POWER',reject='STR_REJECT_THE_POWER';
const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
const ids=['STR_SCHOOLBUS_ITEM',g,'STR_HUMAN_NOBLEWOMAN','STR_OLD_BOOKS','STR_SCHOOL_BOOKS_ITEM','STR_LONGEVITY_SERUM'];
const rawGnome=block(ruleBytes,'name',g),rawSchool=block(eventBytes,'name',school),rawSchoolScript=block(eventBytes,'type',school);
assert.match(rawGnome,/needItem: true/);assert(!/destroyItem: true/.test(rawGnome));assert.match(rawGnome,/requiresBaseFunc: \[CPU\]/);
assert.match(rawSchool,/everyItemList:/);assert.match(rawSchoolScript,/STR_REJECT_THE_POWER: true/);
const snapshot=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pending:s.current().pendingFree??null,gnomeStock:stock(g),stock:Object.fromEntries(ids.map(id=>[id,stock(id)])),gnomeResearch:active(g),cpu:s.current().baseFunctions.has('CPU'),embrace:active(embrace),reject:active(reject)});
const start=snapshot();assert.equal(start.actions,539);assert.equal(start.research,639);assert.equal(start.month,20);assert.equal(start.difficulty,1);assert(start.embrace&&!start.reject);
const base=new Set(s.current().researched),log=[],negative=[];
function attempt(step,tag){const before=snapshot(),r=s.append(step),after=snapshot();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,beforeStock:before.gnomeStock,afterStock:after.gnomeStock});return r.ok;}
const receiptHistory=s.history().map((x,index)=>({index,step:x.step})).filter(x=>JSON.stringify(x.step).includes(g)||x.step.type==='collectItemReward');
const originEvidence=receiptHistory.filter(x=>JSON.stringify(x.step).includes(g));
const routeStart=prior.firstOriginalBlock.index;
assert.equal(route.steps[routeStart].event,school);assert.equal(route.steps[routeStart+1].sourceIndex,routeStart);
const pairSteps=route.steps.slice(routeStart+2,routeStart+8),targets=['STR_FROG_INTERCEPTOR','STR_MIG_INTERCEPTOR','STR_X35_INTERCEPTOR'];
assert.deepEqual(pairSteps.filter(x=>x.type==='freeResearch').map(x=>x.research),targets);
assert(pairSteps.filter(x=>x.type==='repeatResearch').every(x=>x.id===g));
const policy=process.env.XPZ_GNOME_POLICY||'blackmarch-first';assert(['blackmarch-first','known-gates-first'].includes(policy));
let observedMonth=0;const scriptHistory=[];for(const [index,{step}] of s.history().entries()){if(step.type==='advanceMonth')observedMonth=step.month;else if(['eventResearch','eventItem'].includes(step.type)&&step.script)scriptHistory.push({index,month:observedMonth,script:step.script,event:step.event});}
const audit=[];
const allScripts=eventBytes.toString('utf8').replace(/\r\n/g,'\n').split(/\n  - type: /).slice(1).map(x=>'  - type: '+x.split(/\n  - (?:name|id): |\n\S/)[0]);
for(const r of data.itemSupply[g].eventGrants){const b=block(eventBytes,'name',r.event);assert(b.includes(g),r.event);for(const sc of r.scriptRoutes){const rb=block(eventBytes,'type',sc.script);const alias=rb.match(/eventWeights: \*(\w+)/)?.[1],anchor=alias?allScripts.find(x=>x.includes('eventWeights: &'+alias+'\n')):null;assert(rb.includes(r.event)||anchor?.includes(r.event),sc.script);let v=eventScriptVerdict({...sc,eventId:r.event},eventTriggerState(s.current()),{mode:'current'});audit.push({event:r.event,script:sc.script,kind:v.kind,blocked:v.blocked,pending:v.pending,unknown:v.unknown,firstMonth:sc.firstMonth,lastMonth:sc.lastMonth,executionOdds:sc.executionOdds,rawScript:rb,rawAnchor:anchor??null});}}
const recipes=[...(data.itemSupply[g].manufacture??[]),...(data.itemSupply[g].randomManufacture??[])].map(r=>({id:r.id,requiredItems:r.requiredItems,missingItems:Object.entries(r.requiredItems??{}).filter(([id,n])=>stock(id)<n),missingResearch:r.requires.filter(id=>!active(id)),missingFunctions:r.requiresBaseFunc.filter(f=>!s.current().baseFunctions.has(f)),cost:r.cost??null}));
assert(!attempt(route.steps[routeStart],'negative original schoolbus event'));negative.push('schoolbus event blocked');
assert(!attempt(route.steps[routeStart+1],'negative original schoolbus receipt'));negative.push('schoolbus receipt blocked');
if(stock(g)===0){
 const sources=audit.filter(a=>a.kind!=='blocked'&&a.event!==school&&a.event!=='STR_FORTUNA_ANOMALY_EVENT'&&(policy!=='known-gates-first'||a.unknown.length===0)).sort((a,b)=>policy==='blackmarch-first'?Number(b.event==='STR_BLACKMARCH_GNOME_EVENT')-Number(a.event==='STR_BLACKMARCH_GNOME_EVENT'):Number(scriptHistory.some(x=>x.month===s.current().month&&x.script===a.script))-Number(scriptHistory.some(x=>x.month===s.current().month&&x.script===b.script)));
 if(policy==='known-gates-first'&&sources.length&&sources.every(a=>scriptHistory.some(x=>x.month===s.current().month&&x.script===a.script))){assert(attempt({type:'advanceMonth',month:s.current().month+1},'unused monthly scheduling opportunity'));}
 for(const a of sources){
  const n=s.actionCount(),step={type:'eventItem',event:a.event,script:a.script,assumeOutcome:true};
  if(!attempt(step,'alternative specimen event'))continue;
  const rewards=s.itemRewards(g).filter(r=>r.sourceIndex===n&&r.items?.[g]>0);
  if(rewards.length===1&&attempt(rewards[0].step,'source-bound gnome receipt')){
    assert(!attempt(rewards[0].step,'negative duplicate receipt'));negative.push('duplicate receipt blocked');break;
  }
  // A failed receipt must not leave an unpaired candidate in the new witness.
  while(s.actionCount()>n)s.undo();
 }
}
const supplyState=snapshot();
let pairBlock=null;
if(stock(g)>0)for(const [i,a] of pairSteps.entries()){if(!attempt(a,'original gnome pair '+(i+1))){pairBlock={index:routeStart+2+i,step:a,reason:log.at(-1).reason};break;}}
const end=snapshot(),added=[...s.current().researched].filter(x=>!base.has(x)).sort(),lost=[...base].filter(x=>!s.current().researched.has(x)).sort();
const allPairs=targets.every(active)&&!s.current().pendingFree;assert.deepEqual(lost,[]);
if(allPairs)assert.equal(end.gnomeStock,supplyState.gnomeStock);
const result={schema:'XPZ_B_GDX_SCHOOLBUS_GNOME_V1',source:{main:'28e92941da97d35adf5f0dbdf8b6dbf7e674a465',a:'1dc9fd58a15e691b9927186f50e49bf9040c1984',b:'c4fa528ff501bfd7f06c234a93f6164924557b7b',priorSha256:sha(priorBytes),artifactId,artifactSha256:expectedDigest,pins,ruleSha256:sha(ruleBytes),eventSha256:sha(eventBytes)},policy,scriptHistory,rawGnome,rawSchool,rawSchoolScript,start,supplyState,end,originEvidence,sourceAudit:audit,recipeAudit:recipes,negative,pairSteps,allPairs,pairBlock,log,added,lost,suffix:s.exportRoute().steps.slice(539),skippedOriginalIndices:[routeStart,routeStart+1],missingOptionalGzip:missing,actualGameCertified:false,fullCampaignReplayed:false,productionChanged:false,limitations:['Only source-bound immediate gnome pairs tested; other schoolbus rewards not replaced.','Prefix may contain preexisting conditional external inputs; their gameplay acquisition not newly certified.','Sufficient funds assumed; no funding or real clock certification.']};
assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({policy,start,supplyState,end,added,lost,allPairs,pairBlock,negative,originEvidence,sourceAudit:audit.map(({event,script,kind,blocked,pending,unknown})=>({event,script,kind,blocked,pending,unknown})),recipeAudit:recipes,log}));
