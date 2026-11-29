import test from 'node:test';
import assert from 'node:assert/strict';
import {newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {makeTargetPlanner,parentStates,classifyResearchGaps,targetSourceHash} from '../public/research-v2/forward/target-extension-core.js';
import {ADAPTIVE_SCHEMA,priorTargetHistory,categoryWeight,adaptiveTargetQueue,chooseAdaptiveParents,planAdaptiveTarget,adaptiveHash,mergeAdaptiveExtensions} from '../public/research-v2/forward/adaptive-extension-core.js';
import {replayEventSuffix} from '../public/research-v2/forward/event-extension-core.js';
import {baseRouteFingerprint} from '../public/research-v2/forward/extension-core.js';
import {REGISTERED_SCHEMA,registeredRouteHash} from '../public/research-v2/forward/registered-routes.js';
const data={meta:{source:{rules:[]}},profiles:[],transformations:[],researchRules:{
 A:{cost:1},B:{cost:1,dependencies:['A']},C:{cost:1,dependencies:['B']},D:{cost:1,dependencies:['C']},
 X:{cost:1,dependencies:['A'],getOneFree:['G','H']},
 G:{cost:0,dependencies:['NEVER']},H:{cost:0,dependencies:['NEVER']},NEVER:{cost:0,requires:['UNREACHABLE']},
 STR_UNAVAILABLE:{cost:0,requires:['NEVER']}}};
const research=id=>({type:'research',id});
const route=(candidateId,finalActive,finalDisabled=[])=>({candidateId,profileId:'p',steps:finalActive.map(research),finalActive,finalDisabled,
 researchTrace:finalActive.map((id,index)=>({index,type:'research',id,added:[id],closed:[],reopened:[]})),originalResultHash:'s',conditional:true});
test('observed yield determines weighted queue; failed pairs are not global exclusions',()=>{
 const history=priorTargetHistory({attempts:[{category:'LAB',target:'B',status:'PRODUCED',parents:[{id:'old',status:'PRODUCED',newDiscoveries:10}]},
 {category:'FREE_LOOKUP',target:'G',status:'NO_PATH_IN_BUDGET',parents:[{id:'old',status:'NO_PATH_IN_BUDGET'}]}]});
 assert(categoryWeight(history.byCategory.LAB)>categoryWeight(history.byCategory.FREE_LOOKUP));
 const planner=makeTargetPlanner(data),base={schema:REGISTERED_SCHEMA,routes:[route('old',['A']),route('new',['A','B'])]};
 const gaps=classifyResearchGaps(planner,base),queue=adaptiveTargetQueue(gaps,history,{limit:20});
 assert(queue.some(r=>r.category==='LAB'));assert(queue.some(r=>r.id==='G'));assert(!queue.some(r=>r.id==='STR_UNAVAILABLE'));
 const g=gaps.rows.find(r=>r.id==='G'),ranked=chooseAdaptiveParents(planner,g,parentStates(base.routes),history);
 assert(ranked.some(p=>p.candidateId==='new'));assert(!ranked.some(p=>p.candidateId==='old'));
});
test('actual target completion is extended with later chronological research',()=>{
 const s=newForwardSession(data);assert(s.append(research('A')).ok);
 const p=planAdaptiveTarget(makeTargetPlanner(data),s.current(),[research('A')],{id:'B',item:null},new Set(['A']),{followRounds:3});
 assert(p);assert(p.newIds.includes('B'));assert(p.newIds.includes('C'));assert(p.world.researched.has('B'));
 assert(!s.current().researched.has('B'));assert(replayEventSuffix(data,s.current(),p.suffix,[research('A')]).ok);
});
test('adaptive merge accepts ordered exact descendant parents, rejects altered or out-of-order lineage',async()=>{
 const a=route('a',['A']),base={schema:REGISTERED_SCHEMA,sourceVersion:'v.o2',sourceHash:'s',routes:[a]};
 a.routeHash=await registeredRouteHash('s',a);
 const baseHash=await baseRouteFingerprint(base);
 async function child(p,id,depth){
  const c={...route(id,[...p.finalActive,id]),parentCandidateId:p.candidateId,parentRouteHash:p.routeHash,prefixLength:p.steps.length,
   newDiscoveries:[id],target:id,category:'LAB',lane:'LAB_CHAIN',targetReachedAfter:1,adaptiveDepth:depth};
  c.routeHash=await registeredRouteHash('s',c);c.adaptiveHash=await adaptiveHash(baseHash,c);return c;
 }
 const b=await child(a,'B',1),c=await child(b,'C',2);
 const extra={schema:ADAPTIVE_SCHEMA,sourceVersion:'v.o2',sourceHash:'s',baseHash,targetSourceHash:await targetSourceHash(data),routes:[b,c]};
 assert.equal((await mergeAdaptiveExtensions(base,extra,data)).routes.length,3);
 await assert.rejects(()=>mergeAdaptiveExtensions(base,{...extra,routes:[c,b]},data));
 await assert.rejects(()=>mergeAdaptiveExtensions(base,{...extra,routes:[b,{...c,adaptiveDepth:1}]},data));
});
