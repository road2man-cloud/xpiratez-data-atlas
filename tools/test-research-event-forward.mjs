
import test from 'node:test';
import assert from 'node:assert/strict';
import {newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {earliestEventMonth,makeEventPlanner,planEventContinuation,replayEventSuffix,expandEventWorld} from '../public/research-v2/forward/event-extension-core.js';
const script={script:'EV_S',mode:'fixed',firstMonth:2,lastMonth:4,executionOdds:100,researchPositive:['B']};
const data={meta:{source:{rules:[]}},profiles:[],transformations:[],sourceItemIds:new Set(['S']),
 researchRules:{A:{cost:1},B:{cost:1,dependencies:['A'],needItem:true,neededItem:'S'},E:{cost:0,dependencies:['NEVER']},
  M:{cost:0,dependencies:['NEVER']}},
 itemSupply:{S:{exists:true,buyCost:20,buyRequires:['A'],buyRequiresBaseFunc:[],buyRequirements:[],buyRequiresCountry:null}},
 eventResearchSources:{E:[{event:'EV',choiceCount:1,scripts:[script]}]},
 missionResearchSources:{M:[{deployment:'MISSION1',reward:'mission-success',scripts:[{script:'MS',mode:'fixed',firstMonth:2,lastMonth:4,researchPositive:['E'],executionOdds:100}]}]}};
test('calendar uses earliest positive weight inside deadline, no invented month',()=>{
 assert.equal(earliestEventMonth(script,0),2);assert.equal(earliestEventMonth(script,3),3);assert.equal(earliestEventMonth(script,5),null);
 const weighted={...script,mode:'weighted',monthWeights:[{month:0,weight:0},{month:3,weight:2}]};
 assert.equal(earliestEventMonth(weighted,0),3);assert.equal(earliestEventMonth({...weighted,lastMonth:2},0),null);
});
test('event route acquires prerequisite sample, finishes lab, advances to source month and actually receives event research',()=>{
 const s=newForwardSession(data),first={type:'research',id:'A'};assert(s.append(first).ok);
 const planner=makeEventPlanner(data),target=planner.all.find(r=>r.id==='E');
 const p=planEventContinuation(planner,s.current(),[first],target,new Set(['A']));
 assert(p);assert.deepEqual(p.steps.map(x=>x.type),['externalInputs','research','advanceMonth','eventResearch']);
 assert(p.world.researched.has('E'));assert(!s.current().researched.has('B'));
 assert(replayEventSuffix(data,s.current(),p.steps,[first]).ok);
 assert(!replayEventSuffix(data,s.current(),p.steps.map(x=>x.type==='advanceMonth'?{...x,month:3}:x),[first]).ok);
 assert(!replayEventSuffix(data,s.current(),p.steps.filter(x=>x.type!=='research'),[first]).ok);
});
test('event and mission expand forward without merging other worlds',()=>{
 const s=newForwardSession(data),first={type:'research',id:'A'};assert(s.append(first).ok);
 const p=expandEventWorld(data,s.current(),[first],new Set(['A']),{rounds:2,trials:2});
 assert(p.newIds.includes('E')&&p.newIds.includes('M'));assert(p.world.completedMissions.has('MISSION1'));
 assert(replayEventSuffix(data,s.current(),p.suffix,[first]).ok);
});
test('one-time preceding event must actually occur; a missing predecessor is not fabricated',()=>{
 const d={...data,eventResearchSources:{E:[{event:'EV',choiceCount:1,scripts:[{...script,mode:'oneTimeSequential',oneTimeEarlier:['MISSING']}]}]}};
 const s=newForwardSession(d),first={type:'research',id:'A'};assert(s.append(first).ok);
 const planner=makeEventPlanner(d);
 assert.equal(planEventContinuation(planner,s.current(),[first],planner.all.find(r=>r.id==='E'),new Set()),null);
});
