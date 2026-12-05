import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mapSpecimenRoutes,mapSpecimenClaimKey,sameMapSpecimenSource,checkMapSpecimenAssumption} from '../public/soldiers/modern/specimen-supply.js';

// Fixtures mirror the current v.o2 runtime projections, not game execution.
const trophy='STR_TROPHY_TARGET_75_MUTANT_ALLIANCE',tower='STR_LOC_ESCAPE_TOWER';
const gate='STR_BOUNTY_HUNTING_C_PASS',negative='STR_BOUNTY_HUNTING_A_PASS';
const path={deployment:tower,mission:tower,script:'mageEscapeTower',race:'STR_CIVILIANZ_1',wave:1,
 executionOdds:15,firstMonth:0,lastMonth:-1,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],
 researchPositive:[gate],researchNegative:[],itemPositive:[],itemNegative:[]};
const towerSource={placement:'deploymentItemSet',deployment:tower,deploymentRow:2,count:1,itemLevels:[0,1,2,3,4],oncePerCampaign:true,
 missionPaths:[path,{...path,script:'mageEscapeTower1',researchNegative:[negative]}]};
const dataFor=(item,source)=>({itemSupply:{[item]:{exists:true,mapLoot:{sources:[source]}}}});
const towerData=dataFor(trophy,towerSource);
const world={month:3,researched:new Set([gate]),disabled:new Set(),items:{},otherItems:{}};
const action=e=>({type:'externalInputs',items:{[e.item]:1},functions:[],funds:0,assumption:true,mapLootEvidence:e});
const excludeClaim=e=>candidate=>mapSpecimenClaimKey(candidate)===mapSpecimenClaimKey(e);

test('one campaign receipt across the two Escape Tower script alternatives',()=>{
 const routes=mapSpecimenRoutes(towerData,trophy,1,3);
 assert.equal(routes.length,2);
 const [a,b]=routes.map(r=>r.evidence);
 assert.notEqual(a.script,b.script);
 assert.equal(mapSpecimenClaimKey(a),mapSpecimenClaimKey(b));
 assert.equal(mapSpecimenClaimKey(a),mapSpecimenClaimKey({...b,month:9}));
 assert.equal(mapSpecimenRoutes(towerData,trophy,1,3,{excludeEvidence:excludeClaim(a)}).length,0);
 assert.equal(mapSpecimenRoutes(towerData,trophy,1,9,{excludeEvidence:excludeClaim(b)}).length,0);
 assert.equal(mapSpecimenRoutes(towerData,trophy,2,3).length,0);
});

test('receipt identity does not merge script-specific replay gates',()=>{
 const [a,b]=mapSpecimenRoutes(towerData,trophy,1,3).map(r=>r.evidence);
 assert.equal(sameMapSpecimenSource(a,b),false);
 assert.equal(checkMapSpecimenAssumption(world,action(a),towerData).ok,true);
 assert.equal(checkMapSpecimenAssumption(world,action(b),towerData).ok,true);
 const forbidden={...world,researched:new Set([gate,negative])};
 assert.equal(checkMapSpecimenAssumption(forbidden,action(a),towerData).ok,true);
 assert.equal(checkMapSpecimenAssumption(forbidden,action(b),towerData).ok,false);
 assert.equal(checkMapSpecimenAssumption({...world,researched:new Set()},action(a),towerData).ok,false);
 assert.equal(checkMapSpecimenAssumption(world,action({...a,oncePerCampaign:false}),towerData).ok,false);
});

