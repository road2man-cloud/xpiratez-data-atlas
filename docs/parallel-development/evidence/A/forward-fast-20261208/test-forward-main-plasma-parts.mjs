import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const prior=new URL('test-forward-main-shadow-event-index.mjs',import.meta.url);
assert.equal(createHash('sha256').update(readFileSync(prior)).digest('hex'),'17e4e00131aad074cf375d01a65e3f54154415773d34afc626244e0964641a0e');
let patched=0;
globalThis.__xpzPlasmaTransform=function(s){
 assert(s.includes('let spawnSource;const modes=')&&s.includes('freshProof.eventIndex='));
 assert.equal(++patched,1);
 function edit(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 edit('const latestWorld=q.current();','let latestWorld=q.current();');
 edit("const targets=['STR_GNOMEDISC'",String.raw`
const idxBytes=local('forward-main-shadow-event-index-result.json'),idxCheckpoint=JSON.parse(idxBytes);
assert.equal(sha(idxBytes),'62a33a8c2cf68f87b3ccce6206fed4c9a3145f6fb01dafd319d0159aa37611c2');assert(idxCheckpoint.independentReplay);
q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...idxCheckpoint.route]});assert.equal(q.actionCount(),3299);assert.equal(q.current().researched.size,2330);assert.equal(digest(q.current()),idxCheckpoint.summary.finalWorldDigest);
latestWorld=q.current();protectedIds.splice(0,protectedIds.length,...[...latestWorld.researched].filter(id=>active(latestWorld,id)));
const part='STR_PLASMA_SPITTER_PARTS',spitter='STR_PLASMA_SPITTER',comm='STR_SHADOW_COMMUNICATOR',rank='STR_CAPTAINS_RANK_10',angry='STR_GUILD_ANGRY';
const specs=[
 {craft:'STR_BATTLESHIP',terrain:'UFO_160',count:4,mission:'STR_MISSION_SUPERVISION_3',script:'ExtraSupervisions1',gate:rank,firstMonth:0,weight:100,odds:40},
 {craft:'STR_VESSEL_ABDUCTOR',terrain:'UFO_140',count:2,mission:'STR_MISSION_SUPERVISION_3',script:'ExtraSupervisions1',gate:rank,firstMonth:0,weight:100,odds:40},
 {craft:'STR_VESSEL_MARSEC_GUNSHIP',terrain:'VES_MAR_02',count:4,mission:'STR_MISSION_MARSEC_PATROL_2',script:'marsecPatrol1a',gate:angry,firstMonth:52,weight:100,odds:40}
].filter(x=>x.craft!=='STR_VESSEL_ABDUCTOR');
const partSources=[];
for(const x of specs){
 const craft=topBlocks(fl,'type',x.craft).find(b=>b.lines.includes('    battlescapeTerrainData:')),mission=topBlocks(fl,'type',x.mission).find(b=>b.lines.includes('      - ufo: '+x.craft)),script=topBlocks(fl,'type',x.script)[0],dep=topBlocks(fl,'type',x.craft).find(b=>b.lines.includes('    data:'));
 assert(craft&&mission&&script&&dep);
 assert(craft.lines.includes('      name: '+x.terrain)&&craft.lines.includes('        - name: '+x.terrain));
 const i=craft.lines.indexOf('            '+part+':');assert(i>0);const positions=craft.lines.slice(i+1).filter((line,j,all)=>j<all.findIndex(y=>!/^              - \[/.test(y))||all.every(y=>/^              - \[/.test(y)));
 assert.equal(positions.length,x.count);
 assert(script.lines.includes('        '+x.mission+': '+x.weight)&&script.lines.includes('      '+x.gate+': true')&&script.lines.includes('    executionOdds: '+x.odds));
 assert.deepEqual(script.lines.filter(y=>/^      STR_.*: (true|false)$/.test(y)),['      '+x.gate+': true']);
 const path={deployment:x.craft,mission:x.mission,script:x.script,firstMonth:x.firstMonth,lastMonth:-1,executionOdds:x.odds,monthWeights:[57,58,59,60,61,62].map(month=>({month,weight:x.weight})),researchPositive:[x.gate],researchNegative:[],itemPositive:[],itemNegative:[]};
 partSources.push({raw:{craft:{line:craft.line,positions,terrain:x.terrain},mission,script,deploymentLine:dep.line},source:{terrain:x.terrain,block:x.terrain,placement:'fixedOnBlock',count:x.count,missionPaths:[path]}});
}
assert(topBlocks(rr,'type',part)[0].lines.includes('    recover: true'));
const old=pSpawn.itemSupply[part]??{},oldMap=old.mapLoot??{};pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[part]:{...old,exists:true,mapLoot:{...oldMap,sources:[...(oldMap.sources??[]),...partSources.map(x=>x.source)],sourceCount:(oldMap.sources??[]).length+partSources.length}}}};
q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...idxCheckpoint.route]});assert.equal(digest(q.current()),idxCheckpoint.summary.finalWorldDigest);
freshProof.plasmaParts={partSources,rawResearch:rawBlock(part),rawRecipe:rawBlock('STR_PLASMA_SPITTER_A',true),policy:'one conditional recovery per exact craft/mission/script/month, no forced resources'};
console.log('PART AUDIT '+JSON.stringify([part,spitter,rank,angry,'STR_CANNONS_ASSEMBLY_2','STR_GAT_LASCANNON_PARTS','STR_GAUSS_CANNON_PARTS','STR_PLASMA_AMMO',comm].map(id=>({id,active:active(q.current(),id),stock:stock(id),rule:pSpawn.researchRules[id],supply:pSpawn.itemSupply[id]}))));
let candidate=partSources.find(x=>x.source.missionPaths[0].researchPositive.every(id=>active(q.current(),id)));
if(!candidate){for(const gate of [rank,angry]){plan(gate);if(active(q.current(),gate))break;}candidate=partSources.find(x=>x.source.missionPaths[0].researchPositive.every(id=>active(q.current(),id)));}
if(candidate){
 const p=candidate.source.missionPaths[0],src=candidate.source;
 for(const month of [57,58,59]){
  if(stock(part)>=(active(q.current(),part)?4:5))break;
  if(month<q.current().month)continue;
  if(month>q.current().month&&!apply({type:'advanceMonth',month},'parts-month:'+month))continue;
  const e={item:part,terrain:src.terrain,block:src.block,deployment:p.deployment,mission:p.mission,script:p.script,month};
  const n=stock(part);if(apply({type:'externalInputs',items:{[part]:src.count},functions:[],funds:0,assumption:true,reason:'Conditional recovery of fixed craft component placements',mapLootEvidence:e},'parts:'+month))assert.equal(stock(part),n+src.count);
 }
 if(!active(q.current(),part)&&stock(part))apply({type:'research',id:part},'parts-study');
}
const targets=['STR_GNOMEDISC'`);
 edit("for(const id of ['STR_GNOMEDISC','STR_PLASMA_SPITTER','STR_GRAVITY_PHYSICS','STR_CELESTIAL_SPIRIT_MEDDLING','STR_SHADOW_COMMUNICATOR',shadow])plan(id);","for(const id of ['STR_CANNONS_ASSEMBLY_2','STR_PLASMA_SPITTER','STR_GRAVITY_PHYSICS','STR_SHADOW_COMMUNICATOR',shadow])plan(id);");
 edit("priorActions:3284,priorResearch:2319","priorActions:3299,priorResearch:2330");
 edit("priorSha:sha(shadowBytes),scope:digest({prior:shadowCheckpoint.scope,projection:scope(pSpawn),freshProof})","priorSha:sha(idxBytes),scope:digest({prior:idxCheckpoint.scope,projection:scope(pSpawn),freshProof})");
 edit("newSuffix:route.slice(3284)","newSuffix:route.slice(3299)");
 s=s.replaceAll('XPZ_A_MAIN_SHADOW_EVENT_INDEX_V1','XPZ_A_MAIN_PLASMA_PARTS_V1').replaceAll('forward-main-shadow-event-index-pending.json','forward-main-plasma-parts-pending.json').replaceAll('forward-main-shadow-event-index-result.json','forward-main-plasma-parts-result.json');
 s=s.replace("local('forward-main-plasma-parts-result.json')","local('forward-main-shadow-event-index-result.json')");
 return s;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;const s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const anchor='return {...r,source:s};';assert.equal(s.split(anchor).length,2);return {...r,source:s.replace(anchor,'return {...r,source:globalThis.__xpzPlasmaTransform(s)};')};}});
await import(prior.href);assert.equal(patched,1);
