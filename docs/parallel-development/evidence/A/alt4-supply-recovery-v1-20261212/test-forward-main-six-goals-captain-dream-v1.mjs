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
for(const n of ['forward-main-six-goals-captain-dream-v1-pending.json','forward-main-six-goals-captain-dream-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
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
const captain='STR_CAPTAIN_PUSSY', up='STR_CAPTAIN_PUSSY_UP', event='STR_CAPTAIN_PERSONALITY_TEST2';
const captainState={active:active(q.current(),captain),disabled:q.current().disabled.has(captain),up:active(q.current(),up),personalities:protectedAll.filter(id=>id.startsWith('STR_CAPTAIN_'))};
const raw=readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez_Events.rul');
const lines=raw.toString('utf8').split(/\\r?\\n/);
const block=(key)=>{const i=lines.indexOf('  - '+key+': '+event);assert(i>=0);let j=i+1;while(j<lines.length&&!/^  - |^[A-Za-z]/.test(lines[j]))j++;return lines.slice(i,j);};
const eb=block('name'),sb=block('type');
assert(eb.includes('    researchList: [STR_CAPTAIN_PUSSY_UP]')&&sb.includes('       STR_CAPTAIN_PUSSY: true')&&sb.includes('       STR_CAPTAIN_PUSSY_UP: false')&&sb.includes('    oneTimeRandomEvents:')&&sb.includes('      '+event+': 100')&&sb.includes('    firstMonth: 0'));
const existing=pSpawn.eventResearchSources?.[up]??[];
if(captainState.active&&!captainState.up&&!q.current().disabled.has(up)){
 const src={event,choiceCount:1,scripts:[{script:event,mode:'oneTimeRandom',firstMonth:0,lastMonth:-1,executionOdds:100,monthWeights:[{month:0,weight:100}],researchPositive:[captain],researchNegative:[up]}]};
 if(!existing.some(x=>x.event===event&&x.scripts?.some(y=>y.script===event)))pSpawn={...pSpawn,eventResearchSources:{...pSpawn.eventResearchSources,[up]:[...existing,src]}};
 q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
 const mark=q.actionCount(),hash=digest(q.current());
 const r=q.append({type:'eventResearch',event,script:event,research:up,assumeOutcome:true});
 if(r.ok)globalThis.__xpzPareto({session:q,engine,index:engine.makeForwardIndex(pSpawn),digest,protectedIds:protectedAll,maxRounds:15,maxTrials:300,maxMs:5000,rootQuota:5});
 if(!r.ok||!safe()){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),hash);logs.push({id:up,ok:false,reason:r.reason??'protected conflict'});}else logs.push({id:up,ok:true});
}else logs.push({id:up,ok:false,reason:'captain prerequisite inactive or award unavailable',captainState});
const specimen=await import(root+'spawn/public/soldiers/modern/specimen-supply.js');
const id='STR_DREAM_ECHO';
for(const e of specimen.mapSpecimenRoutes(pSpawn,id,1,q.current().month??59).slice(0,10)){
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
freshProof.captainDream={captainState,rawSha:sha(raw),eventBlock:eb,scriptBlock:sb,logs};
console.log('CAPTAIN DREAM '+JSON.stringify(freshProof.captainDream));
assert(safe());
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3807,priorResearch:2797');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3807)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-captain-dream-v1-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-captain-dream-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_CAPTAIN_DREAM_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
