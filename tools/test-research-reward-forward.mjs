import test from 'node:test';
import assert from 'node:assert/strict';
import {newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {makeTargetPlanner} from '../public/research-v2/forward/target-extension-core.js';
import {makeRewardCheckpointIndex,selectRewardCheckpoints,planRewardAtCheckpoint,rewardLinks} from '../public/research-v2/forward/reward-extension-core.js';
import {replayBranchPrefix} from '../public/research-v2/forward/branch-extension-core.js';
import {replayEventSuffix} from '../public/research-v2/forward/event-extension-core.js';
const data={meta:{source:{rules:[]}},profiles:[],transformations:[],researchRules:{
 A:{cost:1},G:{cost:1,dependencies:['A']},F:{cost:1,dependencies:['A'],getOneFree:['L','R']},
 L:{cost:0,dependencies:['NEVER']},R:{cost:0,dependencies:['NEVER'],lookup:'T'},T:{cost:0,dependencies:['NEVER']},
 U:{cost:1,dependencies:['A'],unlocks:['Z']},Z:{cost:0,requires:['G']},
 P:{cost:1,dependencies:['G'],getOneFreeProtected:{A:['H']}},H:{cost:0,dependencies:['NEVER']},
 NEVER:{cost:0,requires:['UNREACHABLE']}}};
const r=id=>({type:'research',id}),f=(source,research)=>({type:'freeResearch',source,research,assumeOutcome:true});
const planner=makeTargetPlanner(data);
test('actual pending reward checkpoint chooses alternate real payout and observes lookup',()=>{
 const route={candidateId:'old',profileId:'p',steps:[r('A'),r('F'),f('F','L')],finalActive:['A','F','L']};
 const map=makeRewardCheckpointIndex([route]);
 const hits=selectRewardCheckpoints(planner,{id:'R',rankedParents:[]},map,new Map([['old',route]]));
 assert(hits.some(h=>h.at===2&&h.kind==='FREE_TOKEN'));
 const prefix=route.steps.slice(0,2),w=replayBranchPrefix(data,prefix);assert(w.ok&&w.world.pendingFree);
 const p=planRewardAtCheckpoint(planner,w.world,prefix,{id:'R',item:null},new Set(['A','F','L']),{followRounds:0});
 assert(p);assert(p.world.researched.has('R'));assert(p.world.researched.has('T'));assert(!p.world.researched.has('L'));
 assert.deepEqual(p.suffix,[f('F','R')]);assert(replayEventSuffix(data,w.world,p.suffix,prefix).ok);
});
test('protected zero gate must precede the actual direct unlock completion',()=>{
 const prefix=[r('A')],w=replayBranchPrefix(data,prefix);assert(w.ok);
 const p=planRewardAtCheckpoint(planner,w.world,prefix,{id:'Z',item:null},new Set(['A','U']),{followRounds:0});
 assert(p);assert.deepEqual(p.suffix,[r('G'),r('U')]);assert(p.world.researched.has('Z'));
 assert(replayEventSuffix(data,w.world,p.suffix,prefix).ok);
 const bad=replayBranchPrefix(data,[r('A'),r('U'),r('G')]);assert(bad.ok&&!bad.world.researched.has('Z'));
});
test('protected free source dependencies are completed before the actual payout',()=>{
 const prefix=[r('A')],w=replayBranchPrefix(data,prefix);assert(w.ok);
 const p=planRewardAtCheckpoint(planner,w.world,prefix,{id:'H',item:null},new Set(['A']),{followRounds:0});
 assert(p);assert.deepEqual(p.suffix.map(s=>s.type),['research','research','freeResearch']);
 assert.equal(p.suffix[0].id,'G');assert.equal(p.suffix[1].id,'P');assert.equal(p.suffix[2].research,'H');
 assert(replayEventSuffix(data,w.world,p.suffix,prefix).ok);
});
test('sequential pending free remains fixed and cannot be replaced',()=>{
 const d={...data,researchRules:{...data.researchRules,F:{...data.researchRules.F,sequentialGetOneFree:true}}};
 const prefix=[r('A'),r('F')],w=replayBranchPrefix(d,prefix);assert(w.ok&&w.world.pendingFree);
 const p=planRewardAtCheckpoint(makeTargetPlanner(d),w.world,prefix,{id:'R',item:null},new Set(['A']),{followRounds:0});
 if(p){assert.equal(p.suffix[0].research,'L');assert(p.suffix.some(s=>s.type==='repeatResearch'));assert(p.world.researched.has('R'));}
});
