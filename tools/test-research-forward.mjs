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

import {guideRegisteredRoute,buildRegisteredCoverage,advanceGuideToResearch,registeredRouteHash,REGISTERED_SCHEMA} from '../public/research-v2/forward/registered-routes.js';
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

test('registered coverage distinguishes first discovery from end activity and sorts by actual step',()=>{
  const route=(candidateId,index,finalActive)=>({candidateId,profileId:'p',name:'p',steps:Array(index+1).fill({type:'research',id:'A'}),allowedDifficulties:[2],finalActive,researchTrace:[{index,added:['A']}]});
  const coverage=buildRegisteredCoverage({schema:REGISTERED_SCHEMA,routes:[route('long',4,['A']),route('short',1,[])]});
  assert.deepEqual(coverage.get('A').map(r=>[r.candidateId,r.step,r.activeAtEnd]),[['short',2,false],['long',5,true]]);
  assert.equal(buildRegisteredCoverage({schema:'XPZ_VO2_REGISTERED_FORWARD_V1',routes:[]}).size,0);
});
test('goal guidance stops at actual active discovery, never skips a blocked step',()=>{
  const route={steps:[{type:'research',id:'A'},{type:'research',id:'B'},{type:'research',id:'D'}]};
  const g=guideRegisteredRoute({...data,originRows:[]},route);
  assert.deepEqual(advanceGuideToResearch(g,'B'),{ok:true,step:2,pendingFree:false});
  assert.equal(g.cursor(),2);
  const result=advanceGuideToResearch(g,'D');assert.equal(result.ok,false);assert.equal(g.cursor(),2);
});
test('V2 route digest binds derived research trace',async()=>{
  const route={profileId:'p',candidateId:'c',originalResultHash:'h',steps:[],researchTrace:[],finalActive:[],finalDisabled:[],conditional:true};
  assert.notEqual(await registeredRouteHash('source',route),await registeredRouteHash('source',{...route,finalActive:['A']}));
});

import {selectExtensionSeeds,tryExtensionTransaction,expandRegisteredWorld,mergeForwardExtensions,baseRouteFingerprint,extensionHash,EXTENSION_SCHEMA} from '../public/research-v2/forward/extension-core.js';
test('extensions follow next research; never fabricate samples or switch an existing choice',()=>{
  const s=newForwardSession(data);done(s,'A');
  const w=s.current(),covered=new Set(['A','Z']);
  const next=expandRegisteredWorld(data,w,[{type:'research',id:'A'}],covered,{rounds:4,trials:10});
  assert(next.newIds.includes('B'));assert(next.newIds.includes('C'));assert(!next.newIds.includes('I'));
  assert(next.suffix.every(step=>step.type!=='externalInputs'));assert(w.researched.has('A')&&!w.researched.has('B'));
  assert(next.world.researched.has('A')&&!next.world.pendingFree);
});
test('extension seed choice preserves different research worlds',()=>{
  const mk=(candidateId,finalActive)=>({candidateId,finalActive,steps:[{}]});
  assert.deepEqual(selectExtensionSeeds([mk('a',['A','B']),mk('b',['A','B']),mk('c',['C'])],2).map(r=>r.candidateId),['a','c']);
});
test('extension merge requires real parent prefix, digest and new suffix research',async()=>{
  const parent={candidateId:'p',profileId:'origin',originalResultHash:'source',steps:[{type:'research',id:'A'}],
    finalActive:['A'],finalDisabled:[],conditional:true,researchTrace:[{index:0,type:'research',id:'A',added:['A'],closed:[],reopened:[]}]};
  const base={schema:REGISTERED_SCHEMA,sourceHash:'source',sourceVersion:'v.o2',routes:[parent]};
  parent.routeHash=await registeredRouteHash(base.sourceHash,parent);
  const child={...parent,candidateId:'c',steps:[...parent.steps,{type:'research',id:'B'}],finalActive:['A','B'],
    researchTrace:[...parent.researchTrace,{index:1,type:'research',id:'B',added:['B'],closed:[],reopened:[]}],
    parentCandidateId:'p',parentRouteHash:parent.routeHash,prefixLength:1,newDiscoveries:['B']};
  child.routeHash=await registeredRouteHash(base.sourceHash,child);
  const extra={schema:EXTENSION_SCHEMA,sourceVersion:'v.o2',sourceHash:'source',baseHash:await baseRouteFingerprint(base),routes:[child]};
  child.extensionHash=await extensionHash(extra.baseHash,child);
  assert.equal((await mergeForwardExtensions(base,extra)).routes.length,2);
  await assert.rejects(()=>mergeForwardExtensions(base,{...extra,routes:[{...child,prefixLength:0}]}));
  await assert.rejects(()=>mergeForwardExtensions(base,{...extra,routes:[{...child,newDiscoveries:['A']}]}));
});
