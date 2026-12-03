// Conditional research-route capability, not a base construction simulator.
const arr=x=>Array.isArray(x)?x:[];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const mode='logical-capability-v1';
const same=(a,b)=>JSON.stringify([...new Set(a)].sort())===JSON.stringify([...new Set(b)].sort());
export function facilityProviders(data,func){
 return Object.entries(data.baseFacilityFunctions||{}).filter(([id,r])=>id!=='STR_UNAVAILABLE'&&arr(r.provides).includes(func)&&!arr(r.research).includes('STR_UNAVAILABLE'));
}
export function facilityMaterials(rule){
 const materials={};
 for(const [id,v] of Object.entries(rule.construction?.buildCostItems||{})){
  const n=typeof v==='object'&&v!==null?(v.build??0):v;
  if(!Number.isSafeInteger(n)||n<0)return null;
  if(n)materials[id]=n;
 }
 return materials;
}
export function facilityCapabilityStep(id,rule){
 return {type:'externalInputs',items:{},functions:[...new Set(arr(rule.provides))],funds:0,assumption:true,
  reason:'시설 연구·선행 기능 충족 후 건설 생략: '+id,facilityEvidence:{facility:id,mode}};
}
export function isFacilityCapabilityStep(s){
 return s?.type==='externalInputs'&&s.assumption===true&&s.facilityEvidence?.mode===mode&&
  typeof s.facilityEvidence.facility==='string'&&typeof s.reason==='string'&&!!s.reason&&
  !Object.hasOwn(s,'mapLootEvidence')&&Array.isArray(s.functions)&&s.functions.length>0&&
  s.functions.every(x=>typeof x==='string')&&new Set(s.functions).size===s.functions.length&&
  s.items!=null&&typeof s.items==='object'&&!Array.isArray(s.items)&&!Object.keys(s.items).length&&s.funds===0;
}
export function applyFacilityCapability(input,step,data){
 const fail=reason=>({ok:false,world:input,reason});
 if(!isFacilityCapabilityStep(step))return fail('시설 기능 획득 행동 형식 또는 외부 자원 혼입 오류');
 const id=step.facilityEvidence.facility,r=data.baseFacilityFunctions?.[id];
 if(!r||id==='STR_UNAVAILABLE'||!arr(r.provides).length||!same(step.functions,r.provides))return fail('시설 제공 기능 원본 불일치: '+id);
 if(input.pendingFree)return fail('무료 지급 정산 필요');
 if(arr(r.research).some(k=>k==='STR_UNAVAILABLE'||!active(input,k)))return fail('시설 건설 선행 연구 미충족: '+id);
 if(arr(r.requires).some(k=>!input.baseFunctions.has(k)))return fail('시설 건설 선행 기지 기능 미충족: '+id);
 if(r.provides.every(k=>input.baseFunctions.has(k)))return fail('시설 기능 이미 확보: '+id);
 const c=r.construction;
 if(c&&(arr(c.forbiddenBaseFunc).some(k=>input.baseFunctions.has(k))||c.fakeUnderwaterOnly||c.upgradeOnly||arr(c.buildOverFacilities).length))
  return fail('시설 특수 건설 조건 미입증: '+id);
 const materials=facilityMaterials(r);
 if(!materials||Object.entries(materials).some(([k,n])=>Number(input.items?.[k]||0)<n))return fail('시설 건설 재료 미확보: '+id);
 const world=structuredClone(input);
 for(const [k,n] of Object.entries(materials))world.items[k]-=n;
 for(const k of r.provides)world.baseFunctions.add(k);
 return {ok:true,world,assumed:true,notes:['시설 기능 논리 확보: '+id+' → '+r.provides.join(', '),
  '실제 건설·자금 조달·배치·건설 시간은 연구경로 범위 밖',
  ...(c?[]:['현 v.o2 투영에 상세 건설 재료·특수 제약 필드가 없어 실제 건설 가능성은 조건부'])]};
}
// Shortest currently research-ready provider chain, using the common replay.
export function readyFacilityCapabilityRoute(data,world,goal,{maxDepth=12}={}){
 function find(w,func,seen){
  if(w.baseFunctions.has(func))return {world:w,steps:[]};
  if(seen.has(func)||seen.size>=maxDepth)return null;
  let best=null;const nextSeen=new Set([...seen,func]);
  for(const [id,r] of facilityProviders(data,func)){
   if(arr(r.research).some(k=>!active(w,k)))continue;
   let trial=w,steps=[],ok=true;
   for(const needed of arr(r.requires)){
    const nested=find(trial,needed,nextSeen);
    if(!nested){ok=false;break;}trial=nested.world;steps.push(...nested.steps);
   }
   if(!ok)continue;
   if(!trial.baseFunctions.has(func)){
    const step=facilityCapabilityStep(id,r),result=applyFacilityCapability(trial,step,data);
    if(!result.ok)continue;trial=result.world;steps.push(step);
   }
   if(!best||steps.length<best.steps.length)best={world:trial,steps};
  }
  return best;
 }
 return find(world,goal,new Set())?.steps??null;
}
