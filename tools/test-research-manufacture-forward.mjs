import test from 'node:test';
import assert from 'node:assert/strict';
import {newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {makeManufacturePlanner,planManufactureContinuation,expandManufactureWorld} from '../public/research-v2/forward/manufacture-extension-core.js';
import {replayResourceSuffix} from '../public/research-v2/forward/resource-extension-core.js';
import {planManufactureFunding,validateResourceEvidence} from '../public/research-v2/forward/resource-core.js';
const data={meta:{source:{rules:[]}},profiles:[],transformations:[],originRows:[],sourceItemIds:new Set(['X','Y','Z']),
 researchRules:{A:{cost:1},P:{cost:1,dependencies:['A']},K:{cost:1,dependencies:['P']},
  T:{cost:1,dependencies:['A'],needItem:true,neededItem:'Z',destroyItem:true}},
 researchSpawnGrants:{X:[{research:'P',item:'X',cap:1,sourceFiles:['fixture.rul']}]},
 itemSupply:{X:{exists:true},Y:{exists:true,manufacture:[{id:'MAKE_Y',quantity:1,cost:4,requires:['K'],requiresBaseFunc:[],requiredItems:{X:1}}]},
 Z:{exists:true,manufacture:[{id:'MAKE_Z',quantity:1,cost:6,requires:['K'],requiresBaseFunc:[],requiredItems:{Y:1}}]}}};
const first={type:'research',id:'A'};
function seed(d=data){const s=newForwardSession(d,{contextual:true});assert(s.append(first).ok);return s;}
test('fixed research output feeds two deterministic recipes and target specimen research',()=>{
 const s=seed(),planner=makeManufacturePlanner(data),t=planner.targets.find(t=>t.id==='T');
 assert(t.spawnIngredient);
 const p=planManufactureContinuation(planner,s.current(),[first],t,new Set(['A']));
 assert(p);assert(p.world.researched.has('T'));assert(!s.current().researched.has('P'));
 assert.deepEqual(p.steps.filter(s=>s.type==='manufacture').map(s=>s.recipe),['MAKE_Y','MAKE_Z']);
 assert.deepEqual(p.steps.filter(s=>s.resourceEvidence?.kind==='manufactureFunds').map(s=>s.funds),[4,6]);
 assert.equal(p.world.funds,0);assert.equal(p.world.items.X,0);assert.equal(p.world.items.Y,0);assert.equal(p.world.items.Z,0);
 assert(replayResourceSuffix(data,s.current(),p.steps,[first]).ok);
 for(const step of p.steps){const out=s.append(step);assert(out.ok,out.reason);}
});
test('funding is exact and cannot be diverted or left as an admitted route',()=>{
 const s=seed(),p=planManufactureContinuation(makeManufacturePlanner(data),s.current(),[first],{id:'T',item:'Z'},new Set(['A']));
 assert(p);const at=p.steps.findIndex(s=>s.resourceEvidence?.kind==='manufactureFunds');
 for(const step of p.steps.slice(0,at))assert(s.append(step).ok);
 const f=p.steps[at],m=p.steps[at+1];
 assert.equal(planManufactureFunding(data,s.current(),m).funds,4);
 assert(!validateResourceEvidence(data,s.current(),{...f,funds:f.funds+1}));
 assert(s.append(f).ok);assert(!s.append({type:'research',id:'T'}).ok);assert(!s.append({...m,recipe:'MAKE_Z'}).ok);
 assert(!replayResourceSuffix(data,seed().current(),p.steps.slice(0,at+1),[first]).ok);
 assert(s.append(m).ok);assert.equal(s.current().funds,0);
});
test('missing source or cyclic ingredient never becomes a granted specimen',()=>{
 const broken={...data,researchSpawnGrants:{}},s=seed(broken),t={id:'T',item:'Z'};
 assert.equal(planManufactureContinuation(makeManufacturePlanner(broken),s.current(),[first],t,new Set()),null);
 const cyclic={...broken,itemSupply:{...broken.itemSupply,X:{exists:true,manufacture:[{id:'CYCLE',quantity:1,cost:0,requires:[],requiresBaseFunc:[],requiredItems:{Z:1}}]}}};
 assert.equal(planManufactureContinuation(makeManufacturePlanner(cyclic),seed(cyclic).current(),[first],t,new Set()),null);
});
test('production counts only replayed new research with a manufactured specimen',()=>{
 const s=seed(),out=expandManufactureWorld(data,s.current(),[first],new Set(['A']),{rounds:2,trials:2,scanLimit:8});
 assert.deepEqual(out.completedTargets,['T']);assert(out.newIds.includes('T'));
 assert(out.suffix.some(s=>s.type==='manufacture'));assert(replayResourceSuffix(data,s.current(),out.suffix,[first]).ok);
});
