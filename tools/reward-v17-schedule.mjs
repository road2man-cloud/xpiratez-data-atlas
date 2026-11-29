// V17: target and exact-prefix scheduling, not an impossibility blacklist.
import {createHash} from 'node:crypto';
import {rewardQueue,selectRewardCheckpoints} from '../public/research-v2/forward/reward-extension-core.js';
import {rankTargetParents} from '../public/research-v2/forward/target-extension-core.js';
const cache=new WeakMap();
export function checkpointSignature(route,at){
 if(!Number.isSafeInteger(at)||at<0||at>route.steps.length)throw Error('Invalid checkpoint');
 let m=cache.get(route);if(!m){m=new Map();cache.set(route,m);}
 if(!m.has(at))m.set(at,createHash('sha256').update(JSON.stringify(route.steps.slice(0,at))).digest('hex'));
 return m.get(at);
}
export function previousRewardFailures(pack,parents){
 const attemptedTargets=new Set(),failed=new Map();
 for(const a of pack.attempts||[]){
  attemptedTargets.add(a.target);
  for(const c of a.checkpoints||[]){
   if(c.status!=='NO_PATH_IN_BUDGET')continue;
   const route=parents.get(c.parent);
   if(!route||!Number.isSafeInteger(c.at)||c.at<0||c.at>route.steps.length)continue;
   const set=failed.get(a.target)||new Set();set.add(checkpointSignature(route,c.at));failed.set(a.target,set);
  }
 }
 return {attemptedTargets,failed};
}
// Preserve the category ordering from rewardQueue inside each lane.
// Two fresh targets then one previously attempted target.
export function interleaveRewardTargets(rows,attempted,limit){
 const fresh=rows.filter(r=>!attempted.has(r.id)),old=rows.filter(r=>attempted.has(r.id)),out=[];
 while(out.length<limit&&(fresh.length||old.length)){
  for(let i=0;i<2&&fresh.length&&out.length<limit;i++)out.push(fresh.shift());
  if(old.length&&out.length<limit)out.push(old.shift());
 }
 return out;
}
export function queueV17Rewards(planner,gaps,bySource,history,{limit=300}={}){
 return interleaveRewardTargets(rewardQueue(planner,gaps,bySource,{limit:gaps.rows.length}),history.attemptedTargets,limit);
}
// Prefix equivalence, not candidate ID equivalence. Keep old failures as
// observations: reserve one retry when new supply evidence may change results.
export function pickCheckpointCandidates(historical,ends,failed,{limit=10}={}){
 const seen=new Set(),freshHistory=[],freshEnd=[],old=[];
 for(const [hits,fresh] of [[historical,freshHistory],[ends,freshEnd]])for(const hit of hits){
  const signature=checkpointSignature(hit.route,hit.at);
  if(seen.has(signature))continue;seen.add(signature);
  const retry=failed.has(signature);(retry?old:fresh).push({...hit,retry});
 }
 const freshLimit=Math.max(0,limit-Number(old.length>0)),out=[];
 const historyLimit=Math.ceil(freshLimit*2/3);
 out.push(...freshHistory.splice(0,historyLimit));
 out.push(...freshEnd.splice(0,freshLimit-out.length));
 out.push(...freshHistory.splice(0,freshLimit-out.length));
 out.push(...freshEnd.splice(0,freshLimit-out.length));
 out.push(...old.slice(0,limit-out.length));
 return out;
}
export function selectV17Checkpoints(planner,row,bySource,parents,states,history,{limit=10}={}){
 const historical=selectRewardCheckpoints(planner,{...row,rankedParents:[]},bySource,parents,{limit:Math.max(24,limit*4)});
 const ends=rankTargetParents(planner,row,states,{limit:Math.max(12,limit*3)}).flatMap(hit=>{
  const route=parents.get(hit.candidateId);
  return route?[{route,at:route.steps.length,source:null,kind:'END_STATE',score:hit.score}]:[];
 });
 return pickCheckpointCandidates(historical,ends,history.failed.get(row.id)||new Set(),{limit});
}
