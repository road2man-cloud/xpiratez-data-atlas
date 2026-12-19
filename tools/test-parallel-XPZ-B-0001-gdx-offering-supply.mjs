// B-only offering supply after successful LFS1 continuation.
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
const offering='STR_OFFERING_TO_PURPLE_BLOOM',blessing='STR_MUTANT_BLESSINGS',white='STR_WHITE_DRESS';
let month=0;const history=s.history().map(({step},index)=>{if(step.type==='advanceMonth')month=step.month;return {index,month,step};});
const supply=data.itemSupply[blessing],ev=supply.eventGrants.flatMap(e=>(e.scriptRoutes??[]).map(sc=>({event:e.event,script:sc.script,grants:e.grants,verdict:eventScriptVerdict({...sc,eventId:e.event},eventTriggerState(s.current()),{mode:'current'}),occupied:history.some(x=>x.month===30&&x.step.script===sc.script)})));
const recipes=[...supply.manufacture,...supply.randomManufacture].map(r=>({id:r.id,quantity:r.quantity,count:r.count,requiredItems:r.requiredItems,missingItems:Object.entries(r.requiredItems??{}).filter(([id,n])=>stock(id)<n),missingResearch:r.requires.filter(id=>!active(id)),missingFunctions:r.requiresBaseFunc.filter(f=>!s.current().baseFunctions.has(f))}));

