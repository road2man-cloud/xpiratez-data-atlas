import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applyConditionalCareerAction} from '../public/soldiers/modern/campaign-start-career-actions-v1.js';
import {foundationWorld} from '../public/soldiers/modern/origin-witness.js';
const data=JSON.parse(fs.readFileSync('public/data/soldiers-modern-index.json'));
const fingerprint=data.meta.source.metadataSha256;
const body=data.soldiers.find(x=>x.id==='STR_SOLDIER_NEKOMIMI');
const evidence={schema:'ATLAS_MISSION_GROWTH_EVIDENCE_V1',sourceFingerprint:fingerprint,engineArchiveSha256:'4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb',armorId:'STR_NEKO_STS_UC',
 extendedExperienceAwardSystem:true,manaTrainingPrimary:true,manaTrainingSecondary:true,armorExtraSecondaryGrowthPercent:0,
 throwingExperienceWeapons:['STR_BOW_PRIMITIVE','STR_BOW','STR_JAVELINS','STR_STICK_GRENADE','STR_MOLOTOV','STR_FLASK_ACID'],statCaps:body.statCaps};
data.campaignAssets={sourceFingerprint:fingerprint,missionGrowthEvidence:evidence};
function world(stats=body.raw.minStats,rank=0){
 const w=foundationWorld();w.sourceFingerprint=fingerprint;
 w.soldiers=[{id:'origin',state:{soldierType:body.id,armorId:evidence.armorId,status:'healthy',retired:false,exactStats:true,rank,currentStats:{...stats}}}];return w;
}
const apply=(w,s)=>applyConditionalCareerAction(w,s,data);
const zeros={bravery:0,primary:{reactions:0,firing:0,melee:0,throwing:0,psiSkill:0,psiStrength:0,mana:0},secondary:{tu:0,health:0,strength:0,stamina:0,mana:0}};
const step=(experience,rolls=zeros)=>({type:'conditionalMissionGrowth',soldier:'origin',assumption:true,experience:{bravery:0,reactions:0,firing:0,throwing:0,psiSkill:0,psiStrength:0,mana:0,melee:0,...experience},rolls});
const start=world(),first=apply(start,step({throwing:11},{...zeros,primary:{...zeros.primary,throwing:6}}));
assert.equal(first.ok,true,first.reason);assert.equal(first.world.soldiers[0].state.currentStats.throwing,46);
assert.equal(first.world.soldiers[0].state.rank,1);assert.deepEqual(start.soldiers[0].state.currentStats,body.raw.minStats);
const second=apply(first.world,step({throwing:6},{...zeros,primary:{...zeros.primary,throwing:4}}));
assert.equal(second.ok,true,second.reason);assert.equal(second.world.soldiers[0].state.currentStats.throwing,50);
assert.equal(second.world.soldiers[0].state.rank,1);
const brave=apply(world(),step({bravery:11},{...zeros,bravery:10}));
assert.equal(brave.world.soldiers[0].state.currentStats.bravery,60);
const noBrave=apply(world(),step({bravery:10},{...zeros,bravery:10}));
assert.equal(noBrave.world.soldiers[0].state.currentStats.bravery,50);
const mana=apply(world(),step({mana:11},{...zeros,primary:{...zeros.primary,mana:6},secondary:{...zeros.secondary,mana:0}}));
assert.equal(mana.world.soldiers[0].state.currentStats.mana,36);
for(const [exp,roll] of [[11,1],[6,5],[3,4],[1,2]]){
 const r=apply(world(),step({throwing:exp},{...zeros,primary:{...zeros.primary,throwing:roll}}));
 assert.equal(r.ok,false);
}
const invalidSecondary=apply(world(),step({throwing:11},{...zeros,primary:{...zeros.primary,throwing:6},secondary:{...zeros.secondary,tu:6}}));
assert.equal(invalidSecondary.ok,false);
assert.equal(apply(world(),step({})).ok,false);
assert.equal(apply(world(),{...step({throwing:11},{...zeros,primary:{...zeros.primary,throwing:6}}),assumption:false}).ok,false);
assert.equal(apply(world(),{...step({throwing:11},{...zeros,primary:{...zeros.primary,throwing:6}}),count:11}).ok,false);
assert.equal(apply(world(),step({psiSkill:1},{...zeros,primary:{...zeros.primary,psiSkill:1}})).ok,false);
const wrong=world();wrong.soldiers[0].state.armorId='OTHER';
assert.equal(apply(wrong,step({throwing:11},{...zeros,primary:{...zeros.primary,throwing:6}})).ok,false);
const wrongSource=world();wrongSource.sourceFingerprint='wrong';
assert.equal(apply(wrongSource,step({throwing:11},{...zeros,primary:{...zeros.primary,throwing:6}})).ok,false);
console.log('V82 native post-mission growth: EXP thresholds, selected RNG endpoints, secondary rolls, mana order, rank promotion, immutability and guards OK');
