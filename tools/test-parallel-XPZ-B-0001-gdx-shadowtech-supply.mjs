// B-only targeted Shadowtech and source-bound progression probe.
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



import {eventScriptVerdict,eventTriggerState} from '../public/soldiers/modern/event-chronology.js';
const getPinned=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return JSON.parse(b);};
const prior=getPinned(process.env.XPZ_B_FORK_RESULT||'XPZ-B-0001-gdx-codex-protected-result.json','1fc76f1e9a2ab249e5e9f1d6aea26dfc5cb9ca599c1267cc43861cf65ae3f5f6');
const gnome=getPinned(process.env.XPZ_B_GNOME_RESULT||'XPZ-B-0001-gdx-schoolbus-gnome-known-gates-result.json','786acec42b093b3a417d5c8a4eda2724cc1c1f23de4ba101a197736fcf29ca2e');
assert(gnome.allPairs);assert.equal(gnome.suffix.length,8);assert.equal(gnome.end.actions,547);

import {pendingFreeOutcomes,freeResearchTickets,researchAvailability} from '../public/soldiers/modern/event-chronology.js';
const noble=getPinned(process.env.XPZ_B_NOBLE_RESULT||'XPZ-B-0001-gdx-noblewoman-supply-result.json','2aa22ae5b26e30fe047b7629c10a34afc297fa5fd9a89e9bfdf1a39ed74d522d');
assert.equal(noble.end.actions,550);assert.equal(noble.suffix.length,3);
const s=restoreForwardSession(data,{...route,steps:[...route.steps.slice(0,prior.originalChoiceIndex),...prior.forkNewSteps,...gnome.suffix,...noble.suffix]});
const shadow='STR_SHADOWTECH',cloak='STR_CLOAKING_DEVICE',g='STR_GNOME',rank3='STR_CAPTAINS_RANK_03',rank4='STR_CAPTAINS_RANK_04',trophy='STR_TROPHY_GAMBLER',newspaper='STR_NEWSPAPER',chase='STR_SHADOW_CHASING',hyper='STR_HYPERWAVE_MYSTICISM';
const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
const relevant=[cloak,shadow,rank3,rank4,newspaper,trophy,'STR_ANY_BASIC_TROPHY_UNLOCKED',g,chase,hyper,...data.researchRules[shadow].dependencies,...data.researchRules[chase].dependencies,...data.researchRules[hyper].dependencies,...data.eventResearchSources[rank3][0].scripts[0].researchPositive,...data.researchRules.STR_DRUG_DEN.dependencies];
const food=['STR_GLAMOUR','STR_MELON','STR_EGGPLANT','STR_BANANAS','STR_PUMPKIN','STR_RED_PEPPER','STR_GRAPES','STR_ORANGE','STR_TROPHY_CREDIT_MUTANT_ALLIANCE','STR_TROPHY_CREDIT_JACK','STR_CREDIT_CHIP_M'];
const snap=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pending:s.current().pendingFree??null,functions:[...s.current().baseFunctions],active:Object.fromEntries([...new Set(relevant)].map(id=>[id,active(id)])),stock:Object.fromEntries([...food,newspaper,g,trophy,'STR_TROPHY_TARGET_50_MUTANT_ALLIANCE'].map(id=>[id,stock(id)]))});
const start=snap();assert.equal(start.actions,550);assert.equal(start.research,643);assert.equal(start.month,20);assert.equal(start.difficulty,1);

