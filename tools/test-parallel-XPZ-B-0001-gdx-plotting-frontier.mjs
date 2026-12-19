// followup-96: GDX 190 and plotting frontier.
import {applyPassengerCrewProposal,crewStep} from './XPZ-B-0001-passenger-crew-proposal.mjs';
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
 const crewPatch=applyPassengerCrewProposal(temp);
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









 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-leader-frontier-result.json'));assert.equal(sha(b),'19e27b85a9ae8f318bfe120e860204c76c750c3d49ca743fec1ae497f076142b');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'cf5d9df87175f757c6c73dae3edc7f093f4693d06d65e89746e99c896f5e539e');
 const d=projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data,s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const w=s.current();assert.equal(s.actionCount(),193);assert.equal(w.researched.size,259);assert.equal(w.month,12);assert.equal(w.funds,45000);assert.equal(w.difficulty,1);assert.equal(stock('STR_GLAMOUR'),45);assert(!w.pendingFree);assert(active('STR_PERSUASION'));for(const x of ['ALKO','CULT','GAMB'])assert(w.baseFunctions.has(x));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const fspec=['Piratez.rul','Piratez_Factions.rul','Piratez_Events.rul','Piratez_Planet.rul','Piratez_Armors.rul'];const raw=Object.fromEntries(fspec.map(f=>{const b=fs.readFileSync(path.join(rawRoot,f));assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===sha(b)),f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const entries=t=>[...t.matchAll(/^  - (?:type|name|id): (\w+)(?:[^\n]*)\n([\s\S]*?)(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm)].map(m=>({id:m[1],body:m[0]}));
 const rows=Object.entries(raw).flatMap(([f,t])=>entries(t).map(x=>({...x,f})));




 const attempts=[],checks=[],snap=()=>JSON.stringify(s.current(),(k,v)=>v instanceof Set?[...v].sort():v);
 const step=(a,label)=>{const n=s.actionCount(),before=snap(),r=s.append(a);attempts.push({a,label,ok:r.ok,reason:r.reason??null});if(!r.ok)assert(s.actionCount()===n&&snap()===before);return r.ok;};
 const award=id=>{const p=s.current().pendingFree;const o=p&&pendingFreeOutcomes(p,s.current()).find(x=>x.id===id);if(!o){attempts.push({missingAward:id,source:p?.source});return false;}return step({type:'freeResearch',source:p.source,research:id,assumeOutcome:o.conditional===true},'free');};
 const lab=(id,choice)=>{if(active(id))return true;if(!step({type:'research',id},'lab'))return false;const p=s.current().pendingFree;if(p){const o=choice||pendingFreeOutcomes(p,s.current())[0]?.id;if(o)return award(o);return false;}return true;};
 const gold='STR_GOLD_AT_SEANS_NEW_FACES';
 const go=(id,choice)=>{const i=s.actionCount();if(!step({type:'eventResearch',event:gold,script:'STR_CAPTAIN_GOLD_EVENTS_1',research:id,assumeOutcome:true},'gold research'))return false;if(s.current().pendingFree&&!award(choice||pendingFreeOutcomes(s.current().pendingFree,s.current())[0]?.id))return false;const g=s.itemRewards('STR_GLAMOUR').find(x=>x.source===gold&&x.sourceIndex===i);if(!g)return false;return step(g.step,'full event receipt');};
 lab('STR_GDX_190');go('STR_ACADEMY_STUDENT','STR_ACADEMY_RECRUITMENT');go('STR_GOVT_AGENT','STR_ALIEN_TERROR');go('STR_GOVT_AGENT','STR_MONEY_PURSE');go('STR_GOVT_GENERAL','STR_CASH_BAG');go('STR_ACADEMY_STUDENT','STR_CONSUMER_GOODS');lab('STR_GAMBLING');
 const ids=['STR_GDX_190','STR_GDX_190_PREQ','STR_GAMBLING','STR_CONSUMER_GOODS','STR_ACADEMY_STUDENT','STR_ACADEMY_RECRUITMENT','STR_ALIEN_TERROR','STR_SEA_TRANSPORT','STR_LOGISTICS','STR_CAPTAINS_RANK_05','STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS','STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS_PREQ','STR_TROPHY_TARGET_75_MUTANT_ALLIANCE','STR_CONTACT_MUTANT_ALLIANCE','STR_CAPTAIN_JACKDUMB','STR_CAPTAIN_DUMBASS','STR_CAPTAIN_SAINT'];
 lab('STR_SEA_TRANSPORT');lab('STR_LOGISTICS');step({type:'eventResearch',event:'STR_CAPTAINS_RANK_05',script:'STR_CAPTAINS_RANK_05',research:'STR_CAPTAINS_RANK_05',assumeOutcome:true},'rank');

 const deny=(id,a)=>{const n=s.actionCount(),before=snap(),r=s.append(a);assert(!r.ok&&s.actionCount()===n&&snap()===before,id);checks.push({id,pass:true});};
 deny('hierarchy_before_crew',{type:'research',id:'STR_ACADEMY_HIERARCHY'});
 deny('crew_wrong_rank',{...crewStep,ranks:{STR_SECTOID_EXPLORER:3,STR_SECTOID_ENGINEER:2}});
 deny('crew_duplicate_occurrence_assumption',{...crewStep,assumeDistinctLaterMissionOccurrence:false});
 deny('crew_no_capacity',{...crewStep,assumeTwoFreeContainmentSlots:false});
 deny('crew_forged_count',{...crewStep,captures:{STR_SECTOID_EXPLORER:2,STR_SECTOID_ENGINEER:1}});
 assert(step(crewStep,'distinct passenger live captures'));
 assert.equal(stock('STR_SECTOID_EXPLORER'),1);assert.equal(stock('STR_SECTOID_ENGINEER'),1);
 deny('duplicate_crew',crewStep);
 assert(lab('STR_SECTOID_EXPLORER'));assert(lab('STR_SECTOID_ENGINEER'));assert(lab('STR_ACADEMY_HIERARCHY'));
 assert.equal(stock('STR_SECTOID_EXPLORER'),0);assert.equal(stock('STR_SECTOID_ENGINEER'),0);
 const targets=['STR_GDX_190','STR_GDX_190_PREQ','STR_GAMBLING','STR_CONSUMER_GOODS','STR_ACADEMY_STUDENT','STR_ACADEMY_RECRUITMENT','STR_SECTOID_EXPLORER','STR_SECTOID_ENGINEER','STR_ACADEMY_HIERARCHY','STR_ALIEN_TERROR','STR_SEA_TRANSPORT','STR_LOGISTICS','STR_CAPTAINS_RANK_05','STR_GDX_004','STR_GDX_005','STR_GDX_006','STR_HYPERWAVE_MYSTICISM','STR_CAPTAIN_PRIEST'];
 const now=s.current(),record=s.exportRoute();
 const check=(id,pass)=>{assert(pass,id);checks.push({id,pass:true});};
 check('all_accepted',attempts.every(x=>x.ok===true));check('all_targets',targets.every(active));check('original_prefix',JSON.stringify(record.steps.slice(0,193))===JSON.stringify(prior.steps));check('gdx190_before_schoolbooks',active('STR_GDX_190')&&!active('STR_SCHOOL_BOOKS')&&active('STR_GDX_190_PREQ'));check('crew_consumed',stock('STR_SECTOID_EXPLORER')===0&&stock('STR_SECTOID_ENGINEER')===0);check('context',now.month===12&&now.funds===45000&&now.difficulty===1&&stock('STR_GLAMOUR')===70&&!now.pendingFree);check('runtime_complete',missing.size===0);
 const frontier=['STR_GDX_007','STR_GDX_008','STR_PLOTTING','STR_LIBRARY','STR_SCHOOL_BOOKS','STR_CONTACT_MUTANT_ALLIANCE','STR_TROPHY_TARGET_75_MUTANT_ALLIANCE','STR_BOUNTY_HUNTING_PRIZE_ALLIANCE_FAVORS','STR_BOUNTY_HUNTING_C_PASS','STR_BOUNTY_HUNTING_C_PASS_PREQ','STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS'].map(id=>({id,active:active(id),unmet:d.researchRules[id]?.dependencies?.filter(x=>!active(x)),needItem:d.researchRules[id]?.needItem,stock:stock(id)}));
 console.log(JSON.stringify({schema:'XPZ_B_GDX_PLOTTING_FRONTIER_V1',start:{actions:193,research:259,month:12,funds:45000,glamour:45},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,difficulty:now.difficulty,items:now.items,active:Object.fromEntries(targets.map(x=>[x,active(x)])),pending:now.pendingFree?.source??null},checks,attempts,crewPatch,frontier,record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],actualGameCertified:false,productionChanged:false,scope:'Conditional distinct passenger occurrence, repeated event awards and captain rank event. No native scheduling, score, battle, containment availability, expenses or monthly economy certified.'}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
