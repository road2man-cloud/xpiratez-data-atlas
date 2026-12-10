import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-smuggler-auto-v1.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'e39cc7183add708613736ace90e0d634656fdd0dcccf2aa48b22d51be989a864');
assert.equal(sha(readFileSync(new URL('forward-main-smuggler-auto-v1-result.json',import.meta.url))),'fbbf3f4d18304181b9479f55d433f56ab69582c97d487b78b23b9b5d9c60796a');
for(const n of ['forward-main-plasma-lookup-v1-pending.json','forward-main-plasma-lookup-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
let transformed=0;
globalThis.__plasmaLookupTransform=function(t){
 assert.equal(++transformed,1);function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevRat.route]});",String.raw`
const prevAutoBytes=local('forward-main-smuggler-auto-v1-result.json'),prevAuto=JSON.parse(prevAutoBytes);
assert.equal(sha(prevAutoBytes),'fbbf3f4d18304181b9479f55d433f56ab69582c97d487b78b23b9b5d9c60796a');assert(prevAuto.independentReplay);
const partId='STR_PLASMA_SPITTER_PARTS',spitterId='STR_PLASMA_SPITTER',gravityId='STR_GRAVITY_PHYSICS',craftId='STR_VESSEL_MARSEC_GUNSHIP',missionId='STR_MISSION_MARSEC_PATROL_2',scriptId='marsecPatrol1a';
let plasmaProof;
{
const plasmaBytes=local('plasma-craft-source-audit-result.json');assert.equal(sha(plasmaBytes),'73c80110c62a53c4acf9a64a381a7008ec8ef3e66e5f55294f536413ccb57202');
const plasmaAudit=JSON.parse(plasmaBytes),craftProof=plasmaAudit.craftRows.find(x=>x.craft===craftId),pathProof=plasmaAudit.paths.find(x=>x.craft===craftId&&x.mission===missionId&&x.script===scriptId);
assert.equal(craftProof.count,4);assert.equal(pathProof.weightAt57,100);assert.equal(craftProof.terrain,'VES_MAR_02');assert.equal(craftProof.block,'VES_MAR_02');
const craftBlock=topBlocks(fl,'type',craftId).find(x=>x.lines.includes('    battlescapeTerrainData:')),depBlock=topBlocks(fl,'type',craftId).find(x=>x.lines.includes('    data:')),missionBlock=topBlocks(fl,'type',missionId)[0],scriptBlock=topBlocks(fl,'type',scriptId)[0],regionBlock=topBlocks(pl,'type','REGION_WORLD_MARSEC')[0];
assert.equal(craftBlock.line,craftProof.line);assert(craftProof.deployments.includes(depBlock.line));
assert(craftBlock.lines.includes('      name: VES_MAR_02')&&craftBlock.lines.includes('        - name: VES_MAR_02'));
const ix=craftBlock.lines.indexOf('            '+partId+':');assert(ix>0);assert.deepEqual(craftBlock.lines.slice(ix+1,ix+5).map(x=>x.trim()),craftProof.positions);assert(!/^              - \[/.test(craftBlock.lines[ix+5]));
assert.deepEqual(scriptBlock.lines.filter(x=>x.trim()&&!x.trim().startsWith('#')),pathProof.rawScript);
assert(scriptBlock.lines.includes('    firstMonth: 28')&&scriptBlock.lines.includes('        REGION_WORLD_MARSEC: 100')&&scriptBlock.lines.includes('    executionOdds: 40')&&scriptBlock.lines.includes('    useTable: false'));
assert.deepEqual(scriptBlock.lines.filter(x=>/^      STR_.*: (true|false)$/.test(x)),['      STR_GUILD_ANGRY: true']);assert(regionBlock.lines.includes('    missionZones: *SECTION_GLOBAL_MISSION_ZONES'));
const wave=missionBlock.lines.indexOf('      - ufo: '+craftId);assert(wave>0);assert(missionBlock.lines.includes('        STR_MARSEC: 100')&&missionBlock.lines[wave+1]==='        count: 3'&&missionBlock.lines[wave+2]==='        trajectory: P_PATROL');
assert(!depBlock.lines.some(x=>/^    startingCondition:/.test(x)));
assert(topBlocks(rr,'type',partId)[0].lines.includes('    recover: true'));
const partRule=rawBlock(partId);assert(partRule.lines.includes('    lookup: '+spitterId)&&partRule.lines.includes('    needItem: true')&&partRule.lines.includes('    destroyItem: true')&&partRule.lines.includes('    requiresBaseFunc: [STUDY, WORKS]'));
assert(rawBlock(gravityId).lines.includes('      - '+spitterId));
const source={placement:'fixedOnBlock',count:4,terrain:'VES_MAR_02',block:'VES_MAR_02',missionPaths:[{deployment:craftId,mission:missionId,script:scriptId,firstMonth:28,lastMonth:-1,executionOdds:40,monthWeights:[{month:58,weight:100},{month:59,weight:100}],researchPositive:['STR_GUILD_ANGRY'],researchNegative:[],itemPositive:[],itemNegative:[]}]};
const priorPart=pSpawn.itemSupply[partId]??{},priorMap=priorPart.mapLoot??{},rows=priorMap.sources??[];
pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[partId]:{...priorPart,exists:true,mapLoot:{...priorMap,sourceCount:rows.length+1,sources:[...rows,source]}}}};
plasmaProof={auditSha:sha(plasmaBytes),craft:craftProof,mission:missionBlock,script:scriptBlock,region:regionBlock,deploymentLine:depBlock.line,source,partRule,policy:'Conditional intact recovery of four fixed craft components after interception and successful battle; one receipt only. Not actual combat or installed engine certification.'};
}
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevAuto.route]});
`);
 edit("assert.equal(q.actionCount(),3315);assert.equal(q.current().researched.size,2342);assert.equal(digest(q.current()),prevRat.summary.finalWorldDigest);","assert.equal(q.actionCount(),3321);assert.equal(q.current().researched.size,2349);assert.equal(digest(q.current()),prevAuto.summary.finalWorldDigest);");
 const start=t.indexOf("const doc='STR_TEC_006',neg='STR_SMUGGLER_NEGOTIATOR';"),end=t.indexOf("console.log('CHAIN AFTER ",start);assert(start>0&&end>start);
 t=t.slice(0,start)+String.raw`
