// B-only Hidden Desires continuation from pinned Hyperwave witness.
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

const hyperReport=getPinned(process.env.XPZ_B_HYPER_RESULT||'XPZ-B-0001-gdx-hyperwave-continuation-result.json','fdfa1100fde79f1e3c0473b11ed27f5e1fa36bbbf5433037c7f3852425573eb5');
assert.equal(hyperReport.end.actions,566);assert.equal(hyperReport.suffix.length,5);
const steps=[...route.steps.slice(0,prior.originalChoiceIndex),...prior.forkNewSteps,...gnome.suffix,...noble.suffix,...prev.suffix,...hyperReport.suffix];
assert.equal(steps.filter(x=>x.mapLootEvidence?.item===target).length,1);
// Restore the missing fixed coproduct from the pinned original before the
// verifier builds its fixed-production cache. No prior recipe use is altered.
const reportId='STR_EXPEDITION_REPORTS',debriefId='STR_EXPEDITION_DEBRIEF';
const debriefRaw=block(ruleBytes,'name',debriefId);
assert.match(debriefRaw,/producedItems:\s*STR_EXPEDITION_REPORTS: 1\s*STR_LOOTBOX_EXPEDITION: 1/);
assert.match(debriefRaw,/requiredItems:\s*STR_EXPEDITION_RESEARCH: 1/);
assert(!steps.some(a=>a.type==='manufacture'&&a.recipe===debriefId));
assert(data.sourceItemIds.has(reportId));
const indexedDebrief=data.itemSupply.STR_LOOTBOX_EXPEDITION.manufacture.find(x=>x.id===debriefId);
assert(indexedDebrief);assert.equal(indexedDebrief.quantity,1);assert.equal(indexedDebrief.cost,0);
assert.deepEqual(indexedDebrief.requiredItems,{STR_EXPEDITION_RESEARCH:1});
assert.deepEqual(indexedDebrief.requires,['STR_EXPEDITIONS']);
assert.deepEqual(indexedDebrief.requiresBaseFunc,[]);
const originalReportSupply=data.itemSupply[reportId]??{};
assert(!(originalReportSupply.manufacture??[]).some(x=>x.id===debriefId));
const debriefProjection={...indexedDebrief,quantity:1};
data.itemSupply[reportId]={...originalReportSupply,exists:true,manufacture:[...(originalReportSupply.manufacture??[]),debriefProjection]};
const s=restoreForwardSession(data,{...route,steps});
const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
const hidden='STR_HIDDEN_DESIRES',sorc='STR_WASTELAND_SORCERESS',superMaid='STR_SLAVE_MAID_SUPER',magic='STR_SLAVE_MAGICAL',hostage='STR_HOSTAGE_LOVER_OF_DR_X';
const state=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pending:s.current().pendingFree??null,active:[...s.current().researched].filter(active).sort(),disabled:[...s.current().disabled].sort(),items:{...s.current().items},functions:[...s.current().baseFunctions].sort()});
const start=state();assert.equal(start.actions,566);assert.equal(start.research,656);assert.equal(start.month,22);assert.equal(start.difficulty,1);assert(active('STR_HYPERWAVE_MYSTICISM'));
const closure=(id,seen=new Set())=>{if(seen.has(id)||active(id))return [];seen.add(id);const r=data.researchRules[id];if(!r)return [{id,missingRule:true}];return [...new Set([...(r.requires??[]),...(r.dependencies??[])])].flatMap(x=>closure(x,seen)).concat([{id,disabled:s.current().disabled.has(id),stock:stock(r.neededItem??id),rule:r}]);};
const targets=closure(hidden),magicSources=Object.entries(data.researchRules).filter(([k,r])=>r.getOneFree?.includes(magic)||Object.values(r.getOneFreeProtected??{}).flat().includes(magic)||r.unlocks?.includes(magic)).map(([k])=>k);
const srcAudit=id=>{let r=data.researchRules[id],sup=data.itemSupply[id];return {id,active:active(id),stock:stock(r?.neededItem??id),rule:r,missing:[...(r?.requires??[]),...(r?.dependencies??[])].filter(x=>!active(x)),tickets:r?freeResearchTickets(r,s.current()).filter(x=>x.id===magic):[],eventSources:(data.eventResearchSources[id]??[]).map(x=>({event:x.event,scripts:x.scripts.map(sc=>({script:sc.script,judgment:eventScriptVerdict({...sc,eventId:x.event},eventTriggerState(s.current()),{mode:'current'})}))})),supply:sup?{buyCost:sup.buyCost,buyRequires:sup.buyRequires,events:sup.eventGrants?.map(x=>({event:x.event,scriptIds:x.scriptIds})),maps:sup.mapLoot?.sourceCount}:null};};
const recipes=(data.itemSupply[magic].manufacture??[]).map(r=>({...r,missingResearch:r.requires.filter(id=>!active(id)),missingItems:Object.entries(r.requiredItems??{}).filter(([id,n])=>stock(id)<n)}));

