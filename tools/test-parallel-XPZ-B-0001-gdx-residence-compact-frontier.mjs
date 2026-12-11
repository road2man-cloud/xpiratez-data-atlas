// followup-102: residence and GDX064 frontier.
import {applyA40Proposal,a40Steps} from './XPZ-B-0001-a40-material-proposal.mjs';
import {applyFundedLabsProposal,fundedSteps} from './XPZ-B-0001-funded-labs-proposal.mjs';
import {applyKnightLibraryProposal,librarySteps} from './XPZ-B-0001-knight-library-proposal.mjs';
import {applyAllianceBountyProposal,bountySteps,projectAlliancePrizeRecipes} from './XPZ-B-0001-alliance-bounty-proposal.mjs';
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
 const bountyPatch=applyAllianceBountyProposal(temp);
 const libraryPatch=applyKnightLibraryProposal(temp);
 const fundedPatch=applyFundedLabsProposal(temp);
 const a40Patch=applyA40Proposal(temp);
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









 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-a40-frontier-result.json'));assert.equal(sha(b),'c01bc3255a46b25e5e2c7b937aa47371e3daf700ae46ab5ce2bffeb9cc261e2b');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'17e9f7583476082a0adcdeddb3c06a90b55e2930a24ec67a21601e18bb0d1966');
 const d=projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data),s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const w=s.current();assert.equal(s.actionCount(),409);assert.equal(w.researched.size,420);assert.equal(w.month,19);assert.equal(w.funds,8150000);assert.equal(w.difficulty,1);assert.equal(stock('STR_GLAMOUR'),112);assert(!w.pendingFree);assert(active('STR_PERSUASION'));for(const x of ['ALKO','CULT','GAMB'])assert(w.baseFunctions.has(x));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const fspec=['Piratez.rul','Piratez_Factions.rul','Piratez_Events.rul','Piratez_Planet.rul','Piratez_Armors.rul'];const raw=Object.fromEntries(fspec.map(f=>{const b=fs.readFileSync(path.join(rawRoot,f));assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===sha(b)),f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const entries=t=>[...t.matchAll(/^  - (?:type|name|id): (\w+)(?:[^\n]*)\n([\s\S]*?)(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm)].map(m=>({id:m[1],body:m[0]}));
 const rows=Object.entries(raw).flatMap(([f,t])=>entries(t).map(x=>({...x,f})));













 const attempts=[],checks=[];
 const step=(a,label)=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));attempts.push({a,label,ok:true});return r;};
 const award=id=>{const p=s.current().pendingFree;const o=p&&pendingFreeOutcomes(p,s.current()).find(x=>x.id===id);assert(o,JSON.stringify({id,source:p?.source,options:p&&pendingFreeOutcomes(p,s.current()).map(x=>x.id)}));step({type:'freeResearch',source:p.source,research:id,assumeOutcome:o.conditional===true},'free');};
 const lab=(id,choice)=>{if(active(id))return;step({type:'research',id},'lab');const p=s.current().pendingFree;if(p)award(choice||pendingFreeOutcomes(p,s.current())[0].id);};
 const repeat=(source,id)=>{if(active(id))return;step({type:'repeatResearch',id:source,assumeAvailability:true},'repeat');award(id);};
 const a40='STR_DOCTOR_X_A40',book='STR_BOOK_OF_SORCERY',sword='STR_FOWLER_SWORD',house='STR_LOC_GDX_HOUSE_DONE',dep='STR_LOC_GDX_HOUSE',script='gdxResidenceMission';
 repeat(a40,'STR_GDX_104');
 const mr=d.missionResearchSources[house].find(x=>x.deployment===dep),houseRoutes=mapSpecimenRoutes(d,book,1,s.current().month).filter(x=>x.evidence?.deployment===dep&&x.evidence?.script===script);
 assert.equal(houseRoutes.length,1);assert.equal(mr.missionBounty.item,sword);
 step({type:'externalInputs',items:{[book]:1},functions:[],funds:0,assumption:true,reason:'Conditional distinct two-stage GDX residence mission, allowed craft/crew, successful first-stage transition, intact book extraction and final victory assumed',mapLootEvidence:houseRoutes[0].evidence},'fixed residence book');
 step({type:'missionResearch',deployment:dep,script,research:house,assumeOutcome:true},'residence victory and atomic native sword bounty');assert.equal(stock(sword),1);
 lab(book);lab(sword);repeat(a40,'STR_BLACK_SUN_CULT');assert(active('STR_GDX_064_PREQ'));repeat(a40,'STR_GDX_064');
 const gold='STR_GOLD_AT_SEANS_NEW_FACES',gnome='STR_GNOME';
 const goldAward=(id,choice)=>{if(active(id)&&(!choice||active(choice)))return;const i=s.actionCount();step({type:'eventResearch',event:gold,script:'STR_CAPTAIN_GOLD_EVENTS_1',research:id,assumeOutcome:true},'gold event');const p=s.current().pendingFree;if(p){const opts=pendingFreeOutcomes(p,s.current());award(choice&&opts.some(x=>x.id===choice)?choice:opts[0].id);}const r=s.itemRewards('STR_GLAMOUR').find(x=>x.source===gold&&x.sourceIndex===i);assert(r);step(r.step,'full gold event reward');};
 goldAward('STR_HUMAN_NOBLEWOMAN','STR_SLAVE_SKILLED');goldAward('STR_SLAVE_BRUTE');goldAward('STR_SLAVE_GLADIATRIX');
 for(const id of ['STR_HUMAN_MALE_3','STR_HUMAN_FEMALE_4','STR_HUMAN_LABOURER','STR_HUMAN_LABOURER_FEM','STR_HUMAN_SHARP_GUY','STR_BANDIT_BOY','STR_BANDIT_DRIFTER','STR_GOVT_DETECTIVE','STR_GODS_E4'])goldAward(id);
 const ge='STR_DUMBLAZY_AT_SEANS_RABID_FANS',gi=s.actionCount();step({type:'eventItem',event:ge,script:'STR_CAPTAIN_DUMBLAZY_EVENTS_2',assumeOutcome:true},'new gnome event');const gr=s.itemRewards(gnome).find(x=>x.source===ge&&x.sourceIndex===gi&&x.items[gnome]>0);assert(gr);step(gr.step,'gnome receipt');
 for(const id of ['STR_GNOME_TOME_3','STR_GNOME_TOME_5','STR_GNOME_TOME_6','STR_GNOME_TOME_9','STR_GNOME_TOME_13','STR_ELERIUM_115','STR_ORE','STR_ARC_WELDER','STR_CHOCOLATE','STR_ALIEN_ALLOYS','STR_ADVANCED_WEAPONS'])repeat(gnome,id);
 const candidates=['STR_REJECT_THE_POWER','STR_CINDERELLA_PROJECT_PREQ','STR_SOLDIER_TYPE_GNOME','STR_GNOME_TECH','STR_SLAVE_SOLDIERS','STR_SOLDIER_TYPE_SS','STR_CIGAR','STR_DAMSEL_RECRUITMENT','STR_SOLDIER_TYPE_PEA','STR_PERSONAL_ATTENTION','STR_PIMPCRAFT','STR_GLAMOUR_RECRUITMENT','STR_GLAMOUR_USE','STR_GYM_ADVANCE','STR_ONSEN','STR_LIVING_QUARTERS_LARGE','STR_LUXURY_SPA','STR_EXAMINATION_ROOM','STR_POWER_TOOLS','STR_CHEMISTRY','STR_INDUSTRIAL_PRINTER','STR_PLATE_MAIL','STR_CANNONS_ASSEMBLY_2','STR_LIFTER','STR_STEAM_HAMMER','STR_INDUSTRIAL_TOOLS','STR_SLAVE_SKILLED_TRAINING','STR_PIRATEY_LINGERIE','STR_TAC_ARMOR','STR_PIRATE_HAT','STR_GOVT_HACKING','STR_MINING_LASER','STR_LEVITATOR','STR_ZEPPELIN_ADVANCE','STR_CONTACT_SHIP_JUNKYARD','STR_MINING_SHIP_ADVANCE','STR_PIROMAN_ARMOR','STR_BEAST_DEN','STR_GLADIATOR_TRAINING','STR_NO_CIVILIAN_TRAFFIC','STR_CONTACT_GNOME_MUSEUM','STR_PERSON_OF_CULTURE_TRAINING','STR_DIPLOMACY','STR_SCHOOLING_2_B','STR_JUDICAL_EDUCATION','STR_SIMPLETON_TRAINING'];
 const blocked=[];
 for(let pass=0;pass<3;pass++){let progress=0;for(const id of candidates){if(active(id)||s.current().disabled.has(id))continue;const q=d.researchRules[id];if(!q||q.needItem||!(q.dependencies??[]).every(active)||!(q.requires??[]).every(active)||!(q.requiresBaseFunc??[]).every(f=>s.current().baseFunctions.has(f)))continue;const a={type:'research',id},r=s.append(a);if(!r.ok){if(pass===0)blocked.push({id,reason:r.reason});continue;}attempts.push({a,label:'emancipation prerequisite lab',ok:true});progress++;const p=s.current().pendingFree;if(p)award(pendingFreeOutcomes(p,s.current())[0].id);}if(!progress)break;}
 const ids=['STR_GDX_064','STR_GDX_066','STR_EMANCIPATION','STR_CIVILIZATION','STR_SLAVE_SKILLED_TRAINING','STR_ANALYTICS','STR_STUDY_ROOM','STR_VIP_CLUB_FAC','STR_LUXURY_SPA','STR_INDUSTRIAL_PRINTER','STR_GOVT_HACKING','STR_MINING_SHIP_ADVANCE','STR_GLAMOUR_USE','STR_PIRATEY_LINGERIE','STR_GLADIATOR_TRAINING','STR_PIRATE_HAT','STR_CIGAR','STR_CONTACT_GNOME_MUSEUM','STR_JUDICAL_EDUCATION','STR_SIMPLETON_TRAINING','STR_CAPTAINS_RANK_08','STR_SOLDIER_TYPE_SS','STR_SLAVE_SKILLED','STR_INDUSTRIAL_TOOLS'];
 const es=d.eventResearchSources||d.researchEventSources;
 const inspect=id=>{const q=d.researchRules[id],u=d.itemSupply[id];return {id,active:active(id),stock:stock(id),unmet:[...(q?.dependencies??[]),...(q?.requires??[])].filter(x=>!active(x)),need:q?.needItem,functions:q?.requiresBaseFunc,free:Object.entries(d.researchRules).filter(([k,v])=>v.getOneFree?.includes(id)).map(([k,v])=>({id:k,active:active(k),stock:stock(k)})).filter(x=>x.active||x.stock).slice(0,8),events:es[id]?.flatMap(g=>g.scripts.map(sc=>({event:g.event,script:sc.script,kind:eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'}).kind}))).filter(x=>x.kind!=='blocked').slice(0,4),raw:rows.filter(x=>x.id===id&&x.f==='Piratez.rul'&&x.body.startsWith('  - name:')).map(x=>x.body.slice(0,850))};};
 const now=s.current(),record=s.exportRoute(),check=(id,pass)=>{assert(pass,id);checks.push({id,pass:true});};
 const goals=['STR_GDX_104',house,book,sword,'STR_BLACK_SUN_CULT','STR_GDX_064_PREQ','STR_GDX_064','STR_SLAVE_SKILLED','STR_SOLDIER_TYPE_SS','STR_CINDERELLA_PROJECT_PREQ','STR_GNOME_TECH','STR_CIGAR','STR_STEAM_HAMMER'];
 check('prior_prefix',JSON.stringify(record.steps.slice(0,409))===JSON.stringify(prior.steps));check('goals',goals.every(active)&&stock(sword)===1&&stock(a40)===1&&stock(book)===0&&stock(gnome)===1);check('context',now.month===19&&now.funds===8150000&&now.difficulty===1&&!now.pendingFree&&missing.size===0);check('all_appended_accepted',attempts.every(x=>x.ok===true)&&s.actionCount()===485&&now.researched.size===491);
 console.log(JSON.stringify({schema:'XPZ_B_GDX_RESIDENCE_COMPACT_FRONTIER_V1',start:{actions:409,research:420,month:19,funds:8150000,glamour:112},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,difficulty:now.difficulty,items:now.items,functions:[...now.baseFunctions],active:Object.fromEntries(goals.map(id=>[id,active(id)])),pending:now.pendingFree?.source??null},checks,attempts,frontier:ids.map(inspect),mission:mr,blocked,record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],actualGameCertified:false,productionChanged:false,scope:'Existing fifteen isolated proposals reused; conditional two-stage residence victory, book extraction, native atomic sword bounty and repeated research/event outcomes. User-authorized sufficient cash retained. Actual scheduling, score, battle success, crew/craft availability, delivery, time and economy uncertified. No production patch.'}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
