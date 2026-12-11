// Rev34 C: preserve actual latest checkpoint and attempt-ledger delta evidence.
// Executed exact source blocks and complete pinned data in JS isolate, not Node wrapper or fresh game replay.
// Difference points count a missing subtree as one; not a count of research or actions.
// A owns integration; no main/shared ledger or production writes.
// Next: A must preserve both main direct checkpoint and latest seed in refreshed candidate;
// retain historical tries/pending cascade, never transfer stale state-specific exhaustion or forced-choice evidence;
// let existing acquisitionVersion/stateKey gates invalidate stale lanes. Verify mandatory replay once on refreshed pins.
// A's rank04 work and B/D validations remain untouched. No new admission/certification.
import {execFileSync} from 'node:child_process';
const M="9b4fdf1779b640990111a1d6b051d3ef7ff4414d",A="8b0a94a51ad221eb2451d17dccd110a12db9eb42",path="public/data/soldier-career-normalized-v1-direct.js",wf=".github/workflows/produce-soldier-chronology.yml",pins={"main":"71f85d93e0228a9c0f36434e60fc47677962b049","candidate":"a2b534fcefcae84626c7fd4eda1c73944af75ff1","workflow":"89c1bd6a47f9185f9a7d83590fb6144cc28ef690"};
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024});
const get=(ref,p,sha)=>{const o=ref+':'+p;if(git('rev-parse',o).trim()!==sha)throw Error('blob mismatch '+o);return git('show',o)};
const input={main:get(M,path,pins.main),candidate:get(A,path,pins.candidate),workflow:get(M,wf,pins.workflow)};
function run(input){
 const assert=(x,msg)=>{if(!x)throw Error(msg)};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const read=s=>{const marker="export const directCareerRows = ";const p=s.indexOf(marker);assert(p>=0,"missing export");return {header:s.slice(0,p),rows:JSON.parse(s.slice(p+marker.length).trim().replace(/;$/,""))}};
 const a=read(input.candidate),m=read(input.main);
 const keys=Object.keys(a.rows);assert(eq(keys,Object.keys(m.rows))&&keys.length===1,"row IDs");
 const old=a.rows[keys[0]],latest=m.rows[keys[0]];
 const fields=Object.keys(old);assert(eq(fields,Object.keys(latest)),"fields");
 assert(old.actions.length===2110&&eq(old.actions,latest.actions),"action mismatch");
 assert(old.actualGameCertified===false&&latest.actualGameCertified===false&&old.finalAdmission===false&&latest.finalAdmission===false,"certification drift");
 const delta={};let total=0;
 function compare(x,y,p=[]){if(eq(x,y))return;if(x&&y&&typeof x==="object"&&typeof y==="object"&&Array.isArray(x)===Array.isArray(y)){for(const k of new Set([...Object.keys(x),...Object.keys(y)]))compare(x[k],y[k],[...p,k]);return;}total++;const group=p.slice(0,2).join(".");delta[group]=(delta[group]||0)+1;}
 compare(old,latest);
 const e0=old.extensionReplay.cloudAttempts,e1=latest.extensionReplay.cloudAttempts,t0=e0.targets,t1=e1.targets;
 const k0=Object.keys(t0),k1=Object.keys(t1),both=k0.filter(k=>Object.hasOwn(t1,k)),added=k1.filter(k=>!Object.hasOwn(t0,k)),removed=k0.filter(k=>!Object.hasOwn(t1,k));
 const changed=both.filter(k=>!eq(t0[k],t1[k]));const inc=both.filter(k=>Number(t1[k].tries||0)>Number(t0[k].tries||0)),dec=both.filter(k=>Number(t1[k].tries||0)<Number(t0[k].tries||0));const sum=t=>Object.values(t).reduce((n,r)=>n+Number(r.tries||0),0);
 const commonSig=both.filter(k=>t0[k].stateSignature!==t1[k].stateSignature),otherCloud=Object.keys(e1).filter(k=>k!=="targets"&&!eq(e0[k],e1[k]));
 const probe="STR_DOCTOR_X_KNIGHT_60";assert(t0[probe].tries<t1[probe].tries&&t0[probe].stateSignature!==t1[probe].stateSignature,"probe changed");
 const src=input.workflow.split("\n").map(x=>x.trimStart());
 const one=prefix=>{const xs=src.filter(x=>x.startsWith(prefix));assert(xs.length===1,"anchor "+prefix);return xs[0]};
 const block=(start,end)=>{const i=src.indexOf(one(start)),j=src.findIndex((x,k)=>k>i&&x.startsWith(end));assert(j>i,"block "+start);return src.slice(i,j).join("\n")};
 const build=new Function("recoverySignature","attempts","signature",[
 one("const frontierWidth="),one("const choiceFrontier="),block("const mergeLane=","const mergeAttempt="),block("const mergeAttempt=","const exactActions="),one("const stateTries="),"return {mergeAttempt,stateTries};"].join("\n"));
 const p0=t0[probe],p1=t1[probe],n=build(p1.stateSignature,t1,p1.stateSignature),o=build(p0.stateSignature,t0,p1.stateSignature);
 assert(n.stateTries(probe)===p1.stateTries&&o.stateTries(probe)===0,"state-scoped counter");
 assert(eq(n.mergeAttempt(p0,p1),p1),"cross-state fresh recovery");
 const sameState=n.mergeAttempt(p1,p1);
 assert(sameState.tries===p1.tries&&sameState.stateTries===p1.stateTries,"same state monotonic counter");
 const uniqueSignature="not-a-live-signature";
 assert(build(uniqueSignature,t1,uniqueSignature).stateTries(probe)===0,"unknown state must not inherit state tries");
 const acquisitionLine=one("for(const file of ['public/db-runtime.js'");
 assert(acquisitionLine.includes("precomputed-research-seeds-v10.js")&&acquisitionLine.includes("logical-research-route.js"),"seed/engine identity binding");
 return {status:"pass",rowKey:keys[0],actions:latest.actions.length,headerEqual:a.header===m.header,changedFields:fields.filter(k=>!eq(old[k],latest[k])),diffPoints:total,groups:delta,cloud:{baseActions:[e0.baseActions,e1.baseActions],targets:[k0.length,k1.length],changed:changed.length,added:added.length,removed:removed.length,commonTriesIncreased:inc.length,commonTriesDecreased:dec.length,totalTries:[sum(t0),sum(t1)],commonStateSignatureChanged:commonSig.length,otherChangedFields:otherCloud,probe:{id:probe,tries:[p0.tries,p1.tries],stateTries:[p0.stateTries,p1.stateTries]}},sourceChecks:{latestCounter: n.stateTries(probe),oldRecordAtLatestState:o.stateTries(probe),freshRecoveryPreserved:true,sameStateCountersPreserved:true,unknownStateCounterZero:true,seedAndPlannerHashed:true},actualGameCertified:false,productionChanged:false};
}
const observed={
  "status": "pass",
  "rowKey": "alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0",
  "actions": 2110,
  "headerEqual": true,
  "changedFields": [
    "extensionReplay"
  ],
  "diffPoints": 2757,
  "groups": {
    "extensionReplay.cloudAttempts": 2757
  },
  "cloud": {
    "baseActions": [
      2110,
      2110
    ],
    "targets": [
      935,
      935
    ],
    "changed": 100,
    "added": 0,
    "removed": 0,
    "commonTriesIncreased": 100,
    "commonTriesDecreased": 0,
    "totalTries": [
      11575,
      11731
    ],
    "commonStateSignatureChanged": 100,
    "otherChangedFields": [
      "rootAnalysis"
    ],
    "probe": {
      "id": "STR_DOCTOR_X_KNIGHT_60",
      "tries": [
        124,
        126
      ],
      "stateTries": [
        1,
        2
      ]
    }
  },
  "sourceChecks": {
    "latestCounter": 2,
    "oldRecordAtLatestState": 0,
    "freshRecoveryPreserved": true,
    "sameStateCountersPreserved": true,
    "unknownStateCounterZero": true,
    "seedAndPlannerHashed": true
  },
  "actualGameCertified": false,
  "productionChanged": false
};
const actual=run(input);if(JSON.stringify(actual)!==JSON.stringify(observed))throw Error('result drift');console.log(JSON.stringify(actual));
