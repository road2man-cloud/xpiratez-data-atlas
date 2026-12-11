// followup-95: leader and GDX prison frontier.
import {applyLeaderPrisonProposal,leaderStep,prisonStep,prisonResearchStep} from './XPZ-B-0001-leader-prison-proposal.mjs';
import {applyPersuasionCultureProposal,cultureSteps} from './XPZ-B-0001-persuasion-culture-proposal.mjs';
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
 const culturePatch=applyPersuasionCultureProposal(temp);
 const leaderPrisonPatch=applyLeaderPrisonProposal(temp);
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









 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-persuasion-result.json'));assert.equal(sha(b),'56381c0cae983f9234eb863e1199b2359112f5316875bab3ebd15976c91fb21c');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'5256ad1f4511acdeec8cb3ad26bc521e0124b4ca0fe131f76c3c31c2f8beab1b');
 const d=projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data,s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const w=s.current();assert.equal(s.actionCount(),179);assert.equal(w.researched.size,236);assert.equal(w.month,12);assert.equal(w.funds,45000);assert.equal(w.difficulty,1);assert.equal(stock('STR_GLAMOUR'),35);assert(!w.pendingFree);assert(active('STR_PERSUASION'));for(const x of ['ALKO','CULT','GAMB'])assert(w.baseFunctions.has(x));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const fspec=['Piratez.rul','Piratez_Factions.rul','Piratez_Events.rul','Piratez_Planet.rul','Piratez_Armors.rul'];const raw=Object.fromEntries(fspec.map(f=>{const b=fs.readFileSync(path.join(rawRoot,f));assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===sha(b)),f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const entries=t=>[...t.matchAll(/^  - (?:type|name|id): (\w+)(?:[^\n]*)\n([\s\S]*?)(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm)].map(m=>({id:m[1],body:m[0]}));
 const rows=Object.entries(raw).flatMap(([f,t])=>entries(t).map(x=>({...x,f})));


 const targets=['STR_GOVT_GENERAL','STR_SPARTAN_TRIUMVIR','STR_NAZI_LEADER','STR_GDX_006','STR_SECTOID_LEADER','STR_GDX_004','STR_GDX_005','STR_LOC_GDX_PRISON_DONE','STR_PERSUASION','STR_HYPERWAVE_MYSTICISM','STR_CAPTAIN_PRIEST'];
 const state=()=>{const w=s.current();return {actions:s.actionCount(),research:w.researched.size,month:w.month,funds:w.funds,difficulty:w.difficulty,items:w.items,functions:[...w.baseFunctions].sort(),active:Object.fromEntries(targets.map(id=>[id,active(id)])),pending:w.pendingFree?.source??null};};
 const start=state(),attempts=[],checks=[],snap=()=>JSON.stringify(s.current(),(k,v)=>v instanceof Set?[...v].sort():v);
 const check=(id,pass)=>{checks.push({id,pass:!!pass});assert(pass,id);};
 const append=(a,label)=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));attempts.push({label,a,ok:true,added:r.trace?.added});return r;};
 const deny=(id,a)=>{const before=snap(),n=s.actionCount(),r=s.append(a);check(id,!r.ok&&s.actionCount()===n&&snap()===before);};
 check('prior_exact',start.actions===179&&start.research===236&&start.month===12&&start.funds===45000&&start.difficulty===1&&stock('STR_GLAMOUR')===35&&!start.pending&&active('STR_PERSUASION'));
 const rawBlock=(id,f,tag,re)=>{const a=rows.filter(x=>x.id===id&&x.f===f&&x.body.startsWith('  - '+tag+': ')&&re.test(x.body));assert.equal(a.length,1,id);return a[0].body;};
 const event='STR_GOLD_AT_SEANS_NEW_FACES',gs='STR_CAPTAIN_GOLD_EVENTS_1',gs2='STR_CAPTAIN_GOLD_EVENTS_2',general='STR_GOVT_GENERAL',spartan='STR_SPARTAN_TRIUMVIR',master='STR_HUMAN_MASTER',nazi='STR_NAZI_LEADER',leader='STR_SECTOID_LEADER',doc='STR_GDX_005';
 const e=rawBlock(event,'Piratez_Events.rul','name',/researchList:/);assert.match(e,/STR_GLAMOUR: 5/);assert.match(e,/researchList: \[[^\n]*\bSTR_GOVT_GENERAL\b/);assert.match(e,/researchList: \[[^\n]*\bSTR_HUMAN_MASTER\b/);
 const rr=id=>rawBlock(id,'Piratez.rul','name',/getOneFree:/);
 assert.match(rr(general),/getOneFree:[\s\S]*?- STR_SPARTAN_TRIUMVIR\b/);assert.match(rr(spartan),/getOneFree:[\s\S]*?- STR_SECTOID_LEADER\b/);assert.match(rr(master),/getOneFree:[\s\S]*?- STR_NAZI_LEADER\b/);
 check('raw_native_source_pins',true);
 deny('leader_lab_before_capture',{type:'research',id:leader});deny('gdx4_before_leader',{type:'research',id:'STR_GDX_004'});deny('gdx5_before_document',{type:'research',id:doc});deny('gdx6_before_nazi',{type:'research',id:'STR_GDX_006'});deny('prison_before_gdx4',prisonStep);deny('prison_award_without_mission',prisonResearchStep);
 const award=id=>{const p=s.current().pendingFree;assert(p,id);const o=pendingFreeOutcomes(p,s.current()).find(x=>x.id===id);assert(o,id);append({type:'freeResearch',source:p.source,research:id,assumeOutcome:o.conditional===true},'free');};
 const receive=i=>{const r=s.itemRewards('STR_GLAMOUR').find(x=>x.source===event&&x.sourceIndex===i);assert(r);append(r.step,'event coproduct');return r.step;};
 let i=s.actionCount();append({type:'eventResearch',event,script:gs,research:general,assumeOutcome:true},'gold general');award(spartan);check('no_recursive_free',active(spartan)&&!active(leader)&&!s.current().pendingFree);deny('recursive_free_forbidden',{type:'freeResearch',source:spartan,research:leader,assumeOutcome:true});const gr=receive(i);check('gold_reward_1',stock('STR_GLAMOUR')===40);deny('duplicate_gold_reward_1',gr);
 i=s.actionCount();append({type:'eventResearch',event,script:gs2,research:master,assumeOutcome:true},'repeat human master event');award(nazi);const mr=receive(i);check('gold_reward_2',stock('STR_GLAMOUR')===45&&active(nazi)&&stock(nazi)===0);deny('duplicate_gold_reward_2',mr);
 append({type:'research',id:'STR_GDX_006'},'lab');check('gdx6_active',active('STR_GDX_006'));
 for(const [id,delta] of Object.entries({wrong_race:{race:'STR_ZOMBIE_SMART'},wrong_rank:{rank:2},wrong_deployment:{deployment:'STR_VESSEL_AMBULANCE'},wrong_script:{script:'academyAngryAdvance'},wrong_region:{region:'REGION_WORLD_BANDIT'},no_occurrence:{assumeOccurrence:false},no_access:{assumeAccessibleIntactCraft:false},no_extraction:{assumeLiveExtraction:false},no_success:{assumeMissionSuccess:false},no_containment:{assumeOneFreeContainmentSlot:false},wrong_source_hash:{sourceHashes:{}},forged_capture:{captures:{[leader]:2}}}))deny(id,{...leaderStep,...delta});
 append(leaderStep,'passenger leader receipt');check('leader_single_live_specimen',stock(leader)===1);deny('duplicate_leader_capture',leaderStep);append({type:'research',id:leader},'lab');check('leader_sample_consumed_pending_award',!active(leader)&&stock(leader)===0&&s.current().pendingFree?.source===leader);
 if(s.current().pendingFree){const p=s.current().pendingFree;const opts=pendingFreeOutcomes(p,s.current()),o=opts.find(x=>x.id==='STR_MIND_PROBE')||opts[0];assert(o);award(o.id);}
 check('leader_research_settled',active(leader)&&stock(leader)===0&&!s.current().pendingFree);
 append({type:'research',id:'STR_GDX_004'},'lab');check('gdx4_active',active('STR_GDX_004'));
 deny('prison_award_before_receipt',prisonResearchStep);
 for(const [id,delta] of Object.entries({wrong_prison_craft:{assumeAllowedCraft:'STR_VESSEL_HOPPER_ACADEMY'},wrong_prison_block:{block:'ABASE_00'},wrong_prison_script:{script:'academyNotAngry'},forged_document_count:{count:2},no_prison_occurrence:{assumeOccurrence:false},no_prison_success:{assumeMissionSuccess:false},no_prison_recovery:{assumeIntactDocumentRecovered:false},no_prison_restrictions:{assumeAllowedCrewAndStartingRestrictions:false}}))deny(id,{...prisonStep,...delta});
 append(prisonStep,'fixed prison document receipt');check('document_recovered_once',stock(doc)===1);deny('duplicate_prison_receipt',prisonStep);deny('cannot_bypass_success_award',{type:'research',id:doc});append(prisonResearchStep,'paired native mission-success award');check('prison_success_active',active('STR_LOC_GDX_PRISON_DONE')&&stock(doc)===1);deny('duplicate_prison_success',prisonResearchStep);
 append({type:'research',id:doc},'lab');check('gdx5_document_consumed',active(doc)&&stock(doc)===0&&!s.current().pendingFree);
 const end=state(),record=s.exportRoute();check('all_goals_active',Object.values(end.active).every(Boolean)&&end.month===12&&end.funds===45000&&end.difficulty===1&&stock('STR_GLAMOUR')===45&&!end.pending);check('prefix_unchanged',JSON.stringify(record.steps.slice(0,179))===JSON.stringify(prior.steps));check('runtime_complete',missing.size===0);
 const frontier=['STR_GDX_007','STR_GDX_008','STR_GDX_009','STR_ACADEMY_HIERARCHY','STR_PLOTTING','STR_LIBRARY','STR_SCHOOL_BOOKS','STR_CONSUMER_GOODS','STR_GAMBLING'].map(id=>({id,active:active(id),unmet:d.researchRules[id]?.dependencies?.filter(x=>!active(x)),needItem:d.researchRules[id]?.needItem,stock:stock(id)}));
 console.log(JSON.stringify({schema:'XPZ_B_GDX_LEADER_PRISON_V1',start,end,checks,attempts,leaderPrisonPatch,frontier,record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],scope:'Conditional event awards and two distinct original mission receipts. Actual native mission scheduling/access, combat, starting crew/craft, live extraction, storage/containment, costs and calendar remain uncertified; no other battle rewards credited. No production engine changes.',actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
