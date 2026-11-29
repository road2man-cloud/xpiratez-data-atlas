// Source-bound forward route sampling; all mutations use the existing chronological verifier.
export function produceRootRoutes(data, adapter, options = {}) {
  const {makeForwardIndex, forwardCandidates, newForwardSession} = adapter;
  const {maxDepth=24,maxNodes=96,width=2,assumeRootFunctions=false} = options;
  for(const [name,n] of Object.entries({maxDepth,maxNodes,width}))
    if(!Number.isSafeInteger(n)||n<1||n>10000) throw Error('Invalid '+name);
  const index=makeForwardIndex(data);
  const key=c=>JSON.stringify([c.kind,c.id,c.source??null,c.script??null]);
  const compact=c=>({id:c.id,kind:c.kind,conditional:!!c.conditional,missing:c.missing??null,source:c.source??null,script:c.script??null,conditions:c.conditions??[]});
  const order=(a,b)=>key(a)<key(b)?-1:key(a)>key(b)?1:0;
  const candidates=s=>forwardCandidates(index,s.current()).sort(order);
  const initial=candidates(newForwardSession(data));
  const roots=initial.filter(c=>c.kind==='lab');
  const result={schema:'XPZ_VO2_ROOT_FORWARD_V1',sourceVersion:data.meta.mod.version,sourceHashes:data.meta.source.rules,
    actualGameCertified:false,exhaustive:false,policy:{maxDepth,maxNodes,width,assumeRootFunctions,
      priority:'newly opened executable laboratory research first; pending free outcomes separately; deterministic bounded sampling',
      exclusions:'repeat, event, mission and unacquired material candidates retained but not automatically executed'},roots:[]};
  for(const root of roots){
    const s=newForwardSession(data), tree={root:compact(root),prelude:[],nodes:[],rejected:[],status:'pending'};
    result.roots.push(tree);
    if(root.conditional){
      const missing=root.missing||{},functions=missing.functions||[];
      if(!assumeRootFunctions||!functions.length||Object.keys(missing.items||{}).length){tree.status='blocked-root';continue;}
      const step={type:'externalInputs',functions,items:{},assumption:true,reason:'Conditional starting-base function scenario; construction/acquisition not established'};
      const a=s.append(step);
      if(!a.ok){tree.status='rejected-root';tree.rejected.push({step,reason:a.reason});continue;}
      tree.prelude.push({step,trace:a.trace});
    }
    const before=candidates(s);
    const start=before.find(c=>key(c)===key(root)&&!c.conditional);
    if(!start){tree.status='blocked-root';continue;}
    function visit(c,parent,depth,prior,budget,inheritedConditional){
      if(budget<1)return 0;
      const applied=s.append(c.step);
      if(!applied.ok){tree.rejected.push({parent,step:c.step,reason:applied.reason});return 0;}
      try{
        const id=tree.nodes.length, world=s.current(), next=candidates(s);
        const earlier=new Set(prior.map(key)),newlyOpened=next.filter(x=>!earlier.has(key(x)));
        const executable=next.filter(x=>x.kind==='free'||x.kind==='lab'&&!x.conditional);
        executable.sort((a,b)=>Number(earlier.has(key(a)))-Number(earlier.has(key(b)))||order(a,b));
        const node={id,parent,depth,step:structuredClone(c.step),trace:applied.trace,
          conditional:inheritedConditional||!!c.conditional||!!applied.trace?.conditional,
          activeCount:[...world.researched].filter(x=>!world.disabled.has(x)).length,
          pendingFree:!!world.pendingFree,frontier:next.map(compact),newlyOpened:newlyOpened.map(compact),
          children:[],omitted:[],status:'expanded'};
        tree.nodes.push(node);
        if(depth>=maxDepth||budget===1||!executable.length){
          node.status=depth>=maxDepth?'depth-limit':budget===1&&executable.length?'node-limit':world.pendingFree?'unresolved-free':next.length?'external-or-repeat-frontier':'no-candidate';
          node.omitted=executable.map(compact);return 1;
        }
        const count=Math.min(executable.length,world.pendingFree?budget-1:width,budget-1);
        node.omitted=executable.slice(count).map(compact);
        let used=1;
        for(let j=0;j<count;j++){
          const remaining=budget-used,share=Math.floor(remaining/(count-j)),child=tree.nodes.length;
          const n=visit(executable[j],id,depth+1,next,share,node.conditional);
          if(n)node.children.push(child);
          used+=n;
        }
        if(node.omitted.length)node.status='sampled';
        if(!node.children.length)node.status='rejected-successors';
        return used;
      }finally{s.undo();}
    }
    visit(start,null,1,before,maxNodes,tree.prelude.length>0);
    tree.status=tree.nodes.length?'produced':'rejected-root';
    tree.summary={nodes:tree.nodes.length,deepest:Math.max(0,...tree.nodes.map(n=>n.depth)),
      discovered:new Set(tree.nodes.flatMap(n=>n.trace?.added||[])).size,conditionalNodes:tree.nodes.filter(n=>n.conditional).length};
  }
  result.summary={rootCandidates:roots.length,producedRoots:result.roots.filter(r=>r.status==='produced').length,
    nodes:result.roots.reduce((n,r)=>n+r.nodes.length,0),
    distinctDiscovered:new Set(result.roots.flatMap(r=>r.nodes.flatMap(n=>n.trace?.added||[]))).size};
  return result;
}
