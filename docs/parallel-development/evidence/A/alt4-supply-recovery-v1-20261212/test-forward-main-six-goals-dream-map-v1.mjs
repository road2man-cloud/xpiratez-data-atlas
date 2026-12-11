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
import {exploreRecovery} from './forward-recovery-lane.mjs';
globalThis.__xpzFacilityRecovery=exploreRecovery;
import {addSharedGateSupply} from './shared-gate-supply-projection-v1.mjs';
globalThis.__xpzSharedGateSupply=addSharedGateSupply;
import {addEtherealExtraction} from './ethereal-extraction-projection-v1.mjs';
globalThis.__xpzEtherealExtraction=addEtherealExtraction;
import {fairRecovery} from './forward-fair-recovery.mjs';
globalThis.__xpzPareto=fairRecovery;
const prior=new URL('test-forward-main-knight-gnome-v1.mjs',import.meta.url);
for(const n of ['forward-main-six-goals-dream-map-v1-pending.json','forward-main-six-goals-dream-map-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-supply-recovery-v1-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'dca017ec5d8c274f215f1848b0a658e6e39a22c4e95e7d7ffe21191cdd07a3b3');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3807);assert.equal(q.current().researched.size,2797);assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);");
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
const idx=engine.makeForwardIndex(pSpawn);
const logs=[];
const safe=()=>!q.current().pendingFree&&protectedAll.every(id=>active(q.current(),id));
const sourceRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const raws=Object.fromEntries(['Piratez_Planet.rul','Piratez_Factions.rul','Piratez_Mapscripts.rul'].map(n=>[n,readFileSync(sourceRoot+'/'+n)]));
const block=(file,key,id)=>{const ls=raws[file].toString('utf8').split(/\\r?\\n/);const out=[];for(let i=0;i<ls.length;i++)if(ls[i]==='  - '+key+': '+id){let j=i+1;while(j<ls.length&&!/^  - |^[A-Za-z]/.test(ls[j]))j++;out.push(ls.slice(i,j));}return out;};
const terrain=block('Piratez_Planet.rul','name','EMANSION_MAG')[0];
const bi=terrain.indexOf('      - name: EMANS_VOID20'),ei=terrain.indexOf('          STR_DREAM_ECHO:',bi);
assert(bi>=0&&ei>bi);const coords=terrain.slice(ei+1,ei+6);assert(coords.every(x=>/^            - \\[/.test(x)));assert(!/^            - \\[/.test(terrain[ei+6]));
const ms=block('Piratez_Factions.rul','type','EmansionShadworealms')[0],dep=block('Piratez_Factions.rul','type','STR_LOC_EMANSION_MAG').find(x=>x.includes('    terrains:')),mission=block('Piratez_Factions.rul','type','STR_LOC_EMANSION_MAG').find(x=>x.includes('    raceWeights:')),map=block('Piratez_Mapscripts.rul','type','EMANSION_MAG')[0];
assert(ms.includes('        STR_LOC_EMANSION_MAG: 100')&&ms.includes('    executionOdds: 13')&&ms.includes('      STR_BUTCHER_DONE: true')&&ms.includes('      0:')&&ms.includes('    useTable: false'));
assert(dep.includes('      - EMANSION_MAG')&&dep.includes('    startingCondition: STR_STARCON_SHADOWLANDS_1')&&mission.includes('      - ufo: STR_LOC_EMANSION_MAG'));
assert(terrain.includes('    script: EMANSION_MAG')&&map.includes('      size: 3')&&map.includes('        - [2,2,3,3]'));
const current=q.current(),month=current.month,existing=pSpawn.itemSupply.STR_DREAM_ECHO??{};
const source={terrain:'EMANSION_MAG',block:'EMANS_VOID20',mapScript:'EMANSION_MAG',placement:'fixedOnBlock',count:5,missionPaths:[{deployment:'STR_LOC_EMANSION_MAG',mission:'STR_LOC_EMANSION_MAG',script:'EmansionShadworealms',executionOdds:13,firstMonth:0,lastMonth:-1,monthWeights:[{month,weight:100}],researchPositive:['STR_BUTCHER_DONE'],researchNegative:[],itemPositive:[],itemNegative:[]}]};
const proof={rawSha:Object.fromEntries(Object.entries(raws).map(([n,b])=>[n,sha(b)])),coords,ms,dep:dep.slice(0,dep.indexOf('    data:')),mission,map,source,oldSources:existing.mapLoot?.sources??[],gateActive:active(current,'STR_BUTCHER_DONE'),limitation:'Month 0 mission weight carried forward by conditional model; appearance, shadowlands deployment access, battle victory and recovery not certified.'};
pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,STR_DREAM_ECHO:{...existing,exists:true,mapLoot:{...existing.mapLoot,sources:[...(existing.mapLoot?.sources??[]),source]}}}};
q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);
const specimen=await import(root+'spawn/public/soldiers/modern/specimen-supply.js');
const id='STR_DREAM_ECHO';
for(const e of specimen.mapSpecimenRoutes(pSpawn,id,1,q.current().month??59).filter(x=>x.evidence.block==='EMANS_VOID20').slice(0,1)){
 const mark=q.actionCount(),hash=digest(q.current()),before=new Set(q.current().researched);
 const step={type:'externalInputs',items:{[id]:1},assumption:true,reason:'Indexed mission dream echo recovery',mapLootEvidence:e.evidence};
 const check=specimen.checkMapSpecimenAssumption(q.current(),step,pSpawn);
 if(!check.ok){logs.push({id,reason:check.reason??'map evidence rejected'});continue;}
 const r=q.append(step);
 if(r.ok&&safe())globalThis.__xpzPareto({session:q,engine,index:engine.makeForwardIndex(pSpawn),digest,protectedIds:protectedAll,maxRounds:15,maxTrials:300,maxMs:5000,rootQuota:5});
 const added=[...q.current().researched].filter(x=>!before.has(x));
 if(r.ok&&safe()&&added.length){logs.push({id,step,added});break;}
 while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),hash);logs.push({id,reason:r.reason??'no safe gain'});
}
freshProof.dreamMap={proof,logs};
console.log('CAPTAIN DREAM '+JSON.stringify(freshProof.dreamMap));
assert(safe());
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3807,priorResearch:2797');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3807)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-dream-map-v1-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-dream-map-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_DREAM_MAP_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
