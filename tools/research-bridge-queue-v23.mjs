export function buildBridgeQueue(gaps,priority,previous){
 const indexed=new Map(priority.rows.map(r=>[r.id,r])),attempted=new Set(previous.attempts.map(a=>a.target));
 const rows=gaps.rows.filter(r=>r.rankedParents.length&&r.category!=='SENTINEL');
 const supported=rows.filter(r=>r.item&&r.supply.length);
 const supportedIds=new Set(supported.map(r=>r.id));
 const gate=rows.filter(r=>!supportedIds.has(r.id)&&['LAB','EVENT_MISSION','AUTO_ZERO','FREE_LOOKUP'].includes(r.category)&&
  (!r.item||r.supply.length||(r.free.length||r.lookup.length||r.events.length)));
 const score=r=>(r.rankedParents[0]?.score??999)*3-(indexed.get(r.id)?.directDependents??0)*2- Math.min(8,indexed.get(r.id)?.withinThreeHops??0)*0.2;
 const order=(a,b)=>Number(attempted.has(a.id))-Number(attempted.has(b.id))||score(a)-score(b)||a.id.localeCompare(b.id,'en');
 supported.sort((a,b)=>score(a)-score(b)||order(a,b));gate.sort(order);
 const queue=[];while(supported.length||gate.length){for(let n=0;n<2&&supported.length;n++)queue.push(supported.shift());for(let n=0;n<3&&gate.length;n++)queue.push(gate.shift());}
 return queue;
}
