// V179: exact V178 continuation, contact prerequisites and bank favor production.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {restoreV176} from './build-overcap-hybrid-culture-wave-v1.mjs';
import {createNewspaperWitness} from './atlas-overcap-forward-newspaper-v1.mjs';
import {createMonthlyResearchReward} from './atlas-overcap-forward-monthly-research-reward-v1.mjs';
import {createBankSupport,BANK,SHOT,BRIEF,TOKEN} from './atlas-overcap-forward-bounty-bank-v1.mjs';
import {data,rp,receipt,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {monthly,repeatEnemy,repeatCash,settle,lock} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
const PRIOR='tools/data/overcap-hybrid-academy-medicine-v1-6d1b373754f394539ffd.json.gz',UI='public/data/soldier-forward-trait-progress-v178.json',BULK='tools/data/overcap-forward-bulk-normalization-v3-f332fe05e2e4b74e9eff.json.gz';
const GUARD='STR_INTERROGATION',KNOW='STR_ACADEMY_MED_KNOWHOW',MUT='STR_MUTANT_PHYSIOLOGY',MEDIC='STR_SECTOID_MEDIC',COOK='STR_COOKING_EVENT_RECIPES',LAP='STR_LAPUTA',RANK='STR_CAPTAINS_RANK_03',SP='STR_DUMBASS_SPONSORS';
const GUN='STR_CRAFT_WEAPONS_SUMMARY',AUX='STR_CRAFT_AUXILARY_SYSTEMS',DET='STR_HIDEOUT_DETECTOR',CAR='STR_CONTACT_CAR_THIEVES',WEAP='STR_WE_NEED_CRAFT_WEAPONS',SMUG='STR_CONTACT_SMUGGLERS',DEAL='STR_CONTACT_DEALERS',DOLLAR='STR_DOLLAR_BRIEFCASE',SOLDIER='STR_SECTOID_SOLDIER';
const arr=x=>Array.isArray(x)?x:[],active=(s,k)=>s.world.researched.has(k)&&!s.world.disabled.has(k),qty=(s,k)=>Number(s.world.items[k]||0),hash=s=>receipt(s).stateHash,fileSha=p=>sha(fs.readFileSync(p));
function cookAdapter(p){const indexed={id:COOK,raw:p.cook.event,scripts:p.cook.scripts.map(sc=>({id:sc.type,conditions:Object.fromEntries(['firstMonth','lastMonth','executionOdds','minDifficulty','maxDifficulty'].filter(k=>sc[k]!==undefined).map(k=>[k,sc[k]])),triggerMaps:{researchTriggers:Object.entries(sc.researchTriggers||{}).map(([id,value])=>({id,value}))},eventWeights:Object.entries(sc.eventWeights).map(([bucket,v])=>({bucket,entries:Object.entries(v).map(([eventId,weight])=>({eventId,weight})),totalWeight:Object.values(v).reduce((a,b)=>a+b,0)}))}))};
 return createMonthlyResearchReward(data,rp,monthly,indexed,{kind:'RAW_RULESET_SHA256_BOUND',files:p.sourceFiles,proofSha256:sha(JSON.stringify(p))});}
export function restoreV178(){
 const prior=read(PRIOR),v177=read(prior.priorPath);
 assert.equal(prior.priorSha256,fileSha(prior.priorPath));assert.equal(prior.proofSha256,sha(JSON.stringify(prior.proof)));assert.equal(v177.proofSha256,sha(JSON.stringify(v177.proof)));
 let s=restoreV176(v177.priorPath,'culture');assert.equal(hash(s),v177.seed.stateHash);const news=createNewspaperWitness(v177.proof,rp);
 for(const a of v177.actions)s=a.type==='sourceMonthlyBoundary'?monthly.advance(s,a):a.type.startsWith('sourceNewspaper')?news.apply(s,a):rp.research(s,a);
 assert.equal(hash(s),v177.continuation.stateHash);assert.equal(hash(s),prior.seed.stateHash);
 const cook=cookAdapter(prior.proof);
 for(const a of prior.actions)s=a.type==='sourceMonthlyBoundary'?monthly.advance(s,a):a.type==='sourceMonthlyItemEvent'&&a.event===repeatEnemy.id?repeatEnemy.apply(s,a):a.type==='sourceMonthlyResearchReward'&&a.event===COOK?cook.apply(s,a):rp.research(s,a);
 assert.equal(hash(s),prior.continuation.stateHash);assert.equal(read(UI).branches.find(b=>b.id==='culture').stateHash,hash(s));return s;
}
function source(){
 const root=process.env.XPZ_RULESET_DIR||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',y=createRequire(import.meta.url)(process.env.XPZ_YAML_MODULE||'D:/xpiratez-data-atlas/node_modules/js-yaml'),sourceFiles={};
 function load(name){const bytes=fs.readFileSync(root+'/'+name);sourceFiles[name]=sha(bytes);assert.equal(sourceFiles[name],data.meta.source.rules.find(x=>x.file===name)?.sha256);return y.load(bytes.toString('utf8'),{json:true});}
 const p=load('Piratez.rul'),e=load('Piratez_Events.rul'),pick=(rows,id)=>{const x=rows.find(x=>(x.name||x.type||x.id)===id);assert(x,id);return x;};
 const rules=[GUN,AUX,DET,CAR,WEAP,SMUG,DEAL,DOLLAR,LAP,SOLDIER,MEDIC,RANK,GUARD,KNOW,MUT,SHOT,BANK,BANK+'_PREQ','STR_ANY_BASIC_TROPHY_UNLOCKED'].map(id=>pick(p.research,id));
 for(const r of rules){const x=data.researchRules[r.name];assert(x);for(const k of ['dependencies','requires','requiresBaseFunc','unlocks','getOneFree','disables'])assert.deepEqual(arr(r[k]),arr(x[k]),r.name+':'+k);assert.deepEqual(r.getOneFreeProtected||{},x.getOneFreeProtected||{});}
 return {sourceFiles,rules,sponsor:pick(e.events,SP),script:pick(e.eventScripts,SP),recipes:[BRIEF,SHOT,BANK].map(id=>pick(p.manufacture,id)),rank:{event:pick(e.events,RANK),script:pick(e.eventScripts,RANK)}};
}
export function restoreV179(path){const r=read(path);assert.equal(r.priorPath,PRIOR);assert.equal(r.priorSha256,fileSha(PRIOR));assert.equal(r.proofSha256,sha(JSON.stringify(r.proof)));for(const [k,h] of Object.entries(r.proof.sourceFiles))assert.equal(h,data.meta.source.rules.find(x=>x.file===k)?.sha256);let s=restoreV178();assert.equal(hash(s),r.seed.stateHash);const ad=createBankSupport(data,rp,r.proof,r.proofSha256);for(const a of r.actions)s=step(s,a,ad);assert.equal(hash(s),r.continuation.stateHash);return s;}
function step(s,a,ad){if(a.type==='sourceMonthlyBoundary')return monthly.advance(s,a);if(a.type==='sourceMonthlyItemEvent'&&a.event===repeatEnemy.id)return repeatEnemy.apply(s,a);if(a.type==='sourceMonthlyFixedReward'&&a.event===repeatCash.id)return repeatCash.apply(s,a);if(a.type.startsWith('sourceBank'))return ad.apply(s,a);return rp.research(s,a);}
function build(){
 const proof=source(),proofHash=sha(JSON.stringify(proof)),ad=createBankSupport(data,rp,proof,proofHash),seed=restoreV178(),ui=read(UI),bulk=read(BULK);let s=seed;const attempts=[],milestones=[];
 assert(active(seed,'STR_REJECT_THE_POWER')&&seed.world.disabled.has('STR_EMBRACE_THE_POWER')&&active(seed,'STR_PHARMACOLOGY')&&seed.world.baseFunctions.has('MED'));
 function run(label,fn){const prev=s;try{const n=fn(s);if(n===s)return true;assert(rp.settled(n));s=n;milestones.push({label,actions:n.actions.length-prev.actions.length,stateHash:hash(n)});return true;}catch(e){attempts.push({label,reason:String(e.message)});return false;}}
 function lab(st,id,bonus=null){if(active(st,id))return st;const o=rp.options(st).find(x=>x.action.type==='research'&&x.action.id===id);assert(o,'Not offered '+id);const n=rp.research(st,o.action);if(bonus&&n.world.pendingFree)assert(n.world.pendingFree.choices.includes(bonus));const out=settle(n,bonus);assert(active(out,id));if(bonus)assert(active(out,bonus));return out;}
 function reward(st,adapter,item=null){const n=monthly.advance(st),o=adapter.options(n,item)[0];assert(o,'No source-backed monthly event');return settle(adapter.apply(n,o.action));}
 function repeat(st,id,bonus){if(active(st,bonus))return st;let n=st;if(!qty(n,id))n=reward(n,repeatEnemy,id);const old=qty(n,id),o=rp.options(n).find(x=>x.action.type==='repeatResearch'&&x.action.id===id);assert(o,'Repeat not offered '+id);n=rp.research(n,o.action);assert(n.world.pendingFree?.choices.includes(bonus));n=settle(n,bonus);assert(active(n,bonus));assert.equal(qty(n,id),old-1);return n;}
 function exchange(st,id,count=1){const a=ad.exchangeOption(st,id,count);assert(a,'Exchange unavailable '+id);return ad.apply(st,a);}
 for(const [id,bonus] of [[GUN,'STR_CRAFT_PIR_CANNON_UC'],[AUX,'STR_CRAFT_BATTERY_PACK'],[DET,null],[CAR,null],[WEAP,null]])run(id,st=>lab(st,id,bonus));
 run('conditional repeated sectoid soldier -> Laputa',st=>repeat(st,SOLDIER,LAP));
 run(DOLLAR,st=>lab(st,DOLLAR));
 if(active(s,DOLLAR)&&qty(s,DOLLAR))run('exchange retained briefcases',st=>exchange(st,BRIEF,qty(st,DOLLAR)));
 function fundTokens(target){let iterations=0;while(qty(s,TOKEN)<target&&iterations++<25){if(s.world.funds<100000){if(!run('conditional cash event',st=>reward(st,repeatCash)))return false;}if(!run('conditional sponsor token delivery',st=>{const n=monthly.advance(st),a=ad.sponsorOption(n);assert(a,'Sponsor unavailable');return settle(ad.apply(n,a));}))return false;}return qty(s,TOKEN)>=target;}
 if(!active(s,SHOT)&&fundTokens(125)){if(qty(s,SHOT)||run('exchange 125 tokens -> mini shotgun prize',st=>exchange(st,SHOT)))run(SHOT,st=>lab(st,SHOT));}
 if(active(s,SHOT)&&!active(s,BANK)&&active(s,BANK+'_PREQ')&&fundTokens(700)){if(qty(s,BANK)||run('exchange 700 tokens -> bank favor',st=>exchange(st,BANK)))run(BANK,st=>lab(st,BANK));}
 for(const id of [SMUG,DEAL,GUARD])if(!active(s,id)&&rp.options(s).some(x=>x.action.type==='research'&&x.action.id===id))run(id,st=>lab(st,id));
 if(active(s,GUARD)&&!active(s,KNOW))run('guarded medicine free research',st=>repeat(st,MEDIC,KNOW));
 if(active(s,KNOW)&&!active(s,MUT))run(MUT,st=>lab(st,MUT));
 const actions=s.actions.slice(seed.actions.length);let replay=restoreV178();for(const a of actions)replay=step(replay,a,ad);assert.deepEqual(receipt(replay),receipt(s));
 const snap=st=>({stateHash:hash(st),month:st.world.month,difficulty:st.world.difficulty,balance:st.world.funds,stock:{...st.world.items},facilities:[...st.world.facilities].sort(),functions:[...st.world.baseFunctions].sort(),activeResearch:[...st.world.researched].filter(k=>active(st,k)).sort()});
 const nextResearch=[...s.world.researched].filter(k=>active(s,k)&&!active(seed,k)).sort(),blockers=Object.fromEntries([SMUG,DEAL,GUARD,KNOW,MUT,RANK,BANK,BANK+'_PREQ'].map(id=>{const r=data.researchRules[id];return [id,{active:active(s,id),disabled:s.world.disabled.has(id),dependencies:arr(r.dependencies).filter(k=>!active(s,k)),functions:arr(r.requiresBaseFunc).filter(k=>!s.world.baseFunctions.has(k)),sample:r.needItem&&!qty(s,r.neededItem||id)?r.neededItem||id:null}];}));
 blockers[RANK].eventTriggers=Object.entries(proof.rank.script.researchTriggers).filter(([k,v])=>active(s,k)!==v).map(([id,expected])=>({id,expected}));blockers[RANK].minimumMonthlyScore=proof.rank.script.minScore;blockers[RANK].monthlyScoreCertified=false;
 const summary={preservedGoals:bulk.goals.length,preservedGroups:bulk.groups.length,newActions:actions.length,newResearch:nextResearch,contactCarThieves:active(s,CAR),laputa:active(s,LAP),bankFavor:active(s,BANK),rank3:active(s,RANK),interrogation:active(s,GUARD),academyMedicine:active(s,KNOW),mutantPhysiology:active(s,MUT),sponsorEvents:actions.filter(a=>a.type==='sourceBankSponsorEvent').length,tokenExchanges:actions.filter(a=>a.type==='sourceBankTokenExchange').length,tokenBalance:qty(s,TOKEN),finalAdmission:0};
 assert.equal(summary.preservedGoals,184);assert.equal(summary.preservedGroups,148);assert.equal(ui.finalAdmission,0);
 const report={schema:'ATLAS_OVERCAP_HYBRID_CONTACT_BANK_V1',priorPath:PRIOR,priorSha256:fileSha(PRIOR),sourceMetadataSha256:data.meta.source.metadataSha256,engineArchiveSha256:lock.archiveSha256,proof,proofSha256:proofHash,branch:'culture',seed:snap(seed),continuation:snap(s),actions,trace:s.trace.slice(seed.trace.length),milestones,attempts,blockers,summary,actualGameCertified:false,finalAdmission:false,scope:'Selected monthly RNG events and completed laboratory/manufacture witnesses; native calendar, economy, combat and score not certified; no state union.'};
 const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-hybrid-contact-bank-v1-'+sha(bytes).slice(0,20)+'.json.gz';if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
 const b=ui.branches.find(x=>x.id==='culture');Object.assign(b,{month:s.world.month,stateHash:hash(s),actionCount:s.actions.length});Object.assign(b.checkpoint,{version:179,newActions:actions.length,newResearch:nextResearch.length,contactCarThieves:summary.contactCarThieves,laputa:summary.laputa,bankFavor:summary.bankFavor,rank3:summary.rank3,interrogation:summary.interrogation,academyMedicine:summary.academyMedicine,mutantPhysiology:summary.mutantPhysiology,medicineBlockers:blockers});
 for(const g of ui.groups){const row=g.branches.find(x=>x.id==='culture');row.missing=g.required.filter(k=>!active(s,k));row.disabled=row.missing.filter(k=>s.world.disabled.has(k));}
 for(const a of ui.acquisitions){const q=bulk.acquisitions.find(x=>x.id===a.id);assert(q);a.branches.find(x=>x.id==='culture').missing=rp.missing(s,q.requirements);}
 ui.contactBankSource=out;ui.contactBankSourceSha256=sha(bytes);ui.previousProducer=ui.producer;ui.producer=out;ui.producerSha256=sha(bytes);
 assert.deepEqual(ui.goals,read(UI).goals);assert.equal(ui.groups.length,148);for(const b of ui.branches.filter(x=>x.id!=='culture'))assert.deepEqual(b,read(UI).branches.find(x=>x.id===b.id));
 const output='public/data/soldier-forward-trait-progress-v179.json',uiBytes=JSON.stringify(ui)+'\n';if(fs.existsSync(output))assert.equal(fs.readFileSync(output,'utf8'),uiBytes,'Existing V179 differs');else fs.writeFileSync(output,uiBytes,{flag:'wx'});
 console.log(JSON.stringify({out,output,summary,attempts,blockers,month:s.world.month,balance:s.world.funds,stateHash:hash(s)}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build();
