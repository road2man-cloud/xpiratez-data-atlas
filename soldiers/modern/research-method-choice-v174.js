// Bounded nominal method choice. Not a simulation, not a certificate.
export function chooseResearchMethod(id,rules,methodsFor,index,context={}){
 const prior=context.prior||new Set(),disabled=context.disabled||new Set(),visiting=context.visiting||new Set();
 const goals=context.simultaneousGoals||new Set(),maxDepth=4,maxVisits=2000;
 let visits=0;
 function scoreMethod(target,m,trail,depth){
  const penalty={lab:0,unlock:1,lookup:1,free:3,"free-protected":4}[m.kind]??6;
  let score=1+penalty+(m.sample?1:0)+(m.baseFunctions?.length||0)*0.25;
  if(m.kind==="lab"||m.kind==="unlock"){
   if(m.cost===null)score+=3;
   else if(m.cost===0)score+=1;
  }
  for(const req of m.requires){
   if(req==="STR_UNAVAILABLE"||trail.has(req))return Infinity;
   if((rules[req]?.disables||[]).includes(target))score+=1000;
   if([...goals].some(g=>g!==req&&(rules[req]?.disables||[]).includes(g)))score+=1000;
   score+=scoreTopic(req,trail,depth-1);
  }
  return score;
 }
 function scoreTopic(topic,trail,depth){
  if(++visits>maxVisits)return 50;
  if(topic==="STR_UNAVAILABLE"||trail.has(topic))return Infinity;
  if(prior.has(topic)&&!disabled.has(topic))return 0;
  if(disabled.has(topic)&&!(index.get(topic)||[]).some(m=>m.kind==="reenable"))return Infinity;
  if(depth<=0)return 20;
  const next=new Set([...trail,topic]);
  const options=methodsFor(topic);
  if(!options.length)return 100;
  return Math.min(...options.map(m=>scoreMethod(topic,m,next,depth)));
 }
 const methods=methodsFor(id);
 const trail=new Set([...visiting,id]);
 const ranked=methods.map((m,i)=>({method:m,index:i,score:scoreMethod(id,m,trail,maxDepth)})).sort((a,b)=>a.score-b.score||a.index-b.index);
 // If every known method is blocked in this nominal lookahead, retain one for diagnostics.
 // Never claim the chosen method is executable merely because the bounded score is finite.
 return {method:ranked[0]?.method||null,alternatives:ranked.map(x=>({...x.method,nominalScore:Number.isFinite(x.score)?x.score:null})),bounded:true};
}
