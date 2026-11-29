// Source-bound conditional food recovery and fixed poison event.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const ENGINE='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function buildFoodRouteEvidence({game,repo,yaml,files,data}){
 if(sha(fs.readFileSync(path.join(repo,'tools/headless-simulator/native/oxce-source.tar.gz')))!==ENGINE)throw Error('food-engine-source-mismatch');
 const T=Object.fromEntries(['missionScripts','alienMissions','alienDeployments','terrains','mapScripts','items','crafts','events','eventScripts'].map(k=>[k,Object.create(null)]));
 for(const {file,sha256} of [...data.meta.source.rules].sort((a,b)=>a.file.localeCompare(b.file,'en'))){
  const b=fs.readFileSync(path.join(game,'user/mods/Piratez/Ruleset',file));
  if(sha(b)!==sha256||files[file]!==sha256)throw Error('food-rule-source-mismatch:'+file);
  const doc=yaml.load(b.toString('utf8'),{json:true})||{};
  for(const [k,t] of Object.entries(T))for(const r of doc[k]||[]){
   if(r.delete){delete t[r.delete];continue;}
   const id=r.type||r.name||r.id;if(id)t[id]={...t[id],...r};
  }
 }
 const mission='STR_LOC_MONSTER_HUNT_MEGASCORPION',script='monsterHunt1a',terrain='URBANJUNKUFO';
 const s=T.missionScripts[script],m=T.alienMissions[mission],d=T.alienDeployments[mission],t=T.terrains[terrain],c=T.crafts.STR_FIREFOX;
 const expectedScript={type:script,missionWeights:{0:{[mission]:100}},regionWeights:{0:{REGION_MONSTER_HUNT_MEGASCORPION:100}},useTable:false,researchTriggers:{STR_MONSTER_HUNT:true},executionOdds:10,startDelay:1000,randomDelay:40000};
 if(!same(s,expectedScript)||!same(T.missionScripts.monsterHunt1a1,{...expectedScript,type:'monsterHunt1a1'})||m?.objective!==3||!same(m.raceWeights?.[0],{STR_MONSTER_RACE:100})||
    !d?.terrains?.includes(terrain)||d.width!==50||d.length!==50||d.startingCondition||d.nextStage||d.unlockedResearch||d.depth||d.refNode||
    t?.script!=='STANDARDROADS6'||t.refNode||!same(T.mapScripts[t.script]?.commands?.at(-1),{type:'fillArea'})||
    c?.costBuy!==1500000||c.soldiers!==15||!same(c.requires,['STR_FIREFOX_TRANSPORT'])||!c.battlescapeTerrainData)
   throw Error('food-map-route-source-mismatch');
 // Native MapBlock default group 0, MapScript default size 1/group 0,
 // fillArea chooses eligible blocks; placement and available space are assumed.
 // Intact consumable medikits recover through all their remaining charge pools.
 const routes=[];
 for(const [ordinal,block,expected] of [[1,'URBANJUNK14',{STR_APPLE:21}],[2,'URBANJUNKDIO_04',{STR_MUTANT_EGG:4,STR_MUTANT_FISH:2}]]){
  const matches=t.mapBlocks.filter(b=>b.name===block),b=matches[0];
  if(matches.length!==1||b.width!==10||b.length!==10||b.groups!==undefined||b.refNode||
     Object.keys(b).some(k=>!['name','width','length','items'].includes(k))||
     !same(Object.fromEntries(Object.entries(b.items).map(([id,p])=>[id,p.length])),expected))
    throw Error('food-block-source-mismatch:'+block);
  for(const [id,positions] of Object.entries(b.items)){
   const i=T.items[id];
   if(!i||i.refNode||i.recover===false||i.battleType!==6||i.isConsumable!==true||i.painKiller!==1||
      i.recoveryTransformations||i.recoveryDividers||
      positions.some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isSafeInteger)||p[0]<0||p[0]>=10||p[1]<0||p[1]>=10||p[2]!==0))
    throw Error('food-block-item-source-mismatch:'+id);
  }
  routes.push({id:block,mission,script:ordinal===1?script:'monsterHunt1a1',terrain,ordinal,items:expected,positions:b.items,month:5,difficulty:1,
   researchRequired:['STR_MONSTER_HUNT','STR_FIREFOX_TRANSPORT'],craft:'STR_FIREFOX',craftListPrice:c.costBuy,
   executionOdds:10,regionWeights:s.regionWeights,raceWeights:m.raceWeights[0],selection:'conditional default-group 10x10 fillArea block'});
 }
 const event='STR_ASSASSINATION_ATTEMPT',scriptId='STR_ASSASSINATION_ATTEMPT_1',e=T.events[event],es=T.eventScripts[scriptId];
 const grants=['STR_ANARCHY_BOMB','STR_KNOIF','STR_MEGASCORPION_POISON','STR_HIDEOUT_CLEANING_BILL'];
 if(!e||Object.keys(e).some(k=>!['name','description','background','everyItemList','timer','timerRandom'].includes(k))||
    !same(e.everyItemList,grants)||e.timer!==60||e.timerRandom!==43400||grants.some(k=>!T.items[k])||
    !same(es,{type:scriptId,eventWeights:{0:{STR_ASSASSINATION_ATTEMPT_DUEL:25,[event]:100},9:{[event]:100}},minDifficulty:1,firstMonth:0,executionOdds:23}))
    throw Error('poison-event-source-mismatch');
 const eventRoute={event,items:Object.fromEntries(grants.map(k=>[k,1])),funds:0,points:0,script:{script:scriptId,mode:'weighted',
  monthWeights:[{month:0,weight:100,totalWeight:125},{month:9,weight:100,totalWeight:100}],firstMonth:0,lastMonth:null,
  executionOdds:23,researchPositive:[],researchNegative:[],otherConditions:{minDifficulty:1}},sourceSha256:files['Piratez_Events.rul']};
 return {schema:'ATLAS_CONDITIONAL_FOOD_RECOVERY_V1',sourceFingerprint:data.meta.source.metadataSha256,engineArchiveSha256:ENGINE,sourceFiles:{...files},
  routes,eventRoute,scope:'two distinct conditional encounters; assumed terrain, block placement, intact item recovery and transport; no native certification'};
}
