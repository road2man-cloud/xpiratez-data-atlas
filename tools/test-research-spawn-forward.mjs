import test from 'node:test';
import assert from 'node:assert/strict';
import {newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindResearchGrantIndex,fixedResearchAllowance,planResearchGrant} from '../public/research-v2/forward/research-grant-core.js';
import {planSpawnContinuation,expandSpawnWorld,spawnTargets} from '../public/research-v2/forward/spawn-extension-core.js';
import {replayResourceSuffix} from '../public/research-v2/forward/resource-extension-core.js';
const raw={meta:{source:{rules:[{file:'fixture.rul',sha256:'same'}]}},profiles:[],transformations:[],
 sourceItemIds:new Set(['X','Y']),researchRules:{A:{cost:1},P:{cost:1,dependencies:['A']},
 T:{cost:1,dependencies:['A'],needItem:true,neededItem:'X',destroyItem:true},
 Q:{cost:1,dependencies:['T'],needItem:true,neededItem:'X',destroyItem:true},
 U:{cost:1,dependencies:['Q'],needItem:true,neededItem:'X',destroyItem:true},
 L:{cost:1,dependencies:['A']}},
 itemSupply:{X:{exists:true,researchGrants:[{research:'P',count:2}]},Y:{exists:true,researchGrants:[{research:'L',count:1}]}}};
const tech={meta:{sourceVersion:'v.o2',schema:'xpiratez-v2-mod-research/v1',count:2,sourceFiles:[{path:'Ruleset/fixture.rul',sha256:'same'}]},
 entries:[{id:'P',fields:{spawnedItem:'X'},sourceFiles:['fixture.rul']},{id:'L',fields:{},sourceFiles:['fixture.rul']}]};
const data=bindResearchGrantIndex(raw,tech),first={type:'research',id:'A'};
function seed(){const s=newForwardSession(data);assert(s.append(first).ok);return s;}
test('only matching source fingerprints and explicit fixed spawnedItem are admitted',()=>{
 assert.deepEqual(Object.keys(data.researchSpawnGrants),['X']);
 assert.equal(data.researchSpawnGrants.X[0].cap,2);
 assert.throws(()=>bindResearchGrantIndex(raw,{...tech,meta:{...tech.meta,sourceFiles:[{path:'Ruleset/fixture.rul',sha256:'other'}]}}));
 const protectedSource={...raw,researchRules:{...raw.researchRules,P:{...raw.researchRules.P,getOneFree:['T']}}};
 assert.equal(Object.keys(bindResearchGrantIndex(protectedSource,tech).researchSpawnGrants).length,0);
});
test('targeted route completes producer, claims fixed item, then consumes target specimen',()=>{
 const s=seed(),p=planSpawnContinuation(data,s.current(),[first],spawnTargets(data).find(t=>t.id==='T'),new Set(['A']));
 assert(p);assert.deepEqual(p.steps.map(x=>x.type),['research','externalInputs','research']);
 assert.equal(p.steps[0].id,'P');assert.equal(p.steps[1].resourceEvidence.sourceStep,1);assert.equal(p.steps[1].resourceEvidence.cap,2);
 assert(p.world.researched.has('T'));assert.equal(p.world.items.X,0);
 assert(!s.current().researched.has('P'));assert(replayResourceSuffix(data,s.current(),p.steps,[first]).ok);
 assert(!replayResourceSuffix(data,s.current(),p.steps.slice(1),[first]).ok);
});
test('fixed grant cannot be obtained from a completed flag alone or reclaimed after consumption',()=>{
 const s=seed();assert(s.append({type:'research',id:'P'}).ok);
 const history=()=>s.history().map(x=>x.step);
 assert.equal(fixedResearchAllowance(data,s.current(),[],'X').length,0);
 const grant=planResearchGrant(data,s.current(),history(),'X',2);assert(grant);assert(s.append(grant).ok);
 assert(s.append({type:'research',id:'T'}).ok);assert(s.append({type:'research',id:'Q'}).ok);
 assert.equal(s.current().items.X,0);assert.equal(fixedResearchAllowance(data,s.current(),history(),'X').length,0);
 assert(!s.append(grant).ok);assert(!s.append({type:'research',id:'U'}).ok);
});
test('new routes report actual fixed-output target research, respecting finite cap',()=>{
 const s=seed(),out=expandSpawnWorld(data,s.current(),[first],new Set(['A']),{rounds:4,trials:3});
 assert(out.newIds.includes('T'));assert(out.newIds.includes('Q'));assert(!out.newIds.includes('U'));
 assert.equal(out.suffix.filter(x=>x.resourceEvidence?.kind==='researchGrant').length,2);
 assert(replayResourceSuffix(data,s.current(),out.suffix,[first]).ok);
});