test('recurring newspaper preserves monthly receipt keys and race weight boundaries',()=>{
 const item='STR_NEWSPAPER',deployment='STR_ATTACK_BANDIT_RAID';
 const source={placement:'deploymentItemSet',deployment,deploymentRow:4,count:1,itemLevels:[0,1,2,3,4],missionPaths:[{
 deployment,mission:'STR_MUTANT_POGROM_DISTRESS_NO_PENALTY',script:'recurringTerrorNoPenalty1',race:'STR_BANDIT',wave:2,
 executionOdds:15,firstMonth:1,lastMonth:-1,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:0},{month:3,weight:35},{month:8,weight:20}]}]};
 const data=dataFor(item,source),[a]=mapSpecimenRoutes(data,item,1,1);
 assert.equal(a.evidence.month,3);
 const [b]=mapSpecimenRoutes(data,item,1,3,{excludeEvidence:excludeClaim(a.evidence)});
 assert.equal(b.evidence.month,4);
 assert.notEqual(mapSpecimenClaimKey(a.evidence),mapSpecimenClaimKey(b.evidence));
 assert.equal(mapSpecimenClaimKey(a.evidence),JSON.stringify([item,null,null,deployment,a.evidence.mission,a.evidence.script,3]));
 assert.equal(checkMapSpecimenAssumption(world,action({...a.evidence,oncePerCampaign:true}),data).ok,false);
});

test('legacy map evidence cannot forge a campaign flag to change its receipt key',()=>{
 const item='FIXTURE_ITEM',source={terrain:'T',block:'B',placement:'fixedOnBlock',count:1,missionPaths:[{
 deployment:'D',mission:'M',script:'S',executionOdds:100,monthWeights:[{month:3,weight:100},{month:5,weight:100}]}]};
 const data=dataFor(item,source),[r]=mapSpecimenRoutes(data,item,1,3),e=r.evidence;
 const forged={...e,oncePerCampaign:true};
 assert.equal(mapSpecimenClaimKey(e),JSON.stringify([item,'T','B','D','M','S',3]));
 assert.equal(mapSpecimenClaimKey(e),mapSpecimenClaimKey(forged));
 assert.equal(sameMapSpecimenSource(e,forged),false);
 assert.equal(checkMapSpecimenAssumption(world,action(forged),data).ok,false);
 assert.equal(checkMapSpecimenAssumption(world,action(e),data).ok,true);
 assert.equal(mapSpecimenRoutes(data,item,1,3,{excludeEvidence:excludeClaim(e)})[0].evidence.month,5);
});

test('Doctor X live capture remains one conditional unit with exact rank and gate',()=>{
 const item='STR_DOCTOR_X',deployment='STR_LOC_GDX_DUEL',challenge='STR_GDX_010',done='STR_LOC_GDX_DUEL_DONE';
 const source={placement:'deploymentLiveCapture',deployment,deploymentRow:1,count:1,captureUnit:item,captureRank:20,oncePerCampaign:true,
 missionPaths:[{deployment,mission:deployment,script:'gdxDuelMission',race:'STR_RACE_QUEST',wave:1,executionOdds:70,
 firstMonth:0,lastMonth:-1,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:[challenge],researchNegative:[done]}]};
 const data=dataFor(item,source),[r]=mapSpecimenRoutes(data,item,1,3),e=r.evidence;
 const w={...world,researched:new Set([challenge])};
 assert.equal(mapSpecimenClaimKey(e),mapSpecimenClaimKey({...e,month:9}));
 assert.equal(mapSpecimenRoutes(data,item,1,9,{excludeEvidence:excludeClaim(e)}).length,0);
 assert.equal(mapSpecimenRoutes(data,item,2,3).length,0);
 assert.equal(checkMapSpecimenAssumption(w,action(e),data).ok,true);
 assert.equal(checkMapSpecimenAssumption(w,action({...e,captureRank:21}),data).ok,false);
 assert.equal(checkMapSpecimenAssumption({...w,researched:new Set([challenge,done])},action(e),data).ok,false);
});

