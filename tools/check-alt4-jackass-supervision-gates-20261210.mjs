import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-supervision-20261210.mjs');
assert.equal(sha(src),'ac0ac8ab90f06388964005bd62af91d619e702b84635daf3b2b96509842b78ef');
let s=src.toString();
const anchor='s=s.replace(anchor,extra+anchor);';
assert.equal(s.split(anchor).length,2);
const init=`const gateResolve=r=>({... (r.refNode?gateResolve(r.refNode):{}),...r});
const gateRules=ev.eventScripts.map(gateResolve);
const gateIds=[...new Set(gateRules.flatMap(r=>Object.keys(r.researchTriggers??{})))].sort();
const monthRows=[],eventDemands=[];
const activeBits=w=>gateIds.map(id=>w.researched.has(id)&&!w.disabled.has(id)?'1':'0').join('');
const recordMonths=(w,target,index)=>{for(let m=w.month+1;m<=target;m++)monthRows.push({month:m,index,interpolated:m<target,active:activeBits(w)});};
const originalAppend=trial.append.bind(trial);
trial.append=(a)=>{const before=trial.current();const result=originalAppend(a);if(result.ok&&a.type==='advanceMonth')recordMonths(before,a.month,currentIndex);return result;};
let currentIndex=-1;
monthRows.push({month:0,index:0,interpolated:false,active:activeBits(trial.current())});`;
const additions=[
["let fail=null;", "let fail=null; "+init],
["const a=structuredClone(steps[i]);", "currentIndex=i; const a=structuredClone(steps[i]);"],
["remaps.set(i,trial.actionCount()-1);", "remaps.set(i,trial.actionCount()-1);if(['eventResearch','eventItem'].includes(a.type))eventDemands.push({index:i,month:trial.current().month,event:a.event,script:a.script,type:a.type});if(a.type==='recruit'&&a.profile.startsWith('event:'))eventDemands.push({index:i,month:trial.current().month,event:a.profile.slice(6),script:a.script,type:a.type});"],
["schema:'ALT4_SUPERVISION_MONTH_REPAIR_V1',captureChecks", "schema:'ALT4_SUPERVISION_GATES_V1',gateIds,monthRows,eventDemands,scriptCount:gateRules.length,captureChecks"],
["docs/ALT4_JACKASS_SUPERVISION_20261210.json","docs/ALT4_JACKASS_SUPERVISION_GATES_20261210.json"]
];
// Apply after existing nested patches; inject source patches into rank generator through ethereal additions.
const inject='additions.push(...'+JSON.stringify(additions)+');\n';
s=s.replace(anchor,"s=s.replace(anchor,extra+"+JSON.stringify(inject)+"+anchor);");
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
