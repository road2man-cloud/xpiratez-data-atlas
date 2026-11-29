// A single opt-in, source-checked personnel event scenario.
export function configureFighterEvent(data,events,scripts,items,files){
 const event='STR_MRSHAN_FIGHTER_EVENT',script='STR_MRSHAN_FIGHTER_EVENT_CATPATH',profile='event:'+event;
 const e=events[event],s=scripts[script],p=data.profiles.find(x=>x.id===profile);
 const q=p?.acquisitionEventScripts?.find(x=>x.script===script);
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const medals={STR_NEKO_CLASS_ACE:0};
 const fixed={STR_MRSHAN_FIGHTER_DOCKED:1,STR_MRSHAN_NUCLEAR_BATT:12,STR_MRSHAN_NUCLEAR_BATT_2:6,STR_MRSHAN_SMG:1,STR_MRSHAN_SMG_CLIP:30};
 const selected={STR_NEKO_PEACEMAKER_GEAR:1,STR_MRSHAN_RIFLE:1,STR_MRSHAN_RIFLE_CLIP:30};
 if(!e||!s||!p||!q||!files['Piratez_Events.rul']||
 Object.keys(e).some(k=>!['name','description','background','spawnedPersonType','spawnedPersons','spawnedSoldier','everyMultiItemList','randomMultiItemList','points','timer','timerRandom'].includes(k))||
 !eq(e.spawnedSoldier,{rank:2,armor:'STR_NEKO_ACE_PILOT_SUIT_UC',diary:{commendations:[{commendationName:'STR_NEKO_CLASS_ACE',noun:'NoNoun',decorationLevel:0}]}})||
 e.spawnedPersonType!=='STR_SOLDIER_NEKOMIMI_W'||e.spawnedPersons!==1||!eq(e.everyMultiItemList,fixed)||!Array.isArray(e.randomMultiItemList)||e.randomMultiItemList.length!==8||!eq(e.randomMultiItemList[0],selected)||e.points!==400||e.timer!==60||e.timerRandom!==43400||
 Object.keys(s).some(k=>!['type','oneTimeRandomEvents','firstMonth','researchTriggers','executionOdds'].includes(k))||
 !eq(s.oneTimeRandomEvents,{[event]:100})||s.firstMonth!==15||s.executionOdds!==7||!eq(s.researchTriggers,{STR_FIREFOX_TRANSPORT:true})||
 q.mode!=='oneTimeRandom'||q.firstMonth!==15||q.lastMonth!==null||q.executionOdds!==7||q.oneTimeWeight!==100||q.oneTimeTotal!==100||!eq(q.researchPositive,['STR_FIREFOX_TRANSPORT'])||
 Object.keys(q.otherConditions||{}).length||Object.entries(q).some(([k,v])=>Array.isArray(v)&&k!=='researchPositive'&&v.length)||
 p.sourceType!=='event'||p.sourceId!==event||p.soldierType!==e.spawnedPersonType||p.spawnedPersons!==1||p.rank!==2||p.armor!==e.spawnedSoldier.armor||Object.keys(p.traitCounts||{}).length||Object.keys(p.previousTransformations||{}).length||
 !eq(data.commendationIndex?.STR_NEKO_CLASS_ACE?.bonusLevels,['STR_NEKO_CLASS_ACE_BONUS']))throw Error('fighter-event-source-mismatch');
 const grants={...fixed};
 for(const [k,v] of Object.entries(selected))grants[k]=(grants[k]||0)+v;
 if(Object.entries(grants).some(([k,v])=>!items[k]||!Number.isSafeInteger(v)||v<1))throw Error('fighter-event-reward-mismatch');
 data.campaignAssets.eventCareerOrigins={[profile]:{event,script:q,profile,rank:2,body:p.soldierType,armor:p.armor,medals,items:grants,outcome:0,choiceCount:8,points:400,month:15,sourceSha256:files['Piratez_Events.rul']}};
}
