// Conditional single academy encounter: selected surviving tiles and live capture.
// All credits are conditional on one shared battle outcome, never independent grants.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {decodeSpecialTiles} from './atlas-v76-tile-recovery.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ENGINE='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb';
const ASSETS={
 'TERRAIN/BLANKS.MCD':'e3a9aa26a2a354b1c80e083460b61be871a4d17c2e9d778320f9fd57a6a356f5',
 'TERRAIN/CULTIVAT_PP.MCD':'9e2f0ad159c3739966dc4302142fc8367f009f67b5213f917f48d2c5b84cc697',
 'TERRAIN/BARN_PP.MCD':'7b0f3e68d196f8b22a6dcb02d107988aa7d4a419f8a3caf9a988306bfea03ce5',
 'TERRAIN/ROADS.MCD':'4f658605a97d984d01fb3a5c175ac566020ac7e615957e08102c45e95d5b70c8',
 'TERRAIN/CULTMACHINES.MCD':'310c78b659063b2cd6b278b656d8e0f7850779baa5bc924372f0fe1ed623b013',
 'MAPS/CULTAFARM20.MAP':'d9a1414b346c79f06a4e848f3a31aba1074120015c337fc82bed79591db837dc'
};
export function buildAcademyEvidence({game,repo,yaml,files,data}){
 if(sha(fs.readFileSync(path.join(repo,'tools/headless-simulator/native/oxce-source.tar.gz')))!==ENGINE)throw Error('academy-engine-mismatch');
 const root=path.join(game,'user/mods/Piratez');
 const T=Object.fromEntries(['missionScripts','alienMissions','alienDeployments','terrains','mapScripts','items','crafts','regions','alienRaces','units','armors','facilities'].map(k=>[k,Object.create(null)]));
 let texture=null;
 const merge=d=>{
  if(Object.entries(d).some(([k,v])=>/mcd.?patch/i.test(k)&&v&&Object.keys(v).length))throw Error('academy-mcd-patches-unmodeled');
  for(const t of d.globe?.textures||[])if(t.id===-21)texture={...texture,...t};
  for(const [k,t] of Object.entries(T))for(const r of d[k]||[]){
   if(r.delete){delete t[r.delete];continue;}
   const id=r.type||r.name||r.id;if(id)t[id]={...t[id],...r};
  }
 };
 // Include standard item/facility defaults used by the containment accounting.
 for(const f of ['items.rul','facilities.rul']){
  const b=fs.readFileSync(path.join(game,'standard/xcom1',f));if(sha(b)!==files[f])throw Error('academy-standard-source-mismatch:'+f);
  merge(yaml.load(b.toString('utf8'),{json:true})||{});
 }
 for(const {file,sha256} of [...data.meta.source.rules].sort((a,b)=>a.file.localeCompare(b.file,'en'))){
  const b=fs.readFileSync(path.join(root,'Ruleset',file));
  if(sha(b)!==sha256||files[file]!==sha256)throw Error('academy-rule-mismatch:'+file);
  merge(yaml.load(b.toString('utf8'),{json:true})||{});
 }
 const mission='STR_LOC_ACADEMY_OUTPOST',script='academyOutpost',region='REGION_ACADEMY_OUTPOST_TEMPERATE',deployment='STR_LOC_ACADEMY_OUTPOST_TEMPERATE';
 const terrain='CULTA_PP',block='CULTAFARM20',race='STR_SECTOID_NONCOM',medic='STR_SECTOID_MEDIC',weed='STR_SECTOWEED';
 const s=T.missionScripts[script],m=T.alienMissions[mission],d=T.alienDeployments[deployment],t=T.terrains[terrain],r=T.regions[region];
 const expected={type:script,firstMonth:0,missionWeights:{0:{[mission]:100}},regionWeights:{0:{[region]:45,REGION_ACADEMY_OUTPOST_JUNGLE:15,REGION_ACADEMY_OUTPOST_COLD:25,REGION_ACADEMY_OUTPOST_DESERT:15}},useTable:false,executionOdds:22,startDelay:1000,randomDelay:40000};
 if(!same(s,expected)||m?.objective!==3||m.spawnZone!==0||!same(m.raceWeights,{0:{[race]:90,STR_ZOMBIE:10}})||
    !r?.missionZones?.[0]?.length||!r.missionZones[0].every(x=>x[4]===-21)||!same(texture?.deployments,{[deployment]:100})||
    !d?.terrains?.includes(terrain)||d.width!==60||d.length!==60||d.height!==10||d.startingCondition||d.nextStage||d.depth||d.objectiveType||d.refNode)
   throw Error('academy-mission-source-mismatch');
 const spawn=d.data?.find(x=>x.alienRank===3),u=T.units[medic],a=T.armors[u?.armor],i=T.items[medic],q=data.researchRules[medic];
 if(T.alienRaces[race]?.members?.[3]!==medic||T.alienRaces[race]?.refNode||!spawn||spawn.lowQty!==1||spawn.highQty!==1||spawn.dQty!==0||spawn.customUnitType||
    !u||u.refNode||u.capturable===false||u.liveAlien!==undefined||u.spawnUnit||u.civilianRecoveryType||u.canSurrender!==true||
    !a||a.refNode||!T.items[a.corpseBattle?.[0]]||T.items[a.corpseBattle[0]].recover===false||
    !i||i.refNode||(i.prisonType??0)!==0||i.recoveryTransformations||i.recoveryDividers||
    !q?.needItem||!q.destroyItem||q.neededItem!==medic||!q.unlocks.includes('STR_HEALER_PLUS')||!q.getOneFree.includes('STR_ACADEMY_CORPSE'))
   throw Error('academy-medic-source-mismatch');
 const c=T.crafts.STR_FIREFOX,j=T.facilities.STR_JAIL;
 if(c?.soldiers!==15||c.costBuy!==1500000||!same(c.requires,['STR_FIREFOX_TRANSPORT'])||j?.aliens!==15||(j.prisonType??0)!==0)throw Error('academy-containment-or-transport-mismatch');
 const names=['BLANKS','CULTIVAT_PP','BARN_PP','ROADS','CULTMACHINES'],b=t?.mapBlocks?.find(x=>x.name===block),wi=T.items[weed];
 if(!same(t?.mapDataSets,names)||t.script!=='FARM'||t.refNode||!b||b.width!==10||b.length!==10||b.groups!==undefined||b.refNode||
    !T.mapScripts.FARM?.commands?.some(x=>same(x,{type:'addBlock',size:1,executions:5}))||
    !wi||wi.specialType!==26||wi.refNode||wi.recoveryDividers||wi.recoveryTransformations||Object.values(T.items).filter(x=>x.specialType===26).length!==1)
    throw Error('academy-farm-source-mismatch');
 const read=f=>{const bytes=fs.readFileSync(path.join(root,f));if(sha(bytes)!==ASSETS[f])throw Error('academy-asset-mismatch:'+f);return bytes;};
 const decoded=decodeSpecialTiles(read('MAPS/'+block+'.MAP'),names.map(id=>({id,bytes:read('TERRAIN/'+id+'.MCD')})),26);
 if(decoded.width!==10||decoded.height!==10||decoded.levels!==4||decoded.hits.length!==8)throw Error('academy-weed-tile-count-mismatch');
 const containmentItems=Object.entries(T.items).filter(([,r])=>r.liveAlien===true&&(r.prisonType??0)===0).map(([k])=>k).sort();
 const containmentFacilities=Object.fromEntries(Object.entries(T.facilities).filter(([,r])=>Number.isSafeInteger(r.aliens)&&r.aliens>0&&(r.prisonType??0)===0).map(([k,r])=>[k,r.aliens]).sort(([a],[b])=>a.localeCompare(b)));
 return {schema:'ATLAS_CONDITIONAL_ACADEMY_RECOVERY_V1',sourceFingerprint:data.meta.source.metadataSha256,engineArchiveSha256:ENGINE,sourceFiles:{...files},assets:ASSETS,
  route:{mission,script,region,deployment,terrain,block,race,medic,weed,items:{[medic]:1,[weed]:8},tiles:decoded.hits,specialType:26,datasetOrder:names,month:5,difficulty:1,executionOdds:22,regionWeight:45,raceWeight:90,rank:3,minimumRequestedSpawns:1,craft:'STR_FIREFOX',researchRequired:['STR_FIREFOX_TRANSPORT'],prisonType:0},
  containmentItems,containmentFacilities,scope:'one conditional selected academy battle, full victory, one live capture and eight surviving map objects; no actual mission, transport, capture or debriefing receipt'};
}
