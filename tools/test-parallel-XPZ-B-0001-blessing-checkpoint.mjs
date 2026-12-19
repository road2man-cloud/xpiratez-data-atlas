// Read-only focused diagnostic against the immutable 2108-step checkpoint.
// Usage: node tools/test-parallel-XPZ-B-0001-blessing-checkpoint.mjs /path/to/alt4-direct-next.js
// Extract artifact 15939694796 separately. Never evaluate the artifact or write production rows.
// This tests existing modules on the checkpoint projection, not a full campaign replay.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
import {applyItemOnlyEvent,itemOnlyEventIndex} from '../public/soldiers/modern/item-only-event.js';
import {availableItemRewards,applyItemReward} from '../public/research-v2/forward/item-reward-replay.mjs';
import {verifyCampaignSequence} from '../public/soldiers/modern/campaign-proof.js';

const input=process.argv[2];
assert(input,'Pass the extracted immutable artifact file');
const bytes=fs.readFileSync(input);
assert.equal(createHash('sha256').update(bytes).digest('hex'),'5dc77f880e2efcd7ba3b5b21551981e0fd5acbd72d5bf8a5d7906bd9d1bc8aca');
const raw=fs.readFileSync(new URL('../public/data/soldiers-modern-index.json',import.meta.url));
const blob=createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
assert.equal(blob,'270fd95ec03e1c8b64d6d538173afec6f86fb1ed','Use the matching source projection; do not silently test a changed index');
const data=JSON.parse(raw);
const metadata='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
assert.equal(data.meta.mod.version,'v.o2');
assert.equal(data.meta.source.metadataSha256,metadata);
const txt=bytes.toString('utf8');
assert(txt.includes('export const directCareerMetadata = "'+metadata+'";'));
const marker='export const directCareerRows = ';
const at=txt.indexOf(marker);
assert(at>=0);
const rows=JSON.parse(txt.slice(at+marker.length).trim().replace(/;$/,''));
const id='alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0';
const row=rows[id],cp=row.extensionReplay.incrementalCheckpoint,s=cp.state;
assert.equal(cp.actionCount,2108);
assert.equal(row.actions.length,2108);
assert.equal(cp.sourceMetadataSha256,metadata);
assert.equal(cp.chronologicalHistory.length,2108);
for(let i=0;i<row.actions.length;i++)assert.deepEqual(cp.chronologicalHistory[i].step,row.actions[i]);
assert.equal(row.actions[804].event,'STR_JACKLAZY_MAN_OF_THE_CLOTH');
assert.equal(row.actions[805].receiptKey,'event:STR_JACKLAZY_MAN_OF_THE_CLOTH');
const item='STR_MUTANT_BLESSINGS',event='STR_JACKLAZY_MAN_OF_THE_CLOTH',script='STR_CAPTAIN_JACKLAZY_EVENTS_1';
const difficulty=row.actions.find(x=>x.type==='campaignContext')?.difficulty??0;
// No explicit campaignContext action in this immutable artifact. 0 is the
// assumed diagnostic difficulty, not proof of the real campaign's setting.
assert.equal(difficulty,0);
let w={...structuredClone(s),difficulty,researched:new Set(s.researched),disabled:new Set(s.disabled),
 baseFunctions:new Set(s.baseFunctions),facilities:new Set(s.facilities),activeResearch:new Set(s.activeResearch),
 completedMissions:s.completedMissions==null?null:new Set(s.completedMissions),globalFacilities:s.globalFacilities==null?null:new Set(s.globalFacilities),
 soldiers:[]}; // only inventory/event/manufacture state; no soldier replay
assert.equal(w.month,30);assert.equal(w.items[item],1);
assert(w.researched.has('STR_CAPTAIN_JACKLAZY')&&!w.disabled.has('STR_CAPTAIN_JACKLAZY'));
assert.equal(w.generatedEvents[event],1);assert(w.baseFunctions.has('CULT'));assert.equal(w.pendingFree,null);
const history=structuredClone(cp.chronologicalHistory);
const routes=itemOnlyEventIndex(data);
assert(routes.some(r=>r.event===event&&r.script.script===script&&r.script.mode==='weighted'));
assert(!routes.some(r=>r.event==='STR_RED_WANDERING_MONSTERS'||r.event==='STR_GRAY_WANDERING_MONSTERS'));
const apply=(step)=>verifyCampaignSequence(w,[step],data,{includeChronology:true});
const initialHistory=history.length;
for(let i=0;i<68;i++){
 const month=31+i,advance={type:'advanceMonth',month};
 const a=apply(advance);assert.equal(a.trace[0].kind,'applied');w=a.world;
 history.push({step:advance,trace:{added:[]},chronology:[]});
 const step={type:'eventItem',event,script,assumeOutcome:true};
 const previous=w.items[item],sourceIndex=history.length;
 const x=applyItemOnlyEvent(w,step,data,eventScriptVerdict,structuredClone);
 assert.equal(x.ok,true,x.reason);w=x.world;history.push({step,trace:{added:[]},chronology:[]});
 const receipt=availableItemRewards(data,history,w).find(r=>r.source===event&&r.sourceIndex===sourceIndex);
 assert(receipt,'Missing distinct source receipt');assert.equal(receipt.items[item],1);
 const y=applyItemReward(data,history,w,receipt.step,structuredClone);
 assert.equal(y.ok,true,y.reason);w=y.world;history.push({step:receipt.step,trace:{added:[]},chronology:[]});
 assert.equal(w.items[item],previous+1);
 assert.equal(applyItemReward(data,history,w,receipt.step,structuredClone).ok,false);
}
assert.equal(w.items[item],69);assert.equal(w.generatedEvents[event],69);assert.equal(w.month,98);
const invalid=structuredClone(w);invalid.researched.delete('STR_CAPTAIN_JACKLAZY');
assert.equal(applyItemOnlyEvent(invalid,{type:'eventItem',event,script,assumeOutcome:true},data,eventScriptVerdict,structuredClone).ok,false);
const manufacture={type:'manufacture',item:'STR_OFFERING_TO_PURPLE_BLOOM',recipe:'STR_OFFERING_TO_PURPLE_BLOOM',count:1};
const priorCredit=w.items.STR_TROPHY_CREDIT_MUTANT_ALLIANCE||0;
const priorOffering=w.items.STR_OFFERING_TO_PURPLE_BLOOM||0;
const short=verifyCampaignSequence({...w,items:{...w.items,[item]:68}},[manufacture],data);
assert.equal(short.trace[0].kind,'blocked');
const noFunction=verifyCampaignSequence({...w,baseFunctions:new Set()},[manufacture],data);
assert.notEqual(noFunction.trace[0].kind,'applied');
const result=apply(manufacture);assert.equal(result.trace[0].kind,'applied');
assert.equal(result.world.items[item],0);
assert.equal(result.world.items.STR_OFFERING_TO_PURPLE_BLOOM,priorOffering+1);
assert.equal(result.world.items.STR_TROPHY_CREDIT_MUTANT_ALLIANCE,priorCredit+300);
console.log(JSON.stringify({artifactSha256:createHash('sha256').update(bytes).digest('hex'),sourceBlob:blob,checkpointActions:2108,
 diagnosticActions:history.length-initialHistory+1,occurrences:68,duplicateReceiptRejections:68,stockBefore:1,stockAfterReceipts:69,stockAfterManufacture:0,
 offeringDelta:1,creditDelta:300,actualGameCertified:false,fullCampaignReplayed:false}));
