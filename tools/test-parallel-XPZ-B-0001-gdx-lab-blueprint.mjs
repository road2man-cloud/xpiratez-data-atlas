// B-only A40 repeat and research-spawned laboratory blueprint.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {inflateRawSync} from 'node:zlib';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,restoreForwardSession} from '../public/research-v2/forward/forward-core-a-guard-b31.mjs';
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
assert.equal(blob('public/research-v2/forward/forward-core-a-guard-b31.mjs'),'229444f907104e9767b6c16a2f77a59d1f44e639');
const artifactId=16046913545,expectedDigest='92514bf8c004cd09e186cbdd98148356d9e9a67cce75d1011992fb6d3f6b3a2d';
const zip=process.env.XPZ_A_DUAL_ZIP?fs.readFileSync(process.env.XPZ_A_DUAL_ZIP):execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/artifacts/'+artifactId+'/zip'],{maxBuffer:4*1024*1024});
assert.equal(zip.length,51719);assert.equal(sha(zip),expectedDigest);
function unzipJson(b,suffix){
 const e=b.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));assert(e>=0);let p=b.readUInt32LE(e+16);const n=b.readUInt16LE(e+10),matches=[];
 for(let i=0;i<n;i++){assert.equal(b.readUInt32LE(p),0x02014b50);const method=b.readUInt16LE(p+10),len=b.readUInt32LE(p+20),size=b.readUInt32LE(p+24),nl=b.readUInt16LE(p+28),el=b.readUInt16LE(p+30),cl=b.readUInt16LE(p+32),off=b.readUInt32LE(p+42),name=b.subarray(p+46,p+46+nl).toString();if(name===suffix||name.endsWith('/'+suffix)){assert.equal(b.readUInt32LE(off),0x04034b50);const start=off+30+b.readUInt16LE(off+26)+b.readUInt16LE(off+28);const bytes=b.subarray(start,start+len);assert([0,8].includes(method));const out=method===8?inflateRawSync(bytes):bytes;assert.equal(out.length,size);matches.push(JSON.parse(out.toString('utf8')));}p+=46+nl+el+cl;}
 assert.equal(matches.length,1,suffix);return matches[0];
}
const witness=unzipJson(zip,'dual-refresh.json'),route=witness.routes.embrace;
assert(witness.ok&&witness.embraceExtended.actions===2052&&witness.embraceExtended.research===1377&&witness.embraceExtended.month===30&&witness.embraceExtended.difficulty===1&&witness.actualGameCertified===false);
assert.equal(route.steps.length,2052);
const oldBytes=fs.readFileSync(process.env.XPZ_B_DUEL_RESULT||'XPZ-B-0001-gdx-doctor-duel-continuation-result.json');
assert.equal(sha(oldBytes),'0f2113730759a32c92b8d466528d50a74a16337f09a9483d0e069c29b321ee3d');
const old=JSON.parse(oldBytes);assert.equal(old.suffix.length,8);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack),missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};





