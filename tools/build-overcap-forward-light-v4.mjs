import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createLightResearch} from "./atlas-overcap-forward-light-v4.mjs";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p,"utf8"):execFileSync("git",["show","HEAD:"+p],{encoding:"utf8",maxBuffer:80*1024*1024}));
const data=read("public/data/soldiers-modern-index.json");
for(const [k,p] of Object.entries({forwardSupply:"overcap-forward-supply-catalog-v2",forwardStartingBase:"overcap-forward-starting-base-v3",forwardJunk:"overcap-forward-junk-extraction-v3"}))data[k]=read("tools/data/"+p+".json");
const prior=read("tools/data/overcap-forward-training-optimizer-v4.json");
assert.equal(prior.schema,"ATLAS_FORWARD_TRAINING_OPTIMIZER_V4_26");
const revive=(k,v)=>v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==="object"&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v;
const engine=createLightResearch(data);
const targets=["STR_WE_NEED_MALE_TOUCH","STR_SCHOOL_OF_HARD_KNOCKS","STR_SUN_WARRIORS_TRAINING_PREQ","STR_SUN_WARRIORS_TRAINING","STR_SHAMBLER_CORPSE","STR_MONSTER_HUNT_PRIMAL_SHAMBLER_DONE","STR_WASTELAND_PRIESTESS","STR_HUNTRESS_TRAINING"];
const runs=[];
for(const old of prior.runs){
 console.log('start',old.root);
 const state=JSON.parse(JSON.stringify(old.checkpoint.state),revive);
 assert.equal(exactStateHash(state.world),old.checkpoint.worldHash);
 const initial=engine.resume(state.world,old.root);
 const result=engine.explore(initial,{targets,maxNodes:60,maxExpanded:4});
 const best=result.nodes.reduce((a,b)=>b.world.researched.size>a.world.researched.size?b:a);
 const training=best.world.soldiers.filter(m=>m.state.exactStats&&m.state.status==="healthy").map(m=>{const r=engine.train(best,m,prior.candidateIds);return {id:m.id,body:m.state.soldierType,best:r.best,exhaustive:r.exhaustive};});
 runs.push({root:old.root,sourceWorldHash:old.checkpoint.worldHash,nodes:result.nodes.length,expanded:result.expanded,open:result.open,hits:result.hits,gaps:result.gaps,errors:result.errors,best:{researchCount:best.world.researched.size,steps:best.steps},training});
}
const out={schema:"ATLAS_FORWARD_LIGHT_V4_28",actualGameCertified:false,normalizationComplete:false,assumptions:{funds:"replenished before each action",ordinaryItems:[],quarters:"ignored",hourlyClock:false,missionVictory:"conditional indexed rewards only"},targets,runs};
fs.writeFileSync("tools/data/overcap-forward-light-v4.json",JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify(runs.map(r=>({root:r.root,nodes:r.nodes,expanded:r.expanded,hits:Object.keys(r.hits),research:r.best.researchCount,training:r.training.length,errors:r.errors.length}))));
