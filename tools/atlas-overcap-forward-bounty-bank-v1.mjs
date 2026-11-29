// V179: source-bound token exchange and selected sponsor events.
import assert from 'node:assert/strict';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
const arr=x=>Array.isArray(x)?x:[],active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k),qty=(w,k)=>Number(w.items[k]||0);
const SP='STR_DUMBASS_SPONSORS';
export const BANK='STR_BOUNTY_HUNTING_PRIZE_BANK_FAVORS',SHOT='STR_BOUNTY_HUNTING_PRIZE_MINI_SHOTGUN',BRIEF='STR_DOLLAR_BRIEFCASE_BOUNTY',TOKEN='STR_TROPHY_CREDIT_GOBLIN_ZAXX';
export function createBankSupport(data,rp,proof,proofHash){
 const {sponsor,script,recipes}=proof;assert.equal(sponsor.name,SP);assert.equal(script.type,SP);
 assert.deepEqual(script.eventWeights,{'0':{[SP]:100}});assert.deepEqual(script.facilityTriggers,{STR_MESS_HALL:true});assert.deepEqual(script.researchTriggers,{STR_CAPTAIN_DUMBASS:true,STR_BOUNTY_HUNTING:true});
 assert.equal(sponsor.funds,-100000);assert.deepEqual(sponsor.everyMultiItemList,{STR_TROPHY_CREDIT_GOBLIN_ZAXX:50,STR_TROPHY_CREDIT_MUTANT_ALLIANCE:50,STR_TROPHY_CREDIT_JACK:50,STR_GOVT_CORPSE:50,STR_HIDEOUT_CLEANING_BILL:50});
 assert(Object.keys(sponsor).every(k=>['name','description','background','music','everyMultiItemList','funds','timer','timerRandom'].includes(k)));assert(Object.keys(script).every(k=>['type','eventWeights','researchTriggers','facilityTriggers','firstMonth','executionOdds'].includes(k)));
 for(const r of recipes){assert.equal(r.category,'STR_TROPHIES');assert.equal(r.refund,true);assert.equal(r.space,0);assert.equal(r.time,5);assert.equal(r.cost,0);assert(Object.keys(r).every(k=>['name','category','requires','requiresBaseFunc','space','time','cost','requiredItems','producedItems','refund'].includes(k)));assert(Object.values(r.requiredItems).every(n=>Number.isSafeInteger(n)&&n>0));}
 const byId=new Map(recipes.map(x=>[x.name,x]));assert.deepEqual(byId.get(BRIEF).producedItems,{[TOKEN]:15,STR_CREDIT_CHIP_00:5});assert.deepEqual(byId.get(SHOT).requiredItems,{[TOKEN]:125});assert.deepEqual(byId.get(BANK).requiredItems,{[TOKEN]:700});assert(!byId.get(SHOT).producedItems&&!byId.get(BANK).producedItems);
 function sponsorOption(s){const w=s.world;if(!rp.settled(s)||s.actions.at(-1)?.type!=='sourceMonthlyBoundary'||s.actions.at(-1).month!==w.month||w.month<script.firstMonth||!w.facilities.has('STR_MESS_HALL')||!Object.keys(script.researchTriggers).every(k=>active(w,k))||w.funds+sponsor.funds<0)return null;
 return {type:'sourceBankSponsorEvent',event:SP,script:SP,month:w.month,occurrence:Number(w.generatedEvents[SP]||0)+1,assumeOutcome:true};}
 function exchangeOption(s,id,count=1){const w=s.world,r=byId.get(id);if(!r||!rp.settled(s)||!Number.isSafeInteger(count)||count<=0||(id!==BRIEF&&count!==1)||!r.requires.every(k=>active(w,k))||!arr(r.requiresBaseFunc).every(k=>w.baseFunctions.has(k))||!Object.entries(r.requiredItems).every(([k,n])=>qty(w,k)>=n*count))return null;
 if(id!==BRIEF&&(active(w,id)||qty(w,id)>0))return null;
 return {type:'sourceBankTokenExchange',id,count,engineerHours:r.time*count,consumed:Object.fromEntries(Object.entries(r.requiredItems).map(([k,n])=>[k,n*count])),produced:Object.fromEntries(Object.entries(r.producedItems||{[id]:1}).map(([k,n])=>[k,n*count])),assumeEngineerCapacity:true,assumeElapsedTime:true,assumeRetainOutput:true};}
 function apply(s,a){const w=structuredClone(s.world);let procurement=s.procurement,evidence;
 if(a.type==='sourceBankSponsorEvent'){assert.deepEqual(a,sponsorOption(s));w.generatedEvents[SP]=a.occurrence;w.funds+=sponsor.funds;procurement-=sponsor.funds;w.forwardEventFunds=Number(w.forwardEventFunds||0)+sponsor.funds;w.forwardEventPoints=Number(w.forwardEventPoints||0)+(sponsor.points??0);
 for(const [item,count] of Object.entries(sponsor.everyMultiItemList))w.forwardDeliveries=[...arr(w.forwardDeliveries),{kind:'event',source:SP,item,count}];
 evidence={kind:'SOURCE_BOUND_SPONSOR_EVENT',proofHash,executionOdds:script.executionOdds,positiveFacilityWitness:'STR_MESS_HALL',fixed:sponsor.everyMultiItemList,cash:sponsor.funds,timer:sponsor.timer,timerRandom:sponsor.timerRandom,otherEventsUnmodeled:true};
 }else{assert.equal(a.type,'sourceBankTokenExchange');assert.deepEqual(a,exchangeOption(s,a.id,a.count));for(const [k,n] of Object.entries(a.consumed))w.items[k]=qty(w,k)-n;for(const [k,n] of Object.entries(a.produced))w.items[k]=qty(w,k)+n;
 evidence={kind:'SOURCE_BOUND_COMPLETED_TOKEN_EXCHANGE',proofHash,implicitOutput:!byId.get(a.id).producedItems,engineSource:'RuleManufacture.cpp: default output for absent producedItems',engineerHours:a.engineerHours,refundOnCancellationNotModeled:true,actualLaborConditional:true};}
 assert.equal(w.funds,s.income-procurement-s.careerSpend);
 return {...s,world:w,procurement,actions:[...s.actions,a],trace:[...s.trace,{action:a,evidence,stateHash:exactStateHash(w),balance:w.funds,conditional:true}]};}
 return {sponsorOption,exchangeOption,apply};
}
