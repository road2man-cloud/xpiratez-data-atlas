import test from 'node:test';
import assert from 'node:assert/strict';
import {newForwardSession,makeForwardIndex,forwardCandidates} from '../public/research-v2/forward/forward-core.js';
import {planResourceInputs,validateResourceEvidence,validateFixedManufacture} from '../public/research-v2/forward/resource-core.js';
import {expandResourceWorld,replayResourceSuffix} from '../public/research-v2/forward/resource-extension-core.js';
const data={meta:{source:{rules:[]}},researchRules:{A:{cost:1},B:{cost:1,dependencies:['A'],needItem:true,neededItem:'S',requiresBaseFunc:['LAB']},
 C:{cost:1,dependencies:['A'],needItem:true,neededItem:'UNKNOWN'},D:{cost:1,requiresBaseFunc:['POWER'],dependencies:['A']},
 M:{cost:1,dependencies:['A'],needItem:true,neededItem:'PRODUCT'}},
 profiles:[],transformations:[],sourceItemIds:new Set(['S','UNKNOWN','PRODUCT']),
 itemSupply:{S:{exists:true,buyCost:10,buyRequires:['A'],buyRequiresBaseFunc:[],buyRequirements:[],buyRequiresCountry:null},
 UNKNOWN:{exists:true,buyCost:0,eventGrants:[{event:'E'}]},
 PRODUCT:{exists:true,manufacture:[{id:'MAKE',quantity:1,cost:0,requires:['A'],requiresBaseFunc:['LAB'],requiredItems:{S:1}}]}},
 baseFacilityFunctions:{POWERHOUSE:{provides:['POWER'],requires:[],research:['A']},LABHOUSE:{provides:['LAB'],requires:['POWER'],research:['A']}}};
const seed=()=>{const s=newForwardSession(data);assert(s.append({type:'research',id:'A'}).ok);return s;};
const candidate=(s,id)=>forwardCandidates(makeForwardIndex(data),s.current()).find(c=>c.id===id);
test('purchase and dependent facility functions replay in source order without modifying seed',()=>{
 const s=seed(),c=candidate(s,'B'),p=planResourceInputs(data,s.current(),c);
 assert(p);assert.deepEqual(p.steps.map(x=>x.resourceEvidence.kind),['facility','facility','purchase']);
 assert.equal(p.world.items.S,1);assert(p.world.baseFunctions.has('LAB'));assert(!s.current().baseFunctions.has('LAB'));
 assert(replayResourceSuffix(data,s.current(),[...p.steps,c.step]).ok);
 assert(!validateResourceEvidence(data,s.current(),{...p.steps[2],resourceEvidence:{kind:'purchase',item:'UNKNOWN',cost:10},items:{UNKNOWN:1}}));
 assert(!planResourceInputs(data,s.current(),candidate(s,'C')));
 assert(!planResourceInputs(data,s.current(),c,{usedPurchases:new Set(['S'])}));
});
test('fixed manufacture resolves actual ingredients and refuses locked research or missing source',()=>{
 const s=seed(),c=candidate(s,'M'),p=planResourceInputs(data,s.current(),c);
 assert(p);assert.equal(p.steps.at(-1).type,'manufacture');assert.equal(p.world.items.PRODUCT,1);
 assert.equal(p.world.items.S,0);assert(!validateFixedManufacture(data,s.current(),p.steps.at(-1)));
 assert(replayResourceSuffix(data,s.current(),[...p.steps,c.step]).ok);
 const locked={...data,itemSupply:{...data.itemSupply,S:{...data.itemSupply.S,buyRequires:['NEVER']}}};
 assert(!planResourceInputs(locked,s.current(),c));
});
test('resource extension actually acquires new research and retains seed',()=>{
 const s=seed(),out=expandResourceWorld(data,s.current(),[{type:'research',id:'A'}],new Set(['A']),{rounds:3,trials:10});
 assert(out.resourceTransactions>0);assert(out.newIds.includes('B')||out.newIds.includes('M'));
 assert(out.world.researched.has('A'));assert(!out.newIds.includes('C'));
 assert(replayResourceSuffix(data,s.current(),out.suffix).ok);
});
