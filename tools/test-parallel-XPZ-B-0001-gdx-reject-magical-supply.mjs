// B-only targeted magical research supply on the independently preserved A Reject candidate.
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
const artifactId=16038711537,expectedDigest='6f0df88542154953440996fab7c8eda3611dae5234fca666211af449d8b792ae';
const zip=process.env.XPZ_A_REJECT_ZIP?fs.readFileSync(process.env.XPZ_A_REJECT_ZIP):execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/artifacts/'+artifactId+'/zip'],{maxBuffer:4*1024*1024});
assert.equal(zip.length,27619);assert.equal(sha(zip),expectedDigest);
function unzipJson(b,suffix){
 const e=b.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));assert(e>=0);let p=b.readUInt32LE(e+16);const n=b.readUInt16LE(e+10),matches=[];
 for(let i=0;i<n;i++){assert.equal(b.readUInt32LE(p),0x02014b50);const method=b.readUInt16LE(p+10),len=b.readUInt32LE(p+20),size=b.readUInt32LE(p+24),nl=b.readUInt16LE(p+28),el=b.readUInt16LE(p+30),cl=b.readUInt16LE(p+32),off=b.readUInt32LE(p+42),name=b.subarray(p+46,p+46+nl).toString();if(name===suffix||name.endsWith('/'+suffix)){assert.equal(b.readUInt32LE(off),0x04034b50);const start=off+30+b.readUInt16LE(off+26)+b.readUInt16LE(off+28);const bytes=b.subarray(start,start+len);assert([0,8].includes(method));const out=method===8?inflateRawSync(bytes):bytes;assert.equal(out.length,size);matches.push(JSON.parse(out.toString('utf8')));}p+=46+nl+el+cl;}
 assert.equal(matches.length,1,suffix);return matches[0];
}
const witness=unzipJson(zip,'hyperwave-frontier.json'),route=witness.route;
assert(witness.ok&&witness.after.actions===2137&&witness.after.research===1429&&witness.after.month===30&&witness.after.difficulty===1&&witness.actualGameCertified===false);
assert.equal(route.steps.length,2137);assert.deepEqual(witness.lost,[]);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack),missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};



import {eventScriptVerdict,eventTriggerState} from '../public/soldiers/modern/event-chronology.js';
const getPinned=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return JSON.parse(b);};

import {pendingFreeOutcomes,freeResearchTickets,researchAvailability} from '../public/soldiers/modern/event-chronology.js';
const s=restoreForwardSession(data,route);
const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
const magic='STR_SLAVE_MAGICAL',hostage='STR_HOSTAGE_LOVER_OF_DR_X',hyper='STR_HYPERWAVE_MYSTICISM',catgirl='STR_SMUGGLER_CATGIRL',cap='STR_SMUGGLER_CAPTAIN',arcane='STR_ARCANE_BOOK',pillow='STR_PILLOW_BOOK';
const state=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pending:s.current().pendingFree??null,active:[...s.current().researched].filter(active).sort(),disabled:[...s.current().disabled].sort(),items:{...s.current().items},functions:[...s.current().baseFunctions].sort()});
const start=state();assert.equal(start.actions,2137);assert.equal(start.research,1429);assert.equal(start.month,30);assert.equal(start.difficulty,1);assert(active('STR_REJECT_THE_POWER')&&s.current().disabled.has('STR_EMBRACE_THE_POWER'));assert(active('STR_GDX_009')&&active('STR_HIDDEN_DESIRES')&&stock(hostage)===1);assert(!active(magic)&&!active(hyper));
let month=0;const events=[];for(const [index,{step}] of s.history().entries()){if(step.type==='advanceMonth')month=step.month;else if(['eventResearch','eventItem'].includes(step.type)&&step.script)events.push({index,month,script:step.script,event:step.event});}
const audit=[catgirl,cap,arcane,pillow].map(id=>({id,stock:stock(id),active:active(id),tickets:freeResearchTickets(data.researchRules[id],s.current()).filter(x=>x.id===magic),events:(data.eventResearchSources[id]??[]).flatMap(e=>e.scripts.map(sc=>({event:e.event,script:sc.script,verdict:eventScriptVerdict({...sc,eventId:e.event},eventTriggerState(s.current()),{mode:'current'}),occupied:events.some(x=>x.month===30&&x.script===sc.script)})))}));

