import test from 'node:test';
import assert from 'node:assert/strict';
import {bindRandomSpecimenRecipes,randomStep} from '../public/soldiers/modern/random-specimen-manufacture.js';
import {newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {makeTargetPlanner} from '../public/research-v2/forward/target-extension-core.js';
import {planRandomTarget,randomIngredientRoutes} from '../public/research-v2/forward/random-extension-core.js';
import {planManufactureFunding,validateRouteManufacture} from '../public/research-v2/forward/resource-core.js';
import {replayEventSuffix} from '../public/research-v2/forward/event-extension-core.js';
const base={meta:{source:{rules:[{file:'r.rul',sha256:'same'}]}},sourceItemIds:new Set(['X','Y','Z']),profiles:[],transformations:[],
 specimenSupplement:{sourceManifestSha256:'m',items:{}},researchRules:{A:{cost:1},T:{cost:1,dependencies:['A'],needItem:true,neededItem:'X',destroyItem:true}},
 itemSupply:{X:{exists:true},Y:{exists:true,buyCost:1,buyRequires:[],buyRequiresBaseFunc:[],buyRequirements:[],buyRequiresCountry:null},Z:{exists:true}}};
const fields={requires:['A'],requiredItems:{Y:1},cost:7,randomProducedItems:[[1,{X:1}],[3,{Z:1}]]};
const rows=[{id:'R',sourceFiles:['r.rul'],fields},{id:'MIX',sourceFiles:['r.rul'],fields:{...fields,multipleRandomProducts:true}}];
const idx={meta:{schema:'xpiratez-v2-mod-manufacture/v1',sourceVersion:'v.o2',sourceManifestSha256:'m',sourceFiles:[{path:'Ruleset/r.rul',sha256:'same'}],count:rows.length},entries:rows};
function appendOK(s,a){const r=s.append(a);assert(r.ok,JSON.stringify({step:a,reason:r.reason}));}
const d=bindRandomSpecimenRecipes(base,idx),first={type:'research',id:'A'};
test('source-bound random table preserves exact selected row and rejects unsupported multiple products',()=>{
 assert.equal(d.randomSpecimenRecipes.X.length,1);assert.equal(d.randomSpecimenRecipes.X[0].randomEvidence.weightTotal,4);
 assert.equal(d.randomSpecimenRecipes.X[0].cost,7);assert.equal(d.randomSpecimenExcluded.UNSUPPORTED_RECIPE,1);
 assert.throws(()=>bindRandomSpecimenRecipes(base,{...idx,meta:{...idx.meta,sourceFiles:[{path:'Ruleset/r.rul',sha256:'wrong'}]}}));
});
test('conditional draw debits original cost and material and reaches target through research',()=>{
 const s=newForwardSession(d,{contextual:true});appendOK(s,first);
 const planner=makeTargetPlanner(d);assert.equal(randomIngredientRoutes(planner,'X').length,1);
 const p=planRandomTarget(planner,s.current(),[first],{id:'T',item:'X'},new Set(['A']),{followRounds:0});
 assert(p);const draw=p.suffix.find(a=>a.randomEvidence);
 assert(draw.assumeOutcome);assert.equal(draw.randomEvidence.weight,1);
 assert(p.suffix.some(a=>a.funds===7&&a.resourceEvidence?.randomEvidence));
 assert(p.world.researched.has('T'));assert.equal(p.world.items.X,0);assert.equal(p.world.items.Y,0);assert.equal(p.world.funds,0);
 assert(replayEventSuffix(d,s.current(),p.suffix,[first]).ok);
 for(const a of p.suffix)appendOK(s,a);
 assert(!s.append(draw).ok);
});
test('forged weights, missing assumption, wrong next recipe and repeated draw rejected',()=>{
 const s=newForwardSession(d,{contextual:true});appendOK(s,first);
 const p=planRandomTarget(makeTargetPlanner(d),s.current(),[first],{id:'T',item:'X'},new Set(['A']),{followRounds:0});
 assert(p);const at=p.suffix.findIndex(a=>a.randomEvidence);
 for(const a of p.suffix.slice(0,at))appendOK(s,a);
 const draw=p.suffix[at],bad={...draw,randomEvidence:{...draw.randomEvidence,weight:4}};
 assert(!s.append(bad).ok);assert(!s.append({...draw,assumeOutcome:false}).ok);appendOK(s,draw);
 assert(!validateRouteManufacture(d,{...s.current(),items:{Y:1},funds:7},draw,[draw]));
});
