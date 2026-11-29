import test from 'node:test';
import assert from 'node:assert/strict';
import {newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {makeManufacturePlanner,planManufactureContinuation} from '../public/research-v2/forward/manufacture-extension-core.js';
import {makeTargetPlanner} from '../public/research-v2/forward/target-extension-core.js';
import {replayEventSuffix} from '../public/research-v2/forward/event-extension-core.js';
import {resourceParentScore} from './research-resource-bridge-v23.mjs';
const recipe=(id,inputs={})=>({id,quantity:1,cost:0,requires:[],requiresBaseFunc:[],requiredItems:inputs});
const fixture=(supply,grants={})=>({meta:{source:{rules:[]}},profiles:[],transformations:[],originRows:[],
 sourceItemIds:new Set(Object.keys(supply)),researchRules:{START:{cost:1},P:{cost:1,dependencies:['START']},T:{cost:1,dependencies:['START'],needItem:true,neededItem:'Z',destroyItem:true}},
 itemSupply:supply,researchSpawnGrants:grants});
const seed=(d,ids=['START'])=>{const s=newForwardSession(d,{contextual:true}),steps=ids.map(id=>({type:'research',id}));
 for(const step of steps){const out=s.append(step);assert(out.ok,out.reason);}return {world:s.current(),steps};};
test('V23 replenishes an earlier input consumed by a later intermediate recipe',()=>{
 const d=fixture({X:{exists:true,manufacture:[recipe('MAKE_X')]},Y:{exists:true,manufacture:[recipe('MAKE_Y',{X:1})]},Z:{exists:true,manufacture:[recipe('MAKE_Z',{X:1,Y:1})]}});
 const {world,steps}=seed(d),planner=makeManufacturePlanner(d),t={id:'T',item:'Z'};
 assert.equal(planManufactureContinuation(planner,world,steps,t,new Set(['START'])),null);
 const p=planManufactureContinuation(planner,world,steps,t,new Set(['START']),{restockPasses:2});
 assert(p);assert(p.world.researched.has('T'));assert.deepEqual(p.steps.filter(s=>s.type==='manufacture').map(s=>s.recipe),['MAKE_X','MAKE_Y','MAKE_X','MAKE_Z']);
 assert(replayEventSuffix(d,world,p.steps,steps).ok);assert.equal(world.items.X??0,0);
});
test('V23 combines a finite partial research grant and a validated manufacture',()=>{
 const d=fixture({X:{exists:true,manufacture:[recipe('MAKE_X',{Y:1})]},Y:{exists:true,buyCost:1,buyRequires:[],buyRequiresBaseFunc:[],buyRequirements:[],buyRequiresCountry:null},Z:{exists:true,manufacture:[recipe('MAKE_Z',{X:2})]}},
 {X:[{research:'P',item:'X',cap:1,sourceFiles:['fixture.rul']}]});
 const {world,steps}=seed(d,['START','P']),planner=makeManufacturePlanner(d),t={id:'T',item:'Z'},covered=new Set(['START','P']);
 assert.equal(planManufactureContinuation(planner,world,steps,t,covered),null);
 const p=planManufactureContinuation(planner,world,steps,t,covered,{partialGrants:true,restockPasses:2});
 assert(p);assert(p.world.researched.has('T'));assert(p.steps.some(s=>s.resourceEvidence?.kind==='researchGrant'&&s.items.X===1));
 assert.equal(p.steps.filter(s=>s.type==='manufacture'&&s.item==='X').length,1);
 assert(replayEventSuffix(d,world,p.steps,steps).ok);
});
test('restock cannot manufacture an unindexed ingredient or bypass a cycle',()=>{
 const d=fixture({X:{exists:true,manufacture:[recipe('CYCLE',{Z:1})]},Z:{exists:true,manufacture:[recipe('MAKE_Z',{X:1})]}});
 const {world,steps}=seed(d);assert.equal(planManufactureContinuation(makeManufacturePlanner(d),world,steps,{id:'T',item:'Z'},new Set(),{partialGrants:true,restockPasses:2}),null);
});
test('source ranking favors separately held stock and never treats a disabled target as available',()=>{
 const d=fixture({Z:{exists:true,manufacture:[recipe('MAKE_Z')]}});
 const {world}=seed(d),planner=makeTargetPlanner(d),row={id:'T',item:'Z',supply:['FIXED_MANUFACTURE'],functions:[]};
 assert(resourceParentScore(planner,row,{...world,items:{Z:1}})<resourceParentScore(planner,row,world));
 assert.equal(resourceParentScore(planner,row,{...world,disabled:new Set(['T'])}),Infinity);
});
