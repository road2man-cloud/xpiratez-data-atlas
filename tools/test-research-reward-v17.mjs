import test from 'node:test';
import assert from 'node:assert/strict';
import {checkpointSignature,previousRewardFailures,interleaveRewardTargets,pickCheckpointCandidates} from './reward-v17-schedule.mjs';
const step=id=>({type:'research',id});
const route=(id,steps)=>({candidateId:id,steps:steps.map(step)});
const hit=(route,at=route.steps.length)=>({route,at,kind:'END_STATE'});
test('failed observations follow exact prefix across route IDs, not whole route or rejected evidence',()=>{
 const a=route('a',['A','B']),b=route('b',['A','C']);
 const h=previousRewardFailures({attempts:[{target:'T',checkpoints:[{parent:'a',at:1,status:'NO_PATH_IN_BUDGET'},{parent:'a',at:2,status:'REPLAY_OR_SOURCE_REJECTED'}]}]},new Map([['a',a]]));
 assert(h.attemptedTargets.has('T'));assert(h.failed.get('T').has(checkpointSignature(b,1)));
 assert(!h.failed.get('T').has(checkpointSignature(a,2)));
 assert.notEqual(checkpointSignature(a,2),checkpointSignature(b,2));
});
test('fresh targets receive priority without permanently suppressing old attempts',()=>{
 const rows=['A','B','C','D','E'].map(id=>({id}));
 assert.deepEqual(interleaveRewardTargets(rows,new Set(['A','B']),5).map(x=>x.id),['C','D','A','E','B']);
});
test('select unique prefixes, diversify historical and end states, reserve retry',()=>{
 const a=route('a',['A']),clone=route('clone',['A','X']),b=route('b',['B']),c=route('c',['C']),d=route('d',['D']),e=route('e',['E']);
 const old=new Set([checkpointSignature(a,1)]);
 const picked=pickCheckpointCandidates([hit(a),hit(clone,1),hit(b),hit(c)],[hit(d),hit(e)],old,{limit:4});
 assert.deepEqual(picked.map(x=>x.route.candidateId),['b','c','d','a']);
 assert.deepEqual(picked.map(x=>x.retry),[false,false,false,true]);
 assert.equal(pickCheckpointCandidates([hit(a),hit(clone,1)],[],old,{limit:5}).length,1);
});
