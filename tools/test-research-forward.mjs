import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {prepareForwardData,makeForwardIndex,forwardCandidates,newForwardSession,restoreForwardSession,directlyReady} from '../public/research-v2/forward/forward-core.js';
const data={meta:{mod:{version:'v.o2'},source:{rules:{fixture:'fixture'}}},
  profiles:[],transformations:[],researchRules:{
    A:{cost:1,unlocks:['C'],disables:['X']},X:{cost:1,disables:['A']},
    B:{cost:1,dependencies:['A']},C:{cost:1,dependencies:['X']},
    D:{cost:1,dependencies:['B','C']},P:{cost:2,requires:['A']},
    Z:{cost:0,dependencies:['A']},I:{cost:1,dependencies:['B'],needItem:true,neededItem:'S'},
    F:{cost:1,dependencies:['D'],getOneFree:['G','H']},G:{cost:0,requires:['F']},H:{cost:0,requires:['F']}},
  sourceItemIds:new Set(['S'])};
const ids=(d,s)=>forwardCandidates(makeForwardIndex(d),s.current()).filter(c=>c.kind==='lab').map(c=>c.id);
function done(s,id){const r=s.append({type:'research',id});assert.equal(r.ok,true,r.reason);}
test('zero state, sequential unlock, OR bypass, AND, disabled and protected filters',()=>{
  const s=newForwardSession(data);assert.deepEqual(ids(data,s).sort(),['A','X']);
  done(s,'A');assert.deepEqual(ids(data,s).sort(),['B','C']);assert(s.current().disabled.has('X'));
  done(s,'B');assert(ids(data,s).includes('I'));assert(!ids(data,s).includes('D'));
  done(s,'C');assert(ids(data,s).includes('D'));assert(!ids(data,s).includes('P'));
  done(s,'D');assert(ids(data,s).includes('F'));
  s.undo();assert(ids(data,s).includes('D'));
  assert.deepEqual(restoreForwardSession(data,s.exportRoute()).exportRoute(),s.exportRoute());
});
test('item gap is explicit, failed action does not commit',()=>{
  const s=newForwardSession(data);done(s,'A');done(s,'B');
  const row=forwardCandidates(makeForwardIndex(data),s.current()).find(c=>c.id==='I');
  assert.deepEqual(row.missing.items,{S:1});
  assert.equal(s.append(row.step).ok,false);
  assert.equal(s.history().length,2);
  assert.equal(s.append({type:'externalInputs',items:{S:1},functions:[],assumption:true,reason:'test'}).ok,true);
  done(s,'I');
});
test('free payout blocks unrelated steps and allows one outcome',()=>{
  const s=newForwardSession(data);for(const id of ['A','B','C','D','F'])done(s,id);
  const choices=forwardCandidates(makeForwardIndex(data),s.current());assert(choices.every(c=>c.kind==='free'));
  assert.equal(choices.length,2);assert.equal(s.append({type:'advanceMonth',month:1}).ok,false);
  assert.equal(s.append(choices[0].step).ok,true);assert(!s.current().pendingFree);
  assert(s.current().researched.has('F'));
});
test('source identity and malformed history fail closed',()=>{
  const s=newForwardSession(data);
  assert.throws(()=>restoreForwardSession(data,{...s.exportRoute(),sourceVersion:'v.o1'}));
  assert.throws(()=>restoreForwardSession(data,{...s.exportRoute(),steps:[{type:'transform',transform:'unknown'}]}));
  assert.throws(()=>prepareForwardData(data,{sourceVersion:'v.o2',sourceHashes:{other:1},itemIds:[]}));
});
test('published v.o2 sources load; real zero-state frontier uses positive cost and no requires',()=>{
  const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz')));
  const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json');
  const d=prepareForwardData(raw,cat),s=newForwardSession(d),idx=makeForwardIndex(d),f=forwardCandidates(idx,s.current());
  assert(Object.keys(d.researchRules).length>1000);assert(f.length>0);
  for(const c of f.filter(c=>c.kind==='lab')){assert(d.researchRules[c.id].cost>0);assert(!d.researchRules[c.id].requires?.length);assert(!d.researchRules[c.id].dependencies?.length);}
  console.log('REAL_VO2_FRONTIER',JSON.stringify({rules:Object.keys(d.researchRules).length,candidates:f.length,lab:f.filter(c=>c.kind==='lab').map(c=>c.id)}));
});

import {guideRegisteredRoute} from '../public/research-v2/forward/registered-routes.js';
test('ready frontier excludes material and event assumptions',()=>{
  const s=newForwardSession(data);done(s,'A');done(s,'B');
  const f=forwardCandidates(makeForwardIndex(data),s.current());
  assert.equal(directlyReady(f.find(c=>c.id==='I')),false);
  assert.equal(directlyReady(f.find(c=>c.id==='C')),true);
});
test('registered guide replays from empty state and stops without skipping failed action',()=>{
  const g=guideRegisteredRoute({...data,originRows:[]},{steps:[{type:'research',id:'A'},{type:'research',id:'D'},{type:'research',id:'B'}]});
  assert.equal(g.session.current().researched.size,0);
  assert.equal(g.advance().ok,true);assert.equal(g.cursor(),1);
  assert.equal(g.advance().ok,false);assert.equal(g.cursor(),1);assert(!g.session.current().researched.has('D'));
  g.undo();assert.equal(g.cursor(),0);assert.equal(g.session.current().researched.size,0);
});
test('registered context flag must not grant arbitrary unsupported action',()=>{
  const s=newForwardSession({...data,originRows:[]},{contextual:true});
  assert.equal(s.append({type:'fabricateResearch',id:'D'}).ok,false);
  assert.equal(s.append({type:'research',id:'D'}).ok,false);
});
