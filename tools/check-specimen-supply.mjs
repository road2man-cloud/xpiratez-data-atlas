import assert from 'node:assert/strict';
import {specimenPurchase,applySpecimenPurchase,indexedFiniteSupply} from '../public/soldiers/modern/specimen-supply.js';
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
