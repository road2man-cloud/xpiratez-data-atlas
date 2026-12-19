// followup-85: source-pinned tactics/peasant militia/ANUS continuation and electronics frontier.
import {applyStartingWellProposal,step as wellStep} from './XPZ-B-0001-starting-well-proposal.mjs';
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
 const wellPatch=applyStartingWellProposal(temp);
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
 const {mapSpecimenRoutes}=await imp('public/soldiers/modern/specimen-supply.js');
 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-starting-well-continuation-result.json'));
 assert.equal(sha(b),'94608484a1ad8651e235127a3e15e5cb14efb6857c2113f1cfe60239b21ebf64');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'9dc73192959e841c231712933c77bf3ad64808899577179c75994365c62f096d');
 const d=projectEarlyTrophy(data).data,s=newForwardSession(d,{contextual:true});
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const rawPins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Events.rul':'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6'};
 const raw=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h,f);assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===h));return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 const block=(f,tag,id)=>{const t=raw[f],k='\n  - '+tag+': '+id+'\n',i=t.indexOf(k);assert(i>=0,id);return t.slice(i+1).split(/\n  - (?:name|type|id): |\n\S/)[0];};
 const R='Piratez.rul',E='Piratez_Events.rul',target='STR_HYPERWAVE_MYSTICISM';
 const expected={
 STR_BOW_H:{cost:3,dependencies:['STR_JACKSTOWN_SCOUTING']},
 STR_BOWS_SUMMARY:{cost:4,dependencies:['STR_SURVIVAL','STR_BOW_H']},
 STR_PRIMITIVE_WEAPONS:{cost:15,dependencies:['STR_BOWS_SUMMARY','STR_MELEE_SUMMARY']},
 STR_TACTICS:{cost:15,dependencies:['STR_SCHOOLING_1','STR_CONTACT_GENERAL_SUPPLIES','STR_PRIMITIVE_WEAPONS','STR_FIREARMS_SUMMARY']},
 STR_PEASANT_MILITIA:{cost:15,dependencies:['STR_RECRUIT_PEASANTS','STR_TACTICS','STR_FARMING','STR_SMITHING']},
 STR_ANUS:{cost:6,dependencies:['STR_PEASANT_MILITIA']}
 };
 for(const [id,e] of Object.entries(expected)){const r=block(R,'name',id);assert.match(r,new RegExp('cost: '+e.cost+'\\n'));const deps=r.match(/\n    dependencies:\n((?:      - [^\n]+\n?)+)/)[1].trim().split(/\n/).map(x=>x.trim().slice(2));assert.deepEqual(deps,e.dependencies);assert.equal(d.researchRules[id].cost,e.cost);assert.deepEqual(d.researchRules[id].dependencies,e.dependencies);}
 assert.match(block(R,'name','STR_CONTACT_GENERAL_SUPPLIES'),/unlocks:\s+- STR_FIRST_AID_KIT\s+- STR_SMGS_SUMMARY/);
 assert.match(block(R,'name','STR_SMGS_SUMMARY'),/unlocks:\s+- STR_FIREARMS_SUMMARY/);
 assert(d.researchRules.STR_CONTACT_GENERAL_SUPPLIES.unlocks.includes('STR_SMGS_SUMMARY')&&d.researchRules.STR_SMGS_SUMMARY.unlocks.includes('STR_FIREARMS_SUMMARY'));
 const checks=[],test=(id,pass,details={})=>{checks.push({id,pass:!!pass,...details});assert(pass,id+': '+JSON.stringify(details));};
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 const state=()=>{const w=s.current();return {actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty,funds:w.funds,score:w.score??null,glamour:w.items.STR_GLAMOUR??0,functions:[...w.baseFunctions],met:d.researchRules[target].dependencies.filter(active),unmet:d.researchRules[target].dependencies.filter(x=>!active(x)),cloak:active('STR_CLOAKING_DEVICE'),embrace:active('STR_EMBRACE_THE_POWER'),pending:w.pendingFree?.source??null};};
 const snap=()=>JSON.stringify({actions:s.actionCount(),world:s.current()},(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v);
 const deny=(id,a)=>{const before=snap(),r=s.append(a);test(id,!r.ok&&snap()===before,{reason:r.reason??null});};
 const append=a=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));return r;};
 for(const a of prior.steps)append(a);
 const start=state();test('exact_67_prefix',start.actions===67&&start.research===112&&start.met.length===3&&start.functions.includes('SHOP'));
 deny('tactics_before_primitive',{type:'research',id:'STR_TACTICS'});
 deny('anus_before_militia',{type:'research',id:'STR_ANUS'});
 deny('militia_before_tactics',{type:'research',id:'STR_PEASANT_MILITIA'});
 const lab=id=>{if(active(id))return;append({type:'research',id});const w=s.current();if(w.pendingFree){const o=pendingFreeOutcomes(w.pendingFree,w)[0];assert(o);append({type:'freeResearch',source:w.pendingFree.source,research:o.id,assumeOutcome:o.conditional===true});}};
 for(const id of ['STR_BOW_H','STR_BOWS_SUMMARY','STR_PRIMITIVE_WEAPONS'])lab(id);
 test('primitive_gate_met',active('STR_PRIMITIVE_WEAPONS'));
 const smgsOther=d.researchRules.STR_SMGS_SUMMARY.dependencies.filter(x=>x!=='STR_CONTACT_GENERAL_SUPPLIES'&&!active(x));
 lab('STR_SMGS_SUMMARY');
 test('explicit_unlock_not_universal_or',active('STR_SMGS_SUMMARY')&&smgsOther.length>0&&smgsOther.every(x=>!active(x)),{otherUnmet:smgsOther});
 test('firearms_auto_unlocked',active('STR_FIREARMS_SUMMARY')&&!active('STR_PISTOLS_SUMMARY')&&!active('STR_RIFLES_SUMMARY'));
 for(const id of ['STR_TACTICS','STR_PEASANT_MILITIA','STR_ANUS'])lab(id);
 test('anus_gate_met',active('STR_ANUS'));
 deny('hyperwave_other_gates_still_required',{type:'research',id:target});
 const end=state(),record=s.exportRoute();test('preserve_original_context',end.met.length===4&&end.unmet.length===2&&end.cloak&&end.embrace&&end.month===5&&end.difficulty===1&&end.score===null&&end.funds===0&&end.glamour===15&&!end.pending);
 const remaining=['STR_ACADEMY_CORPSE','STR_STUN_BATON','STR_GOVT_CORPSE','STR_PADD','STR_LOKNAR_SCRIPTURES','STR_MENACING_HULL'];
 const frontier=remaining.map(id=>{const r=d.researchRules[id],sup=d.itemSupply?.[id],events=((d.eventResearchSources||d.researchEventSources)?.[id]??[]).map(e=>({event:e.event,scripts:e.scripts.map(x=>({script:x.script,verdict:eventScriptVerdict({...x,eventId:e.event},eventTriggerState(s.current()),{mode:'current'})}))}));const allRoutes=mapSpecimenRoutes(d,id,1,s.current().month);const routes=allRoutes.filter(x=>x.researchPositive.every(active)&&!x.researchNegative.some(active));const freeSources=Object.entries(d.researchRules).filter(([k,q])=>q.getOneFree?.includes(id)&&active(k)).map(([k])=>({id:k,needItem:d.researchRules[k].needItem,stock:s.current().items[d.researchRules[k].neededItem]??0,disabled:s.current().disabled.has(k)}));return {id,cost:r?.cost,stock:s.current().items[id]??0,sourceCount:sup?.mapLoot?.sourceCount??0,buyCost:sup?.buyCost??null,routeCount:allRoutes.length,readyRoutes:routes.slice(0,2),events:events.filter(e=>e.scripts.some(x=>x.verdict.kind!=='blocked')).slice(0,3),freeSources};});
 console.log(JSON.stringify({schema:'XPZ_B_ANUS_GATE_CONTINUATION_V1',A,main,rawPins,start,end,checks,frontier,record,suffix:record.steps.slice(67),routeSha256:sha(JSON.stringify(record)),missing:[...missing],scope:'Conditional logical continuation; explicit original unlock links, no generic resources or score injection; previous RNG and retained starting base assumptions inherited. Native calendar/game certification not performed.',actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