import {indexedFixedProduction} from '../public/soldiers/modern/campaign-proof.js';
const candidateItems=['STR_SECTOID_LEADER','STR_SECTOID_COMMANDER'];
const recipeAudit=candidateItems.map(id=>{const recipe=id+'_SALVAGE',raw=block(ruleBytes,'name',recipe);const match=raw.match(/producedItems:\n((?:      [A-Z0-9_]+: \d+\n?)+)/);assert(match,recipe);const outputs=Object.fromEntries(match[1].trim().split('\n').map(x=>{const [k,v]=x.trim().split(': ');return [k,Number(v)];}));assert.match(raw,/cost: 5000/);assert.match(raw,/time: 200/);assert(raw.includes('requiredItems:\n      '+id+': 1'));assert(raw.includes('requires:\n      - '+id+'\n      - STR_GLAMOUR'));const indexed=data.itemSupply[magic].manufacture.find(x=>x.id===recipe);assert(indexed);assert.deepEqual(indexed.requiredItems,{[id]:1});assert.equal(indexed.cost,5000);assert.deepEqual(indexed.requires,[id,'STR_GLAMOUR']);assert.deepEqual(indexed.requiresBaseFunc,[]);assert.deepEqual(indexedFixedProduction(data,recipe),outputs);return {id,recipe,raw,outputs,stock:stock(id),available:active(id)&&active('STR_GLAMOUR')&&stock(id)>0};});
assert(recipeAudit.every(x=>x.available));
const chosen=recipeAudit.slice().sort((a,b)=>b.stock-a.stock||candidateItems.indexOf(a.id)-candidateItems.indexOf(b.id))[0];
const base=new Set(s.current().researched),log=[],negative=[];
const sourceHistory=route.steps.map((step,index)=>({index,step})).filter(({step})=>candidateItems.some(id=>JSON.stringify(step).includes(id))).map(x=>({...x,sourceStep:x.step.type==='collectItemReward'&&Number.isInteger(x.step.sourceIndex)?route.steps[x.step.sourceIndex]:null}));
assert(sourceHistory.length>0);
function attempt(step,tag){const before=state(),r=s.append(step),after=state();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;}
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const lab=id=>({type:'research',id});
deny(lab(magic),'magical specimen not yet available');
deny({type:'freeResearch',source:catgirl,research:magic,assumeOutcome:true},'no pending free reward');
deny({type:'manufacture',item:magic,recipe:'STR_SECTOID_LEADER',count:1},'wrong recipe');
const m={type:'manufacture',item:magic,recipe:chosen.recipe,count:1};
let fundsAdded=0;
if((s.current().funds??0)<5000){fundsAdded=5000;assert(attempt({type:'externalInputs',items:{},functions:[],funds:5000,assumption:true,reason:'User assumption sufficient funds, raw fixed recipe cost only'},'funding assumption'));}
const beforeManufacture=state();const beforeFunds=s.current().funds;
deny({...m,count:0},'zero quantity');
assert(attempt(m,'fixed source-bound manufacture'));
assert.equal(s.current().funds,beforeFunds-5000);
for(const [id,n] of Object.entries(chosen.outputs))assert.equal(stock(id)-(beforeManufacture.items[id]??0),n,id);
assert.equal(stock(chosen.id),(beforeManufacture.items[chosen.id]??0)-1);
const other=candidateItems.find(x=>x!==chosen.id);assert.equal(stock(other),start.items[other]??0);
assert.equal(stock(magic),1);assert(attempt(lab(magic),'normal research consumes manufactured specimen'));assert.equal(stock(magic),0);assert(active(magic));
deny(lab(magic),'no repeat without specimen');
deny(lab(hostage),'hostage still blocked by Hyperwave on Reject branch');assert.match(log.at(-1).reason,/STR_HYPERWAVE_MYSTICISM/);assert(!log.at(-1).reason.includes('STR_SLAVE_MAGICAL')&&!log.at(-1).reason.includes('필수 실물 미확인'));
assert.equal(stock(hostage),1);
const end=state(),added=[...s.current().researched].filter(x=>!base.has(x)).sort(),lost=[...base].filter(x=>!s.current().researched.has(x)).sort();
assert.deepEqual(added,[magic]);assert.deepEqual(lost,[]);assert.equal(end.actions,start.actions+2+(fundsAdded?1:0));assert.equal(end.month,start.month);assert.equal(end.difficulty,1);assert(!end.pending);
assert.deepEqual(end.disabled,start.disabled);assert(active('STR_REJECT_THE_POWER')&&s.current().disabled.has('STR_EMBRACE_THE_POWER'));
const compact=w=>({actions:w.actions,research:w.research,month:w.month,difficulty:w.difficulty,pending:w.pending});
const result={schema:'XPZ_B_GDX_REJECT_MAGICAL_SUPPLY_V1',source:{main:'774755aa10f160b7e6356819c9113c9a0d892d31',aArtifactCommit:'55c0e3806b283aa5dab519b33d5241a5fcd38967',aBranch:'c4336f17ceadb92a2c2464d1887e26abf41df3a4',b:'5e92630a1d6ef2601d10aa1fd2db431cf883b9f5',ledger:40,artifactId,artifactSha256:expectedDigest,pins,aPins:witness.pins,aStateKey:witness.after.stateKey,ruleSha256:sha(ruleBytes),eventSha256:sha(eventBytes)},start:compact(start),end:compact(end),added,lost,negative,log,recipeAudit,chosen,sourceHistory,fundsAdded,sourceAudit:audit,stockBefore:Object.fromEntries([...candidateItems,magic,hostage,...Object.keys(chosen.outputs)].map(id=>[id,start.items[id]??0])),stockAfter:Object.fromEntries([...candidateItems,magic,hostage,...Object.keys(chosen.outputs)].map(id=>[id,stock(id)])),suffix:s.exportRoute().steps.slice(2137),remainingHostageMissing:data.researchRules[hostage].dependencies.filter(x=>!active(x)),actualGameCertified:false,productionChanged:false,finalAdmission:false,limitations:['Pinned earlier local runtime differs from A CI exact guard/engine/seed version; restored actual route and verified counts, gates and stock, not full state identity.','Prior recorded source occurrences retained; historical chronology/RNG not certified.','Manufacture 200 work units and research 12 work units not simulated, user funds sufficient.','Independent Reject branch supply only, no Embrace merger or changes to disabled rules.']};
assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start:result.start,end:result.end,added,lost,negative,chosen:{id:chosen.id,stock:chosen.stock,outputs:chosen.outputs},recipeStocks:recipeAudit.map(x=>({id:x.id,stock:x.stock})),fundsAdded,log,stockBefore:result.stockBefore,stockAfter:result.stockAfter,sourceHistory:sourceHistory.slice(-12),remainingHostageMissing:result.remainingHostageMissing}));
