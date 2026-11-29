// V4.34: targeted finite sample acquisition and free-reward scheduling.
// No research flags or inventory are injected; every edge uses V3/V4.28.
import assert from "node:assert/strict";
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const arr=x=>Array.isArray(x)?x:[];
export function createTargetAcquisition(data,engine){
 const rules=data.researchRules;
 const rewards=(w,id)=>{
  const r=rules[id];if(!r)return [];
  return [...arr(r.getOneFree),...Object.entries(r.getOneFreeProtected||{}).filter(([k])=>w.researched.has(k)).flatMap(([,v])=>arr(v))];
 };
 function settle(state,preferred=[]){
  let s=state;
  for(let i=0;i<50;i++){
   if(!s.world.pendingFree&&!s.world.forwardDeliveries?.length)return s;
   const choices=engine.options(s).choices;
   assert(choices.length,"UNRESOLVED_PENDING_REWARD");
   const chosen=preferred.map(k=>choices.find(o=>o.action.research===k)).find(Boolean)||choices[0];
   s=engine.advance(s,chosen.action);
  }
  throw Error("SETTLEMENT_LIMIT");
 }
 function direct(s,id,type="research",preferred=[]){
  if(type==="research"&&active(s.world,id))return s;
  const o=engine.options(s).choices.find(o=>o.action.type===type&&o.action.id===id);
  return o?settle(engine.advance(s,o.action),preferred):s;
 }
 function obtain(initial,target,{maxActions=10,sourceOrder=[],allowRandom=true}={}){
  let s=settle(initial,[target]),attempts=[],used=new Set();
  assert(rules[target]&&Number.isInteger(maxActions)&&maxActions>0);
  const targetItem=rules[target].needItem?(rules[target].neededItem||target):null;
  const sourceScore=id=>{const i=sourceOrder.indexOf(id);return i<0?0:20-i;};
  function rank(o){
   const a=o.action,e=o.evidence||{},w=s.world,id=a.id;
   if(a.research===target&&["eventResearch","missionResearch"].includes(a.type))return 100;
   if(id===target&&a.type==="research")return 1000;
   if(["research","repeatResearch"].includes(a.type)&&rewards(w,id).includes(target))return 200+sourceScore(id);
   const output=Object.assign({},e.items,e.outputs,e.fixed,e.random);
   if(a.type==="sourceBuySample"&&id===targetItem)return 120;
   if(targetItem&&Number(output[targetItem]||0)>0)return 110;
   // Acquire a concrete source that can grant the requested free reward.
   let best=0;
   for(const item of Object.keys(output)){
    if(Number(output[item])<=0||!rules[item]?.needItem||!rewards(w,item).includes(target)||w.disabled.has(item))continue;
    if(Number(w.items[item]||0)>0)continue;
    best=Math.max(best,60+sourceScore(item));
   }
   if(a.type==="sourceBuySample"&&rewards(w,id).includes(target)&&!w.disabled.has(id)&&!(w.items[id]>0))best=Math.max(best,65+sourceScore(id));
   return best;
  }
  for(let n=0;n<maxActions&&!active(s.world,target);n++){
   const opts=engine.options(s).choices.map(o=>({o,score:rank(o)})).filter(x=>x.score>0&&!used.has(JSON.stringify(x.o.action))&&(allowRandom||!x.o.action.assumeOutcome)).sort((a,b)=>b.score-a.score||JSON.stringify(a.o.action).localeCompare(JSON.stringify(b.o.action)));
   if(!opts.length)break;
   let changed=false;
   for(const {o} of opts){
    const key=JSON.stringify(o.action);used.add(key);
    try{const next=settle(engine.advance(s,o.action),[target]);attempts.push({action:o.action,result:"APPLIED",added:next.steps.length-s.steps.length});s=next;changed=true;break;}
    catch(e){attempts.push({action:o.action,result:"REJECTED",reason:e.message});}
   }
   if(!changed)break;
  }
  return {state:s,status:active(s.world,target)?"REACHED":"OPEN",target,attempts};
 }
 return {settle,direct,obtain};
}
