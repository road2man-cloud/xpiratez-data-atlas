// Materialize only fixed, source-indexed item awards from an eventResearch
// occurrence already present in the same successfully replayed history.
// An event flag alone is insufficient. Legacy external inputs are charged
// against the allowance conservatively, including unknown-source inputs.
const arr=x=>Array.isArray(x)?x:[];
const positive=x=>Number.isSafeInteger(x)&&x>0;
export function fixedEventAllowance(data,w,history,item){
  const supply=data.itemSupply?.[item];
  if(!supply?.exists||!Array.isArray(history))return [];
  const prior=history.reduce((n,s)=>{
    const q=s.type==='externalInputs'?s.items?.[item]:0;
    return n+(positive(q)?q:0);
  },0);
  const used=Math.max(prior,Number(w.items?.[item]||0));
  const options=[];
  for(const grant of arr(supply.eventGrants)){
    // A duplicate source row would make its quantity ambiguous.
    if(arr(supply.eventGrants).filter(g=>g.event===grant.event).length!==1)continue;
    const fixed=arr(grant.grants).filter(g=>g.mode==='every'||g.mode==='everyMulti');
    if(!fixed.length||fixed.some(g=>!positive(g.count)))continue;
    const cap=fixed.reduce((n,g)=>n+g.count,0);
    if(!positive(cap)||cap<=used||!(Number(w.generatedEvents?.[grant.event])>=1))continue;
    // Count no more than one occurrence of any event, even when repeatable.
    // Do not sum different sources for the same item: this undercounts
    // uncertain earlier attribution rather than fabricating a second reward.
    const at=history.findIndex(s=>s.type==='eventResearch'&&s.event===grant.event&&
      arr(grant.scriptIds).includes(s.script)&&
      arr(data.eventResearchSources?.[s.research]).some(e=>e.event===s.event&&
        arr(e.scripts).some(sc=>sc.script===s.script&&sc.executionOdds!==0)));
    if(at<0)continue;
    const s=history[at];
    options.push({kind:'eventGrant',item,event:grant.event,script:s.script,research:s.research,
      sourceStep:at,cap,remaining:cap-used});
  }
  return options.sort((a,b)=>b.remaining-a.remaining||a.sourceStep-b.sourceStep||a.event.localeCompare(b.event,'en'));
}
export function validateEventGrant(data,w,step,history){
  const e=step.resourceEvidence,qty=step.items?.[e?.item];
  if(e?.kind!=='eventGrant'||!positive(qty)||e.quantity!==qty||
    Object.keys(step.items||{}).length!==1||step.functions?.length!==0)return false;
  return fixedEventAllowance(data,w,history,e.item).some(a=>
    a.event===e.event&&a.script===e.script&&a.research===e.research&&
    a.sourceStep===e.sourceStep&&a.cap===e.cap&&qty<=a.remaining);
}
export function planEventGrant(data,w,history,item,qty){
  if(!positive(qty))return null;
  const allowance=fixedEventAllowance(data,w,history,item).find(a=>a.remaining>=qty);
  if(!allowance)return null;
  const {remaining,...source}=allowance;
  return {type:'externalInputs',items:{[item]:qty},functions:[],assumption:true,
    reason:'조건부 발생 이벤트의 확정 지급 표본: '+source.event+' / '+item+' × '+qty,
    resourceEvidence:{...source,quantity:qty}};
}
