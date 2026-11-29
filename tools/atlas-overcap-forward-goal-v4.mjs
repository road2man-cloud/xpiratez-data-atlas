// V4.29: bounded goal-directed forward search. Reverse links rank actions;
// only the existing forward verifier can actually grant research or supplies.
import assert from "node:assert/strict";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const arr=x=>Array.isArray(x)?x:[];
const pairs=x=>Object.entries(x||{});
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
export function createGoalGuide(data){
 const rules=data.researchRules,reverse=new Map();
 for(const [src,r] of pairs(rules)){
  const links=[...arr(r.unlocks),...arr(r.getOneFree),...(r.lookup?[r.lookup]:[]),...arr(r.reenables)];
  for(const [guard,ids] of pairs(r.getOneFreeProtected))for(const id of arr(ids)){
   if(!reverse.has(id))reverse.set(id,[]);reverse.get(id).push({src,guard});
  }
  for(const id of links){if(!reverse.has(id))reverse.set(id,[]);reverse.get(id).push({src});}
 }
 const catalog=data.forwardSupply;
 function relevant(w,goal,maxDepth=7){
  const distances=new Map(),queue=[];
  function add(kind,id,depth){
   if(typeof id!=="string"||!id||depth>maxDepth)return;
   if(kind==="r"&&(active(w,id)||!rules[id]))return;
   if(kind==="i"&&(w.items[id]||0)>0)return;
   if(kind==="f"&&w.facilities.has(id)||kind==="b"&&w.baseFunctions.has(id))return;
   const key=kind+":"+id;if((distances.get(key)??Infinity)<=depth)return;
   distances.set(key,depth);queue.push({kind,id,depth});
  }
  const addAll=(kind,ids,depth)=>arr(ids).forEach(id=>add(kind,id,depth));
  const script=(s,d)=>{addAll("r",s.researchPositive,d);addAll("i",s.itemPositive,d);addAll("f",s.facilityPositive,d);};
  add("r",goal,0);
  for(let i=0;i<queue.length;i++){
   const {kind,id,depth}=queue[i],d=depth+1;if(depth>=maxDepth)continue;
   if(kind==="r"){
    const r=rules[id];addAll("r",r.requires,d);addAll("r",r.dependencies,d);addAll("b",r.requiresBaseFunc,d);
    if(r.needItem)add("i",r.neededItem||id,d);
    for(const link of reverse.get(id)||[]){add("r",link.src,d);if(link.guard)add("r",link.guard,d);}
    for(const src of [...arr(data.eventResearchSources?.[id]),...arr(data.missionResearchSources?.[id])]){
     for(const s of arr(src.scripts))script(s,d);
    }
   }else if(kind==="i"){
    const s=data.itemSupply?.[id];
    if(!s)continue;
    addAll("r",s.buyRequires,d);addAll("r",s.generalRequires,d);addAll("b",s.buyRequiresBaseFunc,d);
    for(const g of arr(s.researchGrants))add("r",g.research,d);
    for(const m of [...arr(s.manufacture),...arr(s.randomManufacture)]){
     add("m",m.id,depth);addAll("r",m.requires,d);addAll("b",m.requiresBaseFunc,d);for(const k of Object.keys(m.requiredItems||{}))add("i",k,d);
    }
    for(const e of arr(s.eventGrants)){add("e",e.event,depth);for(const sc of arr(catalog.events[e.event]?.scripts))script(sc,d);}
   }else if(kind==="b"){
    for(const f of Object.values(catalog.facilities))if(arr(f.provides).includes(id))add("f",f.id,d);
   }else if(kind==="f"){
    const f=catalog.facilities[id];if(f){addAll("r",f.research,d);addAll("b",f.requires,d);}
   }
  }
  return distances;
 }
 function rank(w,goal,options){
  const distances=relevant(w,goal),weight=(kind,id)=>distances.has(kind+":"+id)?100/(1+distances.get(kind+":"+id)):0;
  const score=o=>{
   const a=o.action,r=rules[a.id],ev=o.evidence||{};
   // Settling pending rewards/deliveries is mandatory in the base engine.
   if(a.type==="freeResearch")return 1000+weight("r",a.research);
   if(a.type==="sourceResearchDelivery")return 1000+weight("i",a.item);
   if(a.type==="sourceBuildFacility")return weight("f",a.id)+Math.max(0,...arr(ev.provides).map(id=>weight("b",id)));
   if(a.type==="sourceBuySample")return weight("i",a.id);
   if(a.type==="sourceManufactureItem"||a.type==="sourceRandomManufacture")return Math.max(weight("m",a.id),...Object.keys({...ev.outputs,...ev.fixed,...ev.random}).map(id=>weight("i",id)));
   if(a.type==="sourceEventItems")return weight("e",a.event);
   if(a.type==="advanceMonth")return 1;
   const id=a.research||a.id;
   let v=weight("r",id);
   if(r){
    v=Math.max(v,...[...arr(r.unlocks),...arr(r.getOneFree),...(r.lookup?[r.lookup]:[]),...arr(r.reenables)].map(k=>weight("r",k)*0.95));
    if(arr(r.disables).includes(goal))return -1;
   }
   return v;
  };
  return options.map(option=>({option,score:score(option)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||JSON.stringify(a.option.action).localeCompare(JSON.stringify(b.option.action)));
 }
 function blockers(w,goal){
  const distances=relevant(w,goal);
  return [...distances].filter(([k])=>k.startsWith("r:")).sort((a,b)=>a[1]-b[1]).slice(0,60).map(([key,depth])=>{
   const id=key.slice(2),r=rules[id];return {id,depth,disabled:w.disabled.has(id),missingDependencies:arr(r.dependencies).filter(k=>!w.researched.has(k)),missingRequires:arr(r.requires).filter(k=>!active(w,k)),missingItem:r.needItem&&!(w.items[r.neededItem||id]>0)?r.neededItem||id:null,missingFunctions:arr(r.requiresBaseFunc).filter(k=>!w.baseFunctions.has(k)),reenableSources:Object.entries(rules).filter(([,x])=>arr(x.reenables).includes(id)).map(([k])=>k)};
  });
 }
 function search(engine,initial,goal,{maxExpanded=24,beam=3}={}){
  assert(rules[goal]&&Number.isSafeInteger(maxExpanded)&&maxExpanded>0&&Number.isSafeInteger(beam)&&beam>0);
  const open=[initial],seen=new Set([exactStateHash([initial.firstRoot,initial.world])]),errors=[];
  let expanded=0,generated=1,omitted=0,best=initial;
  const initialRelevant=relevant(initial.world,goal);
  const progress=s=>[...initialRelevant].reduce((sum,[k,d])=>{
   const id=k.slice(2),w=s.world,kind=k[0];const done=kind==="r"?active(w,id):kind==="i"?(w.items[id]||0)>0:kind==="b"?w.baseFunctions.has(id):kind==="f"?w.facilities.has(id):false;
   return sum+(done?100/(1+d):0);
  },0);
  while(open.length&&expanded<maxExpanded){
   open.sort((a,b)=>progress(b)-progress(a)||a.steps.length-b.steps.length);
   const s=open.shift();
   if(progress(s)>progress(best))best=s;
   if(active(s.world,goal))return {status:"REACHED",goal,state:s,expanded,generated,omitted,errors,blockers:[]};
   expanded++;
   const ranked=rank(s.world,goal,engine.options(s).choices);
   omitted+=Math.max(0,ranked.length-beam);
   for(const {option} of ranked.slice(0,beam)){
    try{
     const next=engine.advance(s,option.action);
     const hash=exactStateHash([next.firstRoot,next.world]);if(seen.has(hash))continue;
     seen.add(hash);generated++;
     if(active(next.world,goal))return {status:"REACHED",goal,state:next,expanded,generated,omitted,errors,blockers:[]};
     open.push(next);
    }catch(e){errors.push({action:option.action,reason:e.message});}
   }
  }
  return {status:"OPEN",goal,state:best,expanded,generated,omitted,errors,blockers:blockers(best.world,goal)};
 }
 return {search,rank,relevant,blockers};
}
