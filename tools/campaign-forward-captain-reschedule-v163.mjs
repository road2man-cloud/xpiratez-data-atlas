// V163: re-time existing action receipts; no research state grafts.
// Preserve original V162 route as a separate control.
import assert from 'node:assert/strict';
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
function retime(value,from,to){
 if(Array.isArray(value))return value.map(x=>retime(x,from,to));
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,k==='month'&&v===from?to:retime(v,from,to)]));
 return value;
}
export function rescheduleCaptainRoute({world,base,supply,apply,ledger}){
 let w=world;const actions=[],replaced=[],omitted=[],failures=[],boundaries=[],moved=[];
 function commit(a,r){assert(r.ok);w=r.world;actions.push(a);return true;}
 function use(a){if(!a)return false;const r=apply(w,a);if(!r.ok)return false;return commit(a,r);}
 function original(i){
  const a=base.actions[i],r=apply(w,a);
  if(r.ok)return commit(a,r);
  if(i>=196&&w.month!==34){
   const fresh=retime(a,34,w.month);
   if(JSON.stringify(fresh)!==JSON.stringify(a)){
    const rr=apply(w,fresh);
    if(rr.ok){replaced.push({index:i,reason:'month-bound proof revalidated',original:a,replacement:fresh});return commit(fresh,rr);}
   }
   const options=[];
   if(a.item&&Number.isSafeInteger(a.minimum))options.push(supply.action(w,a.item,a.minimum));
   if(a.research)options.push(supply.award(w,a.research),supply.victory(w,a.research));
   if(a.type==='gdxDuelVictoryV159')options.push(supply.duel(w));
   if(a.type==='gdxHouseRecoveryV160')options.push(supply.house(w));
   if(a.type==='logisticsAirEventV162')options.push(supply.air(w));
   if(a.type==='logisticsScavengingV162')options.push(supply.scavenging(w));
   for(const fresh of options.filter(Boolean)){
    const rr=apply(w,fresh);
    if(rr.ok){replaced.push({index:i,reason:'source factory revalidated',original:a,replacement:fresh});return commit(fresh,rr);}
   }
   if(!w.pendingFree&&((a.type==='research'&&active(w,a.id))||(a.type==='freeResearch'&&active(w,a.research)))){
    omitted.push({index:i,action:a,reason:'already completed by new rank event'});return true;
   }
   if(!w.pendingFree&&a.item&&Number.isSafeInteger(a.minimum)&&(w.items[a.item]||0)>=a.minimum){
    omitted.push({index:i,action:a,reason:'existing stock meets original minimum'});return true;
   }
  }
  failures.push({index:i,action:a,reason:r.reason,month:w.month});return false;
 }
 function boundary(n){
  const id='STR_CAPTAINS_RANK_0'+n;
  if(active(w,id))return true;
  if(w.pendingFree){boundaries.push({rank:n,ok:false,reason:'pending-free'});return false;}
  const before=ledger.report(w),prior=before.currentMonthResearchSubtotal,from=w.month;
  if(!use({type:'advanceMonth',month:from+1,assumeContinuity:true})){boundaries.push({rank:n,ok:false,reason:'month transition rejected',from,prior});return false;}
  const candidate=supply.captainRank(w,id);
  if(!candidate||!use(candidate)){boundaries.push({rank:n,ok:false,reason:'rank predicate not met',from,prior});return false;}
  for(let k=0;k<32&&w.pendingFree;k++){
   const p=w.pendingFree,id=p.choices[0];
   if(!id||!use({type:'freeResearch',source:p.source,research:id,assumeOutcome:!p.sequential&&p.choices.length>1})){boundaries.push({rank:n,ok:false,reason:'rank free award unresolved',from,prior});return false;}
  }
  boundaries.push({rank:n,ok:true,from,month:w.month,receipt:candidate});return true;
 }
 const moves=new Set(Array.from({length:15},(_,i)=>1107+i));
 let complete=true;
 for(let i=0;i<base.actions.length;i++){
  if(moves.has(i))continue;
  if(i===412&&!boundary(5)){complete=false;break;}
  if(i===633){
   if(!boundary(6)){complete=false;break;}
   // Guild interrogation is now complete; move the exact prior receipt block
   // forward, before the Academy commander and rank-07 boundary.
   for(const j of moves){if(!original(j)){complete=false;break;}moved.push({index:j,beforeParentIndex:i});}
   if(!complete)break;
  }
  if(i===905&&!boundary(7)){complete=false;break;}
  if(!original(i)){complete=false;break;}
 }
 // Complete the remaining educational prerequisites in month 37 before
 // closing it. These are productive new researches, not score injections.
 if(complete){
  const targets=['STR_CONTACT_KRAZY_HANNA','STR_FLINTLOCK_BALLS_WP','STR_CHEMISTRY','STR_CONTACT_THEBAN','STR_DIPLOMACY','STR_SCHOOLING_2_B','STR_INDUSTRIAL_PRINTER','STR_JUDICAL_EDUCATION'];
  for(const id of targets){
   if(active(w,id))continue;
   if(!use({type:'research',id})){failures.push({phase:'pre-rank-08-production',id,reason:'research not yet available'});continue;}
   for(let j=0;j<32&&w.pendingFree;j++){
    const p=w.pendingFree;if(!use({type:'freeResearch',source:p.source,research:p.choices[0],assumeOutcome:!p.sequential&&p.choices.length>1})){complete=false;break;}
   }
   if(!complete)break;
  }
 }
 if(complete&&!boundary(8))complete=false;
 return {world:w,actions,replaced,omitted,failures,boundaries,moved,complete};
}
