import test from 'node:test';
import assert from 'node:assert/strict';
import {autoZeroGateOptions} from './auto-zero-chain-core.mjs';
test('unprotected zero topic uses all dependencies OR any one direct unlocker',()=>{
 const got=autoZeroGateOptions({dependencies:['A','B'],requires:[]},['C','D']);
 assert.deepEqual(got,[{kind:'ALL_DEPENDENCIES',prerequisites:['A'],trigger:'B'},
  {kind:'DIRECT_UNLOCK',prerequisites:[],trigger:'C'},{kind:'DIRECT_UNLOCK',prerequisites:[],trigger:'D'}]);
});
test('protected zero topic requires its guards and a direct unlock source',()=>{
 assert.deepEqual(autoZeroGateOptions({dependencies:['OLD'],requires:['G1','G2']},['SRC']),
  [{kind:'PROTECTED_DIRECT_UNLOCK',prerequisites:['G1','G2'],trigger:'SRC'}]);
 assert.deepEqual(autoZeroGateOptions({requires:['G']},[]),[]);
});
test('ungated zero topic waits for a real completion trigger',()=>{
 assert.deepEqual(autoZeroGateOptions({dependencies:[],requires:[]},[]),
  [{kind:'ANY_COMPLETION',prerequisites:[],trigger:null}]);
});

import {planAutoZeroTarget} from './auto-zero-chain-core.mjs';
import {buildAutoZeroWorklist} from './auto-zero-worklist.mjs';
import {makeTargetPlanner} from '../public/research-v2/forward/target-extension-core.js';
import {replayBranchPrefix} from '../public/research-v2/forward/branch-extension-core.js';
const r=id=>({type:'research',id});
const fixture={meta:{source:{rules:[]}},profiles:[],transformations:[],researchRules:{
 A:{cost:1},B:{cost:1,dependencies:['A']},C:{cost:1,dependencies:['A']},
 Z:{cost:0,dependencies:['B','C']},U:{cost:1,dependencies:['A'],unlocks:['P']},
 P:{cost:0,requires:['B']}}};
test('whole AND chain is witnessed by real completions, not zero-topic grant',()=>{
 const start=replayBranchPrefix(fixture,[r('A')]);assert(start.ok);
 const p=planAutoZeroTarget(makeTargetPlanner(fixture),start.world,[r('A')],{id:'Z'},new Set(['A','B','C']));
 assert(p);assert(p.world.researched.has('Z'));assert.deepEqual(p.newIds,['Z']);
 assert(p.suffix.every(s=>s.id!=='Z'));assert(replayBranchPrefix(fixture,[r('A'),...p.suffix]).world.researched.has('Z'));
});
test('protected root uses actual unlock after required guard',()=>{
 const start=replayBranchPrefix(fixture,[r('A')]);assert(start.ok);
 const p=planAutoZeroTarget(makeTargetPlanner(fixture),start.world,[r('A')],{id:'P'},new Set(['A','B','U']));
 assert(p);assert.deepEqual(p.suffix,[r('B'),r('U')]);assert(p.world.researched.has('P'));
});
test('worklist counts distinct gate dependents and never grants a flag',()=>{
 const gaps={schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:'s',libraryHash:'l',sourceResearchCount:4,discovered:1,remaining:3,rows:[
  {id:'Z',category:'AUTO_ZERO',cost:0,dependencies:['B','C'],requires:[],unlockers:[],rankedParents:[{score:1}],eligibleParents:1},
  {id:'P',category:'PROTECTED',cost:0,requires:['B'],unlockers:['A'],rankedParents:[{score:1}],eligibleParents:1},
  {id:'B',category:'LAB',cost:1}]};
 const w=buildAutoZeroWorklist(gaps);assert.equal(w.summary.targets,2);assert.equal(w.summary.unobservedSharedGates,1);
 assert.deepEqual(w.groups.find(g=>g.id==='B').dependentTargets,['P','Z']);assert.equal(w.actualGameCertified,false);
});
