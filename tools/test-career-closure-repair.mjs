import test from 'node:test';
import assert from 'node:assert/strict';
import {repairClosedResearchWindow,careerStepResearchGates} from '../public/soldiers/modern/logical-research-route.js';
const lab=id=>({type:'research',id});
const data={researchRules:{A:{cost:1},CLOSE:{cost:1,disables:['A']},B:{cost:1,dependencies:['A']},END:{cost:1}},transformations:[{id:'T',requires:['A']}]};
const transform={type:'transform',soldier:'origin',transform:'T'};
function replay(steps){
 const active=new Set(),disabled=new Set(),history=[];
 for(const [i,step] of steps.entries()){
  const r=data.researchRules[step.id]||data.transformations.find(x=>x.id===step.transform)||{};
  if(disabled.has(step.id)||[...(r.dependencies||[]),...(r.requires||[])].some(x=>!active.has(x)||disabled.has(x)))return {kind:'unresolved',failedAt:i+1,history,reason:'closed'};
  const trace={added:[],closed:[],removed:[],reopened:[]};
  if(step.type==='research'){active.add(step.id);trace.added.push(step.id);}
  for(const id of r.disables||[]){disabled.add(id);trace.closed.push(id);}
  history.push({step,trace});
 }
 return {kind:'conditional-replayed',history,failedAt:null};
}
test('recovers lab action before the actual closure',()=>{
 const actions=[lab('A'),lab('CLOSE'),lab('B'),lab('END')];
 const result=repairClosedResearchWindow(actions,data,{replay});
 assert.equal(result?.kind,'conditional-replayed');
 assert.deepEqual(result.repairActions.map(x=>x.id),['A','B','CLOSE','END']);
 assert.equal(result.repairChanges.length,1);
});
test('delays closing lab rather than moving a transformation',()=>{
 const actions=[lab('A'),lab('CLOSE'),transform,lab('END')];
 const result=repairClosedResearchWindow(actions,data,{replay});
 assert.equal(result?.kind,'conditional-replayed');
 assert.deepEqual(result.repairActions,[lab('A'),transform,lab('CLOSE'),lab('END')]);
});
test('does not move a research which has an explicit free draw',()=>{
 const original=data.researchRules.CLOSE;
 data.researchRules.CLOSE={...original,getOneFree:['END']};
 try{assert.equal(repairClosedResearchWindow([lab('A'),lab('CLOSE'),transform],data,{replay}),null);}finally{data.researchRules.CLOSE=original;}
});
test('no success is fabricated when every candidate fails',()=>{
 const result=repairClosedResearchWindow([lab('A'),lab('CLOSE'),transform],data,{replay:steps=>({...replay([lab('A'),lab('CLOSE'),transform]),kind:'unresolved'})});
 assert.equal(result,null);
});

test('keeps actual event script positive gates, not other alternatives',()=>{
 const input={eventResearchSources:{X:[{event:'E',scripts:[{script:'S1',researchPositive:['A']},{script:'S2',researchPositive:['B']}]}]}};
 assert.deepEqual(careerStepResearchGates({type:'eventResearch',research:'X',event:'E',script:'S2'},input),['B']);
});

test('retains partial closure repair for a later independent gate',()=>{
 const actions=[lab('A'),lab('CLOSE'),lab('B'),lab('D')];
 const fixture={...data,researchRules:{...data.researchRules,C:{cost:1},D:{cost:1,dependencies:['C']}}};
 const check=steps=>{
  const active=new Set(),disabled=new Set(),history=[];
  for(const [i,step] of steps.entries()){
   const r=fixture.researchRules[step.id]||{};
   if(disabled.has(step.id)||(r.dependencies||[]).some(x=>!active.has(x)||disabled.has(x)))return {kind:'unresolved',failedAt:i+1,history,reason:'gate'};
   active.add(step.id);for(const x of r.disables||[])disabled.add(x);
   history.push({step,trace:{added:[step.id],closed:r.disables||[],removed:[],reopened:[]}});
  }
  return {kind:'conditional-replayed',history,failedAt:null};
 };
 assert.equal(repairClosedResearchWindow(actions,fixture,{replay:check}),null);
 const partial=repairClosedResearchWindow(actions,fixture,{replay:check,returnProgress:true});
 assert.equal(partial.kind,'unresolved');
 assert.equal(partial.failedAt,4);
 assert.deepEqual(partial.originalPositions,[0,2,1,3]);
 assert.deepEqual(partial.repairActions.map(x=>x.id),['A','B','CLOSE','D']);
 assert.deepEqual(actions.map(x=>x.id),['A','CLOSE','B','D']);
});
