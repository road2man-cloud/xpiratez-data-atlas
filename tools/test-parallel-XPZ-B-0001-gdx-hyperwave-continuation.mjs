// B-only Hyperwave continuation from pinned Shadowtech witness.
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

const prev=getPinned(process.env.XPZ_B_SHADOW_RESULT||'XPZ-B-0001-gdx-shadowtech-supply-result.json','32a340f500f29cdd4ab7174cf327b52b4ae7ca8a05ccd4e4c9524e12c60cc790');
assert.equal(prev.end.actions,561);assert.equal(prev.suffix.length,11);
const factionBytes=fs.readFileSync(root+'/Piratez_Factions.rul');
assert.equal(sha(factionBytes),prev.source.factionSha256);
const target='STR_TROPHY_TARGET_50_MUTANT_ALLIANCE';
assert.equal(data.itemSupply[target].mapLoot?.sourceCount??0,0);
data.itemSupply[target]={...data.itemSupply[target],mapLoot:{sources:[prev.projection],sourceCount:1,possiblyTruncated:true}};
const steps=[...route.steps.slice(0,prior.originalChoiceIndex),...prior.forkNewSteps,...gnome.suffix,...noble.suffix,...prev.suffix];
assert.equal(steps.filter(x=>x.mapLootEvidence?.item===target).length,1);
const s=restoreForwardSession(data,{...route,steps});
const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
const hyper='STR_HYPERWAVE_MYSTICISM',uk='STR_UK',soul='STR_SOULSENSE',anus='STR_ANUS';
const state=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pending:s.current().pendingFree??null,active:[...s.current().researched].filter(active).sort(),disabled:[...s.current().disabled].sort(),items:{...s.current().items},functions:[...s.current().baseFunctions].sort()});
const start=state();assert.equal(start.actions,561);assert.equal(start.research,652);assert.equal(start.month,22);assert.equal(start.difficulty,1);
const closure=(id,seen=new Set())=>{if(seen.has(id)||active(id))return [];seen.add(id);const r=data.researchRules[id];if(!r)return [{id,missingRule:true}];return [...new Set([...(r.requires??[]),...(r.dependencies??[])])].flatMap(x=>closure(x,seen)).concat([{id,disabled:s.current().disabled.has(id),stock:stock(r.neededItem??id),rule:r}]);};
const targets=closure(hyper),sourceIds=Object.entries(data.researchRules).filter(([k,r])=>r.getOneFree?.includes(uk)||Object.values(r.getOneFreeProtected??{}).flat().includes(uk)||r.unlocks?.includes(uk)).map(([k])=>k);
const sourceAudit=sourceIds.map(id=>({id,active:active(id),stock:stock(data.researchRules[id].neededItem??id),rule:data.researchRules[id],missing:[...(data.researchRules[id].requires??[]),...(data.researchRules[id].dependencies??[])].filter(x=>!active(x)),tickets:freeResearchTickets(data.researchRules[id],s.current()).filter(x=>x.id===uk),eventSources:(data.eventResearchSources[id]??[]).map(x=>({event:x.event,scripts:x.scripts.map(sc=>({script:sc.script,judgment:eventScriptVerdict({...sc,eventId:x.event},eventTriggerState(s.current()),{mode:'current'})}))})),supply:data.itemSupply[id]?{buyCost:data.itemSupply[id].buyCost,buyRequires:data.itemSupply[id].buyRequires,events:data.itemSupply[id].eventGrants?.map(x=>({event:x.event,scriptIds:x.scriptIds})),maps:data.itemSupply[id].mapLoot?.sourceCount}:null}));

