// V177: compact route requirements and optimistic direct flag chronology.
export function buildRouteConditions(snapshot,data,{maxStates=600}={}){
 const arr=v=>Array.isArray(v)?v:[], uniq=v=>[...new Set(v)], own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
 if(snapshot.sourceFingerprint!==data.meta?.source?.metadataSha256)throw Error("source fingerprint mismatch");
 const rules=data.researchRules||{},trans=new Map(data.transformations.map(t=>[t.id,t])),rev=new Map(),paths=new Map();
 for(const [id,r] of Object.entries(rules))for(const target of arr(r.reenables)){if(!rev.has(target))rev.set(target,[]);rev.get(target).push(id);}
 for(const row of snapshot.rows)for(const c of [...row.direct,...row.bridge]){const k=c.path.join("|");if(!paths.has(k))paths.set(k,{path:c.path,uses:0});paths.get(k).uses++;}
 function timeline(steps){
  let examined=0,limited=false;const seen=new Set(),issues=new Map();
  function note(code,id,step,extra={}){const key=code+"|"+id+"|"+step;if(!issues.has(key))issues.set(key,{code,id,step,...extra});}
  function solve(step,active,closed,trace){
   if(step===steps.length)return {trace,active:[...active].sort(),closed:[...closed].sort()};
   if(++examined>maxStates||trace.length>48){limited=true;return null;}
   const key=step+"|"+[...active].sort().join(",")+"|"+[...closed].sort().join(",");
   if(seen.has(key))return null;seen.add(key);
   const missing=steps[step].research.filter(id=>!active.has(id)||closed.has(id));
   if(!missing.length)return solve(step+1,active,closed,trace);
   const choices=new Map();
   for(const id of missing){
    if(closed.has(id)){
     const sources=arr(rev.get(id)).filter(x=>x!==id);
     note("closed-required",id,step+1,{reactivationSources:sources});
     for(const src of sources)if(!active.has(src)&&!closed.has(src))choices.set(src,"reactivation");
    }else if(!choices.has(id))choices.set(id,"required");
   }
   for(const [id,kind] of choices){
    const rule=rules[id];
    if(!rule||id==="STR_UNAVAILABLE"){note("missing-rule",id,step+1);continue;}
    const a=new Set(active),c=new Set(closed);a.add(id);
    for(const drop of arr(rule.disables)){a.delete(drop);c.add(drop);}
    for(const enable of arr(rule.reenables))c.delete(enable);
    const found=solve(step,a,c,[...trace,{beforeStep:step+1,id,kind,disables:arr(rule.disables),reenables:arr(rule.reenables)}]);
    if(found)return found;if(limited)break;
   }
   return null;
  }
  const found=solve(0,new Set(),new Set(),[]);
  return {kind:found?(found.trace.some(x=>x.kind==="reactivation")?"nominal-reactivation":"nominal-order"):limited?"search-limit":[...issues.values()].some(x=>x.code==="missing-rule")?"missing-rule":"direct-conflict",examined,trace:found?.trace||[],issues:found?[]:[...issues.values()],finalActive:found?.active??null};
 }
 const summary={paths:paths.size,uses:0,byKind:{},usesByKind:{}},records={};
 for(const [key,{path,uses}] of paths){
  const steps=path.map(id=>{const t=trans.get(id);if(!t)throw Error("missing transformation "+id);return {id,research:arr(t.requires),baseFunctions:arr(t.requiresBaseFunc),items:t.requiredItems??null,medals:t.requiredCommendations??null,minRank:t.minRank??null,cost:t.cost??null,transferTime:t.transferTime??null,recoveryTime:t.recoveryTime??null};});
  const items={},medals={},unknownItems=[],unknownMedals=[];
  for(const st of steps){
   if(st.items===null)unknownItems.push(st.id);else for(const [id,n] of Object.entries(st.items))if(Number.isFinite(n))items[id]=(items[id]||0)+n;else unknownItems.push(st.id+":"+id);
   if(st.medals===null)unknownMedals.push(st.id);else for(const [id,n] of Object.entries(st.medals))if(Number.isFinite(n))medals[id]=own(medals,id)?Math.max(medals[id],n):n;else unknownMedals.push(st.id+":"+id);
  }
  const sum=k=>steps.every(s=>Number.isFinite(s[k]))?steps.reduce((n,s)=>n+s[k],0):null;
  const chronology=timeline(steps),kind=chronology.kind;
  summary.uses+=uses;summary.byKind[kind]=(summary.byKind[kind]||0)+1;summary.usesByKind[kind]=(summary.usesByKind[kind]||0)+uses;
  records[key]={path,uses,totals:{grossRequiredItems:items,unknownItems,maxRequiredMedalLevels:medals,unknownMedals,baseFunctions:uniq(steps.flatMap(s=>s.baseFunctions)).sort(),cost:sum("cost"),transferTime:sum("transferTime"),recoveryTime:sum("recoveryTime")},timeline:chronology};
 }
 return {schema:"xpz-route-conditions-v177",sourceFingerprint:snapshot.sourceFingerprint,sourceFileSha256:snapshot.sourceFileSha256??null,gameCertified:false,scope:"Optimistic direct research flag chronology only. No proof of lab prerequisites, event/free awards, acquisition research, extra recovery chains, exact stats, resources, time or game execution. Gross item sums are not net consumption; medal maxima do not prove retention.",limits:{maxStates},summary,records};
}
