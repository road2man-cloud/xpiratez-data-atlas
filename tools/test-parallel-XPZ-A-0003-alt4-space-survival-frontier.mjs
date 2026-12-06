// Read-only, candidate-bound ALT4 space survival integration frontier.
// No invented supplies, no engine changes, no candidate admission.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,restoreForwardSession,makeForwardIndex,forwardCandidates} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const [input,out]=process.argv.slice(2);assert(input&&out);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const pins={'public/data/soldiers-modern-index.json':'270fd95ec03e1c8b64d6d538173afec6f86fb1ed','public/data/research-v2-index.json':'3469de6013a0e8ae963889fbbe83be84de4b6a5e','public/data/manufacture-v2-index.json':'9e7aa0d7bb6c6b5a456ddbaaec972c4be3939984','public/research-v2/forward/forward-core.js':'3d32a3dbab22f0d3fa310447eacb8254f699baf4'};
for(const [p,h] of Object.entries(pins)){const b=fs.readFileSync(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p)}
const previous=read(input);
assert.equal(previous.ok,true);assert.equal(previous.fullReplay,true);assert.equal(previous.actualGameCertified,false);
assert.equal(previous.result.actions,2134);assert.equal(previous.result.research,1427);assert.equal(previous.result.month,30);assert.equal(previous.difficulty,1);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack),missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const session=restoreForwardSession(data,previous.route),index=makeForwardIndex(data);
const w=session.current();assert.equal(session.actionCount(),2134);assert.equal(w.researched.size,1427);assert.equal(w.month,30);assert(!w.pendingFree);assert.deepEqual(missing,[]);
const ids=['STR_SPACE_SURVIVAL','STR_SPACE_SURVIVAL_PREQ','STR_MARS_CAPSULE','STR_UBER_BELTER','STR_GDX_LAB','STR_GDX_LAB_BLUEPRINT','STR_SMUGGLER_NEGOTIATOR','STR_PERSUASION','STR_DOCTOR_X_HIRE','STR_GDX_012','STR_GDX_010','STR_GDXCAR_ITEM','STR_LOC_GDX_DUEL_DONE'];
const active=id=>w.researched.has(id)&&!w.disabled.has(id);
const state=id=>active(id)?'active':w.disabled.has(id)?'disabled':'undiscovered';
const counts=container=>container instanceof Map?Object.fromEntries(container):container;
const initial={route:JSON.stringify(session.exportRoute()),world:w,actions:session.actionCount()};
const rules=data.researchRules;
assert.deepEqual(rules.STR_SPACE_SURVIVAL_PREQ.dependencies,['STR_UBER_BELTER','STR_GDX_LAB']);
assert(rules.STR_SMUGGLER_NEGOTIATOR.getOneFree.includes('STR_UBER_BELTER'));
assert.equal(rules.STR_GDX_LAB_BLUEPRINT.lookup,'STR_GDX_LAB');
const manufacture=read('public/data/manufacture-v2-index.json').entries.find(e=>e.id==='STR_GDX_LAB_BLUEPRINT');
assert.deepEqual(manufacture.fields.requiredItems,{STR_DOCTOR_X_HIRE:1,STR_GDXCAR_ITEM:1});
assert.equal(manufacture.fields.cost,2500000);
const frontier=forwardCandidates(index,w).filter(c=>ids.includes(c.id));
const probe=[];
for(const id of ids.filter(id=>!active(id)&&rules[id]?.cost>0)){
 const step={type:'research',id};const result=session.append(step);
 probe.push({step,ok:result.ok,reason:result.reason??null,trace:result.trace??null});
 if(result.ok)session.undo();
 assert.equal(session.current(),initial.world);assert.equal(session.actionCount(),initial.actions);
}
assert.equal(JSON.stringify(session.exportRoute()),initial.route);
const sourceReport={};
for(const id of ids){
 const s=data.itemSupply?.[id];sourceReport[id]={state:state(id),stock:counts(w.items)?.[id]??0,rule:rules[id]?{cost:rules[id].cost,needItem:rules[id].needItem,neededItem:rules[id].neededItem,lookup:rules[id].lookup,requires:rules[id].requires,dependencies:rules[id].dependencies}:null,supply:s??null,freeSources:Object.entries(rules).filter(([k,r])=>r.getOneFree?.includes(id)||Object.values(r.getOneFreeProtected??{}).some(a=>a.includes(id))).map(([k])=>({id:k,state:state(k)}))};
}
const report={schema:'XPZ_ALT4_SPACE_SURVIVAL_FRONTIER_V1',sourceArtifact:16003883711,sourceCommit:'1dc9fd58a15e691b9927186f50e49bf9040c1984',pins,baseline:{actions:2134,research:1427,month:30,difficulty:1},actualGameCertified:false,productionChanged:false,finalAdmission:false,sourceReport,manufacture,frontier,probe,unchanged:true};
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log('RESULT '+JSON.stringify({baseline:report.baseline,states:Object.fromEntries(ids.map(id=>[id,{state:sourceReport[id].state,stock:sourceReport[id].stock,freeSources:sourceReport[id].freeSources}])),frontier:frontier.map(c=>({id:c.id,kind:c.kind,missing:c.missing})),probe,unchanged:true}));
