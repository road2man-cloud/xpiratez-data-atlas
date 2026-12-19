// followup-78: source-bound newspaper recovery and first lab completion from the exact difficulty-1 prefix.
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
 const {mapSpecimenRoutes}=await imp('public/soldiers/modern/specimen-supply.js');
 const id='STR_NEWSPAPER', first='STR_NEWSPAPER_001';
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const bytes=fs.readFileSync(path.join(rawRoot,'Piratez_Factions.rul')),rawHash=sha(bytes);
 assert.equal(rawHash,'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95');
 assert(data.meta.source.rules.some(x=>x.file==='Piratez_Factions.rul'&&x.sha256===rawHash));
 const raw=bytes.toString('utf8').replace(/\r\n/g,'\n');
 function block(id){const key='\n  - type: '+id+'\n',i=raw.indexOf(key);assert(i>=0,id);return raw.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0];}
 const deploy=block('STR_ATTACK_BANDIT_RAID'),mission=block('STR_MUTANT_POGROM_DISTRESS_NO_PENALTY'),script=block('recurringTerrorNoPenalty1');
 const rows=deploy.split(/\n      - alienRank: /).slice(1),row=rows[3];assert(row);
 assert.match(row,/^1\n\s+lowQty: 1\n\s+highQty: 1\n\s+dQty: 0/);
 const sets=row.split(/\n          -\s*\n/).slice(1);
 assert.equal(sets.length,5);assert(sets.every(x=>(x.match(/^\s+- STR_NEWSPAPER\s*$/gm)||[]).length===1));
 assert.match(mission,/raceWeights:\s+0:[\s\S]*?\n      3:\s+STR_BANDIT: 35[\s\S]*?\n      8:/);
 assert.equal((mission.match(/- ufo: STR_VESSEL_PROBE_DISTRESS/g)||[]).length,2);
 assert.match(script,/missionWeights:\s+0:\s+STR_MUTANT_POGROM_DISTRESS_NO_PENALTY: 100/);
 assert.match(script,/executionOdds: 15/);assert.match(script,/firstMonth: 1/);
 assert(!/researchTriggers:|itemTriggers:|minDifficulty:|maxDifficulty:/.test(script));
 const prefix=pack.rows.STR_ETHEREAL_TRAVEL.steps.slice(0,7);
 assert.equal(sha(JSON.stringify(prefix)),'79499e22d3c1a59adcb3e71c91ffc833308d9724be83bcb29c6b8b8bacc0415e');
 const s=newForwardSession(data,{contextual:true}),checks=[],test=(id,pass,details={})=>{checks.push({id,pass:!!pass,...details});assert(pass,id+': '+JSON.stringify(details));};
 const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),state=()=>{const w=s.current();return {actions:s.actionCount(),month:w.month,difficulty:w.difficulty,research:w.researched.size,stock:w.items[id]??0,sourceDone:active(w,id),rewardDone:active(w,first),pending:w.pendingFree?.source??null,funds:w.funds};};
 const snap=()=>JSON.stringify({actions:s.actionCount(),world:s.current()},(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v);
 const deny=(name,a)=>{const before=snap(),r=s.append(a);test(name,!r.ok&&snap()===before,{reason:r.reason??null});};
 for(const a of prefix){const r=s.append(a);assert(r.ok,r.reason);}
 const start=state();test('exact_prefix',start.actions===7&&start.month===5&&start.difficulty===1&&start.research===19&&start.stock===0);
 const availableRoutes=mapSpecimenRoutes(data,id,1,start.month);
 const route=availableRoutes.find(x=>x.evidence.deployment==='STR_ATTACK_BANDIT_RAID'&&x.evidence.deploymentRow===4&&x.evidence.script==='recurringTerrorNoPenalty1'&&x.evidence.race==='STR_BANDIT'&&x.evidence.wave===2&&x.evidence.month===5);
 test('indexed_source',!!route&&['researchPositive','researchNegative','itemPositive','itemNegative'].every(k=>route[k].length===0));
 const claim={type:'externalInputs',items:{[id]:1},functions:[],funds:0,assumption:true,reason:'Indexed deployment equipment recovery; mission generation/victory/recovery conditional',mapLootEvidence:route.evidence};
 deny('wrong_month',{...claim,mapLootEvidence:{...claim.mapLootEvidence,month:4}});
 deny('wrong_row',{...claim,mapLootEvidence:{...claim.mapLootEvidence,deploymentRow:3}});
 deny('wrong_race',{...claim,mapLootEvidence:{...claim.mapLootEvidence,race:'STR_SPARTANS'}});
 deny('extra_quantity',{...claim,items:{[id]:2}});
 deny('mixed_funds',{...claim,funds:1});
 deny('unheld_sample',{type:'research',id});
 const receipt=s.append(claim),afterReceipt=state();
 test('source_bound_receipt',receipt.ok&&afterReceipt.stock===1&&afterReceipt.actions===8,{reason:receipt.reason??null});
 // A recurring mission route is not a unique mission-instance entitlement. Record current behavior without claiming repeated loot or imposing a false once-per-campaign restriction.
 const beforeDuplicate=snap(),duplicate=s.append(claim),duplicateObservation={accepted:duplicate.ok,reason:duplicate.reason??null};if(duplicate.ok)s.undo();test('duplicate_probe_rolled_back',snap()===beforeDuplicate,duplicateObservation);
 const lab=s.append({type:'research',id}),afterLab=state();
 test('first_lab_consumes_sample',lab.ok&&afterLab.stock===0&&afterLab.pending===id&&!afterLab.sourceDone,{reason:lab.reason??null});
 const selected={type:'freeResearch',source:id,research:first,assumeOutcome:true};
 const reward=s.append(selected),end=state();
 test('free_reward_then_core_completed',reward.ok&&end.sourceDone&&end.rewardDone&&end.stock===0&&!end.pending&&end.actions===10&&end.difficulty===1&&end.month===5,{reason:reward.reason??null});
 const record=s.exportRoute(),suffix=record.steps.slice(7);
 const trophyIds=['STR_TROPHY_GAMBLER','STR_TROPHY_TARGET_150_JACK','STR_TROPHY_TARGET_200_JACK','STR_TROPHY_TARGET_50_MUTANT_ALLIANCE','STR_TROPHY_TARGET_75_MUTANT_ALLIANCE'];
 const trophyFrontier=trophyIds.map(t=>{const supply=data.itemSupply?.[t];return {id:t,rule:data.researchRules[t],supply:supply?{exists:supply.exists,buyCost:supply.buyCost,researchGrants:supply.researchGrants??[],eventGrants:supply.eventGrants??[],manufacture:supply.manufacture??[],randomManufacture:supply.randomManufacture??[],mapRoutes:mapSpecimenRoutes(data,t,1,end.month)}:null};});
 const result={schema:'XPZ_B_NEWSPAPER_SOURCE_BOUND_REPLAY_V1',A,main,seedBlob,rawHash,rawChecks:{deploymentRow:4,rank:1,qty:1,itemSets:5,raceWeightAtMonth5:35,missionScriptExecutionOdds:15},prefixHash:sha(JSON.stringify(prefix)),start,afterReceipt,afterLab,end,checks,record,suffix,routeSha256:sha(JSON.stringify(record)),trophyFrontier,rankRules:Object.fromEntries(['STR_CAPTAINS_RANK_03','STR_CAPTAINS_RANK_04','STR_CLOAKING_DEVICE'].map(id=>[id,data.researchRules[id]])),missing:[...missing],actualGameCertified:false,productionChanged:false};
 console.log(JSON.stringify(result));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
