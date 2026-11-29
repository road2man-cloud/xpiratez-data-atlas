import test from 'node:test';
import assert from 'node:assert/strict';
import {buildGatePriority,chooseGatePriorityQueue} from './research-gate-priority-v22.mjs';
const row=(id,category='LAB',extra={})=>({id,category,cost:category==='AUTO_ZERO'?0:1,item:null,supply:[],dependencies:[],requires:[],unlockers:[],lookup:[],free:[],events:[],eligibleParents:1,rankedParents:[{score:1}],...extra});
const fixture=()=>({schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:'s',libraryHash:'l',sourceResearchCount:7,discovered:1,remaining:6,rows:[
 row('G'),row('A','AUTO_ZERO',{dependencies:['G'],unlockers:['ALT']}),row('B','AUTO_ZERO',{dependencies:['G']}),
 row('C','LAB',{dependencies:['A','B']}),row('ALT','LAB',{dependencies:['C']}),row('D','SPECIMEN_UNMODELED',{item:'D'})]});
test('shared gate graph separates alternatives and counts bounded reach without cycles',()=>{
 const x=buildGatePriority(fixture()),g=x.rows.find(r=>r.id==='G');
 assert.equal(g.directDependents,2);assert.equal(g.allListedAlternativesDependents,1);
 assert.equal(g.directAutoZeroDependents,2);assert.deepEqual(g.reachableIds,['A','ALT','B','C']);
 assert(!x.rows.find(r=>r.id==='A').reachableIds.includes('A'));assert.equal(x.actualGameCertified,false);
});
test('gate-first queue retains ordinary and deferred lanes with no duplicates',()=>{
 const f=fixture(),x=buildGatePriority(f),q=chooseGatePriorityQueue(f,x,{attemptedTargets:new Set()},{limit:6});
 assert.equal(q[0].id,'G');assert.equal(new Set(q.map(r=>r.id)).size,6);
 assert(q.some(r=>r.id==='D'));assert.equal(x.rows.find(r=>r.id==='D').feasibleHint,false);
});
test('self lookup is not an alternative and sentinel is excluded',()=>{
 const f=fixture();f.rows[0]=row('G','FREE_LOOKUP',{lookup:['G'],dependencies:['X']});
 const x=buildGatePriority(f);assert.equal(x.rows.find(r=>r.id==='G').alternatives.length,1);
 assert.throws(()=>buildGatePriority({...f,remaining:7}));
});
