// XPZ-C-0001 rev40 — isolated proposal for common map-receipt guard.
// Only the virtual origin-witness module is altered. No production files written.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
const ref='e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b';
const pathOrigin='public/soldiers/modern/origin-witness.js';
const pathForward='public/research-v2/forward/forward-core.js';
const pathSupply='public/soldiers/modern/specimen-supply.js';
const pins={[pathOrigin]:'ec0c405197f3ecdf476c0b046d04297541a4ef43',[pathForward]:'229444f907104e9767b6c16a2f77a59d1f44e639',[pathSupply]:'09d50354f298399314a1948975908f3ba3ba3820'};
const git=(...a)=>execFileSync('git',a,{maxBuffer:64*1024*1024});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const modules=new Map(),cache=new Map();
function bytes(p){if(!cache.has(p)){const h=git('rev-parse',ref+':'+p).toString().trim(),b=git('cat-file','blob',h);assert.equal(hash(b),h);if(pins[p])assert.equal(h,pins[p]);modules.set(p,h);cache.set(p,b);}return cache.get(p)}
function replaceOnce(s,from,to){assert.equal(s.split(from).length,2,'unique patch anchor '+from);return s.replace(from,to)}
const original=bytes(pathOrigin).toString('utf8');
let proposal=replaceOnce(original,'applySpecimenPurchase,checkMapSpecimenAssumption}', 'applySpecimenPurchase,checkMapSpecimenAssumption,mapSpecimenClaimKey}');
proposal=replaceOnce(proposal,"      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);", "      const hasMapClaim=Object.hasOwn(step,'mapLootEvidence');\n      if(hasMapClaim&&Object.hasOwn(step,'facilityEvidence'))throw Error('map/facility evidence mixed');\n      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);");
proposal=replaceOnce(proposal,'      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);', "      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);\n      const claimKey=hasMapClaim?mapSpecimenClaimKey(step.mapLootEvidence):null;\n      if(claimKey!==null&&world.mapClaimKeys?.includes(claimKey))throw Error('duplicate map claim: '+claimKey);");
proposal=replaceOnce(proposal,"      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};","      if(claimKey!==null)world.mapClaimKeys=[...(world.mapClaimKeys||[]),claimKey];\n      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};");
const proposedBytes=Buffer.from(proposal);
assert.notEqual(hash(proposedBytes),pins[pathOrigin]);
const root='file:///xpz-c-rev40/';
registerHooks({
 resolve(s,c,next){if(s.startsWith(root))return {url:s,shortCircuit:true};if(c.parentURL?.startsWith(root)&&s.startsWith('.')){const url=new URL(s,c.parentURL).href;assert(url.startsWith(root));return {url,shortCircuit:true}}return next(s,c)},
 load(url,c,next){if(!url.startsWith(root))return next(url,c);const [,mode,...parts]=decodeURIComponent(new URL(url).pathname.slice('/xpz-c-rev40'.length)).split('/');const p=parts.join('/');assert(['base','candidate'].includes(mode));return {format:'module',source:mode==='candidate'&&p===pathOrigin?proposedBytes:bytes(p),shortCircuit:true}}
});
const load=(mode,p)=>import(root+mode+'/'+p);
const base=await load('base',pathOrigin),candidate=await load('candidate',pathOrigin);
const bf=await load('base',pathForward),cf=await load('candidate',pathForward);
const {mapSpecimenClaimKey:key}=await load('candidate',pathSupply);
const path=(script='SCRIPT')=>({deployment:'MISSION',mission:'MISSION',script,race:'RACE',wave:1,executionOdds:100,firstMonth:0,lastMonth:null,monthWeights:[{month:0,weight:100},{month:1,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:[],researchNegative:[],itemPositive:[],itemNegative:[]});
const equip=(bounded=false)=>({placement:'deploymentItemSet',deployment:'MISSION',deploymentRow:1,count:1,itemLevels:[0,1,2,3,4],...(bounded?{oncePerCampaign:true}:{}),missionPaths:[path(),path('ALT')]});
const fixed={placement:'fixedOnBlock',terrain:'TERRAIN',block:'BLOCK',count:2,missionPaths:[path()]};
const {STAT_KEYS}=await load('candidate','public/soldiers/modern/eligibility.js');
const stats=Object.fromEntries(STAT_KEYS.map(k=>[k,30]));
const data={meta:{source:{rules:{fixture:'test-only'}}},researchRules:{},transformations:[],profiles:[{id:'direct:FIXTURE',soldierType:'FIXTURE',sourceType:'direct',currentStatsBeforeTraits:{min:stats},initialStatsBeforeTraits:{min:stats},requires:[],requiresBaseFunc:[],cost:0}],originRows:[{id:'direct:FIXTURE',kind:'SOURCE_SPAWN'}],itemSupply:{ITEM:{exists:true,mapLoot:{sources:[equip()]}},BOUNDED:{exists:true,mapLoot:{sources:[equip(true)]}},FIXED:{exists:true,mapLoot:{sources:[fixed]}},SHOP:{exists:true,buyCost:1}}};
const e=(item,extra={})=>({item,placement:'deploymentItemSet',deployment:'MISSION',deploymentRow:1,mission:'MISSION',script:'SCRIPT',race:'RACE',wave:1,month:0,...extra});
const claim=(ev,n=1)=>({type:'externalInputs',items:{[ev.item]:n},functions:[],funds:0,assumption:true,reason:'conditional indexed synthetic receipt',mapLootEvidence:ev});
const a=claim(e('ITEM')),b=claim(e('BOUNDED',{oncePerCampaign:true})),f=claim({item:'FIXED',terrain:'TERRAIN',block:'BLOCK',deployment:'MISSION',mission:'MISSION',script:'SCRIPT',month:0},2);
const month={type:'advanceMonth',month:1};
const recruit={type:'recruit',soldier:'origin',profile:'direct:FIXTURE',band:'min'};
const funds={type:'externalInputs',items:{},functions:[],funds:10,assumption:true,reason:'test allowance'};
const checks=[];
function pass(label,fn){fn();checks.push(label)}
function accepted(r){assert.equal(r.ok,true,r.reason);return r}
function rejected(r,pattern){assert.equal(r.ok,false);if(pattern)assert.match(r.reason,pattern);return r}
const withoutKeys=w=>{const {mapClaimKeys,...rest}=w;return rest};
for(const [label,x,y] of [['exact',a,a],['decoration',a,claim(e('ITEM',{terrain:'OTHER',block:'OTHER'}))],['bounded script',b,claim(e('BOUNDED',{oncePerCampaign:true,script:'ALT'}))],['legacy fixed',f,{...f,mapLootEvidence:{...f.mapLootEvidence,placement:'fixedOnBlock'}}]]){
 pass('common direct and route reject '+label,()=>{
  assert.equal(key(x.mapLootEvidence),key(y.mapLootEvidence));
  const old=accepted(base.replayOriginWitness([x,y],data));assert.equal(old.world.items[x.mapLootEvidence.item],x.items[x.mapLootEvidence.item]*2);
  const first=accepted(candidate.applyOriginWitnessStep(candidate.foundationWorld(),x,data)),before=structuredClone(first.world);
  const result=rejected(candidate.applyOriginWitnessStep(first.world,y,data),/duplicate map claim/);assert.equal(result.world,first.world);assert.deepEqual(first.world,before);
  const r=rejected(candidate.replayOriginWitness([x,y],data),/duplicate map claim/);assert.equal(r.failedAt,1);assert.equal(r.trace.length,1);assert.deepEqual(r.world,first.world);
 });
}
pass('distinct valid receipts preserve previous world except new metadata',()=>{const steps=[a,b,f],old=accepted(base.replayOriginWitness(steps,data)),next=accepted(candidate.replayOriginWitness(steps,data));assert.deepEqual(withoutKeys(next.world),old.world);assert.deepEqual(next.trace,old.trace);assert.deepEqual(next.world.mapClaimKeys,steps.map(s=>key(s.mapLootEvidence)))});
pass('failed source never reserves receipt',()=>{const w=candidate.foundationWorld();const bad=rejected(candidate.applyOriginWitnessStep(w,claim(e('ITEM',{deploymentRow:2})),data));assert.equal(bad.world,w);assert(!Object.hasOwn(w,'mapClaimKeys'));assert.equal(accepted(candidate.applyOriginWitnessStep(w,a,data)).world.items.ITEM,1)});
pass('mixed evidence rejected before facility bypass',()=>{const w=candidate.foundationWorld();const r=rejected(candidate.applyOriginWitnessStep(w,{...a,facilityEvidence:{}},data),/mixed/);assert.equal(r.world,w)});
pass('legitimate recurring next-month claim allowed',()=>{const next=claim(e('ITEM',{month:1}));assert.notEqual(key(a.mapLootEvidence),key(next.mapLootEvidence));const old=accepted(base.replayOriginWitness([a,month,next],data)),r=accepted(candidate.replayOriginWitness([a,month,next],data));assert.deepEqual(withoutKeys(r.world),old.world);assert.equal(r.world.items.ITEM,2);assert.equal(r.world.mapClaimKeys.length,2)});
pass('bounded claim rejected across month',()=>{const r=rejected(candidate.replayOriginWitness([b,month,claim(e('BOUNDED',{oncePerCampaign:true,month:1}))],data),/duplicate map claim/);assert.equal(r.failedAt,2);assert.equal(r.world.items.BOUNDED,1)});
pass('purchase clone preserves prior receipt keys',()=>{const w=accepted(candidate.replayOriginWitness([a,funds,{type:'purchaseSpecimen',item:'SHOP',count:1,assumeAvailability:true}],data)).world;assert.equal(w.items.SHOP,1);assert.equal(w.funds,9);assert.deepEqual(w.mapClaimKeys,[key(a.mapLootEvidence)]);rejected(candidate.applyOriginWitnessStep(w,a,data),/duplicate map claim/)});
pass('birth cache cold and warm reject same receipt',()=>{const cache=new Map(),route=[a,recruit,a];const cold=rejected(candidate.replayOriginWitness(route,data,{birthCache:cache}),/duplicate map claim/);assert.equal(cold.failedAt,2);assert.equal(cache.size,1);const snapshot=structuredClone([...cache.values()][0]);const warm=rejected(candidate.replayOriginWitness(route,data,{birthCache:cache}),/duplicate map claim/);assert.deepEqual(warm,cold);assert.deepEqual([...cache.values()][0],snapshot)});
pass('birth cache sibling isolation and independent valid receipt',()=>{const cache=new Map(),prefix=[a,recruit];const first=accepted(candidate.replayOriginWitness([...prefix,b],data,{birthCache:cache}));const sibling=accepted(candidate.replayOriginWitness([...prefix,f],data,{birthCache:cache}));const uncached=accepted(candidate.replayOriginWitness([...prefix,f],data));assert.deepEqual(sibling,uncached);assert.deepEqual(first.world.mapClaimKeys,[key(a.mapLootEvidence),key(b.mapLootEvidence)]);assert.deepEqual([...cache.values()][0].world.mapClaimKeys,[key(a.mapLootEvidence)]);assert.equal(sibling.world.items.BOUNDED,undefined)});
pass('forward rollback and restore preserve actual route semantics',()=>{const s=cf.newForwardSession(data,{contextual:true}),old=bf.newForwardSession(data,{contextual:true});for(const x of [a,recruit,b]){accepted(s.append(x));accepted(old.append(x))}assert.deepEqual(s.exportRoute(),old.exportRoute());assert.deepEqual(withoutKeys(s.current()),old.current());const restored=cf.restoreForwardSession(data,s.exportRoute());assert.deepEqual(restored.current(),s.current());assert.deepEqual(restored.exportRoute(),s.exportRoute());rejected(restored.append(b));restored.undo();accepted(restored.append(b));assert.deepEqual(restored.current(),s.current());restored.undo();restored.undo();rejected(restored.append(a));restored.undo();accepted(restored.append(a));assert.deepEqual(restored.current().mapClaimKeys,[key(a.mapLootEvidence)])});
pass('no-map route schema unchanged',()=>{const steps=[funds,recruit,month];assert.deepEqual(accepted(candidate.replayOriginWitness(steps,data)),accepted(base.replayOriginWitness(steps,data)))});
console.log(JSON.stringify({schema:'XPZ_C_REV40_COMMON_MAP_CLAIM_PROPOSAL_V1',ref,pins,proposalBlob:hash(proposedBytes),proposalSha256:createHash('sha256').update(proposedBytes).digest('hex'),verifiedModules:Object.fromEntries(modules),passed:checks.length,checks,worldSchemaChange:'mapClaimKeys array added on first accepted receipt',fullCanonicalReplay:false,actualGameCertified:false,productionChanged:false}));