const human='STR_HUMAN_MALE_3',goldEvent='STR_GOLD_AT_SEANS_NEW_FACES',hidden='STR_HIDDEN_DESIRES',hostage='STR_HOSTAGE_LOVER_OF_DR_X';
const rawNewRules=Object.fromEntries([soul,anus,uk,hyper,human,hidden,hostage,'STR_GDX_190_PREQ','STR_GDX_190','STR_GDX_008','STR_GDX_009','STR_SLAVE_MAGICAL','STR_SHADOW_DESCENT'].map(id=>[id,block(ruleBytes,'name',id)]));
const rawGold=block(eventBytes,'name',goldEvent),goldAnchor=block(eventBytes,'type','STR_CAPTAIN_GOLD_EVENTS_1');
assert(rawGold.match(/researchList: \[[^\]]+\]/)[0].includes(human));
assert.match(rawNewRules[human],/getOneFree:[\s\S]*- STR_UK/);
assert.match(goldAnchor,/STR_GOLD_AT_SEANS_NEW_FACES: 150/);assert.match(goldAnchor,/executionOdds: 15/);
const originalUK=route.steps.findIndex(x=>x.type==='freeResearch'&&x.research===uk);
assert(originalUK>0);assert.equal(route.steps[originalUK].source,human);assert.equal(route.steps[originalUK-1].event,goldEvent);assert.equal(route.steps[originalUK-1].research,human);
const log=[],negative=[],base=new Set(s.current().researched);
function attempt(step,tag){const before=state(),r=s.append(step),after=state();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;}
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const lab=id=>({type:'research',id});
deny(lab(hyper),'Hyperwave before three prerequisites');
deny(lab(uk),'UK without physical specimen');
deny({type:'freeResearch',source:human,research:uk,assumeOutcome:true},'UK without pending source');
assert(active('STR_PSI_LAB')&&active('STR_MUTANT_ABILITIES')&&active('STR_PEASANT_MILITIA'));
assert(attempt(lab(soul),'Soulsense ordinary research'));assert(attempt(lab(anus),'ANUS ordinary research'));
deny(lab(hyper),'Hyperwave before UK');
let month=0;const history=[];
for(const [index,{step}] of s.history().entries()){if(step.type==='advanceMonth')month=step.month;else if(['eventResearch','eventItem'].includes(step.type)&&step.script)history.push({index,month,script:step.script,event:step.event});}
const goldSources=data.eventResearchSources[human].find(x=>x.event===goldEvent).scripts.filter(sc=>/^STR_CAPTAIN_GOLD_EVENTS_[123]$/.test(sc.script));
const chosen=goldSources.find(sc=>{let v=eventScriptVerdict({...sc,eventId:goldEvent},eventTriggerState(s.current()),{mode:'current'});return v.kind!=='blocked'&&!v.unknown.length&&!history.some(x=>x.month===s.current().month&&x.script===sc.script);});
assert(chosen,'no unused eligible gold event script');
const chosenRaw=block(eventBytes,'type',chosen.script);assert.match(chosenRaw,/STR_CAPTAIN_GOLD: true/);
assert(active(human));assert.equal(stock(human),0);
const humanRule=data.researchRules[human];assert(humanRule.needItem&&humanRule.destroyItem);assert(freeResearchTickets(humanRule,s.current()).some(x=>x.id===uk));
deny(lab(human),'already researched human without physical specimen');
assert(attempt({type:'eventResearch',event:goldEvent,script:chosen.script,research:human,assumeOutcome:true},'source-bound event completion, existing original pair'));
const ticket=pendingFreeOutcomes(s.current().pendingFree,s.current()).find(x=>x.id===uk);assert(ticket);assert.equal(s.current().pendingFree.source,human);
deny({type:'freeResearch',source:'STR_GNOME',research:uk,assumeOutcome:true},'wrong pending source');
assert(attempt({type:'freeResearch',source:human,research:uk,assumeOutcome:ticket.conditional},'UK free research'));assert(active(uk));assert(!s.current().pendingFree);
deny({type:'freeResearch',source:human,research:uk,assumeOutcome:true},'duplicate UK reward');
assert(attempt(lab(hyper),'Hyperwave Mysticism ordinary research'));assert(active(hyper));
const afterHyper=state();
const hiddenMissing=data.researchRules[hidden].dependencies.filter(x=>!active(x));
if(!active(hidden))attempt(lab(hidden),'next GDX hidden desires probe');
if(!active('STR_SLAVE_MAGICAL'))attempt(lab('STR_SLAVE_MAGICAL'),'next GDX magical slave probe');
if(!active(hostage))attempt(lab(hostage),'next GDX hostage probe');
const end=state(),added=[...s.current().researched].filter(x=>!base.has(x)).sort(),lost=[...base].filter(x=>!s.current().researched.has(x)).sort();
assert.deepEqual(lost,[]);assert(!end.pending);assert.equal(afterHyper.actions,566);assert.equal(afterHyper.month,22);
const nextIds=['STR_GDX_000','STR_GDX_005','STR_GDX_190_PREQ','STR_GDX_190','STR_SCHOOL_BOOKS','STR_GDX_008','STR_GDX_009',hidden,'STR_SLAVE_MAGICAL',hostage,'STR_GDX_010','STR_DOCTOR_X','STR_GDX_011','STR_SHADOW_DESCENT'];
const nextFrontier=nextIds.map(id=>({id,active:active(id),disabled:s.current().disabled.has(id),stock:stock(data.researchRules[id]?.neededItem??id),missing:[...(data.researchRules[id]?.requires??[]),...(data.researchRules[id]?.dependencies??[])].filter(x=>!active(x)),functionsMissing:(data.researchRules[id]?.requiresBaseFunc??[]).filter(x=>!s.current().baseFunctions.has(x))}));
const compact=w=>({actions:w.actions,research:w.research,month:w.month,difficulty:w.difficulty,pending:w.pending});
const result={schema:'XPZ_B_GDX_HYPERWAVE_CONTINUATION_V1',source:{main:'bde57fb59b63f308b06310fd1b9cc9f1b8b240ab',a:'1dc9fd58a15e691b9927186f50e49bf9040c1984',b:'4da2513cfb68a81a4504f211307bbc8b43c3ef67',artifactId,artifactSha256:expectedDigest,pins,ruleSha256:sha(ruleBytes),eventSha256:sha(eventBytes),priorSha256:'32a340f500f29cdd4ab7174cf327b52b4ae7ca8a05ccd4e4c9524e12c60cc790'},start:compact(start),afterHyper:compact(afterHyper),end:compact(end),added,lost,negative,log,ticket,chosenScript:chosen,rawNewRules,rawGold,chosenRaw,goldAnchor,originalUKPair:route.steps.slice(originalUK-1,originalUK+1),sourceAudit,occupiedGoldScripts:history.filter(x=>x.month===22&&x.script.startsWith('STR_CAPTAIN_GOLD_EVENTS')),nextFrontier,hiddenMissingBeforeProbe:hiddenMissing,suffix:s.exportRoute().steps.slice(561),actualGameCertified:false,fullCampaignReplayed:false,productionChanged:false,limitations:['Conditional events and random free research, not actual gameplay.','Existing previous map duplicate acceptance defect remains unfixed; prior route contains one trophy claim only.','No new facility construction or research duration certification.','Current main not merged into pinned earlier witness; full integration belongs to A.']};
assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start:result.start,afterHyper:result.afterHyper,end:result.end,added,lost,negative,log,ticket,chosenScript:chosen.script,nextFrontier,occupiedGoldScripts:result.occupiedGoldScripts}));
