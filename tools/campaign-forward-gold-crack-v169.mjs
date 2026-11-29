// V169: one delinquent event per modeled month, exact raw bundle,
// no retroactive stock grants or reuse of captain rank score receipts.
import assert from 'node:assert/strict';
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const E='STR_DELINQUENT_SPORTS_BAD',S='STR_DELINQUENT_SCORE';
export function createGoldCrackGateV169(snapshot,raw,base){
 const {events,eventScripts,items,files}=raw,e=events[E],s=eventScripts[S];
 assert.deepEqual(s.researchTriggers,{STR_SCHOOLING_1:true});
 assert.deepEqual([s.firstMonth,s.minScore,s.maxScore,s.executionOdds],[1,-300,999,85]);
 assert.deepEqual(e.randomMultiItemList[2],{STR_CRACK:3});
 assert.deepEqual(e.everyItemList,['STR_BEER','STR_BEER','STR_BEER','STR_VODKA']);
 assert.equal(e.funds,1000);assert(!e.points&&!e.researchList&&!e.everyMultiItemList);
 assert(Object.keys(s).every(k=>['type','eventWeights','researchTriggers','executionOdds','firstMonth','minScore','maxScore'].includes(k)));
 assert(Object.keys(e).every(k=>['name','description','background','music','everyItemList','randomMultiItemList','funds','timer','timerRandom'].includes(k)));
 assert(e.timer+e.timerRandom<31*24*60);
 function candidate(w){
  if(w.pendingFree||!w.researchOnly||w.sourceFingerprint!==snapshot.sourceFingerprint||!active(w,'STR_SCHOOLING_1')||
    !Number.isInteger(w.month)||w.month<1||
    (w.v169CrackReceipts||[]).some(r=>r.month===w.month)||
    (w.conditionalMedicalEvents||[]).some(r=>r.event===E&&r.month===w.month)||
    (w.v163CaptainRanks||[]).some(r=>r.month===w.month&&r.minimumScore>s.maxScore)||
    (w.conditionalRankScoreChecks||[]).some(r=>r.month===w.month&&r.minScore>s.maxScore)||
    (Number.isFinite(w.score)&&(w.score<s.minScore||w.score>s.maxScore)))return null;
  const weights=s.eventWeights[Object.keys(s.eventWeights).map(Number).filter(m=>m<=w.month).sort((a,b)=>b-a)[0]];
  const reward={STR_BEER:3,STR_VODKA:1,STR_CRACK:3};
  assert(Object.keys(reward).every(k=>items[k]));
  if(!weights?.[E])return null;
  return {type:'goldCrackMonthlyV169',event:E,script:S,month:w.month,bundleIndex:2,reward,fundsDelta:e.funds,
   scoreWindow:[s.minScore,s.maxScore],knownScore:Number.isFinite(w.score)?w.score:null,
   executionOdds:s.executionOdds,eventWeight:weights[E],totalWeight:Object.values(weights).reduce((a,b)=>a+b,0),
   bundleCount:e.randomMultiItemList.length,priorDeliveries:w.generatedEvents?.[E]||0,
   sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:files['Piratez_Events.rul'],
   assumeUnknownScoreInWindow:!Number.isFinite(w.score),assumeSchedulerSelection:true,assumeBundleSelection:true,assumeDelivery:true};
 }
 function apply(w,a){
  if(a.type!=='goldCrackMonthlyV169')return base.apply(w,a);
  try{
   assert.deepEqual(a,candidate(w));
   const z=structuredClone(w);
   for(const [k,n] of Object.entries(a.reward))z.items[k]=(z.items[k]||0)+n;
   z.funds+=a.fundsDelta;assert(Number.isSafeInteger(z.funds)&&z.funds>=0);
   z.generatedEvents[E]=a.priorDeliveries+1;z.v169CrackReceipts=[...(z.v169CrackReceipts||[]),a];
   return {ok:true,world:z,assumed:true,notes:['one separate monthly event selection','raw random multi-item bundle index 2','score window conditional if not known; no rank score credit']};
  }catch(e){return {ok:false,world:w,reason:String(e.message||e)};}
 }
 return {...base,apply,crack:candidate};
}
