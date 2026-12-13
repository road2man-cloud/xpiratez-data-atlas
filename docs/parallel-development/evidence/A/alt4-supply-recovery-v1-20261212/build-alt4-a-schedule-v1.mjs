import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const b=readFileSync('forward-main-six-goals-a40-supply-v6-result.json');
assert.equal(sha(b),'3345d56f9c337a053e37692c316f1481274a9660b03e21d93e6ec7012a13196c');
const j=JSON.parse(b),a=JSON.parse(readFileSync('alt4-a-admission-v1-result.json'));assert(j.independentReplay);
const raw=readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez.rul');
assert.equal(sha(raw),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
const lines=raw.toString('utf8').split(/\r?\n/);
const recipes=new Map();let section='',cur=null;
for(const [i,l] of lines.entries()){
 if(/^[A-Za-z][A-Za-z0-9_]*:/.test(l)){section=l.split(':')[0];cur=null;}
 if(section!=='manufacture')continue;
 const m=/^  - name: (\S+)/.exec(l);
 if(m){cur={id:m[1],line:i+1,fields:{}};assert(!recipes.has(cur.id),'duplicate manufacture '+cur.id);recipes.set(cur.id,cur);continue;}
 if(cur){const v=/^    (time|space|cost):\s*(-?\d+)(?:\s|$)/.exec(l);if(v)cur.fields[v[1]]=Number(v[2]);}
}
const monthly={},unmapped=[],ledger=[];let month=0;
const row=m=>monthly[m]??=( {month:m,actions:0,knownHours:0,knownCost:0,unknownTime:0,unknownCost:0,maxSpace:0,nominalNewFacilityCost:0,nominalAddedMaintenance:0} );
for(const [i,s] of j.freshProof.a40SupplyV6.route.steps.entries()){
 if(s.type==='advanceMonth')month=s.month;
 if(s.type!=='manufacture')continue;
 const z=row(month),r=recipes.get(s.recipe),count=s.count??1;z.actions++;
 if(!r){unmapped.push({i,month,id:s.recipe});z.unknownTime++;z.unknownCost++;continue;}
 const {time=null,space=null,cost=null}=r.fields;
 if(time===null)z.unknownTime++;else z.knownHours+=time*count;
 if(cost===null)z.unknownCost++;else z.knownCost+=cost*count;
 z.maxSpace=Math.max(z.maxSpace,space??0);
 ledger.push({i,month,id:s.recipe,count,time,space,cost,line:r.line});
}
for(const f of a.facilityLedger.filter(x=>!['STR_WELL','STR_STILL'].includes(x.id))){const z=row(f.month);z.nominalNewFacilityCost+=f.buildCost??0;z.nominalAddedMaintenance+=f.monthlyCost??0;}
let maintenance=0;
const schedule=Array.from({length:j.summary.month+1},(_,m)=>{const z=row(m);maintenance+=z.nominalAddedMaintenance;return {...z,engineersLowerBound30Day:Math.ceil(z.knownHours/720),tenEngineerHours:7200,excessOverTen:Math.max(0,z.knownHours-7200),nominalMaintenanceIfRetained:maintenance};});
const result={schema:'XPZ_ALT4_A_SCHEDULE_V1',sourceResultSha256:sha(b),sourceRulesSha256:sha(raw),mapped:ledger.length,unmapped,knownHours:ledger.reduce((n,x)=>n+(x.time??0)*x.count,0),knownDirectCost:ledger.reduce((n,x)=>n+(x.cost??0)*x.count,0),schedule,ledger,assumptions:['30 days per month, 24 productive hours per engineer per day, ideal parallelism, no dependency or reserved-space scheduling','facility grants treated as nominal construction commitments, not actual paid costs','missing time or cost not assumed zero; sums cover explicit values only'],actualCashLedger:false,actualScheduleFeasible:false,admitted:false};
writeFileSync('alt4-a-schedule-v1-result.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({mapped:result.mapped,unmapped,knownHours:result.knownHours,knownDirectCost:result.knownDirectCost,peak:[...schedule].sort((a,b)=>b.knownHours-a.knownHours).slice(0,5),unknownTime:schedule.reduce((n,x)=>n+x.unknownTime,0),unknownCost:schedule.reduce((n,x)=>n+x.unknownCost,0)}));
