// B-only knight preparation and retained A40 knowledge continuation.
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

const labBytes=fs.readFileSync(process.env.XPZ_B_LAB_RESULT||'XPZ-B-0001-gdx-lab-blueprint-result.json');
assert.equal(sha(labBytes),'2d7acef97c2796831ab60ef23476eaaf052a9fbb2581175cc6a04ef0f8a97ecb');
const labReport=JSON.parse(labBytes);assert.equal(labReport.suffix.length,5);
for(const a of labReport.suffix){const r=s.append(a);assert(r.ok,JSON.stringify({step:a,reason:r.reason}));}
const begin=state();assert.equal(begin.actions,2109);assert.equal(begin.research,1400);assert.equal(begin.month,34);assert.equal(begin.difficulty,1);assert.equal(stock(a40),1);assert.equal(stock('STR_GDX_LAB_BLUEPRINT'),1);
const princess='STR_GDX_064',preq='STR_GDX_064_PREQ',knight='STR_GDX_066',house='STR_LOC_GDX_HOUSE_DONE',sword='STR_FOWLER_SWORD',book='STR_BOOK_OF_SORCERY',cult='STR_BLACK_SUN_CULT',emanc='STR_EMANCIPATION';
const direct=['STR_GDX_102','STR_GDX_103','STR_GDX_107','STR_GDX_108','STR_GDX_109','STR_GDX_110'];
const rawSource=block(ruleBytes,'name',a40),rawPreq=block(ruleBytes,'name',preq),rawKnight=block(ruleBytes,'name',knight);
assert.match(rawSource,/getOneFreeProtected:/);
assert.match(rawSource,/STR_GDX_064_PREQ:\s*- STR_GDX_064/);
assert.match(rawSource,/STR_LOC_GDX_HOUSE_DONE:\s*- STR_BLACK_SUN_CULT/);
assert.match(rawSource,/needItem: true/);assert(!/destroyItem: true/.test(rawSource));
assert(direct.every(id=>rawSource.includes('- '+id)&&data.researchRules[a40].getOneFree.includes(id)&&rawPreq.includes('- '+id)));
assert.deepEqual(data.researchRules[a40].getOneFreeProtected[preq],[princess]);
assert.deepEqual(data.researchRules[a40].getOneFreeProtected[house],[cult]);
const frontierBefore=data.researchRules[preq].dependencies.filter(id=>!active(id));
assert.equal(frontierBefore.length,10);assert(direct.every(id=>frontierBefore.includes(id)));
const log=[],negative=[],awards=[],baseResearch=new Set(s.current().researched);
function attempt(step,tag){const before=state(),r=s.append(step),after=state();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;}
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const lab=id=>({type:'research',id});
const free=(id)=>({type:'freeResearch',source:a40,research:id,assumeOutcome:true});
deny(lab(princess),'no princess specimen or free draw');
deny(lab(knight),'knight missing princess and emancipation');
deny(free(direct[0]),'no pending draw');
for(const id of direct){
 assert(!active(id));assert.equal(stock(a40),1);
 const available=freeResearchTickets(data.researchRules[a40],s.current());
 assert(available.some(t=>t.id===id&&t.guard===null),JSON.stringify(available));
 assert(!available.some(t=>t.id===princess||t.id===cult));
 assert(attempt({type:'repeatResearch',id:a40,assumeAvailability:true},'retained A40 repeat '+id));
 const pending=pendingFreeOutcomes(s.current().pendingFree,s.current());
 assert(!pending.some(t=>t.id===princess||t.id===cult));
 const ticket=pending.find(t=>t.id===id);assert(ticket&&ticket.direct);
 if(id===direct[0]){deny(free(princess),'protected princess without guard');deny(free(cult),'protected cult without house');}
 assert(attempt({...free(id),assumeOutcome:ticket.conditional},'direct free '+id));
 assert(active(id)&&stock(a40)===1&&!s.current().pendingFree);awards.push({id,ticket,eligible:pending.map(x=>({id:x.id,guards:x.guards,totalTickets:x.totalTickets}))});
 if(id===direct[0])deny(free(id),'duplicate free award');
}
const frontierAfter=data.researchRules[preq].dependencies.filter(id=>!active(id));
assert.deepEqual(frontierAfter,[house,book,sword,cult]);
const extraIds=[house,book,sword,cult,emanc,'STR_CIVILIZATION','STR_SLAVE_SKILLED_TRAINING','STR_GDX_031','STR_SHADOW_DESCENT','STR_ORDER_OF_HERMES','STR_GDX_104'];
const audits=extraIds.map(id=>({id,active:active(id),stock:stock(id),rule:data.researchRules[id],missing:[...(data.researchRules[id]?.requires??[]),...(data.researchRules[id]?.dependencies??[])].filter(x=>!active(x)),functionsMissing:(data.researchRules[id]?.requiresBaseFunc??[]).filter(x=>!s.current().baseFunctions.has(x)),supply:data.itemSupply[id],mission:data.missionResearchSources[id],events:data.eventResearchSources[id]}));
const availableAfter=freeResearchTickets(data.researchRules[a40],s.current());

