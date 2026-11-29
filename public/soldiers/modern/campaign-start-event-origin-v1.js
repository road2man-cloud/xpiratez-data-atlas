import {initialState,STAT_KEYS} from './eligibility.js';
import {eventScriptVerdict} from './event-chronology.js';
// Explicit calendar scenario and one actual source-defined event reward.
export function applyEventCareerAction(input,step,data){
 try{
  const route=data.campaignAssets?.eventCareerOrigins?.[step.profile];
  const p=data.profiles.find(x=>x.id===step.profile);
  if(!route||!p||step.assumption!==true||input.pendingFree||data.campaignAssets.sourceFingerprint!==input.sourceFingerprint)throw Error('event-career-context-invalid');
  const world=structuredClone(input);
  if(step.type==='conditionalEventMonth'){
   if(input.month!==5||input.conditionalMonthScenario?.month!==5||step.month!==15||step.score!==0||!input.researched.has('STR_FIREFOX_TRANSPORT')||input.disabled.has('STR_FIREFOX_TRANSPORT')||input.generatedEvents?.[route.event])throw Error('event-career-month-invalid');
   world.month=15;world.score=0;world.conditionalMonthScenario={month:15,rating:0,priorMonth:5,priorRating:input.conditionalMonthScenario.rating};
   return {ok:true,world,assumed:true,notes:['conditional-month-fifteen','ten-month-settlements-omitted','survival-and-intervening-events-not-simulated']};
  }
  if(step.type!=='conditionalEventOrigin'||step.event!==route.event||step.script!==route.script.script||step.outcome!==route.outcome||step.soldier!=='origin'||step.band!=='min'||input.month!==route.month||input.conditionalMonthScenario?.month!==route.month||input.generatedEvents?.[route.event]||input.soldiers.some(x=>x.id===step.soldier))throw Error('event-career-action-invalid');
  const proof=data.originRows?.find(r=>r.id===p.id&&r.kind==='SOURCE_SPAWN');
  if(!proof?.prerequisites?.event?.alternatives?.some(x=>x.script===route.script.script&&x.firstMonth===route.month&&x.executionOdds===route.script.executionOdds))throw Error('event-career-origin-proof-missing');
  const verdict=eventScriptVerdict({...route.script,eventId:route.event},input,{mode:'current'});
  if(verdict.blocked.length||verdict.unknown.length)throw Error('event-career-trigger:'+ [...verdict.blocked,...verdict.unknown].join('; '));
  const cap=data.campaignAssets.forwardRecruitmentLimit,pending=(input.forwardRecruitments||[]).filter(r=>r.status==='conditional-transfer-not-simulated').length;
  if(!cap||cap.initialPersonnel+input.soldiers.length+pending>=cap.initialCapacity)throw Error('event-career-quarters');
  const state=initialState(data,p,{band:'min'});
  if(state.soldierType!==route.body||state.rank!==route.rank||state.armorId!==route.armor||state.bonusCounts.size||state.history.size||!STAT_KEYS.every(k=>Number.isSafeInteger(state.currentStats[k])&&Number.isSafeInteger(state.initialStats[k])))throw Error('event-career-spawn-invalid');
  state.exactStats=true;state.historyKnown=true;
  for(const [k,v] of Object.entries(route.items)){
   if(!data.campaignAssets.items[k]||!Number.isSafeInteger(v)||v<1)throw Error('event-career-reward-invalid');
   world.items[k]=(world.items[k]||0)+v;
  }
  world.generatedEvents={...world.generatedEvents,[route.event]:1};
  if(Number.isFinite(world.score))world.score+=route.points;
  world.soldiers.push({id:step.soldier,state,commendations:{...route.medals}});
  return {ok:true,world,assumed:true,notes:['source-event-spawn:'+route.event,'source-spawn-rank-and-diary-retained','fixed-rewards-plus-conditional-random-bundle:'+route.outcome,'event-delivery-and-scheduler-not-native-certified']};
 }catch(e){return {ok:false,world:input,reason:e.message};}
}
