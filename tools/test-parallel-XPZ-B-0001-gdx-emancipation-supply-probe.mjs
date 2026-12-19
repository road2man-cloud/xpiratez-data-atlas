// B-only bounded residence mission and atomic mission-bounty prototype.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {inflateRawSync} from 'node:zlib';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData} from '../public/research-v2/forward/forward-core-a-guard-b31.mjs';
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

const reportBytes=fs.readFileSync(process.env.XPZ_B_KNIGHT_KNOWLEDGE||'XPZ-B-0001-gdx-knight-knowledge-result.json');
assert.equal(sha(reportBytes),'3393268185b3ed86d1c126b8f6a82f34f905d1cc6accffa536d4da7c12ee5610');
const report=JSON.parse(reportBytes);assert.equal(report.suffix.length,14);
const house='STR_LOC_GDX_HOUSE_DONE',houseDeploy='STR_LOC_GDX_HOUSE',canyon='STR_LOC_GDX_CANYON_OF_DEATH',trigger='STR_GDX_104',script='gdxResidenceMission',book='STR_BOOK_OF_SORCERY',sword='STR_FOWLER_SWORD',cult='STR_BLACK_SUN_CULT',preq='STR_GDX_064_PREQ',princess='STR_GDX_064';
const rawFiles=Object.fromEntries(Object.entries(report.source.rawPins).map(([f,h])=>{const b=fs.readFileSync(root+'/'+f);assert.equal(sha(b),h);return [f,b]}));
const fText=rawFiles['Piratez_Factions.rul'].toString('utf8').replace(/\r\n/g,'\n'),blocks=fText.split(/\n  - type: /).slice(1).map(x=>'  - type: '+x.split(/\n  - (?:name|id): |\n\S/)[0]);
const rawCanyon=blocks.find(x=>x.startsWith('  - type: '+canyon+'\n')&&x.includes('nextStage:')),rawHouse=blocks.find(x=>x.startsWith('  - type: '+houseDeploy+'\n')&&x.includes('unlockedResearch:'));
assert.equal(rawCanyon,report.raw.rawCanyon);assert.equal(rawHouse,report.raw.rawHouse);assert.match(rawCanyon,/nextStage: STR_LOC_GDX_HOUSE/);assert.match(rawHouse,/unlockedResearch: STR_LOC_GDX_HOUSE_DONE\s*missionBountyItem: STR_FOWLER_SWORD/);assert(!/missionBountyItemCount:/.test(rawHouse));
assert.equal(block(rawFiles['Piratez_Factions.rul'],'type',script),report.raw.rawResidence);
assert.match(report.raw.rawResidence,/researchTriggers:\s*STR_GDX_104: true\s*STR_LOC_GDX_HOUSE_DONE: false/);assert.match(report.raw.rawResidence,/executionOdds: 100/);assert(!/firstMonth:|lastMonth:|minDifficulty:|maxDifficulty:|itemTriggers:|baseFacilityTriggers:/.test(report.raw.rawResidence));
assert.equal(block(rawFiles['Piratez_Planet.rul'],'name','GDX_HOUSE'),report.raw.rawTerrain);assert.equal(block(rawFiles['Piratez_Mapscripts.rul'],'type','MONOBLOCK_3'),report.raw.rawMapScript);
assert.match(report.raw.rawTerrain,/STR_BOOK_OF_SORCERY:\s*- \[10, 9, 8\]/);assert.equal((report.raw.rawTerrain.match(/- \[10, 9, 8\]/g)||[]).length,1);assert.match(report.raw.rawMapScript,/groups: 1\s*size: 3\s*executions: 1/);
const nativeRoot='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/',nativePins={'Battlescape/BattlescapeGenerator.cpp':'74c9ba9aebfb88b402204bb569f94ae4a75f98c1cc9acc06c68c0a24fe264db3','Battlescape/BattlescapeState.cpp':'e2ea102720e88cf5302d03f152cfdfffd353c814f71fe994a0cbec206acc4923','Battlescape/DebriefingState.cpp':'1232e938abaa18746b09529f5e3581b9b8ef17ea2acfd3bb87f133db0f55326a','Mod/AlienDeployment.cpp':'c7552863d9939448317832cab340b6bc2c337cf8911f869e0be252ba426d419e','Mod/RuleItem.cpp':'25c974ee085dc4481f97d1780f27534892d0b732d31ba36e7c5af54be8aab0d5'};
const native=Object.fromEntries(Object.entries(nativePins).map(([p,h])=>{const b=fs.readFileSync(nativeRoot+p);assert.equal(sha(b),h);return [p,b.toString('utf8').split(/\r?\n/)];}));
const nativeEvidence={transition:native['Battlescape/BattlescapeState.cpp'].slice(3615,3635).join('\n'),deployment:native['Battlescape/BattlescapeGenerator.cpp'].slice(529,545).join('\n'),bounty:native['Battlescape/DebriefingState.cpp'].slice(2132,2160).join('\n'),defaults:native['Mod/AlienDeployment.cpp'].slice(32,39).join('\n'),recoverDefault:native['Mod/RuleItem.cpp'].slice(173,179).join('\n')};
assert.match(nativeEvidence.transition,/_save->setMissionType\(nextStage\)/);assert.match(nativeEvidence.transition,/bgen.nextStage\(\)/);assert.match(nativeEvidence.deployment,/getNextStage\(\)/);assert.match(nativeEvidence.bounty,/if \(success && ruleDeploy && base\)/);assert.match(nativeEvidence.bounty,/std::max\(1, ruleDeploy->getMissionBountyItemCount\(\)\)/);assert.match(nativeEvidence.bounty,/addItemsToBaseStores\(bountyItem, base, bountyQty, true\)/);assert.match(nativeEvidence.defaults,/_missionBountyItemCount\(1\)/);assert.match(nativeEvidence.recoverDefault,/_recover\(true\)/);
for(const id of [book,sword]){assert(data.sourceItemIds.has(id));assert(!/recover: false/.test(block(ruleBytes,'type',id)));assert(!data.itemSupply[id]||!data.itemSupply[id].mapLoot?.sourceCount);}
const source={script,firstMonth:0,lastMonth:null,executionOdds:100,researchPositive:[trigger],researchNegative:[house],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],otherConditions:{},initialDeployment:canyon,nextStages:[houseDeploy]};
const missionEntry=data.missionResearchSources[house].find(x=>x.deployment===houseDeploy);assert.deepEqual(missionEntry.scripts,[]);missionEntry.scripts=[source];missionEntry.startingCondition='STR_STARCON_NOLANDTANKS';
const mapProjection={placement:'fixedOnBlock',terrain:'GDX_HOUSE',block:'GDX_HOUSE',mapScript:'MONOBLOCK_3',blockWidth:30,blockLength:30,count:1,blockSelection:'soleCandidateForAddBlock',missionPathsTruncated:false,missionPaths:[{...source,deployment:houseDeploy,mission:canyon,monthWeights:[{month:0,weight:100},{month:34,weight:100},{month:35,weight:100}]}]};
data.itemSupply[book]={...(data.itemSupply[book]??{}),exists:true,mapLoot:{sourceCount:1,sources:[mapProjection],possiblyTruncated:false}};
data.b35Residence={initialDeployment:canyon,secondStage:houseDeploy,script,trigger,successResearch:house,bounty:sword,count:1,book};
assert(!route.steps.some(a=>a.deployment===houseDeploy||a.mapLootEvidence?.item===book));
const guardFile='public/research-v2/forward/forward-core-a-guard-b31.mjs';
assert.equal(blob(guardFile),'229444f907104e9767b6c16a2f77a59d1f44e639');
const guardText=fs.readFileSync(guardFile,'utf8').replace(/\r\n/g,'\n');
const insertBefore='const after=result.world,trace={added:diff(after.researched,before.researched),';
assert.equal(guardText.split(insertBefore).length,2);
const scopedBounty=`const after=result.world;
    // Isolated B35 proposal: native victory credits the bounty atomically.
    const q=data.b35Residence;
    if(q&&step.type==='missionResearch'&&step.deployment===q.secondStage&&step.script===q.script&&step.research===q.successResearch){
      if(!after.completedMissions?.has(q.secondStage)||before.completedMissions?.has(q.secondStage)||!after.researched.has(q.successResearch)||!Number.isSafeInteger(q.count)||q.count!==1||!data.sourceItemIds.has(q.bounty))return {ok:false,reason:'B35 invalid mission bounty provenance'};
      const total=Number(after.items[q.bounty]??0)+q.count;
      if(!Number.isSafeInteger(total)||total<1)return {ok:false,reason:'B35 invalid bounty stock'};
      after.items[q.bounty]=total;
      result.notes=[...(result.notes||[]),'B35 conditional atomic mission bounty: '+q.bounty+' x'+q.count];
    }
    const trace={added:diff(after.researched,before.researched),`;
