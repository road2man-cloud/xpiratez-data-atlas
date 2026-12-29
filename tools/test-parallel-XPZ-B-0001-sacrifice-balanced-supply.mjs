// B-owned source-bound follow-up from verified month-30 ALT4 GDX candidate.
// Isolated conditional supply continuation with retroactive receipt accounting. No production changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession as legacySession} from '../public/research-v2/forward/forward-core.js';
import {newForwardSession as proposalSession} from '../public/research-v2/forward/forward-core-b-proposal.js';
import {availableItemRewards,applyItemReward} from '../public/research-v2/forward/item-reward-replay-b-proposal.mjs';
const baselineMode=process.argv.includes('--baseline');
const newForwardSession=baselineMode?legacySession:proposalSession;
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const p=read('XPZ-B-0001-gdx-rejoin-month30-report.json'),early=read('XPZ-B-0001-gdx-early-continuation-report.json'),pers=read('XPZ-B-0001-gdx-persuasion-probe-report.json'),school=read('XPZ-B-0001-gdx-pupil-school-rejoin-report.json');
for(const [k,h] of Object.entries(p.source.pin))assert.equal(blob(k),h,k);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
globalThis.fetch=async u=>{const k=String(u).split('?')[0];return fs.existsSync(k)?new Response(fs.readFileSync(k)):new Response(null,{status:404});};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const t=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),m='export const directCareerRows = ';
const row=JSON.parse(t.slice(t.indexOf(m)+m.length).trim().replace(/;$/,''))[p.source.id];
const actions=[...row.actions.slice(0,188),...early.newActions,...pers.suffix,...school.suffix,...p.rejoinedActions];
assert.equal(actions.length,2129);

