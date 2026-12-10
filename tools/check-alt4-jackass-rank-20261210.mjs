import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-gdx005-20261210.mjs');
assert.equal(sha(src),'b7e715cfe6a675d30a2a1c47c37169306fba9f9ba1db71e3e21615b1c898a358');
let s=src.toString();
const anchor="await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));";
assert.equal(s.split(anchor).length,2);
const extra=`
patch("let prison=null;","let prison=null; const rankChecks=[]; let startResearch=new Set();");
patch("if(a.type==='advanceMonth'&&a.month<=trial.current().month)","if(a.type==='eventResearch'&&a.script.startsWith('STR_CAPTAINS_RANK_')){const rr=ev.eventScripts.find(x=>x.type===a.script),w0=trial.current();const gates=Object.entries(rr.researchTriggers??{});const active=id=>w0.researched.has(id)&&!w0.disabled.has(id);assert(gates.every(([id,v])=>active(id)===v));const missing=gates.filter(([id,v])=>startResearch.has(id)!==v);const before=w0.month;let advanced=false;if(missing.length){const rr2=trial.append({type:'advanceMonth',month:before+1});if(!rr2.ok){fail={index:i,reason:rr2.reason,phase:'rank advance'};break;}startResearch=new Set([...w0.researched].filter(id=>!w0.disabled.has(id)));edits.push({beforeOriginalIndex:i,insert:{type:'advanceMonth',month:before+1}});advanced=true;}rankChecks.push({index:i,rank:a.script,before,month:trial.current().month,missing,advanced,minScore:rr.minScore,scoreCertified:false});} if(a.type==='advanceMonth'&&a.month<=trial.current().month)");
patch("const r=trial.append(a);if(i===267)","if(a.type==='advanceMonth'){const pre=trial.current();startResearch=new Set([...pre.researched].filter(id=>!pre.disabled.has(id)));} const r=trial.append(a);if(i===267)");
patch("if(i===244||i===1739){","if(i===244||i===1739){");
patch("next=i===244?10:21","next=i===244?10:Math.max(21,w.month+1)");
patch("const r=trial.append({type:'advanceMonth',month:next});","startResearch=new Set([...w.researched].filter(id=>!w.disabled.has(id)));const r=trial.append({type:'advanceMonth',month:next});");
patch("const next=trial.append({type:'advanceMonth',month:11});","startResearch=new Set([...w.researched].filter(id=>!w.disabled.has(id)));const next=trial.append({type:'advanceMonth',month:11});");
patch("schema:'ALT4_GDX005_MONTH_REPAIR_V1',prison,accepted","schema:'ALT4_RANK_MONTH_REPAIR_V1',rankChecks,prison,accepted");
patch("docs/ALT4_JACKASS_GDX005_20261210.json","docs/ALT4_JACKASS_RANK_20261210.json");
`;
 // Nested generator replacement must run after GDX005 patches, not before.
s=s.replace(anchor,extra+anchor);
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
