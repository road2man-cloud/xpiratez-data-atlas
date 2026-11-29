// V184: independent Loknar continuation, gun-literature research and money policy.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {restoreV182} from './build-overcap-profile-gate-growth-v1.mjs';
import {createWeaponResearchSupport,BOOK,KATA} from './atlas-overcap-forward-weapon-research-v1.mjs';
import {data,rp,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {monthly,lock} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
const PRIOR='tools/data/overcap-profile-gate-growth-v1-51576450845869a50318.json.gz';
const UI='public/data/soldier-forward-trait-progress-v183.json',OUT='public/data/soldier-forward-trait-progress-v184.json';
const PARENT='v182-loknar',TRAITORS='STR_LOC_TRAITORS',CRACK='STR_LOC_CRACKHOUSE';
const BOOK_TARGETS=['STR_SMG','STR_SPORTS_RIFLE','STR_VARMINT_RIFLE','STR_SAW','STR_MINIGUN','STR_COMBAT_SHOTGUN','STR_GRENADE_LAUNCHER'];
const LAB_TARGETS=['STR_SHOTGUN_PA','STR_HUNTING_RIFLE','STR_SHOTGUN_FIST','STR_BABY_BOOMER','STR_SMG_SPIKED','STR_HUNTING_RIFLE_ADV','STR_AMMO_MANUFACTURING_2','STR_HEAVY_WEAPONS_SUMMARY','STR_EXPLOSIVES_SUMMARY','STR_SC_WIRE','STR_PERSONAL_LABS'];
const TRACKED=[KATA,'STR_GUNS_N_AMMO_FINISHED','STR_TROPHY_GUN_FREAK','STR_CONTACT_DR_WANG','STR_CAPTAINS_RANK_04','STR_CAPTAINS_RANK_05','STR_SAW_GYRO','STR_GRAV_CORPSE','STR_PERSONAL_LABS','STR_INDONESIA','STR_BOUNTY_HUNTING_PRIZE_JACK_FAVOR',...BOOK_TARGETS,...LAB_TARGETS];
const active=(s,k)=>s.world.researched.has(k)&&!s.world.disabled.has(k),qty=(s,k)=>Number(s.world.items[k]||0),hash=s=>exactStateHash(s.world),fileSha=p=>sha(fs.readFileSync(p)),arr=x=>Array.isArray(x)?x:[];
function source(){
 const y=createRequire(import.meta.url)(process.env.XPZ_YAML_MODULE||'D:/xpiratez-data-atlas/node_modules/js-yaml'),root=process.env.XPZ_RULESET_DIR||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',sourceFiles={};
 function load(n){const b=fs.readFileSync(root+'/'+n);sourceFiles[n]=sha(b);assert.equal(sourceFiles[n],data.meta.source.rules.find(x=>x.file===n)?.sha256);return y.load(b.toString('utf8'),{json:true});}
 const p=load('Piratez.rul'),f=load('Piratez_Factions.rul'),e=load('Piratez_Events.rul');
 const levels=f.alienItemLevels||p.alienItemLevels;assert(Array.isArray(levels)&&levels.length);
 const archive='tools/headless-simulator/native/'+lock.archive;assert.equal(fileSha(archive),lock.archiveSha256);
 const engine=execFileSync('tar',['-xOf',archive,'./src/Battlescape/BattlescapeGenerator.cpp'],{maxBuffer:16*1024*1024});
 const text=engine.toString('utf8'),engineChecks={lateMonthClamp:text.includes('getAlienItemLevels().size() - 1'),randomLevel:text.includes('at(RNG::generate(0,9))'),slotClamp:text.includes('itemLevel = dd.itemSets.size() - 1'),nonLiving:text.includes('if (!rule->isLivingWeapon())')};
 engineChecks.all=Object.values(engineChecks).every(Boolean);assert(engineChecks.all);
 const sites=[[TRAITORS,'traitorsAtLarge'],[CRACK,'CrackHouse']].map(([id,scriptId])=>{
  const mission=f.alienMissions.find(x=>x.type===id),deployment=f.alienDeployments.find(x=>x.type===id),script=f.missionScripts.find(x=>x.type===scriptId),race=f.alienRaces.find(x=>x.id===Object.keys(mission.raceWeights['0'])[0]);
  assert(mission&&deployment&&script&&race);
  const unitIds=id===TRAITORS?[race.members[8],race.members[3]]:[race.members[5]];
  const unitRules=unitIds.map(id=>{const u=[...arr(f.units),...arr(p.units)].find(x=>x.type===id);assert(u,'Missing unit '+id);assert(u.livingWeapon!==true);return u;});
  return {mission,deployment,script,race,unitRules,nonLivingUnits:unitIds};
 });
 const researchIds=[...new Set([BOOK,'STR_GUN_SHOPPING',...TRACKED])];
 const research=researchIds.map(id=>{const r=p.research.find(x=>x.name===id),idx=data.researchRules[id];assert(r&&idx,id);for(const k of ['requires','dependencies','unlocks','getOneFree','disables','reenables','requiresBaseFunc'])assert.deepEqual(arr(r[k]),arr(idx[k]),id+':'+k);assert.deepEqual(r.getOneFreeProtected||{},idx.getOneFreeProtected||{});assert.equal(r.needItem??false,idx.needItem);assert.equal(r.destroyItem??false,idx.destroyItem);return r;});
 const items=[BOOK,'STR_SHOTGUN_PA','STR_HUNTING_RIFLE','STR_SC_WIRE'].map(id=>{const r=p.items.find(x=>x.type===id);assert(r,id);return r;});
 const rankScripts=e.eventScripts.filter(r=>['STR_CAPTAINS_RANK_04','STR_CAPTAINS_RANK_05'].includes(r.type));assert.equal(rankScripts.length,2);
 const book=research.find(r=>r.name===BOOK);assert.equal(book.getOneFree.length,79);assert(BOOK_TARGETS.every(k=>book.getOneFree.includes(k)));
 assert.deepEqual(book.getOneFreeProtected,{STR_GUNS_N_AMMO_FINISHED:['STR_TROPHY_GUN_FREAK']});
 return {schema:'ATLAS_WEAPON_RESEARCH_SOURCE_V1',sourceMetadataSha256:data.meta.source.metadataSha256,sourceFiles,engineArchiveSha256:lock.archiveSha256,engineFileSha256:sha(engine),engineChecks,alienItemLevels:levels,sites,research,items,rankScripts};
}
function context(priorPath,proof,proofSha256){
 assert.equal(proofSha256,sha(JSON.stringify(proof)));assert.equal(proof.engineArchiveSha256,lock.archiveSha256);
 const seed=restoreV182(priorPath,PARENT).s,ad=createWeaponResearchSupport(data,rp,proof,proofSha256);
 function apply(s,a){
  if(a.type==='sourceMonthlyBoundary')return monthly.advance(s,a);
  if(a.type==='conditionalSufficientFunds')return ad.fund(s,a);
  if(a.type==='conditionalWeaponSampleRecovery')return ad.recover(s,a);
  return rp.research(s,a);
 }
 function replay(s,actions){const n=s.actions.length;for(const a of actions)s=apply(s,a);assert.deepEqual(s.actions.slice(n),actions);assert(rp.settled(s));return s;}
 return {seed,ad,apply,replay};
}
export function restoreV184(path){const r=read(path);assert.equal(r.schema,'ATLAS_WEAPON_RESEARCH_WAVE_V1');assert.equal(r.priorSha256,fileSha(r.priorPath));const c=context(r.priorPath,r.proof,r.proofSha256);assert.equal(hash(c.seed),r.seed.stateHash);const s=c.replay(c.seed,r.actions);assert.equal(hash(s),r.continuation.stateHash);assert.equal(s.assumedFunding||0,r.continuation.assumedFunding);return {s,report:r,context:c};}
function build(){
 const proof=source(),proofSha256=sha(JSON.stringify(proof)),c=context(PRIOR,proof,proofSha256),seed=c.seed,ui=read(UI);
 assert.equal(ui.profileGrowthSourceSha256,fileSha(PRIOR));assert.equal(ui.profileGrowthRoutes.find(r=>r.id===PARENT).stateHash,hash(seed));
 let s=seed;const attempts=[],milestones=[];
 function commit(label,fn){try{const n=fn(s);assert(rp.settled(n));milestones.push({label,actions:n.actions.length-s.actions.length,stateHash:hash(n)});s=n;return true;}catch(e){attempts.push({label,reason:String(e.message)});return false;}}
 function settle(n,wanted=null){for(let i=0;!rp.settled(n);i++){assert(i<100,'Unsettled reward');const opts=rp.options(n);let o;if(n.world.pendingFree){o=wanted?opts.find(x=>x.action.type==='freeResearch'&&x.action.research===wanted):opts.find(x=>x.action.type==='freeResearch'&&!arr(data.researchRules[x.action.research]?.disables).length);assert(o,'Required free research not offered: '+wanted);}else o=opts.find(x=>x.action.type==='sourceResearchDelivery');assert(o,'Required delivery not offered');n=rp.research(n,o.action);}return n;}
 function lab(n,id,wanted=null){if(active(n,id)&&id!==BOOK)return n;const a=rp.options(n).find(x=>['research','repeatResearch'].includes(x.action.type)&&x.action.id===id);assert(a,'Research not offered: '+id);return settle(rp.research(n,a.action),wanted);}
 function recover(n,site,claims){n=monthly.advance(n);return c.ad.recover(n,c.ad.recoveryOption(n,site,claims));}
 function ensureMoney(n,cost,reason){assert(Number.isSafeInteger(cost)&&cost>=0);const shortage=Math.max(0,cost-n.world.funds);return shortage?c.ad.fund(n,c.ad.fundingOption(n,shortage,reason)):n;}
 commit('Traitor site: two source weapon samples',n=>recover(n,TRAITORS,[{rank:8,item:'STR_SHOTGUN_PA',set:3},{rank:3,item:'STR_HUNTING_RIFLE',set:4}]));
 for(const id of ['STR_SHOTGUN_PA','STR_HUNTING_RIFLE','STR_SHOTGUN_FIST','STR_BABY_BOOMER'])if(!active(s,id))commit(id,n=>lab(n,id));
 for(const id of BOOK_TARGETS)if(!active(s,id))commit('Guns & Ammo -> '+id,n=>{
  const old=qty(n,BOOK);n=recover(n,CRACK,[{rank:5,item:BOOK,set:4}]);assert.equal(qty(n,BOOK),old+1);
  n=lab(n,BOOK,id);assert(active(n,id),'Expected free outcome not applied');assert.equal(qty(n,BOOK),old,'Magazine not consumed');return n;
 });
 for(const id of LAB_TARGETS.filter(x=>!['STR_SC_WIRE','STR_PERSONAL_LABS'].includes(x)))if(!active(s,id))commit(id,n=>lab(n,id));
 if(!active(s,'STR_SC_WIRE'))commit('SC wire purchase and research',n=>{
  const o=rp.options(n).find(x=>x.action.type==='sourceBuySample'&&x.action.id==='STR_SC_WIRE'&&x.action.count===1);assert(o,'Wire purchase not offered');
  const raw=proof.items.find(x=>x.type==='STR_SC_WIRE'),buy=data.forwardSupply.buys.STR_SC_WIRE;
  assert.equal(raw.costBuy,buy.cost);assert.deepEqual(raw.requiresBuy,buy.requires);
  n=ensureMoney(n,buy.cost,'SC wire sample');n=rp.research(n,o.action);return lab(n,'STR_SC_WIRE');
 });
 if(!active(s,'STR_PERSONAL_LABS'))commit('Personal labs research',n=>lab(n,'STR_PERSONAL_LABS'));
 const f=data.forwardSupply.facilities.STR_PERSONAL_LABS;
 if(!s.world.facilities.has(f.id)&&f.research.every(k=>active(s,k))&&f.requires.every(k=>s.world.baseFunctions.has(k)))commit('Personal labs construction',n=>{
  n=ensureMoney(n,f.cost,'Personal labs construction');const o=rp.options(n).find(x=>x.action.type==='sourceBuildFacility'&&x.action.id===f.id);assert(o);return rp.research(n,o.action);
 });
 assert(!active(s,KATA)||active(s,'STR_CAPTAINS_RANK_05'));
 const actions=s.actions.slice(seed.actions.length),check=c.replay(seed,actions);assert.equal(hash(check),hash(s));assert.equal(check.income,s.income);assert.equal(check.assumedFunding||0,s.assumedFunding||0);
 const missing=id=>{const r=data.researchRules[id];return {id,active:active(s,id),disabled:s.world.disabled.has(id),missingDependencies:arr(r.dependencies).filter(k=>!active(s,k)),missingRequires:arr(r.requires).filter(k=>!active(s,k)),missingFunctions:arr(r.requiresBaseFunc).filter(k=>!s.world.baseFunctions.has(k)),missingSample:!active(s,id)&&r.needItem&&!qty(s,r.neededItem||id)?r.neededItem||id:null};};
 const before=missing(KATA);before.active=active(seed,KATA);before.missingDependencies=data.researchRules[KATA].dependencies.filter(k=>!active(seed,k));
 const blockers=[...new Set([KATA,'STR_GUNS_N_AMMO_FINISHED','STR_TROPHY_GUN_FREAK','STR_CONTACT_DR_WANG','STR_CAPTAINS_RANK_04','STR_CAPTAINS_RANK_05','STR_SAW_GYRO','STR_GRAV_CORPSE','STR_PERSONAL_LABS','STR_INDONESIA','STR_BOUNTY_HUNTING_PRIZE_JACK_FAVOR'])].map(missing);
 const newResearch=[...s.world.researched].filter(k=>active(s,k)&&!active(seed,k)).sort();
 const snap=n=>({stateHash:hash(n),month:n.world.month,balance:n.world.funds,assumedFunding:n.assumedFunding||0,earnedIncome:n.income-(n.assumedFunding||0),procurement:n.procurement,careerSpend:n.careerSpend,stock:{...n.world.items},functions:[...n.world.baseFunctions].sort(),activeResearch:[...n.world.researched].filter(k=>active(n,k)).sort()});
 const summary={preservedGoals:ui.preservedGoals,preservedGroups:ui.groups.length,preservedBranches:ui.branches.length,newResearch:newResearch.length,newActions:actions.length,bookRecoveries:actions.filter(a=>a.type==='conditionalWeaponSampleRecovery'&&a.site===CRACK).length,bookOutcomes:BOOK_TARGETS.filter(k=>active(s,k)&&!active(seed,k)),directPrerequisitesBefore:data.researchRules[KATA].dependencies.length-before.missingDependencies.length,directPrerequisitesAfter:data.researchRules[KATA].dependencies.filter(k=>active(s,k)).length,directPrerequisitesTotal:data.researchRules[KATA].dependencies.length,kata:active(s,KATA),personalLabs:active(s,'STR_PERSONAL_LABS'),studyFunction:s.world.baseFunctions.has('STUDY'),assumedFunding:s.assumedFunding||0,finalAdmission:0};
 const report={schema:'ATLAS_WEAPON_RESEARCH_WAVE_V1',priorPath:PRIOR,priorSha256:fileSha(PRIOR),parentRoute:PARENT,proof,proofSha256,seed:snap(seed),continuation:snap(s),actions,trace:s.trace.slice(seed.trace.length),milestones,attempts,blockers,newResearch,summary,policy:{moneySufficient:true,assumedCashSeparateFromEarnedIncome:true,noMaterialOrResearchGrant:true},scope:'Selected source-backed mission/equipment/free-research outcomes, one recovery per modeled month; native battle and RNG not certified; cash constraints waived only via explicit assumed funding. No final training admission.',actualGameCertified:false,finalAdmission:false};
 const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-weapon-research-wave-v1-'+sha(bytes).slice(0,20)+'.json.gz';
 if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
 ui.profileWeaponResearchVersion=184;ui.profileWeaponResearch={summary,blockers,newResearch,attempts,seedHash:hash(seed),stateHash:hash(s),month:s.world.month,balance:s.world.funds,policy:report.policy,finalAdmission:false,actualGameCertified:false};ui.profileWeaponResearchSource=out;ui.profileWeaponResearchSourceSha256=sha(bytes);
 for(const k of ['goals','groups','branches','profileTrainingRoutes','profileGrowthRoutes','profilePromotionRoutes'])assert.deepEqual(ui[k],read(UI)[k]);
 const u=JSON.stringify(ui)+'\n';if(fs.existsSync(OUT))assert.equal(fs.readFileSync(OUT,'utf8'),u);else fs.writeFileSync(OUT,u,{flag:'wx'});
 console.log(JSON.stringify({out,output:OUT,summary,newResearch,attempts,blockers:blockers.filter(x=>[KATA,'STR_SAW_GYRO','STR_CONTACT_DR_WANG','STR_PERSONAL_LABS'].includes(x.id)),month:s.world.month,balance:s.world.funds}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build();
