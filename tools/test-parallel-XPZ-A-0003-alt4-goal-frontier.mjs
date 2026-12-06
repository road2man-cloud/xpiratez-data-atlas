// Read-only final gate frontier, using verified registry artifact and real engine.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,restoreForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
import {researchAvailability} from '../public/soldiers/modern/event-chronology.js';
const [input,out]=process.argv.slice(2);assert(input&&out);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const registry=read(input);assert.equal(registry.schema,'XPZ_ALT4_CONDITIONAL_CANDIDATES_V1');
assert.equal(registry.finalAdmission,false);assert.equal(registry.actualGameCertified,false);
assert.deepEqual(registry.records.map(r=>r.difficulty),[1,2,3,4]);
for(const [p,h] of Object.entries(registry.pin)){
 const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);
}
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack),missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const goals=['STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const rules=data.researchRules,unlockers=new Map();
for(const [id,r] of Object.entries(rules))for(const target of r.unlocks||[]){const list=unlockers.get(target)||[];list.push(id);unlockers.set(target,list);}
const records=[];
for(const r of registry.records){
 assert.equal(createHash('sha256').update(JSON.stringify(r.route.steps)).digest('hex'),r.actionHash);
 const session=restoreForwardSession(data,r.route),w=session.current();
 assert.equal(w.difficulty,r.difficulty);assert.equal(w.month,44);assert.equal(w.researched.size,1425);assert(!w.pendingFree);
 const status=id=>!w.researched.has(id)?'undiscovered':w.disabled.has(id)?'disabled':'active';
 const details=goals.map(id=>{
  const rule=rules[id];assert(rule,id);assert.equal(status(id),'undiscovered');
  const deps=(rule.dependencies||[]).map(id=>({id,status:status(id)}));
  const requires=(rule.requires||[]).map(id=>({id,status:status(id)}));
  const item=rule.needItem?(rule.neededItem||id):null;
  const gate=researchAvailability(w,id,rules,{mode:'lab',unlockSources:unlockers.get(id)||[]});
  const before=session.actionCount(),probe=session.append({type:'research',id});
  if(probe.ok)session.undo();
  assert.equal(session.actionCount(),before);
  return {id,cost:rule.cost,dependencies:deps,requires,neededItem:item,stock:item?w.items[item]??0:null,
   missingFunctions:(rule.requiresBaseFunc||[]).filter(x=>!w.baseFunctions.has(x)),
   gateReasons:gate.reasons,probe:{ok:probe.ok,reason:probe.reason??null},
   protectedSources:Object.entries(rules).filter(([,x])=>Object.hasOwn(x.getOneFreeProtected||{},id)).map(([source,x])=>({source,sourceStatus:status(source),conditions:x.getOneFreeProtected[id].map(id=>({id,status:status(id)}))}))};
 });
 records.push({difficulty:r.difficulty,actionHash:r.actionHash,workKey:r.workKey,details});
 console.log('FRONTIER '+JSON.stringify({difficulty:r.difficulty,details}));
}
assert.deepEqual(missing,[]);
fs.writeFileSync(out,JSON.stringify({schema:'XPZ_ALT4_GOAL_FRONTIER_V1',sourceArtifact:16002665497,actualGameCertified:false,productionChanged:false,records},null,2)+'\n',{flag:'wx'});
