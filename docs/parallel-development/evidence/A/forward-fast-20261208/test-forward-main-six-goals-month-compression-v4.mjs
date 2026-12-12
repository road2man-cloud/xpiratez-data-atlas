import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
import {addZanSource,applyZanStep,patchZanCore,buildStep,bountyStep,materials} from './zan01-campaign-v1.mjs';
import {addBlackSun,blackSunStep,applyBlackSun} from './black-sun-recovery-v1.mjs';
import {addNightmare,nightmareBuild,nightmareBounty,applyNightmare} from './mars-nightmare-v1.mjs';
globalThis.__xpzNightmareBuild=nightmareBuild;globalThis.__xpzNightmareBounty=nightmareBounty;globalThis.__xpzNightmareApply=applyNightmare;
import {addMarsPurchase} from './mars-purchase-projection-v1.mjs';
import {addThule,thuleStep,applyThule} from './thule-boss-recovery-v1.mjs';
globalThis.__xpzThuleApply=applyThule;globalThis.__xpzThuleStep=thuleStep;
globalThis.__xpzBlackSunApply=applyBlackSun;globalThis.__xpzBlackSunStep=blackSunStep;
globalThis.__xpzZanApply=applyZanStep;globalThis.__xpzZanPatch=function(b){let s=String(b);const a="'missionRecovery','prissBounty'",d="const before=current(),result=step.type==='gnomeKnightCorpse'?";assert.equal(s.split(a).length,2);assert.equal(s.split(d).length,2);return s.replace(a,a+",'zanCapsuleBuild','zan01Bounty','blackSunRecovery','thuleBossRecovery','nightmareBuild','nightmareBounty'").replace(d,"const before=current(),result=['nightmareBuild','nightmareBounty'].includes(step.type)?globalThis.__xpzNightmareApply(before,step,data,applyOriginWitnessStep):step.type==='thuleBossRecovery'?globalThis.__xpzThuleApply(before,step,data,applyOriginWitnessStep):step.type==='blackSunRecovery'?globalThis.__xpzBlackSunApply(before,step,data,applyOriginWitnessStep):['zanCapsuleBuild','zan01Bounty'].includes(step.type)?globalThis.__xpzZanApply(before,step,data,applyOriginWitnessStep):step.type==='gnomeKnightCorpse'?");};globalThis.__xpzZanAdd=d=>addNightmare(addMarsPurchase(addThule(addBlackSun(addZanSource(d)))));globalThis.__xpzZanBuild=buildStep;globalThis.__xpzZanBounty=bountyStep;globalThis.__xpzZanMaterials=materials;
import {fairRecovery} from './forward-fair-recovery.mjs';
globalThis.__xpzPareto=fairRecovery;
const prior=new URL('test-forward-main-knight-gnome-v1.mjs',import.meta.url);
for(const n of ['forward-main-six-goals-month-compression-v4-pending.json','forward-main-six-goals-month-compression-v4-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-month-compression-v3-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'b1dd040627d393c619d640e34bfe7e97170145eda2310b662490403bf91122d4');assert(prevGnome.independentReplay);assert.equal(prevGnome.summary.month,56);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
const month57Part='STR_PLASMA_SPITTER_PARTS',month57Craft='STR_VESSEL_MARSEC_GUNSHIP',month57Mission='STR_MISSION_MARSEC_PATROL_2',month57Script='marsecPatrol1a';
const month57AuditBytes=local('plasma-craft-source-audit-result.json');
assert.equal(sha(month57AuditBytes),'73c80110c62a53c4acf9a64a381a7008ec8ef3e66e5f55294f536413ccb57202');
const month57Audit=JSON.parse(month57AuditBytes);
const month57Path=month57Audit.paths.find(x=>x.craft===month57Craft&&x.mission===month57Mission&&x.script===month57Script);
const month57Raw=topBlocks(fl,'type',month57Script)[0].lines.filter(x=>x.trim()&&!x.trim().startsWith('#'));
assert.deepEqual(month57Raw,month57Path.rawScript);
assert.equal(month57Path.weightAt57,100);
const month57Boundary=month57Raw.indexOf('      52:');
assert(month57Boundary>=0);
assert.deepEqual(month57Raw.slice(month57Boundary,month57Boundary+3),['      52:','        STR_MISSION_MARSEC_PATROL_2: 100','    regionWeights:']);
assert(month57Raw.includes('    firstMonth: 28')&&month57Raw.includes('      STR_GUILD_ANGRY: true')&&month57Raw.includes('    executionOdds: 40'));
const month57Supply=pSpawn.itemSupply[month57Part],month57Map=month57Supply.mapLoot;
let month57Patched=0;
const month57Rows=month57Map.sources.map(row=>{
 if(row.placement!=='fixedOnBlock'||row.terrain!=='VES_MAR_02'||row.block!=='VES_MAR_02'||row.count!==4)return row;
 const paths=row.missionPaths.map(path=>{
  if(path.deployment!==month57Craft||path.mission!==month57Mission||path.script!==month57Script)return path;
  assert.deepEqual(path.monthWeights,[{month:58,weight:100},{month:59,weight:100}]);
  assert.equal(path.firstMonth,28);assert.equal(path.lastMonth,-1);assert.equal(path.executionOdds,40);
  assert.deepEqual(path.researchPositive,['STR_GUILD_ANGRY']);assert.deepEqual(path.researchNegative,[]);
  assert.deepEqual(path.itemPositive,[]);assert.deepEqual(path.itemNegative,[]);
  month57Patched++;return {...path,monthWeights:[52,53,54,55,56,57].map(month=>({month,weight:100})).concat(path.monthWeights)};
 });return {...row,missionPaths:paths};
});
assert.equal(month57Patched,1);
pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[month57Part]:{...month57Supply,mapLoot:{...month57Map,sources:month57Rows}}}};
const month57SourceProof={auditSha:sha(month57AuditBytes),rawScript:month57Raw,rawWeightBoundary:52,oldMonths:[58,59],newMonths:[52,53,54,55,56,57,58,59],executionOdds:40,requiredResearch:['STR_GUILD_ANGRY'],policy:'Index raw positive weight interval 52-59 only for this bounded trial. No additional recovery action, gate bypass or game occurrence certification.'};
const tec56='STR_TEC_006',lair56='STR_LOC_SMUGGLER_LAIR',script56='technocracySmugglerLair',region56='REGION_SMUGGLER_LAIR';
const raw56=topBlocks(fl,'type',script56)[0],mission56=topBlocks(fl,'type',lair56).find(b=>b.lines.includes('    raceWeights:')),dep56=topBlocks(fl,'type',lair56).find(b=>b.lines.includes('    data:')),rg56=topBlocks(pl,'type',region56)[0];
assert.deepEqual(raw56.lines.filter(x=>x.trim()&&!x.trim().startsWith('#')),['  - type: technocracySmugglerLair','    missionWeights:','      0:','        STR_LOC_SMUGGLER_LAIR: 100','    regionWeights:','      0:','        REGION_SMUGGLER_LAIR: 100','    researchTriggers:','      STR_TEC_005: true','      STR_SMUGGLER_NEGOTIATOR: false','    useTable: false','    executionOdds: 50','    startDelay: 1000','    randomDelay: 40000']);
assert(mission56.lines.includes('          STR_SMUGGLER: 100')&&mission56.lines.includes('    waves: *dummyWave')&&rg56.lines.includes('    missionZones:'));
assert(dep56.lines.includes('    script: SEWERS_SMUGGLERS')&&dep56.lines.includes('      - SEWERS'));
const sewer56=topBlocks(pl,'name','SEWERS')[0],map56=topBlocks(ml,'type','SEWERS_SMUGGLERS')[0],bi56=sewer56.lines.indexOf('      - name: CYBERWEBDIO_00'),si56=map56.lines.indexOf('      groups: 8');
const block56=sewer56.lines.slice(bi56,bi56+7),selector56=map56.lines.slice(si56-2,si56+1);
assert.deepEqual(block56,['      - name: CYBERWEBDIO_00','        width: 20','        length: 20','        groups: 8','        items:','          STR_TEC_006:','            - [4, 15, 2]']);
assert.deepEqual(selector56,['    - type: addBlock','      size: 2','      groups: 8']);
assert(!topBlocks(rr,'type',tec56)[0].lines.some(x=>/recover: false|recoverable: false/.test(x)));
assert(rawBlock('STR_HUMAN_CLERK_CORRUPT').lines.includes('    lookup: STR_TEC_005'));
const tec56Supply=pSpawn.itemSupply[tec56],tec56Map=tec56Supply.mapLoot;let tec56Patched=0;
const tec56Rows=tec56Map.sources.map(row=>{
 if(row.placement!=='fixedOnBlock'||row.terrain!=='SEWERS'||row.block!=='CYBERWEBDIO_00'||row.count!==1)return row;
 return {...row,missionPaths:row.missionPaths.map(path=>{
  if(path.deployment!==lair56||path.mission!==lair56||path.script!==script56)return path;
  assert.deepEqual(path.monthWeights,[57,58,59,60,61,62,63,64,65].map(month=>({month,weight:100})));
  assert.equal(path.firstMonth,0);assert.equal(path.lastMonth,-1);assert.equal(path.executionOdds,50);
  assert.deepEqual(path.researchPositive,['STR_TEC_005']);assert.deepEqual(path.researchNegative,['STR_SMUGGLER_NEGOTIATOR']);
  assert.deepEqual(path.itemPositive,[]);assert.deepEqual(path.itemNegative,[]);
  tec56Patched++;return {...path,monthWeights:[52,53,54,55,56].map(month=>({month,weight:100})).concat(path.monthWeights)};
 })};
});
assert.equal(tec56Patched,1);
pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[tec56]:{...tec56Supply,mapLoot:{...tec56Map,sources:tec56Rows}}}};
const tec56Proof={script:raw56,mission:mission56,region:rg56,deploymentLine:dep56.line,block:block56,selector:selector56,oldMonths:[57,58,59,60,61,62,63,64,65],newMonths:[52,53,54,55,56,57,58,59,60,61,62,63,64,65],policy:'Explicit months52-56, same source and gate, conditional successful recovery'};
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3466);assert.equal(q.current().researched.size,2493);assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);");
edit("globalThis.__xpzGnomePatch(globalThis.__xpzA70CorePatch(local('forward-core-v5.js')))","globalThis.__xpzZanPatch(globalThis.__xpzGnomePatch(globalThis.__xpzA70CorePatch(local('forward-core-v5.js'))))");
const start=t.indexOf("freshProof.knightGnome=pSpawn.gnomeKnightProof;"),end=t.indexOf("console.log('GDX FINAL ",start);assert(start>0&&end>start);
t=t.slice(0,start)+`
freshProof.knightGnome=pSpawn.gnomeKnightProof;
const k50='STR_DOCTOR_X_KNIGHT_50',k60='STR_DOCTOR_X_KNIGHT_60',ka='STR_ARMOR_DOCTOR_X_KNIGHT',urn='STR_JADE_URN',ess='STR_VAMPIRE_ESSENCE',box='STR_LOOTBOX_ARCANE',corp='STR_CORPSE_DOCTOR_X_KNIGHT_GEO';
freshProof.zan01=pSpawn.zan01Proof;
freshProof.blackSun=pSpawn.blackSunProof;
freshProof.thule=pSpawn.thuleProof;
const targets=['STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const base=q.current(), protectedAll=[...base.researched].filter(id=>active(base,id));
const original=q.exportRoute().steps;
const proof={attempts:[],accepted:[],originalActions:original.length};
let steps=original;
proof.policy='Bounded caps52-55 using source-proven TEC006 and Marsec month indices. Reject receipt collisions before replay, then preserve all non-wait steps, source indices and complete world except month and proven dated keys. No actual scheduler certification.';
proof.source={marsec:month57SourceProof,tec006:tec56Proof};
const key=e=>JSON.stringify([e.item,e.terrain,e.block,e.deployment,e.mission,e.script,e.oncePerCampaign===true?null:e.month]);
proof.candidates=[52,53,54,55].map(month=>({month}));
for(const {month:cap} of proof.candidates){
 const cut=original.findIndex((st,i)=>i>=a.route.steps.length&&st.type==='advanceMonth'&&st.month>cap);
 assert(cut>=0);
 const projected=new Map(),collisions=[];
 for(let j=0;j<original.length;j++){
  const e=original[j].mapLootEvidence;if(!e||e.oncePerCampaign===true)continue;
  const k=key(e.month>cap?{...e,month:cap}:e);
  if(projected.has(k))collisions.push({key:k,indices:[projected.get(k),j]});
  else projected.set(k,j);
 }
 if(collisions.length){proof.attempts.push({month:cap,stage:'receipt-collision-preflight',collisions});continue;}
 const map=new Map(),removed=[],dateChanges=[],changes=new Map();
 try{
 const trial=engine.restoreForwardSession(pSpawn,{...a.route,steps:original.slice(0,cut)});
 for(let j=0;j<cut;j++)map.set(j,j);
 for(let j=cut;j<original.length;j++){
  const st=original[j];let next={...st};
  if(st.type==='advanceMonth'&&st.month>cap){removed.push(j);continue;}
  if(Number.isSafeInteger(st.month)&&st.month>cap){next.month=cap;dateChanges.push({index:j,type:st.type,from:st.month,to:cap});}
  for(const field of ['mapLootEvidence','facilityEvidence']){
   const e=st[field];if(e&&Number.isSafeInteger(e.month)&&e.month>cap){
    next[field]={...e,month:cap};dateChanges.push({index:j,field,from:e.month,to:cap});
    if(field==='mapLootEvidence'&&key(e)!==key(next[field]))changes.set(key(e),key(next[field]));
   }
  }
  if(st.type==='collectItemReward'){
   assert(map.has(st.sourceIndex),'receipt refers to removed step');
   next.sourceIndex=map.get(st.sourceIndex);
  }
  map.set(j,trial.actionCount());
  const out=trial.append(next);if(!out.ok)throw Error('original index '+j+' '+st.type+': '+out.reason);
 }
 const after=trial.current();
 assert.equal(after.month,cap);assert(removed.length>0);assert.equal(trial.actionCount(),original.length-removed.length);
 assert.equal(after.funds,base.funds);
 assert.equal(digest(after.items),digest(base.items));
 assert.equal(digest(after.generatedEvents),digest(base.generatedEvents));
 assert(protectedAll.every(id=>active(after,id)));
 const expectedKeys=base.mapClaimKeys.map(k=>changes.get(k)??k);
 assert.equal(new Set(expectedKeys).size,new Set(base.mapClaimKeys).size,'map claim collision');
 assert.equal(digest(after.mapClaimKeys),digest(expectedKeys));
 assert.equal(digest({...after,month:base.month,mapClaimKeys:base.mapClaimKeys}),digest(base),'unintended world difference');
 q=trial;steps=trial.exportRoute().steps;proof.accepted.push({month:cap,removed,dateChanges,mapKeyChanges:[...changes]});break;
 }catch(e){proof.attempts.push({month:cap,stage:'replay',removed,dateChanges,rejected:String(e).slice(0,700)});}
}
proof.monthsSaved=base.month-q.current().month;
proof.saved=q.current().funds-base.funds;
const priorRemap=new Map(prevGnome.freshProof.pareto.compression.cumulativeMapKeyChanges);
const currentRemap=new Map(proof.accepted.flatMap(x=>x.mapKeyChanges));
const cumulativeRemap=new Map(currentRemap);
for(const [oldKey,intermediate] of priorRemap)cumulativeRemap.set(oldKey,currentRemap.get(intermediate)??intermediate);
globalThis.__xpzMonth57MapRemap=cumulativeRemap;
proof.cumulativeMapKeyChanges=[...cumulativeRemap];
console.log('MULTICAP V4 CANDIDATE '+JSON.stringify({accepted:proof.accepted,attempts:proof.attempts}));
const recovery={added:[],trials:proof.accepted.length+proof.attempts.length,stopReason:'source-index-multicap-compression-v4',suffix:[],rounds:[],compression:{...proof,finalActions:steps.length}};
assert(protectedAll.every(id=>active(q.current(),id)));
freshProof.pareto={...recovery,rounds:recovery.rounds.map(r=>({round:r.round,chosen:r.chosen}))};
console.log('PARETO '+JSON.stringify({added:recovery.added,trials:recovery.trials,stopReason:recovery.stopReason,suffix:recovery.suffix}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3466,priorResearch:2493');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3466)');
// A date-bound receipt may change its month only via the candidate's proven bijective remap.
edit('initial.mapClaimKeys.every(k=>w.mapClaimKeys.includes(k))','initial.mapClaimKeys.every(k=>w.mapClaimKeys.includes(globalThis.__xpzMonth57MapRemap?.get(k)??k))');
edit('assert(latestWorld.mapClaimKeys.every(k=>q.current().mapClaimKeys.includes(k)));','const admittedMonth57Keys=globalThis.__xpzMonth57MapRemap;assert(admittedMonth57Keys instanceof Map);assert(latestWorld.mapClaimKeys.every(k=>q.current().mapClaimKeys.includes(admittedMonth57Keys.get(k)??k)));');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-month-compression-v4-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-month-compression-v4-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_MONTH_COMPRESSION_V4');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