test('bounded deployment decorations cannot bypass a campaign receipt',()=>{
 const [r]=mapSpecimenRoutes(towerData,trophy,1,3),e=r.evidence;
 const decorated={...e,terrain:'NOT_A_DEPLOYMENT_FIELD',block:'NOT_A_DEPLOYMENT_FIELD'};
 assert.equal(sameMapSpecimenSource(e,decorated),true);
 assert.equal(checkMapSpecimenAssumption(world,action(decorated),towerData).ok,true);
 assert.equal(mapSpecimenClaimKey(e),mapSpecimenClaimKey(decorated));
 assert.equal(mapSpecimenRoutes(towerData,trophy,1,3,{excludeEvidence:excludeClaim(decorated)}).length,0);
});
test('recurring deployment decorations cannot bypass a monthly receipt',()=>{
 const src={...towerSource,oncePerCampaign:false,missionPaths:[path]};
 const data=dataFor(trophy,src),[r]=mapSpecimenRoutes(data,trophy,1,3),e=r.evidence;
 const decorated={...e,terrain:'EXTRA',block:'EXTRA'};
 assert.equal(sameMapSpecimenSource(e,decorated),true);
 assert.equal(mapSpecimenClaimKey(e),mapSpecimenClaimKey(decorated));
 const [next]=mapSpecimenRoutes(data,trophy,1,3,{excludeEvidence:excludeClaim(decorated)});
 assert.equal(next.evidence.month,4);
 assert.notEqual(mapSpecimenClaimKey(e),mapSpecimenClaimKey(next.evidence));
});
test('legacy fixed map still distinguishes actual terrain and block identities',()=>{
 const e={item:'I',terrain:'T',block:'B',deployment:'D',mission:'M',script:'S',month:3};
 assert.notEqual(mapSpecimenClaimKey(e),mapSpecimenClaimKey({...e,terrain:'T2'}));
 assert.notEqual(mapSpecimenClaimKey(e),mapSpecimenClaimKey({...e,block:'B2'}));
});

test('Demon Bait legacy map candidates preserve distinct script receipts',()=>{
 // Verified v.o2 Factions.rul 30054-30099; Planet.rul 11977-11984.
 // Conditional fixture, not proof of actual scheduling or battle recovery.
 const item='STR_DREAM_ECHO',deployment='STR_LOC_DEMON_BAIT_TRAP';
 const prerequisite='STR_MISSION_DEMON_BAIT',done='STR_DEMON_BAIT_TRAP_DONE';
 const p={deployment,mission:deployment,executionOdds:33,monthWeights:[{month:24,weight:25}],
  researchPositive:[prerequisite],researchNegative:[],itemPositive:[],itemNegative:[]};
 const source={placement:'randomOnBlock',terrain:'CATACOMBS_DESTRO',block:'CATACOMBS_02',
  draws:[{itemDraws:1,occurrences:2,poolLength:13}],
  missionPaths:[{...p,script:'demonBaiting'},{...p,script:'demonBaiting1'}]};
 const data=dataFor(item,source),routes=mapSpecimenRoutes(data,item,1,24);
 assert.equal(routes.length,2);
 const [a,b]=routes.map(r=>r.evidence);
 assert.notEqual(mapSpecimenClaimKey(a),mapSpecimenClaimKey(b));
 assert.equal(sameMapSpecimenSource(a,b),false);
 assert.equal(mapSpecimenRoutes(data,item,1,24,{excludeEvidence:excludeClaim(a)})[0].evidence.script,b.script);
 assert.equal(mapSpecimenRoutes(data,item,2,24).length,0);
 assert.equal(mapSpecimenRoutes(data,item,1,25).length,0);
 const w={...world,month:24,researched:new Set([prerequisite,done])};
 assert.equal(checkMapSpecimenAssumption(w,action(a),data).ok,true);
 assert.equal(checkMapSpecimenAssumption(w,action(b),data).ok,true);
 assert.equal(checkMapSpecimenAssumption({...w,researched:new Set([done])},action(b),data).ok,false);
 assert.equal(checkMapSpecimenAssumption(w,action({...a,oncePerCampaign:true}),data).ok,false);
});