assert(active(q.current(),'STR_TEC_006')&&active(q.current(),'STR_SMUGGLER_NEGOTIATOR')&&active(q.current(),comm));
freshProof.plasmaLookup=plasmaProof;
console.log('PLASMA BEFORE '+JSON.stringify({part:active(q.current(),partId),spitter:active(q.current(),spitterId),partStock:stock(partId),gate:active(q.current(),'STR_GUILD_ANGRY'),functions:[...q.current().baseFunctions],lookup:pSpawn.researchRules[partId].lookup}));
if(!active(q.current(),partId)&&!stock(partId)){
 assert(active(q.current(),'STR_GUILD_ANGRY'));
 assert(!q.exportRoute().steps.some(x=>x.mapLootEvidence?.item===partId&&x.mapLootEvidence?.script===scriptId));
 const c=mod.mapSpecimenRoutes(pSpawn,partId,4,q.current().month).find(x=>x.evidence.terrain==='VES_MAR_02'&&x.evidence.block==='VES_MAR_02'&&x.evidence.deployment===craftId&&x.evidence.script===scriptId);
 assert(c);assert.equal(c.evidence.month,q.current().month);
 const receipt={type:'externalInputs',items:{[partId]:4},functions:[],funds:0,assumption:true,reason:'Conditional intact recovery of fixed Marsec gunship components',mapLootEvidence:c.evidence};
 assert(mod.checkMapSpecimenAssumption(q.current(),receipt,pSpawn).ok);
 if(apply(receipt,'marsec-plasma-parts')){assert.equal(stock(partId),4);const n=q.actionCount();assert(!q.append(receipt).ok);assert.equal(q.actionCount(),n);}
}
if(stock(partId)&&!active(q.current(),partId)){const n=stock(partId);if(apply({type:'research',id:partId},'plasma-parts-study'))assert.equal(stock(partId),n-1);}
console.log('PLASMA LOOKUP '+JSON.stringify({parts:active(q.current(),partId),spitter:active(q.current(),spitterId),stock:stock(partId)}));
if(active(q.current(),spitterId)){plan(gravityId);if(active(q.current(),gravityId))plan(shadow);}
console.log('PLASMA AFTER '+JSON.stringify([partId,spitterId,gravityId,shadow].map(id=>({id,active:active(q.current(),id),stock:stock(id),missing:missing(id)}))));
`+t.slice(end);
 edit('priorActions:3315,priorResearch:2342','priorActions:3321,priorResearch:2349');
 edit('priorSha:sha(prevRatBytes),scope:digest({prior:prevRat.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevAutoBytes),scope:digest({prior:prevAuto.scope,projection:scope(pSpawn),freshProof})');
 edit('newSuffix:route.slice(3315)','newSuffix:route.slice(3321)');
 t=t.replaceAll('forward-main-smuggler-auto-v1-pending.json','forward-main-plasma-lookup-v1-pending.json').replaceAll("new URL('forward-main-smuggler-auto-v1-result.json'","new URL('forward-main-plasma-lookup-v1-result.json'").replace('XPZ_A_MAIN_SMUGGLER_AUTO_V1','XPZ_A_MAIN_PLASMA_LOOKUP_V1');
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-smuggler-auto-v1-pending.json','forward-main-smuggler-auto-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');assert.equal(s.split('\n return t;\n').length,2);return {...r,source:s.replace('\n return t;\n','\n return globalThis.__plasmaLookupTransform(t);\n')};}});
await import(prior.href);assert.equal(transformed,1);
