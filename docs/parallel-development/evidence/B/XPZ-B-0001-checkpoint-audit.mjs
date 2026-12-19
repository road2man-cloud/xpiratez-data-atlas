import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

// Read-only audit of the exact current-main ALT4 snapshot recovered from artifact 15875876044.
// Input: extracted alt4-direct-next.js. Parse data, never execute the artifact.
const bytes=readFileSync(process.argv[2]);
const gitBlob=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
const rawSha256=createHash('sha256').update(bytes).digest('hex');
assert.equal(gitBlob,'8db644a23d0444a62717cbb4b93dfdb6e0537a63');
const text=bytes.toString('utf8'),metadata=text.match(/export const directCareerMetadata = "([a-f0-9]+)";/)?.[1];
assert.equal(metadata,'a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e');
const marker='export const directCareerRows = ',at=text.indexOf(marker);
assert(at>=0);
const rows=JSON.parse(text.slice(at+marker.length).trim().replace(/;$/,''));
const candidates=Object.entries(rows).filter(([k,r])=>k.startsWith('alternating:ALT4:')&&r.extensionReplay?.incrementalCheckpoint);
assert.equal(candidates.length,1);
const [rowKey,row]=candidates[0],cp=row.extensionReplay.incrementalCheckpoint,actions=row.actions;
assert.equal(actions.length,2076);
assert.equal(cp.actionCount,actions.length);
assert.equal(cp.sourceMetadataSha256,metadata);
assert.deepEqual(cp.chronologicalHistory.map(r=>r.step),actions);
assert.equal(row.actualGameCertified,false);
assert.equal(row.finalAdmission,false);

// Key expressions transcribed from main blob 6f2ae904... and B commit 00c630ca.
// This is key/history analysis only, not execution of the game or whole replay engine.
function mainKey(e){
 return JSON.stringify([e?.item,e?.terrain,e?.block,e?.deployment,e?.mission,e?.script,e?.oncePerCampaign===true?null:e?.month]);
}
const deploymentPlacement=p=>p==='deploymentItemSet'||p==='deploymentLiveCapture';
function branchKey(e){
 const deployed=deploymentPlacement(e?.placement),bounded=deployed&&e?.oncePerCampaign===true;
 return JSON.stringify([e?.item,deployed?null:e?.terrain,deployed?null:e?.block,e?.deployment,e?.mission,bounded?null:e?.script,bounded?null:e?.month]);
}
const maps=[];let month=0;
for(const [i,step] of actions.entries()){
 if(step.type==='advanceMonth'){assert(Number.isSafeInteger(step.month)&&step.month>=month);month=step.month;}
 if(!Object.hasOwn(step,'mapLootEvidence'))continue;
 const e=step.mapLootEvidence;
 assert.equal(step.type,'externalInputs');assert.equal(step.assumption,true);
 assert.equal((step.functions||[]).length,0);assert.equal(Number(step.funds||0),0);
 assert.deepEqual(step.items,{[e.item]:1});assert.equal(e.month,month);
 if(deploymentPlacement(e.placement))assert(e.terrain==null&&e.block==null);
 else assert.notEqual(e.oncePerCampaign,true);
 maps.push({action:i+1,e});
}
function groups(xs,key){const m=new Map();for(const x of xs){const k=key(x.e);if(!m.has(k))m.set(k,[]);m.get(k).push(x);}return m;}
function repeats(m){return [...m].filter(([,xs])=>xs.length>1).map(([key,xs])=>({key,actions:xs.map(x=>x.action),scripts:xs.map(x=>x.e.script)}));}
const bounded=maps.filter(x=>deploymentPlacement(x.e.placement)&&x.e.oncePerCampaign===true);
const old=groups(maps,mainKey),patched=groups(maps,branchKey),strictBounded=groups(bounded,e=>JSON.stringify([e.item,e.deployment]));
const legacy=maps.filter(x=>!deploymentPlacement(x.e.placement));
const crossScriptLegacy=repeats(groups(legacy,e=>JSON.stringify([e.item,e.terrain,e.block,e.deployment,e.mission,e.month]))).filter(x=>new Set(x.scripts).size>1);
const summary={gitBlob,rawSha256,metadata,rowKey,actions:actions.length,historyMatches:true,mapActions:maps.length,placements:Object.fromEntries([...groups(maps,e=>e.placement??'fixedOnBlock')].map(([k,xs])=>[k,xs.length])),bounded:bounded.length,mainUnique:old.size,branchUnique:patched.size,boundedItemDeploymentUnique:strictBounded.size,mainDuplicates:repeats(old),branchDuplicates:repeats(patched),boundedItemDeploymentDuplicates:repeats(strictBounded),crossScriptLegacy,unresolvedGoals:cp.unresolvedGoals.map(x=>x.id),actualGameCertified:row.actualGameCertified,finalAdmission:row.finalAdmission};
assert.equal(maps.length,19);assert.equal(bounded.length,16);
assert.equal(summary.mainDuplicates.length,0);assert.equal(summary.branchDuplicates.length,0);assert.equal(summary.boundedItemDeploymentDuplicates.length,0);
assert.deepEqual(crossScriptLegacy.map(x=>x.actions),[[1842,1944]]);
console.log(JSON.stringify(summary,null,2));
