// followup-92: GDX specimen source continuation.
import {applyAcademyCaptureProposal,captureStep} from './XPZ-B-0001-academy-capture-proposal.mjs';
import {applySettledScoutingProposal} from './XPZ-B-0001-settled-scouting-proposal.mjs';
import {applyWorkshopProposal,projectGoldAnomalyRewards,fundsStep,wellBuildStep,wellCompleteStep,goldManufactureStep} from './XPZ-B-0001-workshop-capacity-proposal.mjs';
import {applyStartingAssetsProposal,startingAssetsStep} from './XPZ-B-0001-starting-assets-proposal.mjs';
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
 const assetPatch=applyStartingAssetsProposal(temp);
 const workshopPatch=applyWorkshopProposal(temp);
 const scoutingPatch=applySettledScoutingProposal(temp);
 const capturePatch=applyAcademyCaptureProposal(temp);
 const imp=p=>import(pathToFileURL(path.join(temp,p)).href);
 const {prepareForwardData,newForwardSession}=await imp('public/research-v2/forward/forward-core.js');
 const {bindOriginSources}=await imp('public/research-v2/forward/registered-routes.js');
 const {loadRuntime}=await imp('public/db-runtime.js');
 const read=p=>JSON.parse(fs.readFileSync(path.join(temp,p)));
 const index='public/data/soldiers-modern-index.json',cat=read('public/data/soldier-source-catalog.json'),routes=read('public/research-v2/forward/registered-routes.json'),missing=new Set();
 globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(p.endsWith('.gz'))return new Response(null,{status:404});if(!/^public\/[a-zA-Z0-9_./-]+$/.test(p)||p.includes('..'))throw Error('unexpected runtime fetch '+p);try{return new Response(fs.existsSync(path.join(temp,p))?fs.readFileSync(path.join(temp,p)):get(p));}catch(e){missing.add(p);return new Response(null,{status:404});}};
 const bound=await bindOriginSources(prepareForwardData(read(index),cat),cat,routes);
 const data={...prepareForwardData(await loadRuntime(index),cat),originRows:bound.originRows};
 const {pendingFreeOutcomes,eventResearchEligibility,eventScriptVerdict,eventTriggerState}=await imp('public/soldiers/modern/event-chronology.js');
 const {mapSpecimenRoutes}=await imp('public/soldiers/modern/specimen-supply.js');




 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-source-frontier-result.json'));assert.equal(sha(b),'b002e586b6daac5ec6be05c967d5226311826d9375f4d163b11f62758f9a76d5');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'6a5060a882024570c98a715cb9b622710223867c7fe8aa4bf48c4f7d762e734d');
 const d=projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data,s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 const checks=[],attempts=[],snap=()=>JSON.stringify(s.current(),(k,v)=>v instanceof Set?[...v].sort():v);
 const check=(id,pass)=>{checks.push({id,pass:!!pass});assert(pass,id);};
 const append=(a,label='append')=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));attempts.push({label,a,ok:true});return r;};
 const deny=(id,a)=>{const before=snap(),n=s.actionCount(),r=s.append(a);check(id,!r.ok&&s.actionCount()===n&&snap()===before);return r.reason;};
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const state=()=>{const w=s.current();return {actions:s.actionCount(),research:w.researched.size,month:w.month,funds:w.funds,difficulty:w.difficulty,glamour:w.items.STR_GLAMOUR??0,items:w.items,active:Object.fromEntries(['STR_CAPTAIN_PRIEST','STR_SECTOID_SOLDIER','STR_SECTOID_MEDIC','STR_ACADEMY_NURSE','STR_GDX_001','STR_GDX_002','STR_GDX_000','STR_GDX_003','STR_HYPERWAVE_MYSTICISM'].map(id=>[id,active(id)])),pending:w.pendingFree?.source??null};};
 const start=state();check('prefix_exact',start.actions===130&&start.research===196&&start.month===7&&start.funds===320000&&start.difficulty===1&&start.active.STR_SECTOID_SOLDIER&&start.items.STR_GOVT_CORPSE===3&&start.items.STR_DATA_DISK_B===2&&!start.pending);
 const medic='STR_SECTOID_MEDIC',nurse='STR_ACADEMY_NURSE',gdx1='STR_GDX_001',gdx2='STR_GDX_002';
 const order=(id,i)=>({type:'eventResearch',event:'STR_GDX_EVENT_ORDERS_'+i,script:'STR_GDX_EVENT_ORDERS_'+i,research:id,assumeOutcome:true});
 const captainDenial=deny('captain_change_blocked',{type:'research',id:'STR_CAPTAIN_UNCLASSED_UP'});
 deny('gdx1_missing_specimens',order(gdx1,1));deny('medic_no_sample',{type:'research',id:medic});deny('nurse_no_sample',{type:'research',id:nurse});
 for(const [id,changes] of Object.entries({wrong_race:{race:'STR_ZOMBIE'},wrong_script:{script:'academyOutpost2'},wrong_deployment:{deployment:'STR_LOC_ACADEMY_OUTPOST_COLD'},no_occurrence:{assumeOccurrence:false},no_extraction:{assumeLiveExtraction:false},no_success:{assumeMissionSuccess:false},no_craft:{assumeCraftAndCrewReady:false},no_jail:{assumeOriginalJailRetained:false},no_slots:{assumeTwoFreeContainmentSlots:false},forged_quantity:{captures:{[medic]:2,[nurse]:1}},extra_item:{captures:{[medic]:1,[nurse]:1,STR_DOCTOR_X:1}},wrong_hash:{sourceHashes:{}},wrong_region:{region:'REGION_ACADEMY_OUTPOST_JUNGLE'}}))deny(id,{...captureStep,...changes});
 append(captureStep,'original mission conditional capture');
 check('both_specimens_received',s.current().items[medic]===1&&s.current().items[nurse]===1&&s.current().funds===start.funds&&s.current().month===start.month);
 deny('duplicate_capture',captureStep);
 const lab=(id,choice)=>{if(active(id))return;append({type:'research',id},'lab');const p=s.current().pendingFree;if(p){const opts=pendingFreeOutcomes(p,s.current());const o=choice?opts.find(x=>x.id===choice):opts[0];assert(o,JSON.stringify({id,choice,opts}));append({type:'freeResearch',source:p.source,research:o.id,assumeOutcome:o.conditional===true},'free');}};
 lab(medic,'STR_ACADEMY_LEGACY');check('medic_consumed',active(medic)&&s.current().items[medic]===0);
 lab(nurse,gdx1);check('nurse_and_first_order',active(nurse)&&s.current().items[nurse]===0&&active(gdx1));
 deny('gdx2_too_early',order(gdx2,2));
 append({type:'advanceMonth',month:8,assumeContinuity:true},'month');deny('gdx2_still_early',order(gdx2,2));
 append({type:'advanceMonth',month:9,assumeContinuity:true},'month');append(order(gdx2,2),'second order event');
 const p2=s.current().pendingFree;const award2=pendingFreeOutcomes(p2,s.current()).find(x=>x.id==='STR_VESSEL_AMBULANCE');assert(award2);append({type:'freeResearch',source:p2.source,research:award2.id,assumeOutcome:award2.conditional===true},'second order free award');lab('STR_GDX_000');
 check('gdx_orders_complete',active(gdx1)&&active(gdx2)&&active('STR_GDX_000')&&!s.current().pendingFree);
 lab('STR_MUTANT_ORIGINS');check('mutant_origins_complete',active('STR_MUTANT_ORIGINS'));
 const end=state(),record=s.exportRoute();check('context_preserved',end.active.STR_CAPTAIN_PRIEST&&end.active.STR_HYPERWAVE_MYSTICISM&&end.difficulty===1&&end.funds===320000&&end.glamour===30&&end.month===9&&!end.pending);
 const frontier=['STR_GDX_003','STR_GDX_004','STR_GDX_005','STR_GDX_006','STR_PIRATEZ_HIERARCHY','STR_SOCIALIZING'].map(id=>({id,active:active(id),unmet:d.researchRules[id]?.dependencies?.filter(x=>!active(x)),needItem:d.researchRules[id]?.needItem,stock:s.current().items[id]??0}));
 console.log(JSON.stringify({schema:'XPZ_B_GDX_SPECIMEN_FRONTIER_V1',start,end,checks,attempts,capturePatch,captainDenial,frontier,record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],scope:'Source-bound conditional original outpost capture; actual mission generation, transport, battle, containment free capacity, score, finances over calendar and other recovery not certified. Nurse random free award and second-order event assumed. No general specimen injection.',actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
