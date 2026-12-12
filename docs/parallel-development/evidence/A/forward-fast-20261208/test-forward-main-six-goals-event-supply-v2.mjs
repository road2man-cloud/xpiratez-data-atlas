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
for(const n of ['forward-main-six-goals-event-supply-v2-pending.json','forward-main-six-goals-event-supply-v2-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__reviveTransform=function(t){
function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});",`
const prevGnomeBytes=local('forward-main-six-goals-compress-v2-result.json'),prevGnome=JSON.parse(prevGnomeBytes);
assert.equal(sha(prevGnomeBytes),'46f54efe210ecf0302c2de42ab9e400896a257dfa7b11539b56d0c86b9032dda');assert(prevGnome.independentReplay);
pSpawn=globalThis.__xpzZanAdd(pSpawn);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevGnome.route]});
`);
edit("assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);","assert.equal(q.actionCount(),3469);assert.equal(q.current().researched.size,2493);assert.equal(digest(q.current()),prevGnome.summary.finalWorldDigest);");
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
const ids=new Set(['STR_SECTOID_EXPLORER','STR_HUMAN_NOBLEWOMAN']);
const buys=original.map((x,i)=>({x,i})).filter(({x,i})=>i>=a.route.steps.length&&x.type==='purchaseSpecimen'&&ids.has(x.item)&&Number.isSafeInteger(x.count)&&x.count>0);
const referenced=new Set(original.filter(x=>x.type==='collectItemReward').map(x=>x.sourceIndex));
const reserved=new Set(original.filter(x=>x.type==='collectItemReward').map(x=>x.receiptKey));
const maxReceipts=20;
proof.policy='Only unclaimed receipts of already replayed event occurrences; no new event spawns; conditional outcomes and delivery explicit; all original receipts and final inventory preserved.';
proof.candidates=buys.map(({x,i})=>({index:i,item:x.item,count:x.count,price:pSpawn.itemSupply?.[x.item]?.buyCost??0}));
const selected=[];
if(buys.length){
 try{
 const first=buys[0].i;
 const trial=engine.restoreForwardSession(pSpawn,{...a.route,steps:original.slice(0,first)});
 const map=new Map();for(let i=0;i<first;i++)map.set(i,i);
 const used=new Set();
 let expectedSavings=0,receiptCount=0;
 for(let i=first;i<original.length;i++){
  const x=original[i];let step=x;
  if(x.type==='collectItemReward'){
   assert(map.has(x.sourceIndex),'missing original reward source mapping');
   step={...x,sourceIndex:map.get(x.sourceIndex)};
  }
  if(x.type==='purchaseSpecimen'&&ids.has(x.item)&&!referenced.has(i)&&receiptCount<maxReceipts&&Number.isSafeInteger(x.count)&&x.count>0){
   const price=pSpawn.itemSupply?.[x.item]?.buyCost??0;
   if(price>0){
    const available=trial.itemRewards(x.item).filter(r=>r.sourceType==='event'&&Object.keys(r.items??{}).length===1&&r.items[x.item]===1&&!reserved.has(r.receiptKey)&&!reserved.has(r.receiptKey+':randomOneOf')&&!used.has(r.receiptKey));
    let n=0;const mark=trial.actionCount(),oldFunds=trial.current().funds;
    for(const r of available){
     if(n>=x.count||receiptCount+n>=maxReceipts)break;
     const out=trial.append(r.step);
     if(!out.ok){proof.attempts.push({index:i,item:x.item,receipt:r.receiptKey,rejected:out.reason});continue;}
     n++;selected.push({index:i,item:x.item,price,receipt:r.receiptKey,sourceIndex:r.sourceIndex,source:r.source,conditional:!!r.randomItem});used.add(r.receiptKey);
    }
    if(n){
     if(n<x.count){
      map.set(i,trial.actionCount());
      const out=trial.append({...x,count:x.count-n});if(!out.ok)throw Error('reduced purchase '+i+': '+out.reason);
     }else map.set(i,mark);
     assert.equal(trial.current().funds-oldFunds,-price*(x.count-n),'purchase price mismatch');
     expectedSavings+=n*price;receiptCount+=n;
     continue;
    }
   }
  }
  map.set(i,trial.actionCount());
  const out=trial.append(step);if(!out.ok)throw Error('original step '+i+': '+out.reason);
 }
 const after=trial.current();
 assert.equal(after.funds-base.funds,expectedSavings,'unexpected funds delta');
 assert.equal(digest(after.items),digest(base.items),'final inventory mismatch');
 assert.equal(digest({...after,funds:base.funds}),digest(base),'non-financial world mismatch');
 assert(protectedAll.every(id=>active(after,id)));
 assert.equal(trial.actionCount()-original.length,selected.length-buys.filter(({i,x})=>selected.filter(r=>r.index===i).length===x.count).length,'action delta mismatch');
 if(expectedSavings>0){q=trial;steps=trial.exportRoute().steps;proof.accepted.push(...selected);}
 proof.availableSelected=selected.length;
 }catch(e){proof.attempts.push({selected,rejected:String(e).slice(0,500)});}
}
proof.saved=q.current().funds-base.funds;
const recovery={added:[],trials:proof.accepted.length+proof.attempts.length,stopReason:'unclaimed-event-receipt-substitution',suffix:[],rounds:[],compression:{...proof,finalActions:steps.length}};

assert(protectedAll.every(id=>active(q.current(),id)));
freshProof.pareto={...recovery,rounds:recovery.rounds.map(r=>({round:r.round,chosen:r.chosen}))};
console.log('PARETO '+JSON.stringify({added:recovery.added,trials:recovery.trials,stopReason:recovery.stopReason,suffix:recovery.suffix}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3469,priorResearch:2493');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3469)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-event-supply-v2-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-event-supply-v2-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_EVENT_SUPPLY_V2');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
