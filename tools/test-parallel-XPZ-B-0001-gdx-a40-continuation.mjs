// B-only GDX013 supply continuation on refreshed A Embrace witness.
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
const log=[],negative=[],evidence=[],baseResearch=new Set(s.current().researched);
const compact=w=>({actions:w.actions,research:w.research,month:w.month,difficulty:w.difficulty,pending:w.pending});
function attempt(step,tag){const before=state(),r=s.append(step),after=state();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],beforeActions:before.actions,afterActions:after.actions,month:after.month});return r.ok;}
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const lab=id=>({type:'research',id});
const labsIfReady=id=>{if(active(id))return true;const rows=closure(id);for(const x of rows){if(active(x.id))continue;const r=x.rule;if(!r||x.disabled||r.cost<=0||r.needItem&&stock(r.neededItem??x.id)<1||(r.requiresBaseFunc??[]).some(f=>!s.current().baseFunctions.has(f)))return false;if(!attempt(lab(x.id),'prerequisite lab '+x.id))return false;if(s.current().pendingFree)return false;}return active(id);};
const eventStep=id=>({type:'eventResearch',event:id,script:id,research:id,assumeOutcome:true});
function grant(id){
 const src=data.eventResearchSources[id].find(x=>x.event===id).scripts.find(x=>x.script===id);
 const raw=rawEvents[id];assert(raw.event.includes('researchList: ['+id+']'));assert.match(raw.script,/minDifficulty: 1/);
 assert.match(raw.script,id===lfs1?/firstMonth: 6/:/firstMonth: 12/);
 assert.match(raw.script,id===lfs1?/executionOdds: 66/:/executionOdds: 54/);
 for(const r of src.researchPositive)assert(raw.script.includes(r+': true'),r);
 let m=0;const previous=s.history().map(({step},index)=>({step,index})).filter(({step})=>{if(step.type==='advanceMonth')m=step.month;return m===s.current().month&&step.script===id;});assert.equal(previous.length,0,id);
 const v=eventScriptVerdict({...src,eventId:id},eventTriggerState(s.current()),{mode:'current'});evidence.push({id,source:src,verdict:v,priorSameMonth:previous.length});assert(v.kind!=='blocked'&&!v.unknown.length,JSON.stringify(v));
 assert(attempt(eventStep(id),'source event '+id));assert(active(id));assert(!s.current().pendingFree);
}
deny(lab(choice),'exclusive choice before prerequisites');
deny(lab(a40),'A40 without source and specimen');
deny(eventStep(lfs),'message 2 before prerequisite');
assert(labsIfReady(ling));
grant(lfs1);
assert(labsIfReady(invest));
const extraGates=data.eventResearchSources[lfs][0].scripts[0].researchPositive.filter(id=>!active(id));
const gateFailures=[];
for(const id of extraGates){if(!labsIfReady(id)){gateFailures.push({id,closure:closure(id).map(x=>({id:x.id,stock:x.stock,disabled:x.disabled,rule:x.rule}))});break;}}
let ticket=null,receipt=null,afterChoice=null,materialAudit=null;
if(!gateFailures.length){
 grant(lfs);
 assert(attempt(lab(occ),'ocular research before material consumption'));assert.equal(stock(occ),1);
 assert(attempt(lab(car),'aircar research while retained'));assert.equal(stock(car),1);
 const choiceIndex=s.actionCount();assert(attempt(lab(choice),'knight-oriented exclusive branch'));
 assert(active('STR_GDX_030'));assert(!s.current().pendingFree);assert.equal(stock(a35),0);
 const r=s.itemRewards(a35).filter(x=>x.sourceIndex===choiceIndex&&x.items?.[a35]===1);assert.equal(r.length,1);receipt=r[0].step;
 deny({...receipt,sourceIndex:choiceIndex-1},'incorrect spawned item source index');
 assert(attempt(receipt,'GDX013 source-bound A35 delivery'));assert.equal(stock(a35),1);deny(receipt,'duplicate A35 receipt');
 for(const id of ['STR_GDX_012','STR_GDX_014','STR_GDX_015','STR_GDX_016','STR_GDX_017']){assert(s.current().disabled.has(id));deny(lab(id),'mutually exclusive ending '+id);}
 afterChoice=state();const before=state();assert(Object.entries(inputs).every(([id,n])=>stock(id)>=n));
 assert(attempt({type:'manufacture',item:a40,recipe,count:1},'A40 fixed manufacture'));assert.equal(stock(a40),1);
 materialAudit=Object.entries(inputs).map(([id,n])=>({id,consumed:n,before:before.items[id]??0,after:stock(id)}));for(const x of materialAudit)assert.equal(x.before-x.after,x.consumed,x.id);
 deny({type:'manufacture',item:a40,recipe,count:1},'second A40 without A35');
 assert(attempt(lab(a40),'research retained A40 specimen'));assert(active(a40));assert(active('STR_GDX_031'));assert.equal(stock(a40),1);
 const tickets=pendingFreeOutcomes(s.current().pendingFree,s.current());
 const preferred=['STR_GDX_105','STR_GDX_106','STR_GDX_102','STR_GDX_103','STR_GDX_107','STR_GDX_108','STR_GDX_109','STR_GDX_110','STR_HUMANIST_ORIGINS'];
 ticket=preferred.map(id=>tickets.find(t=>t.id===id)).find(Boolean);assert(ticket,JSON.stringify(tickets));
 assert(attempt({type:'freeResearch',source:a40,research:ticket.id,assumeOutcome:ticket.conditional},'source-bound A40 knowledge'));
 assert(active(ticket.id));assert.equal(stock(a40),1);deny({type:'freeResearch',source:a40,research:ticket.id,assumeOutcome:true},'duplicate A40 award');
 deny(lab('STR_GDX_066'),'knight choice remaining gates');
}
const end=state(),added=[...s.current().researched].filter(x=>!baseResearch.has(x)).sort(),lost=[...baseResearch].filter(x=>!s.current().researched.has(x)).sort();
assert.deepEqual(lost,[]);assert.equal(end.pending,null);assert.equal(end.month,30);assert.equal(end.difficulty,1);
const disabledAdded=end.disabled.filter(id=>!start.disabled.includes(id));
const frontierIds=['STR_GDX_064_PREQ','STR_GDX_064','STR_GDX_066','STR_EMANCIPATION','STR_FOWLER_SWORD','STR_DOCTOR_X_KNIGHT_50','STR_DOCTOR_X_KNIGHT_60','STR_GDX_105','STR_GDX_106','STR_GDX_121','STR_GDX_LAB_BLUEPRINT'];
const frontier=frontierIds.map(id=>({id,active:active(id),stock:stock(id),disabled:s.current().disabled.has(id),missing:[...(data.researchRules[id]?.requires??[]),...(data.researchRules[id]?.dependencies??[])].filter(x=>!active(x)),functionsMissing:(data.researchRules[id]?.requiresBaseFunc??[]).filter(f=>!s.current().baseFunctions.has(f))}));
const keys=s.exportRoute().steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));assert.equal(keys.length,23);assert.equal(keys.length,new Set(keys).size);
const result={schema:'XPZ_B_GDX_A40_CONTINUATION_V1',source:{main:'ca2da38ff560d51e9ad98fd565507e7ab794997e',b:'b38c39ab49035ae66623efa5f5e01a849de9d205',aCommit:'8c38aa9c0571da59253aca2ce52e34d6242fef06',ledger:44,artifactId,artifactSha256:expectedDigest,previousDuelReportSha256:sha(oldBytes),pins,aGuard:'229444f907104e9767b6c16a2f77a59d1f44e639',aStateKey:witness.embraceExtended.stateKey,ruleSha256:sha(ruleBytes),eventSha256:sha(eventBytes)},base:compact(base),start:compact(start),end:compact(end),added,lost,disabledAdded,negative,log,evidence,extraGates,gateFailures,rawResearch,rawEvents,receipt,ticket,materialAudit,afterChoice:afterChoice?compact(afterChoice):null,frontier,stockBefore:Object.fromEntries([...Object.keys(inputs),a40,car].map(id=>[id,start.items[id]??0])),stockAfter:Object.fromEntries([...Object.keys(inputs),a40,car].map(id=>[id,stock(id)])),mapClaims:{total:keys.length,distinct:new Set(keys).size},suffix:s.exportRoute().steps.slice(start.actions),actualGameCertified:false,productionChanged:false,finalAdmission:false,limitations:['Pinned older local runtime and A guard, not exact full latest A CI state identity. Prior duel suffix re-applied only as prerequisite, not counted as new work.','A refreshed candidate recovered six earlier losses; remaining branch losses not evaluated here.','Event outcomes, delivery, research and manufacturing time abstract; not native gameplay.','Selected GDX013 only for new candidate, preserves pre-choice and other branches.']};
assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({base:result.base,start:result.start,end:result.end,added,lost,disabledAdded,negative,log,evidence:evidence.map(x=>({id:x.id,verdict:x.verdict})),extraGates,gateFailures,ticket,materialAudit,frontier,stockBefore:result.stockBefore,stockAfter:result.stockAfter,suffix:result.suffix.length}));
