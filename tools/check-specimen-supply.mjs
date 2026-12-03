import assert from 'node:assert/strict';
import {specimenPurchase,applySpecimenPurchase,indexedFiniteSupply,mapSpecimenRoutes,checkMapSpecimenAssumption} from '../public/soldiers/modern/specimen-supply.js';
const data={itemSupply:{S:{exists:true,buyCost:20,generalRequires:['A'],buyRequires:['B'],buyRequiresBaseFunc:['F'],buyRequirements:[]},
 T:{exists:true,buyCost:0,eventGrants:[{event:'E',grants:[{mode:'everyMulti',count:3}],scriptIds:['SCRIPT'],scriptRoutes:[{script:'SCRIPT',mode:'oneTimeSequential'}]}]}},researchRules:{}};
const world={researched:new Set(['A','B']),disabled:new Set(),baseFunctions:new Set(['F']),items:{S:1},funds:100};
assert.deepEqual(specimenPurchase(data,'S',2),{item:'S',count:2,cost:40,research:['A','B'],functions:['F']});
const a={type:'purchaseSpecimen',item:'S',count:2,assumeAvailability:true};
const r=applySpecimenPurchase(world,a,data);assert(r.ok);assert.equal(r.world.items.S,3);assert.equal(r.world.funds,60);assert.equal(world.items.S,1);
assert(!applySpecimenPurchase({...world,disabled:new Set(['B'])},a,data).ok);
assert(!applySpecimenPurchase({...world,pendingFree:{}},a,data).ok);
assert(!applySpecimenPurchase({...world,funds:39},a,data).ok);
assert.equal(specimenPurchase(data,'T',1),null);
assert.equal(indexedFiniteSupply(data,'T').cap,3);
assert.equal(indexedFiniteSupply(data,'S'),null);
console.log('PASS specimen store gates, stock, cost and finite event evidence');

const mapData={itemSupply:{I:{exists:true,mapLoot:{sources:[{terrain:'T',block:'B',placement:'fixedOnBlock',count:2,missionPaths:[{deployment:'D',mission:'M',script:'S',executionOdds:75,firstMonth:1,lastMonth:5,monthWeights:[{month:2,weight:100},{month:4,weight:20}],researchPositive:['A'],researchNegative:['C'],itemPositive:[],itemNegative:[]}]}]}}}};
const route=mapSpecimenRoutes(mapData,'I',2,0)[0];assert.equal(route.evidence.month,2);
assert.equal(mapSpecimenRoutes(mapData,'I',2,3)[0].evidence.month,4);
assert.equal(mapSpecimenRoutes(mapData,'I',3,0).length,0);
assert.equal(mapSpecimenRoutes(mapData,'I',1,5).length,0);
const mapWorld={...world,month:2,otherItems:{}};
const action={type:'externalInputs',items:{I:2},assumption:true,reason:'fixture',mapLootEvidence:route.evidence};
assert(checkMapSpecimenAssumption(mapWorld,action,mapData).ok);
assert(!checkMapSpecimenAssumption({...mapWorld,month:3},action,mapData).ok);
assert(!checkMapSpecimenAssumption({...mapWorld,researched:new Set(['A','C'])},action,mapData).ok);
assert(!checkMapSpecimenAssumption({...mapWorld,disabled:new Set(['A'])},action,mapData).ok);
assert(!checkMapSpecimenAssumption(mapWorld,{...action,items:{I:3}},mapData).ok);
assert(!checkMapSpecimenAssumption(mapWorld,{...action,mapLootEvidence:{...route.evidence,block:'OTHER'}},mapData).ok);
console.log('PASS map specimen assumptions remain bounded by exact indexed mission conditions');

// A previously claimed source-month cannot hide another indexed positive month.
const later=mapSpecimenRoutes(mapData,'I',2,0,{excludeEvidence:e=>e.month===2})[0];
assert.equal(later.evidence.month,4);
assert.equal(mapSpecimenRoutes(mapData,'I',2,0,{excludeEvidence:e=>e.month===2||e.month===4}).length,0);
assert.equal(mapSpecimenRoutes(mapData,'I',3,0,{excludeEvidence:e=>e.month===2}).length,0);
assert.equal(mapSpecimenRoutes(mapData,'I',2,0)[0].evidence.month,2);
assert(checkMapSpecimenAssumption({...mapWorld,month:4},{...action,mapLootEvidence:later.evidence},mapData).ok);
assert(!checkMapSpecimenAssumption({...mapWorld,month:3},{...action,mapLootEvidence:{...later.evidence,month:3}},mapData).ok);
console.log('PASS claimed map source-month does not hide later explicit positive months');

// Random placement is evidence for a single conditional draw, not fixed loot.
const randomMap=structuredClone(mapData);
const src=randomMap.itemSupply.I.mapLoot.sources[0];
src.placement='randomOnBlock';delete src.count;
src.draws=[{itemDraws:1,occurrences:1,poolLength:13,mixed:true}];
const randomRoute=mapSpecimenRoutes(randomMap,'I',1,2)[0];
assert.equal(randomRoute.evidence.placement,'randomOnBlock');
assert.equal(mapSpecimenRoutes(randomMap,'I',2,2).length,0);
assert.equal(mapSpecimenRoutes(randomMap,'I',1,5).length,0);
const drawAction={...action,items:{I:1},mapLootEvidence:randomRoute.evidence};
assert(checkMapSpecimenAssumption(mapWorld,drawAction,randomMap).ok);
assert(!checkMapSpecimenAssumption(mapWorld,drawAction,mapData).ok);
assert(!checkMapSpecimenAssumption(mapWorld,{...drawAction,mapLootEvidence:route.evidence},randomMap).ok);
src.draws[0].occurrences=0;
assert.equal(mapSpecimenRoutes(randomMap,'I',1,2).length,0);
console.log('PASS indexed random map draws remain single-unit conditional recovery');
