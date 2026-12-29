// Read-only bounded GDX early-branch continuation, no production or rule edits.
// Run in pinned main + B overlay. Arguments: prior GDX report, output path (new).
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const prior=read(process.argv[2]||'XPZ-B-0001-gdx-closure-report.json');
for(const [p,h] of Object.entries(prior.source.pin))assert.equal(blob(p),h,p);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
globalThis.fetch=async u=>{const p=String(u).split('?')[0];return fs.existsSync(p)?new Response(fs.readFileSync(p)):new Response(null,{status:404});};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const text=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ';
const row=JSON.parse(text.slice(text.indexOf(marker)+marker.length).trim().replace(/;$/,''))[prior.source.id];
const session=newForwardSession(data,{contextual:true}),log=[],deferred=[];
function apply(a,tag='new',originalIndex=null){const r=session.append(a);const rec={tag,originalIndex,index:r.ok?session.actionCount()-1:session.actionCount(),step:a,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],closed:r.trace?.closed??[]};log.push(rec);return r.ok;}
function must(a,tag,idx=null){if(!apply(a,tag,idx))throw Error(JSON.stringify(log.at(-1)));}
const researched=id=>session.current().researched.has(id),disabled=id=>session.current().disabled.has(id);
const snapshot=()=>{const w=session.current();return {actions:session.actionCount(),research:w.researched.size,month:w.month,funds:w.funds,pendingFree:w.pendingFree?.source??null,preq:researched('STR_GDX_190_PREQ'),preqDisabled:disabled('STR_GDX_190_PREQ'),pupil:researched('STR_GDX_190'),books:researched('STR_SCHOOL_BOOKS'),gdx002:researched('STR_GDX_002'),gdx003:researched('STR_GDX_003'),gdx004:researched('STR_GDX_004'),gdx005:researched('STR_GDX_005'),persuasion:researched('STR_PERSUASION'),soldier:researched('STR_SECTOID_SOLDIER'),leader:researched('STR_SECTOID_LEADER'),hierarchy:researched('STR_PIRATEZ_HIERARCHY')};};
for(const [i,a] of row.actions.slice(0,188).entries())must(a,'prefix',i);
for(const x of prior.alternative.steps.filter(x=>x.ok))must(x.step,'previous-branch');
assert.equal(session.actionCount(),194);assert(researched('STR_GDX_190_PREQ')&&!disabled('STR_GDX_190_PREQ'));
const initial=snapshot();
// Preserve month progression and existing event outcomes through month 9.
// Defer school-dependent lab actions only; no deletion in original row.
let originalBlock=null;
for(let i=189;i<=236;i++){const a=row.actions[i];
 if([214,215,216].includes(i)){deferred.push({index:i,step:a,reason:'school-books-dependent'});continue;}
 if(!apply(a,'original-early',i)){originalBlock=log.at(-1);break;}
}
const afterOriginal=snapshot();
function catchItem(id){
 const event='STR_TROUBLESEEKING_ENEMY',script='STR_CAPTAIN_JACKDUMB_EVENTS_1',sourceIndex=session.actionCount();
 if(!apply({type:'eventItem',event,script,assumeOutcome:true},'specimen-event'))return false;
 const receipt=session.itemRewards(id).find(r=>r.source===event&&r.sourceIndex===sourceIndex);
 if(!receipt){log.push({tag:'missing-receipt',ok:false,id,sourceIndex});return false;}
 return apply(receipt.step,'specimen-receipt');
}
const research=id=>apply({type:'research',id},'lab'),free=(source,research,assumeOutcome=true)=>apply({type:'freeResearch',source,research,assumeOutcome},'free');
let soldierOk=false,leaderOk=false,pupilOk=false,afterPupil=null;
if(!originalBlock){
 soldierOk=catchItem('STR_SECTOID_SOLDIER')&&research('STR_SECTOID_SOLDIER')&&free('STR_SECTOID_SOLDIER','STR_MISSION_FREIGHT');
 if(soldierOk){
  const event={type:'eventResearch',research:'STR_GDX_002',event:'STR_GDX_EVENT_ORDERS_2',script:'STR_GDX_EVENT_ORDERS_2',assumeOutcome:true};
  if(apply(event,'gdx-event')&&free('STR_GDX_002','STR_VESSEL_AMBULANCE',false)){
   if(!researched('STR_GDX_003'))research('STR_GDX_003');
  }
 }
 if(catchItem('STR_SECTOID_LEADER')){
  leaderOk=research('STR_SECTOID_LEADER');
  if(leaderOk)leaderOk=free('STR_SECTOID_LEADER','STR_MIND_PROBE');
 }
 if(leaderOk&&researched('STR_GDX_003')&&research('STR_GDX_004')){
  if(apply({type:'externalInputs',assumption:true,reason:'Source-bound conditional GDX prison map loot recovery',items:{STR_GDX_005:1},functions:[],funds:0,mapLootEvidence:{item:'STR_GDX_005',terrain:'GDX_PRISON',block:'ABASE_03',deployment:'STR_LOC_GDX_PRISON',mission:'STR_LOC_GDX_PRISON',script:'gdxPrisonMission',month:session.current().month}},'map-recovery')&&research('STR_GDX_005')&&free('STR_GDX_005','STR_LOC_GDX_PRISON_DONE',false))pupilOk=research('STR_GDX_190');
  afterPupil=snapshot();
 }
}
const w=session.current();
const missing=(id)=>({id,done:researched(id),disabled:disabled(id),missing:(data.researchRules[id]?.dependencies||[]).filter(x=>!researched(x)),stock:w.items[id]??0,functions:(data.researchRules[id]?.requiresBaseFunc||[]).filter(x=>!w.baseFunctions.has(x))});
const report={schema:'XPZ_B_GDX_EARLY_CONTINUATION_V1',source:prior.source,latestMainObserved:'155ae8593897e05c64f4fc55254f1fcd3f6e3521',initial,afterOriginal,originalBlock,deferred,soldierOk,leaderOk,pupilOk,afterPupil,final:snapshot(),blockers:['STR_GDX_003','STR_GDX_004','STR_PERSUASION','STR_SECTOID_LEADER','STR_BOOK_OF_SERMONS','STR_CEREMONY_DEP','STR_MOST_COMMON_POWER','STR_WENCH_OUTFIT','STR_SPARTAN_TRIUMVIR','STR_GOVT_GENERAL'].map(missing),log:log.filter(x=>x.tag!=='prefix'),newActions:session.history().slice(188).map(x=>x.step),actualGameCertified:false,productionChanged:false};
const out=process.argv[3];if(out)fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,log:report.log.filter(x=>!x.ok||x.tag!=='original-early'),newActions:undefined}));
