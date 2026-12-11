// Indexed item-only event evidence and conditional occurrence replay.
import {eventScriptVerdict} from './event-chronology.js';
const cache=new WeakMap();
export function itemOnlyEventIndex(data){
 if(cache.has(data))return cache.get(data);
 const arr=x=>Array.isArray(x)?x:[],excluded=new Set(),routes=new Map();
 const researchSources=data.eventResearchSources||data.researchEventSources||{};
 // OXCE 8.7.1: item transfer precedes the independent research draw.
 // Verified single-award v.o2 events: event-chunks/5.json.gz and /6.json.gz.
 const settledSources=new Map();
 for(const [event,topic] of [
  ['STR_GOLD_MYSTERIOUS_CAVE_STORAGE','STR_LOOTBOX_SCAVENGING'],
  ['STR_GDX_EVENT_MONSTER_IN_MY_BED','STR_GDX_070']
 ]){
  const sources=Object.entries(researchSources).flatMap(([research,rows])=>
   arr(rows).filter(x=>x.event===event).map(source=>({research,source})));
  const rule=data.researchRules?.[topic],entry=sources[0];
  if(sources.length===1&&entry.research===topic&&
     entry.source.resultMode==='oneRandomResearch'&&entry.source.choiceCount===1&&
     rule?.repeatable===false&&Array.isArray(rule.getOneFree)&&!rule.getOneFree.length&&
     rule.getOneFreeProtected&&Object.keys(rule.getOneFreeProtected).length===0)
   settledSources.set(event,{topic,source:entry.source});
 }
 for(const sources of Object.values(researchSources))
  for(const r of arr(sources))if(r?.event)excluded.add(r.event);
 for(const s of Object.values(data.itemSupply||{}))for(const g of arr(s?.eventGrants))
  if(arr(g.directResearchAwards).length)excluded.add(g.event);
 for(const [item,s] of Object.entries(data.itemSupply||{})){
  if(!s?.exists)continue;
  for(const g of arr(s.eventGrants)){
   const entry=settledSources.get(g.event),topic=entry?.topic;
   const settled=!!entry&&
    (g.directResearchAwards==null||Array.isArray(g.directResearchAwards)&&g.directResearchAwards.every(id=>id===topic));
   if(typeof g.event!=='string'||!settled&&(excluded.has(g.event)||!Array.isArray(g.directResearchAwards)||g.directResearchAwards.length))continue;
   const fixed=arr(g.grants).filter(x=>['every','everyMulti'].includes(x.mode));
   const random=arr(g.grants).some(x=>x.mode==='randomOneOf'&&Number.isSafeInteger(x.choices)&&x.choices>0&&x.choices<=1000000);
   if((!fixed.length&&!random)||fixed.some(x=>!Number.isSafeInteger(x.count)||x.count<1))continue;
   const qty=fixed.reduce((n,x)=>n+x.count,0);
   if(!Number.isSafeInteger(qty)||qty>1000000)continue;
   for(const script of settled?arr(entry.source.scripts):arr(g.scriptRoutes)){
    if(typeof script?.script!=='string'||!arr(g.scriptIds).includes(script.script)||Number(script.executionOdds)===0)continue;
    const key=JSON.stringify([g.event,script.script]),old=routes.get(key);
    if(old?.conflict)continue;
    if(old&&JSON.stringify(old.script)!==JSON.stringify(settled?{...script,settledResearch:topic}:script)){routes.set(key,{conflict:true});continue;}
    const row=old||{event:g.event,script:settled?{...script,settledResearch:topic}:script,items:{}};
    if(qty)row.items[item]=Math.max(row.items[item]||0,qty);
    if(random)row.randomItems=[...new Set([...(row.randomItems||[]),item])];
    routes.set(key,row);
   }
  }
 }
 const result=[...routes.values()].filter(x=>!x.conflict);
 cache.set(data,result);return result;
}

export function itemOnlyEventScript(data,event,script){
 return itemOnlyEventIndex(data).find(r=>r.event===event&&r.script.script===script)?.script||null;
}

// Only explicitly weighted scripts can recur; shared chronology still checks gates.
export function canReplayItemOnlyEvent(world,event,script){
 const n=Number(world.generatedEvents?.[event]||0);
 return (!script?.settledResearch||world.researched?.has(script.settledResearch)&&!world.disabled?.has(script.settledResearch))&&
  world.generatedEvents!=null&&Number.isSafeInteger(n)&&n>=0&&
  n<1000000&&(n===0||script?.mode==='weighted');
}

export function applyItemOnlyEvent(world,step,data,verdict=eventScriptVerdict,clone=structuredClone){
 const fail=reason=>({ok:false,world,reason});
 if(world.pendingFree)return fail('무료 지급 처리 전 이벤트 발생 불가');
 const script=itemOnlyEventScript(data,step.event,step.script);
 if(!script||step.assumeOutcome!==true)return fail('연구 지급 없는 색인 아이템 이벤트의 원본 근거 또는 발생 가정 없음');
 if(world.generatedEvents==null)return fail('이벤트 발생 이력 미확인');
 if(script.settledResearch&&(!world.researched?.has(script.settledResearch)||world.disabled?.has(script.settledResearch)))
  return fail('이벤트 연구 지급분이 미완료 또는 비활성: '+script.settledResearch);
 if(!canReplayItemOnlyEvent(world,step.event,script))return fail('일회성 또는 반복 근거 없는 아이템 이벤트 중복 발생 차단');
 const triggerItems=world.otherItems==null?null:{...world.otherItems};
 if(triggerItems)for(const [id,count] of Object.entries(world.items||{}))triggerItems[id]=Number(triggerItems[id]||0)+Number(count||0);
 const judgment=verdict({...script,eventId:step.event},{...world,triggerItems,triggerFacilities:world.globalFacilities??null},{mode:'current'});
 if(judgment.kind==='blocked')return fail(judgment.blocked.join('; '));
 if(!['eligible','conditional'].includes(judgment.kind))return fail('이벤트 조건 미확인');
 const next=clone(world);next.generatedEvents[step.event]=Number(world.generatedEvents[step.event]||0)+1;
 return {ok:true,world:next,assumed:true,notes:['연구 지급 없는 원본 아이템 이벤트 발생 가정: '+step.event,...(judgment.pending||[]),...(judgment.unknown||[]),'아이템은 별도 보상 수령 단계에서만 반영; 다른 부수 효과·실제 스케줄러는 미검증']};
}