const blessing='STR_MUTANT_BLESSINGS',ribbon='STR_RIBBON',common='STR_MOST_COMMON_POWER',book='STR_BOOK_OF_SERMONS',sister='STR_SISTER_VICTIM',maid='STR_SLAVE_MAID',outfit='STR_MEIDO_OUTFIT',social='STR_SOCIALIZING',pers='STR_PERSUASION',plot='STR_PLOTTING',exp='STR_EXPEDITION_RESEARCH',box='STR_LOOTBOX_EXPEDITION',catgirl='STR_SMUGGLER_CATGIRL';
const rawNewRules=Object.fromEntries([...new Set([...targets.map(x=>x.id),magic,hostage,social,catgirl])].map(id=>[id,block(ruleBytes,'name',id)]));
const rawEventIds=['STR_RED_WANDERING_MONSTERS','STR_KNOCK_KNOCK_CASTAWAYS','STR_WASTELAND_SORCERESS','STR_GOLD_AT_SEANS_NEW_FACES'];
const rawNewEvents=Object.fromEntries(rawEventIds.map(id=>[id,block(eventBytes,'name',id)]));
assert.match(rawNewEvents.STR_RED_WANDERING_MONSTERS,/STR_MUTANT_BLESSINGS: 5/);
assert.match(rawNewEvents.STR_KNOCK_KNOCK_CASTAWAYS,/everyItemList: \[STR_SISTER_VICTIM, STR_SISTER_VICTIM\]/);
assert.match(rawNewEvents.STR_WASTELAND_SORCERESS,/researchList: \[STR_WASTELAND_SORCERESS\]/);
assert(rawNewEvents.STR_GOLD_AT_SEANS_NEW_FACES.match(/researchList: \[[^\]]+\]/)[0].includes(maid));
assert(rawNewEvents.STR_GOLD_AT_SEANS_NEW_FACES.match(/researchList: \[[^\]]+\]/)[0].includes(catgirl));
assert.match(rawNewRules[catgirl],/getOneFree:[\s\S]*- STR_SLAVE_MAGICAL/);
assert.match(rawNewRules[social],/getOneFree:[\s\S]*- STR_MEIDO_OUTFIT/);
const rawExpBuy=block(ruleBytes,'type',exp),rawDebrief=block(ruleBytes,'name','STR_EXPEDITION_DEBRIEF'),rawOpen=block(ruleBytes,'name','STR_LOOTBOX_EXPEDITION_EX');
assert.match(rawExpBuy,/requiresBuy:\s*- STR_EXPEDITION_RESEARCH_INCOMPLETE/);
assert.match(rawExpBuy,/costBuy: 50000/);assert.match(rawExpBuy,/transferTime: 960/);
assert.match(rawDebrief,/STR_EXPEDITION_RESEARCH: 1/);assert.match(rawDebrief,/STR_LOOTBOX_EXPEDITION: 1/);
assert.match(rawOpen,/STR_LOOTBOX_EXPEDITION: 1/);assert.match(rawOpen,/- \[1, \{STR_MEDALLION: 3, STR_COINS: 3, STR_BOOK_OF_SERMONS: 1\}\]/);
const log=[],negative=[],base=new Set(s.current().researched),eventEvidence=[],rewardTickets=[];
function attempt(step,tag){const before=state(),r=s.append(step),after=state();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;}
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const lab=id=>({type:'research',id});
function occupied(script){let m=0;return s.history().some(({step})=>{if(step.type==='advanceMonth')m=step.month;return m===s.current().month&&['eventResearch','eventItem'].includes(step.type)&&step.script===script;});}
function chooseEvent(event,options){const choices=options.map(sc=>({sc,v:eventScriptVerdict({...sc,eventId:event},eventTriggerState(s.current()),{mode:'current'}),occupied:occupied(sc.script)}));const chosen=choices.find(x=>x.v.kind!=='blocked'&&!x.v.unknown.length&&!x.occupied);assert(chosen,JSON.stringify({event,choices}));const rawScript=block(eventBytes,'type',chosen.sc.script);const alias=rawScript.match(/eventWeights: \*(\w+)/)?.[1];const anchor=alias?eventBytes.toString('utf8').replace(/\r\n/g,'\n').split(/\n  - type: /).slice(1).map(x=>'  - type: '+x.split(/\n  - (?:name|id): |\n\S/)[0]).find(x=>x.includes('eventWeights: &'+alias+'\n')):null;assert(rawScript.includes(event)||anchor?.includes(event));eventEvidence.push({event,script:chosen.sc.script,verdict:chosen.v,rawScript,rawAnchor:anchor??null,priorOccupied:choices.filter(x=>x.occupied).map(x=>x.sc.script)});return chosen.sc.script;}
function itemEvent(id,event){const e=data.itemSupply[id].eventGrants.find(x=>x.event===event);assert(e);const script=chooseEvent(event,e.scriptRoutes),index=s.actionCount(),before=stock(id);assert(attempt({type:'eventItem',event,script,assumeOutcome:true},'source event '+id));const rs=s.itemRewards(id).filter(x=>x.sourceIndex===index&&x.items?.[id]>0);assert.equal(rs.length,1);assert(attempt(rs[0].step,'source receipt '+id));assert(stock(id)>before);deny(rs[0].step,'duplicate receipt '+id);return rs[0];}
function researchEvent(id,event){const e=data.eventResearchSources[id].find(x=>x.event===event);assert(e);const script=chooseEvent(event,e.scripts),index=s.actionCount();assert(attempt({type:'eventResearch',event,script,research:id,assumeOutcome:true},'event research '+id));return index;}
function free(source,id){const tickets=pendingFreeOutcomes(s.current().pendingFree,s.current()),ticket=tickets.find(x=>x.id===id);assert(ticket);assert.equal(s.current().pendingFree.source,source);rewardTickets.push({source,...ticket});assert(attempt({type:'freeResearch',source,research:id,assumeOutcome:ticket.conditional},'source free '+id));assert(active(id));}
deny(lab(hidden),'Hidden Desires before prerequisites');
deny(lab(blessing),'Blessings without specimen');
const br=itemEvent(blessing,'STR_RED_WANDERING_MONSTERS');assert.equal(stock(blessing),5);assert.equal(stock('STR_MUTANT_COMPLAINT')-(start.items.STR_MUTANT_COMPLAINT??0),3);
assert(attempt(lab(blessing),'blessings lab'));assert(attempt(lab(ribbon),'ribbon lab'));assert(attempt(lab(common),'common power lab'));assert(attempt(lab(plot),'plotting lab'));
researchEvent(sorc,sorc);assert(active(sorc));
const sr=itemEvent(sister,'STR_KNOCK_KNOCK_CASTAWAYS');assert.equal(stock(sister),2);assert(attempt(lab(sister),'sister research'));assert(active('STR_SISTER_VICTIM_RECRUITMENT'));
assert(attempt({type:'repeatResearch',id:social,assumeAvailability:true},'socializing repeat'));free(social,outfit);
researchEvent(maid,'STR_GOLD_AT_SEANS_NEW_FACES');assert(active(maid));assert(!s.current().pendingFree);
assert(attempt(lab(superMaid),'super maid lab'));
const expBefore=state();assert(active('STR_EXPEDITIONS'));const randomCoproductAudit=[];
const purchase=route.steps.find(x=>x.type==='purchaseSpecimen'&&x.item===exp);assert(purchase);
let bought=attempt(purchase,'expedition purchase');
if(!bought&&/자금|fund/i.test(log.at(-1).reason??'')){assert(attempt({type:'externalInputs',items:{},functions:[],funds:50000,assumption:true,reason:'User assumption sufficient funds; pinned expedition purchase price only'},'user funding assumption'));bought=attempt(purchase,'expedition purchase with funds');}
if(bought){
 const receipt=route.steps.find(x=>x.type==='manufacture'&&x.recipe==='STR_EXPEDITION_DEBRIEF'&&x.item===box);assert(receipt);
 const reportBefore=stock('STR_EXPEDITION_REPORTS');assert(attempt(receipt,'expedition debrief'));assert.equal(stock('STR_EXPEDITION_REPORTS')-reportBefore,1);assert(stock(box)>0);
 const open=route.steps.find(x=>x.type==='manufacture'&&x.recipe==='STR_LOOTBOX_EXPEDITION_EX'&&x.item===book);assert(open);
 const beforeItems=state().items;assert(attempt(open,'conditional book reward'));
 // Existing random manufacture verifier credits only the selected target.
 // Verify and record every omission; do not manufacture separate receipts or
 // inject the other outputs. This is a conservative supply witness only.
 for(const [id,n] of Object.entries({STR_SCRAP_METAL:1,STR_MEDALLION:3,STR_COINS:3,[book]:1})){const actual=stock(id)-(beforeItems[id]??0);assert(actual>=0&&actual<=n,id);if(id===book)assert.equal(actual,n);randomCoproductAudit.push({id,rawExpected:n,actual,omitted:n-actual});}
 assert(attempt(lab(book),'book lab'));assert(attempt(lab(pers),'persuasion lab'));assert(attempt(lab(hidden),'Hidden Desires lab'));assert(active(hidden));
}
assert(active(catgirl));assert.equal(stock(catgirl),0);deny(lab(magic),'magical specimen absent');
researchEvent(catgirl,'STR_GOLD_AT_SEANS_NEW_FACES');free(catgirl,magic);
deny({type:'freeResearch',source:catgirl,research:magic,assumeOutcome:true},'duplicate free magical research');
deny(lab(hostage),'hostage remains source and GDX gated');
const end=state(),added=[...s.current().researched].filter(x=>!base.has(x)).sort(),lost=[...base].filter(x=>!s.current().researched.has(x)).sort();
assert.deepEqual(lost,[]);assert(!end.pending);assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
const ids=['STR_GDX_190_PREQ','STR_GDX_190','STR_GDX_009',hidden,magic,hostage,'STR_GDX_010','STR_DOCTOR_X','STR_GDX_011'];
const frontier=ids.map(id=>({id,active:active(id),disabled:s.current().disabled.has(id),stock:stock(data.researchRules[id]?.neededItem??id),missing:[...(data.researchRules[id]?.requires??[]),...(data.researchRules[id]?.dependencies??[])].filter(x=>!active(x))}));
const compact=w=>({actions:w.actions,research:w.research,month:w.month,difficulty:w.difficulty,pending:w.pending});
const result={schema:'XPZ_B_GDX_HIDDEN_DESIRES_CONTINUATION_V1',source:{main:'bbc579217dd117fb3a30b9a4c4247d70464b960b',a:'c4336f17ceadb92a2c2464d1887e26abf41df3a4',b:'f70f62a1eee261be13edd4ed8304de4234dd7d20',ledger:38,artifactId,artifactSha256:expectedDigest,pins,ruleSha256:sha(ruleBytes),eventSha256:sha(eventBytes),hyperReportSha256:'fdfa1100fde79f1e3c0473b11ed27f5e1fa36bbbf5433037c7f3852425573eb5'},start:compact(start),end:compact(end),added,lost,negative,log,eventEvidence,rewardTickets,rawNewRules,rawNewEvents,rawExpBuy,rawDebrief,rawOpen,debriefProjection,randomCoproductAudit,frontier,magicSources:magicSources.map(id=>{const a=srcAudit(id);return {id,active:a.active,stock:a.stock,missing:a.missing}}),initialClosure:targets.map(x=>x.id),startStock:Object.fromEntries([blessing,book,sister,maid,outfit,magic,exp,box].map(id=>[id,start.items[id]??0])),endStock:Object.fromEntries([blessing,book,sister,maid,outfit,magic,exp,box,'STR_EXPEDITION_REPORTS'].map(id=>[id,stock(id)])),suffix:s.exportRoute().steps.slice(566),actualGameCertified:false,fullCampaignReplayed:false,productionChanged:false,limitations:['Conditional event rolls and free/random manufacturing awards.','Isolated raw-backed fixed report coproduct projection; random box verifier credits selected item only, other coproducts omitted, no fabricated stock.','Purchase transfer 960h and manufacturing time not simulated.','Previous map receipt issue remains A/C scope; one original trophy claim only.','Full suffix integration, timing and latest main data admission not performed.']};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start:result.start,end:result.end,added,lost,negative,log,eventEvidence:eventEvidence.map(({event,script,verdict})=>({event,script,verdict})),rewardTickets,frontier,randomCoproductAudit,startStock:result.startStock,endStock:result.endStock,suffix:result.suffix.length}));
