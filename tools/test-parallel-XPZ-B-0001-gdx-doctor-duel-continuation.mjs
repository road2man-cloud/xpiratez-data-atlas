// B-only Doctor X capture witness on A's Embrace candidate.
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
const ruleIds=['STR_REJECT_THE_POWER','STR_EMBRACE_THE_POWER','STR_SHADOW_CHASING','STR_SHADOW_CHASING_DEP','STR_DARK_STAR','STR_CODEX_GOLD','STR_GDX_008','STR_GDX_190','STR_SCHOOL_BOOKS','STR_HOSTAGE_LOVER_OF_DR_X'];
const rawRules=Object.fromEntries(ruleIds.map(id=>[id,block(ruleBytes,'name',id)]));
const scripts=['STR_BLESSINGS','STR_BLESSINGS_ACCEL','STR_SIVALINGA_RESURRECTION_EVENT','STR_BLESSINGS_2','STR_BLESSINGS_2B'];
const rawScripts=Object.fromEntries(scripts.map(id=>[id,block(eventBytes,'type',id)]));
assert.match(rawRules.STR_REJECT_THE_POWER,/disables:\s*- STR_EMBRACE_THE_POWER/);
assert.match(rawRules.STR_EMBRACE_THE_POWER,/disables:\s*- STR_REJECT_THE_POWER/);
assert.match(rawRules.STR_SHADOW_CHASING,/dependencies:[\s\S]*- STR_EMBRACE_THE_POWER/);
assert.match(rawRules.STR_CODEX_GOLD,/STR_SHADOW_CHASING:\s*- STR_DARK_STAR/);
for(const id of ['STR_BLESSINGS_2','STR_BLESSINGS_2B'])assert.match(rawScripts[id],/STR_REJECT_THE_POWER: true/);
assert.equal(blob('public/research-v2/forward/forward-core-a-guard-b31.mjs'),'229444f907104e9767b6c16a2f77a59d1f44e639');
const artifactId=16043431797,expectedDigest='9b5b436efcf84b35431ce640133572a71f4969cba2122272252a20a780b54e86';
const zip=process.env.XPZ_A_EMBRACE_ZIP?fs.readFileSync(process.env.XPZ_A_EMBRACE_ZIP):execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/artifacts/'+artifactId+'/zip'],{maxBuffer:4*1024*1024});
assert.equal(zip.length,35511);assert.equal(sha(zip),expectedDigest);
function unzipJson(b,suffix){
 const e=b.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));assert(e>=0);let p=b.readUInt32LE(e+16);const n=b.readUInt16LE(e+10),matches=[];
 for(let i=0;i<n;i++){assert.equal(b.readUInt32LE(p),0x02014b50);const method=b.readUInt16LE(p+10),len=b.readUInt32LE(p+20),size=b.readUInt32LE(p+24),nl=b.readUInt16LE(p+28),el=b.readUInt16LE(p+30),cl=b.readUInt16LE(p+32),off=b.readUInt32LE(p+42),name=b.subarray(p+46,p+46+nl).toString();if(name===suffix||name.endsWith('/'+suffix)){assert.equal(b.readUInt32LE(off),0x04034b50);const start=off+30+b.readUInt16LE(off+26)+b.readUInt16LE(off+28);const bytes=b.subarray(start,start+len);assert([0,8].includes(method));const out=method===8?inflateRawSync(bytes):bytes;assert.equal(out.length,size);matches.push(JSON.parse(out.toString('utf8')));}p+=46+nl+el+cl;}
 assert.equal(matches.length,1,suffix);return matches[0];
}
const witness=unzipJson(zip,'embrace-gdx.json'),route=witness.route;
assert(witness.ok&&witness.after.actions===2044&&witness.after.research===1371&&witness.after.month===30&&witness.after.difficulty===1&&witness.actualGameCertified===false);
assert.equal(route.steps.length,2044);assert.equal(witness.lostResearch.length,68);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack),missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};