const residence='STR_GDX_104',canyon='STR_LOC_GDX_CANYON_OF_DEATH',houseDeployment='STR_LOC_GDX_HOUSE',residenceScript='gdxResidenceMission';
const rawPins={'Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a','Piratez_Mapscripts.rul':'3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b'};
const rawFiles=Object.fromEntries(Object.entries(rawPins).map(([p,h])=>{const b=fs.readFileSync(root+'/'+p);assert.equal(sha(b),h);return [p,b];}));
const f=rawFiles['Piratez_Factions.rul'],fText=f.toString('utf8').replace(/\r\n/g,'\n'),blocks=fText.split(/\n  - type: /).slice(1).map(x=>'  - type: '+x.split(/\n  - (?:name|id): |\n\S/)[0]);
const rawResidence=block(f,'type',residenceScript),rawCanyon=blocks.find(x=>x.startsWith('  - type: '+canyon+'\n')&&x.includes('nextStage:')),rawHouse=blocks.find(x=>x.startsWith('  - type: '+houseDeployment+'\n')&&x.includes('unlockedResearch:')),rawMission=blocks.find(x=>x.startsWith('  - type: '+canyon+'\n')&&x.includes('raceWeights:'));
assert(rawCanyon&&rawHouse&&rawMission);assert.match(rawResidence,/STR_LOC_GDX_CANYON_OF_DEATH: 100/);assert.match(rawResidence,/researchTriggers:\s*STR_GDX_104: true\s*STR_LOC_GDX_HOUSE_DONE: false/);
assert.match(rawResidence,/executionOdds: 100\s*startDelay: 20000\s*randomDelay: 20000/);
assert.match(rawCanyon,/nextStage: STR_LOC_GDX_HOUSE/);assert.match(rawMission,/STR_NAZIS: 100/);
assert.match(rawHouse,/unlockedResearch: STR_LOC_GDX_HOUSE_DONE\s*missionBountyItem: STR_FOWLER_SWORD/);
const rawTerrain=block(rawFiles['Piratez_Planet.rul'],'name','GDX_HOUSE'),rawMapScript=block(rawFiles['Piratez_Mapscripts.rul'],'type','MONOBLOCK_3');
assert.match(rawTerrain,/script: MONOBLOCK_3\s*mapBlocks:\s*- name: GDX_HOUSE\s*width: 30\s*length: 30\s*groups: 1/);
assert.match(rawTerrain,/STR_BOOK_OF_SORCERY:\s*- \[10, 9, 8\]/);assert.match(rawMapScript,/groups: 1\s*size: 3\s*executions: 1/);
const nativeFile='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/Battlescape/DebriefingState.cpp',nativeBytes=fs.readFileSync(nativeFile);assert.equal(sha(nativeBytes),'1232e938abaa18746b09529f5e3581b9b8ef17ea2acfd3bb87f133db0f55326a');
const nativeBounty=nativeBytes.toString('utf8').split(/\r?\n/).slice(2132,2160).join('\n');
assert.match(nativeBounty,/if \(success && ruleDeploy && base\)/);assert.match(nativeBounty,/std::max\(1, ruleDeploy->getMissionBountyItemCount\(\)\)/);assert.match(nativeBounty,/addItemsToBaseStores\(bountyItem, base, bountyQty, true\)/);
assert(!active(residence));assert(rawSource.includes('- '+residence));assert(availableAfter.some(t=>t.id===residence&&t.guard===null));
assert(attempt({type:'repeatResearch',id:a40,assumeAvailability:true},'retained A40 repeat residence location'));
const resTicket=pendingFreeOutcomes(s.current().pendingFree,s.current()).find(t=>t.id===residence);assert(resTicket&&resTicket.direct);
assert(attempt({...free(residence),assumeOutcome:resTicket.conditional},'residence mission trigger knowledge'));awards.push({id:residence,ticket:resTicket});
assert(active(residence)&&stock(a40)===1);
const missionStep={type:'missionResearch',deployment:houseDeployment,script:residenceScript,research:house,assumeOutcome:true};
assert.deepEqual(data.missionResearchSources[house][0].scripts,[]);
deny(missionStep,'unindexed second-stage mission source rejected');
deny(lab(book),'sorcery book not recovered');
deny(lab(sword),'sword bounty not received');
assert(!active(house)&&!active(cult)&&!active(preq)&&!active(princess));
const end=state(),added=[...s.current().researched].filter(id=>!baseResearch.has(id)).sort(),lost=[...baseResearch].filter(id=>!s.current().researched.has(id)).sort();
assert.deepEqual(added,[...direct,residence].sort());assert.deepEqual(lost,[]);assert.equal(end.actions,2123);assert.equal(end.research,1407);assert.equal(end.month,34);assert.equal(end.difficulty,1);assert.deepEqual(end.disabled,begin.disabled);assert.equal(end.pending,null);assert.equal(stock(a40),1);assert.equal(stock('STR_GDX_LAB_BLUEPRINT'),1);
const mapKeys=s.exportRoute().steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));assert.equal(mapKeys.length,23);assert.equal(mapKeys.length,new Set(mapKeys).size);
const compact=w=>({actions:w.actions,research:w.research,month:w.month,difficulty:w.difficulty,pending:w.pending});
const result={schema:'XPZ_B_GDX_KNIGHT_KNOWLEDGE_V1',source:{main:'74be2feef55da3bdafcc2f3f93237ee59eb54bdf',b:'fca703efbeaf1687016e91bf4a8b76e3aea454be',ledger:48,aArtifact:artifactId,aSha256:expectedDigest,priorLabResultSha256:sha(labBytes),pins,aGuard:'229444f907104e9767b6c16a2f77a59d1f44e639',ruleSha256:sha(ruleBytes),rawPins},start:compact(begin),end:compact(end),added,lost,negative,log,awards,frontierBefore,frontierAfter,audits,availableAfter:freeResearchTickets(data.researchRules[a40],s.current()),raw:{rawSource,rawPreq,rawKnight,rawResidence,rawCanyon,rawMission,rawHouse,rawTerrain,rawMapScript,nativeBounty,nativeBountySha256:sha(nativeBytes)},mission:{trigger:residence,triggerActive:active(residence),script:residenceScript,initialDeployment:canyon,secondStage:houseDeployment,successResearch:house,bounty:sword,bountyQty:1,mapItem:book,mapQty:1,sourceIndexed:false,executed:false},stock:{a40:stock(a40),blueprint:stock('STR_GDX_LAB_BLUEPRINT'),book:stock(book),sword:stock(sword)},mapClaims:{total:mapKeys.length,distinct:new Set(mapKeys).size},suffix:s.exportRoute().steps.slice(begin.actions),actualGameCertified:false,finalAdmission:false,productionChanged:false,limitations:['Conditional free-research draws; no actual RNG or time simulation.','Previous B candidate rather than current A reconciliation; no duplicate A integration.','Two-stage residence mission, sword bounty and book retrieval audited but not executed; no artificial receipt.','Black Sun Cult BIO function absent but house-protected free award exists; not yet eligible.']};
assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start:result.start,end:result.end,added,lost,negative,awards:awards.map(x=>x.ticket),frontierBefore,frontierAfter,mission:result.mission,stock:result.stock,log,suffix:result.suffix.length}));
