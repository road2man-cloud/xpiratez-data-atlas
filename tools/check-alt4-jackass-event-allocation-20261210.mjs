import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import yaml from 'js-yaml';
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=(p,h)=>{const b=readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8');};
const raw=yaml.load(read('C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/Piratez_Events.rul','00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6'));
const route=JSON.parse(read('docs/ALT4_JACKASS_BASELINE_VECTOR_20261209.json','b82f64333ed257d6599a16ce05e965d85138a43517bcf87644793869e8a5549a')).route;
const resolve=(r,seen=new Set())=>{assert(!seen.has(r));seen.add(r);return {...(r.refNode?resolve(r.refNode,seen):{}),...r};};
const rules=raw.eventScripts.map(r=>resolve(r));
let month=0;const demands=[];
for(const [index,s] of route.steps.entries()){
 if(s.type==='advanceMonth')month=s.month;
 if(['eventResearch','eventItem'].includes(s.type))demands.push({index,month,event:s.event,script:s.script,type:s.type});
 if(s.type==='recruit'&&s.profile.startsWith('event:'))demands.push({index,month,event:s.profile.slice(6),script:s.script,type:s.type});
}
assert.equal(demands.length,409);
const wanted=new Set(demands.map(d=>d.event));
// Deliberately relaxed: ignore triggers and one-time global uniqueness, permit queued earlier spawns.
// Each script/month/channel still has unit capacity. All raw monthly alternatives allowed.
function solve(extra){
 const slots=[],byEvent=new Map();
 const add=(r,m,channel,ids)=>{ids=[...new Set(ids)].filter(id=>wanted.has(id));if(!ids.length)return;const i=slots.length;slots.push({script:r.type,month:m,channel,ids});for(const id of ids){if(!byEvent.has(id))byEvent.set(id,[]);byEvent.get(id).push(i);}};
 for(let m=0;m<=34+extra;m++)for(const r of rules){
 if(m<(r.firstMonth??0)||((r.lastMonth??-1)!==-1&&m>r.lastMonth)||(r.executionOdds??100)<=0)continue;
 add(r,m,'sequential',r.oneTimeSequentialEvents??[]);
 add(r,m,'oneTimeRandom',Object.entries(r.oneTimeRandomEvents??{}).filter(([,v])=>v>0).map(([k])=>k));
 const keys=Object.keys(r.eventWeights??{}).map(Number).filter(k=>k<=m).sort((a,b)=>b-a);
 if(keys.length)add(r,m,'repeatable',Object.entries(r.eventWeights[keys[0]]).filter(([,v])=>v>0).map(([k])=>k));
 }
 const edges=demands.map(d=>(byEvent.get(d.event)??[]).filter(j=>slots[j].month<=d.month+(d.month===0?0:extra)));
 const owner=new Int32Array(slots.length).fill(-1),assignment=new Int32Array(demands.length).fill(-1);
 function augment(i,seen){for(const j of edges[i]){if(seen.has(j))continue;seen.add(j);const k=owner[j];if(k<0||augment(k,seen)){owner[j]=i;assignment[i]=j;return true;}}return false;}
 let first=null;const unmatched=[];
 for(let i=0;i<demands.length;i++)if(!augment(i,new Set())){unmatched.push(demands[i]);if(!first)first={...demands[i],eligibleSlots:edges[i].length};}
 const allocations=demands.flatMap((d,i)=>assignment[i]<0?[]:[{...d,slot:{script:slots[assignment[i]].script,month:slots[assignment[i]].month,channel:slots[assignment[i]].channel}}]);
 assert.equal(new Set(allocations.map(a=>JSON.stringify(a.slot))).size,allocations.length);
 assert.equal(allocations.length+unmatched.length,demands.length);
 return {extra,matched:allocations.length,unmatched:unmatched.length,first,unmatchedByEvent:Object.fromEntries([...new Set(unmatched.map(d=>d.event))].map(id=>[id,unmatched.filter(d=>d.event===id).length])),allocations};
}
const baseline=solve(0);let lo=0,hi=1;
while(hi<=256&&solve(hi).unmatched)hi*=2;
let minimum=null,solution=null;
if(hi<=256){while(lo+1<hi){const mid=Math.floor((lo+hi)/2);if(solve(mid).unmatched)lo=mid;else hi=mid;}minimum=hi;solution=solve(hi);if(baseline.unmatched===0){minimum=0;solution=baseline;}}
const compact=({allocations,...x})=>x;
if(process.argv.includes('--allocation')){
 assert(solution&&solution.unmatched===0);
 const scripts=[...new Set(solution.allocations.map(a=>a.slot.script))];
 const channels=['sequential','oneTimeRandom','repeatable'];
 const rows=solution.allocations.map(a=>[a.index,scripts.indexOf(a.slot.script),a.slot.month,channels.indexOf(a.slot.channel)]);
 assert(rows.every(r=>r[1]>=0&&r[3]>=0));
 console.log(JSON.stringify({schema:'ALT4_JACKASS_EVENT_SLOT_WITNESS_V1',uniformExtraMonths:minimum,columns:['originalActionIndex','scriptDictionaryIndex','spawnMonth','channelDictionaryIndex'],scripts,channels,rows,allocationSha:sha(JSON.stringify(solution.allocations)),relaxed:true,actualGameCertified:false}));
 process.exit(0);
}
console.log(JSON.stringify({schema:'ALT4_JACKASS_EVENT_ALLOCATION_V1',demands:demands.length,baseline:compact(baseline),minimumUniformExtraMonthsRelaxed:minimum,previousMonthTest:minimum>0?compact(solve(minimum-1)):null,solution:solution?compact(solution):null,allocationSha:solution?sha(JSON.stringify(solution.allocations)):null,limitations:['Optimistic matching only, ignores research/item/facility/country triggers and global one-time uniqueness','Month0 deadlines fixed; all positive deadlines shifted uniformly; this is not a general minimal repair','Delayed events permitted without checking actual timer','No game replay or actual scheduling proof'],actualGameCertified:false,admittedForPruning:false,actualCandidatesRemoved:0}));
