// V180 integration: replay exact V179; produce trophy, score and guarded medical research.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {restoreV179} from './build-overcap-hybrid-contact-bank-wave-v1.mjs';
import {createRank3Support,SITE,TROPHY,BASIC,RANK} from './atlas-overcap-forward-rank3-v1.mjs';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
import {data,rp,receipt,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {monthly,repeatEnemy,settle,lock} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
const PRIOR='tools/data/overcap-hybrid-contact-bank-v1-e47331f803b59d46e6bd.json.gz',UI='public/data/soldier-forward-trait-progress-v179.json',BULK='tools/data/overcap-forward-bulk-normalization-v3-f332fe05e2e4b74e9eff.json.gz';
const SMUG='STR_CONTACT_SMUGGLERS',DEAL='STR_CONTACT_DEALERS',GUARD='STR_INTERROGATION',KNOW='STR_ACADEMY_MED_KNOWHOW',MUT='STR_MUTANT_PHYSIOLOGY',MEDIC='STR_SECTOID_MEDIC';
const arr=x=>Array.isArray(x)?x:[],active=(s,k)=>s.world.researched.has(k)&&!s.world.disabled.has(k),qty=(s,k)=>Number(s.world.items[k]||0),hash=s=>receipt(s).stateHash,fileSha=p=>sha(fs.readFileSync(p));
function source(){
 const root=process.env.XPZ_RULESET_DIR||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',y=createRequire(import.meta.url)(process.env.XPZ_YAML_MODULE||'D:/xpiratez-data-atlas/node_modules/js-yaml'),sourceFiles={};
 function load(name){const b=fs.readFileSync(root+'/'+name);sourceFiles[name]=sha(b);assert.equal(sourceFiles[name],data.meta.source.rules.find(x=>x.file===name)?.sha256);return y.load(b.toString('utf8'),{json:true});}
 const p=load('Piratez.rul'),f=load('Piratez_Factions.rul'),e=load('Piratez_Events.rul'),pick=(rows,id)=>{const x=rows.find(x=>(x.name||x.type||x.id)===id);assert(x,id);return x;};
 const points=Object.create(null),conflicts=new Set();for(const r of p.research){const n=r.points??0;assert(Number.isSafeInteger(n));if(Object.hasOwn(points,r.name)&&points[r.name]!==n)conflicts.add(r.name);points[r.name]=n;}
 const rules=[TROPHY,BASIC,RANK,SMUG,DEAL,GUARD,KNOW,MUT,MEDIC].map(id=>pick(p.research,id));
 for(const r of rules){const x=data.researchRules[r.name];assert(x);for(const k of ['requires','dependencies','requiresBaseFunc','unlocks','getOneFree','disables'])assert.deepEqual(arr(r[k]),arr(x[k]),r.name+':'+k);assert.deepEqual(r.getOneFreeProtected||{},x.getOneFreeProtected||{});}
 return {schema:'ATLAS_OVERCAP_RANK3_SOURCE_V1',sourceMetadataSha256:data.meta.source.metadataSha256,sourceFiles,points,conflicts:[...conflicts].sort(),rules,mission:pick(f.alienMissions,SITE),deployment:pick(f.alienDeployments,SITE),missionScript:pick(f.missionScripts,'humanistHouse'),race:pick(f.alienRaces,'STR_MIXED_KKK'),item:pick(p.items,TROPHY),rankEvent:pick(e.events,RANK),rankScript:pick(e.eventScripts,RANK)};
}
function normal(s,a){return a.type==='sourceMonthlyBoundary'?monthly.advance(s,a):a.type==='sourceMonthlyItemEvent'&&a.event===repeatEnemy.id?repeatEnemy.apply(s,a):rp.research(s,a);}
function step(s,l,awarded,a,ad){
 if(awarded)return {s:normal(s,a),l,awarded};
 if(a.type==='sourceRank3ScoreReward')return {s:ad.applyRank(s,l,a),l,awarded:true};
 const n=a.type==='sourceRank3TrophyRecovery'?ad.recover(s,a):normal(s,a);
 return {s:n,l:l?ad.observe(l,s,n):ad.begin(n),awarded:false};
}
export function restoreV180(path){const r=read(path);assert.equal(r.priorPath,PRIOR);assert.equal(r.priorSha256,fileSha(PRIOR));assert.equal(r.proofSha256,sha(JSON.stringify(r.proof)));const ad=createRank3Support(data,rp,r.proof,r.proofSha256,exactStateHash);let st={s:restoreV179(PRIOR),l:null,awarded:false};assert.equal(hash(st.s),r.seed.stateHash);for(const a of r.actions)st=step(st.s,st.l,st.awarded,a,ad);assert.equal(hash(st.s),r.continuation.stateHash);assert.deepEqual(st.l,r.scoreLedger);return {s:st.s,ledger:st.l,rankAwarded:st.awarded};}
function build(){
 const proof=source(),proofSha256=sha(JSON.stringify(proof)),ad=createRank3Support(data,rp,proof,proofSha256,exactStateHash),seed=restoreV179(PRIOR),ui=read(UI),bulk=read(BULK);let s=seed,l=null,awarded=false;const attempts=[],milestones=[];
 assert.equal(ui.branches.find(x=>x.id==='culture').stateHash,hash(seed));assert(active(seed,'STR_REJECT_THE_POWER')&&seed.world.disabled.has('STR_EMBRACE_THE_POWER')&&active(seed,'STR_LAPUTA')&&active(seed,'STR_BOUNTY_HUNTING_PRIZE_BANK_FAVORS'));
 function commit(label,n){assert(rp.settled(n.s));const prev=s;s=n.s;l=n.l;awarded=n.awarded;milestones.push({label,actions:s.actions.length-prev.actions.length,stateHash:hash(s),scoreSubtotal:l?.subtotal??null});}
 function run(label,fn){try{commit(label,fn());return true;}catch(e){attempts.push({label,reason:String(e.message)});return false;}}
 const apply=(st,a)=>step(st.s,st.l,st.awarded,a,ad),current=()=>({s,l,awarded});
 commit('fresh month',apply(current(),monthly.advance(s).actions.at(-1)));
 if(!active(s,BASIC)&&!qty(s,TROPHY))run('conditional trophy recovery',()=>{const a=ad.recoveryOption(s);assert(a);return apply(current(),a);});
 function safe(id){const r=data.researchRules[id];return r&&!arr(r.disables).length&&!arr(r.reenables).length&&Object.hasOwn(proof.points,id)&&!proof.conflicts.includes(id);}
 function trial(o){let n=apply(current(),o.action);for(let i=0;!rp.settled(n.s)&&i<100;i++){const choices=rp.options(n.s),free=choices.filter(x=>x.action.type==='freeResearch'&&safe(x.action.research)).sort((a,b)=>ad.score(b.action.research)-ad.score(a.action.research)||a.action.research.localeCompare(b.action.research));const pick=free[0]||choices.find(x=>x.action.type==='sourceResearchDelivery');assert(pick,'No safe free or delivery');n=apply(n,pick.action);}assert(rp.settled(n.s));return n;}
 if(!active(s,BASIC)&&qty(s,TROPHY))run('basic trophy research',()=>{const o=rp.options(s).find(x=>x.action.type==='research'&&x.action.id===TROPHY);assert(o);const n=trial(o);assert(active(n.s,TROPHY)&&active(n.s,BASIC));assert.equal(qty(n.s,TROPHY),qty(s,TROPHY));return n;});
 const max=Number(process.env.XPZ_V180_MAX_RESEARCH||60);assert(Number.isSafeInteger(max)&&max>=0&&max<=300);
 if(active(s,BASIC))for(let i=0;i<max&&l.subtotal+400<proof.rankScript.minScore;i++){
  const opts=rp.options(s).filter(o=>o.action.type==='research'&&safe(o.action.id)&&!data.researchRules[o.action.id].needItem).map(o=>{const r=data.researchRules[o.action.id],possible=[...arr(r.getOneFree),...Object.entries(r.getOneFreeProtected||{}).filter(([k])=>active(s,k)).flatMap(([,v])=>arr(v))].filter(k=>!active(s,k)&&!s.world.disabled.has(k)&&safe(k));return {o,estimate:ad.score(o.action.id)+Math.max(0,...possible.map(ad.score))};}).sort((a,b)=>b.estimate-a.estimate||a.o.action.id.localeCompare(b.o.action.id));
  let best=null;for(const {o} of opts.slice(0,8)){try{const n=trial(o),delta=n.l.subtotal-l.subtotal;if(delta>0&&(!best||delta>best.delta))best={id:o.action.id,n,delta};}catch(e){attempts.push({label:o.action.id,reason:String(e.message)});}}
  if(!best)break;commit('monthly score: '+best.id,best.n);
 }
 if(l.subtotal+400>=proof.rankScript.minScore&&active(s,BASIC))run('rank 3 reward',()=>{const n=apply(current(),monthly.advance(s).actions.at(-1)),a=ad.rankOption(n.s,n.l);assert(a,'Rank gate unavailable');return apply(n,a);});
 if(awarded){
  function lab(st,id){if(active(st,id))return st;const o=rp.options(st).find(o=>o.action.type==='research'&&o.action.id===id);assert(o,'Not offered '+id);return settle(rp.research(st,o.action));}
  for(const id of [SMUG,DEAL,GUARD])if(!active(s,id))run(id,()=>({s:lab(s,id),l,awarded}));
  if(active(s,GUARD)&&!active(s,KNOW))run('protected medicine reward',()=>{let n=s;if(!qty(n,MEDIC)){n=monthly.advance(n);const o=repeatEnemy.options(n,MEDIC)[0];assert(o);n=settle(repeatEnemy.apply(n,o.action));}const old=qty(n,MEDIC),o=rp.options(n).find(o=>o.action.type==='repeatResearch'&&o.action.id===MEDIC);assert(o);n=rp.research(n,o.action);assert(n.world.pendingFree?.choices.includes(KNOW));n=settle(n,KNOW);assert(active(n,KNOW)&&qty(n,MEDIC)===old-1);return {s:n,l,awarded};});
  if(active(s,KNOW)&&!active(s,MUT))run(MUT,()=>({s:lab(s,MUT),l,awarded}));
 }
 const actions=s.actions.slice(seed.actions.length);let replay={s:seed,l:null,awarded:false};for(const a of actions)replay=apply(replay,a);assert.deepEqual(receipt(replay.s),receipt(s));assert.deepEqual(replay.l,l);
 const snap=st=>({stateHash:hash(st),month:st.world.month,difficulty:st.world.difficulty,balance:st.world.funds,stock:{...st.world.items},facilities:[...st.world.facilities].sort(),functions:[...st.world.baseFunctions].sort(),activeResearch:[...st.world.researched].filter(k=>active(st,k)).sort()});
 const nextResearch=[...s.world.researched].filter(k=>active(s,k)&&!active(seed,k)).sort(),subtotal=l.closed?.subtotal??l.subtotal,score=subtotal+400;
 const summary={preservedGoals:bulk.goals.length,preservedGroups:bulk.groups.length,newActions:actions.length,newResearch:nextResearch,basicTrophy:active(s,BASIC),rank3:active(s,RANK),interrogation:active(s,GUARD),academyMedicine:active(s,KNOW),mutantPhysiology:active(s,MUT),modeledMonthlyResearchScore:subtotal,engineBaseBonus:400,scoreBeforeRegionalActivity:score,minimumMonthlyScore:4000,remainingModeledScore:Math.max(0,4000-score),finalAdmission:0};
 assert.equal(summary.preservedGoals,184);assert.equal(summary.preservedGroups,148);assert.equal(ui.finalAdmission,0);
 const blockers=Object.fromEntries([RANK,SMUG,DEAL,GUARD,KNOW,MUT].map(id=>{const r=data.researchRules[id];return [id,{active:active(s,id),disabled:s.world.disabled.has(id),dependencies:arr(r.dependencies).filter(k=>!active(s,k)),functions:arr(r.requiresBaseFunc).filter(k=>!s.world.baseFunctions.has(k)),sample:!active(s,id)&&r.needItem&&!qty(s,r.neededItem||id)?r.neededItem||id:null}];}));blockers[RANK].eventTriggers=Object.entries(proof.rankScript.researchTriggers).filter(([k,v])=>active(s,k)!==v).map(([id,expected])=>({id,expected}));blockers[RANK].minimumMonthlyScore=4000;blockers[RANK].actualScoreCertified=false;
 const report={schema:'ATLAS_OVERCAP_HYBRID_RANK3_V1',priorPath:PRIOR,priorSha256:fileSha(PRIOR),sourceMetadataSha256:data.meta.source.metadataSha256,engineArchiveSha256:lock.archiveSha256,proof,proofSha256,branch:'culture',seed:snap(seed),continuation:snap(s),actions,trace:s.trace.slice(seed.trace.length),scoreLedger:l,milestones,attempts,blockers,summary,actualGameCertified:false,finalAdmission:false,scope:'Conditional selected mission recovery and one research month; combat score and regional activity omitted. Native timing and full economy not certified; no state union.'};
 const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-hybrid-rank3-v1-'+sha(bytes).slice(0,20)+'.json.gz';if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
 const b=ui.branches.find(x=>x.id==='culture');Object.assign(b,{month:s.world.month,stateHash:hash(s),actionCount:s.actions.length});Object.assign(b.checkpoint,{version:180,newActions:actions.length,newResearch:nextResearch.length,basicTrophy:summary.basicTrophy,rank3:summary.rank3,interrogation:summary.interrogation,academyMedicine:summary.academyMedicine,mutantPhysiology:summary.mutantPhysiology,rank3Score:score,rank3ScoreMin:4000,medicineBlockers:blockers});
 for(const g of ui.groups){const row=g.branches.find(x=>x.id==='culture');row.missing=g.required.filter(k=>!active(s,k));row.disabled=row.missing.filter(k=>s.world.disabled.has(k));}
 for(const a of ui.acquisitions){const q=bulk.acquisitions.find(x=>x.id===a.id);assert(q);a.branches.find(x=>x.id==='culture').missing=rp.missing(s,q.requirements);}
 ui.rank3Source=out;ui.rank3SourceSha256=sha(bytes);ui.previousProducer=ui.producer;ui.producer=out;ui.producerSha256=sha(bytes);assert.deepEqual(ui.goals,read(UI).goals);assert.equal(ui.groups.length,148);for(const b of ui.branches.filter(x=>x.id!=='culture'))assert.deepEqual(b,read(UI).branches.find(x=>x.id===b.id));
 const output='public/data/soldier-forward-trait-progress-v180.json',u=JSON.stringify(ui)+'\n';if(fs.existsSync(output))assert.equal(fs.readFileSync(output,'utf8'),u,'Existing V180 differs');else fs.writeFileSync(output,u,{flag:'wx'});
 console.log(JSON.stringify({out,output,summary,attempts:attempts.slice(-12),blockers,month:s.world.month,balance:s.world.funds,stateHash:hash(s)}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)build();