// Exact raw index row from 270fd95e; original v.o2 source hashes in follow-up 4.
const prisonItem='STR_GDX_005';
const prisonData={"meta":{"mod":{"version":"v.o2"},"source":{"metadataSha256":"a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e"}},"itemSupply":{"STR_GDX_005":{"exists":true,"buyCost":0,"buyRequires":[],"buyRequirements":[],"buyRequiresBaseFunc":[],"buyRequiresCountry":null,"generalRequires":[],"manufacture":[],"randomManufacture":[],"researchGrants":[],"eventGrants":[],"mapLoot":{"sources":[{"terrain":"GDX_PRISON","mapScript":"GDX_PRISON","block":"ABASE_03","blockWidth":20,"blockLength":20,"blockSelection":"soleCandidateForAddBlock","selectors":[{"step":4,"type":"addBlock","groups":7,"size":2,"executions":1,"candidateCount":1,"soleCandidate":true}],"missionPaths":[{"deployment":"STR_LOC_GDX_PRISON","mission":"STR_LOC_GDX_PRISON","script":"gdxPrisonMission","executionOdds":100,"firstMonth":0,"lastMonth":null,"researchPositive":["STR_GDX_004"],"researchNegative":["STR_LOC_GDX_PRISON_DONE"],"itemPositive":[],"itemNegative":[],"monthWeights":[{"month":0,"weight":100}]}],"missionPathsTruncated":false,"evidence":"terrain/mapBlock and faction alienDeployment/missionScript","recovery":"requires actual generated mission and extracted loot","placement":"fixedOnBlock","count":1}],"sourceCount":1,"maxPerItem":10,"possiblyTruncated":false}}}};
const prisonWorld={month:30,researched:new Set(['STR_GDX_004']),disabled:new Set(),
 items:{},otherItems:{},pendingFree:null};
test('source-bound prison database remains recoverable at actual ALT4 month 30',()=>{
 const routes=mapSpecimenRoutes(prisonData,prisonItem,1,30);
 assert.equal(routes.length,1);
 assert.equal(routes[0].evidence.month,30);
 assert.equal(mapSpecimenRoutes(prisonData,prisonItem,1,0)[0].evidence.month,0);
 assert.equal(mapSpecimenRoutes(prisonData,prisonItem,1,200)[0].evidence.month,200);
 assert.equal(mapSpecimenRoutes(prisonData,prisonItem,2,30).length,0);
 assert.equal(mapSpecimenRoutes(prisonData,prisonItem,2,30,{allowPartial:true})[0].quantity,1);
});
test('prison recovery preserves research, completion, month and quantity gates',()=>{
 const [r]=mapSpecimenRoutes(prisonData,prisonItem,1,30),e=r.evidence;
 assert.equal(checkMapSpecimenAssumption(prisonWorld,action(e),prisonData).ok,true);
 assert.equal(checkMapSpecimenAssumption({...prisonWorld,researched:new Set()},action(e),prisonData).ok,false);
 assert.equal(checkMapSpecimenAssumption({...prisonWorld,disabled:new Set(['STR_GDX_004'])},action(e),prisonData).ok,false);
 assert.equal(checkMapSpecimenAssumption({...prisonWorld,researched:new Set(['STR_GDX_004','STR_LOC_GDX_PRISON_DONE'])},action(e),prisonData).ok,false);
 assert.equal(checkMapSpecimenAssumption(prisonWorld,action({...e,month:31}),prisonData).ok,false);
 assert.equal(checkMapSpecimenAssumption(prisonWorld,{...action(e),items:{[prisonItem]:2}},prisonData).ok,false);
 assert.equal(checkMapSpecimenAssumption(prisonWorld,action({...e,block:'ABASE_02'}),prisonData).ok,false);
});
test('prison receipt cannot be acquired again in a later month by the planner',()=>{
 const [r]=mapSpecimenRoutes(prisonData,prisonItem,1,30),e=r.evidence;
 assert.equal(mapSpecimenClaimKey(e),mapSpecimenClaimKey({...e,month:31}));
 assert.equal(mapSpecimenClaimKey(e),mapSpecimenClaimKey({...e,month:0}));
 assert.equal(mapSpecimenRoutes(prisonData,prisonItem,1,30,{excludeEvidence:excludeClaim(e)}).length,0);
 assert.equal(mapSpecimenRoutes(prisonData,prisonItem,1,31,{excludeEvidence:excludeClaim(e)}).length,0);
});
test('prison exception refuses changed source metadata, selector or weight table',()=>{
 const copy=()=>JSON.parse(JSON.stringify(prisonData));
 const a=copy();a.meta.source.metadataSha256='changed';
 const b=copy();b.itemSupply[prisonItem].mapLoot.sources[0].selectors[0].candidateCount=2;
 const c=copy();c.itemSupply[prisonItem].mapLoot.sources[0].missionPaths[0].monthWeights.push({month:12,weight:0});
 const d=copy();d.itemSupply[prisonItem].mapLoot.sources[0].missionPathsTruncated=true;
 const f=copy();f.itemSupply[prisonItem].mapLoot.sources[0].missionPaths[0].researchNegative=[];
 for(const x of [a,b,c,d,f])assert.equal(mapSpecimenRoutes(x,prisonItem,1,30).length,0);
});

