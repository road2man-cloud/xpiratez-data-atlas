// V178: continue the exact V177 culture branch without merging campaign state.
// Source-bound acquisition, targeted research, explicit blockers; no final admission.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {restoreV176} from './build-overcap-hybrid-culture-wave-v1.mjs';
import {createNewspaperWitness} from './atlas-overcap-forward-newspaper-v1.mjs';
import {createMonthlyResearchReward} from './atlas-overcap-forward-monthly-research-reward-v1.mjs';
import {data,rp,receipt,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {monthly,repeatEnemy,settle,lock} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
const PRIOR='tools/data/overcap-hybrid-culture-completion-v1-1c6aa48b919d419ee1b3.json.gz';
const UI='public/data/soldier-forward-trait-progress-v177.json';
const BULK='tools/data/overcap-forward-bulk-normalization-v3-f332fe05e2e4b74e9eff.json.gz';
const MEDIC='STR_SECTOID_MEDIC',GUARD='STR_INTERROGATION',KNOW='STR_ACADEMY_MED_KNOWHOW',MUT='STR_MUTANT_PHYSIOLOGY',BAY='STR_MED_BAY',PACK='STR_SMALL_MEDIPACK',WHITE='STR_SHROOM_WHITE';
const COOK='STR_COOKING_EVENT_RECIPES';
const arr=x=>Array.isArray(x)?x:[],active=(s,k)=>s.world.researched.has(k)&&!s.world.disabled.has(k),qty=(s,k)=>Number(s.world.items[k]||0),hash=s=>receipt(s).stateHash,fileSha=p=>sha(fs.readFileSync(p));
const prior=read(PRIOR),ui=read(UI),bulk=read(BULK);
function restore(){
 assert.equal(prior.proofSha256,sha(JSON.stringify(prior.proof)));assert.equal(prior.branch,'culture');
 let s=restoreV176(prior.priorPath,'culture');assert.equal(hash(s),prior.seed.stateHash);
 const ad=createNewspaperWitness(prior.proof,rp);
 for(const a of prior.actions)s=a.type==='sourceMonthlyBoundary'?monthly.advance(s,a):a.type.startsWith('sourceNewspaper')?ad.apply(s,a):rp.research(s,a);
 assert.equal(hash(s),prior.continuation.stateHash);
 assert.equal(ui.branches.find(x=>x.id==='culture').stateHash,hash(s));
 return s;
}
function source(){
 const root=process.env.XPZ_RULESET_DIR||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const y=createRequire(import.meta.url)(process.env.XPZ_YAML_MODULE||'D:/xpiratez-data-atlas/node_modules/js-yaml'),sourceFiles={};
 function load(name){const bytes=fs.readFileSync(root+'/'+name);sourceFiles[name]=sha(bytes);assert.equal(sourceFiles[name],data.meta.source.rules.find(x=>x.file===name)?.sha256);return y.load(bytes.toString('utf8'),{json:true});}
 const p=load('Piratez.rul'),f=load('Piratez_Factions.rul'),e=load('Piratez_Events.rul'),t=load('Piratez_Transformations.rul');
 const pick=(rows,id)=>{const x=rows.find(x=>(x.name||x.type||x.id)===id);assert(x,id);return x;};
 const rules=[MEDIC,GUARD,KNOW,MUT,BAY,PACK,WHITE].map(id=>pick(p.research,id));
 const medic=rules[0],facility=pick(p.facilities,BAY),item=pick(f.items,MEDIC),unit=pick(f.units,MEDIC);
 assert.equal(medic.lookup,MEDIC);assert(medic.needItem&&medic.destroyItem);assert.deepEqual(medic.getOneFreeProtected,{[GUARD]:[KNOW]});
 for(const r of rules){const x=data.researchRules[r.name];assert(x);for(const k of ['dependencies','requires','requiresBaseFunc','unlocks','getOneFree'])assert.deepEqual(arr(r[k]),arr(x[k]),r.name+':'+k);assert.deepEqual(r.getOneFreeProtected||{},x.getOneFreeProtected||{});}
 assert.deepEqual(facility.provideBaseFunc,['MED']);assert.equal(facility.buildCost,725000);assert.equal(facility.buildTime,20);assert.equal(facility.buildCostItems.STR_MEDICAL_SUPPLIES.build,10);
 const event=pick(e.events,COOK),scripts=e.eventScripts.filter(x=>Object.values(x.eventWeights||{}).some(v=>v[COOK]>0));
 const enemy=pick(e.events,'STR_TROUBLESEEKING_ENEMY');assert(enemy.randomItemList.includes(MEDIC));
 const races=f.alienRaces.filter(r=>arr(r.members).includes(MEDIC));
 // Candidate routes are not credited as captures: resolve race slot against actual deployment.
 const captures=[];
 for(const m of f.alienMissions||[]){const dep=f.alienDeployments.find(d=>d.type===m.type);if(!dep)continue;
  for(const race of races){if(!Object.values(m.raceWeights||{}).some(x=>x[race.id]>0))continue;
   const ranks=arr(dep.data).filter(x=>race.members[x.alienRank]===MEDIC&&x.lowQty>0);
   if(!ranks.length)continue;
   for(const sc of f.missionScripts.filter(x=>Object.values(x.missionWeights||{}).some(v=>v[m.type]>0)))captures.push({mission:m.type,deployment:dep.type,script:sc.type,race:race.id,rankQuantities:ranks.map(({alienRank,lowQty,highQty,dQty})=>({alienRank,lowQty,highQty,dQty})),raceWeights:m.raceWeights,conditions:sc,startingCondition:dep.startingCondition??null,missionReward:dep.unlockedResearch??null,captureCertified:false});
  }
 }
 return {sourceFiles,rules,facility,item,unit,cook:{event,scripts},enemy,captures,downstream:arr(t.soldierTransformation).filter(r=>arr(r.requires).includes(MUT)).map(r=>({id:r.name||r.type,requires:r.requires,requiresBaseFunc:r.requiresBaseFunc||[],cost:r.cost??null,requiredItems:r.requiredItems||{},allowedSoldierTypes:r.allowedSoldierTypes||[],producedSoldierType:r.producedSoldierType??null}))};
}
const proof=source(),proofSha256=sha(JSON.stringify(proof)),seed=restore();let s=seed;
assert(active(seed,MEDIC));assert(active(seed,BAY));assert(seed.world.facilities.has(BAY)&&seed.world.baseFunctions.has('MED'),'V177 medical facility must be restored, not reconstructed or duplicated');
assert(active(seed,'STR_REJECT_THE_POWER')&&seed.world.disabled.has('STR_EMBRACE_THE_POWER'));
const indexedCook={id:COOK,raw:proof.cook.event,scripts:proof.cook.scripts.map(sc=>({id:sc.type,conditions:Object.fromEntries(['firstMonth','lastMonth','executionOdds','minDifficulty','maxDifficulty'].filter(k=>sc[k]!==undefined).map(k=>[k,sc[k]])),triggerMaps:{researchTriggers:Object.entries(sc.researchTriggers||{}).map(([id,value])=>({id,value}))},eventWeights:Object.entries(sc.eventWeights).map(([bucket,v])=>({bucket,entries:Object.entries(v).map(([eventId,weight])=>({eventId,weight})),totalWeight:Object.values(v).reduce((a,b)=>a+b,0)}))}))};
const errors=[],attempts=[],milestones=[];let cook;
try{cook=createMonthlyResearchReward(data,rp,monthly,indexedCook,{kind:'RAW_RULESET_SHA256_BOUND',files:proof.sourceFiles,proofSha256});}catch(e){errors.push({stage:'cook adapter',reason:String(e.message)});}
function tryStep(label,fn){const old=s;try{const n=fn(old);if(!n||n===old)return false;assert(rp.settled(n));s=n;milestones.push({label,actions:n.actions.length-old.actions.length,stateHash:hash(n)});return true;}catch(e){attempts.push({label,reason:String(e.message)});return false;}}
function research(st,id,bonus=null){const o=rp.options(st).find(o=>o.action.type==='research'&&o.action.id===id);assert(o,'Not currently offered: '+id);const next=rp.research(st,o.action);return settle(next,bonus);}
function repeat(st,id,bonus){const o=rp.options(st).find(o=>o.action.type==='repeatResearch'&&o.action.id===id);assert(o,'Repeat lab not offered: '+id);const n=rp.research(st,o.action);assert(n.world.pendingFree?.choices.includes(bonus),'Bonus not offered: '+bonus);const out=settle(n,bonus);assert(active(out,bonus));assert.equal(qty(out,id),qty(st,id)-1,'Sample not consumed');return out;}
function acquireMedic(st){if(qty(st,MEDIC)>0)return st;const n=monthly.advance(st),o=repeatEnemy.options(n,MEDIC)[0];assert(o,'No source-backed enemy event option');const out=settle(repeatEnemy.apply(n,o.action));assert.equal(qty(out,MEDIC),qty(st,MEDIC)+1);return out;}
function cookWhite(st){assert(cook,'Cook adapter unavailable');const n=monthly.advance(st),o=cook.options(n,WHITE)[0];assert(o,'No source-backed cooking event option');const out=settle(cook.apply(n,o.action));assert(active(out,WHITE));return out;}
function blockers(st,id){const r=data.researchRules[id];return {active:active(st,id),disabled:st.world.disabled.has(id),dependencies:arr(r?.dependencies).filter(k=>!active(st,k)),requires:arr(r?.requires).filter(k=>!active(st,k)),functions:arr(r?.requiresBaseFunc).filter(k=>!st.world.baseFunctions.has(k)),sample:r?.needItem&&!qty(st,r.neededItem||id)?r.neededItem||id:null,cost:r?.cost??null};}
const wanted=new Set();function walk(id){if(wanted.has(id)||active(seed,id))return;wanted.add(id);for(const k of arr(data.researchRules[id]?.dependencies))walk(k);}
for(const id of [GUARD,MUT])walk(id);
// Only deterministic ordinary research within the target dependency closure.
// No guesses for zero-cost sample topics or unrelated free rewards.
function fill(){for(let i=0;i<80;i++){const o=rp.options(s).find(o=>{const r=data.researchRules[o.action.id];return o.action.type==='research'&&wanted.has(o.action.id)&&r&&!arr(r.disables).length&&!arr(r.reenables).length&&!arr(r.getOneFree).length&&!Object.keys(r.getOneFreeProtected||{}).length;});if(!o)break;if(!tryStep(o.action.id,st=>research(st,o.action.id)))break;}}
fill();
if(!active(s,WHITE))tryStep('conditional cooking research: '+WHITE,cookWhite);
if(!active(s,PACK)){tryStep('conditional enemy event: '+MEDIC,acquireMedic);if(qty(s,MEDIC)>0)tryStep('repeat medic -> '+PACK,st=>repeat(st,MEDIC,PACK));}
fill();
if(active(s,GUARD)&&!active(s,KNOW)){tryStep('conditional enemy event: '+MEDIC,acquireMedic);if(qty(s,MEDIC)>0)tryStep('protected free reward: '+KNOW,st=>repeat(st,MEDIC,KNOW));}
fill();
// Replay every newly produced action from the actual V177 predecessor.
function replayStep(st,a){if(a.type==='sourceMonthlyBoundary')return monthly.advance(st,a);if(a.type==='sourceMonthlyItemEvent'&&a.event===repeatEnemy.id)return repeatEnemy.apply(st,a);if(a.type==='sourceMonthlyResearchReward'&&a.event===COOK)return cook.apply(st,a);return rp.research(st,a);}
const actions=s.actions.slice(seed.actions.length);let replay=restore();for(const a of actions)replay=replayStep(replay,a);assert.deepEqual(receipt(replay),receipt(s));
const snap=st=>({stateHash:hash(st),month:st.world.month,difficulty:st.world.difficulty,balance:st.world.funds,stock:{...st.world.items},facilities:[...st.world.facilities].sort(),functions:[...st.world.baseFunctions].sort(),activeResearch:[...st.world.researched].filter(k=>active(st,k)).sort()});
const nextResearch=[...s.world.researched].filter(k=>active(s,k)&&!active(seed,k)).sort();
const summary={preservedGoals:bulk.goals.length,preservedGroups:bulk.groups.length,newActions:actions.length,newResearch:nextResearch,medicRecoveredByEvent:actions.filter(a=>a.type==='sourceMonthlyItemEvent'&&a.randomItem===MEDIC).length,interrogation:active(s,GUARD),academyMedicine:active(s,KNOW),mutantPhysiology:active(s,MUT),medicalFacilityExisting:seed.world.facilities.has(BAY),medicalFunctionExisting:seed.world.baseFunctions.has('MED'),finalAdmission:0};
assert.equal(summary.preservedGoals,184);assert.equal(summary.preservedGroups,148);assert.equal(ui.finalAdmission,0);
const report={schema:'ATLAS_OVERCAP_HYBRID_ACADEMY_MEDICINE_V1',priorPath:PRIOR,priorSha256:fileSha(PRIOR),sourceMetadataSha256:data.meta.source.metadataSha256,engineArchiveSha256:lock.archiveSha256,proof,proofSha256,branch:'culture',seed:snap(seed),continuation:snap(s),actions,trace:s.trace.slice(seed.trace.length),milestones,attempts,errors,blockers:Object.fromEntries([...wanted].filter(k=>!active(s,k)).map(k=>[k,blockers(s,k)])),summary,actualGameCertified:false,finalAdmission:false,scope:'Selected monthly events and laboratory transitions; no combat, native calendar or full economy certification. Candidate mission captures not credited. No cross-campaign state merge.'};
const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-hybrid-academy-medicine-v1-'+sha(bytes).slice(0,20)+'.json.gz';
if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
const b=ui.branches.find(x=>x.id==='culture');Object.assign(b,{month:s.world.month,stateHash:hash(s),actionCount:s.actions.length});Object.assign(b.checkpoint,{version:178,newActions:actions.length,newResearch:nextResearch.length,academyMedicine:summary.academyMedicine,interrogation:summary.interrogation,mutantPhysiology:summary.mutantPhysiology,medicalFacilityExisting:true,medicineBlockers:report.blockers});
for(const g of ui.groups){const row=g.branches.find(x=>x.id==='culture');row.missing=g.required.filter(k=>!active(s,k));row.disabled=row.missing.filter(k=>s.world.disabled.has(k));}
for(const a of ui.acquisitions){const q=bulk.acquisitions.find(x=>x.id===a.id);assert(q);a.branches.find(x=>x.id==='culture').missing=rp.missing(s,q.requirements);}
ui.academyMedicineSource=out;ui.academyMedicineSourceSha256=sha(bytes);ui.previousProducer=ui.producer;ui.producer=out;ui.producerSha256=sha(bytes);
assert.deepEqual(ui.goals,read(UI).goals);assert.equal(ui.groups.length,148);
const output='public/data/soldier-forward-trait-progress-v178.json',uiBytes=JSON.stringify(ui)+'\n';
if(fs.existsSync(output))assert.equal(fs.readFileSync(output,'utf8'),uiBytes,'Existing V178 differs; refuse overwrite');else fs.writeFileSync(output,uiBytes,{flag:'wx'});
console.log(JSON.stringify({out,output,summary,attempts,errors,blockers:report.blockers,month:s.world.month,balance:s.world.funds,captureCandidates:proof.captures.length,downstream:proof.downstream.map(x=>x.id),stateHash:hash(s)}));
