// Group only byte-identical action prefixes for the existing forward-session
// reuse. This changes production order, never the actions or their semantics.
export function orderActionBatch(entries,actionsOf){
 return entries.map((entry,index)=>{const actions=actionsOf(entry);return {entry,index,key:Array.isArray(actions)?JSON.stringify(actions):null};})
  .sort((a,b)=>a.key===null?b.key===null?a.index-b.index:1:b.key===null?-1:a.key<b.key?-1:a.key>b.key?1:a.index-b.index)
  .map(x=>x.entry);
}
export function* orderActionWindows(entries,actionsOf,size=128){
 const n=Math.max(1,Math.min(512,Math.trunc(size)||128));
 for(let i=0;i<entries.length;i+=n)yield* orderActionBatch(entries.slice(i,i+n),actionsOf);
}
// Keep staging bounded and charge it to the caller's existing time budget.
// Unavailable/error entries remain visible to the producer; none are dropped.
export async function* stageActionWindows(entries,load,{size=128,maxRows=Infinity,expired=()=>false,stageMs=10000,now=Date.now}={}){
 const n=Math.max(1,Math.min(512,Math.trunc(size)||128));
 const cap=Math.min(entries.length,Math.max(0,maxRows));
 let cursor=0;
 while(cursor<cap&&!expired()){
  const batch=[],started=now();
  while(cursor<cap&&batch.length<n&&!expired()){
   const row=entries[cursor++];
   try{batch.push({row,actions:await load(row),error:null});}catch(error){batch.push({row,actions:null,error});}
   if(now()-started>=stageMs)break;
  }
  if(!batch.length)break;
  yield* orderActionBatch(batch,x=>x.actions);
 }
}
