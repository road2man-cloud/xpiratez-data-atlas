import test from 'node:test';
import assert from 'node:assert/strict';
import {newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {makeTargetPlanner,classifyResearchGaps,rankTargetParents,parentStates,selectTargetQueue,planTargetContinuation} from '../public/research-v2/forward/target-extension-core.js';
import {REGISTERED_SCHEMA} from '../public/research-v2/forward/registered-routes.js';
import {replayResourceSuffix} from '../public/research-v2/forward/resource-extension-core.js';
const data={meta:{source:{rules:[]}},profiles:[],transformations:[],researchRules:{
 A:{cost:1},B:{cost:1,dependencies:['A']},C:{cost:1,dependencies:['B']},
 L:{cost:1,dependencies:['C'],lookup:'Z'},Z:{cost:0,dependencies:['UNAVAILABLE']},
 E:{cost:0,dependencies:['UNAVAILABLE']},S:{cost:1,dependencies:['A'],needItem:true,neededItem:'NO_SOURCE'},
 STR_UNAVAILABLE:{cost:0,requires:['NEVER']}},
 eventResearchSources:{E:[{event:'EV',choiceCount:1,scripts:[{script:'ES',mode:'fixed',researchPositive:['B'],executionOdds:100}]}]}};
const route=(candidateId,finalActive,finalDisabled=[])=>({candidateId,steps:[{type:'research',id:'A'}],finalActive,finalDisabled,researchTrace:[{index:0,added:finalActive}]});
test('gap inventory classifies source mechanisms and ranks a single parent without merging worlds',()=>{
 const planner=makeTargetPlanner(data),pack={schema:REGISTERED_SCHEMA,routes:[route('a',['A']),route('b',['B'],['C'])]};
 const gaps=classifyResearchGaps(planner,pack);
 assert.equal(gaps.discovered,2);assert.equal(gaps.remaining,6);
 assert.equal(gaps.rows.find(r=>r.id==='Z').category,'FREE_LOOKUP');
 assert.equal(gaps.rows.find(r=>r.id==='E').category,'EVENT_MISSION');
 assert.equal(gaps.rows.find(r=>r.id==='S').category,'SPECIMEN_UNMODELED');
 assert.equal(gaps.rows.find(r=>r.id==='C').rankedParents[0].candidateId,'a');
 assert.equal(rankTargetParents(planner,gaps.rows.find(r=>r.id==='C'),parentStates(pack.routes)).length,1);
 assert(!selectTargetQueue(gaps,20).some(r=>r.id==='STR_UNAVAILABLE'));
});
test('target-first planner performs missing lab predecessors and lookup, never grants flags directly',()=>{
 const s=newForwardSession(data),first={type:'research',id:'A'};assert(s.append(first).ok);
 const planner=makeTargetPlanner(data);
 const p=planTargetContinuation(planner,s.current(),[first],{id:'Z',item:null},new Set(['A']),{followRounds:0});
 assert(p);assert.deepEqual(p.suffix.map(s=>s.id),['B','C','L']);
 assert(p.newIds.includes('Z'));assert(!s.current().researched.has('B'));
 assert(replayResourceSuffix(data,s.current(),p.suffix,[first]).ok);
 assert.equal(planTargetContinuation(planner,s.current(),[first],{id:'S',item:'NO_SOURCE'},new Set(['A']),{followRounds:0}),null);
});
test('cost zero target is reached through an actual triggering completion',()=>{
 const d={...data,researchRules:{A:{cost:1},B:{cost:1,dependencies:['A']},Z:{cost:0,dependencies:['B']}}};
 const s=newForwardSession(d),first={type:'research',id:'A'};assert(s.append(first).ok);
 const p=planTargetContinuation(makeTargetPlanner(d),s.current(),[first],{id:'Z',item:null},new Set(['A']),{followRounds:0});
 assert(p);assert.deepEqual(p.suffix,[{type:'research',id:'B'}]);assert(p.world.researched.has('Z'));
});
