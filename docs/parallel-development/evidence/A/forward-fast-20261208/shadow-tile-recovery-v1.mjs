import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export const item='STR_SHADOW_COMMUNICATOR';
export const proofSha='5073c57eeeab890abf747147049da83f548ca09611c209ba93bd7d3c55d8a06e';
const terrain='WHITEBASE_INFLIL1',block='WHITEBASE_13',mission='STR_LOC_SMUGGLER_BASE';
const root='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/';
export function loadProof(){
 const b=readFileSync(new URL('shadow-communicator-map-recovery-result.json',import.meta.url));assert.equal(sha(b),proofSha);
 const j=JSON.parse(b);assert.equal(j.quantity,1);assert.equal(j.item.specialType,102);assert.equal(j.tileKey,188);assert.equal(j.hits.length,1);assert.equal(j.hits[0].part,3);
 const map=readFileSync(root+'MAPS/'+j.hits[0].name);assert.equal(sha(map),j.hits[0].sha256);assert.equal(map[3+33*4+3],188);
 for(const s of j.sets)assert.equal(sha(readFileSync(root+'TERRAIN/'+s.name+'.MCD')),s.sha256);
 for(const [k,n] of Object.entries({main:'Piratez.rul',planet:'Piratez_Planet.rul',factions:'Piratez_Factions.rul',mapscripts:'Piratez_Mapscripts.rul'}))assert.equal(sha(readFileSync(root+'Ruleset/'+n)),j.rawHashes[k]);
 assert.equal(j.terrain.id,terrain);assert.equal(j.terrain.group,7);assert.equal(j.terrain.block,block);assert.equal(j.mission.id,mission);
 return j;
}
const base={placement:'specialTileRecovery',count:1,oncePerCampaign:true,terrain,block,mapScript:terrain,deployment:mission,specialType:102,tileKey:188,proofSha};
const common={deployment:mission,mission,firstMonth:0,lastMonth:-1,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],itemPositive:[]};
export const tileSource={...base,missionPaths:[
 {...common,script:'SmugglerHideout',executionOdds:40,researchPositive:['STR_TEC_006'],researchNegative:['STR_TEC_007'],itemNegative:['STR_SMUGGLER_NEGOTIATOR','STR_SMUGGLER_NEGOTIATOR_BROKEN']},
 {...common,script:'SmugglerHideoutLate',executionOdds:15,researchPositive:['STR_TEC_007'],researchNegative:[],itemNegative:[]}
]};
export function addTileSource(data){
 const old=data.itemSupply[item]??{},map=old.mapLoot??{},rows=map.sources??[];
 assert(!rows.some(x=>x.placement==='specialTileRecovery'));
 return {...data,itemSupply:{...data.itemSupply,[item]:{...old,exists:true,mapLoot:{...map,sources:[...rows,tileSource],sourceCount:rows.length+1}}}};
}
export function patchTileValidator(s){
 function patch(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 const canonical=JSON.stringify(tileSource);
 patch("  if(deploymentPlacement(source.placement)){",`  if(source.placement==='specialTileRecovery'){
   const exact=${canonical};
   const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
   if(item!=='STR_SHADOW_COMMUNICATOR'||(!allowPartial&&count!==1)||!eq(source,exact))continue;
   for(const path of source.missionPaths){
    const evidence={item,placement:source.placement,oncePerCampaign:true,terrain:source.terrain,block:source.block,mapScript:source.mapScript,deployment:path.deployment,mission:path.mission,script:path.script,specialType:102,tileKey:188,proofSha:source.proofSha};
    const month=deploymentRecoveryMonth(path,currentMonth,m=>excludeEvidence({...evidence,month:m}));
    if(month!==null)out.push({evidence:{...evidence,month},researchPositive:path.researchPositive,researchNegative:path.researchNegative,itemPositive:path.itemPositive,itemNegative:path.itemNegative,...(allowPartial?{quantity:1}:{})});
   }continue;
  }
  if(deploymentPlacement(source.placement)){`);
 patch("export function mapSpecimenClaimKey(e){",`export function mapSpecimenClaimKey(e){
 if(e?.placement==='specialTileRecovery')return JSON.stringify(['specialTileRecovery',e.item,e.deployment,e.terrain,e.block,e.specialType,e.tileKey]);`);
 patch("export function sameMapSpecimenSource(a,b){",`export function sameMapSpecimenSource(a,b){
 if(a?.placement==='specialTileRecovery'||b?.placement==='specialTileRecovery')return !!a&&!!b&&a.oncePerCampaign===true&&b.oncePerCampaign===true&&['item','placement','terrain','block','mapScript','deployment','mission','script','specialType','tileKey','proofSha'].every(k=>a[k]===b[k]);`);
 patch(" if(e.placement==='deploymentLiveCapture')return",` if(e.placement==='specialTileRecovery')return {ok:true,notes:['Conditional intact special tile recovery: '+e.deployment+' / '+e.block+' / type 102','One conservative receipt per campaign; non-aborted successful mission, map placement, tile survival and installed binary not certified']};
 if(e.placement==='deploymentLiveCapture')return`);
 return s;
}
