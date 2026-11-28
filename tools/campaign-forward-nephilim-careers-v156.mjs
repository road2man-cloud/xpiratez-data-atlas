// V156: target-local forward planner. All state changes use the existing
// transactional campaign action engine; no researched/history flags injected.
import assert from 'node:assert/strict';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const sum=v=>Object.values(v).reduce((a,b)=>a+b,0);
const count=(w,id)=>w.items[id]||0;
const delta=(a,b)=>Object.fromEntries(Object.keys(b).map(k=>[k,b[k]-a[k]]));
const TARGET='STR_NEPHILIM_LEGACY', MEAL='STR_ETHEREAL_MEAL';
export function continueNephilim({world,supply,data,raw,apply,stats,labVerdict,facilityMaterials,purchaseVerdict,maxCalls=900}){
 let w=world, calls=0, limit=maxCalls, phase='initial';
 const actions=[],accepted=[],rejected=[],blocked=[],goals=[],stack=new Set();
 const rules=data.researchRules;
 const t=data.transformations.find(x=>x.id===TARGET);assert(t,'missing transformation');
 assert.deepEqual(t.requiredItems,{[MEAL]:3});
 assert(t.requiresBaseFunc.includes('PSION'));
 const rr=raw.research[TARGET];assert(rr,'missing raw research');
 assert.deepEqual([...A(rr.dependencies)].sort(),[...A(rules[TARGET].dependencies)].sort(),'research dependency drift');
 assert.deepEqual([...A(rr.requiresBaseFunc)].sort(),[...A(rules[TARGET].requiresBaseFunc)].sort(),'research facility drift');
 const baseline=stats(w);
 function enter(key,fn){
  if(stack.has(key)||stack.size>=22||calls>=limit)return false;
  calls++;
  stack.add(key);try{return fn();}finally{stack.delete(key);}
 }
 function attempt(a){
  if(!a||calls>=limit)return false;
  calls++;
  const r=apply(w,a);
  if(!r.ok){rejected.push({phase,action:a,reason:r.reason});return false;}
  const before=w;w=r.world;actions.push(a);
  accepted.push({phase,actionIndex:actions.length-1,type:a.type,addedResearch:[...w.researched].filter(k=>!before.researched.has(k)),assumed:r.assumed===true,notes:r.notes||[]});
  return true;
 }
 function resolve(preferred){
  for(let i=0;i<32&&w.pendingFree;i++){
   const p=w.pendingFree,c=p.sequential?p.choices.slice(0,1):p.choices;
   const id=c.includes(preferred)?preferred:c[0];
   if(!id||!attempt({type:'freeResearch',source:p.source,research:id,assumeOutcome:!p.sequential&&p.choices.length>1}))return false;
  }return !w.pendingFree;
 }
 function direct(id){
  const a=supply.victory(w,id)||supply.award(w,id);
  if(a&&attempt(a)&&resolve(id)&&active(w,id))return true;
  // Indexed mission action must still pass the existing verifier. Check the
  // exact raw deployment reward; never turn a mission topic into lab research.
  for(const route of A(data.missionResearchSources?.[id])){
   if(raw.alienDeployments[route.deployment]?.unlockedResearch!==id)continue;
   for(const s of A(route.scripts)){
    if(!raw.missionScripts[s.script]||Object.keys(s.otherConditions||{}).length)continue;
    if(!A(s.researchPositive).every(k=>active(w,k))||A(s.researchNegative).some(k=>active(w,k)))continue;
    if(attempt({type:'missionResearch',deployment:route.deployment,script:s.script,research:id,assumeOutcome:true})&&resolve(id)&&active(w,id))return true;
   }
  }return active(w,id);
 }
 function facility(func){
  if(w.baseFunctions.has(func))return true;
  return enter('f:'+func,()=>{
   const candidates=Object.entries(raw.facilities).filter(([id,r])=>!w.facilities.has(id)&&!A(r.buildOverFacilities).length&&A(r.provideBaseFunc).includes(func));
   const priority=id=>id==='STR_PSIONIC_LABORATORY'||id==='STR_GDX_LAB'?0:id==='STR_BLACK_TOWER'?1:2;
   candidates.sort((a,b)=>priority(a[0])-priority(b[0])||A(a[1].requires).length-A(b[1].requires).length);
   for(const [id,r] of candidates){
    if(A(r.requires).includes('STR_UNAVAILABLE')||A(r.forbiddenBaseFunc).some(k=>w.baseFunctions.has(k))||A(r.requires).some(k=>A(rules[k]?.requiresBaseFunc).includes(func)))continue;
    if(!A(r.requires).every(k=>research(k))||!A(r.requiresBaseFunc).every(k=>facility(k)))continue;
    let mats;try{mats=facilityMaterials(r);}catch{continue;}
    if(!Object.entries(mats).every(([k,n])=>material(k,n)))continue;
    if(attempt({type:'acquireFacility',id})&&w.baseFunctions.has(func))return true;
   }
   blocked.push({phase,function:func,candidates:candidates.map(([id,r])=>({id,requires:A(r.requires).filter(k=>!active(w,k))}))});return false;
  });
 }
 function material(id,n=1){
  if(count(w,id)>=n)return true;
  return enter('i:'+id,()=>{
   if(!resolve())return false;
   const item=raw.items[id];
   // Use exact fixed manufacturing recipes before quantity-abstracted supply
   // for Ethereal Meals. Record actual input debits and output quantities.
   const recipes=A(data.itemSupply?.[id]?.manufacture).filter(r=>r.id&&r.weight===undefined&&Number.isSafeInteger(r.quantity)&&r.quantity>0);
   if(id!==MEAL){
    const a=supply.action(w,id,n);if(a&&attempt(a)&&count(w,id)>=n)return true;
   }
   if(item?.costBuy>0&&[...A(item.requires),...A(item.requiresBuy)].every(k=>research(k))&&A(item.requiresBuyBaseFunc).every(k=>facility(k))){
    const qty=n-count(w,id);try{purchaseVerdict(w,id,qty,data);if(attempt({type:'acquirePurchase',item:id,count:qty})&&count(w,id)>=n)return true;}catch{}
   }
   for(const r of recipes){
    const src=raw.manufacture[r.id];if(!src||src.randomProducedItems||src.producedItems&&src.producedItems[id]!==r.quantity)continue;
    if(!A(r.requires).every(k=>research(k))||!A(r.requiresBaseFunc).every(k=>facility(k)))continue;
    let qty=Math.ceil((n-count(w,id))/r.quantity);
    if(qty<=0)return true;
    if(!Object.entries(r.requiredItems||{}).every(([k,v])=>material(k,v*qty)))continue;
    while(qty-->0&&count(w,id)<n){
     const before=count(w,id);if(!attempt({type:'manufacture',item:id,recipe:r.id,count:1})||count(w,id)<=before)break;
    }
    if(count(w,id)>=n)return true;
   }
   // No synthetic meal refill: a fixed source action must be independently
   // available for every item, and the report preserves conditional proofs.
   if(id!==MEAL){const a=supply.action(w,id,n);if(a&&attempt(a)&&count(w,id)>=n)return true;}
   blocked.push({phase,item:id,minimum:n,stock:count(w,id),recipes:recipes.map(r=>r.id)});return false;
  });
 }
 function research(id){
  if(active(w,id))return true;
  if(w.disabled.has(id)||!rules[id])return false;
  return enter('r:'+id,()=>{
   const r=rules[id];
   if(!resolve(id))return false;
   const lab=()=>{
    if(!(r.cost>0)||A(r.requires).length||w.researched.has(id)||calls>=limit)return false;
    if(A(r.dependencies).some(k=>!w.researched.has(k))&&![...w.researched].some(k=>A(rules[k]?.unlocks).includes(id)))return false;
    if(r.needItem&&!material(r.neededItem||id))return false;
    if(!A(r.requiresBaseFunc).every(k=>facility(k)))return false;
    const v=labVerdict(w,id,data);
    return v.ok&&attempt({type:'research',id})&&resolve(id)&&active(w,id);
   };
   if(direct(id))return true;
   if(labVerdict(w,id,data).ok&&lab())return true;
   // Complete prerequisites in their declared order; auto topics are not
   // manually granted. Recheck after each actual transition.
   for(const k of A(r.dependencies)){if(!active(w,k))research(k);if(active(w,id))return true;}
   if(lab()||direct(id))return true;
   const donors=[];
   for(const [src,d] of Object.entries(rules)){
    if(src===id||w.disabled.has(src))continue;
    if(A(d.getOneFree).includes(id))donors.push({src,gate:null});
    for(const [gate,ids] of Object.entries(d.getOneFreeProtected||{}))if(A(ids).includes(id))donors.push({src,gate});
   }
   donors.sort((a,b)=>Number(active(w,b.src))-Number(active(w,a.src))||Number(!a.gate)-Number(!b.gate));
   for(const {src,gate} of donors){
    if(gate&&!active(w,gate)&&!research(gate))continue;
    if(!active(w,src)&&!research(src))continue;
    if(active(w,id))return true;
    const d=rules[src];if(d.needItem&&!material(d.neededItem||src))continue;
    if(!A(d.requiresBaseFunc).every(k=>facility(k)))continue;
    if(labVerdict(w,src,data,{repeat:true}).ok&&attempt({type:'repeatResearch',id:src,assumeAvailability:true})&&resolve(id)&&active(w,id))return true;
   }
   // Unlock routes and indexed mission prerequisites are attempted only by
   // regular research; zero-cost topics must be completed by the engine.
   for(const [src,d] of Object.entries(rules))if(A(d.unlocks).includes(id)&&!active(w,src)&&!stack.has('r:'+src)){
    research(src);if(active(w,id)||lab())return true;
   }
   for(const route of A(data.missionResearchSources?.[id]))for(const s of A(route.scripts).slice(0,3)){
    if(Object.keys(s.otherConditions||{}).length)continue;
    if(A(s.researchPositive).every(k=>research(k))&&direct(id))return true;
   }
   if(active(w,id)||lab()||direct(id))return true;
   blocked.push({phase,research:id,cost:r.cost,missingDependencies:A(r.dependencies).filter(k=>!active(w,k)),missingFunctions:A(r.requiresBaseFunc).filter(k=>!w.baseFunctions.has(k)),donors});return false;
  });
 }
 function goal(label,fn){phase=label;const before=actions.length,c0=calls;limit=calls+maxCalls;const ok=fn();goals.push({label,ok:!!ok,actions:actions.length-before,calls:calls-c0,budget:maxCalls});}
 // Parallel requirements are independent; successful partial work is retained.
 goal('meal-research',()=>research(MEAL));
 goal('psion-facility',()=>facility('PSION'));
 goal('meal-stock',()=>material(MEAL,t.requiredItems[MEAL]));
 goal('gdx-134',()=>research('STR_GDX_134'));
 goal('bio-facility',()=>facility('BIO'));
 goal('nephilim-research',()=>research(TARGET));
 const pre=stats(w);
 const missing={research:A(t.requires).filter(k=>!active(w,k)),functions:A(t.requiresBaseFunc).filter(k=>!w.baseFunctions.has(k)),items:Object.entries(t.requiredItems||{}).filter(([k,n])=>count(w,k)<n).map(([id,n])=>({id,required:n,stock:count(w,id)}))};
 let transformed=false;
 if(!missing.research.length&&!missing.functions.length&&!missing.items.length){
  phase='nephilim-transform';limit=calls+10;
  transformed=attempt({type:'transform',soldier:'origin',transform:TARGET})&&w.soldiers.find(s=>s.id==='origin')?.state.history.has(TARGET);
 }
 const final=stats(w);
 return {world:w,actions,report:{policy:'branch-local-nephilim-v156',conditionalModel:true,gameCertified:false,baseline,preTransform:pre,final,delta:delta(baseline.permanentStats,final.permanentStats),transformDelta:delta(pre.permanentStats,final.permanentStats),finalSum:sum(final.permanentStats),transformed:!!transformed,missing,goals,accepted,rejected,blocked,calls,maxCallsPerGoal:maxCalls,history:[...w.soldiers.find(s=>s.id==='origin').state.history],completedResearch:[...w.researched].sort(),disabledResearch:[...w.disabled].sort(),functions:[...w.baseFunctions].sort(),mealStock:count(w,MEAL)}};
}
