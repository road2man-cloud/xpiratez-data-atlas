import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import yaml from 'js-yaml';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rawRoot='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/';
const nativeRoot='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/';
const read=(p,h)=>{const b=readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8');};
const raw=read(rawRoot+'Piratez_Events.rul','00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const native=read(nativeRoot+'Geoscape/GeoscapeState.cpp','1a2f7181917954c750c1cd6b54b3f55ffd55e8a025c120133cb84b8887ff3027');
const popup=read(nativeRoot+'Geoscape/GeoscapeEventState.cpp','403a2eaf47c3404847b56e69e01b28da746bd6e2e2cde71b6bda86b9db4c7b90');
assert(native.includes('if (isNewMonth)')&&native.includes('possibleSeqEvents.front()')&&native.includes('possibleRngEvents.choose()')&&native.includes('eventCommand->generate(save->getMonthsPassed())'));
assert(popup.includes('const RuleResearch *eventResearch = possibilities.at(pickResearch)')&&popup.includes('geo->determineAlienMissions(false, &_eventRule)'));
const parsed=yaml.load(raw),scripts=parsed.eventScripts,events=parsed.events;
assert(Array.isArray(scripts)&&Array.isArray(events));
const resolve=(r,seen=new Set())=>{assert(!seen.has(r));seen.add(r);return {...(r.refNode?resolve(r.refNode,seen):{}),...r};};
const rules=scripts.map(r=>resolve(r)),byId=new Map(rules.map(r=>[r.type,r]));
const eventById=new Map(events.map(r=>[r.name,resolve(r)]));
const route=JSON.parse(read('docs/ALT4_JACKASS_BASELINE_VECTOR_20261209.json','b82f64333ed257d6599a16ce05e965d85138a43517bcf87644793869e8a5549a')).route;
const modes=(r,id,m)=>{const out=[];if((r.oneTimeSequentialEvents??[]).includes(id))out.push('sequential');if((r.oneTimeRandomEvents?.[id]??0)>0)out.push('oneTimeRandom');const weights=Object.keys(r.eventWeights??{}).map(Number).filter(x=>x<=m).sort((a,b)=>b-a);if(weights.length&&(r.eventWeights[weights[0]][id]??0)>0)out.push('repeatable');return out;};
const eligibleMonths=(r,id,m)=>{let count=0;for(let k=0;k<=m;k++)if(k>=(r.firstMonth??0)&&((r.lastMonth??-1)===-1||k<=r.lastMonth)&&modes(r,id,k).includes('repeatable')&&(r.executionOdds??100)>0)count++;return count;};
let month=0;const rows=[],groups=new Map(),eventCounts=new Map(),scriptCounts=new Map(),unresolved=[];
for(const [index,s] of route.steps.entries()){
 if(s.type==='advanceMonth')month=s.month;
 if(!['eventResearch','eventItem'].includes(s.type))continue;
 const r=byId.get(s.script),e=eventById.get(s.event);
 if(!r||!e){unresolved.push({index,month,script:s.script,event:s.event,reason:'missing source'});continue;}
 const possible=modes(r,s.event,month);
 const allModes=new Set();for(let k=0;k<=month;k++)for(const x of modes(r,s.event,k))allModes.add(x);
 const row={index,month,script:s.script,event:s.event,type:s.type,research:s.research??null,possible:[...allModes]};
 if(!allModes.size){unresolved.push({...row,reason:'no source mode'});continue;}
 if(s.type==='eventResearch'&&!e.researchList?.includes(s.research))unresolved.push({...row,reason:'research absent from raw list'});
 rows.push(row);
 const key=JSON.stringify([month,s.script]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);
 // Conservative cumulative per-script bound: allow all three channels every eligible month,
 // even if triggers were not met, and allow delayed delivery from earlier months.
 const n=(scriptCounts.get(s.script)??0)+1;scriptCounts.set(s.script,n);
 let upper=0;for(let k=0;k<=month;k++)if(k>=(r.firstMonth??0)&&((r.lastMonth??-1)===-1||k<=r.lastMonth)&&(r.executionOdds??100)>0){
 const weights=Object.keys(r.eventWeights??{}).map(Number).filter(x=>x<=k).sort((a,b)=>b-a);
 upper+=Number((r.oneTimeSequentialEvents??[]).length>0)+Number(Object.keys(r.oneTimeRandomEvents??{}).length>0)+Number(weights.length>0);
 }
 row.scriptCumulative=n;row.scriptUpper=upper;row.scriptExcess=n>upper;
 // Even allow every other monthly script that can generate this event, regardless of route label,
 // and all one-time categories as separate slots. Research-triggered event spawns are not counted.
 const ec=(eventCounts.get(s.event)??0)+1;eventCounts.set(s.event,ec);
 row.eventCumulative=ec;row.monthlyEventUpper=rules.reduce((sum,x)=>sum+eligibleMonths(x,s.event,month)+Number((x.oneTimeSequentialEvents??[]).includes(s.event))+Number((x.oneTimeRandomEvents?.[s.event]??0)>0),0);
 row.monthlyEventExcess=ec>row.monthlyEventUpper;
}
const repeated=[...groups.values()].filter(x=>x.length>1);const excess=rows.filter(x=>x.scriptExcess),global=rows.filter(x=>x.monthlyEventExcess);
const report={schema:'ALT4_JACKASS_EVENT_CADENCE_V1',sourceCount:rows.length,unresolved,repeatSlots:repeated.length,repeatExcess:repeated.reduce((n,x)=>n+x.length-1,0),scriptCumulativeExcess:excess.length,firstScriptExcess:excess[0]??null,monthlyEventExcess:global.length,firstMonthlyEventExcess:global[0]??null,largestSlots:repeated.sort((a,b)=>b.length-a.length).slice(0,8).map(x=>({month:x[0].month,script:x[0].script,count:x.length,events:[...new Set(x.map(y=>y.event))]})),scriptExcessById:Object.fromEntries([...new Set(excess.map(x=>x.script))].map(k=>[k,excess.filter(x=>x.script===k).length])),limitations:['Cumulative bound allows delayed delivery and ignores trigger eligibility, so over-counting capacity is intentional','Script attribution is fixed in route; alternate scripts may repair it','Global monthly bound excludes non-monthly research/instant spawns; no universal impossibility claim','No chronological repair or native gameplay executed'],actualGameCertified:false,finalCombination:false,admittedForPruning:false,actualCandidatesRemoved:0};
console.log(JSON.stringify(report));
