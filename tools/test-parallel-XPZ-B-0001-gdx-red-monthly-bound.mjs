// B-owned source-bound follow-up from verified month-30 ALT4 GDX candidate.
// No production edits or month advances. Report negative gates and actual accepted steps.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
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
const s=newForwardSession(data,{contextual:true});
for(const [i,a] of actions.entries()){const r=s.append(a);assert(r.ok,JSON.stringify({i,a,reason:r.reason}));}
const has=id=>s.current().researched.has(id),stock=id=>s.current().items[id]??0,disabled=id=>s.current().disabled.has(id);
const prior=read('XPZ-B-0001-gdx-month30-followup-report.json');
for(const a of prior.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const initialResearch=new Set(s.current().researched);
assert.equal(s.actionCount(),2130);assert.equal(initialResearch.size,1424);assert.equal(s.current().month,30);
const hostage=read('XPZ-B-0001-gdx-hostage-reward-report.json');
for(const a of hostage.suffix){const r=s.append(a);assert(r.ok,r.reason);}
// Extend the verified B candidate using only indexed reward/supply sources.
const priorFree=read('XPZ-B-0001-gdx-free-research-report.json');
for(const a of priorFree.suffix){const r=s.append(a);assert(r.ok,r.reason);}
assert.equal(s.actionCount(),2133);assert.equal(s.current().researched.size,1425);assert.equal(s.current().month,30);

const target='STR_SIVALINGA',blessing='STR_MUTANT_BLESSINGS',complaint='STR_MUTANT_COMPLAINT',offering='STR_OFFERING_TO_PURPLE_BLOOM';
const optimistic=read('XPZ-B-0001-gdx-sivalinga-offering-report.json');
for(const a of optimistic.suffix.slice(0,4)){const r=s.append(a);assert(r.ok,r.reason);}
assert.equal(s.actionCount(),2137);assert.equal(s.current().researched.size,1426);
assert(has(target));assert.equal(stock(blessing),6);
const sourcePath=process.env.XPZ_EVENT_RULES||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/Piratez_Events.rul';
const engine=process.env.XPZ_ENGINE_SOURCE||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sourceSha=raw.meta.source.rules.find(x=>x.file==='Piratez_Events.rul').sha256;
assert.equal(sha(sourcePath),sourceSha);
const lines=fs.readFileSync(sourcePath,'utf8').split(/\r?\n/);
const block=(kind,id)=>{const i=lines.findIndex(l=>new RegExp('^  - '+kind+': '+id+'\\s*$').test(l));assert(i>=0,id);let j=i+1;while(j<lines.length&&!/^  - (?:name|type): /.test(lines[j])&&!/^\w+:\s*$/.test(lines[j]))j++;return {line:i+1,content:lines.slice(i,j).join('\n')};};
const ev='STR_RED_WANDERING_MONSTERS',names=[1,2,3].map(i=>'STR_CAPTAIN_RED_EVENTS_'+i);
const evBlock=block('name',ev),scriptBlocks=names.map(n=>block('type',n));
assert.match(evBlock.content,/STR_MUTANT_BLESSINGS:\s*5/);assert.match(evBlock.content,/STR_MUTANT_COMPLAINT:\s*3/);assert.match(evBlock.content,/timer:\s*60/);assert.match(evBlock.content,/timerRandom:\s*43400/);
assert.match(scriptBlocks[0].content,/eventWeights:\s*&RedEvents/);assert.match(scriptBlocks[0].content,/STR_RED_WANDERING_MONSTERS:\s*100/);
for(const b of scriptBlocks){assert.match(b.content,/executionOdds:\s*15/);assert.match(b.content,/STR_CAPTAIN_RED:\s*true/);assert(!/oneTimeSequentialEvents|oneTimeRandomEvents/.test(b.content));}
for(const b of scriptBlocks.slice(1))assert.match(b.content,/eventWeights:\s*\*RedEvents/);
assert.equal(lines.filter(l=>l.includes(ev)).length,3); // name, description, weighted entry
const g=engine+'/Geoscape/GeoscapeState.cpp',sv=engine+'/Savegame/SavedGame.cpp',h=engine+'/Geoscape/GeoscapeState.h',rs=engine+'/Mod/RuleEventScript.cpp';
const expectedHashes={'Geoscape/GeoscapeState.cpp':'1a2f7181917954c750c1cd6b54b3f55ffd55e8a025c120133cb84b8887ff3027','Savegame/SavedGame.cpp':'ea740bca12f3fc678f4122bedcb1c14c8c4f0f1ad3cb3494805723125d747bd5','Mod/RuleEventScript.cpp':'67ccaf280ae55353f0ce323b476ba5b4f0379828d3fa8adc1f88c952982dc2a4'};
for(const [k,v] of Object.entries(expectedHashes))assert.equal(sha(engine+'/'+k),v,k);
const gs=fs.readFileSync(g,'utf8'),ss=fs.readFileSync(sv,'utf8'),hs=fs.readFileSync(h,'utf8'),rr=fs.readFileSync(rs,'utf8');
assert.match(gs,/after the mission scripts, it's time for the event scripts\s+if \(isNewMonth\)/);assert.match(gs,/void GeoscapeState::time1Month\(\)\s*\{\s*_game->getSavedGame\(\)->addMonth\(\);[\s\S]{0,250}determineAlienMissions\(\);/);
assert.match(hs,/determineAlienMissions\(bool isNewMonth = true/);assert.match(gs,/eventCommand->generate\(save->getMonthsPassed\(\)\)/);assert.match(rr,/return rw->second->choose\(\);/);
assert.match(ss,/eventRules->getTimer\(\) \+ \(RNG::generate\(0, eventRules->getTimerRandom\(\)\)\)/);
assert.match(ss,/if \(minutes < 60\) minutes = 60/);
const totalWeight=scriptBlocks[0].content.split('\n').filter(l=>/^\s{8}STR_\w+:\s*\d+\s*$/.test(l)).reduce((n,l)=>n+Number(l.match(/\d+\s*$/)[0]),0);assert.equal(totalWeight,800);
// Main updated canonical row; compare exact ALT4 action sequence, no source edit.
const newest='XPZ-B-main-9b4f-direct.js';
assert.equal(blob(newest),'71f85d93e0228a9c0f36434e60fc47677962b049');
const latest=fs.readFileSync(newest,'utf8');const currentRow=JSON.parse(latest.slice(latest.indexOf(m)+m.length).trim().replace(/;$/,''))[p.source.id];
assert.deepEqual(currentRow.actions,row.actions);
const before=new Set(s.current().researched);
const snap=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,funds:s.current().funds,blessings:stock(blessing),complaints:stock(complaint),offering:stock(offering),pending:s.current().pendingFree?.source??null});
const start=snap(),log=[],receipts=[];
const expire=[];
for(const [kind,map] of [['researchEvent',data.eventResearchSources],['missionResearch',data.missionResearchSources],['itemEvent',Object.fromEntries(Object.entries(data.itemSupply).map(([id,x])=>[id,x.eventGrants??[]]))]]){
 for(const [id,entries] of Object.entries(map??{}))for(const e of Array.isArray(entries)?entries:[])for(const sc of e.scripts??e.scriptRoutes??[]){
  if(Number.isFinite(sc.lastMonth)&&sc.lastMonth>=30&&sc.lastMonth<35)expire.push({kind,id,event:e.event??e.deployment,script:sc.script,lastMonth:sc.lastMonth,done:has(id)});
 }
}
// Check original event rule definitions as well; a missing index is not a proof of no expiry.
const rawExpiry=[];let activeScript=null;
for(let i=0;i<lines.length;i++){const l=lines[i];if(/^  - type: /.test(l))activeScript=l.trim().slice(8).trim();if(/^    lastMonth:\s*\d+\s*$/.test(l)){const n=Number(l.match(/\d+\s*$/)[0]);if(n>=30&&n<35)rawExpiry.push({script:activeScript,line:i+1,lastMonth:n});}}
const need=Math.ceil((69-stock(blessing))/5);assert.equal(need,13);
const originalRed=optimistic.redReceipts;assert.equal(originalRed.length,13);
const counts={};for(const x of originalRed)counts[x.month]=(counts[x.month]??0)+1;
assert(Object.values(counts).some(n=>n>3));
// Keep any expiring research/item/mission sources visible; do not silently advance
// across a detected deadline. Separate calendar-only candidate from production.
if(expire.some(x=>!x.done)||rawExpiry.length){throw Error('Review expiry before advancing: '+JSON.stringify({expire,rawExpiry}));}
function step(a,tag){const r=s.append(a);log.push({tag,step:a,ok:r.ok,reason:r.reason??null,index:s.actionCount(),month:s.current().month,added:r.trace?.added??[]});assert(r.ok,JSON.stringify(log.at(-1)));}
const used=new Set();
for(let i=0;i<need;i++){
 const month=31+Math.floor(i/3),script=names[i%3];
 if(s.current().month<month)step({type:'advanceMonth',month},'calendar advance');
 assert.equal(s.current().month,month);
 const slot=month+':'+script;assert(!used.has(slot));used.add(slot);
 const n=stock(blessing),c=stock(complaint),index=s.actionCount();
 step({type:'eventItem',event:ev,script,assumeOutcome:true},'conditional monthly weighted draw');
 const matching=s.itemRewards().filter(r=>r.source===ev&&r.sourceIndex===index&&r.items?.[blessing]>0);assert.equal(matching.length,1);
 step(matching[0].step,'conditional receipt within month (timer not simulated)');
 assert.equal(stock(blessing),n+5);assert.equal(stock(complaint),c+3);
 const old=s.actionCount(),dupe=s.append(matching[0].step);assert(!dupe.ok);assert.equal(s.actionCount(),old);
 receipts.push({month,script,sourceIndex:index,receiptKey:matching[0].step.receiptKey,duplicateRejected:true});
}
const beforeManufacture=snap();assert.equal(beforeManufacture.blessings,71);
step({type:'manufacture',item:offering,recipe:offering,count:1},'offering manufacture');
step({type:'research',id:offering},'offering research');
const end=snap();assert.equal(end.actions,2170);assert.equal(end.research,1427);assert.equal(end.month,35);assert.equal(end.blessings,2);assert.equal(end.complaints,43);assert.equal(end.offering,1);assert.equal(end.funds,start.funds);
const added=[...s.current().researched].filter(x=>!before.has(x)),lost=[...before].filter(x=>!has(x));assert.equal(lost.length,0);
const report={schema:'XPZ_B_GDX_RED_MONTHLY_BOUND_V1',source:p.source,mainObserved:'9b4fdf1779b640990111a1d6b051d3ef7ff4414d',latestMainDirectBlob:blob(newest),latestALT4ActionsIdentical:true,sourceVerification:{eventRuleSha256:sourceSha,engineSourceHashes:expectedHashes,eventLine:evBlock.line,scriptLines:scriptBlocks.map(x=>x.line),monthlySlots:3,totalWeight,executionOdds:15,weight:100,timerMinutes:60,timerRandomMinutes:43400,earliestDeliveryMinutes:60,latestDeliveryMinutes:43440,currentExecutableSourceMatch:false},optimisticMonth30:{redOccurrences:13,invalidAsSameMonthNewGenerations:true},expiryAudit:{projectedExpiring:expire,rawEventScriptsExpiring:rawExpiry,range:[30,34],scope:'Indexed research/item/mission routes and literal raw event lastMonth only; other runtime deadlines unverified'},start,beforeManufacture,end,receipts,added,lost,log,suffix:s.history().slice(2137).map(x=>x.step),redGenerationSlotBoundSatisfied:true,actualEventTimingCertified:false,actualGameCertified:false,productionChanged:false};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,log:undefined,suffix:undefined}));