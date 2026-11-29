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