import {mapSpecimenRoutes,mapSpecimenClaimKey} from '../public/soldiers/modern/specimen-supply.js';
import {eventScriptVerdict,eventTriggerState,pendingFreeOutcomes} from '../public/soldiers/modern/event-chronology.js';
const s=restoreForwardSession(data,route);
const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
const doc='STR_DOCTOR_X',done='STR_LOC_GDX_DUEL_DONE',duel='STR_LOC_GDX_DUEL',script='gdxDuelMission',occ='STR_OCCULAR',corpse='STR_ACADEMY_CORPSE',car='STR_GDXCAR_ITEM';
const state=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pending:s.current().pendingFree??null,active:[...s.current().researched].filter(active).sort(),disabled:[...s.current().disabled].sort(),items:{...s.current().items},functions:[...s.current().baseFunctions].sort()});
const start=state();assert.equal(start.actions,2044);assert.equal(start.research,1371);assert.equal(start.month,30);assert.equal(start.difficulty,1);assert(active('STR_EMBRACE_THE_POWER')&&s.current().disabled.has('STR_REJECT_THE_POWER'));assert(active('STR_GDX_010')&&active('STR_HYPERWAVE_MYSTICISM')&&active('STR_SLAVE_MAGICAL')&&active('STR_HOSTAGE_LOVER_OF_DR_X')&&stock(doc)===0&&!active(done));
const ids=['STR_GDX_011','STR_GDX_012','STR_GDX_013','STR_GDX_014','STR_GDX_015','STR_GDX_016','STR_GDX_017','STR_GDX_018','STR_GDX_066','STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_ARMOR_DOCTOR_X_KNIGHT','STR_DOCTOR_X_KNIGHT_50','STR_DOCTOR_X_KNIGHT_60','STR_GDX_LAB_BLUEPRINT','STR_GDX_121'];

