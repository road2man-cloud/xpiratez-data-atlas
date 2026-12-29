// followup-100: funded knight research frontier.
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









 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-knight-compact-frontier-result.json'));assert.equal(sha(b),'7b42b766bd9ec232e61ab882769671e6cf4cec19a35d4426449068feca6a154d');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'0fede884183b149e53a18bf3cbd06a4530cbd7a6edaab9747c01c3a198db83bc');
 const d=projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data),s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const w=s.current();assert.equal(s.actionCount(),312);assert.equal(w.researched.size,369);assert.equal(w.month,14);assert.equal(w.funds,5000);assert.equal(w.difficulty,1);assert.equal(stock('STR_GLAMOUR'),108);assert(!w.pendingFree);assert(active('STR_PERSUASION'));for(const x of ['ALKO','CULT','GAMB'])assert(w.baseFunctions.has(x));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const fspec=['Piratez.rul','Piratez_Factions.rul','Piratez_Events.rul','Piratez_Planet.rul','Piratez_Armors.rul'];const raw=Object.fromEntries(fspec.map(f=>{const b=fs.readFileSync(path.join(rawRoot,f));assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===sha(b)),f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const entries=t=>[...t.matchAll(/^  - (?:type|name|id): (\w+)(?:[^\n]*)\n([\s\S]*?)(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm)].map(m=>({id:m[1],body:m[0]}));
 const rows=Object.entries(raw).flatMap(([f,t])=>entries(t).map(x=>({...x,f})));










 const attempts=[],checks=[],snap=()=>JSON.stringify(s.current(),(k,v)=>v instanceof Set?[...v].sort():v);
 const step=(a,label)=>{const n=s.actionCount(),before=snap(),r=s.append(a);attempts.push({a,label,ok:r.ok,reason:r.reason??null});if(!r.ok)assert(s.actionCount()===n&&snap()===before);return r.ok;};
 const award=id=>{const p=s.current().pendingFree;const o=p&&pendingFreeOutcomes(p,s.current()).find(x=>x.id===id);if(!o){attempts.push({missingAward:id,source:p?.source});return false;}return step({type:'freeResearch',source:p.source,research:id,assumeOutcome:o.conditional===true},'free');};
 const lab=(id,choice)=>{if(active(id))return true;if(!step({type:'research',id},'lab'))return false;const p=s.current().pendingFree;return !p||award(choice||pendingFreeOutcomes(p,s.current())[0]?.id);};
 const repeat=(source,id)=>active(id)||step({type:'repeatResearch',id:source,assumeAvailability:true},'repeat')&&award(id);
 const itemEvent=(id,event,script)=>{const i=s.actionCount();if(!step({type:'eventItem',event,script,assumeOutcome:true},'event source'))return false;const g=s.itemRewards(id).find(x=>x.source===event&&x.sourceIndex===i&&x.items[id]>0);if(!g){attempts.push({missingReceipt:id,event,i});return false;}return step(g.step,'receipt');};
 assert(step(fundedSteps.finance,'explicit user-authorized funding assumption'));assert(step(fundedSteps.build,'paid personal labs'));
 assert.equal(stock('STR_SC_WIRE'),0);assert(!s.current().baseFunctions.has('STUDY'));
 assert(step({type:'advanceMonth',month:15,assumeContinuity:true},'calendar'));assert(step({type:'advanceMonth',month:16,assumeContinuity:true},'calendar'));assert(step(fundedSteps.complete,'completed personal labs'));assert(s.current().baseFunctions.has('STUDY'));
 const gnome='STR_GNOME',disk='STR_DATA_DISK_B';
 if(itemEvent(gnome,'STR_DUMBLAZY_AT_SEANS_RABID_FANS','STR_CAPTAIN_DUMBLAZY_EVENTS_2')){
  for(const id of ['STR_WRENCH','STR_SUPER_STAPLER'])if(!repeat(gnome,id))break;
  if(!s.current().pendingFree&&step({type:'manufacture',item:disk,recipe:'STR_GNOME_RECRUITMENT_SCI',count:1},'gnome recruitment')){
   for(const id of ['STR_SENSOVISION','STR_UFO_NAVIGATION','STR_ELECTRONIC_PIECES'])if(!repeat(disk,id))break;
  }
 }
 if(!s.current().pendingFree)for(const id of ['STR_LINGERIE_SET','STR_SAT_NETWORK','STR_FLINTLOCKS_PRODUCTION','STR_PRIMITIVE_WEAPONS_2'])lab(id);
 if(!s.current().pendingFree&&!active('STR_LFS_001'))step({type:'eventResearch',event:'STR_LFS_001',script:'STR_LFS_001',research:'STR_LFS_001',assumeOutcome:true},'LFS_001');
 if(!s.current().pendingFree&&active('STR_LFS_001')){lab('STR_WHITE_DRESS');lab('STR_CLOAKING_DEVICE_INVESTIGATION');}
 const noble='STR_HUMAN_NOBLEWOMAN',gold='STR_GOLD_AT_SEANS_NEW_FACES';
 if(!active('STR_GUILD_CORPSE')){const i=s.actionCount();if(step({type:'eventResearch',event:gold,script:'STR_CAPTAIN_GOLD_EVENTS_1',research:noble,assumeOutcome:true},'gold noble repeat')&&award('STR_GUILD_CORPSE')){const r=s.itemRewards('STR_GLAMOUR').find(x=>x.source===gold&&x.sourceIndex===i);assert(r);step(r.step,'gold receipt');}}
 const es2=d.eventResearchSources||d.researchEventSources;
 const tunnel='STR_EXPLORE_TUNNELS';const tun=(es2[tunnel]??[]).flatMap(g=>g.scripts.map(sc=>({event:g.event,script:sc.script,verdict:eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'})})));
 if(!active(tunnel)&&!s.current().pendingFree){const t=tun.find(x=>x.verdict.kind!=='blocked');if(t)step({type:'eventResearch',event:t.event,script:t.script,research:tunnel,assumeOutcome:true},'tunnel event');else lab(tunnel);}
 for(const id of ['STR_EXCAVATION','STR_STEAM_POWER','STR_DURATHREAD_WORKING','STR_WORKSHOP','STR_ENGINEER_PLUS','STR_OPTRONICS_BASICS','STR_OPTRONICS'])if(!s.current().pendingFree)lab(id);
 const be='STR_RED_WANDERING_MONSTERS',bs='STR_CAPTAIN_RED_EVENTS_1';
 for(let i=0;i<13&&stock('STR_MUTANT_BLESSINGS')<69&&!s.current().pendingFree;i++){if(!itemEvent('STR_MUTANT_BLESSINGS',be,bs))break;}

 assert.equal(stock('STR_MUTANT_BLESSINGS'),70);assert(step(fundedSteps.offering,'full original purple bloom production'));assert.equal(stock('STR_MUTANT_BLESSINGS'),1);assert.equal(stock('STR_TROPHY_CREDIT_MUTANT_ALLIANCE'),300);
 assert(lab('STR_OFFERING_TO_PURPLE_BLOOM'));assert(step({type:'eventResearch',event:'STR_LFS_002',script:'STR_LFS_002',research:'STR_LFS_002',assumeOutcome:true},'LFS_002'));
 const ri=s.actionCount();assert(lab('STR_GDX_013'));
 const a35='STR_DOCTOR_X_A35',r35=s.itemRewards(a35).find(x=>x.sourceType==='research'&&x.source==='STR_GDX_013'&&x.items[a35]===1);assert(r35);assert(step(r35.step,'GDX013 original spawned item receipt'));
 const targets=['STR_LINGERIE_SET','STR_SENSOVISION','STR_UFO_NAVIGATION','STR_SAT_NETWORK','STR_LFS_001','STR_WHITE_DRESS','STR_CLOAKING_DEVICE_INVESTIGATION','STR_GUILD_CORPSE','STR_EXPLORE_TUNNELS','STR_DURATHREAD_WORKING','STR_WORKSHOP','STR_ENGINEER_PLUS','STR_OPTRONICS_BASICS','STR_OPTRONICS','STR_OFFERING_TO_PURPLE_BLOOM','STR_LFS_002','STR_GDX_013','STR_DOCTOR_X'];
 const now=s.current(),record=s.exportRoute(),check=(id,pass)=>{assert(pass,id);checks.push({id,pass:true});};
 check('all_new_actions_accepted',attempts.every(x=>x.ok===true));check('all_goals',targets.every(active));check('prior_prefix',JSON.stringify(record.steps.slice(0,312))===JSON.stringify(prior.steps));check('exclusive_branch', ['STR_GDX_012','STR_GDX_014','STR_GDX_015','STR_GDX_016','STR_GDX_017'].every(id=>now.disabled.has(id)&&!active(id)));check('resources',stock('STR_SC_WIRE')===0&&stock('STR_GNOME')===0&&stock('STR_DATA_DISK_B')===0&&stock('STR_MUTANT_BLESSINGS')===1&&stock('STR_TROPHY_CREDIT_MUTANT_ALLIANCE')===300&&stock(a35)===1&&stock('STR_GOLD_BAR')===9&&now.funds===9050000&&now.baseFunctions.has('STUDY'));check('context',now.month===16&&now.difficulty===1&&stock('STR_GLAMOUR')===113&&!now.pendingFree&&missing.size===0);
 const frontier=['STR_DOCTOR_X_A40','STR_GDX_064','STR_GDX_066','STR_EMANCIPATION','STR_FOWLER_SWORD','STR_KNIGHT_DR_X','STR_DOCTOR_X_KNIGHT_50','STR_ARMOR_DOCTOR_X_KNIGHT','STR_DOCTOR_X_KNIGHT_60','STR_OCCULAR','STR_ACADEMY_CORPSE','STR_AY_GOGGLES','STR_LINGERIE'].map(id=>({id,active:active(id),disabled:now.disabled.has(id),stock:stock(id),unmet:d.researchRules[id]?.dependencies?.filter(x=>!active(x)),needItem:d.researchRules[id]?.needItem,manufacture:d.itemSupply[id]?.manufacture?.slice(0,4),buyCost:d.itemSupply[id]?.buyCost,buyRequires:d.itemSupply[id]?.buyRequires}));
 console.log(JSON.stringify({schema:'XPZ_B_GDX_FUNDED_FRONTIER_V1',start:{actions:312,research:369,month:14,funds:5000,glamour:108},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,difficulty:now.difficulty,items:now.items,functions:[...now.baseFunctions],active:Object.fromEntries(targets.map(id=>[id,active(id)])),pending:now.pendingFree?.source??null},checks,attempts,fundedPatch,frontier,record:process.argv.includes('--compact')?{...record,steps:record.steps.slice(312)}:record,recordPrefixLength:process.argv.includes('--compact')?312:0,routeSha256:sha(JSON.stringify(record)),missing:[...missing],actualGameCertified:false,productionChanged:false,scope:'User-authorized sufficient cash represented by a hypothetical 10m allowance, not earned funds. Exact personal labs construction and offering coproduct settlement; gnome scientist spawn not tracked. Repeated conditional event outcomes assumed, including thirteen separate red events in month16 (actual occurrence count and time not certified). No native battle/calendar/payroll, adjusted prices, or production capacity certified.'}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
