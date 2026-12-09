import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-birth-max-20261210.mjs');
assert.equal(sha(src),'3c63891a9d1f95179b9a9a5eb36883e5b7d28c80d54022aa7a4d0326154e69b7');
const s=src.toString(),start=s.indexOf('const rejection=fast.newForwardSession'),end=s.indexOf('console.log(\'BIRTH_RESULT ');
assert(start>0&&end>start);
const code=`
const originalSession=newFast.newForwardSession(recovery,{contextual:true});
const alternativeSession=newFast.newForwardSession(recovery,{contextual:true});
const target=404,receipt=405,alt='STR_CAPTAIN_GOLD_EVENTS_2';
const remaps=new Map(),history=[];
const hashWorld=w=>sha(JSON.stringify(stable(w)));
const ruleModule=await import(root+'actual/public/soldiers/modern/event-chronology.js');
let firstFailure=null,accepted=0,checkpoint=null;
for(let i=0;i<steps.length;i++){
 if(i===16)continue;
 const a=structuredClone(steps[i]);
 if(i===1){a.band='max';a.assumeBirthBand=true;}
 if(a.type==='collectItemReward'){assert(remaps.has(a.sourceIndex));a.sourceIndex=remaps.get(a.sourceIndex);}
 const b=structuredClone(a);
 if(i===target||i===receipt)b.script=alt;
 if(i===target){
 const w=alternativeSession.current(),before=hashWorld(w);
 const sources=(recovery.eventResearchSources[a.research]??[]).filter(x=>x.event===a.event).flatMap(x=>x.scripts);
 const sr=sources.find(x=>x.script===alt);assert(sr);
 const verdict=ruleModule.eventScriptVerdict({...sr,eventId:a.event},ruleModule.eventTriggerState(w),{mode:'current'});
 const count=history.filter(x=>x.script===alt&&['eventResearch','eventItem'].includes(x.type)).length;
 checkpoint={index:i,month:w.month,original:a,alternative:b,verdict,priorAltExecutions:count,optimisticAltCapacity:w.month+1,beforeHash:before,source:sr};
 }
 const ra=originalSession.append(a);assert(ra.ok,String(i)+': '+ra.reason);
 const rb=alternativeSession.append(b);
 if(!rb.ok){firstFailure={index:i,step:b,reason:rb.reason};break;}
 remaps.set(i,accepted++);history.push(b);
 if(i===target||i===receipt)checkpoint[i===target?'eventAccepted':'receiptAccepted']=true;
 if(i===receipt)checkpoint.sameWorldAfterReceipt=hashWorld(originalSession.current())===hashWorld(alternativeSession.current());
}
const w=alternativeSession.current();
const exported=alternativeSession.exportRoute();
assert.equal(exported.steps.length,accepted);
const digest=hashWorld(w),originalDigest=hashWorld(originalSession.current());
const result={schema:'ALT4_JACKASS_EVENT_REPAIR_V1',checkpoint,accepted,firstFailure,research:w.researched.size,disabled:w.disabled.size,month:w.month,digest,originalDigest,sameWorld:!firstFailure&&digest===originalDigest,routeDelta:{source:'ALT4_JACKASS_BASELINE_VECTOR_20261209.json',removeOriginalIndex:16,birth:{index:1,band:'max',assumeBirthBand:true},replaceScriptAtOriginalIndices:[target,receipt],script:alt,remapRewardSourceIndices:true},actualGameCertified:false,admittedForPruning:false,actualCandidatesRemoved:0,limitations:['Single attribution repair only; optimistic cumulative slack does not prove actual monthly spawn eligibility or allocation','Other cadence violations remain','No native gameplay executed']};
console.log('REPAIR_RESULT '+JSON.stringify(result));
`;
const replaced=s.slice(0,start)+code+s.slice(end).replace("console.log('BIRTH_RESULT '+JSON.stringify(result));","");
await import('data:text/javascript;base64,'+Buffer.from(replaced).toString('base64'));
