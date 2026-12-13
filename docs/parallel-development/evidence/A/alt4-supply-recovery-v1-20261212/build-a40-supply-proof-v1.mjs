import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const resultBytes=readFileSync('forward-main-six-goals-a40-supply-v6-result.json');
const result=JSON.parse(resultBytes);
assert.equal(result.independentReplay,true);
assert.equal(result.summary.research,2805);
assert.equal(result.summary.actions,3819);
assert.equal(result.summary.goals.length,6);
const route=result.freshProof.a40SupplyV6.route.steps;
const at=i=>{assert(route[i],'missing route step '+i);return {index:i,...route[i]};};
const evidence={
 goggleResearch:at(365),
 couponSpins:[at(1409),at(1660)],
 gogglesRecovery:at(1722),
 ocularRecovery:at(2056),
 ocularResearch:at(2100),
 a35Research:at(2102),
 a35Receipt:at(2103),
 a40Manufacture:at(2104),
 a40Research:at(2105),
 marriageManufacture:at(3229)
};
assert.equal(evidence.a35Receipt.receiptKey,'research:STR_GDX_013');
assert.equal(evidence.a35Receipt.sourceIndex,2102);
assert.equal(evidence.ocularRecovery.mapLootEvidence.item,'STR_OCCULAR');
assert.equal(evidence.ocularRecovery.mapLootEvidence.placement,'deploymentItemSet');
assert.equal(evidence.gogglesRecovery.item,'STR_AY_GOGGLES');
assert.equal(evidence.a40Manufacture.item,'STR_DOCTOR_X_A40');
assert.equal(evidence.a40Manufacture.recipe,'STR_APPEASE_DR_X');
assert.equal(evidence.a40Research.id,'STR_DOCTOR_X_A40');
assert.equal(evidence.marriageManufacture.recipe,'STR_MARRY_DR_X');
assert.equal(evidence.marriageManufacture.item,'STR_DOCTOR_X_A60');
const raw=readFileSync('C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/Piratez.rul');
assert.equal(sha(raw),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
const lines=raw.toString('utf8').split(/\r?\n/);
function block(id){const i=lines.indexOf('  - name: '+id);assert(i>=0,id);let e=i+1;while(e<lines.length&&!/^  - |^[A-Za-z]/.test(lines[e]))e++;return lines.slice(i,e);}
const recipes={appease:block('STR_APPEASE_DR_X'),marry:block('STR_MARRY_DR_X')};
for(const line of ['      STR_DOCTOR_X_A35: 1','      STR_OCCULAR: 1','      STR_ACADEMY_CORPSE: 1','      STR_AY_GOGGLES: 1','      STR_LINGERIE: 2','      STR_DOCTOR_X_A40: 1'])assert(recipes.appease.includes(line),line);
for(const line of ['      STR_DOCTOR_X_A40: 1','      STR_RING: 1','      STR_DOCTOR_X_A60: 1'])assert(recipes.marry.includes(line),line);
const proof={schema:'XPZ_ALT4_A40_SUPPLY_PROOF_V1',sourceResultSha256:sha(resultBytes),sourceResultIndependentReplay:true,sourceRulesSha256:sha(raw),baseline:{research:2797,actions:3807},conditionalFinal:result.summary,materialSequence:evidence,recipes,interpretation:{a35:'STR_GDX_013 one-time research receipt',ocular:'conditional source-bound GDX duel recovery',goggles:'conditional casino spin/reclaim outcome',academyCorpse:'route stock validated by successful manufacture replay',lingerie:'route stock validated by successful manufacture replay',a40:'manufactured and researched in the replayed campaign; subsequently consumed by STR_MARRY_DR_X to produce STR_DOCTOR_X_A60',repeatability:'A35 is a one-time spawned research reward; no second A35 source was established in this run.',actualGameCertified:false}};
writeFileSync('a40-supply-proof-v1.json',JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({schema:proof.schema,sha256:sha(readFileSync('a40-supply-proof-v1.json')),research:proof.conditionalFinal.research,actions:proof.conditionalFinal.actions,steps:Object.fromEntries(Object.entries(evidence).map(([k,v])=>[k,Array.isArray(v)?v.map(x=>x.index):v.index]))}));
