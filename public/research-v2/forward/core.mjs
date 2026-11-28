// Read-only forward frontier from source-declared v.o2 research rows.
// A candidate is NOT proof of game availability. Never synthesize RNG, automatic queue or event outcomes.
export function createForwardResearch(entries){
  const ids=v=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==="string"&&x.length))]:typeof v==="string"&&v?[v]:[];
  const byId=new Map(),incoming=new Map(),outgoing=new Map();
  for(const row of entries){
    if(typeof row.id!=="string"||!row.id||byId.has(row.id)||!row.fields||typeof row.fields!=="object")throw new Error("Invalid research row: "+row.id);
    byId.set(row.id,row);
  }
  function add(source,target,kind,guard=null){
    const edge={source,target,kind,guard,sourceKnown:byId.has(source),targetKnown:byId.has(target)};
    for(const [map,id] of [[incoming,target],[outgoing,source]]){if(!map.has(id))map.set(id,[]);map.get(id).push(edge);}
  }
  for(const {id,fields:f} of entries){
    for(const dep of ids(f.dependencies))add(dep,id,"dependency");
    for(const dep of ids(f.requires))add(dep,id,"requires");
    for(const target of ids(f.unlocks))add(id,target,"unlock");
    for(const target of ids(f.lookup))add(id,target,"lookup");
    for(const target of ids(f.getOneFree))add(id,target,"free");
    if(f.getOneFreeProtected&&typeof f.getOneFreeProtected==="object"&&!Array.isArray(f.getOneFreeProtected))
      for(const [guard,targets] of Object.entries(f.getOneFreeProtected))for(const target of ids(targets))add(id,target,"protected-free",guard);
    for(const target of ids(f.disables))add(id,target,"disable");
    for(const target of ids(f.reenables))add(id,target,"reenable");
  }
  const sort=(a,b)=>a<b?-1:a>b?1:0;
  const all=[...byId.keys()].sort(sort);
  const describe=id=>byId.get(id)?.koName||byId.get(id)?.enName||id;
  function evaluate(snapshot={}){
    const researched=new Set(snapshot.researched||[]),disabled=new Set(snapshot.disabled||[]);
    const active=snapshot.activeResearch==null?null:new Set(snapshot.activeResearch);
    const functions=snapshot.baseFunctions==null?null:new Set(snapshot.baseFunctions);
    const inventory=snapshot.items==null?null:snapshot.items;
    const present=id=>researched.has(id)&&!disabled.has(id);
    const conflicts=[...researched].filter(id=>disabled.has(id));
    const unknownSnapshotIds=[...new Set([...researched,...disabled,...(active||[])])].filter(id=>!byId.has(id)).sort(sort);
    const rows=all.map(id=>{
      const row=byId.get(id),f=row.fields;
      const inEdges=incoming.get(id)||[],outEdges=outgoing.get(id)||[];
      const unlockSources=inEdges.filter(e=>e.kind==="unlock"&&present(e.source)).map(e=>e.source);
      const dependencyMissing=ids(f.dependencies).filter(dep=>!present(dep));
      const missingRequires=ids(f.requires).filter(dep=>!present(dep));
      const unresolvedRefs=[...new Set([...ids(f.dependencies),...ids(f.requires),...inEdges.filter(e=>!e.sourceKnown).map(e=>e.source)].filter(x=>!byId.has(x)&&!present(x)))];
      const spec=f.needItem===true||f.needItem===1?(typeof f.neededItem==="string"&&f.neededItem?f.neededItem:id):null;
      const blockers=[],unknown=[];
      if(dependencyMissing.length&&!unlockSources.length)blockers.push({kind:"dependencies",ids:dependencyMissing});
      if(spec&&!(inventory&&Object.hasOwn(inventory,spec)&&Number(inventory[spec])>0)){
        (inventory===null?unknown:blockers).push({kind:"specimen",ids:[spec]});
      }
      const funcs=ids(f.requiresBaseFunc).filter(x=>!functions?.has(x));
      if(funcs.length)(functions===null?unknown:blockers).push({kind:"base-function",ids:funcs});
      if(unresolvedRefs.length&&!unlockSources.length)unknown.push({kind:"unresolved-reference",ids:unresolvedRefs});
      if(active===null)unknown.push({kind:"active-projects-unknown",ids:[]});
      else if(active.has(id))blockers.push({kind:"already-active",ids:[id]});
      if(f.freeFrom!=null)unknown.push({kind:"freeFrom-unmodeled",ids:ids(f.freeFrom)});
      const grantSources=inEdges.filter(e=>["free","protected-free","lookup"].includes(e.kind)).map(e=>({...e,sourceCompleted:present(e.source),guardSatisfied:e.guard==null||present(e.guard)}));
      let status;
      if(disabled.has(id))status="closed";
      else if(researched.has(id))status="completed";
      else if(ids(f.requires).length||f.cost===0){
        if(missingRequires.length)blockers.push({kind:"requires",ids:missingRequires});
        status=blockers.length?"automatic-blocked":"automatic-conditional";
      }else if(typeof f.cost!=="number"||!Number.isFinite(f.cost)||f.cost<0)status="unknown-cost";
      else if(blockers.length)status="manual-blocked";
      else if(unknown.length)status="manual-conditional";
      else status="manual-candidate";
      // A reverse grant is a source hint, not entitlement to the reward.
      // Direct lookup/free rewards are never inserted into the manual frontier.
      return {id,name:describe(id),cost:f.cost??null,status,blockers,unknown,unlockSources,grantSources,
        outgoing:outEdges,requires:ids(f.requires),dependencies:ids(f.dependencies),
        risk:outEdges.filter(e=>["lookup","free","protected-free","disable","reenable"].includes(e.kind)),
        specimen:spec,destroysSpecimen:f.destroyItem===true||f.destroyItem===1};
    });
    return {rows,conflicts,unknownSnapshotIds,counts:Object.fromEntries([...new Set(rows.map(x=>x.status))].map(status=>[status,rows.filter(x=>x.status===status).length]))};
  }
  function delta(before,after){
    const a=evaluate(before),b=evaluate(after),prior=new Map(a.rows.map(r=>[r.id,r]));
    const ready=r=>r.status==="manual-candidate"||r.status==="manual-conditional";
    return {newManual:b.rows.filter(r=>ready(r)&&!ready(prior.get(r.id))),
      lostManual:b.rows.filter(r=>!ready(r)&&ready(prior.get(r.id))),
      newlyCompleted:b.rows.filter(r=>r.status==="completed"&&prior.get(r.id).status!=="completed"),
      newlyClosed:b.rows.filter(r=>r.status==="closed"&&prior.get(r.id).status!=="closed"),
      reenabled:b.rows.filter(r=>r.status!=="closed"&&prior.get(r.id).status==="closed")};
  }
  return {evaluate,delta,describe,all,byId};
}