const scopedMapKey=`const mapClaimKey=hasMapClaim?(data.b35Residence&&step.mapLootEvidence?.item===data.b35Residence.book&&step.mapLootEvidence?.deployment===data.b35Residence.secondStage?'B35:residence:book':mapSpecimenClaimKey(step.mapLootEvidence)):null;`;
const keyOriginal='const mapClaimKey=hasMapClaim?mapSpecimenClaimKey(step.mapLootEvidence):null;';
assert.equal(guardText.split(keyOriginal).length,2);
const patched=guardText.replace(insertBefore,scopedBounty).replace(keyOriginal,scopedMapKey);
const tmp=new URL('../public/research-v2/forward/forward-core-b35-residence-probe.mjs',import.meta.url);
let restoreForwardSession;
fs.writeFileSync(tmp,patched,{flag:'wx'});
try{({restoreForwardSession}=await import(tmp.href));}finally{fs.unlinkSync(tmp);}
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


const prior=state();assert.equal(prior.actions,2109);assert.equal(prior.research,1400);
for(const a of report.suffix){const r=s.append(a);assert(r.ok,r.reason);}
assert.equal(s.actionCount(),2123);
const prevBytes=fs.readFileSync('XPZ-B-0001-gdx-residence-princess-probe-result.json');
assert.equal(sha(prevBytes),'63616d795e0005b4fe7d568e04e1bb3f3ac570f283c5ba3327718887e70d2310');
const prev=JSON.parse(prevBytes);
for(const a of prev.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const begin=state();assert.equal(begin.actions,2131);assert.equal(begin.research,1413);
for(const id of [a40,sword,'STR_GDX_LAB_BLUEPRINT'])assert.equal(stock(id),1);

const b36=fs.readFileSync('XPZ-B-0001-gdx-emancipation-continuation-result.json');assert.equal(sha(b36),'337e037fde4464eb996178c21dbbe95449836dd265759775ecbcf7825490a831');const r36=JSON.parse(b36);
for(const a of r36.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const start37=state();assert.equal(start37.actions,2139);assert.equal(start37.research,1424);
const ids=['STR_REJECT_THE_POWER','STR_CINDERELLA_PROJECT_PREQ','STR_SLAVE_SKILLED','STR_GUILD_ENGINEER','STR_GUILD_SPACE_TECH','STR_ACADEMY_LEGACY'];
const refs=Object.fromEntries(ids.map(id=>[id,Object.entries(data.researchRules).flatMap(([src,r])=>['unlocks','reenables','getOneFree','disables'].filter(k=>(r[k]??[]).includes(id)).map(k=>({src,kind:k,active:active(src),stock:stock(src)})).concat(Object.entries(r.getOneFreeProtected??{}).flatMap(([guard,awards])=>awards.includes(id)?[{src,kind:'protected',guard,active:active(src),stock:stock(src)}]:[])))]));
const supply=Object.fromEntries(ids.map(id=>[id,{active:active(id),disabled:s.current().disabled.has(id),stock:stock(id),rule:data.researchRules[id],manufacture:data.itemSupply[id]?.manufacture,eventGrants:data.itemSupply[id]?.eventGrants?.map(e=>({event:e.event,grants:e.grants,scripts:e.scriptRoutes?.map(sc=>({script:sc.script,verdict:eventScriptVerdict({...sc,eventId:e.event},eventTriggerState(s.current()),{mode:'current'})}))})),events:data.eventResearchSources[id]?.map(e=>({event:e.event,scripts:e.scripts.map(sc=>({script:sc.script,verdict:eventScriptVerdict({...sc,eventId:e.event},eventTriggerState(s.current()),{mode:'current'})}))})),buyCost:data.itemSupply[id]?.buyCost,buyRequires:data.itemSupply[id]?.buyRequires}]));
const steps=s.exportRoute().steps;const sourceSteps=steps.map((a,i)=>({i,a})).filter(x=>x.a.source==='STR_TROUBLESEEKING_ENEMY'||x.a.event==='STR_TROUBLESEEKING_ENEMY').slice(-6);
const targets37=['STR_SMUGGLER_CAPTAIN','STR_SECTOID_SOLDIER','STR_GUILD_ENGINEER','STR_GUILD_SPACE_TECH','STR_CAPTAIN_LAZYSORE','STR_WARBIRD_BLUEPRINTS','STR_GNOME_TOME_9','STR_GNOME_TOME_3','STR_SALVAGE','STR_PERSUASION'];
const rawText=ruleBytes.toString('utf8').replace(/\r\n/g,'\n');
const nativeSaved=fs.readFileSync(nativeRoot+'Savegame/SavedGame.cpp');const nativeLines=nativeSaved.toString('utf8').split(/\r?\n/);const bypass=nativeLines.slice(1742,1790).join('\n');assert.match(bypass,/don't\* check the dependencies/);
const log37=[];const attempt37=(a)=>{const before=state();const r=s.append(a);const after=state();if(!r.ok)assert.deepEqual(after,before);log37.push({a,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[]});return r.ok};
function award37(src,id){assert(stock(src)>0);assert(freeResearchTickets(data.researchRules[src],s.current()).some(t=>t.id===id));assert(attempt37({type:'repeatResearch',id:src,assumeAvailability:true}));const ticket=pendingFreeOutcomes(s.current().pendingFree,s.current()).find(t=>t.id===id);assert(ticket);assert(attempt37({type:'freeResearch',source:src,research:id,assumeOutcome:ticket.conditional}));assert(active(id));}
award37('STR_SMUGGLER_CAPTAIN','STR_SLAVE_SKILLED');
assert(attempt37({type:'research',id:'STR_SLAVE_SKILLED_TRAINING'}));
award37('STR_SECTOID_SOLDIER','STR_ACADEMY_LEGACY');
const event37='STR_TROUBLESEEKING_ENEMY',script37='STR_CAPTAIN_JACKDUMB_EVENTS_1';
const existingReceipts=steps.filter(a=>a.source===event37&&a.receiptKey).map(a=>Number(a.receiptKey.split(':').at(-1))).filter(Number.isFinite);
let nextReceipt=Math.max(...existingReceipts)+1;
assert.match(block(eventBytes,'name',event37),/STR_GUILD_ENGINEER/);
assert.match(block(ruleBytes,'name','STR_GUILD_ENGINEER'),/STR_RAIL_DRIVER/);
assert.match(block(ruleBytes,'name','STR_GUILD_ENGINEER'),/STR_VESSEL_EXCAVATOR_BLUEPRINT/);
const deny37=a=>assert(!attempt37(a),JSON.stringify(a));
deny37({type:'research',id:'STR_REJECT_THE_POWER'});
deny37({type:'repeatResearch',id:'STR_GUILD_ENGINEER',assumeAvailability:true});
function procure37(id){
 const index=s.actionCount();
 assert(attempt37({type:'eventItem',event:event37,script:script37,assumeOutcome:true}));
 const receipt={type:'collectItemReward',sourceType:'event',source:event37,sourceIndex:index,script:script37,randomItem:id,assumeOutcome:true,receiptKey:'event:'+event37+':run:'+nextReceipt++,assumeDelivery:true};
 assert(attempt37(receipt));deny37(receipt);assert(stock(id)>0);
}
for(const id of ['STR_RAIL_DRIVER','STR_VESSEL_EXCAVATOR_BLUEPRINT']){procure37('STR_GUILD_ENGINEER');award37('STR_GUILD_ENGINEER',id);}
assert(attempt37({type:'research',id:'STR_MINING_SHIP_ADVANCE'}));
const end37=state(),lost37=start37.active.filter(x=>!end37.active.includes(x)),added37=end37.active.filter(x=>!start37.active.includes(x));assert.deepEqual(lost37,[]);assert.equal(end37.pending,null);
for(const id of [a40,sword,'STR_GDX_LAB_BLUEPRINT'])assert.equal(stock(id),1);
const result37={schema:'XPZ_B_EMANCIPATION_SUPPLY_V1',ledger:51,priorSha:sha(b36),source:{ruleSha:sha(ruleBytes),eventSha:sha(eventBytes),nativeSavedSha:sha(nativeSaved),nativeLines:[1743,1789],bypass,rawReject:block(ruleBytes,'name','STR_REJECT_THE_POWER'),rawPreq:block(ruleBytes,'name','STR_CINDERELLA_PROJECT_PREQ'),rawTomes:[3,5,6,9,13].map(n=>block(ruleBytes,'name','STR_GNOME_TOME_'+n)),rawSkill:block(ruleBytes,'name','STR_SLAVE_SKILLED_TRAINING')},start:{actions:start37.actions,research:start37.research},end:{actions:end37.actions,research:end37.research,month:end37.month,difficulty:end37.difficulty},added:added37,lost:lost37,log:log37,suffix:s.exportRoute().steps.slice(start37.actions),remaining:closure('STR_EMANCIPATION').map(x=>x.id),stocks:Object.fromEntries([a40,sword,'STR_GDX_LAB_BLUEPRINT','STR_SMUGGLER_CAPTAIN','STR_SECTOID_SOLDIER','STR_GUILD_ENGINEER'].map(id=>[id,stock(id)])),actualGameCertified:false,productionChanged:false,next:'A owns culture/diplomacy; share native Cinderella bypass. B resolve STOP_SIGN and bandit specimens then judicial/simpleton, civilization and emancipation after source-bound integration.'};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result37,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start:result37.start,end:result37.end,added:added37,lost:lost37,remaining:result37.remaining,stocks:result37.stocks,suffix:result37.suffix.length,rejected:log37.filter(x=>!x.ok).length}));


