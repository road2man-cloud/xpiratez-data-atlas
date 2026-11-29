// V181: reuse successful research sequences without requiring their physical training steps.
export function buildDonorRepairs(baseline,data){
 const arr=v=>Array.isArray(v)?v:typeof v==="string"&&v?[v]:[];
 const uniq=v=>[...new Set(v)],rules=data.researchRules,byId=new Map(data.transformations.map(t=>[t.id,t]));
 if(baseline.sourceFingerprint!==data.meta.source.metadataSha256)throw Error("source fingerprint mismatch");
 const sourceKeys={body:"STR_ZOMBIFICATION|STR_BODY_SWAP",green:"STR_SPECTRE_SUMMONING|STR_SHADE_EMBODIMENT|STR_GREEN_BEAUTY",ang:"STR_ANG_102|STR_GREEN_BEAUTY"};
 const repairs={},diagnostics={};
 const all=r=>r.segments.flatMap(s=>s.actions);
 const sources=Object.fromEntries(Object.entries(sourceKeys).map(([k,v])=>[k,baseline.records[v]]));
 const incoming=new Map();
 for(const [id,r] of Object.entries(rules))for(const target of arr(r.unlocks)){if(!incoming.has(target))incoming.set(target,[]);incoming.get(target).push(id);}
 function replay(path,batches){
  const active=new Set(),closed=new Set(),ever=new Set(),fresh=new Set(),used=new Set(),actions=[],segments=[],pending=[];
  const on=id=>active.has(id)&&!closed.has(id);
  const labGate=(id,source=null)=>{
   const r=rules[id];return r&&arr(r.requires).every(on)&&(source?on(source)&&arr(rules[source]?.unlocks).includes(id):arr(r.dependencies).every(on));
  };
  const candidates=id=>{
   const r=rules[id];if(!r)return [];
   return uniq([...arr(r.getOneFree),...Object.entries(r.getOneFreeProtected||{}).flatMap(([g,ids])=>on(g)?arr(ids):[])]).filter(x=>!ever.has(x)&&!closed.has(x)&&x!=="STR_UNAVAILABLE");
  };
  const repeat=id=>{
   const r=rules[id];
   if(!on(id)||!(r?.cost>0)||!candidates(id).length||!(labGate(id)||(incoming.get(id)||[]).some(x=>labGate(id,x))))return false;
   fresh.clear();used.clear();fresh.add(id);actions.push([id,"repeat-free-assumed",null,null]);return true;
  };
  function fail(code,id,extra=null){return {ok:false,code,id,extra,accepted:actions.length,segments:segments.length};}
  for(let step=0;step<batches.length;step++){
   const start=actions.length;
   for(const action of batches[step]){
    const [id,method,source,guard]=action,r=rules[id];
    if(!r||id==="STR_UNAVAILABLE")return fail("missing-rule",id);
    if(method==="repeat-free-assumed"){
     // Original repeat is retained if a subsequent unused reward requires it.
     if(!pending.length&&on(id))continue;
     return fail("repeat-source-not-active",id);
    }
    if(on(id))continue;
    if(closed.has(id)||ever.has(id))return fail("closed-or-prior",id);
    if(pending.length&&!(method==="lookup"&&pending[0][0]===id&&pending[0][1]===source))return fail("lookup-order",id,pending[0]);
    const grant=method==="free"||method==="protected";
    if(method==="lab"||method==="auto-assumed"||method==="unlock"||method==="unlock-auto-assumed"){
     if(!labGate(id,method.startsWith("unlock")?source:null))return fail("lab-prerequisite",id,{source,missing:arr(r.requires).concat(method.startsWith("unlock")?[source]:arr(r.dependencies)).filter(x=>!on(x))});
     fresh.clear();used.clear();
    }else if(method==="lookup"){
     if(!fresh.has(source)||!arr(rules[source]?.lookup).includes(id)||!pending.length)return fail("lookup-source-not-fresh",id,source);
     pending.shift();
    }else if(grant){
     if(!on(source)||method==="protected"&&(!guard||!on(guard)||!arr(rules[source]?.getOneFreeProtected?.[guard]).includes(id))||method==="free"&&!arr(rules[source]?.getOneFree).includes(id))return fail("grant-source-or-guard",id,{source,guard});
     if(!fresh.has(source)||used.has(source)){if(!repeat(source))return fail("repeat-not-supported",id,source);}
     const possible=candidates(source);
     if(!possible.includes(id)||rules[source].sequentialGetOneFree&&possible[0]!==id)return fail("grant-candidate",id,source);
     used.add(source);
    }else return fail("unsupported-method",id,method);
    active.add(id);ever.add(id);fresh.add(id);
    for(const x of arr(r.disables)){active.delete(x);closed.add(x);}
    for(const x of arr(r.reenables))closed.delete(x);
    actions.push([id,method,source??null,guard??null]);
    for(const target of arr(r.lookup))if(!on(target))pending.unshift([target,id]);
   }
   if(pending.length)return fail("unfinished-lookup",pending[0][0]);
   const required=uniq(arr(byId.get(path[step])?.requires));
   if(required.some(x=>!on(x)))return fail("transformation-research-gate",path[step],required.filter(x=>!on(x)));
   segments.push({beforeStep:step+1,actions:actions.slice(start),required});
  }
  return {ok:true,segments,actionCount:actions.length,assumedFree:actions.filter(a=>["free","protected"].includes(a[1])).length,zeroCost:actions.filter(a=>["auto-assumed","unlock-auto-assumed"].includes(a[1])).length,repeatAssumed:actions.filter(a=>a[1]==="repeat-free-assumed").length};
 }
 function repair(key,variants){
  const old=baseline.records[key];if(!old||old.kind==="nominal-expanded")return;
  const tried=[];let best=null;
  for(const {strategy,donors,batches} of variants){
   const r=replay(old.path,batches);
   tried.push({strategy,...(r.ok?{ok:true,actionCount:r.actionCount}:{...r})});
   if(r.ok&&(!best||r.actionCount<best.actionCount))best={...r,strategy,donors};
  }
  diagnostics[key]=tried;
  if(best){
   const {ok,...rest}=best;
   repairs[key]={path:old.path,uses:old.uses,kind:"nominal-expanded",completedSteps:old.path.length,attempts:tried.length,...rest,failedTarget:null,issues:[],baselineKind:old.kind,baselineCompletedSteps:old.completedSteps,repair:tried};
  }
 }
 if(sources.body?.kind==="nominal-expanded")repair("STR_BODY_SWAP",[{strategy:"donor-replay-without-transformations",donors:[sourceKeys.body],batches:[all(sources.body)]}]);
 if(sources.green?.kind==="nominal-expanded"){
  const green=all(sources.green);
  repair("STR_GREEN_BEAUTY",[{strategy:"donor-replay-without-transformations",donors:[sourceKeys.green],batches:[green]}]);
  if(sources.ang?.segments?.length){
   const ang=all(sources.ang),ds=[sourceKeys.ang,sourceKeys.green],variants=[{strategy:"ang-then-green-donor",donors:ds,batches:[ang,green]},{strategy:"green-then-ang",donors:ds,batches:[[...green,...ang],[]]},{strategy:"green-donor-alone",donors:[sourceKeys.green],batches:[green,[]]}];
   let cut=0;
   for(const seg of sources.green.segments.slice(0,-1)){cut+=seg.actions.length;variants.push({strategy:"green-prefix-"+cut+"-then-ang",donors:ds,batches:[[...green.slice(0,cut),...ang],green.slice(cut)]});}
   repair(sourceKeys.ang,variants);
  }
 }
 return {schema:"xpz-indirect-route-repair-v181",sourceFingerprint:baseline.sourceFingerprint,sourceFileSha256:baseline.sourceFileSha256,gameCertified:false,scope:"Nominal research-only replay of existing candidates with explicit lab gates, direct closure effects, lookup sequence, conditional free/repeat rewards. Does not execute transformations or verify campaign, resource, event, RNG or facility conditions.",records:repairs,diagnostics};
}
