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

test('purchase repair uses both declared research gates and refuses opaque country conditions',()=>{
 const purchase={type:'purchaseSpecimen',item:'I',count:1,assumeAvailability:true};
 const input={itemSupply:{I:{exists:true,buyCost:10,generalRequires:['A'],buyRequires:['B','A'],buyRequiresBaseFunc:[]}}};
 assert.deepEqual(careerStepResearchGates(purchase,input),['A','B']);
 assert.deepEqual(careerStepResearchGates({...purchase,assumeAvailability:false},input),[]);
 assert.deepEqual(careerStepResearchGates(purchase,{itemSupply:{I:{...input.itemSupply.I,buyRequiresCountry:'COUNTRY'}}}),[]);
});
test('item-only event repair uses only the selected indexed script',()=>{
 const input={itemSupply:{I:{exists:true,eventGrants:[{event:'E',directResearchAwards:[],grants:[{mode:'every',count:1}],scriptIds:['S1','S2'],scriptRoutes:[{script:'S1',executionOdds:100,researchPositive:['A']},{script:'S2',executionOdds:100,researchPositive:['B']}]}]}}};
 const step={type:'eventItem',event:'E',script:'S2',assumeOutcome:true};
 assert.deepEqual(careerStepResearchGates(step,input),['B']);
 assert.deepEqual(careerStepResearchGates({...step,script:'UNKNOWN'},input),[]);
 assert.deepEqual(careerStepResearchGates(step,{...input,eventResearchSources:{X:[{event:'E'}]}}),[]);
});
test('closure repair delays closing research rather than moving the purchase or event',()=>{
 const input={...data,itemSupply:{I:{exists:true,buyCost:10,generalRequires:['A'],buyRequires:[],eventGrants:[{event:'E',directResearchAwards:[],grants:[{mode:'every',count:1}],scriptIds:['S'],scriptRoutes:[{script:'S',executionOdds:100,researchPositive:['A']}]}]}}};
 for(const action of [{type:'purchaseSpecimen',item:'I',count:1,assumeAvailability:true},{type:'eventItem',event:'E',script:'S',assumeOutcome:true}]){
  const check=steps=>{
   const known=new Set(),closed=new Set(),history=[];
   for(const [i,step] of steps.entries()){
    if(step===action&&careerStepResearchGates(step,input).some(id=>!known.has(id)||closed.has(id)))return {kind:'unresolved',failedAt:i+1,history,reason:'gate closed'};
    const trace={added:[],removed:[],closed:[],reopened:[]};
    if(step.type==='research'){known.add(step.id);trace.added.push(step.id);for(const id of input.researchRules[step.id]?.disables||[]){closed.add(id);trace.closed.push(id);}}
    history.push({step,trace});
   }
   return {kind:'conditional-replayed',history,failedAt:null};
  };
  const original=[lab('A'),lab('CLOSE'),action,lab('END')],result=repairClosedResearchWindow(original,input,{replay:check});
  assert.equal(result?.kind,'conditional-replayed');
  assert.deepEqual(result.repairActions,[lab('A'),action,lab('CLOSE'),lab('END')]);
  assert.equal(result.repairActions[1],action);
 }
});

test('cloud and browser admit the same source-preserving repaired path',async()=>{
 const {acceptsCareerRepair,tryNormalizedCareer,visibleCareerResult}=await import('../public/soldiers/modern/normalized-career-replay-v11.js');
 const draw={type:'freeResearch',source:'DRAW',research:'AWARD',assumeOutcome:true};
 const original=[lab('DRAW'),transform,draw];
 const actions=[lab('DRAW'),draw,transform],repairChanges=[{kind:'moved',id:'AWARD',from:2,before:1,reason:'recorded-free-award-window'}];
 const rules={DRAW:{cost:1,getOneFree:['AWARD']},AWARD:{cost:0}};
 const saved={kind:'repaired',actions,repairChanges};
 const row={origin:'P',body:'B',order:['T']};
 const result={kind:'conditional-replayed',history:actions.map(step=>({step})),careerProjection:{origin:'P',body:'B',current:Array(12).fill(10),cap:Array(12).fill(20)}};
 assert.equal(acceptsCareerRepair({...result,repairChanges},row,original,rules),true);
 assert.equal(tryNormalizedCareer(saved,row,original,{researchRules:rules},{replay:()=>result})?.precomputed,true);
 assert.equal(acceptsCareerRepair({...result,repairChanges:[{...repairChanges[0],reason:'unrecorded'}]},row,original,rules),false);
 assert.equal(acceptsCareerRepair({...result,repairChanges}, {...row,body:'OTHER'},original,rules),false);
 const broken={...result,history:[{step:actions[0]},{step:{...draw,research:'OTHER'}},{step:transform}],repairChanges};
 assert.equal(visibleCareerResult(broken,row,{original,rules}).kind,'unresolved');
});

test('repeatable source actions cannot be relocated as ordinary lab discoveries',async()=>{
 const {preservesOriginalActions}=await import('../public/soldiers/modern/normalized-career-replay-v11.js');
 const repeat=lab('REPEATABLE');
 const original=[repeat,transform],saved={kind:'repaired',actions:[transform,repeat],repairChanges:[{kind:'moved',id:'REPEATABLE',from:0,before:2,reason:'delay-closure'}]};
 assert.equal(preservesOriginalActions(original,saved,{REPEATABLE:{cost:5,repeatable:true}}),false);
 assert.equal(preservesOriginalActions(original,saved,{REPEATABLE:{cost:5}}),true);
});

test('composes consecutive permutations in original coordinates and preserves receipt source',async()=>{
 const {composeCareerReorder,reindexCareerReceiptActions}=await import('../public/soldiers/modern/logical-research-route.js');
 const draw={type:'freeResearch',source:'DRAW',research:'AWARD',assumeOutcome:true};
 const receipt={type:'collectItemReward',source:'DRAW',sourceIndex:0};
 const original=[lab('DRAW'),lab('A'),draw,lab('CLOSE'),lab('B'),receipt];
 const firstOrder=[0,2,1,3,4,5],nextOrder=[0,1,2,4,3,5];
 const steps=order=>reindexCareerReceiptActions(order.map(index=>({index,action:original[index]})));
 const first={originalPositions:firstOrder,repairActions:steps(firstOrder),repairChanges:[{kind:'moved',id:'AWARD',from:2,before:1,reason:'recorded-free-award-window'}]};
 const next={kind:'conditional-replayed',originalPositions:nextOrder,repairActions:steps([0,2,1,4,3,5]),repairChanges:[{kind:'moved',id:'B',from:4,before:3,closureAt:3,reason:'before-closure'}]};
 const combined=composeCareerReorder(original,first,next);
 assert.deepEqual(combined.originalPositions,[0,2,1,4,3,5]);
 assert.deepEqual(combined.repairActions,steps(combined.originalPositions));
 assert.equal(combined.repairChanges.length,2);
 assert.equal(combined.repairActions[5].sourceIndex,0);
 assert.equal(composeCareerReorder(original,first,{...next,repairActions:next.repairActions.map((a,i)=>i===5?{...a,sourceIndex:2}:a)}),null);
 assert.equal(composeCareerReorder(original,first,{...next,originalPositions:[0,1,2,3,3,5]}),null);
});
