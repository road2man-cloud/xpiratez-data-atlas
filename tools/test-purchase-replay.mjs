import assert from 'node:assert/strict';
import {purchaseVerdict,applyPurchaseItem} from '../public/research-v2/forward/purchase-replay.mjs';
const item='TEST_ITEM',req='TEST_RESEARCH',row={exists:true,buyCost:250,buyRequires:[req],generalRequires:[],buyRequiresBaseFunc:['SHOP'],buyRequirements:[],buyRequiresCountry:null},data={itemSupply:{[item]:row}},w={researched:new Set([req]),disabled:new Set(),baseFunctions:new Set(['SHOP']),funds:600,items:{}},v=purchaseVerdict(data,w,item,2),result=applyPurchaseItem(data,w,v.step,structuredClone);
assert.equal(v.ready,true);assert.equal(v.total,500);assert.equal(result.world.funds,100);assert.equal(result.world.items[item],2);assert.equal(w.funds,600);
for(const state of [{...w,researched:new Set()},{...w,disabled:new Set([req])},{...w,baseFunctions:new Set()},{...w,funds:499},{...w,pendingFree:{}}])assert.equal(applyPurchaseItem(data,state,v.step,structuredClone).ok,false);
assert.equal(applyPurchaseItem(data,w,{...v.step,unitCost:1},structuredClone).ok,false);
assert.equal(purchaseVerdict({itemSupply:{[item]:{...row,buyRequiresCountry:'X'}}},w,item).ok,false);
console.log('purchase replay regression tests passed');