const rawOffer=block(ruleBytes,'name',offering),ruleText=ruleBytes.toString('utf8').replace(/\r\n/g,'\n');
const rawOfferRecipe=ruleText.split(/\n  - name: /).slice(1).filter(x=>x.startsWith(offering+'\n')).map(x=>'  - name: '+x.split(/\n  - (?:type|id): |\n\S/)[0]).find(x=>x.includes('requiredItems:'));
assert.match(rawOfferRecipe,/requiresBaseFunc: \[CULT\]/);assert.match(rawOfferRecipe,/STR_MUTANT_BLESSINGS: 69/);
assert.match(rawOfferRecipe,/producedItems:\s*STR_OFFERING_TO_PURPLE_BLOOM: 1\s*STR_TROPHY_CREDIT_MUTANT_ALLIANCE: 300/);
assert.deepEqual(indexedFixedProduction(data,offering),{[offering]:1,STR_TROPHY_CREDIT_MUTANT_ALLIANCE:300});
const redEvent='STR_RED_WANDERING_MONSTERS',redRaw=block(eventBytes,'name',redEvent);
assert.match(redRaw,/STR_MUTANT_BLESSINGS: 5/);assert.match(redRaw,/STR_MUTANT_COMPLAINT: 3/);
const redScripts=ev.filter(x=>x.event===redEvent).map(x=>x.script);
assert.deepEqual(redScripts,['STR_CAPTAIN_RED_EVENTS_1','STR_CAPTAIN_RED_EVENTS_2','STR_CAPTAIN_RED_EVENTS_3']);
const rawRedScripts=Object.fromEntries(redScripts.map(id=>[id,block(eventBytes,'type',id)]));
assert.match(rawRedScripts[redScripts[0]],/STR_RED_WANDERING_MONSTERS: 100/);
const log=[],negative=[],receipts=[],eventChecks=[],baseResearch=new Set(s.current().researched);
const compact=w=>({actions:w.actions,research:w.research,month:w.month,difficulty:w.difficulty,pending:w.pending});
const snap=()=>({...state(),generatedEvents:{...s.current().generatedEvents},completedMissions:[...(s.current().completedMissions??[])].sort()});
function attempt(step,tag){const before=snap(),r=s.append(step),after=snap();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;}
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const lab=id=>({type:'research',id}),m={type:'manufacture',item:offering,recipe:offering,count:1};
assert(stock(blessing)===6&&stock(offering)===0);assert(active(blessing)&&s.current().baseFunctions.has('CULT'));
deny(m,'offering before 69 blessings');
assert(attempt(lab(white),'white dress prerequisite'));assert(active(white));assert(active('STR_VOID_PALM'));
const lfs2step={type:'eventResearch',event:lfs,script:lfs,research:lfs,assumeOutcome:true};deny(lfs2step,'message 2 before offering');
function occupied(script){let m=0;return s.history().some(({step})=>{if(step.type==='advanceMonth')m=step.month;return m===s.current().month&&step.script===script;});}
const source=data.itemSupply[blessing].eventGrants.find(x=>x.event===redEvent);
let monthsAdvanced=0;
while(stock(blessing)<69&&monthsAdvanced<=4){
 const candidates=[...data.itemSupply[blessing].eventGrants].filter(e=>[redEvent,'STR_DUMBLAZY_BLESSINGS'].includes(e.event)).flatMap(e=>(e.scriptRoutes??[]).map(sc=>({e,sc}))).sort((a,b)=>Number(b.e.event==='STR_DUMBLAZY_BLESSINGS')-Number(a.e.event==='STR_DUMBLAZY_BLESSINGS'));
 for(const {e,sc} of candidates){
  if(stock(blessing)>=69)break;if(occupied(sc.script))continue;
  const verdict=eventScriptVerdict({...sc,eventId:e.event},eventTriggerState(s.current()),{mode:'current'});
  if(verdict.kind==='blocked'||verdict.unknown.length)continue;
  const before=stock(blessing),n=s.actionCount(),month=s.current().month,step={type:'eventItem',event:e.event,script:sc.script,assumeOutcome:true};
  assert(attempt(step,'distinct monthly blessing event'));const rs=s.itemRewards(blessing).filter(r=>r.sourceIndex===n&&r.items?.[blessing]>0);assert.equal(rs.length,1);
  assert(attempt(rs[0].step,'source-bound blessing receipt'));assert.equal(stock(blessing)-before,e.event===redEvent?5:9);
  if(receipts.length===0)deny(rs[0].step,'duplicate blessing receipt');
  receipts.push({month,script:sc.script,event:e.event,index:n,step:rs[0].step,qty:stock(blessing)-before});eventChecks.push({month,script:sc.script,event:e.event,verdict});
 }
 if(stock(blessing)>=69||monthsAdvanced===4)break;
 assert(attempt({type:'advanceMonth',month:s.current().month+1},'next monthly event opportunity'));monthsAdvanced++;
}
assert.equal(new Set(receipts.map(x=>x.month+':'+x.script)).size,receipts.length);
assert.equal(new Set(receipts.map(x=>x.step.receiptKey)).size,receipts.length);
assert(stock(blessing)>=69);
const preOffer=stock(blessing),preCredit=stock('STR_TROPHY_CREDIT_MUTANT_ALLIANCE');
assert(attempt(m,'offering fixed manufacture'));assert.equal(stock(blessing),preOffer-69);assert.equal(stock(offering),1);assert.equal(stock('STR_TROPHY_CREDIT_MUTANT_ALLIANCE'),preCredit+300);
assert(attempt(lab(offering),'offering retained research'));assert(active(offering));assert.equal(stock(offering),1);
const lfs2source=data.eventResearchSources[lfs].find(x=>x.event===lfs).scripts.find(x=>x.script===lfs);
const lfs2verdict=eventScriptVerdict({...lfs2source,eventId:lfs},eventTriggerState(s.current()),{mode:'current'});assert(lfs2verdict.kind!=='blocked'&&!lfs2verdict.unknown.length&&!occupied(lfs));
assert.match(rawEvents[lfs].script,/executionOdds: 54/);assert.match(rawEvents[lfs].script,/firstMonth: 12/);
assert(attempt(lfs2step,'message 2 source event'));assert(active(lfs));
assert(attempt(lab(occ),'ocular research before use'));assert.equal(stock(occ),1);
assert(attempt(lab(car),'aircar retained research'));assert.equal(stock(car),1);
const choiceIndex=s.actionCount();assert(attempt(lab(choice),'knight-oriented exclusive choice'));assert(active('STR_GDX_030'));assert.equal(stock(a35),0);
const a35r=s.itemRewards(a35).filter(x=>x.sourceIndex===choiceIndex&&x.items?.[a35]===1);assert.equal(a35r.length,1);
deny({...a35r[0].step,sourceIndex:choiceIndex-1},'wrong A35 source index');
assert(attempt(a35r[0].step,'source-bound A35 delivery'));assert.equal(stock(a35),1);deny(a35r[0].step,'duplicate A35 delivery');
for(const id of ['STR_GDX_012','STR_GDX_014','STR_GDX_015','STR_GDX_016','STR_GDX_017']){assert(s.current().disabled.has(id));deny(lab(id),'exclusive ending '+id);}
const beforeM=state();assert(Object.entries(inputs).every(([id,n])=>stock(id)>=n));assert(attempt({type:'manufacture',item:a40,recipe,count:1},'A40 fixed manufacture'));assert.equal(stock(a40),1);
const materialAudit=Object.entries(inputs).map(([id,n])=>({id,consumed:n,before:beforeM.items[id]??0,after:stock(id)}));for(const x of materialAudit)assert.equal(x.before-x.after,x.consumed,x.id);
deny({type:'manufacture',item:a40,recipe,count:1},'duplicate manufacture without A35');
assert(attempt(lab(a40),'A40 retained specimen research'));assert.equal(stock(a40),1);
const tickets=pendingFreeOutcomes(s.current().pendingFree,s.current());
const preferred=['STR_GDX_105','STR_GDX_106','STR_GDX_102','STR_GDX_103','STR_GDX_107','STR_GDX_108','STR_GDX_109','STR_GDX_110','STR_HUMANIST_ORIGINS'];
const ticket=preferred.map(id=>tickets.find(t=>t.id===id)).find(Boolean);assert(ticket,JSON.stringify(tickets));
assert(attempt({type:'freeResearch',source:a40,research:ticket.id,assumeOutcome:ticket.conditional},'source-bound A40 knowledge'));assert(active(a40)&&active('STR_GDX_031')&&active(ticket.id));assert.equal(stock(a40),1);
deny({type:'freeResearch',source:a40,research:ticket.id,assumeOutcome:true},'duplicate A40 award');deny(lab('STR_GDX_066'),'remaining knight gate');
const end=state(),added=[...s.current().researched].filter(x=>!baseResearch.has(x)).sort(),lost=[...baseResearch].filter(x=>!s.current().researched.has(x)).sort();assert.deepEqual(lost,[]);assert.equal(end.pending,null);assert.equal(end.difficulty,1);
const disabledAdded=end.disabled.filter(id=>!checkpoint.disabled.includes(id));
const frontier=['STR_GDX_064_PREQ','STR_GDX_064','STR_GDX_066','STR_EMANCIPATION','STR_FOWLER_SWORD','STR_GDX_105','STR_GDX_106','STR_GDX_121','STR_DOCTOR_X_KNIGHT_50','STR_DOCTOR_X_KNIGHT_60'].map(id=>({id,active:active(id),stock:stock(id),disabled:s.current().disabled.has(id),missing:[...(data.researchRules[id]?.requires??[]),...(data.researchRules[id]?.dependencies??[])].filter(x=>!active(x))}));
const keys=s.exportRoute().steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));assert.equal(keys.length,23);assert.equal(keys.length,new Set(keys).size);
const result={schema:'XPZ_B_GDX_OFFERING_A40_CONTINUATION_V1',source:{...partial.source,partialResultSha256:sha(partialBytes)},start:compact(checkpoint),end:compact(end),added,lost,disabledAdded,negative,log,receipts,eventChecks,rawOffer,rawOfferRecipe,rawRedScripts,redRaw,rawEvents,rawResearch,projectedDumbLazy:projection,initialBlessings:6,preOffer,postOffer:stock(blessing),creditDelta:stock('STR_TROPHY_CREDIT_MUTANT_ALLIANCE')-preCredit,monthsAdvanced,lfs2verdict,materialAudit,ticket,frontier,stockBefore:Object.fromEntries([...Object.keys(inputs),a40,car,blessing,offering].map(id=>[id,checkpoint.items[id]??0])),stockAfter:Object.fromEntries([...Object.keys(inputs),a40,car,blessing,offering].map(id=>[id,stock(id)])),mapClaims:{total:keys.length,distinct:new Set(keys).size},suffix:s.exportRoute().steps.slice(checkpoint.actions),actualGameCertified:false,finalAdmission:false,productionChanged:false,limitations:['Conditional independent monthly event draws, not guaranteed or expected elapsed time. No same-month duplicate script used.','Isolated raw-backed DumbLazy source projection if eligible, not production normalization.','Pinned older runtime + A guard and refreshed A route; exact A full state identity not asserted.','Delivery and research/manufacturing duration abstract, no native game. Exclusive GDX013 only in new separate candidate.']};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start:result.start,end:result.end,added,lost,disabledAdded,negative,receipts:receipts.map(({month,script,qty})=>({month,script,qty})),monthsAdvanced,preOffer,postOffer:result.postOffer,creditDelta:result.creditDelta,ticket,materialAudit,frontier,suffix:result.suffix.length,projectedDumbLazy:projection}));
