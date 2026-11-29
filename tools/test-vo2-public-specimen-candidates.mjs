import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPublicSpecimenCandidates} from './vo2-public-specimen-candidates-core.mjs';
import {TARGET_SCHEMA} from './vo2-specimen-evidence-core.mjs';
const hash='a'.repeat(64),files=[{path:'Ruleset/Piratez.rul',sha256:'b'.repeat(64)}],manifest={sourceVersion:'v.o2',files};
const meta=(schema,count)=>({schema,sourceVersion:'v.o2',sourceManifestSha256:hash,sourceFiles:files,count,itemCount:count});
const row=(id,fields)=>({id,fields,sourceFiles:['Piratez.rul']});
const target=(item,extra={})=>({item,itemKnownInMod:true,unmodeledResearch:1,directUnmodeledResearch:1,research:[{id:item,itemRuleMatches:true}],...extra});
const input=()=>({manifest,manifestHash:hash,inventory:{schema:TARGET_SCHEMA,sourceVersion:'v.o2',sourceManifestSha256:hash,sourceHash:hash,libraryHash:hash,
 targets:[target('X'),target('Y'),target('Z',{itemKnownInMod:false}),target('M',{research:[{id:'M',itemRuleMatches:false}]})]},
 items:{meta:meta('xpiratez-v2-mod-items/v1',3),items:[row('X',{costBuy:10,requiresBuy:['G']}),row('Y',{}),row('M',{})]},
 research:{meta:meta('xpiratez-v2-mod-research/v1',1),entries:[row('R',{spawnedItem:'X'})]},
 manufacture:{meta:meta('xpiratez-v2-mod-manufacture/v1',3),entries:[row('F',{producedItems:{X:2,Y:1},requiredItems:{Z:1}}),
 row('DRAW',{randomProducedItems:[[1,{X:1,Y:2}],[3,{}]],multipleRandomProducts:true}),row('Y',{requires:['G']})]}});
test('retains fixed and random multi outputs without treating them as grants',()=>{
 const x=buildPublicSpecimenCandidates(input()),r=x.rows.find(r=>r.item==='X');
 assert.equal(r.status,'PUBLIC_SOURCE_CANDIDATES');
 assert.deepEqual(r.sourceCandidates.map(c=>c.kind),['EXPLICIT_FIXED_OUTPUT','RESEARCH_SPAWN_REFERENCE','EXPLICIT_RANDOM_OUTCOME','PURCHASE_PARTIAL_PROJECTION']);
 const d=r.sourceCandidates[2];assert.equal(d.rawTableWeightSum,4);assert.deepEqual(d.allOutcomeOutputs,{X:1,Y:2});
 assert.equal(d.fields.multipleRandomProducts,true);assert(r.sourceCandidates.every(c=>c.disposition==='CANDIDATE_ONLY'));
 assert.equal(x.actualGameCertified,false);assert.equal(x.summary.unmodeledWithPublicCandidates,2);
});
test('name match and partial purchase are not proof; missing mod item and mismatch separate',()=>{
 const x=buildPublicSpecimenCandidates(input());
 assert(x.rows.find(r=>r.item==='Y').sourceCandidates.some(c=>c.kind==='RECIPE_ID_MATCH_ONLY'));
 assert.equal(x.rows.find(r=>r.item==='Z').status,'NO_MOD_ITEM_RULE');
 assert.equal(x.rows.find(r=>r.item==='M').status,'RESEARCH_ITEM_RULE_MISMATCH');
 assert(x.rows.find(r=>r.item==='X').sourceCandidates.find(c=>c.kind==='PURCHASE_PARTIAL_PROJECTION').missingGateEvidence.length>0);
});
test('reject version drift and incomplete source count',()=>{
 const a=input();a.manufacture.meta.sourceVersion='v.o1.1.1';assert.throws(()=>buildPublicSpecimenCandidates(a));
 const b=input();b.manufacture.meta.count=4;assert.throws(()=>buildPublicSpecimenCandidates(b));
});
