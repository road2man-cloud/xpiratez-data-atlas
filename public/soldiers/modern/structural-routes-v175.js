// V175 bounded structural route generator. No game certification.
export function buildStructuralRoutes(data,{maxDepth=6,maxStates=900}={}){
 const arr=x=>Array.isArray(x)?x:[];
 const rules=arr(data.transformations).filter(t=>t&&t.id);
 const profileList=arr(data.profiles);
 const bodies=new Set(arr(data.soldiers).map(x=>x.id));
 const byBody=new Map([...bodies].map(b=>[b,rules.filter(t=>arr(t.allowedSoldierTypes).includes(b)&&!arr(t.forbiddenSoldierTypes).includes(b))]));
 const predecessorIds=new Set(rules.flatMap(t=>arr(t.requiredPreviousTransformations)));
 const relevantHistory=new Set(rules.flatMap(t=>[...arr(t.requiredPreviousTransformations),...arr(t.forbiddenPreviousTransformations)]));
 const internal=t=>arr(t.requires).includes("STR_UNAVAILABLE");
 const applicable=(t,s)=>!internal(t)&&arr(t.requiredPreviousTransformations).every(x=>s.history.has(x))&&!arr(t.forbiddenPreviousTransformations).some(x=>s.history.has(x));
 const terminal=t=>t.createsClone?"clone":t.producedItem?"item":"same-soldier";
 const isBridge=(t,body)=>terminal(t)==="same-soldier"&&(!!t.producedSoldierType&&t.producedSoldierType!==body||t.reset||arr(t.removeTransformations).length>0||predecessorIds.has(t.id));
 const signature=s=>s.body+"|"+[...s.history].filter(x=>relevantHistory.has(x)).sort().join(",");
 const summary={profiles:profileList.length,bodies:bodies.size,transformations:rules.length,pairs:profileList.length*rules.length,direct:0,bridge:0,internal:0,unresolved:0,limitedProfiles:0};
 const rows=[];
 for(const p of profileList){
  if(!bodies.has(p.soldierType))throw Error("unknown profile body "+p.id);
  const start={body:p.soldierType,history:new Set(Object.entries(p.previousTransformations||{}).filter(([,n])=>Number(n)>0).map(([id])=>id)),path:[]};
  const queue=[start],visited=new Set([signature(start)]),found=new Map();
  let cursor=0,depthLimited=false,stateLimited=false;
  while(cursor<queue.length){
   const s=queue[cursor++];
   for(const t of byBody.get(s.body)||[]){
    if(!applicable(t,s))continue;
    const path=[...s.path,t.id];
    if(!found.has(t.id))found.set(t.id,{target:t.id,path,entryBody:s.body,endBody:t.producedSoldierType||s.body,result:terminal(t)});
    if(!isBridge(t,s.body))continue;
    const body=t.producedSoldierType||s.body;
    if(!bodies.has(body))continue;
    const history=t.reset?new Set():new Set(s.history);
    if(!t.reset)for(const id of arr(t.removeTransformations))history.delete(id);
    history.add(t.id);
    const next={body,history,path},sig=signature(next);
    if(visited.has(sig))continue;
    if(s.path.length>=maxDepth-1){depthLimited=true;continue;}
    if(queue.length>=maxStates){stateLimited=true;continue;}
    visited.add(sig);queue.push(next);
   }
  }
  const direct=[],bridge=[],internalIds=[],unresolved=[];
  for(const t of rules){
   const f=found.get(t.id);
   if(internal(t)){internalIds.push(t.id);continue;}
   if(f){(f.path.length===1?direct:bridge).push(f);continue;}
   unresolved.push(t.id);
  }
  summary.direct+=direct.length;summary.bridge+=bridge.length;summary.internal+=internalIds.length;summary.unresolved+=unresolved.length;
  if(depthLimited||stateLimited)summary.limitedProfiles++;
  rows.push({profileId:p.id,initialBody:p.soldierType,inheritedHistory:[...start.history].sort(),statesVisited:cursor,depthLimited,stateLimited,direct,bridge,internal:internalIds,unresolved});
 }
 return {schema:"xpz-structural-training-routes-v175",sourceFingerprint:data.meta?.source?.metadataSha256??null,gameCertified:false,scope:"Body and transformation history only; research, material, rank, stats, status, timing and RNG are unproven. Unresolved is not impossible. Clone/item results are terminal, not same-soldier bridges.",limits:{maxDepth,maxStates},summary,rows};
}
