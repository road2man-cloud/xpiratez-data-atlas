import test from 'node:test';
import assert from 'node:assert/strict';
import {facilityCapabilityStep,applyFacilityCapability,readyFacilityCapabilityRoute,isFacilityCapabilityStep} from '../public/soldiers/modern/facility-capability.js';
const data={baseFacilityFunctions:{
 WELL:{provides:['WELL','SHOP'],requires:[],research:['WELL_R']},
 STILL:{provides:['ALKO'],requires:['WELL'],research:['ALKO_R']},
 MESS:{provides:['CULT','GAMB'],requires:['ALKO'],research:['MESS_R']},
 CASINO:{provides:['GAMB'],requires:[],research:['LATE']},
 BROKEN:{provides:['GAMB'],requires:[],research:['STR_UNAVAILABLE']},
 MATERIAL:{provides:['TEST'],requires:[],research:[],construction:{buildCostItems:{ORE:{build:2}}}}
}};
const world=()=>({researched:new Set(['WELL_R','ALKO_R','MESS_R']),disabled:new Set(),baseFunctions:new Set(['SHOP']),facilities:new Set(),items:{ORE:1},funds:25000,month:3});
test('ready chain uses actual provider research and predecessor functions',()=>{
 const w=world(),steps=readyFacilityCapabilityRoute(data,w,'GAMB');
 assert.deepEqual(steps.map(s=>s.facilityEvidence.facility),['WELL','STILL','MESS']);
 let current=w;
 for(const step of steps){assert(isFacilityCapabilityStep(step));const result=applyFacilityCapability(current,step,data);assert(result.ok,result.reason);current=result.world;}
 assert(current.baseFunctions.has('GAMB'));assert(current.baseFunctions.has('CULT'));
 assert.equal(current.funds,w.funds);assert.equal(current.month,w.month);assert.equal(current.facilities.size,0);
 assert.deepEqual(readyFacilityCapabilityRoute(data,current,'GAMB'),[]);
 assert(!applyFacilityCapability(current,steps.at(-1),data).ok);
});
test('reject missing research, predecessor, forged grants and insufficient materials',()=>{
 const w=world(),mess=facilityCapabilityStep('MESS',data.baseFacilityFunctions.MESS),well=facilityCapabilityStep('WELL',data.baseFacilityFunctions.WELL);
 assert(!applyFacilityCapability(w,mess,data).ok);
 w.disabled.add('WELL_R');assert(!applyFacilityCapability(w,well,data).ok);assert.equal(readyFacilityCapabilityRoute(data,w,'GAMB'),null);
 w.disabled.clear();
 assert(!applyFacilityCapability(w,{...well,functions:['WELL','SHOP','GAMB']},data).ok);
 assert(!applyFacilityCapability(w,{...well,funds:100},data).ok);
 assert(!applyFacilityCapability(w,{...well,items:{ORE:1}},data).ok);
 const material=facilityCapabilityStep('MATERIAL',data.baseFacilityFunctions.MATERIAL);
 assert(!applyFacilityCapability(w,material,data).ok);w.items.ORE=2;
 const result=applyFacilityCapability(w,material,data);assert(result.ok);assert.equal(result.world.items.ORE,0);assert.equal(w.items.ORE,2);
});