import {mapSpecimenClaimKey} from '../public/soldiers/modern/specimen-supply.js';
import {eventScriptVerdict,eventTriggerState,pendingFreeOutcomes,freeResearchTickets} from '../public/soldiers/modern/event-chronology.js';
for(const [file,h] of Object.entries(old.source.rawPins))assert.equal(sha(fs.readFileSync(root+'/'+file)),h);
for(const p of old.projections){const src=data.itemSupply[p.id].mapLoot.sources.find(x=>x.terrain===p.terrain&&x.block===p.block);assert(src&&src.count===p.count);const m=src.missionPaths.find(x=>x.script===p.script);assert.deepEqual(m.monthWeights,[{month:0,weight:100}]);m.monthWeights=p.monthWeights;}
// Raw-backed isolated restoration of the indexed fixed-only 9-blessing event.
const dum='STR_DUMBLAZY_BLESSINGS',bs='STR_MUTANT_BLESSINGS';
const dRawEvent=block(eventBytes,'name',dum),dRawScript=block(eventBytes,'type',dum);
assert.match(dRawEvent,/everyMultiItemList:\s*STR_MUTANT_BLESSINGS: 9/);
assert(!/researchList:|randomItemList:|randomMultiItemList:|everyItemList:/.test(dRawEvent));
assert.match(dRawScript,/eventWeights:\s*0:\s*STR_DUMBLAZY_BLESSINGS: 100\s*researchTriggers:\s*STR_CAPTAIN_DUMBLAZY: true\s*STR_WASTELAND_PRIESTESS: true\s*firstMonth: 1\s*executionOdds: 23/);
assert(!route.steps.some(a=>a.event===dum||a.source===dum));
const dGrant=data.itemSupply[bs].eventGrants.find(x=>x.event===dum);assert(dGrant&&dGrant.grants.some(x=>x.mode==='everyMulti'&&x.count===9));
const projection={event:dum,script:dum,rawEvent:dRawEvent,rawScript:dRawScript,scriptRoute:{script:dum,mode:'weighted',monthWeights:[{month:0,weight:100,totalWeight:100}],firstMonth:1,lastMonth:null,executionOdds:23,researchPositive:['STR_CAPTAIN_DUMBLAZY','STR_WASTELAND_PRIESTESS'],researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],otherConditions:{}}};
dGrant.directResearchAwards=[];dGrant.scriptRoutes=[projection.scriptRoute];
const s=restoreForwardSession(data,route);
const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
const state=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pending:s.current().pendingFree??null,active:[...s.current().researched].filter(active).sort(),disabled:[...s.current().disabled].sort(),items:{...s.current().items},functions:[...s.current().baseFunctions].sort(),funds:s.current().funds});
const base=state();assert.equal(base.actions,2052);assert.equal(base.research,1377);assert.equal(base.month,30);assert.equal(base.difficulty,1);assert(active('STR_GDX_010')&&!active('STR_DOCTOR_X'));
const prefixKeys=route.steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));
assert.equal(prefixKeys.length,17);assert.equal(prefixKeys.length,new Set(prefixKeys).size);
for(const a of old.suffix){const r=s.append(a);assert(r.ok,JSON.stringify({step:a,reason:r.reason}));}
const start=state();assert.equal(start.actions,2060);assert.equal(start.research,1380);assert(active('STR_GDX_011')&&active('STR_LOC_GDX_DUEL_DONE'));assert.equal(stock('STR_DOCTOR_X'),0);
const choice='STR_GDX_013',ling='STR_LINGERIE_SET',lfs='STR_LFS_002',a35='STR_DOCTOR_X_A35',a40='STR_DOCTOR_X_A40',gog='STR_AY_GOGGLES';
const closure=(id,seen=new Set())=>{if(seen.has(id)||active(id))return [];seen.add(id);const r=data.researchRules[id];if(!r)return [{id,missingRule:true}];return [...new Set([...(r.requires??[]),...(r.dependencies??[])])].flatMap(x=>closure(x,seen)).concat([{id,disabled:s.current().disabled.has(id),stock:stock(r.neededItem??id),rule:r}]);};
const targets=closure(choice);
const srcAudit=id=>{const r=data.researchRules[id];return {id,active:active(id),stock:stock(id),rule:r,events:(data.eventResearchSources[id]??[]).flatMap(e=>e.scripts.map(sc=>({event:e.event,script:sc.script,verdict:eventScriptVerdict({...sc,eventId:e.event},eventTriggerState(s.current()),{mode:'current'})}))),supply:data.itemSupply[id]&&{buyCost:data.itemSupply[id].buyCost,buyRequires:data.itemSupply[id].buyRequires,manufacture:data.itemSupply[id].manufacture,researchGrants:data.itemSupply[id].researchGrants}};};

import {indexedFixedProduction} from '../public/soldiers/modern/campaign-proof.js';
const lfs1='STR_LFS_001',invest='STR_CLOAKING_DEVICE_INVESTIGATION',occ='STR_OCCULAR',car='STR_GDXCAR_ITEM',recipe='STR_APPEASE_DR_X';
const rawResearch=Object.fromEntries([lfs1,lfs,invest,ling,choice,a40,occ,car,recipe,'STR_GDX_064_PREQ','STR_GDX_066'].map(id=>[id,block(ruleBytes,'name',id)]));
const rawEvents=Object.fromEntries([lfs1,lfs].map(id=>[id,{event:block(eventBytes,'name',id),script:block(eventBytes,'type',id)}]));
assert.match(rawResearch[choice],/spawnedItem: STR_DOCTOR_X_A35/);
assert.match(rawResearch[recipe],/time: 400/);assert.match(rawResearch[recipe],/cost: 0/);
assert.match(rawResearch[recipe],/producedItems:\s*STR_DOCTOR_X_A40: 1/);
const inputs={[a35]:1,[occ]:1,STR_ACADEMY_CORPSE:1,[gog]:1,STR_LINGERIE:2};
const rr=data.itemSupply[a40].manufacture.find(x=>x.id===recipe);assert(rr);assert.deepEqual(rr.requiredItems,inputs);assert.deepEqual(indexedFixedProduction(data,recipe),{[a40]:1});assert.equal(rr.cost,0);

