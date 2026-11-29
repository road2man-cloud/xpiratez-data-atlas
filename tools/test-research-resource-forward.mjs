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

import {fixedEventAllowance,planEventGrant} from '../public/research-v2/forward/event-material-core.js';
const eventData={...data,researchRules:{...data.researchRules,E:{cost:0,dependencies:['NEVER']},C:{...data.researchRules.C,destroyItem:true}},
  eventResearchSources:{E:[{event:'EV',choiceCount:1,scripts:[{script:'EV_SCRIPT',mode:'fixed',executionOdds:100}]}]},
  itemSupply:{...data.itemSupply,UNKNOWN:{exists:true,buyCost:0,eventGrants:[{event:'EV',scriptIds:['EV_SCRIPT'],grants:[{mode:'every',count:1},{mode:'everyMulti',count:2},{mode:'randomMulti',count:99}]}]}}};
test('fixed event rewards require an actual witnessed event and never count random rewards',()=>{
 const s=newForwardSession(eventData);
 assert.equal(fixedEventAllowance(eventData,s.current(),[],'UNKNOWN').length,0);
 assert(s.append({type:'research',id:'A'}).ok);
 assert(s.append({type:'eventResearch',event:'EV',script:'EV_SCRIPT',research:'E',assumeOutcome:true}).ok);
 const prefix=s.history().map(x=>x.step);
 assert.equal(fixedEventAllowance(eventData,s.current(),prefix,'UNKNOWN')[0].remaining,3);
 assert.equal(fixedEventAllowance(eventData,s.current(),[],'UNKNOWN').length,0);
 const c=candidate(s,'C'),p=planResourceInputs(eventData,s.current(),c,{history:prefix});
 assert(p);assert.equal(p.steps[0].resourceEvidence.kind,'eventGrant');
 assert.equal(p.steps[0].resourceEvidence.cap,3);
 assert(replayResourceSuffix(eventData,s.current(),[...p.steps,c.step],prefix).ok);
 assert(!replayResourceSuffix(eventData,s.current(),[...p.steps,c.step],[]).ok);
 const forged={...p.steps[0],resourceEvidence:{...p.steps[0].resourceEvidence,sourceStep:0}};
 assert(!s.append(forged).ok);
 assert(s.append(p.steps[0]).ok);assert(s.append(c.step).ok);
 assert.equal(s.current().items.UNKNOWN,0);
 const history=s.history().map(x=>x.step);
 assert.equal(fixedEventAllowance(eventData,s.current(),history,'UNKNOWN')[0].remaining,2);
 const last=planEventGrant(eventData,s.current(),history,'UNKNOWN',2);
 assert(s.append(last).ok);assert(!s.append(last).ok);
});
test('all earlier external inputs charge the fixed event allowance, including unknown attribution',()=>{
 const s=newForwardSession(eventData);assert(s.append({type:'research',id:'A'}).ok);
 assert(s.append({type:'externalInputs',items:{UNKNOWN:3},functions:[],reason:'legacy resource assumption',assumption:true}).ok);
 assert(s.append({type:'eventResearch',event:'EV',script:'EV_SCRIPT',research:'E',assumeOutcome:true}).ok);
 assert(s.append({type:'research',id:'C'}).ok);
 assert.equal(fixedEventAllowance(eventData,s.current(),s.history().map(x=>x.step),'UNKNOWN').length,0);
});
test('resource search bypasses high-ranked unindexed specimens',()=>{
 const bad=Object.fromEntries(Array.from({length:32},(_,i)=>['AA'+i,{cost:1,dependencies:['A'],needItem:true,neededItem:'ABSENT'+i}]));
 const d={...data,researchRules:{...bad,...data.researchRules}},s=newForwardSession(d);
 assert(s.append({type:'research',id:'A'}).ok);
 const result=expandResourceWorld(d,s.current(),[{type:'research',id:'A'}],new Set(['A']),{rounds:1,trials:2});
 assert(result.resourceTransactions===1);assert(result.newIds.length>0);
});
