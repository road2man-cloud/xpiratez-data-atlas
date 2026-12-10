import assert from 'node:assert/strict';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const ref='f0134ef8065799c7723953d64b565f7832bfd782',repo='repos/MeridianOXC/OpenXcom';
const engine=[];
function source(path,checks){const x=JSON.parse(execFileSync('gh',['api',repo+'/contents/'+path+'?ref='+ref],{maxBuffer:10*1024*1024}));const b=Buffer.from(x.content,'base64');const t=b.toString('utf8');for(const c of checks)assert(t.includes(c),path+': '+c);engine.push({path,blob:x.sha,sha256:sha(b),checks});return t;}
source('src/Mod/MapDataSet.cpp',['unsigned char Target_Type;','setSpecialType((int)mcd.Target_Type, (TilePart)mcd.Tile_Type)']);
source('src/Mod/MapData.h',['DEATH_TRAPS=200']);
source('src/Mod/RuleTerrain.cpp',['if (*id < mdf->getSize())','*id -= mdf->getSize();','return mdf->getObject(*id);']);
source('src/Battlescape/BattlescapeGenerator.cpp',['terrainObjectID = ((unsigned char)value[part])','unsigned int mapDataID = terrainObjectID','terrain->getMapData(&mapDataID, &mapDataSetID)','z += sizez - 1;']);
source('src/Battlescape/DebriefingState.cpp',['rule->getSpecialType() > 1 && rule->getSpecialType() < DEATH_TRAPS','_recoveryStats[rule->getSpecialType()] = item','specialType != nonRecoverType','addStat(_recoveryStats[specialType]->name, 1, _recoveryStats[specialType]->value);']);
const names=['BLANKS','WHITEBASES01','WHITEBASES02','WHITEBASES03','WHITEBASES04','WHITEBASES05','WHITEBITS'];
const sets=names.map(name=>{const b=readFileSync(root+'TERRAIN/'+name+'.MCD');assert.equal(b.length%62,0);return {name,count:b.length/62,sha256:sha(b),special102:Array.from({length:b.length/62},(_,i)=>i).filter(i=>b[i*62+59]===102)}});
assert.deepEqual(sets.flatMap(x=>x.special102.map(i=>[x.name,i])),[['WHITEBASES04',20]]);
const key=sets.slice(0,4).reduce((n,x)=>n+x.count,0)+20;assert.equal(key,188);
const hits=[],padding=[];
for(const name of readdirSync(root+'MAPS').filter(x=>/^WHITEBASE.*\.MAP$/i.test(x))){const b=readFileSync(root+'MAPS/'+name),[y,x,z]=b;const end=3+4*x*y*z;assert(b.length===end||(b.length===end+1&&b[end]===0));if(b.length!==end)padding.push({name,trailingBytes:b.length-end});for(let i=3;i<end;i++)if(b[i]===key){const t=Math.floor((i-3)/4);hits.push({name,sha256:sha(b),mapDimensions:[x,y,z],tile:t,part:(i-3)%4,x:t%x,y:Math.floor(t/x)%y,z:z-1-Math.floor(t/(x*y))});}}
assert.equal(hits.length,1);assert.equal(hits[0].name,'WHITEBASE_13.MAP');assert.equal(hits[0].part,3);
function readRule(name){const b=readFileSync(root+'Ruleset/'+name);return {sha256:sha(b),lines:b.toString('utf8').split(/\r?\n/)};}
const main=readRule('Piratez.rul'),planet=readRule('Piratez_Planet.rul'),fac=readRule('Piratez_Factions.rul'),maps=readRule('Piratez_Mapscripts.rul');
function findBlock(r,head,pred=()=>true){const rows=[];for(let i=0;i<r.lines.length;i++){if(r.lines[i]!==head)continue;let j=i+1;while(j<r.lines.length&&!/^  - /.test(r.lines[j])&&!/^[A-Za-z][^ :]*:/.test(r.lines[j]))j++;rows.push({line:i+1,lines:r.lines.slice(i,j)});}const v=rows.find(pred);assert(v,head);return v;}
const item=findBlock(main,'  - type: STR_SHADOW_COMMUNICATOR');assert(item.lines.includes('    specialType: 102'));assert(item.lines.includes('    recoveryPoints: 100'));
const terrain=findBlock(planet,'  - name: WHITEBASE_INFLIL1');const ds=terrain.lines.slice(terrain.lines.indexOf('    mapDataSets:')+1,terrain.lines.indexOf('    script: WHITEBASE_INFLIL1')).map(x=>x.trim().slice(2));assert.deepEqual(ds,names);
const bi=terrain.lines.indexOf('      - name: WHITEBASE_13');assert(terrain.lines.slice(bi,bi+4).includes('        groups: 7'));assert.equal(terrain.lines.filter(x=>x==='        groups: 7').length,1);
const map=findBlock(maps,'  - type: WHITEBASE_INFLIL1'),mi=map.lines.indexOf('    - type: addBlock #shadow comms');assert(mi>=0&&map.lines[mi+1]==='      groups: 7');
const dep=findBlock(fac,'  - type: STR_LOC_SMUGGLER_BASE',x=>x.lines.includes('      - WHITEBASE_INFLIL1'));assert(!dep.lines.some(x=>/^    objectiveType: 102$/.test(x)));assert(dep.lines.includes('    startingCondition: STR_STARCON_NOHELMET'));
const mission=findBlock(fac,'  - type: STR_LOC_SMUGGLER_BASE',x=>x.lines.includes('    waves: *dummyWave'));const scripts=['SmugglerHideout','SmugglerHideoutLate'].map(id=>findBlock(fac,'  - type: '+id));assert(scripts.every(x=>x.lines.includes('        STR_LOC_SMUGGLER_BASE: 100')));assert(scripts[1].lines.includes('      STR_TEC_007: true')&&scripts[1].lines.includes('    executionOdds: 15'));
const previous=readFileSync(new URL('forward-main-shadow-event-index-result.json',import.meta.url));assert.equal(sha(previous),'62a33a8c2cf68f87b3ccce6206fed4c9a3145f6fb01dafd319d0159aa37611c2');
const result={schema:'XPZ_A_SHADOW_COMMUNICATOR_MAP_RECOVERY_V1',priorSha:sha(previous),engine:{repo,ref,files:engine,versionLimitation:'Upstream OXCE-plus source, not verified identical to installed custom binary'},rawHashes:{main:main.sha256,planet:planet.sha256,factions:fac.sha256,mapscripts:maps.sha256},item:{id:'STR_SHADOW_COMMUNICATOR',line:item.line,specialType:102},sets,tileKey:key,hits,padding,terrain:{line:terrain.line,id:'WHITEBASE_INFLIL1',group:7,block:'WHITEBASE_13'},selector:{line:map.line+mi,command:map.lines.slice(mi,mi+2)},deployment:{id:dep.lines[0].trim(),line:dep.line,startingCondition:'STR_STARCON_NOHELMET',objectiveType102:false},mission:{line:mission.line,id:'STR_LOC_SMUGGLER_BASE'},scripts,quantity:1,recoveryCondition:'Conditional non-aborted completed mission with surviving special tile, not explicit ground item; candidate map selection and engine version require validation',routeExtended:false,actualGameCertified:false};
writeFileSync(new URL('shadow-communicator-map-recovery-result.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({hit:hits[0],tileKey:key,mission:result.mission,selector:result.selector,scripts:scripts.map(x=>({id:x.lines[0],line:x.line})),routeExtended:false}));
