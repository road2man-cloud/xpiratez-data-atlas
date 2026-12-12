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
for(const n of ['forward-main-six-goals-event-supply-v3-pending.json','forward-main-six-goals-event-supply-v3-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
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
const event='STR_TROUBLESEEKING_ENEMY',script='STR_CAPTAIN_JACKDUMB_EVENTS_1',item='STR_HUMAN_NOBLEWOMAN';
const maxDraws=4;
proof.policy='Bounded conditional extra weighted event occurrences; actual scheduler and random outcomes not certified. Preserve all original receipts, inventory, research, facilities and other world state. Extra actions are a cost, not Pareto dominance.';
const i=original.findIndex((x,j)=>j>=a.route.steps.length&&x.type==='purchaseSpecimen'&&x.item===item&&x.count>maxDraws);
const price=pSpawn.itemSupply?.[item]?.buyCost??0;
proof.candidates=[{index:i,item,price,maxDraws,event,script}];
if(i>=0&&price>0&&!original.some(x=>x.type==='collectItemReward'&&x.sourceIndex===i)){
 try{
 const grant=pSpawn.itemSupply[item].eventGrants.find(g=>g.event===event&&g.scriptRoutes?.some(r=>r.script===script&&r.mode==='weighted')&&g.grants?.some(r=>r.mode==='randomOneOf'));
 assert(grant,'no indexed weighted random grant');
 const trial=engine.restoreForwardSession(pSpawn,{...a.route,steps:original.slice(0,i)});
 const inserted=[];
 for(let k=0;k<maxDraws;k++){
  const sourceIndex=trial.actionCount(),oldCount=trial.current().generatedEvents?.[event]??0;
  let r=trial.append({type:'eventItem',event,script,assumeOutcome:true});
  if(!r.ok)throw Error('event rejected: '+r.reason);
  assert.equal(trial.current().generatedEvents[event],oldCount+1);
  const receipt=trial.itemRewards(item).find(r=>r.sourceType==='event'&&r.source===event&&r.script===script&&r.sourceIndex===sourceIndex&&r.randomItem===item&&Object.keys(r.items).length===1&&r.items[item]===1);
  assert(receipt,'no earned single-item receipt');
  r=trial.append(receipt.step);if(!r.ok)throw Error('receipt rejected: '+r.reason);
  inserted.push({sourceIndex,receipt:receipt.receiptKey,item,conditional:true});
 }
 const n=inserted.length,delta=2*n,old=original[i],beforePurchase=trial.current().funds;
 let out=trial.append({...old,count:old.count-n});if(!out.ok)throw Error('reduced purchase: '+out.reason);
 assert.equal(beforePurchase-trial.current().funds,price*(old.count-n));
 const keyPrefix='event:'+event+':run:';
 for(let j=i+1;j<original.length;j++){
  const st=original[j];let next=st;
  if(st.type==='collectItemReward'){
   next={...st,sourceIndex:st.sourceIndex>=i?st.sourceIndex+delta:st.sourceIndex};
   if(st.sourceType==='event'&&st.source===event&&st.sourceIndex>=i){
    assert(st.receiptKey.startsWith(keyPrefix),'unexpected later receipt key');
    const rest=st.receiptKey.slice(keyPrefix.length),parts=rest.split(':'),occ=Number(parts[0]);
    assert(Number.isSafeInteger(occ)&&occ>0,'invalid occurrence');
    next.receiptKey=keyPrefix+[occ+n,...parts.slice(1)].join(':');
   }
  }
  out=trial.append(next);if(!out.ok)throw Error('original step '+j+': '+out.reason);
 }
 const after=trial.current();
 assert.equal(trial.actionCount(),original.length+delta);
 assert.equal(after.funds-base.funds,price*n);
 assert.equal(digest(after.items),digest(base.items),'inventory mismatch');
 const expectedEvents={...base.generatedEvents,[event]:(base.generatedEvents?.[event]??0)+n};
 assert.equal(digest(after.generatedEvents),digest(expectedEvents),'event count mismatch');
 assert.equal(digest({...after,funds:base.funds,generatedEvents:base.generatedEvents}),digest(base),'unintended world mismatch');
 assert(protectedAll.every(id=>active(after,id)));
 q=trial;steps=trial.exportRoute().steps;proof.accepted.push(...inserted);
 proof.extraActions=delta;proof.reducedPurchase={index:i,item,oldCount:old.count,newCount:old.count-n,price};
 }catch(e){proof.attempts.push({index:i,item,rejected:String(e).slice(0,700)});}
}
proof.saved=q.current().funds-base.funds;
const recovery={added:[],trials:proof.accepted.length+proof.attempts.length,stopReason:'bounded-weighted-event-substitution',suffix:[],rounds:[],compression:{...proof,finalActions:steps.length}};

assert(protectedAll.every(id=>active(q.current(),id)));
freshProof.pareto={...recovery,rounds:recovery.rounds.map(r=>({round:r.round,chosen:r.chosen}))};
console.log('PARETO '+JSON.stringify({added:recovery.added,trials:recovery.trials,stopReason:recovery.stopReason,suffix:recovery.suffix}));
const reviveState=()=>[...targets,'STR_ZAN_01'].map(id=>({id,stock:stock(id),active:active(q.current(),id),missing:missing(id)}));
console.log('REVIVE AFTER '+JSON.stringify(reviveState()));
`+t.slice(end);
edit('priorActions:3339,priorResearch:2366','priorActions:3469,priorResearch:2493');
edit('priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})');
edit('newSuffix:route.slice(3339)','newSuffix:route.slice(3469)');
return t.replaceAll('forward-main-knight-gnome-v1-pending.json','forward-main-six-goals-event-supply-v3-pending.json').replaceAll("new URL('forward-main-knight-gnome-v1-result.json'","new URL('forward-main-six-goals-event-supply-v3-result.json'").replace('XPZ_A_MAIN_KNIGHT_GNOME_V1','XPZ_A_MAIN_SIX_GOALS_EVENT_SUPPLY_V3');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__reviveTransform(t.replaceAll('forward-main-knight-fast-a70-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_GNOME_V1');","'XPZ_A_MAIN_KNIGHT_GNOME_V1'));");return {...r,source:s};}});
await import(prior.href);
