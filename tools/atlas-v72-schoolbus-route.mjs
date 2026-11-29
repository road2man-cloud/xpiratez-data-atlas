// Source-bound, single-use schoolbus event. Full fixed reward bundle, no injected research.
export function buildSchoolbusRoute(data,events,scripts,items,files){
 const event='STR_SCHOOLBUS_EVENT',e=events[event],s=scripts[event];
 const expected=['STR_SCHOOLBUS_ITEM',...Array(7).fill('STR_GNOME'),'STR_HUMAN_NOBLEWOMAN','STR_OLD_BOOKS','STR_SCHOOL_BOOKS_ITEM',...Array(3).fill('STR_LONGEVITY_SERUM')];
 if(files['Piratez_Events.rul']!=='00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6'||!e||!s||
 Object.keys(e).some(k=>!['name','description','background','everyItemList','music','timer','timerRandom'].includes(k))||
 Object.keys(s).some(k=>!['type','oneTimeRandomEvents','firstMonth','researchTriggers','executionOdds'].includes(k))||
 JSON.stringify(e.everyItemList)!==JSON.stringify(expected)||e.timer!==20000||e.timerRandom!==15000||
 JSON.stringify(s.oneTimeRandomEvents)!==JSON.stringify({[event]:100})||s.firstMonth!==0||s.executionOdds!==75||
 JSON.stringify(s.researchTriggers)!==JSON.stringify({STR_REJECT_THE_POWER:true})||expected.some(k=>!items[k]))
 throw Error('schoolbus-source-mismatch');
 const indexed=data.itemSupply?.STR_OLD_BOOKS?.eventGrants?.find(x=>x.event===event);
 if(!indexed?.scriptIds?.includes(event)||!indexed.grants.some(x=>x.mode==='every'&&x.count===1))throw Error('schoolbus-index-mismatch');
 const grants={};for(const k of expected)grants[k]=(grants[k]||0)+1;
 return {event,items:grants,funds:0,points:0,script:{script:event,mode:'oneTimeRandom',oneTimeEarlier:[],oneTimeWeight:100,oneTimeTotal:100,firstMonth:0,lastMonth:null,executionOdds:75,researchPositive:['STR_REJECT_THE_POWER'],researchNegative:[],otherConditions:{}},sourceSha256:files['Piratez_Events.rul']};
}