test('bounded deployment receipt cannot smuggle unrelated funds or base functions',()=>{
 const [r]=mapSpecimenRoutes(towerData,trophy,1,3),e=r.evidence;
 assert.equal(checkMapSpecimenAssumption(world,action(e),towerData).ok,true);
 for(const payload of [{funds:1},{funds:1000000},{functions:['CULT']},{funds:1,functions:['CULT']}])
  assert.equal(checkMapSpecimenAssumption(world,{...action(e),...payload},towerData).ok,false);
});
test('fixed prison receipt cannot smuggle unrelated funds or base functions',()=>{
 const [r]=mapSpecimenRoutes(prisonData,prisonItem,1,30),e=r.evidence;
 assert.equal(checkMapSpecimenAssumption(prisonWorld,action(e),prisonData).ok,true);
 for(const payload of [{funds:1},{functions:['LIB']},{functions:'CULT'},{funds:'0'},{functions:{}}])
  assert.equal(checkMapSpecimenAssumption(prisonWorld,{...action(e),...payload},prisonData).ok,false);
 const {funds,functions,...onlyItem}=action(e);
 assert.equal(checkMapSpecimenAssumption(prisonWorld,onlyItem,prisonData).ok,true);
 assert.equal(checkMapSpecimenAssumption(prisonWorld,{...onlyItem,funds:null,functions:null},prisonData).ok,true);
});
test('conditional live capture also admits only the indexed item',()=>{
 const item='STR_DOCTOR_X',deployment='STR_LOC_GDX_DUEL',challenge='STR_GDX_010',done='STR_LOC_GDX_DUEL_DONE';
 const data=dataFor(item,{placement:'deploymentLiveCapture',deployment,deploymentRow:1,count:1,captureUnit:item,captureRank:20,oncePerCampaign:true,
 missionPaths:[{deployment,mission:deployment,script:'gdxDuelMission',race:'STR_RACE_QUEST',wave:1,executionOdds:70,
 firstMonth:0,lastMonth:-1,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:[challenge],researchNegative:[done]}]});
 const w={...world,researched:new Set([challenge])},e=mapSpecimenRoutes(data,item,1,3)[0].evidence;
 assert.equal(checkMapSpecimenAssumption(w,action(e),data).ok,true);
 assert.equal(checkMapSpecimenAssumption(w,{...action(e),funds:42},data).ok,false);
 assert.equal(checkMapSpecimenAssumption(w,{...action(e),functions:['CULT']},data).ok,false);
});