const partialBytes=fs.readFileSync(process.env.XPZ_B_LFS1_RESULT||'XPZ-B-0001-gdx-a40-continuation-result.json');
assert.equal(sha(partialBytes),'5c185caa8569193580835aaf4f31f64e415b8d4c2aad75f6d7f44d6d972045e6');
const partial=JSON.parse(partialBytes);assert.equal(partial.suffix.length,3);
for(const a of partial.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const checkpoint=state();assert.equal(checkpoint.actions,2063);assert.equal(checkpoint.research,1383);

const offerBytes=fs.readFileSync(process.env.XPZ_B_OFFER_RESULT||'XPZ-B-0001-gdx-offering-supply-result.json');
assert.equal(sha(offerBytes),'cc7f4f4616ba35acfe9025d98cbb1bc07f49ec1b175c4f16315910efdb8737b4');
const offerReport=JSON.parse(offerBytes);assert.equal(offerReport.suffix.length,41);
for(const a of offerReport.suffix){const r=s.append(a);assert(r.ok,JSON.stringify({step:a,reason:r.reason}));}
const initial=state();assert.equal(initial.actions,2104);assert.equal(initial.research,1395);assert.equal(initial.month,34);assert.equal(initial.difficulty,1);assert.equal(stock(a40),1);assert(active(a40)&&active('STR_GDX_105')&&active(choice)&&s.current().disabled.has('STR_GDX_012'));
const invent='STR_GDX_106',plan='STR_GDX_121',blueprint='STR_GDX_LAB_BLUEPRINT',labid='STR_GDX_LAB',sur='STR_SURGERY_ROOM',spacePre='STR_SPACE_SURVIVAL_PREQ',space='STR_SPACE_SURVIVAL';
const rawNew=Object.fromEntries([a40,invent,plan,blueprint,labid,sur,spacePre,space].map(id=>[id,block(ruleBytes,'name',id)]));
const rawFacility=block(ruleBytes,'type',labid);
assert.match(rawNew[a40],/getOneFree:[\s\S]*- STR_GDX_106/);assert.match(rawNew[a40],/needItem: true/);assert(!/destroyItem: true/.test(rawNew[a40]));
assert.match(rawNew[plan],/dependencies:\s*- STR_GDX_105\s*- STR_GDX_106\s*spawnedItem: STR_GDX_LAB_BLUEPRINT/);
assert.match(rawNew[blueprint],/lookup: STR_GDX_LAB\s*cost: 15\s*needItem: true\s*destroyItem: false/);
assert.match(rawNew[labid],/unlocks:\s*- STR_SPACE_SURVIVAL_PREQ/);
assert.match(rawFacility,/buildCost: 8500000\s*buildTime: 42\s*monthlyCost: 70000/);assert.match(rawFacility,/labs: 10\s*provideBaseFunc: \[LAB, CPU, MED, BIO, SUR, PSION\]/);
assert.match(rawFacility,/requires:\s*- STR_GDX_LAB\s*- STR_SURGERY_ROOM/);assert.match(rawFacility,/buildCostItems:\s*STR_GDX_LAB_BLUEPRINT:\s*build: 1\s*refund: 1/);
assert.equal(stock(blueprint),0);assert(!active(invent)&&!active(plan)&&!active(labid));assert(active(sur));
const nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
const nativeSections={};
for(const [p,spans] of Object.entries({'Savegame/SavedGame.cpp':[[3382,3388]],'Basescape/BuildFacilitiesState.cpp':[[116,125]],'Basescape/PlaceFacilityState.cpp':[[289,306],[362,385]],'Mod/RuleBaseFacility.cpp':[[409,442]]})){const b=fs.readFileSync(nativeRoot+'/'+p);const lines=b.toString('utf8').split(/\r?\n/);nativeSections[p]={sha256:sha(b),spans:spans.map(([a,z])=>({start:a,end:z,text:lines.slice(a-1,z).join('\n')}))};}
assert(nativeSections['Savegame/SavedGame.cpp'].spans[0].text.includes('new Transfer(1)'));assert(nativeSections['Basescape/PlaceFacilityState.cpp'].spans[1].text.includes('removeItem(item.first, item.second.first)'));
const log=[],negative=[],baseResearch=new Set(s.current().researched);
function attempt(step,tag){const before=state(),r=s.append(step),after=state();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;}
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const lab=id=>({type:'research',id});
deny(lab(plan),'blueprint source before inventor');
deny(lab(blueprint),'no blueprint specimen');
deny({type:'freeResearch',source:a40,research:invent,assumeOutcome:true},'no pending reward');
deny(lab('STR_GDX_012'),'hire excluded by GDX013');
const ticketsBefore=freeResearchTickets(data.researchRules[a40],s.current());assert(ticketsBefore.some(t=>t.id===invent));
assert(attempt({type:'repeatResearch',id:a40,assumeAvailability:true},'retained A40 repeat'));
const ticket=pendingFreeOutcomes(s.current().pendingFree,s.current()).find(x=>x.id===invent);assert(ticket);
deny({type:'freeResearch',source:'STR_GNOME',research:invent,assumeOutcome:true},'wrong free source');
assert(attempt({type:'freeResearch',source:a40,research:invent,assumeOutcome:ticket.conditional},'inventor knowledge'));
assert(active(invent)&&stock(a40)===1);deny({type:'freeResearch',source:a40,research:invent,assumeOutcome:true},'duplicate inventor reward');
const index=s.actionCount();assert(attempt(lab(plan),'GDX121 research'));assert(active(plan));assert.equal(stock(blueprint),0);
const receipts=s.itemRewards(blueprint).filter(x=>x.sourceIndex===index&&x.items?.[blueprint]===1);
assert.equal(receipts.length,1,JSON.stringify({available:s.itemRewards(blueprint),indexed:data.itemSupply[blueprint]}));
deny({...receipts[0].step,sourceIndex:index-1},'wrong blueprint origin');
assert(attempt(receipts[0].step,'one-hour research transfer receipt (conditional delivery)'));assert.equal(stock(blueprint),1);
deny(receipts[0].step,'duplicate blueprint receipt');
assert(attempt(lab(blueprint),'blueprint research'));assert(active(blueprint)&&active(labid));assert.equal(stock(blueprint),1);
const end=state(),added=[...s.current().researched].filter(x=>!baseResearch.has(x)).sort(),lost=[...baseResearch].filter(x=>!s.current().researched.has(x)).sort();
assert.deepEqual(lost,[]);assert.deepEqual(end.disabled,initial.disabled);assert.equal(end.pending,null);assert.equal(end.actions,2109);assert.equal(end.month,34);assert.equal(stock(a40),1);assert.equal(stock(blueprint),1);
const keys=s.exportRoute().steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));assert.equal(keys.length,23);assert.equal(keys.length,new Set(keys).size);
const gateIds=[labid,sur,'STR_UBER_BELTER',spacePre,'STR_ALIEN_FOOD','STR_MUTANT_PHYSIOLOGY','STR_EXOSUITS','STR_SPACE_MISSIONS',space,'STR_GDX_064_PREQ','STR_GDX_066','STR_EMANCIPATION','STR_FOWLER_SWORD'];
const frontier=gateIds.map(id=>({id,active:active(id),stock:stock(id),missing:[...(data.researchRules[id]?.requires??[]),...(data.researchRules[id]?.dependencies??[])].filter(x=>!active(x))}));
const facility={id:labid,requires:[labid,sur],missing:[labid,sur].filter(x=>!active(x)),cost:8500000,availableFunds:end.funds,blueprintCost:1,blueprintStock:stock(blueprint),days:42,maintenance:70000,labCapacity:10,functions:['LAB','CPU','MED','BIO','SUR','PSION'],layoutVerified:false,constructed:false};
assert(!facility.missing.length&&facility.availableFunds>=facility.cost&&facility.blueprintStock===1);
const compact=w=>({actions:w.actions,research:w.research,month:w.month,difficulty:w.difficulty,pending:w.pending});
const result={schema:'XPZ_B_GDX_LAB_BLUEPRINT_V1',source:{main:'74be2feef55da3bdafcc2f3f93237ee59eb54bdf',b:'75487948055488e92addac910eaa45183cf21acd',ledger:48,aArtifact:artifactId,aSha256:expectedDigest,aCommit:'8c38aa9c0571da59253aca2ce52e34d6242fef06',priorReportSha256:sha(offerBytes),pins,ruleSha256:sha(ruleBytes),aGuard:'229444f907104e9767b6c16a2f77a59d1f44e639'},start:compact(initial),end:compact(end),added,lost,negative,log,ticket,receipt:receipts[0].step,rawNew,rawFacility,nativeSections,facility,frontier,stockBefore:{a40:initial.items[a40]??0,blueprint:initial.items[blueprint]??0},stockAfter:{a40:stock(a40),blueprint:stock(blueprint)},suffix:s.exportRoute().steps.slice(initial.actions),actualGameCertified:false,productionChanged:false,finalAdmission:false,limitations:['Restored prior 2104-step B route, not A newest projected integration which A owns.','Conditional free draw and delivery, actual time not simulated.','Facility construction not supported by this replay; only source-backed resource and research gates checked, no new facility or function injected.','Space survival readiness reported to A; not duplicate A Mars integration.']};
assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start:result.start,end:result.end,added,lost,negative,log,ticket,receipt:result.receipt,facility,frontier,suffix:result.suffix.length}));
