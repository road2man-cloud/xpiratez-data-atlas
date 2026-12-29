// followup-97: alliance bounty frontier.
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









 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-plotting-frontier-result.json'));assert.equal(sha(b),'4cb6063391b2b702dbdf542042482c2e03facc0f3baa8d3289c4044a04be3490');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'be31cf578148f63a1f191775ac1264913ec0277ededa1c094dd25277ca193354');
 const d=projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data),s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const w=s.current();assert.equal(s.actionCount(),220);assert.equal(w.researched.size,283);assert.equal(w.month,12);assert.equal(w.funds,45000);assert.equal(w.difficulty,1);assert.equal(stock('STR_GLAMOUR'),70);assert(!w.pendingFree);assert(active('STR_PERSUASION'));for(const x of ['ALKO','CULT','GAMB'])assert(w.baseFunctions.has(x));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const fspec=['Piratez.rul','Piratez_Factions.rul','Piratez_Events.rul','Piratez_Planet.rul','Piratez_Armors.rul'];const raw=Object.fromEntries(fspec.map(f=>{const b=fs.readFileSync(path.join(rawRoot,f));assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===sha(b)),f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const entries=t=>[...t.matchAll(/^  - (?:type|name|id): (\w+)(?:[^\n]*)\n([\s\S]*?)(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm)].map(m=>({id:m[1],body:m[0]}));
 const rows=Object.entries(raw).flatMap(([f,t])=>entries(t).map(x=>({...x,f})));






 const checks=[],attempts=[],snap=()=>JSON.stringify(s.current(),(k,v)=>v instanceof Set?[...v].sort():v);
 const check=(id,pass)=>{assert(pass,id);checks.push({id,pass:true});};
 const step=(a,label)=>{const n=s.actionCount(),before=snap(),r=s.append(a);attempts.push({a,label,ok:r.ok,reason:r.reason??null});if(!r.ok)assert(s.actionCount()===n&&snap()===before);return r.ok;};
 const award=id=>{const p=s.current().pendingFree;const opts=p&&pendingFreeOutcomes(p,s.current());const o=opts?.find(x=>x.id===id);assert(o,JSON.stringify({id,options:opts}));return step({type:'freeResearch',source:p.source,research:id,assumeOutcome:o.conditional===true},'free');};
 const lab=(id,choice)=>{if(active(id))return true;if(!step({type:'research',id},'lab'))return false;const p=s.current().pendingFree;if(p)return award(choice||pendingFreeOutcomes(p,s.current())[0].id);return true;};
 const deny=(id,a)=>{const before=snap(),n=s.actionCount(),r=s.append(a);check(id,!r.ok&&s.actionCount()===n&&snap()===before);};
 const trophy='STR_TROPHY_TARGET_75_MUTANT_ALLIANCE',credit='STR_TROPHY_CREDIT_MUTANT_ALLIANCE',ma='STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS',fav='STR_BOUNTY_HUNTING_PRIZE_ALLIANCE_FAVORS';
 deny('alliance_before_rewards',{type:'research',id:'STR_CONTACT_MUTANT_ALLIANCE'});deny('wrong_occurrence',bountySteps[1]);deny('wrong_count',{...bountySteps[0],items:{[trophy]:5}});deny('no_extraction',{...bountySteps[0],assumeFourIntactDeadBodyRecoveries:false});
 for(const a of bountySteps)assert(step(a,'separate traitors mission'));check('twelve_trophies',stock(trophy)===12);deny('duplicate_mission',bountySteps[2]);
 assert(lab(trophy));
 const make=(item,recipe,count)=>step({type:'manufacture',item,recipe,count},'manufacture');
 if(make(credit,'STR_TROPHY_TARGET_75_MUTANT_ALLIANCE_DA',12)&&make(ma,ma,1)&&lab(ma,'STR_TRAININGS')&&make(fav,fav,1)&&lab(fav)){
 for(const id of ['STR_CONTACT_MUTANT_ALLIANCE','STR_SCHOOL_BOOKS','STR_LIBRARY','STR_PLOTTING','STR_GDX_007','STR_GDX_008','STR_GDX_009']){if(!lab(id))break;}
 }
 const hostage='STR_HOSTAGE_LOVER_OF_DR_X';
 assert(active('STR_GDX_009'));
 const receipt=s.itemRewards(hostage).find(x=>x.sourceType==='research'&&x.source==='STR_GDX_009'&&x.items[hostage]===1);
 assert(receipt);assert(step(receipt.step,'GDX_009 original research reward'));check('hostage_received',stock(hostage)===1);
 deny('duplicate_hostage_receipt',receipt.step);
 const targets=['STR_TROPHY_TARGET_75_MUTANT_ALLIANCE',ma,fav,'STR_CONTACT_MUTANT_ALLIANCE','STR_SCHOOL_BOOKS','STR_LIBRARY','STR_PLOTTING','STR_GDX_007','STR_GDX_008','STR_GDX_009','STR_GDX_190','STR_ACADEMY_HIERARCHY','STR_GDX_006'];
 const now=s.current(),record=s.exportRoute();check('goals_and_credits',targets.every(active)&&stock(credit)===0&&stock(trophy)===0&&!now.pendingFree);check('original_prefix',JSON.stringify(record.steps.slice(0,220))===JSON.stringify(prior.steps));check('context',now.funds===45000&&now.month===12&&stock('STR_GLAMOUR')===70&&missing.size===0);
 console.log(JSON.stringify({schema:'XPZ_B_GDX_ALLIANCE_FRONTIER_V1',start:{actions:220,research:283,month:12,funds:45000,glamour:70},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,difficulty:now.difficulty,items:now.items,active:Object.fromEntries(targets.map(x=>[x,active(x)])),pending:now.pendingFree?.source??null},checks,attempts,bountyPatch,frontier:['STR_HOSTAGE_LOVER_OF_DR_X','STR_HIDDEN_DESIRES','STR_SLAVE_MAGICAL','STR_GDX_010','STR_GDX_011'].map(id=>({id,active:active(id),unmet:d.researchRules[id]?.dependencies?.filter(x=>!active(x)),needItem:d.researchRules[id]?.needItem,stock:stock(id)})),record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],actualGameCertified:false,productionChanged:false,scope:'Three separately assumed original traitors missions, exact original trophies and conditional manufacture/research; no native scheduling, combat, travel, cost, score or monthly economics certified.'}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
