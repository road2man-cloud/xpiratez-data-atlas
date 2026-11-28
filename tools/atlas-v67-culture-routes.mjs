// Source-checked cultural supply event; never inject individual samples.
export function buildCultureRoutes(data,events,scripts,items,files){
 const event='STR_VOLLEYBALL_MATCH',id='STR_VOLLEYBALL_MATCH';
 const e=events[event],s=scripts[id];
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const grants={STR_PORN:3,STR_GLAMOUR:3};
 const route=data.itemSupply?.STR_GLAMOUR?.eventGrants?.find(x=>x.event===event)?.scriptRoutes?.find(x=>x.script===id);
 const alternate=data.itemSupply?.STR_PORN?.eventGrants?.find(x=>x.event===event)?.scriptRoutes?.find(x=>x.script===id);
 const eventKeys=['name','description','background','everyItemList','points','timer','timerRandom'];
 const scriptKeys=['type','eventWeights','firstMonth','researchTriggers','facilityTriggers','executionOdds'];
 if(!e||!s||!route||!same(route,alternate)||!files['Piratez_Events.rul']||
 Object.keys(e).some(k=>!eventKeys.includes(k))||Object.keys(s).some(k=>!scriptKeys.includes(k))||
 !same(e.everyItemList,['STR_PORN','STR_PORN','STR_PORN','STR_GLAMOUR','STR_GLAMOUR','STR_GLAMOUR'])||
 e.points!==125||e.timer!==60||e.timerRandom!==43400||
 s.firstMonth!==0||s.executionOdds!==23||!same(s.eventWeights,{0:{[event]:100}})||
 !same(s.researchTriggers,{STR_GYMNASTICS:true})||!same(s.facilityTriggers,{STR_HANGAR:true})||
 route.mode!=='weighted'||route.firstMonth!==0||route.lastMonth!==null||route.executionOdds!==23||
 !same(route.monthWeights,[{month:0,weight:100,totalWeight:100}])||
 !same(route.researchPositive,['STR_GYMNASTICS'])||!same(route.facilityPositive,['STR_HANGAR'])||
 Object.keys(grants).some(k=>!items[k]))throw Error('culture-event-source-mismatch');
 for(const [k,v] of Object.entries(route))if(Array.isArray(v)&&k!=='monthWeights'&&k!=='researchPositive'&&k!=='facilityPositive'&&v.length)throw Error('culture-event-extra-index-condition:'+k);
 if(Object.keys(route.otherConditions||{}).length)throw Error('culture-event-other-condition');
 return [{event,script:route,items:grants,funds:0,points:125,sourceSha256:files['Piratez_Events.rul']}];
}

// One distinct outcome of a later monthly evaluation, never a second draw
// of the sports script in the original month.
export function buildSchoolRoute(data,events,scripts,items,files){
 const event='STR_DELINQUENT_SCHOOL_GOOD',research='STR_PINUP_002',id='STR_DELINQUENT_SCORE';
 const e=events[event],s=scripts[id],r=data.researchRules[research];
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const indexed=data.eventResearchSources?.[research]?.find(x=>x.event===event&&x.resultMode==='oneRandomResearch'&&x.choiceCount===58)?.scripts?.find(x=>x.script===id);
 const itemRoute=data.itemSupply?.STR_GOVT_CORPSE?.eventGrants?.find(x=>x.event===event);
 const weights=Object.entries(s?.eventWeights||{}).map(([month,v])=>({month:Number(month),weight:v[event]??0,totalWeight:Object.values(v).reduce((a,b)=>a+b,0)})).sort((a,b)=>a.month-b.month);
 if(!e||!s||!r||!indexed||!items.STR_GOVT_CORPSE||!files['Piratez_Events.rul']||
 Object.keys(e).some(k=>!['name','description','background','researchList','everyItemList','timer','timerRandom'].includes(k))||
 Object.keys(s).some(k=>!['type','eventWeights','firstMonth','researchTriggers','minScore','maxScore','executionOdds'].includes(k))||
 !same(e.everyItemList,['STR_GOVT_CORPSE'])||e.timer!==1000||e.timerRandom!==42000||
 !Array.isArray(e.researchList)||e.researchList.length!==58||new Set(e.researchList).size!==58||!e.researchList.includes(research)||
 s.firstMonth!==1||s.executionOdds!==85||s.minScore!==-300||s.maxScore!==999||!same(s.researchTriggers,{STR_SCHOOLING_1:true})||
 !same(weights,indexed.monthWeights)||!same(weights,[{month:0,weight:100,totalWeight:1000}])||
 indexed.firstMonth!==1||indexed.lastMonth!==null||indexed.executionOdds!==85||indexed.mode!=='weighted'||
 !same(indexed.researchPositive,['STR_SCHOOLING_1'])||!same(indexed.otherConditions,{minScore:-300,maxScore:999})||
 !same(itemRoute?.grants,[{mode:'every',count:1}])||!itemRoute.scriptRoutes?.some(x=>same(x,indexed))||
 r.lookup||r.unlocks.length||r.getOneFree.length||Object.keys(r.getOneFreeProtected).length)throw Error('school-event-source-mismatch');
 for(const [k,v] of Object.entries(indexed))if(Array.isArray(v)&&!['monthWeights','researchPositive'].includes(k)&&v.length)throw Error('school-event-extra-index-condition:'+k);
 return {event,research,script:indexed,items:{STR_GOVT_CORPSE:1},points:0,interruptResearch:null,requiredMonth:2,priorEvent:'STR_DELINQUENT_SPORTS_BAD',timer:e.timer,timerRandom:e.timerRandom,sourceSha256:files['Piratez_Events.rul']};
}
