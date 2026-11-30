import test from 'node:test';
import assert from 'node:assert/strict';
import {orderActionBatch,orderActionWindows,stageActionWindows} from './career-prefix-production-order.mjs';
const a=id=>({type:'research',id});
test('clusters identical prefixes without changing any action sequence',()=>{
 const rows=[{id:1,steps:[a('Z'),a('B')]},{id:2,steps:[a('A'),a('C')]},{id:3,steps:[a('Z'),a('A')]},{id:4,steps:[a('A'),a('B')]}];
 const before=JSON.stringify(rows);
 const sorted=orderActionBatch(rows,r=>r.steps);
 assert.deepEqual(sorted.map(r=>r.id),[4,2,3,1]);
 assert.equal(JSON.stringify(rows),before);
});
test('priority windows and equal sequences preserve original boundaries',()=>{
 const rows=[{id:1,steps:[a('Z')]},{id:2,steps:[a('Z')]},{id:3,steps:[a('A')]}];
 assert.deepEqual([...orderActionWindows(rows,r=>r.steps,2)].map(r=>r.id),[1,2,3]);
});
test('stage includes load errors and obeys row bound',async()=>{
 const out=[];
 for await(const x of stageActionWindows([1,2,3,4],async r=>{if(r===2)throw Error('missing');return [a(String(r))];},{size:2,maxRows:3}))out.push(x);
 assert.deepEqual(out.map(x=>x.row),[1,2,3]);
 assert.equal(out[1].error.message,'missing');
});
test('stage stops loading on budget exhaustion',async()=>{
 let count=0;const out=[];
 for await(const x of stageActionWindows([1,2,3],async r=>{count++;return [a(String(r))];},{expired:()=>count>=1}))out.push(x);
 assert.equal(count,1);assert.equal(out.length,1);
});