// The prior branch actions are already verified. Reconstruct them once to
// insert the missing original receipt and validate every later action anew.
const earlier=read('XPZ-B-0001-gdx-month30-followup-report.json'),hostage=read('XPZ-B-0001-gdx-hostage-reward-report.json'),free=read('XPZ-B-0001-gdx-free-research-report.json'),stone=read('XPZ-B-0001-gdx-sivalinga-offering-report.json');
const original=[...actions,...earlier.suffix,...hostage.suffix,...free.suffix,...stone.suffix.slice(0,4)];
assert.equal(original.length,2137);
const ev='STR_SACRIFICES',bless='STR_MUTANT_BLESSINGS',offering='STR_OFFERING_TO_PURPLE_BLOOM';
const originalIndex=835;
assert.equal(original[originalIndex].event,ev);assert.equal(original[originalIndex].type,'eventItem');
assert.equal(original.filter(a=>a.type==='collectItemReward'&&a.sourceIndex===originalIndex).length,0);
const s=proposalSession(data,{contextual:true}),rebind=[],insertions=[],log=[];
const stock=id=>s.current().items[id]??0,has=id=>s.current().researched.has(id);
const sha=b=>createHash('sha256').update(b).digest('hex');
const norm=x=>x instanceof Set?{set:[...x].map(norm).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))}:x instanceof Map?{map:[...x].map(([k,v])=>[norm(k),norm(v)]).sort((a,b)=>JSON.stringify(a[0]).localeCompare(JSON.stringify(b[0])))}:Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,norm(x[k])])):x;
const digest=x=>sha(JSON.stringify(norm(x)));
const expectedProposal=read('XPZ-B-0001-sacrifice-bundle-proposal-result.json');
assert(expectedProposal.legacyPrefixIdentical&&expectedProposal.results.length===4&&expectedProposal.negative.length===43);
const rawPath=(process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez_Events.rul';
const rawBytes=fs.readFileSync(rawPath);assert.equal(sha(rawBytes),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const rawText=rawBytes.toString('utf8'),lines=rawText.split(/\r?\n/);
const snapshot=()=>({actions:s.actionCount(),month:s.current().month,research:s.current().researched.size,blessings:stock(bless),offering:stock(offering),funds:s.current().funds,pending:s.current().pendingFree?.source??null});
const expectedResearch=new Set([...row.extensionReplay.incrementalCheckpoint.state.researched,...p.addedOverOriginalFinal,'STR_GDX_009','STR_SLAVE_MAGICAL','STR_SIVALINGA']);
assert.equal(expectedResearch.size,1426);
function must(a,tag){const before=s.actionCount(),r=s.append(a);if(!r.ok)throw Error(JSON.stringify({tag,index:before,step:a,reason:r.reason}));if(tag)log.push({tag,index:before,step:a,month:s.current().month,added:r.trace?.added??[]});return r;}
for(let i=0;i<original.length;i++){
 let a=original[i];
 if(a.type==='collectItemReward'&&a.sourceIndex>originalIndex){a={...a,sourceIndex:a.sourceIndex+1};rebind.push({oldIndex:i,newIndex:s.actionCount(),oldSource:original[i].sourceIndex,newSource:a.sourceIndex,key:a.receiptKey});}
 must(a,null);
 if(i===originalIndex){
  assert.equal(s.current().month,20);const old=stock(bless),chip=stock('STR_CREDIT_CHIP_M');
  const receipts=s.itemRewards('STR_CREDIT_CHIP_M').filter(r=>r.source===ev&&r.sourceIndex===i);assert.equal(receipts.length,1);const receipt=receipts[0];assert.equal(receipt.items[bless],3);assert.equal(receipt.items.STR_CREDIT_CHIP_M,12);
  must(receipt.step,'insert original unclaimed receipt');assert.equal(stock(bless),old+3);assert.equal(stock('STR_CREDIT_CHIP_M'),chip+12);
  insertions.push({originalIndex:i,receiptIndex:s.actionCount()-1,month:s.current().month,step:receipt.step,items:receipt.items});
 }
}
const start=snapshot();assert.equal(start.actions,2138);assert.equal(start.research,1426);assert.equal(start.month,30);assert.equal(start.blessings,9);assert.equal(start.funds,0);assert.equal(start.pending,null);
assert.deepEqual([...s.current().researched].sort(),[...expectedResearch].sort());
const actualOriginal=s.history().filter((_,i)=>i!==originalIndex+1).map(x=>x.step);
assert.deepEqual(actualOriginal,original.map(a=>a.type==='collectItemReward'&&a.sourceIndex>originalIndex?{...a,sourceIndex:a.sourceIndex+1}:a));
const rawExpiry=[];let script=null;
for(let i=0;i<lines.length;i++){if(/^  - type: /.test(lines[i]))script=lines[i].trim().slice(8).trim();if(/^    lastMonth:\s*\d+\s*$/.test(lines[i])){const n=Number(lines[i].match(/\d+\s*$/)[0]);if(n>=30&&n<58)rawExpiry.push({script,line:i+1,lastMonth:n});}}
const projectedExpiry=[];
for(const [kind,map] of [['researchEvent',data.eventResearchSources],['missionResearch',data.missionResearchSources],['itemEvent',Object.fromEntries(Object.entries(data.itemSupply).map(([id,x])=>[id,x.eventGrants??[]]))]])for(const [id,entries] of Object.entries(map??{}))for(const e of Array.isArray(entries)?entries:[])for(const sc of e.scripts??e.scriptRoutes??[]){if(Number.isFinite(sc.lastMonth)&&sc.lastMonth>=30&&sc.lastMonth<58)projectedExpiry.push({kind,id,event:e.event??e.deployment,script:sc.script,lastMonth:sc.lastMonth,done:has(id)});}
assert.equal(rawExpiry.length,0);assert(!projectedExpiry.some(x=>!x.done));
const cycles=[['STR_CREDIT_CHIP_D',20,5],['STR_CREDIT_CHIP_M',12,3],['STR_CREDIT_CHIP_00',7,2],['STR_CREDIT_CHIP_01',3,1]];
const slots=[],receipts=[],counts=Object.fromEntries(cycles.map(([id])=>[id,0]));
assert(has('STR_CROWNING_UC'));
for(let month=31;stock(bless)<69&&month<=57;month++){
 must({type:'advanceMonth',month},'calendar');
 // Three successful monthly draws then one failed draw. This is an explicit
 // deterministic scenario, not a prediction or certified RNG realization.
 if((month-31)%4===3){slots.push({month,generated:false,reason:'scenario failed monthly execution draw'});continue;}
 const [id,chipQty,bQty]=cycles[receipts.length%4];
 const index=s.actionCount(),old=stock(bless),oldChip=stock(id);
 must({type:'eventItem',event:ev,script:ev,assumeOutcome:true},'conditional event');
 const r=s.itemRewards(id).filter(x=>x.source===ev&&x.sourceIndex===index);assert.equal(r.length,1);
 assert.equal(r[0].items[bless],bQty);assert.equal(r[0].items[id],chipQty);
 must(r[0].step,'conditional delivery');assert.equal(stock(bless),old+bQty);assert.equal(stock(id),oldChip+chipQty);
 const n=s.actionCount(),dup=s.append(r[0].step);assert(!dup.ok);assert.equal(n,s.actionCount());
 counts[id]++;slots.push({month,generated:true,choice:id});receipts.push({month,index,key:r[0].receiptKey,choice:id,blessings:bQty,chipQty,duplicateRejected:true});
}
assert.equal(receipts.length,21);assert.equal(slots.length,27);assert.equal(s.current().month,57);assert.equal(stock(bless),69);
assert.equal(new Set(receipts.map(r=>r.key)).size,21);assert.equal(new Set(receipts.map(r=>r.month)).size,21);
const beforeManufacture=snapshot();
must({type:'manufacture',item:offering,recipe:offering,count:1},'offering manufacture');
must({type:'research',id:offering},'offering research');
const end=snapshot();assert.equal(end.blessings,0);assert.equal(end.offering,1);assert.equal(end.funds,0);assert.equal(end.research,1427);assert.equal(end.actions,2209);assert.equal(end.pending,null);
const lost=[...expectedResearch].filter(id=>!has(id));assert.equal(lost.length,0);
const added=[...s.current().researched].filter(id=>!expectedResearch.has(id)).sort();assert.deepEqual(added,[offering]);
const report={schema:'XPZ_B_SACRIFICES_BALANCED_SUPPLY_V1',source:p.source,mainObserved:'9b4fdf1779b640990111a1d6b051d3ef7ff4414d',proposalCommit:'d6379249e658fc1603fcf8424663746efd5d6a9e',sourceRuleSha256:sha(rawBytes),proposalSourceHash:sha(fs.readFileSync('public/research-v2/forward/item-reward-replay-b-proposal.mjs')),insertions,rebind,originalActions:2137,allOriginalActionsReplayed:true,start,beforeManufacture,end,slots,receipts,counts,added,lost,expiryAudit:{range:[30,57],rawExpiry,projectedExpiry,scope:'literal event lastMonth and projected item/research/mission scripts; not full mission, score, timing or historic chronology audit'},scenario:{executionRate:receipts.length/slots.length,monthlyExpectedBlessings:2.0625,actualRngCertified:false,deliveryTimerCertified:false,oldReceiptInsertionAssumesOriginalDelivery:true,conditionalMonthBoundSatisfied:true,remainingFixedProjectionGap:true},suffix:s.history().slice(2138).map(x=>x.step),log,actualGameCertified:false,productionChanged:false};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,rebindCount:rebind.length,rebind:undefined,log:undefined,suffix:undefined}));
