// V177: continue only the independent V176 culture fork.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {restoreV176} from './build-overcap-hybrid-culture-wave-v1.mjs';
import {createNewspaperWitness} from './atlas-overcap-forward-newspaper-v1.mjs';
import {data,rp,receipt,read,sha} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {monthly,lab,lock} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
import {member} from './population-growth-replay-core.mjs';
const PRIOR='tools/data/overcap-hybrid-culture-wave-v1-91be5dffc5d4f62e6721.json.gz';
const BULK='tools/data/overcap-forward-bulk-normalization-v3-f332fe05e2e4b74e9eff.json.gz';
const ITEM='STR_NEWSPAPER',CULT='STR_PERSON_OF_CULTURE_TRAINING',MUSEUM='STR_CONTACT_GNOME_MUSEUM';
const fileSha=p=>sha(fs.readFileSync(p));
const active=(s,k)=>s.world.researched.has(k)&&!s.world.disabled.has(k);
function source(){
 const root=process.env.XPZ_RULESET_DIR||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const y=createRequire(import.meta.url)(process.env.XPZ_YAML_MODULE||'D:/xpiratez-data-atlas/node_modules/js-yaml'),sourceFiles={};
 function load(file){const b=fs.readFileSync(root+'/'+file);sourceFiles[file]=sha(b);assert.equal(sourceFiles[file],data.meta.source.rules.find(x=>x.file===file)?.sha256,file);return y.load(b.toString('utf8'),{json:true});}
 const p=load('Piratez.rul'),f=load('Piratez_Factions.rul'),g=load('Piratez_Planet.rul'),t=load('Piratez_Transformations.rul');
 const pick=(rows,id)=>{const x=rows.find(x=>(x.type||x.id||x.name)===id);assert(x,id);return x;};
 return {sourceFiles,script:pick(f.missionScripts,'recurringTerrorNoPenalty1'),mission:pick(f.alienMissions,'STR_MUTANT_POGROM_DISTRESS_NO_PENALTY'),ufo:pick(f.ufos,'STR_VESSEL_PROBE_DISTRESS'),deployment:pick(f.alienDeployments,'STR_ATTACK_BANDIT_RAID'),race:pick(f.alienRaces,'STR_BANDIT'),region:pick(g.regions,'REGION_CITIES'),item:pick(p.items,ITEM),research:[ITEM,MUSEUM,CULT].map(id=>pick(p.research,id)),training:pick(t.soldierTransformation,CULT)};
}
function snap(s){return {month:s.world.month,difficulty:s.world.difficulty,stateHash:receipt(s).stateHash,stock:{...s.world.items},activeResearch:[...s.world.researched].filter(k=>active(s,k)).sort(),balance:s.world.funds};}
const proof=source(),prior=read(PRIOR),bulk=read(BULK),ad=createNewspaperWitness(proof,rp);
const seed=restoreV176(PRIOR,'culture');let s=seed;
assert(active(s,'STR_REJECT_THE_POWER'));assert(s.world.disabled.has('STR_EMBRACE_THE_POWER'));
assert.equal(receipt(s).stateHash,prior.cultureFork.state.stateHash);
const errors=[];
try{
 if(!active(s,ITEM)){
  if(!Number(s.world.items[ITEM]||0)){s=monthly.advance(s);const a=ad.offer(s);assert(a,'Mission unavailable');s=ad.apply(s,a);s=ad.apply(s,ad.recovery(s));}
  const n=Number(s.world.items[ITEM]||0);s=lab(s,ITEM,'STR_NEWSPAPER_001');assert(active(s,ITEM));assert.equal(Number(s.world.items[ITEM]||0),n-1);
 }
 for(const id of [MUSEUM,CULT]){if(!active(s,id))s=lab(s,id);assert(active(s,id));}
}catch(e){errors.push(String(e.stack||e));}
const routes=[],links=[],byKey=new Map();
const acq=bulk.acquisitions.find(x=>x.profile==='manufacture:STR_RAIDER_SCOUT_RECRUITMENT');
const allowed=new Set(['STR_PERSONAL_ATTENTION','STR_BASIC_FIREARMS_TRAINING','STR_GLADIATOR_TRAINING',CULT]);
for(const g of bulk.groups.filter(x=>x.acquisition===acq.id)){
 const requested=g.stages.filter(x=>allowed.has(x.action.transform)).map(x=>x.action),key=JSON.stringify(requested);
 if(!requested.some(x=>x.transform===CULT))continue;
 if(!byKey.has(key)){
  let n=s;const applied=[],blocked=[];
  for(const a of requested){try{n=rp.career(n,a);applied.push(a);}catch(e){blocked.push({action:a,reason:String(e.message)});}}
  const f=rp.finish(n),m=member(n.world);
  const row={id:sha(JSON.stringify(['v177','culture',receipt(s).stateHash,requested])).slice(0,24),requested,applied,blocked,actual:{body:f.body,raw:f.raw,bonus:f.bonus,effective:f.vector,traits:[...m.state.bonusCounts],stateHash:receipt(n).stateHash,month:n.world.month,balance:n.world.funds},cultureApplied:applied.some(a=>a.transform===CULT),finalAdmission:false};
  let replay=s;for(const a of applied)replay=rp.career(replay,a);assert.deepEqual(receipt(replay),receipt(n));byKey.set(key,row);routes.push(row);
 }
 const r=byKey.get(key);if(r.cultureApplied)for(const goal of g.goalIds)links.push({goal,group:g.id,partialRoute:r.id,finalAdmission:false});
}
const report={schema:'ATLAS_OVERCAP_HYBRID_CULTURE_COMPLETION_V1',priorPath:PRIOR,priorSha256:fileSha(PRIOR),sourceMetadataSha256:data.meta.source.metadataSha256,engineArchiveSha256:lock.archiveSha256,proof,proofSha256:sha(JSON.stringify(proof)),branch:'culture',seed:snap(seed),continuation:snap(s),actions:s.actions.slice(seed.actions.length),trace:s.trace.slice(seed.trace.length),routes,links,errors,summary:{preservedGoals:bulk.goals.length,preservedGroups:bulk.groups.length,newspaper:active(s,ITEM),museum:active(s,MUSEUM),culture:active(s,CULT),cultureApplications:routes.filter(x=>x.cultureApplied).length,linkedGoals:new Set(links.map(x=>x.goal)).size,finalAdmission:0},actualGameCertified:false,finalAdmission:false,scope:'Conditional mission generation, travel, victory and recovery witness; native calendar, economy and combat not certified.'};
const bytes=gzipSync(JSON.stringify(report)+'\n',{level:9}),out='tools/data/overcap-hybrid-culture-completion-v1-'+sha(bytes).slice(0,20)+'.json.gz';
if(fs.existsSync(out))assert(fs.readFileSync(out).equals(bytes));else fs.writeFileSync(out,bytes,{flag:'wx'});
console.log(JSON.stringify({out,summary:report.summary,errors,actions:report.actions.length,routes:routes.map(x=>({id:x.id,applied:x.cultureApplied,effective:x.actual.effective,blocked:x.blocked}))}));
