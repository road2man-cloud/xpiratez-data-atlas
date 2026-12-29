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

const jackResearch55='STR_JACKLAZY_RESEARCH',jackScript55='STR_CAPTAIN_JACKLAZY_EVENTS_1',disk55='STR_DATA_DISK_B';
const rawEvent55=block(eventBytes,'name',jackResearch55),rawScript55=block(eventBytes,'type',jackScript55);
assert.match(rawEvent55,/everyItemList: \[STR_DATA_DISK_B\]/);assert(!/researchList:|randomItemList:|randomMultiItemList:|everyMultiItemList:/.test(rawEvent55));
assert.match(rawScript55,/eventWeights: &JacklazyEvents\s*0:/);assert.match(rawScript55,/researchTriggers:\s*STR_CAPTAIN_JACKLAZY: true\s*executionOdds: 20/);
assert(!/maxRuns:|firstMonth:|lastMonth:|itemTriggers:|baseFacilityTriggers:/.test(rawScript55));
const weights55=Object.fromEntries([...rawScript55.split('researchTriggers:')[0].matchAll(/^        (STR_\w+): (\d+)\s*$/gm)].map(m=>[m[1],Number(m[2])]));
assert.equal(weights55[jackResearch55],70);assert.equal(Object.keys(weights55).length,17);
const total55=Object.values(weights55).reduce((a,b)=>a+b,0);
const grant55=data.itemSupply[disk55].eventGrants.find(x=>x.event===jackResearch55);assert(grant55&&grant55.grants.length===1&&grant55.grants[0].mode==='every'&&grant55.grants[0].count===1&&grant55.scriptIds.includes(jackScript55));
assert(!grant55.scriptRoutes?.length&&!grant55.directResearchAwards?.length);
const jackRoute55={script:jackScript55,mode:'weighted',monthWeights:[{month:0,weight:70,totalWeight:total55}],firstMonth:0,lastMonth:null,executionOdds:20,researchPositive:['STR_CAPTAIN_JACKLAZY'],researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],otherConditions:{}};
grant55.directResearchAwards=[];grant55.scriptRoutes=[jackRoute55];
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

