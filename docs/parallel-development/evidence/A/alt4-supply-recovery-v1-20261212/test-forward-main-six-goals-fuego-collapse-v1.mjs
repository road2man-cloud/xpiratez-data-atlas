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
import {fairRecovery} from './forward-fair-recovery.mjs';
globalThis.__xpzPareto=fairRecovery;
const prior=new URL('test-forward-main-knight-gnome-v1.mjs',import.meta.url);
for(const n of ['forward-main-six-goals-fuego-collapse-v1-pending.json','forward-main-six-goals-fuego-collapse-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-supply-recovery-v1-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'dca017ec5d8c274f215f1848b0a658e6e39a22c4e95e7d7ffe21191cdd07a3b3');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
const originBytes=local('forward-main-six-goals-gold-anomaly-v1-result.json');assert.equal(sha(originBytes),'79bf2f76107eff53f7ef7893993427640855f596773adfca2ad14a7398cb33fe');const originReport=JSON.parse(originBytes),originBranch=originReport.freshProof.goldAnomaly;assert(originBranch.independentReplay);
const anomaly='STR_FUEGO_ANOMALY',drillRecipe={id:'STR_USE_DRILL_GOLD',requires:['STR_TINY_DRILL_INVESTIGATION_DEP','STR_CHOOSE_GOLD_QUERY'],requiresBaseFunc:[],requiredItems:{STR_TINY_DRILL:1,STR_MENACING_HULL:1},cost:0,quantity:1,implicit:false};
const oldAnomaly=pSpawn.itemSupply[anomaly]??{};
if(!(oldAnomaly.manufacture??[]).some(x=>x.id===drillRecipe.id))pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[anomaly]:{...oldAnomaly,exists:true,manufacture:[...(oldAnomaly.manufacture??[]),drillRecipe]}}};
let q=engine.restoreForwardSession(pSpawn,originBranch.route);
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3814);assert.equal(q.current().researched.size,2803);assert.equal(digest(q.current()),originBranch.finalDigest);");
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
const specimen=await import(root+'spawn/public/soldiers/modern/specimen-supply.js');
const logs=[];
const safe=()=>!q.current().pendingFree&&protectedAll.every(id=>active(q.current(),id));
const folder=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const raw=readFileSync(folder+'/Piratez_Events.rul'),lines=raw.toString('utf8').split(/\\r?\\n/);
const block=(key,id)=>{const at=lines.indexOf('  - '+key+': '+id);assert(at>=0);let end=at+1;while(end<lines.length&&!/^  - |^[A-Za-z]/.test(lines[end]))end++;return lines.slice(at,end);};
const specs=[{event:'STR_FUEGO_ANOMALY_TENSION_EVENT',research:'STR_ANOMALY_DEP',pos:['STR_FUEGO_ANOMALY'],neg:['STR_ANOMALY_DEP','STR_ANOMALY_DEP2'],items:{STR_BIG_ROCK:30}},{event:'STR_FUEGO_ANOMALY_EVENT',research:'STR_ANOMALY_DEP2',pos:['STR_FUEGO_ANOMALY','STR_ANOMALY_DEP'],neg:['STR_ANOMALY_DEP2'],items:{STR_CODEX_GOLD:1,STR_SILVER_BAR:12,STR_GOLD_BAR:36,STR_TREASURE_CHEST:1,STR_SPACE_SUIT:3,STR_CLOTHING_OFFICER:1,STR_OFFICERS_BATON:1}}];
let supply={...pSpawn.itemSupply},eventSources={...pSpawn.eventResearchSources};
const evidence=[];
for(const e of specs){
 const eb=block('name',e.event),sb=block('type',e.event);
 assert(eb.includes('    researchList: ['+e.research+']')&&sb.includes('        '+e.event+': 100')&&sb.includes('    executionOdds: 100')&&sb.includes('    itemTriggers:')&&sb.includes('       STR_FUEGO_ANOMALY: true'));
 for(const id of e.pos)assert(sb.includes('       '+id+': true'));for(const id of e.neg)assert(sb.includes('       '+id+': false'));
 const src={event:e.event,choiceCount:1,scripts:[{script:e.event,mode:'weighted',executionOdds:100,firstMonth:0,lastMonth:-1,monthWeights:[{month:0,weight:100}],researchPositive:e.pos,researchNegative:e.neg,itemPositive:['STR_FUEGO_ANOMALY'],itemNegative:[]}]};
 if(!(eventSources[e.research]??[]).some(x=>x.event===e.event))eventSources[e.research]=[...(eventSources[e.research]??[]),src];
 for(const [id,n] of Object.entries(e.items)){assert(eb.includes('      '+id+': '+n));const old=supply[id]??{};if(!(old.eventGrants??[]).some(x=>x.event===e.event))supply[id]={...old,exists:true,eventGrants:[...(old.eventGrants??[]),{event:e.event,scriptIds:[e.event],grants:[{mode:'everyMulti',count:n}]}]};}
 evidence.push({event:e.event,eb,sb});
}
pSpawn={...pSpawn,itemSupply:supply,eventResearchSources:eventSources};
q=engine.restoreForwardSession(pSpawn,originBranch.route);assert.equal(digest(q.current()),originBranch.finalDigest);
const eventBytes=local('forward-main-six-goals-fuego-events-v1-result.json');assert.equal(sha(eventBytes),'9232b13407694382560b215b34c2abe0136c7f428220a6fa82ac4caad8544d0a');const eventReport=JSON.parse(eventBytes);assert(eventReport.independentReplay);
const eventBranch=eventReport.freshProof.fuegoEvents;
const collapse='STR_FUEGO_ANOMALY_COLLAPSE',hull='STR_FUEGO_HULL',flame='STR_FLAME_CANNON';
const rules=readFileSync(folder+'/Piratez.rul');assert.equal(sha(rules),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
const rl=rules.toString('utf8').split(/\\r?\\n/),at=rl.indexOf('  - name: '+collapse),rb=rl.slice(at,at+18);
const recipe={id:collapse,requires:['STR_FUEGO_ANOMALY','STR_ANOMALY_DEP2'],requiresBaseFunc:[],requiredItems:{STR_FUEGO_ANOMALY:1},cost:100,quantity:1,implicit:false};
for(const x of ['      - STR_FUEGO_ANOMALY','      - STR_ANOMALY_DEP2','    cost: 100','      STR_FUEGO_ANOMALY: 1','      STR_FUEGO_HULL: 1','      STR_FLAME_CANNON: 1','    space: 0','    time: 10'])assert(rb.includes(x),x);
let ss={...pSpawn.itemSupply};for(const id of [hull,flame]){const old=ss[id]??{},ex=(old.manufacture??[]).find(x=>x.id===collapse);if(ex){for(const k of ['requires','requiresBaseFunc','requiredItems','cost','quantity'])assert.deepEqual(ex[k],recipe[k]);}else ss[id]={...old,exists:true,manufacture:[...(old.manufacture??[]),recipe]};}
pSpawn={...pSpawn,itemSupply:ss};
q=engine.restoreForwardSession(pSpawn,eventBranch.route);assert.equal(digest(q.current()),eventBranch.finalDigest);
const preCollapse=q.current(),stockBefore=Object.fromEntries([hull,flame,'STR_FUEGO_ANOMALY','STR_JUNK_PILE','STR_CODEX_GOLD'].map(id=>[id,stock(id)]));
const mark=q.actionCount(),hash=digest(q.current());const rr=q.append({type:'manufacture',item:hull,recipe:collapse,count:1});
logs.push({stage:collapse,ok:rr.ok,reason:rr.reason??null,before:stockBefore,after:Object.fromEntries(Object.keys(stockBefore).map(id=>[id,stock(id)])),fundsBefore:preCollapse.funds,fundsAfter:q.current().funds});
if(rr.ok){assert.equal(stock(hull),stockBefore[hull]+1);assert.equal(stock(flame),stockBefore[flame]+1);assert.equal(stock('STR_FUEGO_ANOMALY'),stockBefore.STR_FUEGO_ANOMALY-1);assert.equal(q.current().funds,preCollapse.funds-100);assert.equal(stock('STR_JUNK_PILE'),stockBefore.STR_JUNK_PILE);}
if(!safe()){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),hash);}
logs.push({stage:'codex state',active:active(q.current(),'STR_CODEX_GOLD'),disabled:q.current().disabled.has('STR_CODEX_GOLD'),stock:stock('STR_CODEX_GOLD'),cpu:q.current().baseFunctions.has('CPU')});
const keep=protectedAll;
if(stock('STR_CODEX_GOLD')>0&&!active(q.current(),'STR_CODEX_GOLD')){
 const mark=q.actionCount(),hash=digest(q.current());const r=planner.produceLogicalResearchRoute('STR_CODEX_GOLD',pSpawn,{newSession:()=>q,trustedForwardSession:true,requireAcquiredSpecimens:true,maxExternalUnits:0,maxAttempts:140,maxVisits:450,maxDepth:16,deadlineMs:Date.now()+4000,preferOpen:keep,preserveStockResearch:keep,completionIssue:trial=>!safe()?'protected conflict':trial.exportRoute().steps.slice(mark).some(x=>x.type==='externalInputs')?'external assumption excluded':null});
 const ok=r.kind==='conditional-replayed'&&active(q.current(),'STR_CODEX_GOLD')&&safe()&&!q.exportRoute().steps.slice(mark).some(x=>x.type==='externalInputs');logs.push({stage:'codex',ok,kind:r.kind,reason:r.reason??null});if(!ok){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),hash);}
}
freshProof.fuegoCollapse={conditional:true,priorSha:sha(eventBytes),rawSha:sha(raw),evidence,recipeBlock:rb,randomOutputPolicy:'Not credited: mixed random coproduct is unsupported by fixed production replay; conservative lower bound',logs,route:q.exportRoute(),research:q.current().researched.size,actions:q.actionCount(),added:[...q.current().researched].filter(x=>!base.researched.has(x)),lost:keep.filter(x=>!active(q.current(),x)),finalDigest:digest(q.current()),independentReplay:false,replayStatus:'outer replay',actualGameCertified:false};
console.log('FUEGO COLLAPSE '+JSON.stringify({...freshProof.fuegoCollapse,route:undefined,evidence:undefined}));
assert(safe());
console.log('FUEGO SUMMARY '+JSON.stringify({logs}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3814,priorResearch:2803');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3814)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-fuego-collapse-v1-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-fuego-collapse-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_FUEGO_COLLAPSE_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
