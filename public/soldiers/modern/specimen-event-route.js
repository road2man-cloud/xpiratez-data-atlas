// Source-backed fixed specimen event candidates. No event-only or random award is invented.
// Reuse existing eventResearch replay, including campaign/geography and free-award checks.
const routeCache=new WeakMap();
export function fixedSpecimenEventRoutes(data,item,{allowRandomOneOf=false}={}){
 const arr=x=>Array.isArray(x)?x:[];
 if(!data?.itemSupply?.[item]?.exists)return [];
 let ix=routeCache.get(data);
 if(!ix){
  ix=new Map();
  for(const [research,sources] of Object.entries(data.eventResearchSources||data.researchEventSources||{})){
   if(research==='STR_UNAVAILABLE'||!data.researchRules?.[research])continue;
   for(const src of arr(sources)){
    if(typeof src.event!=='string')continue;
    const rows=ix.get(src.event)||[];
    for(const script of arr(src.scripts))
     if(typeof script.script==='string'&&Number(script.executionOdds)!==0)
      rows.push({research,event:src.event,script});
    ix.set(src.event,rows);
   }
  }
  routeCache.set(data,ix);
 }
 const result=[],seen=new Set();
 for(const grant of arr(data.itemSupply[item].eventGrants)){
  const fixed=arr(grant.grants).filter(x=>['every','everyMulti'].includes(x.mode));
  const random=allowRandomOneOf&&arr(grant.grants).some(x=>x.mode==='randomOneOf'&&Number.isSafeInteger(x.choices)&&x.choices>0&&x.choices<=1000000);
  if((!fixed.length&&!random)||fixed.some(x=>!Number.isSafeInteger(x.count)||x.count<=0))continue;
  const quantity=fixed.reduce((n,x)=>n+x.count,0)+(random?1:0);
  if(!Number.isSafeInteger(quantity)||quantity>1000000)continue;
  const scripts=new Set(arr(grant.scriptIds));
  for(const route of ix.get(grant.event)||[]){
   if(!scripts.has(route.script.script))continue;
   const key=JSON.stringify([route.event,route.research,route.script.script]);
   if(seen.has(key))continue;
   seen.add(key);result.push({...route,quantity});
  }
 }
 return result;
}

export function earliestSpecimenEventMonth(script,current){
 if(!Number.isSafeInteger(current)||current<0||script.executionOdds!=null&&Number(script.executionOdds)===0)return null;
 const first=script.firstMonth==null?0:Number(script.firstMonth),last=script.lastMonth==null?-1:Number(script.lastMonth);
 if(!Number.isSafeInteger(first)||!Number.isSafeInteger(last))return null;
 let month=Math.max(current,first,0);
 if(script.mode==='weighted'){
  const weights=(Array.isArray(script.monthWeights)?script.monthWeights:[]).slice().sort((a,b)=>Number(a.month)-Number(b.month));
  if(weights.some(w=>!Number.isSafeInteger(Number(w.month))||!Number.isFinite(Number(w.weight))))return null;
  const selected=weights.filter(w=>Number(w.month)<=month).at(-1);
  if(!selected||Number(selected.weight)<=0){
   const next=weights.find(w=>Number(w.month)>month&&Number(w.weight)>0);
   if(!next)return null;
   month=Number(next.month);
  }
 }
 return last>=0&&month>last?null:month;
}

// Gate order is a planner choice, not a new acquisition rule. Include
// intermediate item acquisition boundaries in addition to before/after.
export function specimenGatePlans(orders,needsItems,{maxExtra=8}={}){
 const plans=orders.map(deps=>({deps,at:deps.length}));
 if(!needsItems)return plans;
 const extra=[],seen=new Set(plans.map(p=>JSON.stringify([p.deps,p.at])));
 for(const deps of orders.slice(0,3)){
  for(const at of [0,Math.max(0,deps.length-1),Math.floor(deps.length/2),1]){
   if(at>=deps.length)continue;
   const key=JSON.stringify([deps,at]);if(seen.has(key))continue;seen.add(key);
   extra.push({deps,at});if(extra.length>=maxExtra)break;
  }
  if(extra.length>=maxExtra)break;
 }
 plans.splice(1,0,...extra);return plans;
}
