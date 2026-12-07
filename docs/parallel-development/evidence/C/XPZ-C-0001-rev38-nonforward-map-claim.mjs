// XPZ-C-0001 rev38: actual non-forward origin witness API comparison.
// Synthetic source fixture copied in structure from A's accepted guard test; no game acquisition claim.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
const ref='1c81ceba9ffa68d7b9817526420e62490188fd66';
const base='file:///xpz-c-virtual-git/';
const verified=new Map();
const git=(...a)=>execFileSync('git',a,{maxBuffer:64*1024*1024});
const pins={'public/soldiers/modern/origin-witness.js':'ec0c405197f3ecdf476c0b046d04297541a4ef43','public/soldiers/modern/specimen-supply.js':'09d50354f298399314a1948975908f3ba3ba3820','public/research-v2/forward/forward-core.js':'229444f907104e9767b6c16a2f77a59d1f44e639'};
registerHooks({
 resolve(specifier,context,next){
  if(specifier.startsWith(base))return {url:specifier,shortCircuit:true};
  if(context.parentURL?.startsWith(base)&&specifier.startsWith('.')){
   const url=new URL(specifier,context.parentURL).href;
   assert(url.startsWith(base));return {url,shortCircuit:true};
  }
  return next(specifier,context);
 },
 load(url,context,next){
  if(!url.startsWith(base))return next(url,context);
  const path=decodeURIComponent(new URL(url).pathname.slice('/xpz-c-virtual-git/'.length));
  const blob=git('rev-parse',ref+':'+path).toString().trim();
  const bytes=git('cat-file','blob',blob);
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),blob);
  if(pins[path])assert.equal(blob,pins[path]);
  verified.set(path,blob);
  return {format:'module',source:bytes,shortCircuit:true};
 }
});
const {foundationWorld,applyOriginWitnessStep,replayOriginWitness}=await import(base+'public/soldiers/modern/origin-witness.js');
const {newForwardSession}=await import(base+'public/research-v2/forward/forward-core.js');
const {mapSpecimenClaimKey}=await import(base+'public/soldiers/modern/specimen-supply.js');
const path=(script='SCRIPT')=>({deployment:'MISSION',mission:'MISSION',script,race:'RACE',wave:1,executionOdds:100,firstMonth:0,lastMonth:null,monthWeights:[{month:0,weight:100},{month:1,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:[],researchNegative:[],itemPositive:[],itemNegative:[]});
const equip=(bounded=false)=>({placement:'deploymentItemSet',deployment:'MISSION',deploymentRow:1,count:1,itemLevels:[0,1,2,3,4],...(bounded?{oncePerCampaign:true}:{}),missionPaths:[path(),path('ALT')]});
const fixed={placement:'fixedOnBlock',terrain:'TERRAIN',block:'BLOCK',count:2,missionPaths:[path()]};
const data={meta:{source:{rules:{fixture:'test-only'}}},researchRules:{},transformations:[],profiles:[],itemSupply:{ITEM:{exists:true,mapLoot:{sources:[equip()]}},BOUNDED:{exists:true,mapLoot:{sources:[equip(true)]}},FIXED:{exists:true,mapLoot:{sources:[fixed]}}}};
const e=(item,extra={})=>({item,placement:'deploymentItemSet',deployment:'MISSION',deploymentRow:1,mission:'MISSION',script:'SCRIPT',race:'RACE',wave:1,month:0,...extra});
const claim=(ev,n=1)=>({type:'externalInputs',items:{[ev.item]:n},functions:[],funds:0,assumption:true,reason:'conditional indexed test receipt',mapLootEvidence:ev});
const a=claim(e('ITEM')),b=claim(e('BOUNDED',{oncePerCampaign:true})),f=claim({item:'FIXED',terrain:'TERRAIN',block:'BLOCK',deployment:'MISSION',mission:'MISSION',script:'SCRIPT',month:0},2);
const cases=[
 ['exact recurring duplicate',a,a,1],
 ['irrelevant deployment decoration',a,claim(e('ITEM',{terrain:'OTHER',block:'OTHER'})),1],
 ['bounded alternate script',b,claim(e('BOUNDED',{oncePerCampaign:true,script:'ALT'})),1],
 ['legacy fixed explicit placement',f,{...f,mapLootEvidence:{...f.mapLootEvidence,placement:'fixedOnBlock'}},2]
];
const findings=[];
for(const [label,first,second,qty] of cases){
 assert.equal(mapSpecimenClaimKey(first.mapLootEvidence),mapSpecimenClaimKey(second.mapLootEvidence));
 const item=first.mapLootEvidence.item,w=foundationWorld(),p=applyOriginWitnessStep(w,first,data);
 assert.equal(p.ok,true,p.reason);assert.equal(p.world.items[item],qty);assert.deepEqual(w.items,{});
 const q=applyOriginWitnessStep(p.world,second,data);assert.equal(q.ok,true,q.reason);assert.equal(q.world.items[item],qty*2);assert.equal(p.world.items[item],qty);
 const replay=replayOriginWitness([first,second],data);assert.equal(replay.ok,true,replay.reason);assert.equal(replay.world.items[item],qty*2);assert.equal(replay.trace.length,2);
 const session=newForwardSession(data);assert.equal(session.append(first).ok,true);const deny=session.append(second);assert.equal(deny.ok,false);assert.match(deny.reason,/이미 회수/);assert.equal(session.current().items[item],qty);assert.equal(session.actionCount(),1);
 findings.push({label,key:mapSpecimenClaimKey(first.mapLootEvidence),directSecondAccepted:q.ok,originReplayAccepted:replay.ok,originStock:replay.world.items[item],guardSecondAccepted:deny.ok,guardStock:session.current().items[item]});
}
// Distinct receipts must not be pruned; ordinary source failures must still fail.
const distinct=replayOriginWitness([a,b,f],data);assert.equal(distinct.ok,true,distinct.reason);assert.deepEqual(distinct.world.items,{ITEM:1,BOUNDED:1,FIXED:2});
const wrong=replayOriginWitness([claim(e('ITEM',{deploymentRow:2}))],data);assert.equal(wrong.ok,false);assert.equal(wrong.failedAt,0);
const originSingle=replayOriginWitness([a],data);assert.equal(originSingle.ok,true);assert.equal(originSingle.world.items.ITEM,1);
console.log(JSON.stringify({schema:'XPZ_C_REV38_NONFORWARD_MAP_CLAIM_V1',ref,pins,verifiedModules:Object.fromEntries(verified),findings,controls:{distinct:true,invalidSourceRejected:true,single:true},status:'confirmed-nonforward-gap',fullGameReplay:false,actualGameCertified:false,productionChanged:false}));
