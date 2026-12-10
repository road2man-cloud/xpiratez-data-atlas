// followup-82: verify source-backed research awards and independent hyperwave prerequisite progress.
import {projectEarlyTrophy,trophyId,deployment,script,race} from './XPZ-B-0001-early-trophy-source-proposal.mjs';
import {applyNewspaperProposal} from './XPZ-B-0001-newspaper-zero-cost-proposal.mjs';
import {applyCombinedProposal} from './XPZ-B-0001-combined-fix-proposal.mjs';
import {applyDuelProposal} from './XPZ-B-0001-duel-fixed-map-proposal.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const A='20e2eef844bfe93fde567cc867d083821c22bccd', main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03', seedPath='public/soldiers/modern/precomputed-research-seeds-v10.js', seedBlob='2d818c0f7d36705b81a7cfa59361513e5868d8fd';
const root=process.cwd(),git=(...args)=>execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),...args],{maxBuffer:100*1024*1024});
const sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const seed=git('show',main+':'+seedPath);assert.equal(blob(seed),seedBlob);
const pack=JSON.parse(seed.toString().split('export const RESEARCH_SEED_PACK=')[1].trim().replace(/;$/,''));
assert.equal(pack.schema,'ATLAS_CANONICAL_RESEARCH_SEEDS_V10');assert.equal(pack.sourceVersion,'v.o2');
const pins={},get=p=>{const b=git('show',A+':'+p);const h=git('rev-parse',A+':'+p).toString().trim();assert.equal(blob(b),h,p);pins[p]=h;return b;};
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'xpz-b-a-residence-seed-frontier-'));
try{
 const zip=path.join(temp,'a.tar'),paths=['package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward','public/soldiers/modern'];
 git('archive','--format=tar','--output='+zip,A,...paths);execFileSync('tar.exe',['-xf','a.tar'],{cwd:temp});fs.unlinkSync(zip);
 for(const line of git('ls-tree','-r',A,...paths).toString().trim().split('\n')){const m=line.match(/^\d+ blob ([a-f0-9]+)\t(.+)$/);assert(m,line);const p=path.join(temp,m[2]);let b=fs.readFileSync(p);if(blob(b)!==m[1]){b=get(m[2]);fs.writeFileSync(p,b);}assert.equal(blob(b),m[1],m[2]);pins[m[2]]=m[1];}
 const visited=new Set();
 function deps(p){if(visited.has(p))return;visited.add(p);const dst=path.join(temp,p);if(!fs.existsSync(dst)){fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,get(p));}for(const m of fs.readFileSync(dst,'utf8').matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)){const q=path.posix.normalize(path.posix.join(path.posix.dirname(p),m[1].split('?')[0]));if(/\.(?:m?js)$/.test(q))deps(q);}}
 for(const p of ['public/research-v2/forward/forward-core.js','public/soldiers/modern/specimen-supply.js','public/db-runtime.js'])deps(p);
 const patchChanges=applyCombinedProposal(temp,git('cat-file','blob','ddb120b0c7def5a639116e9c085799013ae7a819'),git('cat-file','blob','09d50354f298399314a1948975908f3ba3ba3820'));const duelPatch=applyDuelProposal(temp);
 const newspaperPatch=applyNewspaperProposal(temp);
 const imp=p=>import(pathToFileURL(path.join(temp,p)).href);
 const {prepareForwardData,newForwardSession}=await imp('public/research-v2/forward/forward-core.js');
 const {bindOriginSources}=await imp('public/research-v2/forward/registered-routes.js');
 const {loadRuntime}=await imp('public/db-runtime.js');
 const read=p=>JSON.parse(fs.readFileSync(path.join(temp,p)));
 const index='public/data/soldiers-modern-index.json',cat=read('public/data/soldier-source-catalog.json'),routes=read('public/research-v2/forward/registered-routes.json'),missing=new Set();
 globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(p.endsWith('.gz'))return new Response(null,{status:404});if(!/^public\/[a-zA-Z0-9_./-]+$/.test(p)||p.includes('..'))throw Error('unexpected runtime fetch '+p);try{return new Response(fs.existsSync(path.join(temp,p))?fs.readFileSync(path.join(temp,p)):get(p));}catch(e){missing.add(p);return new Response(null,{status:404});}};
 const bound=await bindOriginSources(prepareForwardData(read(index),cat),cat,routes);
 const data={...prepareForwardData(await loadRuntime(index),cat),originRows:bound.originRows};
 const {pendingFreeOutcomes,eventScriptVerdict,eventTriggerState}=await imp('public/soldiers/modern/event-chronology.js');
 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-cloak-coproduct-result.json'));
 assert.equal(sha(b),'0fd0e0f96123874071d6b4a6e33067aafc4dd92261c2bc0286aa6b1965d2104e');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'356793e2507843ae0f2fc23c0b23e0edd3cb3264efc8d709fae31deb7c444378');
 const d=projectEarlyTrophy(data).data,s=newForwardSession(d,{contextual:true});
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',rawPins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Events.rul':'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6'};
 const raw=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h,f);assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===h));return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 const block=(f,tag,id)=>{const t=raw[f],k='\n  - '+tag+': '+id+'\n',i=t.indexOf(k);assert(i>=0,id);return t.slice(i+1).split(/\n  - (?:name|type|id): |\n\S/)[0];};
 const E='Piratez_Events.rul',R='Piratez.rul',eid='STR_GOLD_AT_SEANS_NEW_FACES',sid='STR_CAPTAIN_GOLD_EVENTS_1',target='STR_HYPERWAVE_MYSTICISM';
 const event=block(E,'name',eid),script=block(E,'type',sid);
 assert.match(script,/STR_GOLD_AT_SEANS_NEW_FACES: 150/);assert.match(script,/researchTriggers:\s+STR_CAPTAIN_GOLD: true\s+executionOdds: 15/);
 const eventList=event.match(/researchList: \[([^\n]+)\]/)[1].split(',').map(x=>x.trim());
 const plan=[['STR_HUMAN_MASTER','STR_UK','STR_PSI_LAB_PREQ'],['STR_SMUGGLER_ENGINEER','STR_SECTOWEED','STR_ENGINEER_PLUS_PREQ']];
 for(const [id,free,unlock] of plan){assert(eventList.includes(id));const r=block(R,'name',id);assert(r.includes('\n      - '+unlock+'\n'));assert(r.includes('\n      - '+free+'\n'));assert(d.researchRules[id].getOneFree.includes(free));assert(d.researchRules[id].unlocks.includes(unlock));}
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 const summarize=()=>{const w=s.current(),deps=d.researchRules[target].dependencies;return {actions:s.actionCount(),month:w.month,difficulty:w.difficulty,research:w.researched.size,funds:w.funds,score:w.score??null,glamour:w.items.STR_GLAMOUR??0,pending:w.pendingFree?.source??null,met:deps.filter(active),unmet:deps.filter(x=>!active(x)),cloak:active('STR_CLOAKING_DEVICE')};};
 const checks=[],test=(id,pass,details={})=>{checks.push({id,pass:!!pass,...details});assert(pass,id+': '+JSON.stringify(details));};
 const snap=()=>JSON.stringify({actions:s.actionCount(),world:s.current()},(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v);
 const deny=(name,a)=>{const before=snap(),r=s.append(a);test(name,!r.ok&&snap()===before,{reason:r.reason??null});};
 const append=a=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));return r;};
 for(const a of prior.steps)append(a);
 const start=summarize();test('exact_saved_prefix',start.actions===33&&start.research===63&&start.cloak&&start.glamour===5&&start.met.length===0);
 deny('hyperwave_before_gates',{type:'research',id:target});
 const verdicts=[],awards=[];
 for(const [id,free,unlock] of plan){
   const source=(d.eventResearchSources||d.researchEventSources)[id].find(e=>e.event===eid),sc=source.scripts.find(x=>x.script===sid);
   const verdict=eventScriptVerdict({...sc,eventId:eid},eventTriggerState(s.current()),{mode:'current'});assert(verdict.kind!=='blocked');verdicts.push({id,verdict});
   deny('no_sample_'+id,{type:'research',id});
   append({type:'eventResearch',event:eid,script:sid,research:id,assumeOutcome:true});
   const w=s.current(),options=pendingFreeOutcomes(w.pendingFree,w),choice=options.find(x=>x.id===free);assert(choice);
   append({type:'freeResearch',source:id,research:free,assumeOutcome:choice.conditional===true});
   test('award_'+free,active(id)&&active(free)&&active(unlock)&&(s.current().items[id]??0)===0&&!s.current().pendingFree,{choice});
   awards.push({id,free,unlock,choice});
 }
 const lab=id=>{if(active(id))return;append({type:'research',id});const w=s.current();if(w.pendingFree){const o=pendingFreeOutcomes(w.pendingFree,w)[0];assert(o);append({type:'freeResearch',source:w.pendingFree.source,research:o.id,assumeOutcome:o.conditional===true});}};
 for(const id of ['STR_MUTANT_ABILITIES','STR_PSI_LAB','STR_SOULSENSE','STR_QUESTION_OF_DRILL','STR_EMBRACE_THE_POWER','STR_RECRUIT_PEASANTS','STR_HARDWARE_SHOPPING','STR_SMITHING','STR_SCHOOLING_1','STR_CAMOUFLAGE'])lab(id);
 test('soul_gate_met',active('STR_SOULSENSE'));
 test('engineer_gate_met',active('STR_ENGINEER_PLUS_PREQ'));
 test('schooling_gate_met',active('STR_SCHOOLING_1'));
 const beforeRewards=summarize(),receipts=s.itemRewards().filter(x=>x.sourceType==='event'&&x.source===eid);
 for(const receipt of receipts){assert.equal(receipt.items.STR_GLAMOUR,5);append(receipt.step);deny('duplicate_'+receipt.receiptKey,receipt.step);}
 const end=summarize();test('three_direct_gates',end.met.length===3&&['STR_SOULSENSE','STR_UK','STR_SECTOWEED'].every(x=>end.met.includes(x)));
 test('original_state_preserved',end.cloak&&end.month===5&&end.difficulty===1&&end.score===null&&end.funds===0&&!end.pending);
 test('glamour_receipts',end.glamour===15&&receipts.length===2);
 const exported=s.exportRoute();
 console.log(JSON.stringify({schema:'XPZ_B_HYPERWAVE_GATE_CONTINUATION_V1',A,main,rawPins,start,beforeRewards,end,checks,verdicts,awards,receipts,record:exported,suffix:exported.steps.slice(33),routeSha256:sha(JSON.stringify(exported)),missing:[...missing],scope:'Conditional event research and lab eligibility; repeated distinct research event occurrences, no arbitrary stock or score; RNG, event occurrence/calendar, native reachability not certified.',actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
