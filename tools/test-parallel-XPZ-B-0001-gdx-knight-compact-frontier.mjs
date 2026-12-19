// followup-99: knight gate frontier.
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









 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-hidden-frontier-result.json'));assert.equal(sha(b),'1ad0e528c082a893a9dda62cc914ad5c5d7dccd400b3fa77538ed99c8c117b50');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'e85ac950cec062ab8b5f08ab9c283394bb37350a0f01d44baff6560dac2aa9cb');
 const d=projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data),s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const w=s.current();assert.equal(s.actionCount(),263);assert.equal(w.researched.size,323);assert.equal(w.month,12);assert.equal(w.funds,45000);assert.equal(w.difficulty,1);assert.equal(stock('STR_GLAMOUR'),88);assert(!w.pendingFree);assert(active('STR_PERSUASION'));for(const x of ['ALKO','CULT','GAMB'])assert(w.baseFunctions.has(x));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const fspec=['Piratez.rul','Piratez_Factions.rul','Piratez_Events.rul','Piratez_Planet.rul','Piratez_Armors.rul'];const raw=Object.fromEntries(fspec.map(f=>{const b=fs.readFileSync(path.join(rawRoot,f));assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===sha(b)),f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const entries=t=>[...t.matchAll(/^  - (?:type|name|id): (\w+)(?:[^\n]*)\n([\s\S]*?)(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm)].map(m=>({id:m[1],body:m[0]}));
 const rows=Object.entries(raw).flatMap(([f,t])=>entries(t).map(x=>({...x,f})));








 const es=d.eventResearchSources||d.researchEventSources;
 const inspect=id=>{const q=d.researchRules[id],u=d.itemSupply[id];return {id,active:active(id),disabled:s.current().disabled.has(id),stock:stock(q?.neededItem??id),unmet:[...(q?.dependencies??[]),...(q?.requires??[])].filter(x=>!active(x)),need:q?.needItem,cost:q?.cost,functions:q?.requiresBaseFunc,events:es[id]?.flatMap(g=>g.scripts.map(sc=>({event:g.event,script:sc.script,verdict:eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'}).kind}))).filter(x=>x.verdict!=='blocked').slice(0,4),free:Object.entries(d.researchRules).filter(([k,v])=>v.getOneFree?.includes(id)||Object.values(v.getOneFreeProtected??{}).flat().includes(id)).map(([k,v])=>({id:k,active:active(k),stock:stock(k)})).filter(x=>x.active||x.stock).slice(0,10),grants:u?.eventGrants?.flatMap(g=>(g.scriptRoutes??[]).map(sc=>({event:g.event,script:sc.script,kind:eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'}).kind}))).filter(x=>x.kind!=='blocked').slice(0,4)}};
 const ids=['STR_LINGERIE_SET','AUX_SEDUCTION','STR_PARTY_DRESS','STR_WINE','STR_GOVT_CORPSE','STR_SCHOOLING_2','STR_BIKINI','STR_BIKINI_PRODUCTION','STR_BEASTMEN_TAMING','STR_BARBED_STOCKINGS','STR_SENSOVISION','STR_LFS_001','STR_GODS_E2','STR_OPTRONICS','STR_CUISINE','STR_DARK_STAR','STR_CLOAKING_DEVICE_INVESTIGATION','STR_OFFERING_TO_PURPLE_BLOOM','STR_WHITE_DRESS','STR_CAPTAINS_RANK_04','STR_GDX_013','STR_EMBRACE_THE_POWER','STR_REJECT_THE_POWER','STR_SHADOW_CHASING','STR_CODEX_GOLD','STR_HONOR'];
 const attempts=[],checks=[];
 const step=(a,label)=>{const r=s.append(a);attempts.push({a,label,ok:r.ok,reason:r.reason??null});return r.ok;};
 const award=id=>{const p=s.current().pendingFree;if(!p)return false;const opts=pendingFreeOutcomes(p,s.current()),o=opts.find(x=>x.id===id);if(!o){attempts.push({label:'unavailable award',id,options:opts.map(x=>x.id)});return false;}return step({type:'freeResearch',source:p.source,research:o.id,assumeOutcome:o.conditional===true},'free');};
 const lab=(id,choice)=>{if(active(id))return true;if(!step({type:'research',id},'lab'))return false;const p=s.current().pendingFree;return !p||award(choice||pendingFreeOutcomes(p,s.current())[0]?.id);};
 const repeat=(source,id)=>{if(active(id))return true;return step({type:'repeatResearch',id:source,assumeAvailability:true},'repeat')&&award(id);};
 const receive=(id,event,i)=>{const g=s.itemRewards(id).find(x=>x.source===event&&x.sourceIndex===i&&x.items[id]>0);return g?step(g.step,'receipt'):false;};
 const gold='STR_GOLD_AT_SEANS_NEW_FACES';
 const go=(id,choice)=>{const i=s.actionCount();if(!step({type:'eventResearch',event:gold,script:'STR_CAPTAIN_GOLD_EVENTS_1',research:id,assumeOutcome:true},'gold research'))return false;if(s.current().pendingFree&&!award(choice||pendingFreeOutcomes(s.current().pendingFree,s.current())[0]?.id))return false;return receive('STR_GLAMOUR',gold,i);};
 for(const id of ['STR_SLAVE_MANAGER','AUX_SEDUCTION','STR_PARTY_DRESS','STR_BIKINI','STR_SLAVE','STR_SWIMSUIT','STR_GODS_E2']){if(active(id))continue;const p=d.researchRules.STR_SOCIALIZING;if(p.getOneFree?.includes(id))repeat('STR_SOCIALIZING',id);else if((es[id]??[]).some(x=>x.event===gold))go(id);else lab(id);}
 if(!active('STR_DARK_STAR'))repeat('STR_CODEX_GOLD','STR_DARK_STAR');
 assert(attempts.every(x=>x.ok));
 assert(step(librarySteps.sale,'sell tracked gold at assumed nominal quote'));assert.equal(stock('STR_GOLD_BAR'),9);assert.equal(s.current().funds,1125000);
 assert(step(librarySteps.build,'paid library construction'));assert.equal(s.current().funds,75000);assert(!s.current().baseFunctions.has('LIB'));
 assert(step({type:'advanceMonth',month:13,assumeContinuity:true},'calendar'));assert(step({type:'advanceMonth',month:14,assumeContinuity:true},'calendar'));assert(step(librarySteps.complete,'library completion'));assert(s.current().baseFunctions.has('LIB'));assert(lab('STR_SCHOOLING_2'));
 for(const id of ['STR_GYMNASTICS','STR_SWIMSUIT_PRODUCTION','STR_BIKINI_PRODUCTION','STR_BASIC_INCENDIARIES','STR_PROTECTIVE_GEAR','STR_BARBED_STOCKINGS','STR_DOGE_PROCUREMENT','STR_ANIMAL_TAMING','STR_SKINNING','STR_MUTANT_COMPLAINT','STR_DATA_MINING','STR_MEDALLION']){lab(id);if(s.current().pendingFree)break;}
 if(!s.current().pendingFree&&!active('STR_CRACK'))go('STR_CRACK');
 if(!s.current().pendingFree&&!active('STR_MEDICAL_SUPPLIES')){if(stock('STR_MEDICAL_SUPPLIES')||step({type:'purchaseSpecimen',item:'STR_MEDICAL_SUPPLIES',count:1,assumeAvailability:true},'medical supplies purchase'))lab('STR_MEDICAL_SUPPLIES');}
 if(!s.current().pendingFree){lab('STR_MEDICINE');lab('STR_BEASTMEN_TAMING');}
 if(!active('STR_MUTANT_EGG')&&!s.current().pendingFree)step({type:'eventResearch',event:'STR_COOKING_EVENT_RECIPES',script:'STR_CAPTAIN_GOLD_EVENTS_1',research:'STR_MUTANT_EGG',assumeOutcome:true},'cooking event');
 if(!s.current().pendingFree)lab('STR_CUISINE');
 const ae='STR_SACRIFICES',ai=s.actionCount();
 if(!active('STR_APPLE')&&step({type:'eventItem',event:ae,script:ae,assumeOutcome:true},'sacrifice source')){
  const rs=s.itemRewards('STR_APPLE').filter(x=>x.sourceIndex===ai&&x.source===ae);const a=rs.find(x=>x.items?.STR_APPLE>0);if(a&&step(a.step,'apple event receipt')){lab('STR_APPLE');lab('STR_WINE');}
 }
 if(!active('STR_SC_WIRE')&&step({type:'purchaseSpecimen',item:'STR_SC_WIRE',count:26,assumeAvailability:true},'wire purchase for personal labs')){lab('STR_SC_WIRE');lab('STR_PERSONAL_LABS');}

 const now=s.current(),record=s.exportRoute(),check=(id,pass)=>{assert(pass,id);checks.push({id,pass:true});};
 const targets=['AUX_SEDUCTION','STR_PARTY_DRESS','STR_BIKINI','STR_SWIMSUIT','STR_GODS_E2','STR_DARK_STAR','STR_SCHOOLING_2','STR_BIKINI_PRODUCTION','STR_BEASTMEN_TAMING','STR_BARBED_STOCKINGS','STR_MEDICINE','STR_MUTANT_COMPLAINT','STR_CUISINE','STR_APPLE','STR_WINE','STR_SC_WIRE','STR_PERSONAL_LABS','STR_DOCTOR_X','STR_GDX_011'];
 check('all_actions_accepted',attempts.every(x=>x.ok===true));
 check('prior_prefix',JSON.stringify(record.steps.slice(0,263))===JSON.stringify(prior.steps));
 check('new_research',targets.every(active)&&s.actionCount()===312&&now.researched.size===369);
 check('library_and_accounting',now.baseFunctions.has('LIB')&&stock('STR_GOLD_BAR')===9&&stock('STR_SC_WIRE')===25&&now.funds===5000&&now.month===14);
 check('exclusive_branch_preserved',['STR_GDX_012','STR_GDX_013','STR_GDX_014','STR_GDX_015','STR_GDX_016','STR_GDX_017'].every(id=>!active(id)&&!now.disabled.has(id)));
 check('remaining_gate_exact',JSON.stringify(d.researchRules.STR_LINGERIE_SET.dependencies.filter(x=>!active(x)))===JSON.stringify(['STR_SENSOVISION']));
 check('context',stock('STR_GLAMOUR')===108&&now.difficulty===1&&!now.pendingFree&&missing.size===0);
 const frontier=['STR_GDX_013','STR_LINGERIE_SET','STR_SENSOVISION','STR_LFS_001','STR_LFS_002','STR_SAT_NETWORK','STR_UFO_NAVIGATION','STR_OPTRONICS','STR_OPTRONICS_BASICS','STR_OFFERING_TO_PURPLE_BLOOM','STR_CLOAKING_DEVICE_INVESTIGATION','STR_WHITE_DRESS','STR_PERSONAL_LABS','STR_WORKSHOP','STR_ENGINEER_PLUS','STR_ELECTRONIC_PIECES','STR_CAPTAIN_JACKLAZY'].map(inspect);
 console.log(JSON.stringify({schema:'XPZ_B_GDX_KNIGHT_COMPACT_FRONTIER_V1',start:{actions:263,research:323,month:12,funds:45000,glamour:88},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,difficulty:now.difficulty,items:now.items,functions:[...now.baseFunctions],active:Object.fromEntries(targets.map(x=>[x,active(x)])),pending:now.pendingFree?.source??null},checks,attempts,libraryPatch,frontier,record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],actualGameCertified:false,productionChanged:false,scope:'Scoped nominal gold sale and paid library in disposable replay; indexed conditional research events, medical/wire purchases, delivery availability and RNG assumed. Sacrifices event indexed receipt omits some raw fixed and random rewards; no omitted items credited. Real calendar, market adjustment, delivery durations, combat, monthly upkeep and event occurrence limits not certified.'}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
