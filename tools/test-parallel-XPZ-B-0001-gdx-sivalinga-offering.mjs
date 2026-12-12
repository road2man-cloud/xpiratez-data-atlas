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
const target='STR_SIVALINGA',blessing='STR_MUTANT_BLESSINGS',complaint='STR_MUTANT_COMPLAINT',offering='STR_OFFERING_TO_PURPLE_BLOOM',tomb='STR_BANDIT_TOMB_RUNNER',tribal='STR_CIVILIAN_TRIBAL';
const before=new Set(s.current().researched);
const log=[],redReceipts=[];
const snap=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,funds:s.current().funds,pending:s.current().pendingFree?.source??null,stock:Object.fromEntries([target,blessing,complaint,offering,tomb,tribal,'STR_HOSTAGE_LOVER_OF_DR_X','STR_ARCANE_BOOK','STR_PRINCES_GIFT','STR_MYSTERY_BOX','STR_JUNK_PILE','STR_LOOTBOX_ARCANE','STR_LIZARDMAN_STATUE'].map(id=>[id,stock(id)])),done:Object.fromEntries([target,blessing,offering,tomb,tribal,'STR_CAPTAIN_RED','STR_CAPTAIN_JACKDUMB','STR_WASTELAND_PRIESTESS','STR_SIVALINGA_RESURRECTION'].map(id=>[id,has(id)]))});
const start=snap();
function attempt(a,tag){const n=s.actionCount(),r=s.append(a);log.push({tag,step:a,ok:r.ok,reason:r.reason??null,actions:s.actionCount(),added:r.trace?.added??[]});if(!r.ok)assert.equal(s.actionCount(),n);return r.ok;}
const research=id=>has(id)||attempt({type:'research',id},'lab');
function collectEvent(item,event,script,random=false){
 const index=s.actionCount();
 if(!attempt({type:'eventItem',event,script,assumeOutcome:true},'source event'))return false;
 const rewards=s.itemRewards(random?item:null).filter(r=>r.source===event&&r.sourceIndex===index&&r.items?.[item]>0);
 if(rewards.length!==1){log.push({tag:'unresolved source receipt',item,event,index,count:rewards.length,ok:false});return false;}
 return attempt(rewards[0].step,'source reward');
}
if(!has(target)){
 if(stock(target)>0)research(target);
 else {
  const recipes=data.itemSupply[target].randomManufacture;
  for(const r of recipes){
   if(has(target))break;
   if(!(r.requires||[]).every(has)||!Object.entries(r.requiredItems||{}).every(([k,v])=>stock(k)>=v)||!(r.requiresBaseFunc||[]).every(k=>s.current().baseFunctions.has(k)))continue;
   if(attempt({type:'manufacture',item:target,recipe:r.id,count:1,assumeOutcome:true},'conditional manufacturing outcome'))research(target);
  }
 }
}
if(!has(target)&&!s.current().pendingFree){
 assert(data.researchRules[tomb].getOneFree.includes(target));
 if(!stock(tomb))collectEvent(tomb,'STR_TROUBLESEEKING_ENEMY','STR_CAPTAIN_JACKDUMB_EVENTS_1',true);
 if(stock(tomb)&&attempt(has(tomb)?{type:'repeatResearch',id:tomb,assumeAvailability:true}:{type:'research',id:tomb},'source specimen interrogation')){
  if(s.current().pendingFree?.source===tomb&&s.current().pendingFree.choices.includes(target))attempt({type:'freeResearch',source:tomb,research:target,assumeOutcome:true},'indexed free research outcome');
 }
}
const afterStone=snap();
// Do not advance the calendar. Verify whether this replay permits distinct
// red-event occurrences at month 30; report that actual cadence is unproven.
const route=data.itemSupply[blessing].eventGrants.find(x=>x.event==='STR_RED_WANDERING_MONSTERS');
assert.equal(route.grants[0].count,5);
const need=69,planned=Math.ceil(Math.max(0,need-stock(blessing))/5);
if(!s.current().pendingFree&&has('STR_CAPTAIN_RED')&&has(blessing)){
 for(let i=0;i<planned;i++){
  const oldBless=stock(blessing),oldComplaint=stock(complaint),sourceIndex=s.actionCount();
  const script=route.scriptRoutes[i%route.scriptRoutes.length].script;
  if(!collectEvent(blessing,route.event,script))break;
  assert.equal(stock(blessing)-oldBless,5);assert.equal(stock(complaint)-oldComplaint,3);
  const receipt=log.at(-1).step;
  assert.equal(receipt.sourceIndex,sourceIndex);
  assert(!attempt(receipt,'duplicate receipt must be rejected'));
  redReceipts.push({sourceIndex,receiptKey:receipt.receiptKey,month:s.current().month});
 }
}
const beforeManufacture=snap();
if(stock(blessing)>=need&&!s.current().pendingFree){
 assert(attempt({type:'manufacture',item:offering,recipe:offering,count:1},'offering recipe'));
 assert.equal(stock(blessing),beforeManufacture.stock[blessing]-need);
 research(offering);
}
const end=snap();
const report={schema:'XPZ_B_GDX_SIVALINGA_OFFERING_V1',source:p.source,start,afterStone,beforeManufacture,end,plannedRedEvents:planned,redReceipts,uniqueReceiptCount:new Set(redReceipts.map(r=>r.receiptKey)).size,log,added:[...s.current().researched].filter(id=>!before.has(id)).sort(),lost:[...before].filter(id=>!has(id)),suffix:s.history().slice(2133).map(x=>x.step),sameMonthEventCadenceCertified:false,actualGameCertified:false,productionChanged:false};
assert.equal(end.month,30);assert.equal(end.funds,start.funds);assert.equal(report.lost.length,0);assert.equal(report.uniqueReceiptCount,redReceipts.length);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));