const pinnedFiles={'Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a','Piratez_Mapscripts.rul':'3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b','Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Globals.rul':'edb8bcb32e37592bade81150e2cc7b42f3ec8b85b9a892cc015698a5168f2104'};
const raws=Object.fromEntries(Object.entries(pinnedFiles).map(([f,h])=>{const b=fs.readFileSync(root+'/'+f);assert.equal(sha(b),h);return [f,b]}));
const faction=raws['Piratez_Factions.rul'].toString('utf8').replace(/\r\n/g,'\n'),allBlocks=faction.split(/\n  - type: /).slice(1).map(x=>'  - type: '+x.split(/\n  - (?:name|id): |\n\S/)[0]);
const rawScript=block(raws['Piratez_Factions.rul'],'type',script),rawRace=block(raws['Piratez_Factions.rul'],'id','STR_RACE_QUEST'),rawMission=allBlocks.find(x=>x.startsWith('  - type: '+duel+'\n')&&x.includes('raceWeights:')),rawDeployment=allBlocks.find(x=>x.startsWith('  - type: '+duel+'\n')&&x.includes('startingCondition:'));
assert.match(rawScript,/missionWeights:\s*0:\s*STR_LOC_GDX_DUEL: 100\s*regionWeights:\s*0:\s*REGION_LOC_GDX_DUEL: 100\s*researchTriggers:\s*STR_GDX_010: true\s*STR_LOC_GDX_DUEL_DONE: false/);
assert.match(rawScript,/executionOdds: 70\s*maxRuns: 3\s*avoidRepeats: 3/);
assert(!/firstMonth:|lastMonth:|minDifficulty:|maxDifficulty:/.test(rawScript));assert.match(rawMission,/STR_RACE_QUEST: 100\s*waves: \*dummyWave/);
assert.equal(rawRace.split(/\n\s*- /).slice(1).map(x=>x.split(/\s/)[0])[20],doc);
assert.match(rawDeployment,/alienRank: 20\s*lowQty: 1\s*highQty: 1\s*dQty: 0/);
assert.match(rawDeployment,/unlockedResearch: STR_LOC_GDX_DUEL_DONE/);assert.match(rawDeployment,/missionBountyItem: STR_GRAVBALL_OUTFIT/);
const unit=allBlocks.find(x=>x.startsWith('  - type: '+doc+'\n')&&x.includes('stats:'));const item=allBlocks.find(x=>x.startsWith('  - type: '+doc+'\n')&&x.includes('liveAlien: true'));assert(unit&&item);assert.match(unit,/canSurrender: true/);assert(!/capturable: false|liveAlien:/.test(unit));assert.match(item,/recover: true/);
const terrain=block(raws['Piratez_Planet.rul'],'name','GDX_DUEL'),mapScript=block(raws['Piratez_Mapscripts.rul'],'type','GDX_DUEL'),starting=block(raws['Piratez_Globals.rul'],'type','STR_STARCON_DISC_DUEL');
assert.match(terrain,/mapBlocks:\s*- name: DUEL_00\s*width: 40\s*length: 40/);assert.match(mapScript,/commands:\s*- type: addBlock\s*groups: 0\s*size: 4/);
assert.match(starting,/allowedItems:\s*- STR_DAZZLING_DISC/);
const projections=[];
for(const [id,count] of [[car,1],['STR_LINGERIE',2],['STR_GRAVBALL_OUTFIT',1]]){
 const rx=new RegExp('          '+id+':\\n((?:            - \\[.*?\\]\\n?)+)');const rawCount=(terrain.match(rx)?.[1].match(/\n?\s*- \[/g)||[]).length;assert.equal(rawCount,count,id);
 const source=data.itemSupply[id].mapLoot.sources.find(x=>x.terrain==='GDX_DUEL'&&x.block==='DUEL_00'&&x.placement==='fixedOnBlock');assert(source&&source.count===count&&source.blockSelection==='soleCandidateForAddBlock');
 const p=source.missionPaths.find(x=>x.script===script&&x.deployment===duel);assert.deepEqual(p.monthWeights,[{month:0,weight:100}]);assert.deepEqual(p.researchPositive,['STR_GDX_010']);assert.deepEqual(p.researchNegative,[done]);assert.equal(p.firstMonth,0);assert.equal(p.lastMonth,null);assert.equal(p.executionOdds,70);
 assert(!route.steps.some(x=>x.mapLootEvidence?.item===id&&x.mapLootEvidence?.deployment===duel));
 // Exact month extension for the raw constant bucket, this witness only.
 p.monthWeights=[...p.monthWeights,{month:start.month,weight:100}];
 projections.push({id,count,terrain:'GDX_DUEL',block:'DUEL_00',script,month:start.month,monthWeights:p.monthWeights});
}
const base=new Set(s.current().researched),log=[],negative=[],claims=[];
function attempt(step,tag){const before=state(),r=s.append(step),after=state();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;}
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const lab=id=>({type:'research',id});
function claim(id,count){const routes=mapSpecimenRoutes(data,id,count,s.current().month).filter(x=>x.evidence.deployment===duel&&x.evidence.script===script);assert.equal(routes.length,1,id);return {type:'externalInputs',items:{[id]:count},functions:[],funds:0,assumption:true,reason:'Conditional recovery from the same successful GDX duel, pinned original source',mapLootEvidence:routes[0].evidence};}
const capture=claim(doc,1);assert.equal(capture.mapLootEvidence.placement,'deploymentLiveCapture');assert.equal(capture.mapLootEvidence.captureRank,20);
const mission={type:'missionResearch',deployment:duel,script,research:done,assumeOutcome:true};
deny(lab(doc),'doctor without specimen');deny({...capture,items:{[doc]:2}},'two specimens from one unit');
deny({...capture,mapLootEvidence:{...capture.mapLootEvidence,captureRank:21}},'wrong race rank');
deny({...capture,mapLootEvidence:{...capture.mapLootEvidence,month:start.month+1}},'wrong month');
deny({...capture,mapLootEvidence:{...capture.mapLootEvidence,script:'gdxPrisonMission'}},'wrong source script');
for(const [id,count] of [[doc,1],[occ,1],[corpse,1],[car,1],['STR_LINGERIE',2],['STR_GRAVBALL_OUTFIT',1]]){
 const step=claim(id,count),before=stock(id);
 assert(attempt(step,'same duel recovery '+id));assert.equal(stock(id),before+count,id);claims.push({id,count,key:mapSpecimenClaimKey(step.mapLootEvidence),step});
 deny(step,'duplicate recovery '+id);
}
const beforeVictory=stock('STR_GRAVBALL_OUTFIT');assert(attempt(mission,'same duel victory research'));assert(active(done));
const bountyDelta=stock('STR_GRAVBALL_OUTFIT')-beforeVictory;assert(bountyDelta===0||bountyDelta===1);
deny(mission,'duplicate mission completion');deny(capture,'capture after mission closure');
assert(attempt(lab(doc),'consume live Doctor X specimen'));assert(active(doc)&&active('STR_GDX_011'));assert.equal(stock(doc),0);assert(!s.current().pendingFree);
deny(lab(doc),'second doctor research without specimen');
assert.equal(stock(car),1);
const afterDoctor=state();
const rawBranches=Object.fromEntries(['STR_GDX_012','STR_GDX_013','STR_GDX_014','STR_GDX_015','STR_GDX_016','STR_GDX_017','STR_GDX_018','STR_GDX_066','STR_DOCTOR_X_A40','STR_KNIGHT_DR_X','STR_DOCTOR_X_KNIGHT_50','STR_DOCTOR_X_KNIGHT_60','STR_ARMOR_DOCTOR_X_KNIGHT','STR_GDX_121','STR_GDX_LAB_BLUEPRINT'].map(id=>[id,block(ruleBytes,'name',id)]));
assert.match(rawBranches.STR_GDX_012,/disables:\s*- STR_GDX_013/);assert.match(rawBranches.STR_GDX_013,/spawnedItem: STR_DOCTOR_X_A35/);assert.match(rawBranches.STR_KNIGHT_DR_X,/requiredItems:\s*STR_DOCTOR_X_A40: 1\s*STR_FOWLER_SWORD: 1\s*producedItems:\s*STR_DOCTOR_X_KNIGHT_50: 1/);
const endingAudit=['STR_GDX_012','STR_GDX_013','STR_GDX_014','STR_GDX_015','STR_GDX_016','STR_GDX_017','STR_GDX_018'].map(id=>({id,disabled:s.current().disabled.has(id),missing:data.researchRules[id].dependencies.filter(x=>!active(x)),disables:data.researchRules[id].disables,raw:rawBranches[id]}));
assert(endingAudit.find(x=>x.id==='STR_GDX_012').disables.includes('STR_GDX_013'));assert(!endingAudit.some(x=>active(x.id)));
deny(lab('STR_GDX_013'),'knight-oriented choice still gated');
const end=state(),added=[...s.current().researched].filter(x=>!base.has(x)).sort(),lost=[...base].filter(x=>!s.current().researched.has(x)).sort();
assert.deepEqual(lost,[]);assert.deepEqual(end.disabled,start.disabled);assert.equal(end.actions,start.actions+8);assert.equal(end.month,30);assert.equal(end.difficulty,1);assert.equal(end.pending,null);assert.deepEqual(added,['STR_DOCTOR_X','STR_GDX_011','STR_LOC_GDX_DUEL_DONE']);
const keys=s.exportRoute().steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));assert.equal(keys.length,new Set(keys).size);assert.equal(keys.length,17+6);
const compact=w=>({actions:w.actions,research:w.research,month:w.month,difficulty:w.difficulty,pending:w.pending});
const result={schema:'XPZ_B_GDX_DOCTOR_DUEL_CONTINUATION_V1',source:{main:'5ed6e15c88f3d890e908ffb16aca079cfe431e8f',b:'258cb84bdac828db94ffe54140892a0c5ce18cb2',aArtifactCommit:'8971f1a10458b94e9051959b2dedd334c705f23f',ledger:42,artifactId,artifactSha256:expectedDigest,pins,aGuard:'229444f907104e9767b6c16a2f77a59d1f44e639',aStateKey:witness.after.stateKey,ruleSha256:sha(ruleBytes),rawPins:pinnedFiles},start:compact(start),end:compact(end),added,lost,negative,log,claims,projections,raw:{rawScript,rawRace,rawMission,rawDeployment,unit,item,terrain,mapScript,starting,rawBranches},endingAudit,stockBefore:Object.fromEntries(claims.map(x=>[x.id,start.items[x.id]??0])),stockAfter:Object.fromEntries(claims.map(x=>[x.id,stock(x.id)])),bountyDelta,priorALostResearch:witness.lostResearch,priorALossCount:witness.lostResearch.length,mapClaims:{total:keys.length,distinct:new Set(keys).size},suffix:s.exportRoute().steps.slice(2044),actualGameCertified:false,productionChanged:false,finalAdmission:false,limitations:['Old pinned local runtime plus exact A guard copied separately, not exact full A CI version/state identity.','Mission generation, eligible craft/soldier/weapon, combat, live capture, extraction and containment assumed, not executed.','Fixed-map month extension isolated in-memory for three raw constant-weight sources, no production patch.','Six recoveries from same conditional duel; other unclaimed equipment not credited. Mission bounty not fabricated if absent from model.','No exclusive ending selected. Previous A branch losses 68 remain.']};
assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start:result.start,end:result.end,added,lost,negative,claims:claims.map(({id,count})=>({id,count})),log,endingAudit:endingAudit.map(({raw,...x})=>x),bountyDelta,stockBefore:result.stockBefore,stockAfter:result.stockAfter,mapClaims:result.mapClaims}));
