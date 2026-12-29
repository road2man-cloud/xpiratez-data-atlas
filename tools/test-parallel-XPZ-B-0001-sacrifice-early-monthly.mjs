// B-owned source-bound follow-up from verified month-30 ALT4 GDX candidate.
// Isolated conditional supply continuation with retroactive receipt accounting. No production changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession as legacySession} from '../public/research-v2/forward/forward-core.js';
import {newForwardSession as proposalSession} from '../public/research-v2/forward/forward-core-b-proposal.js';
import {availableItemRewards,applyItemReward} from '../public/research-v2/forward/item-reward-replay-b-proposal.mjs';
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

const gate='STR_CROWNING_UC';
assert.match(rawText,/  - type: STR_SACRIFICES\r?\n    eventWeights:\r?\n      0:\r?\n        STR_SACRIFICES: 100\r?\n    firstMonth: 0\r?\n    executionOdds: 75\r?\n    researchTriggers:\r?\n       STR_CROWNING_UC: true/);
const eventBlock=rawText.slice(rawText.indexOf('  - name: STR_SACRIFICES'),rawText.indexOf('# Omnivender',rawText.indexOf('  - name: STR_SACRIFICES')));
assert.match(eventBlock,/timer: 1000/);assert.match(eventBlock,/timerRandom: 3000/);
const engine='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/Geoscape/GeoscapeState.cpp';
const engineBytes=fs.readFileSync(engine);assert.equal(sha(engineBytes),'1a2f7181917954c750c1cd6b54b3f55ffd55e8a025c120133cb84b8887ff3027');
assert.match(engineBytes.toString('utf8'),/after the mission scripts, it's time for the event scripts\s+if \(isNewMonth\)/);
const reserved=new Map();let m0=s.current().month;
for(const [i,a] of original.entries()){if(a.type==='advanceMonth')m0=a.month;if(['eventItem','eventResearch'].includes(a.type)&&a.event===ev){assert(!reserved.has(m0));reserved.set(m0,i);}}
assert.deepEqual([...reserved.values()],[originalIndex]);
const cycles=[['STR_CREDIT_CHIP_D',20,5],['STR_CREDIT_CHIP_M',12,3],['STR_CREDIT_CHIP_00',7,2],['STR_CREDIT_CHIP_01',3,1]];
const mapped=[],slots=[],receipts=[],skipped=[],used=new Set();let firstGate=null,eligibleIndex=0,newCount=0;
function deliver(index,choice,tag){
 const [id,chipQty,bQty]=choice,old=stock(bless),oldChip=stock(id);
 const r=s.itemRewards(id).filter(x=>x.source===ev&&x.sourceIndex===index);assert.equal(r.length,1);
 assert.equal(r[0].items[bless],bQty);assert.equal(r[0].items[id],chipQty);
 const receiptIndex=s.actionCount();must(r[0].step,tag);assert.equal(stock(bless),old+bQty);assert.equal(stock(id),oldChip+chipQty);
 const n=s.actionCount();assert(!s.append(r[0].step).ok);assert.equal(s.actionCount(),n);
 receipts.push({month:s.current().month,eventIndex:index,receiptIndex,step:r[0].step,items:r[0].items,choice:id,blessings:bQty,duplicateRejected:true});
}
function monthly(month,eligible,oldMonth,originalActionIndex){
 if(!eligible){skipped.push({month,oldMonth,originalActionIndex,reason:'gate not researched before month transition'});return;}
 assert(!used.has(month),'repeated month '+month);used.add(month);
 const slot=eligibleIndex++;
 if(reserved.has(month)){slots.push({month,slot,generated:true,existing:true,originalIndex:reserved.get(month)});return;}
 if(slot%4===3){slots.push({month,slot,generated:false,reason:'conditional failed draw'});return;}
 const choice=cycles[newCount++%4],index=s.actionCount();
 must({type:'eventItem',event:ev,script:ev,assumeOutcome:true},'new monthly conditional event');
 deliver(index,choice,'new monthly conditional delivery');
 slots.push({month,slot,generated:true,existing:false,choice:choice[0],sourceIndex:index,originalActionIndex});
}
for(let i=0;i<original.length;i++){
 let a=original[i];const eligible=has(gate)&&!s.current().disabled.has(gate);
 if(a.type==='advanceMonth'&&a.month>s.current().month+1&&eligible){
  while(s.current().month+1<a.month){const old=s.current().month,month=old+1;must({type:'advanceMonth',month},'split eligible inherited month jump');monthly(month,has(gate)&&!s.current().disabled.has(gate),old,i);}
 }
 const oldMonth=s.current().month,newIndex=s.actionCount();mapped.push(newIndex);
 if(a.type==='collectItemReward'){
  const newSource=mapped[a.sourceIndex];assert(Number.isInteger(newSource));
  a={...a,sourceIndex:newSource};
  if(newSource!==original[i].sourceIndex)rebind.push({oldIndex:i,newIndex,oldSource:original[i].sourceIndex,newSource,key:a.receiptKey});
 }
 must(a,null);
 if(!eligible&&has(gate)&&!firstGate)firstGate={originalIndex:i,newIndex,month:s.current().month,step:a};
 if(a.type==='advanceMonth'){
  if(s.current().month>oldMonth+1){assert(!eligible);for(let month=oldMonth+1;month<s.current().month;month++)skipped.push({month,reason:'gate absent during inherited month jump'});}
  monthly(s.current().month,eligible,oldMonth,i);
 }
 if(i===originalIndex){
  assert(used.has(s.current().month),JSON.stringify({reason:'existing sacrifice without verified month-start gate',firstGate,month:s.current().month,skipped:skipped.at(-1)}));
  deliver(newIndex,cycles[1],'original unclaimed receipt');
  insertions.push({originalIndex:i,eventIndex:newIndex,receiptIndex:s.actionCount()-1,month:s.current().month});
 }
}
assert(firstGate);assert.equal(s.current().month,30);
const at30=snapshot();assert.equal(at30.research,1426);assert.deepEqual([...s.current().researched].sort(),[...expectedResearch].sort());assert.equal(at30.funds,0);
for(let i=0;i<original.length;i++){let a=original[i];if(a.type==='collectItemReward')a={...a,sourceIndex:mapped[a.sourceIndex]};assert.deepEqual(s.history()[mapped[i]].step,a);}
const prior=read('XPZ-B-0001-sacrifice-balanced-supply-result.json');
assert.equal(prior.end.month,57);
for(let month=31;stock(bless)<69&&month<=57;month++){
 const old=s.current().month,eligible=has(gate);must({type:'advanceMonth',month},'calendar');
 monthly(month,eligible,old,null);
}
assert(stock(bless)>=69);
assert(s.current().month<57,'no time improvement');
const beforeManufacture=snapshot();
must({type:'manufacture',item:offering,recipe:offering,count:1},'offering manufacture');
must({type:'research',id:offering},'offering research');
const end=snapshot(),lost=[...expectedResearch].filter(id=>!has(id)),added=[...s.current().researched].filter(id=>!expectedResearch.has(id)).sort();
assert.equal(lost.length,0);assert.deepEqual(added,[offering]);assert.equal(end.research,1427);assert.equal(end.offering,1);assert.equal(end.funds,0);assert.equal(end.pending,null);
assert.equal(new Set(receipts.map(r=>r.month)).size,receipts.length);assert.equal(new Set(receipts.map(r=>r.step.receiptKey)).size,receipts.length);
const report={schema:'XPZ_B_SACRIFICES_EARLY_MONTHLY_V1',source:p.source,priorCommit:'e8ddd79ffa83941810a4271686d13cfb4601216e',ruleSha256:sha(rawBytes),engineSourceSha256:sha(engineBytes),firstGate,originalActions:2137,allOriginalActionsReplayed:true,rebind,insertions,at30,beforeManufacture,end,lost,added,slots,skipped,receipts,calendarImprovementMonths:57-end.month,scenario:{monthlyOdds:0.75,deliveryTimerRangeMinutes:[1000,4000],conditionalDeliveryWithinMonth:true,actualRngCertified:false,deliveryTimerCertified:false,remainingFixedProjectionGap:true,oldCampaignNotFullyCalendarCertified:true,actualGameCertified:false},log,productionChanged:false};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,rebindCount:rebind.length,rebind:undefined,log:undefined,receipts:receipts.map(({items,step,...r})=>({...r,key:step.receiptKey})),skipped:undefined}));
