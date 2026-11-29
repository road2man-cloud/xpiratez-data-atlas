// Conditional, source-pinned corpse recovery routes. No native combat claim.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const engine='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb';
export function buildHuntRecoveryEvidence({game,repo,yaml,files,data}){
 if(sha(fs.readFileSync(path.join(repo,'tools/headless-simulator/native/oxce-source.tar.gz')))!==engine)throw Error('hunt-native-source-mismatch');
 const tables=Object.fromEntries(['missionScripts','alienMissions','alienDeployments','alienRaces','units','armors','crafts','items'].map(k=>[k,Object.create(null)]));
 for(const {file,sha256} of [...data.meta.source.rules].sort((a,b)=>a.file.localeCompare(b.file,'en'))){
  const b=fs.readFileSync(path.join(game,'user/mods/Piratez/Ruleset',file));
  if(sha(b)!==sha256||files[file]!==sha256)throw Error('hunt-rule-source-mismatch:'+file);
  const doc=yaml.load(b.toString('utf8'),{json:true})||{};
  for(const [k,t] of Object.entries(tables))for(const r of doc[k]||[]){
   if(r.delete){delete t[r.delete];continue;}
   const id=r.type||r.name||r.id;if(id)t[id]={...t[id],...r};
  }
 }
 const {missionScripts:S,alienMissions:M,alienDeployments:D,alienRaces:R,units:U,armors:A,crafts:C,items:I}=tables;
 const craft=C.STR_FIREFOX;
 if(craft?.costBuy!==1500000||craft.soldiers!==15||JSON.stringify(craft.requires)!=='["STR_FIREFOX_TRANSPORT"]'||!craft.battlescapeTerrainData)throw Error('hunt-transport-source-mismatch');
 const race=R.STR_MONSTER_RACE;
 if(!race?.members||race.membersRandom||race.refNode)throw Error('hunt-race-source-mismatch');
 const routes={};
 const specs=[
  ['STR_LOC_MONSTER_HUNT_BLOOD_DOG','monsterHunt1d','STR_BLOOD_DOG_TERRORIST','BANDIT_ARMOR_P6','STR_BLOOD_DOG_CORPSE',4,2,1,10],
  ['STR_LOC_MONSTER_HUNT_SHAMBLER','monsterHunt2','STR_SHAMBLER_TERRORIST','SHAMBLER_ARMOR','STR_SHAMBLER_CORPSE',0,1,2,30]
 ];
 for(const [id,script,unit,armor,item,rank,count,maxEncounters,odds] of specs){
  const s=S[script],m=M[id],d=D[id],a=A[armor],u=U[unit],e=d?.data?.[0];
  const allowed=new Set(['type','missionWeights','regionWeights','useTable','researchTriggers','executionOdds','startDelay','randomDelay']);
  const triggers=s?.researchTriggers||{};
  if(!s||Object.keys(s).some(k=>!allowed.has(k))||s.executionOdds!==odds||s.useTable!==false||
   JSON.stringify(s.missionWeights)!==JSON.stringify({0:{[id]:100}})||
   JSON.stringify(triggers)!==JSON.stringify(id.endsWith('BLOOD_DOG')?{STR_MONSTER_HUNT:true}:{})||
   !m||m.objective!==3||JSON.stringify(m.raceWeights?.[0])!=='{"STR_MONSTER_RACE":100}'||
   !d||d.data.length!==1||d.alienRace||d.race||d.startingCondition||d.depth||d.nextStage||d.unlockedResearch||d.refNode||
   e.alienRank!==rank||e.customUnitType||race.members[rank]!==unit||u?.armor!==armor||u.refNode||
   !a||a.refNode||a.corpseGeo!==item||!a.corpseBattle?.length||!I[item])throw Error('hunt-deployment-source-mismatch:'+id);
  // OXCE experienced difficulty: lowQty unless medQty > 0, then midpoint.
  const minimum=e.medQty>0?e.lowQty+Math.trunc((e.medQty-e.lowQty)/2):e.lowQty;
  if(!Number.isSafeInteger(minimum)||minimum<count)throw Error('hunt-quantity-bound:'+id);
  const parts=a.corpseBattle.map(k=>({id:k,rule:I[k]}));
  if(parts.some(({rule:r})=>!r||r.refNode)||parts[0].rule.battleType!==11||parts[0].rule.recover===false||parts[0].rule.recoverCorpse===false||
     parts.slice(1).some(({rule:r})=>r.recover!==false&&r.recoverCorpse!==false)||
     I[item].recoveryTransformations||I[item].recoveryDividers)throw Error('hunt-corpse-recovery-source-mismatch:'+id);
  const recipe=id.endsWith('BLOOD_DOG')?'STR_BLOOD_DOG_CORPSE_EXTRACTION':'STR_SHAMBLER_CORPSE_EXTRACTION';
  const target=id.endsWith('BLOOD_DOG')?'STR_MONSTER_EYE':'STR_BIG_BONE';
  const r=data.campaignAssets.deterministicManufacture[recipe],q=data.researchRules[item];
  if(!r||r.materials[item]!==1||r.outputs[target]!== (id.endsWith('BLOOD_DOG')?1:2)||!r.requires.includes(item)||!r.requires.includes('STR_SKINNING')||
     !q?.needItem||!q.destroyItem||q.neededItem!==item)throw Error('hunt-extraction-source-mismatch:'+id);
  routes[id]={id,script,unit,armor,item,rank,count,maxEncounters,minimumRequestedSpawns:minimum,difficulty:1,
   month:5,executionOdds:odds,researchRequired:[...new Set([...Object.keys(triggers),'STR_SKINNING','STR_FIREFOX_TRANSPORT'])],
   race:'STR_MONSTER_RACE',raceWeights:m.raceWeights[0],regionWeights:s.regionWeights,craft:'STR_FIREFOX',craftListPrice:craft.costBuy,
   corpseBattle:a.corpseBattle,recipe,target,sourceFingerprint:data.meta.source.metadataSha256};
 }
 return {schema:'ATLAS_CONDITIONAL_HUNT_RECOVERY_V1',sourceFingerprint:data.meta.source.metadataSha256,engineArchiveSha256:engine,
  sourceFiles:{...files},routes,scope:'conditional distinct hunt occurrences; source-backed corpse mapping; no native arrival, victory, recovery, scheduling or economy certification'};
}
