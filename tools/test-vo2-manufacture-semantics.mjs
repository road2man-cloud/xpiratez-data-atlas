import test from 'node:test';
import assert from 'node:assert/strict';
import {buildManufactureSemantics} from './vo2-manufacture-semantics-core.mjs';
const hash='a'.repeat(64),files=[{path:'Ruleset/Piratez.rul',sha256:'b'.repeat(64)}],manifest={sourceVersion:'v.o2',files};
const meta=(schema,count)=>({schema,sourceVersion:'v.o2',sourceManifestSha256:hash,sourceFiles:files,count,itemCount:count});
const item=id=>({id,sourceFiles:['Piratez.rul']});
const research={meta:meta('xpiratez-v2-mod-research/v1',1),entries:[{id:'R',fields:{cost:1},sourceFiles:['Piratez.rul']}]};
const items={meta:meta('xpiratez-v2-mod-items/v1',4),items:['A','B','C','M'].map(item)};
const inventory={schema:'XPZ_VO2_SPECIMEN_TARGET_INVENTORY_V1',sourceVersion:'v.o2',sourceManifestSha256:hash,sourceHash:hash,libraryHash:hash,
 targets:[{item:'A',koName:'A',unmodeledResearch:1,directUnmodeledResearch:1,research:[{id:'RA'}]},
 {item:'B',koName:'B',unmodeledResearch:1,directUnmodeledResearch:1,research:[{id:'RB'}]},
 {item:'C',koName:'C',unmodeledResearch:1,directUnmodeledResearch:1,research:[{id:'RC'}]}]};
const candidates={schema:'XPZ_VO2_PUBLIC_SPECIMEN_SOURCE_CANDIDATES_V1',sourceVersion:'v.o2',sourceManifestSha256:hash,sourceHash:hash,libraryHash:hash,rows:[]};
const manufacture=(entries,projected=['transferTimes','spawnedPersonType','spawnedSoldier','multipleRandomProducts'])=>({meta:{...meta('xpiratez-v2-mod-manufacture/v1',entries.length),count:entries.length,projectedFields:{manufacture:projected}},entries});
const recipe=(id,fields)=>({id,fields,sourceFiles:['Piratez.rul']});
const build=m=>buildManufactureSemantics({manifest,manifestHash:hash,inventory,candidates,items,research,manufacture:m});
test('default same-ID output is a real output and refund applies only to cancellation',()=>{
 const x=build(manufacture([recipe('A',{requires:['R'],requiresBaseFunc:[],requiredItems:{M:1},cost:0,time:5,refund:true})]));
 const r=x.targets[0].recipes[0];assert.equal(r.outputMode,'DEFAULT_SAME_ID_OUTPUT');
 assert.deepEqual(r.fixedOutputs,{A:1});assert.equal(r.refundSemantics,'CANCEL_ONLY');assert.equal(r.routeEligible,true,JSON.stringify(r.routeEligibilityReasons));
});
test('random set bundles every output and is additive to deterministic outputs',()=>{
 const x=build(manufacture([recipe('MIX',{producedItems:{A:2},randomProducedItems:[[1,{A:1,B:3}],[3,{C:2}]],
  requiredItems:{M:1},requires:[],requiresBaseFunc:[],cost:7,time:10,refund:true})]));
 const r=x.targets[0].recipes[0];assert.equal(r.outputMode,'EXPLICIT_FIXED_PLUS_RANDOM');
 assert.deepEqual(r.fixedOutputs,{A:2});assert.deepEqual(r.randomOutcomes[0].outputs,{A:1,B:3});
 assert.equal(r.randomOutcomes[0].probability,0.25);assert.equal(x.summary.multiOutputRandomBundles,1);
 assert.equal(r.refundSemantics,'CANCEL_ONLY');assert.equal(r.routeEligible,true,JSON.stringify(r.routeEligibilityReasons));
});
test('unprojected or delayed transfers block route eligibility but retain candidate data',()=>{
 const unprojected=build(manufacture([recipe('A',{time:5,requires:[],requiresBaseFunc:[],requiredItems:{},cost:0})],[]));
 assert(unprojected.targets[0].recipes[0].routeEligibilityReasons.includes('TRANSFER_TIMES_NOT_PROJECTED'));
 const delayed=build(manufacture([recipe('A',{time:5,requires:[],requiresBaseFunc:[],requiredItems:{},cost:0,transferTimes:[24]})]));
 assert(delayed.targets[0].recipes[0].routeEligibilityReasons.includes('TRANSFER_DELAY_NOT_MODELED'));
});
test('unsupported personnel outputs and multiple-random flag are preserved but not routed',()=>{
 const x=build(manufacture([recipe('A',{time:5,requires:[],requiresBaseFunc:[],requiredItems:{},cost:0,
  spawnedPersonType:'STR_SOLDIER',multipleRandomProducts:true})]));
 const r=x.targets[0].recipes[0];assert(r.routeEligibilityReasons.includes('PERSONNEL_OUTPUT_NOT_ITEM_ROUTE'));
 assert(r.routeEligibilityReasons.includes('MULTIPLE_RANDOM_PRODUCTS_FLAG_REQUIRES_ENGINE_CONFIRMATION'));
});
test('reject mismatched source versions and missing required output IDs',()=>{
 const a=manufacture([recipe('A',{time:5,requires:[],requiresBaseFunc:[],requiredItems:{},cost:0})]);
 a.meta.sourceVersion='v.o1.1.1';assert.throws(()=>build(a));
 const b=manufacture([recipe('A',{producedItems:{UNKNOWN:1,A:1},time:5,requires:[],requiresBaseFunc:[],requiredItems:{},cost:0})]);
 const x=build(b);assert(x.targets[0].recipes[0].routeEligibilityReasons.includes('FIXED_OUTPUT_MAP_INVALID'));
});

test('explicit empty fixed output does not invent a same-ID product',()=>{const x=build(manufacture([recipe('A',{producedItems:{},randomProducedItems:[[1,{B:1}]],requires:[],requiresBaseFunc:[],requiredItems:{},time:1})]));assert.equal(x.targets[0].recipes.length,0);assert.deepEqual(x.targets[1].recipes[0].fixedOutputs,{});});

test('invalid random outcome prevents eligibility without losing valid target references',()=>{const x=build(manufacture([recipe('M',{producedItems:{},randomProducedItems:[[1,{A:1}],[1,{UNKNOWN:1}]],requires:[],requiresBaseFunc:[],requiredItems:{},time:1})]));const r=x.targets[0].recipes[0];assert.equal(r.routeEligible,false);assert(r.routeEligibilityReasons.includes('RANDOM_OUTCOME_MAP_INVALID'));assert.equal(x.summary.blockingReasons.RANDOM_OUTCOME_MAP_INVALID,1);});
