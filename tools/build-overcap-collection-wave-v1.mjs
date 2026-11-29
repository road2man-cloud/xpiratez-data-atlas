// V185: stockpile magazines and sponsor tokens, complete the collection,
// then spend a single modeled research month on the next captain rank.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {restoreV184} from './build-overcap-weapon-research-wave-v1.mjs';
import {createWeaponResearchSupport,BOOK,KATA} from './atlas-overcap-forward-weapon-research-v1.mjs';
import {createBankSupport} from './atlas-overcap-forward-bounty-bank-v1.mjs';
import {createCaptainRankLedger} from './atlas-overcap-forward-captain-collection-ledger-v1.mjs';
import {data,rp,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {monthly,repeatEnemy,lock} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
const PRIOR='tools/data/overcap-weapon-research-wave-v1-994e4c90c62549a49ac6.json.gz';
const UI='public/data/soldier-forward-trait-progress-v184.json',OUT='public/data/soldier-forward-trait-progress-v185.json';
const BANK_PRIOR='tools/data/overcap-hybrid-contact-bank-v1-e47331f803b59d46e6bd.json.gz';
const FIN='STR_GUNS_N_AMMO_FINISHED',TROPHY='STR_TROPHY_GUN_FREAK',R4='STR_CAPTAINS_RANK_04',R5='STR_CAPTAINS_RANK_05',GUNSHOP='STR_CONTACT_GUN_EMPORIUM';
const PRIZES=['EAGLE','PEACEMAKER','BLACK_ADDER','HARPOON_CARBINE','OGRE_SHOTGUN','SILENCED_PISTOL','ASG12','JACK_FAVOR'].map(k=>'STR_BOUNTY_HUNTING_PRIZE_'+k);
const ENEMIES=[['STR_HUMAN_SHARP_GUY','STR_PISTOL_BM'],['STR_SECTOID_NAVIGATOR','STR_HUMAN_CARAPACE_ARMOR'],['STR_ACADEMY_STUDENT','STR_INDONESIA'],['STR_SECTOID_EXPLORER','STR_SC_WIRE'],['STR_RAIDER_BUZZARD','STR_GRAV_CORPSE']];
const active=(s,k)=>s.world.researched.has(k)&&!s.world.disabled.has(k),qty=(s,k)=>Number(s.world.items[k]||0),hash=s=>exactStateHash(s.world),fileSha=p=>sha(fs.readFileSync(p)),arr=x=>Array.isArray(x)?x:[];
function source(prior){
 const y=createRequire(import.meta.url)(process.env.XPZ_YAML_MODULE||'D:/xpiratez-data-atlas/node_modules/js-yaml'),root=process.env.XPZ_RULESET_DIR||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',sourceFiles={};
 function load(n){const b=fs.readFileSync(root+'/'+n);sourceFiles[n]=sha(b);assert.equal(sourceFiles[n],data.meta.source.rules.find(x=>x.file===n)?.sha256);return y.load(b.toString('utf8'),{json:true});}
 const p=load('Piratez.rul'),f=load('Piratez_Factions.rul'),e=load('Piratez_Events.rul');
 const archive='tools/headless-simulator/native/'+lock.archive;assert.equal(fileSha(archive),lock.archiveSha256);
 const cpp=n=>execFileSync('tar',['-xOf',archive,'./src/'+n],{maxBuffer:16*1024*1024}).toString('utf8');
 const saved=cpp('Savegame/SavedGame.cpp'),report=cpp('Geoscape/MonthlyReportState.cpp');
 const scoreEngineChecks={once:saved.includes('addResearchScore(currentQueueItem->getPoints())'),ledger:saved.includes('_researchScores.back() += score'),baseBonus:report.includes('getResearchScores().at(monthOffset) += 400')};
 scoreEngineChecks.all=Object.values(scoreEngineChecks).every(Boolean);assert(scoreEngineChecks.all);
 const points={},conflicts=[];for(const r of p.research){const v=r.points??0;assert(Number.isSafeInteger(v));if(Object.hasOwn(points,r.name)&&points[r.name]!==v)conflicts.push(r.name);points[r.name]=v;}
 const required=[BOOK,FIN,TROPHY,GUNSHOP,...PRIZES,...PRIZES.map(x=>x+'_PREQ'),...ENEMIES.flat(),...data.researchRules[BOOK].getOneFree,...data.researchRules[FIN].dependencies];
 const research=[...new Set(required)].map(id=>{const r=p.research.find(x=>x.name===id),idx=data.researchRules[id];assert(r&&idx,id);for(const k of ['requires','dependencies','unlocks','getOneFree','disables','reenables','requiresBaseFunc'])assert.deepEqual(arr(r[k]),arr(idx[k]),id+':'+k);assert.deepEqual(r.getOneFreeProtected||{},idx.getOneFreeProtected||{});return r;});
 const weapons=structuredClone(prior.proof);assert.equal(weapons.sourceMetadataSha256,data.meta.source.metadataSha256);
 const site='STR_LOC_RAT_BANK',mission=f.alienMissions.find(x=>x.type===site),deployment=f.alienDeployments.find(x=>x.type===site),script=f.missionScripts.find(x=>x.type==='RatBank'),race=f.alienRaces.find(x=>x.id===Object.keys(mission.raceWeights['0'])[0]);
 const unit=race.members[3],u=[...arr(f.units),...arr(p.units)].find(x=>x.type===unit);assert(u&&u.livingWeapon!==true);
 weapons.sites.push({mission,deployment,script,race,unitRules:[u],nonLivingUnits:[unit]});weapons.items.push(p.items.find(x=>x.type==='STR_DB_SHOTGUN'));
 const b=read(BANK_PRIOR);assert.equal(b.proofSha256,sha(JSON.stringify(b.proof)));
 const bank={...b.proof,sponsor:e.events.find(x=>x.name==='STR_DUMBASS_SPONSORS'),script:e.eventScripts.find(x=>x.type==='STR_DUMBASS_SPONSORS'),recipes:[...b.proof.recipes,...PRIZES.map(id=>{const r=p.manufacture.find(x=>x.name===id);assert(r);return r;})]};
 for(const r of bank.recipes)assert.deepEqual(r,p.manufacture.find(x=>x.name===r.name));
 const rankScripts=e.eventScripts.filter(r=>[R4,R5].includes(r.type)),rankEvents=e.events.filter(r=>[R4,R5].includes(r.name));
 return {schema:'ATLAS_COLLECTION_WAVE_SOURCE_V1',sourceMetadataSha256:data.meta.source.metadataSha256,sourceFiles,engineArchiveSha256:lock.archiveSha256,scoreEngineChecks,engineScoreFiles:{saved:sha(saved),monthly:sha(report)},points,conflicts:[...new Set(conflicts)],research,weapons,bank,rankScripts,rankEvents};
}
function context(priorPath,proof,proofHash){
 assert.equal(proofHash,sha(JSON.stringify(proof)));assert.equal(proof.engineArchiveSha256,lock.archiveSha256);
 const seed=restoreV184(priorPath).s,w=createWeaponResearchSupport(data,rp,proof.weapons,proofHash),bank=createBankSupport(data,rp,proof.bank,proofHash),rank=createCaptainRankLedger(data,rp,proof,proofHash);
 function step(st,a){const {s,l}=st;let n;
  if(a.type==='sourceMonthlyBoundary')n=monthly.advance(s,a);
  else if(a.type==='conditionalSufficientFunds')n=w.fund(s,a);
  else if(a.type==='conditionalWeaponSampleRecovery')n=w.recover(s,a);
  else if(['sourceBankSponsorEvent','sourceBankTokenExchange'].includes(a.type))n=bank.apply(s,a);
  else if(a.type==='sourceMonthlyItemEvent')n=repeatEnemy.apply(s,a);
  else if(a.type==='conditionalCaptainRankReward')n=rank.award(s,l,a);
  else n=rp.research(s,a);
  return {s:n,l:rank.observe(l,s,n,a)};
 }
 const start=()=>({s:seed,l:rank.begin(seed)});
 function replay(actions){let st=start();for(const a of actions)st=step(st,a);assert.deepEqual(st.s.actions.slice(seed.actions.length),actions);assert(rp.settled(st.s));return st;}
 return {seed,w,bank,rank,step,start,replay};
}
export function restoreV185(path){const r=read(path);assert.equal(r.schema,'ATLAS_COLLECTION_WAVE_V1');assert.equal(r.priorSha256,fileSha(r.priorPath));const c=context(r.priorPath,r.proof,r.proofSha256),st=c.replay(r.actions);assert.equal(hash(st.s),r.continuation.stateHash);assert.deepEqual(st.l,r.scoreLedger);assert.equal(st.s.assumedFunding||0,r.continuation.assumedFunding);return {s:st.s,ledger:st.l,report:r,context:c};}
function build(){
 const base=restoreV184(PRIOR),proof=source(base.report),proofSha256=sha(JSON.stringify(proof)),c=context(PRIOR,proof,proofSha256),ui=read(UI),seed=c.seed;
 assert.equal(ui.profileWeaponResearchSourceSha256,fileSha(PRIOR));assert.equal(ui.profileWeaponResearch.stateHash,hash(seed));
 let st=c.start();const attempts=[],milestones=[];
 const state=()=>st.s,apply=(a)=>{st=c.step(st,a);return st.s;};
 function advance(){return apply(monthly.advance(state()).actions.at(-1));}
 function settle(wanted=null){for(let i=0;!rp.settled(state());i++){assert(i<100);const opts=rp.options(state());let o;
  if(state().world.pendingFree){o=wanted?opts.find(x=>x.action.type==='freeResearch'&&x.action.research===wanted):opts.find(x=>x.action.type==='freeResearch'&&!arr(data.researchRules[x.action.research]?.disables).length&&!arr(data.researchRules[x.action.research]?.reenables).length);assert(o,'Free outcome not offered: '+wanted);}
  else o=opts.find(x=>x.action.type==='sourceResearchDelivery');assert(o,'Delivery not offered');apply(o.action);}
 }
 function lab(id,wanted=null,repeat=false){if(active(state(),id)&&!repeat)return;const o=rp.options(state()).find(x=>['research','repeatResearch'].includes(x.action.type)&&x.action.id===id);assert(o,'Research not offered: '+id);apply(o.action);settle(wanted);if(wanted)assert(active(state(),wanted),'Selected reward inactive');}
 function run(label,fn){const old=st,n=state().actions.length;try{fn();assert(rp.settled(state()));milestones.push({label,actions:state().actions.length-n,stateHash:hash(state()),month:state().world.month,score:st.l.subtotal});return true;}catch(e){st=old;attempts.push({label,reason:String(e.message)});return false;}}
 function recover(site,claims){advance();apply(c.w.recoveryOption(state(),site,claims));}
 function money(cost,reason){const n=Math.max(0,cost-state().world.funds);if(n)apply(c.w.fundingOption(state(),n,reason));}
 function sponsor(){money(-proof.bank.sponsor.funds,'Source sponsor event fee');advance();const a=c.bank.sponsorOption(state());assert(a,'Sponsor not offered');apply(a);settle();}
 function enemy(id){advance();const o=repeatEnemy.options(state(),id)[0];assert(o,'Enemy sample not offered: '+id);apply(o.action);settle();}
 const bookRule=data.researchRules[BOOK],finishRule=data.researchRules[FIN];
 const missingBookBefore=bookRule.getOneFree.filter(k=>!active(seed,k));
 const missingFinishBefore=finishRule.dependencies.filter(k=>!active(seed,k));
 // Reserve books and bounty tokens before opening a new research scoring month.
 const bookBudget=missingBookBefore.length+1;
 for(let i=0;i<bookBudget;i++)if(qty(state(),BOOK)<bookBudget){if(!run('Magazine reserve '+(i+1),()=>recover('STR_LOC_CRACKHOUSE',[{rank:5,item:BOOK,set:4}])))break;}
 const tokenTargets={};for(const id of PRIZES.filter(k=>!active(state(),k))){const r=proof.bank.recipes.find(x=>x.name===id);for(const [k,n] of Object.entries(r.requiredItems))tokenTargets[k]=(tokenTargets[k]||0)+n;}
 for(let i=0;i<100&&Object.entries(tokenTargets).some(([k,n])=>qty(state(),k)<n);i++){if(!run('Sponsor reserve '+(i+1),sponsor))break;}
 if(!active(state(),'STR_DB_SHOTGUN')&&!qty(state(),'STR_DB_SHOTGUN'))run('DB shotgun sample',()=>recover('STR_LOC_RAT_BANK',[{rank:3,item:'STR_DB_SHOTGUN',set:3}]));
 for(const [id,target] of ENEMIES)if(!active(state(),target)&&!qty(state(),id))run('Sample for '+target,()=>enemy(id));
 run('Open concentrated research month',advance);
 const batchMonth=state().world.month;
 // Prizes are processed in their genuine prerequisites order. No token granted by cash.
 for(const id of PRIZES)if(!active(state(),id))run(id,()=>{
  if(!qty(state(),id)){const a=c.bank.exchangeOption(state(),id,1);assert(a,'Bounty exchange not offered');apply(a);}
  lab(id);
 });
 for(const [id,target] of ENEMIES)if(!active(state(),target)&&qty(state(),id))run('Research '+target,()=>lab(id,target,active(state(),id)));
 if(!active(state(),'STR_DB_SHOTGUN'))run('STR_DB_SHOTGUN',()=>lab('STR_DB_SHOTGUN'));
 // One actual source magazine is consumed per selected free discovery.
 for(let i=0;i<bookBudget&&qty(state(),BOOK)>0;i++){
  const remain=bookRule.getOneFree.filter(k=>!active(state(),k)&&!state().world.disabled.has(k));
  if(!remain.length)break;
  const wanted=remain.sort((a,b)=>c.rank.points(b)-c.rank.points(a)||a.localeCompare(b))[0];
  if(!run('Magazine -> '+wanted,()=>{const q=qty(state(),BOOK);lab(BOOK,wanted,true);assert.equal(qty(state(),BOOK),q-1);}))break;
 }
 for(const id of ['STR_OLD_PISTOL_2','STR_OLD_PISTOL_CLIP_MAGNUM',GUNSHOP,'STR_PERSONAL_LABS','STR_OPTRONICS_BASICS','STR_TINKERING','STR_SAW_GYRO'])if(!active(state(),id))run(id,()=>lab(id));
 if(!active(state(),FIN)&&finishRule.dependencies.every(k=>active(state(),k)))run(FIN,()=>lab(FIN));
 if(active(state(),FIN)&&!active(state(),TROPHY))run('Protected gun trophy',()=>{const q=qty(state(),BOOK);assert(q>0);lab(BOOK,TROPHY,true);assert.equal(qty(state(),BOOK),q-1);});
 // Only spend additional ordinary research if rank 4 is still below threshold.
 for(let i=0;i<40&&st.l.subtotal+400<5000;i++){
  const candidates=rp.options(state()).filter(o=>o.action.type==='research'&&data.researchRules[o.action.id]&&!arr(data.researchRules[o.action.id].disables).length&&!arr(data.researchRules[o.action.id].reenables).length&&Object.hasOwn(proof.points,o.action.id)&&!proof.conflicts.includes(o.action.id)&&proof.points[o.action.id]>0).sort((a,b)=>proof.points[b.action.id]-proof.points[a.action.id]||a.action.id.localeCompare(b.action.id));
  let ok=false;for(const o of candidates.slice(0,8)){const score=st.l.subtotal;if(run('Rank 4 additional '+o.action.id,()=>{lab(o.action.id);assert(st.l.subtotal>score,'No positive score');})){ok=true;break;}}if(!ok)break;
 }
 const batchScore={month:batchMonth,researchAndEventScore:st.l.subtotal,baseBonus:400,modelScore:st.l.subtotal+400,minimum:5000,entries:st.l.entries};
 if(!active(state(),R4)&&batchScore.modelScore>=5000)run('Captain rank 4',()=>{advance();const a=c.rank.option(state(),st.l,R4);assert(a,'Rank 4 gate unavailable');apply(a);settle();});
 const s=state(),actions=s.actions.slice(seed.actions.length),replayed=c.replay(actions);
 assert.equal(hash(replayed.s),hash(s));assert.deepEqual(replayed.l,st.l);assert.equal(replayed.s.assumedFunding||0,s.assumedFunding||0);
 const newResearch=[...s.world.researched].filter(k=>active(s,k)&&!active(seed,k)).sort();
 const missing=id=>{const r=data.researchRules[id];return {id,active:active(s,id),missingDependencies:arr(r.dependencies).filter(k=>!active(s,k)),missingRequires:arr(r.requires).filter(k=>!active(s,k)),missingFunctions:arr(r.requiresBaseFunc).filter(k=>!s.world.baseFunctions.has(k)),missingSample:!active(s,id)&&r.needItem&&!qty(s,r.neededItem||id)?r.neededItem||id:null};};
 const blockers=[KATA,FIN,TROPHY,GUNSHOP,'STR_CONTACT_DR_WANG',R4,R5,'STR_SAW_GYRO','STR_TINKERING','STR_PERSONAL_LABS','STR_GRAV_CORPSE',...PRIZES].map(missing);
 for(const id of [R4,R5]){const b=blockers.find(r=>r.id===id),r=proof.rankScripts.find(r=>r.type===id);b.eventTriggers=Object.entries(r.researchTriggers).filter(([k,v])=>active(s,k)!==v).map(([id,expected])=>({id,expected}));b.minimumScore=r.minScore;}
 const summary={preservedGoals:ui.preservedGoals,preservedGroups:ui.groups.length,preservedBranches:ui.branches.length,newResearch:newResearch.length,newActions:actions.length,bookMissingBefore:missingBookBefore.length,bookMissingAfter:bookRule.getOneFree.filter(k=>!active(s,k)).length,bookTotal:bookRule.getOneFree.length,finishBefore:finishRule.dependencies.length-missingFinishBefore.length,finishAfter:finishRule.dependencies.filter(k=>active(s,k)).length,finishTotal:finishRule.dependencies.length,bookRecoveries:actions.filter(a=>a.type==='conditionalWeaponSampleRecovery'&&a.claims.some(x=>x.item===BOOK)).length,bookConsumed:qty(seed,BOOK)+actions.filter(a=>a.type==='conditionalWeaponSampleRecovery'&&a.claims.some(x=>x.item===BOOK)).length-qty(s,BOOK),sponsorEvents:actions.filter(a=>a.type==='sourceBankSponsorEvent').length,prizes:PRIZES.filter(k=>active(s,k)&&!active(seed,k)),trophy:active(s,TROPHY),rank4:active(s,R4),rank5:active(s,R5),rank4Score:batchScore.modelScore,kata:active(s,KATA),kataPrerequisites:data.researchRules[KATA].dependencies.filter(k=>active(s,k)).length,kataTotal:data.researchRules[KATA].dependencies.length,assumedFunding:(s.assumedFunding||0)-(seed.assumedFunding||0),finalAdmission:0};
 const snap=x=>({stateHash:hash(x),month:x.world.month,balance:x.world.funds,assumedFunding:x.assumedFunding||0,earnedIncome:x.income-(x.assumedFunding||0),procurement:x.procurement,careerSpend:x.careerSpend,stock:{...x.world.items},functions:[...x.world.baseFunctions].sort(),activeResearch:[...x.world.researched].filter(k=>active(x,k)).sort()});
 const report={schema:'ATLAS_COLLECTION_WAVE_V1',priorPath:PRIOR,priorSha256:fileSha(PRIOR),proof,proofSha256,seed:snap(seed),continuation:snap(s),actions,trace:s.trace.slice(seed.trace.length),scoreLedger:st.l,batchScore,milestones,attempts,blockers,newResearch,summary,policy:{moneySufficient:true,assumedFundingNotEarned:true,materialsNotWaived:true},scope:'Source-bound conditional magazine and sponsor occurrences. All selected outcomes and research completion inside the scoring month remain conditional. Native elapsed time, combat, regional net score, payroll, and event RNG unverified. No final admission.',actualGameCertified:false,finalAdmission:false};
 const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-collection-wave-v1-'+sha(bytes).slice(0,20)+'.json.gz';
 if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
 ui.profileCollectionVersion=185;ui.profileCollection={summary,blockers,newResearch,attempts,seedHash:hash(seed),stateHash:hash(s),month:s.world.month,balance:s.world.funds,batchScore:{...batchScore,entries:undefined},policy:report.policy,actualGameCertified:false,finalAdmission:false};ui.profileCollectionSource=out;ui.profileCollectionSourceSha256=sha(bytes);
 for(const k of ['goals','groups','branches','profileTrainingRoutes','profileGrowthRoutes','profilePromotionRoutes','profileWeaponResearch'])assert.deepEqual(ui[k],read(UI)[k]);
 const u=JSON.stringify(ui)+'\n';if(fs.existsSync(OUT))assert.equal(fs.readFileSync(OUT,'utf8'),u);else fs.writeFileSync(OUT,u,{flag:'wx'});
 console.log(JSON.stringify({out,output:OUT,summary,attempts,blockers:blockers.filter(x=>!x.active&&[KATA,FIN,TROPHY,GUNSHOP,R4,R5,'STR_CONTACT_DR_WANG','STR_TINKERING','STR_SAW_GYRO'].includes(x.id)),month:s.world.month,balance:s.world.funds,score:batchScore.modelScore}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build();
