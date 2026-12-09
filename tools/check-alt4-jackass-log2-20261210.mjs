import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-birth-max-20261210.mjs');
assert.equal(sha(src),'3c63891a9d1f95179b9a9a5eb36883e5b7d28c80d54022aa7a4d0326154e69b7');
const s=src.toString(),start=s.indexOf('const rejection=fast.newForwardSession'),end=s.indexOf("console.log('BIRTH_RESULT ");
assert(start>0&&end>start);
const code=`
const yaml=(await import('node:module')).createRequire(process.cwd()+'/package.json')('js-yaml');
const events=yaml.load(readFileSync(rawRoot+'/Piratez_Events.rul','utf8'));
const poor='STR_CAP_LOG_2_POOR',awful='STR_CAP_LOG_2_AWFUL',target=1739;
const p=events.events.find(x=>x.name===poor),q=events.events.find(x=>x.name===awful),pr=events.eventScripts.find(x=>x.type===poor),qr=events.eventScripts.find(x=>x.type===awful);
assert.deepEqual(p.researchList,q.researchList);assert.deepEqual(pr.researchTriggers,qr.researchTriggers);assert.deepEqual(pr.facilityTriggers,qr.facilityTriggers);
assert.equal(pr.lastMonth,23);assert.equal(qr.firstMonth,24);
const trial=newFast.newForwardSession(recovery,{contextual:true}),remaps=new Map();
const snap=w=>({month:w.month,research:w.researched.size,disabled:w.disabled.size,active:[...w.researched].filter(x=>!w.disabled.has(x)),funds:w.funds,items:w.items,globalFacilities:w.globalFacilities==null?null:stable(w.globalFacilities)});
let before=null,after=null,fail=null,inserted=false,alternativeProbe=null;
const verdict=w=>Object.entries(pr.researchTriggers).map(([id,required])=>({id,required,active:w.researched.has(id)&&!w.disabled.has(id)}));
for(let i=0;i<steps.length;i++){
 if(i===16)continue;
 const a=structuredClone(steps[i]);if(i===1){a.band='max';a.assumeBirthBand=true;}
 if(a.type==='collectItemReward'){assert(remaps.has(a.sourceIndex));a.sourceIndex=remaps.get(a.sourceIndex);}
 if(i===target){
 const w=trial.current();before={month:w.month,gates:verdict(w),globalFacilities:w.globalFacilities==null?null:stable(w.globalFacilities),localFacilities:[...w.facilities],funds:w.funds};
 const b=trial.exportRoute();
 const alt=newFast.restoreForwardSession(recovery,b);
 const ar=alt.append({type:'advanceMonth',month:24,assumeContinuity:true});
 let er=null;if(ar.ok)er=alt.append({...a,event:awful,script:awful});
 alternativeProbe={advanceAccepted:ar.ok,advanceReason:ar.reason??null,eventAccepted:er?.ok??false,eventReason:er?.reason??null,month:alt.current().month};
 const r=trial.append({type:'advanceMonth',month:21});if(!r.ok){fail={index:i,reason:r.reason,phase:'advance'};break;}inserted=true;
 }
 const r=trial.append(a);if(!r.ok){fail={index:i,step:a,reason:r.reason};break;}remaps.set(i,trial.actionCount()-1);
 if(i===target)after={month:trial.current().month,research:trial.current().researched.size,hasLog2:trial.current().researched.has('STR_CAPTAINS_LOG_02')};
}
const w=trial.current(),digest=sha(JSON.stringify(stable(w)));
const report={schema:'ALT4_JACKASS_LOG2_V1',raw:{poor:{first:pr.firstMonth,last:pr.lastMonth,items:p.everyMultiItemList,points:p.points,timer:p.timer,timerRandom:p.timerRandom},awful:{first:qr.firstMonth,last:qr.lastMonth??null,items:q.everyMultiItemList,points:q.points,timer:q.timer,timerRandom:q.timerRandom},research:p.researchList,facility:pr.facilityTriggers},before,after,alternativeProbe,inserted,accepted:trial.actionCount(),failure:fail,research:w.researched.size,month:w.month,digest,actualGameCertified:false,admittedForPruning:false,actualCandidatesRemoved:0,limitations:['Only LOG02 month transition tested; other event cadence violations remain','Native global facility condition and exact timer not certified','Awful is a local probe only, not a full alternate route']};
console.log('LOG2_RESULT '+JSON.stringify(report));
`;
await import('data:text/javascript;base64,'+Buffer.from(s.slice(0,start)+code+s.slice(end).replace("console.log('BIRTH_RESULT '+JSON.stringify(result));","")).toString('base64'));
