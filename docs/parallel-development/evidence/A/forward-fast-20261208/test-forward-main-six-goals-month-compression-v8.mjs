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
for(const n of ['forward-main-six-goals-month-compression-v8-pending.json','forward-main-six-goals-month-compression-v8-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-month-compression-v7-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'f77ab7016140f61b816c4dffd46e0a42f48db8fc6864010b18b59a09e4d119d1');assert(prevGnome.independentReplay);assert.equal(prevGnome.summary.month,48);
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
const month46Boundary=month57Raw.indexOf('      46:');assert.deepEqual(month57Raw.slice(month46Boundary,month46Boundary+4),['      46:','        STR_MISSION_MARSEC_PATROL: 25','        STR_MISSION_MARSEC_PATROL_2: 75','      52:']);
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
  month57Patched++;return {...path,monthWeights:[47,48,49,50,51].map(month=>({month,weight:75})).concat([52,53,54,55,56,57].map(month=>({month,weight:100})),path.monthWeights)};
 });return {...row,missionPaths:paths};
});
assert.equal(month57Patched,1);
pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[month57Part]:{...month57Supply,mapLoot:{...month57Map,sources:month57Rows}}}};
const month57SourceProof={auditSha:sha(month57AuditBytes),rawScript:month57Raw,rawWeightBoundary:52,oldMonths:[58,59],newMonths:[47,48,49,50,51,52,53,54,55,56,57,58,59],weightAt47to51:75,executionOdds:40,requiredResearch:['STR_GUILD_ANGRY'],policy:'Index 47-51 at weight75 and preserve 52-59 at weight100 for this bounded trial. No additional recovery action, gate bypass or game occurrence certification.'};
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
  tec56Patched++;return {...path,monthWeights:[47,48,49,50,51,52,53,54,55,56].map(month=>({month,weight:100})).concat(path.monthWeights)};
 })};
});
assert.equal(tec56Patched,1);
pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[tec56]:{...tec56Supply,mapLoot:{...tec56Map,sources:tec56Rows}}}};
const tec56Proof={script:raw56,mission:mission56,region:rg56,deploymentLine:dep56.line,block:block56,selector:selector56,oldMonths:[57,58,59,60,61,62,63,64,65],newMonths:[47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65],policy:'Explicit months47-56, same source and gate, conditional successful recovery'};
const book5Id='STR_LIBER_OCCULTIS',book5Script='emansionRobbery',book5Dep='STR_LOC_EMANSION',book5Gate='STR_MISSION_PIR_EMANSION';
const book5Prior=prevGnome.freshProof.bookExtension;
const book5Raw=topBlocks(fl,'type',book5Script)[0],book5Deployment=topBlocks(fl,'type',book5Dep).find(b=>b.lines.includes('    data:')),book5Map=topBlocks(ml,'type','EMANSION')[0],book5Terrain=topBlocks(pl,'name','EMANSION')[0];
assert.deepEqual(book5Raw,book5Prior.raw);
assert.deepEqual(book5Raw.lines.filter(x=>x.trim()&&!x.trim().startsWith('#')),['  - type: emansionRobbery','    missionWeights:','      0:','        STR_LOC_EMANSION: 100','    regionWeights:','      0:','        REGION_LOC_EMANSION: 100','    researchTriggers:','      STR_MISSION_PIR_EMANSION: true','    useTable: false','    executionOdds: 13','    startDelay: 1000','    randomDelay: 40000']);
assert(book5Deployment.lines.includes('      - EMANSION'));assert.deepEqual(book5Map,book5Prior.selector);
const book5Bi=book5Terrain.lines.indexOf('      - name: EMANS06'),book5End=book5Terrain.lines.findIndex((x,i)=>i>book5Bi&&x.startsWith('      - name: '));
assert(book5Bi>=0&&book5End>book5Bi);assert.deepEqual(book5Terrain.lines.slice(book5Bi,book5End),book5Prior.block);
assert(book5Prior.block.includes('        groups: 7'));const book5At=book5Prior.block.indexOf('          STR_LIBER_OCCULTIS:');
assert(book5At>0&&book5Prior.block[book5At+1]==='            - [3, 2, 7]'&&!book5Prior.block[book5At+2].startsWith('            - ['));
assert(!topBlocks(rr,'type',book5Id)[0].lines.some(x=>x.includes('recover: false')||x.includes('recoverable: false')));
const book5Supply=pSpawn.itemSupply[book5Id],book5Loot=book5Supply.mapLoot;let book5Patched=0;
const book5Rows=book5Loot.sources.map(row=>{
 if(digest(row)!==digest(book5Prior.source))return row;
 assert.equal(row.count,1);assert.equal(row.placement,'fixedOnBlock');
 const p=row.missionPaths[0];assert.equal(row.missionPaths.length,1);
 assert.equal(p.script,book5Script);assert.equal(p.deployment,book5Dep);assert.equal(p.firstMonth,0);assert.equal(p.lastMonth,-1);assert.equal(p.executionOdds,13);assert.deepEqual(p.researchPositive,[book5Gate]);assert.deepEqual(p.researchNegative,[]);assert.deepEqual(p.itemPositive,[]);assert.deepEqual(p.itemNegative,[]);
 book5Patched++;return {...row,missionPaths:[{...p,monthWeights:[42,45,46,47,48,49,50,51].map(month=>({month,weight:100})).concat(p.monthWeights)}]};
});
assert.equal(book5Patched,1);
pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[book5Id]:{...book5Supply,mapLoot:{...book5Loot,sources:book5Rows}}}};
const book5Proof={raw:book5Raw,selector:book5Map,block:book5Prior.block,oldMonths:[52,53,54,55,56],newMonths:[42,45,46,47,48,49,50,51,52,53,54,55,56],executionOdds:13,policy:'Same conditional recoveries on distinct unused earlier months, not extra draws or duplicate receipts. No guarantee of mission generation or map selection.'};
const demon7Bytes=local('forward-main-demon-altar-result.json'),demon7=JSON.parse(demon7Bytes);
assert.equal(sha(demon7Bytes),'162c4d9e5de427d37fb1ac2ed10a227d3f6fd63d2b447ee1a81cdc7355866fd8');assert(demon7.independentReplay);
const demon7Specs=[['STR_ANG_001','HarassmentDemons','STR_MISSION_HARASSMENT_DEMONS','STR_VESSEL_BOGEYMAN_FLOCK',25,8,[],['STR_ANG_012'],demon7.newProof.harassment.script],['STR_MAIDEN_VICTIM','DemonicSacrifice','STR_LOC_DEMON_SACRIFICE','STR_LOC_DEMON_SACRIFICE',32,0,['STR_ANG_002'],[],demon7.newProof.altar.script]];
const demon7Proof=[];
for(const [id,script,mission,deployment,odds,first,pos,neg,savedRaw] of demon7Specs){
 const raw=topBlocks(fl,'type',script)[0];assert.deepEqual(raw,savedRaw);
 assert.deepEqual(raw.lines.slice(1,4),['    missionWeights:','      0:','        '+mission+': 100']);
 assert(raw.lines.includes('    executionOdds: '+odds));
 assert.deepEqual(raw.lines.filter(x=>/^      STR_.*: (true|false)$/.test(x)),[...pos.map(x=>'      '+x+': true'),...neg.map(x=>'      '+x+': false')]);
 assert(!raw.lines.some(x=>x.startsWith('    lastMonth:')||x.startsWith('    maxRuns:')||x.startsWith('    itemTriggers:')));
 assert.deepEqual(raw.lines.filter(x=>x.startsWith('    firstMonth:')),first?['    firstMonth: '+first]:[]);
 const src=demon7.sources.find(x=>x[0]===id)[1],supply=pSpawn.itemSupply[id],loot=supply.mapLoot;let patched=0;
 const rows=loot.sources.map(row=>{
  if(digest(row)!==digest(src))return row;
  const p=row.missionPaths[0];assert.equal(row.count,1);assert.equal(p.mission,mission);assert.equal(p.deployment,deployment);assert.equal(p.script,script);assert.equal(p.executionOdds,odds);assert.equal(p.firstMonth,first);assert.equal(p.lastMonth,-1);assert.deepEqual(p.researchPositive,pos);assert.deepEqual(p.researchNegative,neg);assert.deepEqual(p.itemPositive,[]);assert.deepEqual(p.itemNegative,[]);
  assert.deepEqual(p.monthWeights,Array.from({length:10},(_,i)=>({month:51+i,weight:100})));
  patched++;return {...row,missionPaths:[{...p,monthWeights:[47,48,49,50].map(month=>({month,weight:100})).concat(p.monthWeights)}]};
 });assert.equal(patched,1);
 pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[id]:{...supply,mapLoot:{...loot,sources:rows}}}};
 demon7Proof.push({id,raw,source:src,addedMonths:[47,48,49,50],odds});
}
const guardian7=prevGnome.freshProof.guardianSource;
assert.deepEqual(topBlocks(fl,'type','ZombiePyramids')[0],prevGnome.freshProof.guardianProof.script);
assert.deepEqual(guardian7.missionPaths[0].monthWeights,[{month:0,weight:100}]);assert.equal(guardian7.missionPaths[0].executionOdds,36);
const castle8Bytes=local('forward-main-high-castle-result.json');
assert.equal(sha(castle8Bytes),'48d5a21b22f9e46df937d2a50ba879bec76ad6c9d3988406a5040c818e584a49');
const castle8=JSON.parse(castle8Bytes).highProof;
const castle8Raw=topBlocks(fl,'type','manFromHighCastle')[0];
assert.deepEqual(castle8Raw,castle8.script);
assert(castle8Raw.lines.includes('    executionOdds: 18')&&castle8Raw.lines.includes('      STR_BOUNTY_HUNTING_A_PASS: true'));
assert(!castle8Raw.lines.some(x=>/^    (firstMonth|lastMonth|maxRuns|itemTriggers):/.test(x)));
const castle8Mission=topBlocks(fl,'type','STR_LOC_HIGH_CASTLE').find(b=>b.lines.includes('    raceWeights:'));
assert.deepEqual(castle8Mission,castle8.mission);
const castle8Terrain=topBlocks(pl,'name','WHITE_CASTLE')[0],castle8Bi=castle8Terrain.lines.indexOf('      - name: WHITECASTLE_04');
assert(castle8Bi>=0);assert.deepEqual(castle8Terrain.lines.slice(castle8Bi,castle8Bi+castle8.urnBlock.length),castle8.urnBlock);
const castle8Urn='STR_JADE_URN',castle8Supply=pSpawn.itemSupply[castle8Urn],castle8Loot=castle8Supply.mapLoot;
let castle8Patched=0;
const castle8Rows=castle8Loot.sources.map(row=>{
 if(digest(row)!==digest(castle8.urnSource2))return row;
 assert.equal(row.count,14);assert.equal(row.missionPaths.length,1);const p=row.missionPaths[0];
 assert.equal(p.firstMonth,0);assert.equal(p.lastMonth,-1);assert.equal(p.executionOdds,18);assert.deepEqual(p.researchPositive,['STR_BOUNTY_HUNTING_A_PASS']);
 assert.deepEqual(p.monthWeights,[{month:48,weight:100}]);castle8Patched++;
 return {...row,missionPaths:[{...p,monthWeights:[{month:47,weight:100},...p.monthWeights]}]};
});
assert.equal(castle8Patched,1);
pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[castle8Urn]:{...castle8Supply,mapLoot:{...castle8Loot,sources:castle8Rows}}}};
const gdx8Raw=topBlocks(eventLines,'type','STR_GDX_150')[0];assert(gdx8Raw);
const castle8Proof={raw:castle8Raw,mission:castle8Mission,urnBlock:castle8.urnBlock,oldMonths:[48],newMonths:[47,48],capture:castle8.capture2,gdx150:gdx8Raw,policy:'Separate conditional high castle missions: capture at month46 after A_PASS research, urn at month47; no extra draws.'};
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3458);assert.equal(q.current().researched.size,2493);assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);");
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
proof.policy='Try cap47: move month48 book to unused month42, move high castle capture to month46 after A_PASS and keep urn in distinct month47. Preserve all other non-wait actions and conditional mission count; exact final world except calendar and verified receipt keys/order. Cap46 deferred because A_PASS is acquired in month46.';
proof.source={marsec:month57SourceProof,tec006:tec56Proof,books:book5Proof,demon:demon7Proof,guardian:guardian7,castle:castle8Proof};
const key=e=>JSON.stringify([e.item,e.terrain,e.block,e.deployment,e.mission,e.script,e.oncePerCampaign===true?null:e.month]);
proof.candidates=[];
for(const cap of [47]){
const bookIndices=Array.from({length:48-cap},(_,i)=>cap+1+i).map(month=>{const matches=original.map((st,i)=>({st,i})).filter(x=>x.st.mapLootEvidence?.item===book5Id&&x.st.mapLootEvidence?.block==='EMANS06'&&x.st.mapLootEvidence?.script===book5Script&&x.st.mapLootEvidence?.month===month);assert.equal(matches.length,1);return matches[0].i;});
const targetMonths=[42];
const insertions=new Map();
const moves=new Map();
for(let i=0;i<bookIndices.length;i++){
 const old=bookIndices[i],month=targetMonths[i],anchor=original.findIndex((st,j)=>j>=a.route.steps.length&&st.type==='advanceMonth'&&st.month===month+1);
 assert(anchor>=0&&anchor<old);
 const st=original[old],e=st.mapLootEvidence;
 assert.equal(st.items[book5Id],1);
 assert(!original.some(x=>x.mapLootEvidence&&key(x.mapLootEvidence)===key({...e,month})));
 insertions.set(anchor,{old,month});moves.set(old,month);
}
const captureIndex=original.findIndex(st=>st.mapLootEvidence?.item==='STR_NAZI_MAGE'&&st.mapLootEvidence?.script==='manFromHighCastle'&&st.mapLootEvidence?.month===47);
const captureAnchor=original.findIndex((st,j)=>j>=a.route.steps.length&&st.type==='advanceMonth'&&st.month===47);
assert(captureAnchor>=0&&captureIndex>captureAnchor);
assert(!original.some(st=>st.mapLootEvidence?.script==='manFromHighCastle'&&st.mapLootEvidence?.month===46));
insertions.set(captureAnchor,{old:captureIndex,month:46,capture:true});moves.set(captureIndex,46);
proof.candidates.push({month:cap,moves:[...moves],insertions:[...insertions]});
const cut=Math.min(...insertions.keys());
const map=new Map(),removed=[],dateChanges=[],changes=new Map(),bookMoves=[],captureMoves=[];
try{
 const trial=engine.restoreForwardSession(pSpawn,{...a.route,steps:original.slice(0,cut)});
 for(let j=0;j<cut;j++)map.set(j,j);
 function appendOld(j,st,next){
  if(st.type==='collectItemReward'){
   assert(map.has(st.sourceIndex),'receipt refers to removed or not-yet-replayed step');
   next.sourceIndex=map.get(st.sourceIndex);
  }
  map.set(j,trial.actionCount());
  const out=trial.append(next);if(!out.ok)throw Error('original index '+j+' '+st.type+': '+out.reason);
 }
 for(let j=cut;j<original.length;j++){
  if(insertions.has(j)){
   const {old,month,capture}=insertions.get(j),st=original[old],e=st.mapLootEvidence;
   assert.equal(trial.current().month,month);assert(active(trial.current(),capture?'STR_BOUNTY_HUNTING_A_PASS':book5Gate));
   const moved={...st,mapLootEvidence:{...e,month}};
   if(key(e)!==key(moved.mapLootEvidence))changes.set(key(e),key(moved.mapLootEvidence));
   (capture?captureMoves:bookMoves).push({oldIndex:old,newIndex:trial.actionCount(),from:e.month,to:month});
   appendOld(old,st,moved);
  }
  if(moves.has(j))continue;
  const st=original[j];let next={...st};
  if(st.type==='advanceMonth'&&st.month>cap){removed.push(j);continue;}
  if(Number.isSafeInteger(st.month)&&st.month>cap){next.month=cap;dateChanges.push({index:j,type:st.type,from:st.month,to:cap});}
  for(const field of ['mapLootEvidence','facilityEvidence']){
   const e=st[field];if(e&&Number.isSafeInteger(e.month)&&e.month>cap){
    next[field]={...e,month:cap};dateChanges.push({index:j,field,from:e.month,to:cap});
    if(field==='mapLootEvidence'&&key(e)!==key(next[field]))changes.set(key(e),key(next[field]));
   }
  }
  appendOld(j,st,next);
 }
 const after=trial.current();
 assert.equal(after.month,cap);assert.equal(removed.length,48-cap);assert.equal(bookMoves.length,48-cap);assert.equal(captureMoves.length,1);assert.equal(trial.actionCount(),original.length-removed.length);
 assert.equal(after.funds,base.funds);assert.equal(digest(after.items),digest(base.items));assert.equal(digest(after.generatedEvents),digest(base.generatedEvents));
 assert(protectedAll.every(id=>active(after,id)));
 const expectedKeys=base.mapClaimKeys.map(k=>changes.get(k)??k);
 assert.equal(new Set(expectedKeys).size,base.mapClaimKeys.length,'map claim collision');
 assert.equal(new Set(after.mapClaimKeys).size,after.mapClaimKeys.length);
 assert.equal(digest(after.mapClaimKeys.slice().sort()),digest(expectedKeys.slice().sort()),'map claim set mismatch');
 assert.equal(digest({...after,month:base.month,mapClaimKeys:base.mapClaimKeys}),digest(base),'unintended world difference');
 q=trial;steps=trial.exportRoute().steps;proof.accepted.push({month:cap,removed,dateChanges,bookMoves,captureMoves,mapKeyChanges:[...changes],mapOrderChanged:true});break;
}catch(e){proof.attempts.push({month:cap,stage:'replay',removed,dateChanges,bookMoves,captureMoves,rejected:String(e).slice(0,700)});}
}
assert(proof.accepted.length>0,'V8 candidate rejected: '+JSON.stringify(proof.attempts));
proof.monthsSaved=base.month-q.current().month;
proof.saved=q.current().funds-base.funds;
const priorRemap=new Map(prevGnome.freshProof.pareto.compression.cumulativeMapKeyChanges);
const currentRemap=new Map(proof.accepted.flatMap(x=>x.mapKeyChanges));
const cumulativeRemap=new Map(currentRemap);
for(const [oldKey,intermediate] of priorRemap)cumulativeRemap.set(oldKey,currentRemap.get(intermediate)??intermediate);
globalThis.__xpzMonth57MapRemap=cumulativeRemap;
proof.cumulativeMapKeyChanges=[...cumulativeRemap];
console.log('MULTICAP V8 CANDIDATE '+JSON.stringify({accepted:proof.accepted,attempts:proof.attempts}));
const recovery={added:[],trials:proof.accepted.length+proof.attempts.length,stopReason:'source-index-book-demon-multicap-compression-v8',suffix:[],rounds:[],compression:{...proof,finalActions:steps.length}};
assert(protectedAll.every(id=>active(q.current(),id)));
freshProof.pareto={...recovery,rounds:recovery.rounds.map(r=>({round:r.round,chosen:r.chosen}))};
console.log('PARETO '+JSON.stringify({added:recovery.added,trials:recovery.trials,stopReason:recovery.stopReason,suffix:recovery.suffix}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3458,priorResearch:2493');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3458)');
// A date-bound receipt may change its month only via the candidate's proven bijective remap.
edit('initial.mapClaimKeys.every(k=>w.mapClaimKeys.includes(k))','initial.mapClaimKeys.every(k=>w.mapClaimKeys.includes(globalThis.__xpzMonth57MapRemap?.get(k)??k))');
edit('assert(latestWorld.mapClaimKeys.every(k=>q.current().mapClaimKeys.includes(k)));','const admittedMonth57Keys=globalThis.__xpzMonth57MapRemap;assert(admittedMonth57Keys instanceof Map);assert(latestWorld.mapClaimKeys.every(k=>q.current().mapClaimKeys.includes(admittedMonth57Keys.get(k)??k)));');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-month-compression-v8-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-month-compression-v8-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_MONTH_COMPRESSION_V8');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
