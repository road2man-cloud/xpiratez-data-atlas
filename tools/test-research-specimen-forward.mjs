import test from 'node:test';
import assert from 'node:assert/strict';
import {bindSpecimenSupply,specimenSourceInventory} from '../public/research-v2/forward/specimen-source-core.js';
import {simplePurchase,validateResourceEvidence} from '../public/research-v2/forward/resource-core.js';
import {mapRecoverySources,planMapRecovery} from '../public/research-v2/forward/map-recovery-core.js';
import {newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {makeTargetPlanner} from '../public/research-v2/forward/target-extension-core.js';
import {planSpecimenTarget} from '../public/research-v2/forward/specimen-extension-core.js';
import {replayEventSuffix} from '../public/research-v2/forward/event-extension-core.js';
const files=[{path:'Ruleset/fixture.rul',sha256:'same'}],row=(id,fields)=>({id,fields,sourceFiles:['fixture.rul']});
const itemRows=[row('X',{costBuy:50}),row('Y',{}),row('Z',{})];
const recipeRows=[row('FIX',{producedItems:{X:1},requires:['A'],requiredItems:{Y:1},cost:3}),
 row('RANDOM',{producedItems:{X:1},randomProducedItems:[[1,{X:1}]]}),
 row('MULTI',{producedItems:{X:1,Z:1}})];
const meta={sourceVersion:'v.o2',sourceManifestSha256:'manifest',sourceFiles:files};
const items={meta:{...meta,schema:'xpiratez-v2-mod-items/v1',itemCount:itemRows.length},items:itemRows};
const recipes={meta:{...meta,schema:'xpiratez-v2-mod-manufacture/v1',count:recipeRows.length},entries:recipeRows};
const base={meta:{source:{rules:[{file:'fixture.rul',sha256:'same'}]}},profiles:[],transformations:[],sourceItemIds:new Set(['X','Y','Z']),
 researchRules:{A:{cost:1},T:{cost:1,dependencies:['A'],needItem:true,neededItem:'X',destroyItem:true}},
 itemSupply:{Y:{exists:true,buyCost:10,buyRequires:[],buyRequiresBaseFunc:[],buyRequirements:[],buyRequiresCountry:null}}};
test('new specimen rows use matching source, explicit fixed output and do not invent purchase gates',()=>{
 const d=bindSpecimenSupply(base,items,recipes);
 assert.equal(d.itemSupply.Y,base.itemSupply.Y);assert(!base.itemSupply.X);
 assert.deepEqual(d.itemSupply.X.manufacture.map(r=>r.id),['FIX']);assert(!simplePurchase(d.itemSupply.X));
 assert.equal(specimenSourceInventory(d)[0].status,'NEW_FIXED_MANUFACTURE');
 assert.throws(()=>bindSpecimenSupply(base,{...items,meta:{...items.meta,sourceFiles:[{path:'Ruleset/fixture.rul',sha256:'wrong'}]}},recipes));
});
test('newly indexed fixed recipe produces an actual chronological specimen research path',()=>{
 const d=bindSpecimenSupply(base,items,recipes),s=newForwardSession(d);
 const first={type:'research',id:'A'};assert(s.append(first).ok);
 const p=planSpecimenTarget(makeTargetPlanner(d),s.current(),[first],{id:'T',item:'X'},new Set(['A']),{followRounds:0});
 assert(p);assert(p.suffix.some(a=>a.type==='manufacture'&&a.recipe==='FIX'));assert(p.world.researched.has('T'));
 assert(replayEventSuffix(d,s.current(),p.suffix,[first]).ok);
});
const mapScript={script:'MS',firstMonth:0,lastMonth:null,executionOdds:100,researchPositive:['A'],researchNegative:[],itemPositive:[],itemNegative:[]};
const mapData={...base,researchRules:{...base.researchRules,E:{cost:0,dependencies:['NEVER']}},
 missionResearchSources:{E:[{deployment:'M',reward:'mission-success',scripts:[mapScript]}]},
 itemSupply:{...base.itemSupply,X:{exists:true,mapLoot:{sources:[{placement:'fixedOnBlock',count:1,terrain:'TERR',block:'B',mapScript:'MAP',
 blockSelection:'soleCandidateForAddBlock',selectors:[{type:'addBlock',candidateCount:1,executions:1}],missionPaths:[{...mapScript,mission:'M',deployment:'M',monthWeights:[{month:0,weight:100}]}]}]}}},specimenSupplement:{items:{}}};
test('fixed map loot requires actual matching victory, not merely mission eligibility, and is capped',()=>{
 const d=mapData,s=newForwardSession(d),first={type:'research',id:'A'};
 assert(s.append(first).ok);assert.equal(mapRecoverySources(d,'X').length,1);assert.equal(planMapRecovery(d,s.current(),[first],'X',1),null);
 const p=planSpecimenTarget(makeTargetPlanner(d),s.current(),[first],{id:'T',item:'X'},new Set(['A']),{followRounds:0});
 assert(p);assert.deepEqual(p.suffix.map(a=>a.type),['missionResearch','externalInputs','research']);assert(p.world.researched.has('T'));
 assert(replayEventSuffix(d,s.current(),p.suffix,[first]).ok);
 for(const a of p.suffix)assert(s.append(a).ok);
 assert.equal(s.current().items.X,0);assert.equal(planMapRecovery(d,s.current(),s.history().map(a=>a.step),'X',1),null);
 assert(!validateResourceEvidence(d,s.current(),p.suffix[1],[first]));
});
