// followup-98: hidden desires frontier.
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









 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-alliance-frontier-result.json'));assert.equal(sha(b),'e39bd2fc57c2bfd14eebbe15e58155ddebdaf598ec6bfb1530a49f96e92e4135');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'0bb2303c16762d29c18af7c754b9dffb9435c7882d29080076a19f88a3c17ebc');
 const d=projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data),s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const w=s.current();assert.equal(s.actionCount(),238);assert.equal(w.researched.size,300);assert.equal(w.month,12);assert.equal(w.funds,45000);assert.equal(w.difficulty,1);assert.equal(stock('STR_GLAMOUR'),70);assert(!w.pendingFree);assert(active('STR_PERSUASION'));for(const x of ['ALKO','CULT','GAMB'])assert(w.baseFunctions.has(x));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const fspec=['Piratez.rul','Piratez_Factions.rul','Piratez_Events.rul','Piratez_Planet.rul','Piratez_Armors.rul'];const raw=Object.fromEntries(fspec.map(f=>{const b=fs.readFileSync(path.join(rawRoot,f));assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===sha(b)),f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const entries=t=>[...t.matchAll(/^  - (?:type|name|id): (\w+)(?:[^\n]*)\n([\s\S]*?)(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm)].map(m=>({id:m[1],body:m[0]}));
 const rows=Object.entries(raw).flatMap(([f,t])=>entries(t).map(x=>({...x,f})));







 const attempts=[],checks=[],snap=()=>JSON.stringify(s.current(),(k,v)=>v instanceof Set?[...v].sort():v);
 const step=(a,label)=>{const n=s.actionCount(),before=snap(),r=s.append(a);attempts.push({a,label,ok:r.ok,reason:r.reason??null});if(!r.ok)assert(s.actionCount()===n&&snap()===before);return r.ok;};
 const award=id=>{const p=s.current().pendingFree;const opts=p&&pendingFreeOutcomes(p,s.current());const o=opts?.find(x=>x.id===id);if(!o){attempts.push({missingAward:id,source:p?.source,options:opts?.map(x=>x.id)});return false;}return step({type:'freeResearch',source:p.source,research:id,assumeOutcome:o.conditional===true},'free');};
 const lab=(id,choice)=>{if(active(id))return true;if(!step({type:'research',id},'lab'))return false;const p=s.current().pendingFree;if(p)return award(choice||pendingFreeOutcomes(p,s.current())[0].id);return true;};
 const receive=(id,event,i)=>{const g=s.itemRewards(id).find(x=>x.source===event&&x.sourceIndex===i&&x.items[id]>0);return g?step(g.step,'receipt'):false;};
 const gold='STR_GOLD_AT_SEANS_NEW_FACES';
 const go=(id,choice)=>{const i=s.actionCount();if(!step({type:'eventResearch',event:gold,script:'STR_CAPTAIN_GOLD_EVENTS_1',research:id,assumeOutcome:true},'gold research'))return false;if(s.current().pendingFree&&!award(choice||pendingFreeOutcomes(s.current().pendingFree,s.current())[0]?.id))return false;return receive('STR_GLAMOUR',gold,i);};
 const se='STR_WASTELAND_SORCERESS';let i=s.actionCount();if(step({type:'eventResearch',event:se,script:se,research:se,assumeOutcome:true},'sorceress'))receive('STR_MAGE_ROBE',se,i);
 const si='STR_SISTER_VICTIM',ev='STR_KNOCK_KNOCK_CASTAWAYS';i=s.actionCount();if(step({type:'eventItem',event:ev,script:'STR_KNOCK_KNOCK_0',assumeOutcome:true},'castaways')&&receive(si,ev,i))lab(si);
 if(!active('STR_MEIDO_OUTFIT')&&step({type:'repeatResearch',id:'STR_SOCIALIZING',assumeAvailability:true},'repeat socializing'))award('STR_MEIDO_OUTFIT');
 if(!active('STR_SLAVE_MAID'))go('STR_SLAVE_MAID');
 lab('STR_SLAVE_MAID_SUPER');
 if(!active('STR_SLAVE_MAGICAL'))go('STR_SMUGGLER_CATGIRL','STR_SLAVE_MAGICAL');
 lab('STR_TIGER_TOURS');
 if(!active('STR_HUMAN_NOBLEWOMAN'))go('STR_HUMAN_NOBLEWOMAN','STR_ARISTOCRACY');
 const damsel='STR_DAMSEL_SACRIFICE';
 const grants=d.itemSupply[damsel]?.eventGrants?.flatMap(g=>g.scriptRoutes.map(sc=>({event:g.event,script:sc.script,verdict:eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'}),grants:g.grants,direct:g.directResearchAwards})))??[];
 assert(active('STR_HUMAN_NOBLEWOMAN')&&active('STR_HIDDEN_DESIRES_PREQ'));
 const g=grants.find(x=>x.event==='STR_SLAVE_CAUGHT_EVENT'&&x.verdict.kind!=='blocked'&&!x.verdict.unknown?.length&&!x.direct?.length);
 if(g){const j=s.actionCount();if(step({type:'eventItem',event:g.event,script:g.script,assumeOutcome:true},'damsel source')&&receive(damsel,g.event,j))lab(damsel);}
 if(active('STR_HIDDEN_DESIRES_PREQ')&&lab('STR_HIDDEN_DESIRES'))lab('STR_HOSTAGE_LOVER_OF_DR_X');
 assert(active('STR_GDX_010'));
 const duel='STR_LOC_GDX_DUEL',script='gdxDuelMission',doc='STR_DOCTOR_X',done='STR_LOC_GDX_DUEL_DONE';
 const duelRoutes=mapSpecimenRoutes(d,doc,1,s.current().month).filter(x=>x.evidence?.deployment===duel&&x.evidence?.script===script);

 if(duelRoutes.length===1){
  const e=duelRoutes[0].evidence;assert(e.placement==='deploymentLiveCapture'&&e.captureRank===20);
  if(step({type:'externalInputs',items:{[doc]:1},functions:[],funds:0,assumption:true,reason:'Conditional successful accessible GDX duel, permitted craft/crew/disc and intact live capture and containment assumed',mapLootEvidence:e},'duel live capture')){
   if(step({type:'missionResearch',deployment:duel,script,research:done,assumeOutcome:true},'duel victory'))lab(doc);
  }
 }

 const targets=['STR_WASTELAND_SORCERESS','STR_SISTER_VICTIM','STR_SISTER_VICTIM_RECRUITMENT','STR_MEIDO_OUTFIT','STR_SLAVE_MAID','STR_SLAVE_MAID_SUPER','STR_SMUGGLER_CATGIRL','STR_SLAVE_MAGICAL','STR_TIGER_TOURS','STR_HUMAN_NOBLEWOMAN','STR_DAMSEL_SACRIFICE','STR_HIDDEN_DESIRES_PREQ','STR_HIDDEN_DESIRES','STR_HOSTAGE_LOVER_OF_DR_X','STR_GDX_010','STR_LOC_GDX_DUEL_DONE','STR_DOCTOR_X','STR_GDX_011','STR_GDX_190','STR_HYPERWAVE_MYSTICISM'];
 const now=s.current(),record=s.exportRoute(),check=(id,pass)=>{assert(pass,id);checks.push({id,pass:true});};
 check('all_new_actions_accepted',attempts.every(x=>x.ok===true));check('all_goals_active',targets.every(active));check('exact_prior_prefix',JSON.stringify(record.steps.slice(0,238))===JSON.stringify(prior.steps));check('consumed_hostage_and_doctor',stock('STR_HOSTAGE_LOVER_OF_DR_X')===0&&stock(doc)===0);check('context',s.actionCount()===263&&now.researched.size===323&&now.funds===45000&&now.month===12&&now.difficulty===1&&stock('STR_GLAMOUR')===88&&!now.pendingFree&&missing.size===0);
 const frontier=['STR_GDX_012','STR_GDX_013','STR_GDX_014','STR_GDX_015','STR_GDX_016','STR_GDX_017','STR_GDX_018','STR_GDX_066','STR_DOCTOR_X_A35','STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_KNIGHT_DR_X','STR_DOCTOR_X_KNIGHT_50','STR_DOCTOR_X_KNIGHT_60','STR_GDX_121','STR_GDX_LAB_BLUEPRINT'].map(id=>({id,active:active(id),disabled:now.disabled.has(id),unmet:d.researchRules[id]?.dependencies?.filter(x=>!active(x)),needItem:d.researchRules[id]?.needItem,stock:stock(id),disables:d.researchRules[id]?.disables}));
 console.log(JSON.stringify({schema:'XPZ_B_GDX_HIDDEN_FRONTIER_V1',start:{actions:238,research:300,month:12,funds:45000,glamour:70},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,difficulty:now.difficulty,items:now.items,active:Object.fromEntries(targets.map(x=>[x,active(x)])),pending:now.pendingFree?.source??null},checks,attempts,frontier,record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],actualGameCertified:false,productionChanged:false,scope:'Existing twelve scoped proposals and indexed conditional research events/duel live-capture receipt. Duel craft, permitted crew, dazzling disc, success, live extraction, containment assumed; disc is not in tracked inventory. Other duel loot not credited, no native combat, exact timing, score or monthly economy certified. No new production patch.'}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
