import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-shadow-tile-single-restore-v3.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'c9810cb4e01ca0839adab438b0651f404d7d72e9e04f8670f869ec19c97f1ec2');
assert.equal(sha(readFileSync(new URL('forward-main-shadow-tile-single-v3-result.json',import.meta.url))),'33c99ec641735dd6ed75920ac07b285c9c39a895dea7145a6c33f3fafc1eb96b');
for(const n of ['forward-main-smuggler-chain-v1-pending.json','forward-main-smuggler-chain-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
let transformed=0;
globalThis.__smugglerTransform=function(t){
 assert.equal(++transformed,1);assert.equal(sha(Buffer.from(t)),'ca8afe4126dee9019cf82d2f5ca7f7d098a359eb8aad8489c5e9ab301aba5443');
 function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit('let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...idxCheckpoint.route]});',String.raw`
const previousV3=local('forward-main-shadow-tile-single-v3-result.json'),previousV3Result=JSON.parse(previousV3);
assert.equal(sha(previousV3),'33c99ec641735dd6ed75920ac07b285c9c39a895dea7145a6c33f3fafc1eb96b');assert(previousV3Result.independentReplay);
const smugglerProofs=[];
function localMission(script,mission,region,race,positive,negative,odds,itemNegative=[]){
 const sc=topBlocks(fl,'type',script)[0],m=topBlocks(fl,'type',mission).find(b=>b.lines.includes('    raceWeights:')),dep=topBlocks(fl,'type',mission).find(b=>b.lines.includes('    data:'));
 assert(sc&&m&&dep);assert(sc.lines.includes('        '+mission+': 100')&&sc.lines.includes('        '+region+': 100')&&sc.lines.includes('    executionOdds: '+odds)&&sc.lines.includes('    useTable: false'));
 assert.deepEqual(sc.lines.filter(x=>/^      STR_.*: (true|false)$/.test(x)),[...positive.map(x=>'      '+x+': true'),...negative.map(x=>'      '+x+': false')]);
 assert.deepEqual(sc.lines.filter(x=>/^       STR_.*: (true|false)$/.test(x)),itemNegative.map(x=>'       '+x+': false'));
 assert(!sc.lines.some(x=>/^    (firstMonth|lastMonth|maxRuns|minDifficulty|maxDifficulty|conditionals):/.test(x)));
 assert(m.lines.includes('          '+race+': 100')&&m.lines.includes('    waves: *dummyWave'));const regionBlock=topBlocks(pl,'type',region)[0];assert(regionBlock?.lines.includes('    missionZones:'));
 return {sc,m,dep,regionBlock,path:{deployment:mission,mission,script,race,wave:1,firstMonth:0,lastMonth:-1,executionOdds:odds,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:positive,researchNegative:negative,itemPositive:[],itemNegative}};
}
function rankProof(mp,n){
 const indices=mp.dep.lines.map((x,i)=>/^      - alienRank: /.test(x)?i:-1).filter(i=>i>=0);
 const j=indices.findIndex(i=>mp.dep.lines[i]==='      - alienRank: '+n);assert(j>=0);const i=indices[j],lines=mp.dep.lines.slice(i,indices[j+1]??mp.dep.lines.length);assert(lines.includes('        lowQty: 1')&&lines.includes('        highQty: 1'));
 return {row:j+1,lines,line:mp.dep.line+i};
}
const supplyAdd={...pSpawn.itemSupply};
function sourceAdd(id,source,proof){assert(pSpawn.sourceItemIds.has(id));const old=supplyAdd[id]??{},m=old.mapLoot??{},rows=m.sources??[];supplyAdd[id]={...old,exists:true,mapLoot:{...m,sourceCount:rows.length+1,sources:[...rows,source]}};smugglerProofs.push({id,source,proof});}
const hunt=localMission('technocracyDetectiveHunt','STR_LOC_DETECTIVE_HUNT','REGION_DETECTIVE_HUNT','STR_MEGAPOL_AND_FACTIONS_MIXED',['STR_TEC_052'],['STR_TEC_053'],65),hr=rankProof(hunt,0);
const sets53=[];for(const l of hr.lines.slice(hr.lines.indexOf('        itemSets:')+1)){if(l==='          -')sets53.push([]);else if(/^            - STR_/.test(l))sets53.at(-1).push(l.trim().slice(2));}assert.equal(sets53.length,5);assert(sets53.every(x=>x.filter(y=>y==='STR_TEC_053').length===1));
assert(!topBlocks(rr,'type','STR_TEC_053')[0].lines.some(x=>/recover: false|recoverable: false/.test(x)));
sourceAdd('STR_TEC_053',{placement:'deploymentItemSet',count:1,oncePerCampaign:true,deployment:hunt.path.deployment,deploymentRow:hr.row,itemLevels:[0,1,2,3,4],missionPaths:[hunt.path]},{script:hunt.sc,mission:hunt.m,rank:hr,region:hunt.regionBlock});
const polis=localMission('technocracyTerminalTerror','STR_LOC_POLIS_TERMINAL','REGION_POLIS_TERMINAL','STR_CIVILIANZ_CITY',['STR_TEC_004'],['STR_TEC_005'],50);
const hide=localMission('SmugglerHideout','STR_LOC_SMUGGLER_BASE','REGION_SMUGGLER_BASE','STR_SMUGGLER',['STR_TEC_006'],['STR_TEC_007'],40,['STR_SMUGGLER_NEGOTIATOR','STR_SMUGGLER_NEGOTIATOR_BROKEN']);
function capture(id,n,mp){
 const rank=rankProof(mp,n),race=topBlocks(fl,'id',mp.path.race)[0],members=race.lines.filter(x=>/^      - STR_/.test(x)).map(x=>x.trim().slice(2).split(/\s+/)[0]);assert.equal(members[n],id);
 const live=topBlocks(fl,'type',id).find(x=>x.lines.includes('    liveAlien: true'));assert(live?.lines.includes('    recover: true'));
 sourceAdd(id,{placement:'deploymentLiveCapture',count:1,oncePerCampaign:true,captureUnit:id,captureRank:n,deployment:mp.path.deployment,deploymentRow:rank.row,missionPaths:[mp.path]},{script:mp.sc,mission:mp.m,region:mp.regionBlock,rank,race,live});
}
capture('STR_HUMAN_CLERK_CORRUPT',16,polis);capture('STR_SMUGGLER_NEGOTIATOR',8,hide);
const lair=localMission('technocracySmugglerLair','STR_LOC_SMUGGLER_LAIR','REGION_SMUGGLER_LAIR','STR_SMUGGLER',['STR_TEC_005'],['STR_SMUGGLER_NEGOTIATOR'],50);
assert(lair.dep.lines.includes('    script: SEWERS_SMUGGLERS')&&lair.dep.lines.includes('      - SEWERS'));
const sewer=topBlocks(pl,'name','SEWERS')[0],smMap=topBlocks(ml,'type','SEWERS_SMUGGLERS')[0],bix=sewer.lines.indexOf('      - name: CYBERWEBDIO_00');
assert.deepEqual(sewer.lines.slice(bix,bix+7),['      - name: CYBERWEBDIO_00','        width: 20','        length: 20','        groups: 8','        items:','          STR_TEC_006:','            - [4, 15, 2]']);
const smi=smMap.lines.indexOf('      groups: 8');assert.deepEqual(smMap.lines.slice(smi-2,smi+1),['    - type: addBlock','      size: 2','      groups: 8']);
assert(!topBlocks(rr,'type','STR_TEC_006')[0].lines.some(x=>/recover: false|recoverable: false/.test(x)));
sourceAdd('STR_TEC_006',{placement:'fixedOnBlock',count:1,terrain:'SEWERS',block:'CYBERWEBDIO_00',missionPaths:[{...lair.path,monthWeights:[57,58,59,60,61,62,63,64,65].map(month=>({month,weight:100}))}]},{script:lair.sc,mission:lair.m,region:lair.regionBlock,block:sewer.lines.slice(bix,bix+7),selector:smMap.lines.slice(smi-2,smi+1)});
assert(rawBlock('STR_HUMAN_CLERK_CORRUPT').lines.includes('    lookup: STR_TEC_005'));assert(rawBlock('STR_SMUGGLER_NEGOTIATOR').lines.includes('    destroyItem: false'));
pSpawn={...pSpawn,itemSupply:supplyAdd};
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...previousV3Result.route]});
`);
 const begin=t.indexOf('if(!active(q.current(),comm)&&!stock(comm)){'),end=t.indexOf('assert([...latestWorld.researched]',begin);assert(begin>0&&end>begin);
 t=t.slice(0,begin)+String.raw`
freshProof.smugglerChain={priorSha:sha(previousV3),sources:smugglerProofs,policy:'Conditional successful missions and source-bound recovery, no actual game certification. Obtain communicator before negotiator; do not infer capture from rank absent in lair.'};
function directClaim(id,placement){
 if(active(q.current(),id)||stock(id))return;
 const candidates=mod.mapSpecimenRoutes(pSpawn,id,1,q.current().month).filter(x=>x.evidence.placement===placement||(placement==='fixedOnBlock'&&!x.evidence.placement));
 const c=candidates.find(x=>x.researchPositive.every(k=>active(q.current(),k))&&!x.researchNegative.some(k=>active(q.current(),k))&&x.itemNegative.every(k=>!stock(k)&&!q.current().otherItems?.[k]));
 if(!c){console.log('NO ELIGIBLE RECEIPT '+id+' '+JSON.stringify(candidates));return;}
 const r={type:'externalInputs',items:{[id]:1},functions:[],funds:0,assumption:true,reason:'Conditional exact source-bound recovery: '+id,mapLootEvidence:c.evidence};
 if(c.evidence.month>q.current().month&&!apply({type:'advanceMonth',month:c.evidence.month},'receipt-month:'+id))return;
 assert(mod.checkMapSpecimenAssumption(q.current(),r,pSpawn).ok);
 if(apply(r,'receipt:'+id)){assert.equal(stock(id),1);const n=q.actionCount();assert(!q.append(r).ok);assert.equal(q.actionCount(),n);}
}
function study(id){if(!active(q.current(),id)&&stock(id))apply({type:'research',id},'study:'+id);}
const frontier=['STR_TEC_052','STR_TEC_053','STR_TEC_004','STR_HUMAN_CLERK_CORRUPT','STR_TEC_005','STR_TEC_006','STR_PERSUASION','STR_SMUGGLER_NEGOTIATOR',comm];
console.log('CHAIN BEFORE '+JSON.stringify(frontier.map(id=>({id,active:active(q.current(),id),stock:stock(id),missing:missing(id)}))));
plan('STR_TEC_052');
directClaim('STR_TEC_053','deploymentItemSet');study('STR_TEC_053');plan('STR_TEC_004');
directClaim('STR_HUMAN_CLERK_CORRUPT','deploymentLiveCapture');study('STR_HUMAN_CLERK_CORRUPT');
directClaim('STR_TEC_006','fixedOnBlock');study('STR_TEC_006');
directClaim(comm,'specialTileRecovery');
if(stock(comm)){plan('STR_PERSUASION');directClaim('STR_SMUGGLER_NEGOTIATOR','deploymentLiveCapture');study('STR_SMUGGLER_NEGOTIATOR');plan(comm);}
console.log('CHAIN AFTER '+JSON.stringify(frontier.map(id=>({id,active:active(q.current(),id),stock:stock(id),missing:missing(id)}))));
`+t.slice(end);
 edit('priorSha:sha(idxBytes),scope:digest({prior:idxCheckpoint.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(previousV3),scope:digest({prior:previousV3Result.scope,projection:scope(pSpawn),freshProof})');
 t=t.replaceAll('forward-main-shadow-tile-single-v3-pending.json','forward-main-smuggler-chain-v1-pending.json').replaceAll("new URL('forward-main-shadow-tile-single-v3-result.json'","new URL('forward-main-smuggler-chain-v1-result.json'").replace('XPZ_A_MAIN_SHADOW_TILE_SINGLE_V3','XPZ_A_MAIN_SMUGGLER_CHAIN_V1');
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="if(run)for(const n of ['forward-main-shadow-tile-single-v3-pending.json','forward-main-shadow-tile-single-v3-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');assert.equal(s.split('\n return out;\n').length,2);return {...r,source:s.replace('\n return out;\n','\n return globalThis.__smugglerTransform(out);\n')};}});
if(!process.argv.includes('--run'))process.argv.push('--run');
await import(prior.href);assert.equal(transformed,1);
