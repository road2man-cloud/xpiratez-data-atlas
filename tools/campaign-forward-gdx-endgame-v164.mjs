// V164: forward GDX 129-134 and Nephilim continuation.
// All awards are resolved through the existing campaign research engine.
import assert from 'node:assert/strict';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const count=(w,k)=>Number(w.items?.[k]||0);
const sum=v=>Object.values(v).reduce((a,b)=>a+b,0);
const delta=(a,b)=>Object.fromEntries(Object.keys(b).map(k=>[k,b[k]-a[k]]));
export function continueGdxEndgameV164({world,supply,data,raw,apply,stats,labVerdict,maxCalls=260}){
 let w=world,calls=0,limit=maxCalls,phase='initial';
 const actions=[],accepted=[],rejected=[],blocked=[],goals=[],stack=new Set();
 const rules=data.researchRules;
 const transform=data.transformations.find(x=>x.id==='STR_NEPHILIM_LEGACY');
 assert(transform,'missing Nephilim transformation');
 assert.deepEqual(transform.requiredItems,{STR_ETHEREAL_MEAL:3});
 const baseline=stats(w);
 function attempt(a){
  if(!a||calls>=limit)return false;
  calls++;
  const r=apply(w,a);
  if(!r.ok){rejected.push({phase,action:a,reason:r.reason});return false;}
  const before=w;w=r.world;actions.push(a);
  accepted.push({phase,actionIndex:actions.length-1,type:a.type,
   addedResearch:[...w.researched].filter(k=>!before.researched.has(k)),
   addedItems:Object.fromEntries(Object.entries(w.items).filter(([k,n])=>n>(before.items[k]||0)).map(([k,n])=>[k,n-(before.items[k]||0)])),
   assumed:r.assumed===true,notes:r.notes||[]});
  return true;
 }
 function resolve(preferred){
  for(let i=0;i<40&&w.pendingFree;i++){
   const p=w.pendingFree,choices=p.sequential?p.choices.slice(0,1):p.choices;
   const id=choices.includes(preferred)?preferred:choices[0];
   if(!id||!attempt({type:'freeResearch',source:p.source,research:id,assumeOutcome:!p.sequential&&p.choices.length>1}))return false;
  }return !w.pendingFree;
 }
 function material(id,n=1){
  if(count(w,id)>=n)return true;
  const a=supply.action?.(w,id,n);
  if(a&&attempt(a)&&count(w,id)>=n)return true;
  blocked.push({phase,item:id,minimum:n,stock:count(w,id)});return false;
 }
 function repeat(src,target){
  if(active(w,target))return true;
  if(!active(w,src)||!w.researched.has(src))return false;
  if(!resolve())return false;
  const v=labVerdict(w,src,data,{repeat:true});
  if(!v.ok){blocked.push({phase,repeatSource:src,target,reason:v.reason});return false;}
  return attempt({type:'repeatResearch',id:src,assumeAvailability:true})&&resolve(target)&&active(w,target);
 }
 function direct(id){
  const a=supply.victory?.(w,id)||supply.award?.(w,id);
  if(a&&attempt(a)&&resolve(id)&&active(w,id))return true;
  return active(w,id);
 }
 function quickAward(id){
  if(active(w,id)||w.pendingFree||w.disabled.has(id))return active(w,id);
  const donors=Object.entries(rules).filter(([src,r])=>active(w,src)&&src!==id&&
   (A(r.getOneFree).includes(id)||Object.entries(r.getOneFreeProtected||{}).some(([g,ids])=>active(w,g)&&A(ids).includes(id))));
  donors.sort((a,b)=>Number(!!a[1].needItem)-Number(!!b[1].needItem));
  for(const [src,r] of donors.slice(0,20)){
   if(r.needItem&&!material(r.neededItem||src,1))continue;
   if(!A(r.requiresBaseFunc).every(k=>w.baseFunctions.has(k)))continue;
   const v=labVerdict(w,src,data,{repeat:true});
   if(v.ok&&attempt({type:'repeatResearch',id:src,assumeAvailability:true})&&resolve(id)&&active(w,id))return true;
  }return active(w,id);
 }
 function research(id){
  if(active(w,id))return true;
  if(w.disabled.has(id)||!rules[id])return false;
  return enter('r:'+id,()=>{
   if(!resolve())return false;
   const r=rules[id];
   if(direct(id))return true;
   if(quickAward(id))return true;
   const lab=()=>{
    if(!(r.cost>0)||A(r.requires).length||w.researched.has(id))return false;
    if(A(r.dependencies).some(k=>!w.researched.has(k))&&
       ![...w.researched].some(k=>A(rules[k]?.unlocks).includes(id)))return false;
    if(r.needItem&&!material(r.neededItem||id))return false;
    if(A(r.requiresBaseFunc).some(k=>!w.baseFunctions.has(k)))return false;
    const v=labVerdict(w,id,data);
    return v.ok&&attempt({type:'research',id})&&resolve(id)&&active(w,id);
   };
   if(lab())return true;
   for(const dep of A(r.dependencies)){if(!active(w,dep))research(dep);if(active(w,id))return true;}
   if(lab()||direct(id)||quickAward(id))return true;
   for(const [src,d] of Object.entries(rules))if(A(d.unlocks).includes(id)&&!active(w,src)&&!stack.has('r:'+src)){
    research(src);if(active(w,id)||lab())return true;
   }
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
    const d=rules[src];if(d.needItem&&!material(d.neededItem||src,1))continue;
    if(!A(d.requiresBaseFunc).every(k=>w.baseFunctions.has(k)))continue;
    const v=labVerdict(w,src,data,{repeat:true});
    if(v.ok&&attempt({type:'repeatResearch',id:src,assumeAvailability:true})&&resolve(id)&&active(w,id))return true;
   }
   blocked.push({phase,research:id,cost:r.cost,missingDependencies:A(r.dependencies).filter(k=>!active(w,k)),
    missingFunctions:A(r.requiresBaseFunc).filter(k=>!w.baseFunctions.has(k)),needItem:r.needItem?count(w,r.neededItem||id):null});
   return false;
  });
 }
 function enter(key,fn){
  if(stack.has(key)||stack.size>=24||calls>=limit)return false;
  stack.add(key);try{return fn();}finally{stack.delete(key);}
 }
 function goal(label,fn){phase=label;const before=actions.length,c0=calls;limit=calls+maxCalls;const ok=fn();goals.push({label,ok:!!ok,actions:actions.length-before,calls:calls-c0,budget:maxCalls});}
 function knightManufacture(){
  if(count(w,'STR_DOCTOR_X_KNIGHT_50')>0)return true;
  const a=supply.knight(w);
  return !!(a&&attempt(a)&&count(w,'STR_DOCTOR_X_KNIGHT_50')>0);
 }
 // Knight 50 is a physical manufactured sample. Its research then opens
 // ordinary GDX_130 and the GDX_129_PREQ-protected GDX_129 reward.
 goal('doctor-x-knight-50-manufacture',knightManufacture);
 goal('doctor-x-knight-50-research',()=>research('STR_DOCTOR_X_KNIGHT_50'));
 goal('gdx-130-free-award',()=>active(w,'STR_GDX_130')||resolve('STR_GDX_130')&&active(w,'STR_GDX_130'));
 goal('gdx-129-protected-award',()=>repeat('STR_DOCTOR_X_KNIGHT_50','STR_GDX_129'));
 goal('gdx-131',()=>research('STR_GDX_131'));
 goal('black-sun-outpost',()=>w.v164Outpost!=null||attempt(supply.outpost(w))&&w.v164Outpost!=null);
 goal('black-sun-orders-research',()=>research('STR_BLACK_SUN_ORDERS'));
 goal('gdx-132-protected-award',()=>repeat('STR_DOCTOR_X_KNIGHT_50','STR_GDX_132'));
 goal('black-sun-hq-and-thulebase',()=>w.v164BlackSunHQ!=null||attempt(supply.blackSunHQ(w))&&w.v164BlackSunHQ!=null);
 goal('black-sun-database',()=>research('STR_BLACK_SUN_DATABASE'));
 // BLACK_SUN_DATABASE directly unlocks TANNHAUSER_GATES; the separate
 // GDX_111/WIZ_006 route is not a prerequisite for this campaign branch.
 goal('STR_TANNHAUSER_GATES',()=>research('STR_TANNHAUSER_GATES'));
 goal('black-sun-database-zzz-auto-zero',()=>active(w,'STR_BLACK_SUN_DATABASE_ZZZ'));
 goal('gdx-133-protected-award',()=>repeat('STR_DOCTOR_X_KNIGHT_50','STR_GDX_133'));
 goal('thule-boss-victory-and-corpse',()=>w.v164ThuleBoss!=null||attempt(supply.boss(w))&&w.v164ThuleBoss!=null);
 goal('z-boss-corpse-research',()=>research('STR_ZBOSS_CORPSE'));
 for(const id of ['STR_OTHER_DIMENSIONS','STR_DOOMGUY_ARMOR','STR_JADE_URN','STR_YEOMAN_TRAINING','STR_FEUDALISM'])
  goal(id,()=>research(id));
 goal('gdx-134-preq-auto-zero',()=>active(w,'STR_GDX_134_PREQ'));
 goal('gdx-134-protected-award',()=>repeat('STR_DOCTOR_X_KNIGHT_50','STR_GDX_134'));
 goal('nephilim-legacy-research',()=>research('STR_NEPHILIM_LEGACY'));
 let preTransform=null,preTransformStock=null,preTransformMissing=null;
 goal('nephilim-legacy-transform',()=>{
  preTransform=stats(w);
  preTransformStock=Object.fromEntries(Object.keys(transform.requiredItems||{}).map(k=>[k,count(w,k)]));
  preTransformMissing={research:A(transform.requires).filter(k=>!active(w,k)),
   functions:A(transform.requiresBaseFunc).filter(k=>!w.baseFunctions.has(k)),
   items:Object.entries(transform.requiredItems||{}).filter(([k,n])=>count(w,k)<n).map(([id,n])=>({id,required:n,stock:count(w,id)}))};
  if(w.soldiers.find(x=>x.id==='origin')?.state.history.has('STR_NEPHILIM_LEGACY'))return true;
  return attempt({type:'transform',soldier:'origin',transform:'STR_NEPHILIM_LEGACY'})&&
   w.soldiers.find(x=>x.id==='origin')?.state.history.has('STR_NEPHILIM_LEGACY');
 });
 const final=stats(w),transformed=!!w.soldiers.find(x=>x.id==='origin')?.state.history.has('STR_NEPHILIM_LEGACY');
 const missing=transformed?{research:[],functions:[],items:[]}:preTransformMissing;
 const postTransformStock=Object.fromEntries(Object.keys(transform.requiredItems||{}).map(k=>[k,count(w,k)]));
 const origin=w.soldiers.find(x=>x.id==='origin');
 return {world:w,actions,report:{policy:'branch-local-gdx-endgame-v164',baseline,preTransform,final,
  delta:delta(baseline.permanentStats,final.permanentStats),finalSum:sum(final.permanentStats),
  transformed,preTransformStock,postTransformStock,preTransformMissing,missing,goals,accepted,rejected,blocked,
  calls,maxCallsPerGoal:maxCalls,completedResearch:[...w.researched].sort(),disabledResearch:[...w.disabled].sort(),
  functions:[...w.baseFunctions].sort(),facilities:[...w.facilities].sort(),month:w.month,funds:w.funds,
  stock:Object.fromEntries(['STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_DOCTOR_X_KNIGHT_50','STR_BLACK_SUN_ORDERS','STR_BLACK_SUN_DATABASE','STR_ZBOSS_CORPSE','STR_ETHEREAL_MEAL','STR_GDX_129','STR_GDX_130','STR_GDX_133','STR_GDX_134','STR_HERO'].map(k=>[k,count(w,k)])),
  missions:{outpost:w.v164Outpost||null,blackSunHQ:w.v164BlackSunHQ||null,thuleBoss:w.v164ThuleBoss||null},
  history:[...(origin?.state.history||new Map()).keys()]}};
}
