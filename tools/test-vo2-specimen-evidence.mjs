import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSpecimenTargetInventory,extractTacticalEvidence,mergeTacticalDocuments} from './vo2-specimen-evidence-core.mjs';
const hash='a'.repeat(64),files=[{path:'Ruleset/Piratez.rul',sha256:'b'.repeat(64)}],manifest={sourceVersion:'v.o2',files};
const meta=schema=>({schema,sourceVersion:'v.o2',sourceManifestSha256:hash,sourceFiles:files});
const items={meta:meta('xpiratez-v2-mod-items/v1'),items:[{id:'I',koName:'item',sourceFiles:['Piratez.rul']},{id:'U',sourceFiles:['Piratez.rul']}]};
const research={meta:meta('xpiratez-v2-mod-research/v1'),entries:[{id:'R',fields:{needItem:true,neededItem:'I'}},{id:'Q',fields:{needItem:true,neededItem:'U'}}]};
const gaps={schema:'XPZ_VO2_RESEARCH_GAPS_V1',sourceHash:hash,libraryHash:hash,sourceResearchCount:3,discovered:1,remaining:2,
 rows:[{id:'R',item:'I',category:'SPECIMEN_UNMODELED',supply:[]},{id:'Q',item:'U',category:'FREE_LOOKUP',supply:['PURCHASE']}]};
const inventory=()=>buildSpecimenTargetInventory({manifest,manifestHash:hash,items,research,gaps});
test('inventory includes all needItem categories but prioritizes unmodeled supply',()=>{
 const x=inventory();assert.equal(x.summary.specimenResearch,2);assert.equal(x.summary.unmodeledResearch,1);
 assert.equal(x.targets[0].item,'I');assert.equal(x.targets[1].item,'U');assert.equal(x.actualGameCertified,false);
 assert.throws(()=>buildSpecimenTargetInventory({manifest,manifestHash:hash,items:{...items,meta:{...items.meta,sourceVersion:'legacy'}},research,gaps}));
});
test('delete/re-add and rule merging preserve current source provenance',()=>{
 const {sections}=mergeTacticalDocuments([{file:'a',docs:[{units:[{type:'U',armor:'A',capturable:true},{type:'X'}]}]},
 {file:'b',docs:[{units:[{delete:'X'},{type:'U',capturable:false},{type:'X',armor:'B'}]}]}]);
 assert.equal(sections.units.get('U').rule.armor,'A');assert.equal(sections.units.get('U').rule.capturable,false);
 assert.deepEqual(sections.units.get('X').sourceFiles,['b']);
});
test('explicit deployment, rank, equipment and corpse references never authorize supplies',()=>{
 const records=[{file:'r',docs:[{units:[{type:'U',armor:'A',capturable:false,builtInWeapons:['I']}],
 armors:[{type:'A',corpseGeo:'I'}],alienRaces:[{id:'RACE',members:['U']}],
 alienDeployments:[{type:'D',race:'RACE',data:[{alienRank:0,itemSets:[['I']]},{alienRank:7},{customUnitType:'U'}]}],
 alienMissions:[{type:'M',siteType:'D'}]}]}];
 const x=extractTacticalEvidence({records,targetInventory:inventory()});
 assert.equal(x.summary.withCandidate,2);assert.equal(x.summary.unresolvedDeploymentRows,1);
 assert.deepEqual(x.unitsByDeployment[0].units,['U']);assert.equal(x.missionLinks[0].deployment,'D');
 assert(x.specimens[0].candidates.some(c=>c.kind==='ARMOR_CORPSE_REFERENCE'&&c.explicitDeploymentCandidates.length===2));
 const u=x.specimens.find(s=>s.item==='U').candidates[0];assert.equal(u.capturable,false);
 assert(x.specimens.flatMap(s=>s.candidates).every(c=>c.disposition==='CANDIDATE_ONLY'));assert.equal(x.actualGameCertified,false);
});
