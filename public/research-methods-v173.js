// Shared nominal research acquisition vocabulary. Direct grants are not laboratory access.
const asIds=x=>typeof x==="string"&&x?[x]:Array.isArray(x)?x.filter(v=>typeof v==="string"&&v):[];
const unique=x=>[...new Set(x)];
export function researchMethodIndex(rules){
 const index=new Map(), add=(target,kind,source,guard=null)=>{
  if(typeof target!=="string"||!target)return;
  if(!index.has(target))index.set(target,[]);
  const list=index.get(target);
  if(!list.some(x=>x.kind===kind&&x.source===source&&x.guard===guard))list.push({kind,source,guard});
 };
 for(const [source,r] of Object.entries(rules||{})){
  if(!r)continue;
  for(const target of asIds(r.unlocks))add(target,"unlock",source);
  for(const target of asIds(r.getOneFree))add(target,"free",source);
  for(const [guard,ids] of Object.entries(r.getOneFreeProtected||{}))for(const target of asIds(ids))add(target,"free-protected",source,guard);
  for(const target of asIds(r.lookup))add(target,"lookup",source);
  for(const target of asIds(r.reenables))add(target,"reenable",source);
  for(const target of asIds(r.disables))add(target,"disable",source);
 }
 return index;
}

export function researchMethods(id,rules,index=researchMethodIndex(rules)){
 if(id==="STR_UNAVAILABLE")return [];
 const rule=rules[id], incoming=index.get(id)||[],methods=[];
 if(rule){
  const labRequires=asIds(rule.requires),deps=asIds(rule.dependencies),baseFunctions=asIds(rule.requiresBaseFunc);
  const lab={kind:"lab",source:id,requires:unique([...labRequires,...deps]),baseFunctions,sample:rule.needItem?(rule.neededItem||id):null,cost:Number.isFinite(rule.cost)?rule.cost:null};
  methods.push(lab);
  for(const x of incoming.filter(x=>x.kind==="unlock"))methods.push({...lab,kind:"unlock",source:x.source,requires:unique([...labRequires,x.source])});
 }
 for(const x of incoming.filter(x=>["free","free-protected","lookup"].includes(x.kind)))methods.push({kind:x.kind,source:x.source,guard:x.guard,requires:unique([x.source,...(x.guard?[x.guard]:[])]),sample:null,baseFunctions:[],cost:null});
 return methods;
}

export function researchMethodStatus(id,rules,{researched=[],disabled=[]}={},index=researchMethodIndex(rules)){
 const known=new Set(researched),closed=new Set(disabled),incoming=index.get(id)||[];
 if(id==="STR_UNAVAILABLE")return {kind:"internal",methods:[],reactivation:[]};
 const reactivation=incoming.filter(x=>x.kind==="reenable").map(x=>x.source);
 const methods=researchMethods(id,rules,index).map(m=>({...m,missing:m.requires.filter(x=>!known.has(x)||closed.has(x)),conditional:m.kind!=="lab"||m.sample!==null||m.baseFunctions.length>0||m.cost===0||m.cost===null}));
 return {kind:closed.has(id)?known.has(id)?"ambiguous":reactivation.length?"closed-recoverable":"closed":known.has(id)?"completed":"pending",methods,reactivation};
}
