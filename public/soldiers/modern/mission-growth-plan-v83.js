// Fixed-schedule probability calculation for X-Piratez v.o2 / OXCE improveStat.
// Conditional on awarded XP. No battle or calendar simulation.
const TIERS=[{"xp":1,"min":0,"max":1},{"xp":3,"min":1,"max":3},{"xp":6,"min":1,"max":4},{"xp":11,"min":2,"max":6}];
function gcd(a,b){while(b){[a,b]=[b,a%b];}return a;}
function enumeratePlans(maxMissions=10){
 if(!Number.isInteger(maxMissions)||maxMissions<1||maxMissions>10)throw Error('mission-count-out-of-range');
 const plans=[];
 function visit(start,xps,dist,denom,min,max){
  if(xps.length){
   const tail=Array(dist.length+1).fill(0n);for(let j=dist.length-1;j>=0;j--)tail[j]=tail[j+1]+dist[j];
   plans.push({xp:xps.reduce((a,b)=>a+b,0),missions:xps.length,xps,min,max,tail,denom});
  }
  if(xps.length===maxMissions)return;
  for(let i=start;i<TIERS.length;i++){
   const t=TIERS[i],next=Array(dist.length+t.max).fill(0n);
   for(let j=0;j<dist.length;j++)for(let v=t.min;v<=t.max;v++)next[j+v]+=dist[j];
   visit(i,[...xps,t.xp],next,denom*BigInt(t.max-t.min+1),min+t.min,max+t.max);
  }
 }
 visit(0,[],[1n],1n,0,0);return plans;
}
function probability(plan,deficit){
 const num=deficit<=0?plan.denom:plan.tail[deficit]??0n,den=plan.denom,g=gcd(num,den);
 return {n:num/g,d:den/g};
}
function compareProbability(a,b){const v=a.n*b.d-b.n*a.d;return v>0n?1:v<0n?-1:0;}
function buildCatalog({maxDeficit=20,maxMissions=10}={}){
 if(!Number.isInteger(maxDeficit)||maxDeficit<1||maxDeficit>30)throw Error('deficit-out-of-range');
 const plans=enumeratePlans(maxMissions),levels=[0,50,80,95,100],rows=[];
 const lex=(a,b)=>{for(let i=0;i<a.length;i++){if(a[i]!==b[i])return a[i]-b[i];}return 0;};
 for(let deficit=1;deficit<=maxDeficit;deficit++){
  const exact=Array.from({length:maxMissions+1},()=>Array(levels.length).fill(null));
  for(const plan of plans){
   const p=probability(plan,deficit);
   if(p.n===0n)continue;
   for(let j=0;j<levels.length;j++){
    if(p.n*100n<BigInt(levels[j])*p.d)continue;
    const current=exact[plan.missions][j];
    const cmp=current?compareProbability(p,current.p):1;
    if(!current||plan.xp<current.plan.xp||(plan.xp===current.plan.xp&&(cmp>0||(cmp===0&&lex(plan.xps,current.plan.xps)<0))))exact[plan.missions][j]={plan,p};
   }
  }
  function encode(best){if(!best)return null;const {plan,p}=best;return {xp:plan.xp,missions:plan.missions,perMissionXp:plan.xps,minimumGain:plan.min,maximumGain:plan.max,probability:{numerator:p.n.toString(),denominator:p.d.toString(),percent:Number(p.n)*100/Number(p.d)}};}
  const cumulative=Array(levels.length).fill(null);
  const byMissions=[];
  for(let m=1;m<=maxMissions;m++){
   for(let j=0;j<levels.length;j++){const a=exact[m][j],b=cumulative[j];if(a&&(!b||a.plan.xp<b.plan.xp||(a.plan.xp===b.plan.xp&&(compareProbability(a.p,b.p)>0||(compareProbability(a.p,b.p)===0&&a.plan.missions<b.plan.missions)))))cumulative[j]=a;}
   byMissions.push({missionLimit:m,targets:levels.map((level,j)=>({level,exact:encode(exact[m][j]),atMost:encode(cumulative[j])}))});
  }
  rows.push({deficit,byMissions});
 }
 return {schema:'ATLAS_MISSION_GROWTH_PLAN_V1',maxDeficit,maxMissions,thresholds:levels,tiers:TIERS,planCount:plans.length,rows,
 assumptions:['Fixed per-mission awarded XP counts; independent uniform integer improvement rolls within native ranges.','Target does not exceed the raw stat cap, with no intervening transformations or other stat changes.','Level 0 means strictly positive success probability, not zero probability.','XP is the sum of planned awarded counter units, not attacks, hits, or guaranteed actual expenditure.','One smallest XP representative per tier suffices for minimizing total awarded XP; schedules are unordered multisets, probability is invariant to order.','Ties prefer higher probability, then fewer missions (at-most mode), then lexicographic XP schedule. No adaptive policy, tactical simulation, or native RNG replay.']};
}
export {buildCatalog};