const bounty='STR_BOUNTY_HUNTING',target='STR_TROPHY_TARGET_50_MUTANT_ALLIANCE',mission='STR_LOC_KKK_HOUSE',script='humanistHouse',race='STR_MIXED_KKK';
const factionBytes=fs.readFileSync(root+'/Piratez_Factions.rul');
assert.equal(sha(factionBytes),'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95');
const faction=factionBytes.toString('utf8').replace(/\r\n/g,'\n');
const blocks=faction.split(/\n  - type: /).slice(1).map(x=>'  - type: '+x.split(/\n  - (?:name|id): |\n\S/)[0]);
const missionBlocks=blocks.filter(x=>x.startsWith('  - type: '+mission+'\n'));
const missionRule=missionBlocks.find(x=>x.includes('raceWeights:')),deployment=missionBlocks.find(x=>x.includes('data:')),scriptRule=block(factionBytes,'type',script);
assert(missionRule&&deployment);assert.match(missionRule,/STR_MIXED_KKK: 100/);assert.match(missionRule,/waves: \*dummyWave/);
const dummy=blocks.find(x=>x.includes('waves: &dummyWave'));assert.match(dummy,/waves: &dummyWave\s*- ufo: dummy\s+count: 1\s+trajectory: CA_SPAWN\s+timer: 1000\s+objective: true/);
assert.match(scriptRule,/STR_LOC_KKK_HOUSE: 100/);assert.match(scriptRule,/executionOdds: 16/);assert.match(scriptRule,/STR_BOUNTY_HUNTING: true/);assert.match(scriptRule,/STR_BOUNTY_HUNTING_A_PASS: false/);
assert(!/firstMonth:|lastMonth:|minDifficulty:|maxDifficulty:|minScore:|maxScore:|itemTriggers:|baseFacilityTriggers:/.test(scriptRule));
const row=deployment.split('    data:\n')[1];assert.match(row,/alienRank: 5\s+lowQty: 2\s+highQty: 2\s+dQty: 4/);
const sets=row.split(/\n          -\s*\n/).slice(1);assert.equal(sets.length,5);assert(sets.every(x=>x.split('\n').filter(line=>line.trim()==='- '+target).length===1));assert.equal((row.match(/alienRank:/g)||[]).length,1);
assert(data.sourceItemIds.has(target));assert(data.itemSupply[target]?.exists);assert.equal(data.itemSupply[target].mapLoot?.sourceCount??0,0);
const path={deployment:mission,mission,script,race,wave:1,executionOdds:16,firstMonth:0,lastMonth:null,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:[bounty],researchNegative:['STR_BOUNTY_HUNTING_A_PASS'],itemPositive:[],itemNegative:[]};
const projection={placement:'deploymentItemSet',deployment:mission,deploymentRow:1,count:1,itemLevels:[0,1,2,3,4],missionPaths:[path],missionPathsTruncated:false,evidence:'pinned raw deployment row1, trophy in all five itemSets, raw mission/script/race/dummy wave; conditional battle recovery'};
data.itemSupply[target]={...data.itemSupply[target],mapLoot:{sources:[projection],sourceCount:1,possiblyTruncated:true}};
const log=[],negative=[],base=new Set(s.current().researched);
const attempt=(step,tag)=>{const before=snap(),r=s.append(step),after=snap();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;};
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const lab=id=>({type:'research',id});
const grant=(id)=>({type:'eventResearch',research:id,event:id,script:id,assumeOutcome:true});
const claim={type:'externalInputs',items:{[target]:1},functions:[],funds:0,assumption:true,reason:'Conditional one recovered trophy from pinned mission deployment equipment',mapLootEvidence:{item:target,placement:'deploymentItemSet',deployment:mission,deploymentRow:1,mission,script,race,wave:1,month:s.current().month}};
assert(!active(shadow));assert(!active(cloak));deny(lab(shadow),'direct Shadowtech before procurement');deny(lab(cloak),'cloak before captain rank4');deny(lab(target),'trophy before recovery');
const initialBounty=active(bounty);
if(!initialBounty){deny(claim,'mission before bounty research');assert(attempt(lab(bounty),'bounty research'));}
deny({...claim,mapLootEvidence:{...claim.mapLootEvidence,deploymentRow:2}},'wrong deployment row');
assert(attempt(claim,'conditional one basic trophy recovery'));
const preDuplicate=snap();const duplicateAccepted=attempt(claim,'duplicate trophy receipt defect probe');if(duplicateAccepted){assert.equal(stock(target),2);s.undo();assert.deepEqual(snap(),preDuplicate);log.at(-1).rolledBack=true;}else negative.push('duplicate trophy receipt');assert.equal(stock(target),1);
assert(attempt(lab(target),'basic trophy research'));assert(active('STR_ANY_BASIC_TROPHY_UNLOCKED'));assert.equal(stock(target),1);
const newsStep=route.steps.find(a=>a.items?.[newspaper]===1&&a.mapLootEvidence);
assert(newsStep);let newspaperOk=active(newspaper);
if(!newspaperOk&&stock(newspaper)===0)attempt(newsStep,'original source-bound newspaper evidence at same month');
let r3=active(rank3);
if(!r3){assert(attempt({type:'advanceMonth',month:s.current().month+1},'rank3 separate monthly opportunity'));r3=attempt(grant(rank3),'rank3 conditional score');}
let r4=active(rank4);
if(r3&&active(newspaper)&&!r4){assert(attempt({type:'advanceMonth',month:s.current().month+1},'rank4 separate monthly opportunity'));r4=attempt(grant(rank4),'rank4 conditional score');}
if(r4){assert(attempt(lab(cloak),'ordinary cloak research'));assert(active(cloak));}
let protectedAward=null;
if(active(cloak)&&!active(shadow)){
 const tickets=freeResearchTickets(data.researchRules[g],s.current());assert(tickets.some(x=>x.id===shadow&&x.guard===cloak));
 assert(attempt({type:'repeatResearch',id:g,assumeAvailability:true},'gnome repeat after cloak'));
 protectedAward=pendingFreeOutcomes(s.current().pendingFree,s.current()).find(x=>x.id===shadow);assert(protectedAward);
 assert(attempt({type:'freeResearch',source:g,research:shadow,assumeOutcome:protectedAward.conditional},'protected Shadowtech award'));
 assert(active(shadow));assert.equal(stock(g),1);
}
if(active(shadow)&&!active(chase)){assert(attempt(lab(chase),'Shadow Chasing'));assert(active(chase));assert(active('STR_SHADOW_CHASING_DEP'));}
if(active(chase)&&!active(hyper))attempt(lab(hyper),'hyperwave remaining dependencies probe');
const end=snap(),added=[...s.current().researched].filter(x=>!base.has(x)).sort(),lost=[...base].filter(x=>!s.current().researched.has(x)).sort();
assert.deepEqual(lost,[]);assert(!s.current().pendingFree);assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
const result={schema:'XPZ_B_GDX_SHADOWTECH_SUPPLY_V1',source:{main:'bde57fb59b63f308b06310fd1b9cc9f1b8b240ab',a:'1dc9fd58a15e691b9927186f50e49bf9040c1984',b:'ddfd191bdbb499ca40cc2af63ea9a6e91fcfc493',artifactId,artifactSha256:expectedDigest,pins,ruleSha256:sha(ruleBytes),eventSha256:sha(eventBytes),factionSha256:sha(factionBytes),nobleSha256:'2aa22ae5b26e30fe047b7629c10a34afc297fa5fd9a89e9bfdf1a39ed74d522d'},raw:{missionRule,deployment,scriptRule,dummy:dummy.slice(dummy.indexOf('waves: &dummyWave')),trophy:block(ruleBytes,'name',target),bounty:block(ruleBytes,'name',bounty),gnome:block(ruleBytes,'name',g)},projection,start,end,added,lost,negative,log,duplicateReceiptDefect:{accepted:duplicateAccepted,rolledBack:duplicateAccepted,productionFix:false,reason:'forward append lacks map claim identity guard; do not admit duplicate'},protectedAward,remainingHyperDependencies:data.researchRules[hyper].dependencies.filter(x=>!active(x)),suffix:s.exportRoute().steps.slice(550),actualGameCertified:false,fullCampaignReplayed:false,productionChanged:false,limitations:['New in-memory isolated map projection, not production runtime update.','Mission generation, target arrival, battle success, item recovery and score not certified.','Prior candidate pinned to earlier local input; new main canonical prefix changes not merged.','Rank events and free research conditional; no actual research durations or gameplay.','Early trophy route is independent of prior food trophy; full suffix integration belongs to A.']};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start,end,added,lost,negative,log,duplicateReceiptDefect:result.duplicateReceiptDefect,protectedAward,remainingHyperDependencies:result.remainingHyperDependencies}));
