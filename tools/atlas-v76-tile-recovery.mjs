// Pinned binary map-tile recovery: OXCE 8.7.1 MCD and MAP layout.
// Initial map tiles are NOT actual debriefing receipts. The conditional action
// requires a selected block, full victory and survival of its selected objects.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ENGINE='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb';
const ASSETS={
 'TERRAIN/BLANKS.MCD':'e3a9aa26a2a354b1c80e083460b61be871a4d17c2e9d778320f9fd57a6a356f5',
 'TERRAIN/SEAURBAN.MCD':'fd88eed71a09cff6019f388437634f0a042b0a16cc6e667e1391f94f160d1772',
 'TERRAIN/ISLANDURBAN1.MCD':'b75c492374881e43f6c8db411e1ac27bd1ba362a39e3f81601ac585f2d39a4f3',
 'TERRAIN/ISLANDURBAN2.MCD':'913ffa5e3eb0d752323f08f7d05f8f29d380120d78d95177ccb3eb6ee40b8250',
 'TERRAIN/ISLANDURBAN3.MCD':'14a378ee966980f1915173a2eed66db91448db976d1efb811a6fc0906ee49a7a',
 'TERRAIN/SEABITS.MCD':'699a1d0ff8426508c6d89863a7fba2964a806bf1406f5e699c2e8766fc23382c',
 'MAPS/ISLANDURBANDIO03.MAP':'0ba96cc73cee57a3cafcceffe4c1af502335b0111a12f9459fd63813b20eb1e3'
};
// getMapData() subtracts each dataset's size from the unsigned tile ID.
export function decodeSpecialTiles(map,sets,target){
 const [height,width,levels]=map.subarray(0,3),n=height*width*levels;
 if(!height||!width||!levels||map.length<3+4*n||map.length>3+4*n+1||
    (map.length===4+4*n&&map.at(-1)!==0))throw Error('unsupported-map-layout');
 const offsets=[];let offset=0;
 for(const {id,bytes} of sets){
  if(!bytes.length||bytes.length%62)throw Error('invalid-mcd:'+id);
  for(let i=0;i<bytes.length/62;i++)offsets.push({dataset:id,record:i,specialType:bytes[i*62+59]});
 }
 const hits=[];
 for(let i=0;i<n;i++)for(let part=0;part<4;part++){
  const tileId=map[3+i*4+part];
  if(!tileId)continue;
  const t=offsets[tileId];
  if(!t)throw Error('map-tile-id-outside-datasets:'+tileId);
  if(t.specialType===target)hits.push({x:i%width,y:Math.floor(i/width)%height,z:levels-1-Math.floor(i/(width*height)),part,tileId,dataset:t.dataset,record:t.record});
 }
 return {width,height,levels,trailingBytes:map.length-(3+4*n),hits};
}
export function buildTileRecoveryEvidence({game,repo,yaml,files,data}){
 if(sha(fs.readFileSync(path.join(repo,'tools/headless-simulator/native/oxce-source.tar.gz')))!==ENGINE)throw Error('tile-engine-source-mismatch');
 const root=path.join(game,'user/mods/Piratez');
 const tables=Object.fromEntries(['missionScripts','alienMissions','alienDeployments','terrains','mapScripts','items','crafts'].map(k=>[k,Object.create(null)]));
 const patches=[];
 for(const {file,sha256} of [...data.meta.source.rules].sort((a,b)=>a.file.localeCompare(b.file,'en'))){
  const b=fs.readFileSync(path.join(root,'Ruleset',file));
  if(sha(b)!==sha256||files[file]!==sha256)throw Error('tile-rule-source-mismatch:'+file);
  const d=yaml.load(b.toString('utf8'),{json:true})||{};
  for(const [k,v] of Object.entries(d))if(/mcd.?patch/i.test(k)&&v&&Object.keys(v).length)patches.push({file,key:k});
  for(const [k,t] of Object.entries(tables))for(const r of d[k]||[]){
   if(r.delete){delete t[r.delete];continue;}
   const id=r.type||r.name||r.id;if(id)t[id]={...t[id],...r};
  }
 }
 if(patches.length)throw Error('tile-patches-unsupported');
 const T=tables,mission='STR_LOC_MONSTER_HUNT_GIANTSPIDER',script='monsterHunt1b',terrain='ISLANDURBAN',block='ISLANDURBANDIO03',item='STR_COCONUT';
 const expected={type:script,missionWeights:{0:{[mission]:100}},regionWeights:{0:{REGION_MONSTER_HUNT_GIANTSPIDER:100}},useTable:false,researchTriggers:{STR_MONSTER_HUNT:true},executionOdds:10,startDelay:1000,randomDelay:40000};
 const d=T.alienDeployments[mission],m=T.alienMissions[mission],t=T.terrains[terrain],b=t?.mapBlocks?.find(x=>x.name===block),c=T.crafts.STR_FIREFOX;
 if(!same(T.missionScripts[script],expected)||m?.objective!==3||!same(m.raceWeights?.[0],{STR_MONSTER_RACE:100})||
    !d?.terrains?.includes(terrain)||d.width!==50||d.length!==50||d.height!==9||d.startingCondition||d.depth||d.nextStage||d.objectiveType||d.refNode||
    t?.script!==terrain||t.refNode||!b||b.width!==20||b.length!==20||b.groups!==undefined||b.refNode||
    !same(T.mapScripts[terrain]?.commands?.find(x=>x.type==='addBlock'&&x.executions===4),{type:'addBlock',size:2,executions:4})||
    c?.soldiers!==15||c.costBuy!==1500000||!same(c.requires,['STR_FIREFOX_TRANSPORT']))
   throw Error('tile-route-source-mismatch');
 const names=['BLANKS','SEAURBAN','ISLANDURBAN1','ISLANDURBAN2','ISLANDURBAN3','SEABITS'];
 if(!same(t.mapDataSets,names))throw Error('tile-dataset-order-mismatch');
 const i=T.items[item],recipe=data.campaignAssets.deterministicManufacture.STR_MEDI_KIT,q=data.researchRules[item];
 if(!i||i.specialType!==67||i.refNode||i.recoveryDividers||i.recoveryTransformations||Object.values(T.items).filter(x=>x.specialType===67).length!==1||
    !q?.needItem||!q.destroyItem||q.neededItem!==item||!recipe||
    !same(recipe.materials,{[item]:1})||!same(recipe.outputs,{STR_MEDI_KIT:1})||
    !same(recipe.requires,['STR_MEDI_KIT'])||!same(recipe.functions,['ALKO'])||recipe.time!==420||recipe.cost!==1000)
   throw Error('tile-recovery-or-medical-recipe-mismatch');
 const read=f=>{const bytes=fs.readFileSync(path.join(root,f));if(sha(bytes)!==ASSETS[f])throw Error('tile-asset-source-mismatch:'+f);return bytes;};
 const decoded=decodeSpecialTiles(read('MAPS/'+block+'.MAP'),names.map(id=>({id,bytes:read('TERRAIN/'+id+'.MCD')})),67);
 if(decoded.width!==20||decoded.height!==20||decoded.levels!==5||decoded.hits.length!==18||
    decoded.hits.some(x=>x.tileId!==117||x.dataset!=='ISLANDURBAN2'||x.record!==47))throw Error('tile-count-mismatch');
 return {schema:'ATLAS_CONDITIONAL_SPECIAL_TILE_RECOVERY_V1',sourceFingerprint:data.meta.source.metadataSha256,engineArchiveSha256:ENGINE,sourceFiles:{...files},assets:ASSETS,
  route:{mission,script,terrain,block,item,count:decoded.hits.length,specialType:67,tiles:decoded.hits,datasetOrder:names,trailingMapBytes:decoded.trailingBytes,
   month:5,difficulty:1,researchRequired:['STR_MONSTER_HUNT','STR_FIREFOX_TRANSPORT'],craft:'STR_FIREFOX',executionOdds:10,encounterOrdinal:1,regionWeights:expected.regionWeights,
   selection:'one 20x20 default-group block from four conditional addBlock attempts; no placement guarantee'},
  recipe:{id:'STR_MEDI_KIT',materials:recipe.materials,outputs:recipe.outputs,time:recipe.time,cost:recipe.cost,functions:recipe.functions},
  scope:'conditional initial map object count; full victory and undamaged surviving objects assumed; no native recovery receipt or guarantee'};
}
