// Produce source-pinned tactical supply CANDIDATES, not inventory grants.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const args=Object.fromEntries(process.argv.slice(2).filter(x=>x.includes('=')).map(x=>x.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
const repo=args.repo||process.cwd(),game=args.game||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez';
const yaml=createRequire(path.join(repo,'package.json'))('js-yaml');
const sha=b=>createHash('sha256').update(b).digest('hex');
if(!args.graph||!args.out||args.state===undefined)throw Error('require --graph --state --out');
const graphBytes=fs.readFileSync(args.graph),graph=JSON.parse(graphBytes),state=graph.nodes[Number(args.state)];
if(graph.schema!=='ATLAS_CAMPAIGN_FORWARD_TREE_V1'||!state||state.id!==Number(args.state)||state.pendingFree)throw Error('invalid-hunt-state');
if(!/^[a-f0-9]{40}$/.test(graph.sourceCommit))throw Error('invalid-source-commit');
const data=JSON.parse(execFileSync('git',['-C',repo,'show',graph.sourceCommit+':public/data/soldiers-modern-index.json'],{maxBuffer:256*1024*1024}));
if(data.meta.source.metadataSha256!==graph.sourceMetadataSha256)throw Error('hunt-source-fingerprint-mismatch');
const tables=Object.fromEntries(['missionScripts','alienMissions','alienDeployments','alienRaces','units','armors','items','manufacture'].map(k=>[k,Object.create(null)]));
for(const {file,sha256} of data.meta.source.rules){
 const b=fs.readFileSync(path.join(game,'user/mods/Piratez/Ruleset',file));
 if(sha(b)!==sha256||graph.sourceFiles[file]!==sha256)throw Error('hunt-source-file-mismatch:'+file);
 const doc=yaml.load(b.toString('utf8'),{json:true})||{};
 for(const [key,table] of Object.entries(tables))for(const r of doc[key]||[]){
  if(r.delete){delete table[r.delete];continue;}
  const id=r.type||r.name||r.id;
  if(id)table[id]={...table[id],...r};
 }
}
const active=id=>state.completed.includes(id)&&!state.disabled.includes(id);
if(!active('STR_SKINNING')||!active('STR_MONSTER_HUNT'))throw Error('hunt-research-not-active');
const wanted=new Set(['STR_MEGASCORPION_POISON','STR_MONSTER_EYE','STR_BIG_BONE']);
const missions=['STR_LOC_MONSTER_HUNT_MEGASCORPION','STR_LOC_MONSTER_HUNT_BLOOD_DOG','STR_LOC_MONSTER_HUNT_CHUPACABRA','STR_LOC_MONSTER_HUNT_SHAMBLER'];
const rows=[];
for(const mission of missions){
 const m=tables.alienMissions[mission],d=tables.alienDeployments[mission];
 if(!m||!d||!Number.isInteger(state.month))throw Error('hunt-mission-missing:'+mission);
 const era=Object.keys(m.raceWeights||{}).map(Number).filter(x=>x<=state.month).sort((a,b)=>b-a)[0];
 const raceWeights=m.raceWeights?.[era]||{};
 if(!(raceWeights.STR_MONSTER_RACE>0))continue;
 const scripts=Object.values(tables.missionScripts).filter(s=>Object.values(s.missionWeights||{}).some(x=>x[mission]>0)).map(s=>({id:s.type,executionOdds:s.executionOdds??100,firstMonth:s.firstMonth??0,lastMonth:s.lastMonth??null,researchTriggers:s.researchTriggers||{},regionWeights:s.regionWeights||{},missionWeights:s.missionWeights,otherFields:Object.keys(s).filter(k=>!['type','executionOdds','firstMonth','lastMonth','researchTriggers','regionWeights','missionWeights','useTable','startDelay','randomDelay'].includes(k))})).map(s=>({...s,modeledTriggerEligible:s.firstMonth<=state.month&&(s.lastMonth===null||state.month<=s.lastMonth)&&Object.entries(s.researchTriggers).every(([k,v])=>active(k)===v)&&!s.otherFields.length}));
 for(const entry of d.data||[]){
  const unitId=tables.alienRaces.STR_MONSTER_RACE?.members?.[entry.alienRank],unit=tables.units[unitId],armor=tables.armors[unit?.armor];
  if(!unit||!armor)throw Error('hunt-unit-armor-missing:'+mission);
  const candidates=[...(armor.corpseGeo?[{item:armor.corpseGeo,mode:'explicit-corpseGeo'}]:[]),...(tables.items[unitId]?[{item:unitId,mode:'live-unit-item-capture-unproved'}]:[])];
  for(const {item,mode} of candidates)for(const [recipe,r] of Object.entries(tables.manufacture)){
   if(!(r.requiredItems?.[item]>0)||!Object.entries(r.producedItems||{}).some(([k,n])=>wanted.has(k)&&n>0))continue;
   const requires=r.requires||[],missingResearch=requires.filter(k=>!active(k));
   const consumedByResearch=missingResearch.reduce((sum,k)=>{const q=data.researchRules[k];return sum+(q?.needItem&&q.destroyItem&&(q.neededItem||k)===item?1:0)},0);
   rows.push({mission,scripts,raceWeights,rank:entry.alienRank,spawnRange:{low:entry.lowQty,high:entry.highQty,dQty:entry.dQty},unit:unitId,armor:unit.armor,corpseGeo:armor.corpseGeo??null,corpseBattle:armor.corpseBattle??null,recoveryItem:item,recoveryMode:mode,recipe,requires,missingResearch,requiresBaseFunc:r.requiresBaseFunc||[],materials:r.requiredItems,outputs:r.producedItems,cost:r.cost??0,time:r.time??0,minRecoveryForOneBatch:r.requiredItems[item]+consumedByResearch,consumedByResearch,unverified:['native mission generation and race selection','transport and arrival','combat victory and physical corpse/captive recovery','native recovery item mapping where not explicit','research and manufacture replay after actual recovery']});
  }
 }
}
if(!rows.length)throw Error('no-hunt-supply-candidates');
const result={schema:'ATLAS_HERBALIST_HUNT_SUPPLY_CANDIDATES_V1',status:'candidate-only-no-campaign-stock-credit',graph:path.basename(args.graph),graphSha256:sha(graphBytes),sourceCommit:graph.sourceCommit,sourceMetadataSha256:graph.sourceMetadataSha256,sourceFiles:data.meta.source.rules,state:{id:state.id,stateHash:state.stateHash,month:state.month,depth:state.depth},targets:[...wanted].sort(),rows,excluded:['unconfirmed corpseGeo fallback','other races or deployments','tactical recovery simulation','all funding and campaign calendar']};
fs.writeFileSync(args.out+'.tmp',JSON.stringify(result,null,2)+'\n');fs.renameSync(args.out+'.tmp',args.out);
console.log(JSON.stringify({rows:rows.length,targets:[...new Set(rows.flatMap(r=>Object.keys(r.outputs).filter(k=>wanted.has(k))))],state:state.id}));
