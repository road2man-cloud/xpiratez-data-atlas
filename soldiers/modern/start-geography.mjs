// Conservative scenario audit: separate unproven start-country/location combinations.
const start=/^STR_START_(?:COUNTRY|LOCATION)_[A-Z0-9_]+$/;
export function startGeographyIds(step){
  if(!step||typeof step!=='object')return [];
  const values=(step.type==='eventResearch'||step.type==='eventItem')?[step.event]:step.type==='collectItemReward'&&step.sourceType==='event'?[step.source]:[];
  return [...new Set(values.filter(x=>typeof x==='string'&&start.test(x)))];
}
export function auditStartGeography(steps){
  const ids=new Set();
  for(const step of steps||[])for(const id of startGeographyIds(step))ids.add(id);
  const events=[...ids].sort();
  return {kind:events.length>1?'unresolved':'compatible',events};
}
const cache=new WeakMap();
export function geographyForTree(tree){
  if(cache.has(tree))return cache.get(tree);
  const base=auditStartGeography(tree.prelude).events,result=[];
  for(const node of tree.nodes){
    const events=[...new Set([...(node.parent===null?base:result[node.parent].events),...startGeographyIds(node.step)])].sort();
    result.push({kind:events.length>1?'unresolved':'compatible',events});
  }
  cache.set(tree,result);
  return result;
}
