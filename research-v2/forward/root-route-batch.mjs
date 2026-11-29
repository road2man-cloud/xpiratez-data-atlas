// Incremental source-bound route production. Only the shared verifier can mutate research state.
export function advanceRootRouteBatch(data, adapter, previous=null, options={}){
  const {makeForwardIndex,forwardCandidates,newForwardSession}=adapter;
  const {maxDepth=24,additionalNodes=24,assumeRootFunctions=false,selection='deepest',rootIds=null}=options;
  const initialFunctions=[...new Set(options.initialFunctions||[])].sort();
  const awardKinds=[...new Set(options.awardKinds||[])].sort();
  const campaignDifficulty=options.campaignDifficulty??null,contextual=options.contextual===true;
  if(!['deepest','coverage'].includes(selection)||initialFunctions.some(x=>typeof x!=='string'||!x)||
    rootIds!==null&&!Array.isArray(rootIds)||awardKinds.some(x=>!['event','mission'].includes(x))||
    campaignDifficulty!==null&&(!Number.isInteger(campaignDifficulty)||campaignDifficulty<0||campaignDifficulty>4))
    throw Error('Invalid scenario options');
  for(const [k,n] of Object.entries({maxDepth,additionalNodes}))if(!Number.isSafeInteger(n)||n<1||n>1200)throw Error('Invalid '+k);
  const index=makeForwardIndex(data), copy=x=>JSON.parse(JSON.stringify(x));
  const key=c=>JSON.stringify([c.kind,c.id,c.source??null,c.script??null]);
  const order=(a,b)=>key(a)<key(b)?-1:key(a)>key(b)?1:0;
  const candidates=s=>forwardCandidates(index,s.current()).sort(order);
  const compact=c=>({id:c.id,kind:c.kind,conditional:!!c.conditional,...(c.missing?{missing:c.missing}:{}),
    ...(c.conditions?.length?{conditions:c.conditions}:{}),...(c.source?{source:c.source}:{}),...(c.script?{script:c.script}:{})});
  const awardSet=new Set(awardKinds);
  const ready=c=>c.kind==='free'||c.kind==='lab'&&!c.conditional||
    c.kind==='event'&&awardSet.has('event')||c.kind==='mission'&&awardSet.has('mission');
  const newSession=()=>newForwardSession(data,{contextual});
  const base=newSession();
  const commonPrelude=[
    ...(campaignDifficulty===null?[]:[{type:'campaignContext',difficulty:campaignDifficulty,assumption:true}]),
    ...(initialFunctions.length?[{type:'externalInputs',functions:initialFunctions,items:{},assumption:true,
      reason:'Campaign start base functions scenario; observed initial options, actual initial base layout not established'}]:[])
  ];
  for(const step of commonPrelude){const a=base.append(step);if(!a.ok)throw Error('Initial functions: '+a.reason);}
  const all=candidates(base);
  const labs=all.filter(c=>c.kind==='lab'), roots=labs.filter(c=>!Object.keys(c.missing?.items||{}).length);
  const pack=previous?copy(previous):{schema:'XPZ_VO2_ROOT_FORWARD_V2',sourceVersion:data.meta.mod.version,
    sourceHashes:data.meta.source.rules,engineRevision:options.engineRevision??null,actualGameCertified:false,exhaustive:false,
    policy:{assumeRootFunctions,initialFunctions,campaignDifficulty,contextual,awardKinds,
      externalAcquisition:'not synthesized',ordering:'newly opened executable candidates first; event/mission outcomes explicitly assumed'},
    excludedInitialSpecimenCount:labs.length-roots.length,roots:roots.map(c=>({root:compact(c),prelude:[],nodes:[],rootStatus:'pending',rejected:[]}))};
  if(pack.schema!=='XPZ_VO2_ROOT_FORWARD_V2'||pack.sourceVersion!==data.meta.mod.version||
    JSON.stringify(pack.sourceHashes)!==JSON.stringify(data.meta.source.rules)||
    pack.engineRevision!==(options.engineRevision??null)||pack.policy.assumeRootFunctions!==assumeRootFunctions||
    JSON.stringify(pack.policy.initialFunctions||[])!==JSON.stringify(initialFunctions)||
    (pack.policy.campaignDifficulty??null)!==campaignDifficulty||(pack.policy.contextual===true)!==contextual||
    JSON.stringify(pack.policy.awardKinds||[])!==JSON.stringify(awardKinds)||
    JSON.stringify(pack.roots.map(r=>r.root))!==JSON.stringify(roots.map(compact)))throw Error('Checkpoint source or scenario mismatch');
  for(let ri=0;ri<roots.length;ri++){
    const root=roots[ri],tree=pack.roots[ri];let produced=0;
    if(rootIds!==null&&!rootIds.includes(root.id))continue;
    if(!tree.prelude.length&&commonPrelude.length)tree.prelude=copy(commonPrelude);
    if(root.conditional&&!assumeRootFunctions){tree.rootStatus='blocked-root';continue;}
    if(root.conditional&&!tree.nodes.length&&tree.rootStatus!=='rejected-root'&&!tree.prelude.some(p=>p.reason==='Conditional starting-base function; acquisition not established')){
      const functions=root.missing?.functions||[];
      if(!functions.length){tree.rootStatus='blocked-root';continue;}
      tree.prelude=[...copy(commonPrelude),{type:'externalInputs',functions,items:{},assumption:true,reason:'Conditional starting-base function; acquisition not established'}];
    }
    // Exact full-world equivalence; never collapse differing free-award order or resources.
    // Only opt in for lab/free-only routes; history-sensitive external steps are excluded.
    const canonical=v=>{
      if(v instanceof Set)return ['Set',[...v].map(canonical).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))];
      if(v instanceof Map)return ['Map',[...v].map(([k,x])=>[canonical(k),canonical(x)]).sort((a,b)=>JSON.stringify(a[0]).localeCompare(JSON.stringify(b[0])))];
      if(Array.isArray(v))return ['Array',v.map(canonical)];
      if(v===undefined)return ['Undefined'];
      if(v&&typeof v==='object')return ['Object',Object.keys(v).sort().map(k=>[k,canonical(v[k])])];
      return ['Primitive',v];
    };
    const deduplicate=options.deduplicate===true&&!awardKinds.length;
    const seen=new Map();
    const fingerprint=(world,conditional)=>JSON.stringify([conditional,canonical(world)]);
    const byId=id=>{const n=tree.nodes[id];if(!n||n.id!==id)throw Error('Broken checkpoint node '+id);return n};
    function reconstruct(parent){
      const s=newSession();
      for(const step of tree.prelude){const a=s.append(step);if(!a.ok)throw Error('Prelude: '+a.reason);}
      const path=[];let n=parent===null?null:byId(parent);
      while(n){path.push(n);if(path.length>tree.nodes.length||n.parent!==null&&n.parent>=n.id)throw Error('Invalid checkpoint ancestry');n=n.parent===null?null:byId(n.parent)}
      for(const saved of path.reverse()){
        const a=s.append(saved.step);
        if(!a.ok||JSON.stringify(a.trace)!==JSON.stringify(saved.trace))throw Error('Checkpoint replay mismatch at '+saved.id);
      }
      return s;
    }
    if(deduplicate)for(const n of tree.nodes){
      const k=fingerprint(reconstruct(n.id).current(),n.conditional);
      const old=seen.get(k);
      if(!old||n.depth<old.depth)seen.set(k,n);
    }
    function add(parent,choice){
      const s=reconstruct(parent),prior=candidates(s),selected=prior.find(c=>key(c)===choice.key);
      if(!selected||!ready(selected)||JSON.stringify(selected.step)!==JSON.stringify(choice.step))throw Error('Checkpoint candidate mismatch '+choice.key);
      const a=s.append(selected.step);
      if(!a.ok){choice.status='rejected';tree.rejected.push({parent,step:choice.step,reason:a.reason});return;}
      const world=s.current(),next=candidates(s),old=new Set(prior.map(key)),nextReady=next.filter(ready);
      nextReady.sort((a,b)=>Number(old.has(key(a)))-Number(old.has(key(b)))||order(a,b));
      const opened=next.filter(c=>!old.has(key(c)));
      const counts={};for(const c of next){const k=c.kind==='event'?'eventAssumption':c.kind==='mission'?'missionAssumption':ready(c)?'executable':c.kind;counts[k]=(counts[k]||0)+1;}
      const conditional=!!(tree.prelude.length||(parent!==null&&byId(parent).conditional)||selected.conditional||a.trace?.conditional);
      const signature=deduplicate?fingerprint(world,conditional):null;
      const equivalent=deduplicate?seen.get(signature):null;
      if(parent!==null&&equivalent&&equivalent.depth<=byId(parent).depth+1){
        choice.status='equivalent';choice.equivalentTo=equivalent.id;return;
      }
      const n={id:tree.nodes.length,parent,depth:parent===null?1:byId(parent).depth+1,step:copy(selected.step),trace:copy(a.trace),
        conditional:!!(tree.prelude.length||(parent!==null&&byId(parent).conditional)||selected.conditional||a.trace?.conditional),
        activeCount:[...world.researched].filter(id=>!world.disabled.has(id)).length,pendingFree:!!world.pendingFree,
        frontierCounts:counts,newlyOpened:opened.map(compact),
        choices:nextReady.map(c=>({key:key(c),step:copy(c.step),conditional:!!c.conditional,
          ...(c.conditions?.length?{conditions:copy(c.conditions)}:{}),status:'pending'}))};
      tree.nodes.push(n);if(deduplicate)seen.set(signature,n);choice.status='produced';choice.child=n.id;produced++;
    }
    if(!tree.nodes.length&&tree.rootStatus!=='rejected-root'){
      const s=reconstruct(null),start=candidates(s).find(c=>key(c)===key(root)&&ready(c));
      if(!start){tree.rootStatus='blocked-root';continue;}
      const choice={key:key(start),step:copy(start.step),status:'pending'};
      add(null,choice);tree.rootStatus=choice.status==='produced'?'produced':'rejected-root';
    }
    while(produced<additionalNodes&&tree.nodes.length){
      let parent,choice;
      const eligible=tree.nodes.filter(n=>n.depth<maxDepth&&n.choices.some(c=>c.status==='pending'));
      if(selection==='coverage'){
        const discovered=new Set(tree.nodes.flatMap(n=>n.trace.added||[]));
        const pending=eligible.flatMap(n=>n.choices.filter(c=>c.status==='pending').map(c=>({n,c,score:Number(!discovered.has(c.step.id||c.step.research))*4+Number(n.pendingFree)*2+
          Number(!c.conditional)+Number(c.step.type==='eventResearch'||c.step.type==='missionResearch')*3})));
        pending.sort((a,b)=>b.score-a.score||b.n.depth-a.n.depth||a.n.id-b.n.id||a.n.choices.indexOf(a.c)-b.n.choices.indexOf(b.c));
        parent=pending[0]?.n;choice=pending[0]?.c;
      }else{parent=eligible.sort((a,b)=>b.depth-a.depth||a.id-b.id)[0];choice=parent?.choices.find(c=>c.status==='pending');}
      if(!parent)break;
      add(parent.id,choice);
    }
    tree.summary={nodes:tree.nodes.length,addedThisBatch:produced,deepest:tree.nodes.reduce((m,n)=>Math.max(m,n.depth),0),
      equivalent:tree.nodes.reduce((n,x)=>n+x.choices.filter(c=>c.status==='equivalent').length,0),
      pending:tree.nodes.reduce((n,x)=>n+x.choices.filter(c=>c.status==='pending').length,0),
      depthDeferred:tree.nodes.filter(n=>n.depth>=maxDepth).reduce((n,x)=>n+x.choices.filter(c=>c.status==='pending').length,0),
      discovered:new Set(tree.nodes.flatMap(n=>n.trace.added||[])).size,
      eventAwards:tree.nodes.filter(n=>n.step.type==='eventResearch').length,
      missionAwards:tree.nodes.filter(n=>n.step.type==='missionResearch').length,
      conditionalNodes:tree.nodes.filter(n=>n.conditional).length};
  }
  pack.lastBatch={maxDepth,additionalNodes,selection,rootIds,deduplicate:options.deduplicate===true&&!awardKinds.length,
    awardKinds,campaignDifficulty,contextual};
  pack.summary={rootCandidates:roots.length,producedRoots:pack.roots.filter(r=>r.rootStatus==='produced').length,
    nodes:pack.roots.reduce((n,r)=>n+r.nodes.length,0),pending:pack.roots.reduce((n,r)=>n+(r.summary?.pending||0),0),
    distinctDiscovered:new Set(pack.roots.flatMap(r=>r.nodes.flatMap(n=>n.trace.added||[]))).size,
    eventAwards:pack.roots.reduce((n,r)=>n+(r.summary?.eventAwards||0),0),
    missionAwards:pack.roots.reduce((n,r)=>n+(r.summary?.missionAwards||0),0),
    conditionalNodes:pack.roots.reduce((n,r)=>n+(r.summary?.conditionalNodes||0),0)};
  return pack;
}
