// Month-five mixed reward, checked against the pinned index and raw rules.
export function buildSorceressRoute(data,events,scripts,items,files){
 const event='STR_WASTELAND_SORCERESS',e=events[event],s=scripts[event],r=data.researchRules[event];
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const fixed=['STR_QUARTERSTAFF','STR_MONEY_PURSE','STR_ESOTERICA','STR_MEDALLION','STR_MAGE_ROBE','STR_LINGERIE'];
 const indexed=data.eventResearchSources?.[event]?.find(x=>x.event===event&&x.choiceCount===1)?.scripts?.find(x=>x.script===event);
 const itemRoute=data.itemSupply?.STR_LINGERIE?.eventGrants?.find(x=>x.event===event);
 if(!e||!s||!r||!indexed||!files['Piratez_Events.rul']||
 Object.keys(e).some(k=>!['name','description','background','researchList','everyItemList','music','interruptResearch','timer','timerRandom'].includes(k))||
 Object.keys(s).some(k=>!['type','eventWeights','minDifficulty','firstMonth','researchTriggers','executionOdds'].includes(k))||
 !eq(e.researchList,[event])||e.interruptResearch!==event||!eq(e.everyItemList,fixed)||e.timer!==60||e.timerRandom!==43400||
 !eq(s.eventWeights,{0:{[event]:100}})||s.minDifficulty!==1||s.firstMonth!==5||s.executionOdds!==23||!eq(s.researchTriggers,{STR_WEIRDNESS:true,[event]:false})||
 indexed.mode!=='weighted'||!eq(indexed.monthWeights,[{month:0,weight:100,totalWeight:100}])||indexed.firstMonth!==5||indexed.lastMonth!==null||indexed.executionOdds!==23||
 !eq(indexed.researchPositive,['STR_WEIRDNESS'])||!eq(indexed.researchNegative,[event])||!eq(indexed.otherConditions,{minDifficulty:1})||
 !eq(itemRoute?.grants,[{mode:'every',count:1}])||!itemRoute.scriptRoutes.some(x=>eq(x,indexed))||
 r.lookup||r.unlocks.length||r.getOneFree.length||Object.keys(r.getOneFreeProtected).length||fixed.some(k=>!items[k]))throw Error('sorceress-route-source-mismatch');
 for(const [k,v] of Object.entries(indexed))if(Array.isArray(v)&&!['monthWeights','researchPositive','researchNegative'].includes(k)&&v.length)throw Error('sorceress-route-extra-condition:'+k);
 return {event,research:event,script:indexed,items:Object.fromEntries(fixed.map(k=>[k,1])),points:0,interruptResearch:event,requiredMonth:5,priorEvent:'STR_DELINQUENT_SCHOOL_GOOD',timer:e.timer,timerRandom:e.timerRandom,sourceSha256:files['Piratez_Events.rul']};
}