const b37=fs.readFileSync('XPZ-B-0001-gdx-emancipation-supply-probe-result.json');assert.equal(sha(b37),'04d28cea42893843a1598b7e69417367b7a8d10afc5d9b1306625bf8efba23d7');const r37=JSON.parse(b37);
for(const a of r37.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const start38=state();assert.equal(start38.actions,2153);assert.equal(start38.research,1430);

const b38=fs.readFileSync('XPZ-B-0001-gdx-judicial-supply-probe-result.json');assert.equal(sha(b38),'8adf301f3ad09ebcf9ec7587dcd9e0820e2d7b9f5e3ea01a74f7c424040300f6');const r38=JSON.parse(b38);
for(const a of r38.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const start39=state();assert.equal(start39.actions,2169);assert.equal(start39.research,1444);


const b40=fs.readFileSync('XPZ-B-0001-gdx-gnome-emancipation-recovery-result.json');assert.equal(sha(b40),'a2025c47d2b79f7dea8924692331f537fd9edaf1977a4ccaf369c9d1f9c67768');const r40=JSON.parse(b40);
for(const a of r40.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const start42=state();assert.equal(start42.actions,2180);assert.equal(start42.research,1456);
const k50='STR_DOCTOR_X_KNIGHT_50',k60='STR_DOCTOR_X_KNIGHT_60',ka='STR_ARMOR_DOCTOR_X_KNIGHT',kr='STR_KNIGHT_DR_X',knowledge='STR_GDX_130';
function namedBlocks(id){const text=ruleBytes.toString('utf8').replace(/\r\n/g,'\n'),needle='\n  - name: '+id+'\n';let cursor=0,arr=[];while(true){const i=text.indexOf(needle,cursor);if(i<0)break;arr.push(text.slice(i+1).split(/\n  - (?:name|type|id): |\n\S/)[0]);cursor=i+needle.length;}return arr;}

const b42=fs.readFileSync('XPZ-B-0001-gdx-knight-manufacture-result.json');assert.equal(sha(b42),'44e919839de429cbe6638343a35935fb5e5a7dae838859e1451d44503c76e821');const r42=JSON.parse(b42);
for(const a of r42.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const start45=state();assert.equal(start45.actions,2183);assert.equal(start45.research,1460);assert.equal(stock(k50),1);

const prior49Bytes=fs.readFileSync('XPZ-B-0001-gdx-knight-armor-frontier-result.json');
assert.equal(sha(prior49Bytes),'90fee0fbccfe aeca8678394f2aaebea35eb76aab622360751a67694b613b0989'.replace(' ',''));
const prior49=JSON.parse(prior49Bytes);assert.equal(prior49.suffix.length,1);
for(const a of prior49.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const begin51=state();assert.equal(begin51.actions,2184);assert.equal(begin51.research,1461);assert.equal(begin51.month,34);assert.equal(begin51.difficulty,1);assert.equal(stock(k50),1);assert.equal(begin51.pending,null);
const disk='STR_DATA_DISK_B',prod='STR_CATTLE_PROD',parts='STR_GAUSS_CANNON_PARTS',gauss='STR_GAUSS_CANNON',laser='STR_LASER_PISTOL_PIR';
const nativeSaved=fs.readFileSync(nativeRoot+'Savegame/SavedGame.cpp');
assert.equal(sha(nativeSaved),'ea740bca12f3fc678f4122bedcb1c14c8c4f0f1ad3cb3494805723125d747bd5');
const nativeLines=nativeSaved.toString('utf8').split(/\r?\n/),nativeFree=nativeLines.slice(1454,1506).join('\n'),nativeRepeat=nativeLines.slice(1788,1850).join('\n');
assert(nativeFree.includes('RNG::generate(0, possibilities.size() - 1)'));assert(nativeRepeat.includes('hasUndiscoveredGetOneFree(research, true)'));assert(nativeRepeat.includes('research->getNeededItem()'));
const diskRaw=namedBlocks(disk).find(x=>x.includes('getOneFree:'));assert(diskRaw);assert(diskRaw.includes('needItem: true')&&diskRaw.includes('destroyItem: true')&&diskRaw.includes('      - STR_CATTLE_PROD'));
assert(active(disk)&&stock(disk)===1&&!active(prod)&&stock(prod)===0);assert((data.researchRules[disk].getOneFree??[]).includes(prod));

const b51=fs.readFileSync('XPZ-B-0001-gdx-knight-electric-supply-result.json');assert.equal(sha(b51),'f83c1841a6618ad0430e24ac87964cafe49ae3ee395277b910a6123c1c4f85d7');const r51=JSON.parse(b51);assert.equal(r51.suffix.length,5);
for(const a of r51.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const start53=state();assert.equal(start53.actions,2189);assert.equal(start53.research,1466);assert.equal(start53.month,34);assert.equal(start53.pending,null);

const b53=fs.readFileSync('XPZ-B-0001-gdx-knight-laser-gauss-result.json');assert.equal(sha(b53),'afded2cd93efb33c315c1487d5067c1f9c9f2c2570a65df5875fe149d576b77f');const r53=JSON.parse(b53);assert.equal(r53.suffix.length,0);

const b54=fs.readFileSync('XPZ-B-0001-gdx-knight-gate-frontier-result.json');assert.equal(sha(b54),'b541c16fa65217b8135b62475d23b33d6bb43228cd90f38cce3d50a219fa74b9');const r54=JSON.parse(b54);assert.equal(r54.suffix.length,2);
for(const a of r54.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const start55=state();assert.equal(start55.actions,2191);assert.equal(start55.research,1468);assert.equal(start55.month,34);assert.equal(start55.pending,null);

const b55=fs.readFileSync('XPZ-B-0001-gdx-knight-jacklazy-disk-result.json');assert.equal(sha(b55),'40bb77dd28aafa9a78b5e07ea472e0d9b953073fe3a51da3da0f8afccd8d4478');const r55=JSON.parse(b55);assert.equal(r55.suffix.length,6);
assert.deepEqual(r55.projection.route,jackRoute55);
for(const a of r55.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const start56=state();assert.equal(start56.actions,2197);assert.equal(start56.research,1472);assert.equal(start56.month,34);assert.equal(start56.pending,null);assert(active(gauss));assert.equal(stock(k50),1);

const b56=fs.readFileSync('XPZ-B-0001-gdx-knight-laser-armor-result.json');assert.equal(sha(b56),'6e98a6d3eb74aeaf154dda5b02897a4aca2f7d9609fc3ff1c356cf44fc314094');const r56=JSON.parse(b56);assert.equal(r56.suffix.length,7);
for(const a of r56.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const start57=state();assert.equal(start57.actions,2204);assert.equal(start57.research,1478);assert.equal(start57.month,34);assert.equal(start57.funds,620031150);assert.equal(start57.pending,null);assert(active(ka));assert.equal(closure(ka).length,0);assert.equal(stock(k50),1);assert.equal(stock(k60),0);
const scientist57='STR_ACADEMY_SCIENTIST',grav57='STR_GRAV_CORPSE',pba57='STR_PBA_CORPSE',guild57='STR_GUILD_CORPSE',wreck57='STR_POWER_SUIT_WRECKED',rob57='STR_ACADEMY_SCIENTIST_ROBBERY',strip57='STR_DOCTOR_X_KNIGHT_60_STRIP';
const logs57=[],neg57=[],tickets57=[],reverse57=[];
const act57=a=>{const b=state(),r=s.append(a);if(!r.ok)assert.deepEqual(state(),b);logs57.push({a,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[]});assert(r.ok,JSON.stringify({a,reason:r.reason}));return r;};
const deny57=a=>{const b=state(),r=s.append(a);assert(!r.ok,JSON.stringify(a));assert.deepEqual(state(),b);neg57.push({a,reason:r.reason});};
const rawRecipes57=Object.fromEntries([rob57,wreck57,ka,k60,strip57].map(id=>[id,namedBlocks(id).find(x=>x.includes('requiredItems:'))]));for(const [id,b] of Object.entries(rawRecipes57))assert(b,id);
const rawMap57=(b,k)=>{const m=b.match(new RegExp('^    '+k+':\\n((?:      STR_\\w+: \\d+\\n?)+)','m'));return m?Object.fromEntries([...m[1].matchAll(/^      (STR_\w+): (\d+)$/gm)].map(x=>[x[1],Number(x[2])])):null;};
const expected57={
 [rob57]:{[pba57]:1,STR_ACADEMY_CORPSE:4,[grav57]:2,STR_ALIEN_ALLOYS:3,STR_ELERIUM_115:4,STR_GOVT_CORPSE:3,STR_CREDIT_CHIP_M:60},
 [wreck57]:{[wreck57]:1},[ka]:{[ka]:1},[k60]:{[k60]:1},[strip57]:{[k50]:1,[ka]:1}
};
const inputs57={[rob57]:{[scientist57]:1},[wreck57]:{[pba57]:1,[guild57]:1},[ka]:{STR_RED_GEM:1,STR_ELECTRONIC_PIECES:10,[grav57]:4,STR_ELERIUM_115:10,STR_ALIEN_ALLOYS:10,STR_SC_WIRE:10,[wreck57]:3},[k60]:{[k50]:1,[ka]:1},[strip57]:{[k60]:1}};
const outputs57={};
for(const id of Object.keys(rawRecipes57)){
 const raw=rawRecipes57[id],indexed=indexedFixedProduction(data,id);assert.deepEqual(rawMap57(raw,'requiredItems'),inputs57[id],id+' raw inputs');assert.deepEqual(rawMap57(raw,'producedItems')??{[id]:1},expected57[id],id+' raw outputs');
 assert.deepEqual(indexed,expected57[id],id+' indexed outputs');outputs57[id]=indexed;
 for(const out of Object.keys(indexed)){const recipe=data.itemSupply[out].manufacture.find(x=>x.id===id);assert(recipe);assert.deepEqual(recipe.requiredItems,inputs57[id]);}
}
const rawBuy57=rawFiles['Piratez_Factions.rul'].toString('utf8').replace(/\r\n/g,'\n').split(/\n  - type: /).slice(1).map(x=>'  - type: '+x.split(/\n  - (?:name|id): |\n\S/)[0]).find(x=>x.startsWith('  - type: '+scientist57+'\n')&&x.includes('costBuy: 15000000'));assert(rawBuy57&&rawBuy57.includes('STR_CONTACT_MERCENARIES'));
const sup57=data.itemSupply[scientist57];assert.equal(sup57.buyCost,15000000);assert(sup57.buyRequires.includes('STR_CONTACT_MERCENARIES'));assert(active('STR_CONTACT_MERCENARIES')&&active(scientist57));assert.equal(stock(scientist57),0);assert.equal(stock(grav57),0);assert.equal(stock(pba57),0);assert.equal(stock(wreck57),0);
const buy57={type:'purchaseSpecimen',item:scientist57,count:3,assumeAvailability:true},man57=(item,recipe,count=1)=>({type:'manufacture',item,recipe,count});
const batch57=(item,recipe,count,cost)=>{const pre=state();act57(man57(item,recipe,count));for(const id of new Set([...Object.keys(inputs57[recipe]),...Object.keys(outputs57[recipe])]))assert.equal(stock(id),(pre.items[id]??0)+count*((outputs57[recipe][id]??0)-(inputs57[recipe][id]??0)),id+' stock');assert.equal(s.current().funds,pre.funds-cost*count);};
deny57(man57(ka,ka));deny57(man57(k60,k60));deny57(man57(k50,strip57));deny57(man57(grav57,rob57,3));deny57({type:'research',id:k60});deny57({...buy57,assumeAvailability:false});
act57(buy57);assert.equal(stock(scientist57),3);assert.equal(s.current().funds,start57.funds-45000000);
batch57(grav57,rob57,3,0);assert.equal(stock(scientist57),0);assert.equal(stock(grav57),6);assert.equal(stock(pba57),3);deny57(man57(grav57,rob57));
assert(s.current().baseFunctions.has('SHOP'));batch57(wreck57,wreck57,3,50);assert.equal(stock(wreck57),3);assert.equal(stock(pba57),0);assert.equal(stock(guild57),12);deny57(man57(wreck57,wreck57));
assert(s.current().baseFunctions.has('WORKS'));batch57(ka,ka,1,50000);assert.equal(stock(ka),1);assert.equal(stock(grav57),2);assert.equal(stock(wreck57),0);
batch57(k60,k60,1,0);assert.equal(stock(k50),0);assert.equal(stock(ka),0);assert.equal(stock(k60),1);deny57(man57(k60,k60));
act57({type:'research',id:k60});
if(s.current().pendingFree){const ts=pendingFreeOutcomes(s.current().pendingFree,s.current());const t=ts.find(x=>!(data.researchRules[x.id]?.disables??[]).some(active));assert(t,'no non-destructive free outcome');act57({type:'freeResearch',source:k60,research:t.id,assumeOutcome:t.conditional});tickets57.push(t);}
assert(active(k60)&&stock(k60)===1);assert.equal(s.current().pendingFree,null);
const beforeReverse57=state();const aStrip57=man57(k50,strip57);const ar=s.append(aStrip57);assert(ar.ok,ar.reason);assert.equal(stock(k60),0);assert.equal(stock(k50),1);assert.equal(stock(ka),1);assert.equal(s.current().funds,beforeReverse57.funds);reverse57.push({step:aStrip57,ok:true,stocks:{[k60]:stock(k60),[k50]:stock(k50),[ka]:stock(ka)}});
deny57(aStrip57);const ar2=s.append(man57(k60,k60));assert(ar2.ok,ar2.reason);assert.equal(stock(k60),1);assert.equal(stock(k50),0);assert.equal(stock(ka),0);assert.equal(s.current().funds,beforeReverse57.funds);reverse57.push({step:man57(k60,k60),ok:true,stocks:{[k60]:stock(k60),[k50]:stock(k50),[ka]:stock(ka)}});
s.undo();s.undo();assert.deepEqual(state(),beforeReverse57);const end57=state(),lost57=start57.active.filter(x=>!end57.active.includes(x)),added57=end57.active.filter(x=>!start57.active.includes(x));assert.deepEqual(lost57,[]);assert.equal(stock('STR_GUILD_EXTERMINATOR'),1);assert.equal(end57.funds,start57.funds-45050150);
const result57={schema:'XPZ_B_KNIGHT60_MANUFACTURE_V1',ledger:54,priorSha:sha(b56),ruleSha:sha(ruleBytes),start:{actions:start57.actions,research:start57.research,funds:start57.funds},end:{actions:end57.actions,research:end57.research,month:end57.month,difficulty:end57.difficulty,funds:end57.funds},added:added57,lost:lost57,logs:logs57,negative:neg57,tickets:tickets57,reverse:reverse57,reverseRollbackVerified:true,rawBuy:rawBuy57,rawRecipes:rawRecipes57,inputs:inputs57,outputs:outputs57,stocks:Object.fromEntries([scientist57,grav57,pba57,guild57,wreck57,k50,ka,k60,'STR_GUILD_EXTERMINATOR'].map(x=>[x,stock(x)])),suffix:s.exportRoute().steps.slice(start57.actions),actualGameCertified:false,productionChanged:false,next:'Knight60 manufacture, research and reverse roundtrip verified locally. Preserve candidate and register source-bound B evidence on worker branch; coordinate A engine integration and actual game validation.'};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result57,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start:result57.start,end:result57.end,added:added57,lost:lost57,logs:logs57,negative:neg57.length,tickets:tickets57,reverse:reverse57,reverseRollbackVerified:true,stocks:result57.stocks,suffix:result57.suffix}));
