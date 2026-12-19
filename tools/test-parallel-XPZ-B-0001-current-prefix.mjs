// Read-only current ALT4 prefix and B suffix test. Run from an isolated main
// checkout with the exact B runtime/specimen patches applied.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
// All pinned sources are text; verify Git LF blobs despite Windows CRLF checkout.
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'),'utf8');return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const pin={
 'public/data/soldier-career-normalized-v1-direct.js':'a2b534fcefcae84626c7fd4eda1c73944af75ff1',
 'public/data/soldiers-modern-index.json':'270fd95ec03e1c8b64d6d538173afec6f86fb1ed',
 'public/db-runtime.js':'ddb120b0c7def5a639116e9c085799013ae7a819',
 'public/soldiers/modern/specimen-supply.js':'09d50354f298399314a1948975908f3ba3ba3820',
 'public/research-v2/forward/registered-routes.json':'1ab5cece900a6a609072aae6b2387caa1133fb0b'
};
for(const [p,h] of Object.entries(pin))assert.equal(blob(p),h,p);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
const fetched=[],missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}fetched.push(p);return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
assert.equal(data.itemSupply.STR_MUTANT_BLESSINGS.eventGrants.find(x=>x.event==='STR_RED_WANDERING_MONSTERS').scriptRoutes.length,3);
const t=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),m='export const directCareerRows = ';
const rows=JSON.parse(t.slice(t.indexOf(m)+m.length).trim().replace(/;$/,''));
const id='alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0';
const row=rows[id],cp=row.extensionReplay.incrementalCheckpoint;
assert.equal(row.actions.length,2110);assert.equal(cp.actionCount,2110);
const s=newForwardSession(data,{contextual:true});
for(const [i,a] of row.actions.entries()){
 const r=s.append(a);
 if(!r.ok)throw Error('prefix '+i+': '+JSON.stringify({a,reason:r.reason}));
}
assert.deepEqual(s.history().map(x=>x.step),row.actions);
const w0=s.current(),before=new Set(w0.researched);
const norm=x=>x instanceof Set?[...x].map(norm).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))):x instanceof Map?norm(Object.fromEntries(x)):Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,norm(x[k])])):x;
// Compare serialized checkpoint values using the actual world's container types.
const storedNorm=(v,a)=>a instanceof Set&&Array.isArray(v)?v.map(norm).sort((x,y)=>JSON.stringify(x).localeCompare(JSON.stringify(y))):a instanceof Map&&v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,storedNorm(v[k],a.get(k))])):Array.isArray(v)?v.map((x,i)=>storedNorm(x,a?.[i])):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,storedNorm(v[k],a?.[k])])):v;
const stateDiff=[],soldierDiff=[];
function walkDiff(a,b,p){
 if(soldierDiff.length>=30)return;
 if(JSON.stringify(a)===JSON.stringify(b))return;
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
  for(const k of new Set([...Object.keys(a),...Object.keys(b)]))walkDiff(a[k],b[k],p+'.'+k);
 }else soldierDiff.push({path:p,actual:a??null,stored:b??null});
}
for(const [k,v] of Object.entries(cp.state)){
 let actual=norm(w0[k]),stored=storedNorm(v,w0[k]);
 if(JSON.stringify(actual)!==JSON.stringify(stored)){stateDiff.push(k);if(k==='soldiers')walkDiff(actual,stored,k);}
}
const summary=w=>({research:w.researched.size,month:w.month,blessings:w.items.STR_MUTANT_BLESSINGS??0,complaint:w.items.STR_MUTANT_COMPLAINT??0,offering:w.items.STR_OFFERING_TO_PURPLE_BLOOM??0,credit:w.items.STR_TROPHY_CREDIT_MUTANT_ALLIANCE??0,pendingFree:w.pendingFree??null,redOccurrences:w.generatedEvents?.STR_RED_WANDERING_MONSTERS??0});
const initial=summary(w0);
assert.equal(initial.research,1416);assert.equal(initial.month,30);assert.equal(initial.blessings,1);assert.equal(initial.complaint,1);
console.log('prefix',JSON.stringify({accepted:s.actionCount(),initial,stateDiff,soldierDiff,originRows:bound.originRows.length,fetched,missing}));
const additions=[],failures=[];
function append(a){
 const r=s.append(a);
 if(!r.ok){failures.push({index:s.actionCount(),step:a,reason:r.reason});return false;}
 additions.push(structuredClone(a));return true;
}
const prison=[
 {type:'externalInputs',assumption:true,reason:'원본 지도 표본 회수 조건부 가정: GDX 감옥',items:{STR_GDX_005:1},functions:[],funds:0,mapLootEvidence:{item:'STR_GDX_005',terrain:'GDX_PRISON',block:'ABASE_03',deployment:'STR_LOC_GDX_PRISON',mission:'STR_LOC_GDX_PRISON',script:'gdxPrisonMission',month:30}},
 {type:'research',id:'STR_GDX_005'},
 {type:'freeResearch',source:'STR_GDX_005',research:'STR_LOC_GDX_PRISON_DONE',assumeOutcome:false},
 {type:'research',id:'STR_GDX_007'}
];
const prisonOk=prison.every(append),afterPrison=summary(s.current());
let duplicateRejected=0,redReceipts=[];
if(prisonOk){
 for(let i=0;i<14;i++){
  if(!append({type:'advanceMonth',month:31+i}))break;
  const script='STR_CAPTAIN_RED_EVENTS_'+(i%3+1),sourceIndex=s.actionCount();
  if(!append({type:'eventItem',event:'STR_RED_WANDERING_MONSTERS',script,assumeOutcome:true}))break;
  const reward=s.itemRewards().find(r=>r.source==='STR_RED_WANDERING_MONSTERS'&&r.sourceIndex===sourceIndex);
  if(!reward){failures.push({index:s.actionCount(),reason:'missing actual receipt',sourceIndex,script});break;}
  const beforeReward=summary(s.current());
  if(!append(reward.step))break;
  const afterReward=summary(s.current());
  assert.equal(afterReward.blessings,beforeReward.blessings+5);assert.equal(afterReward.complaint,beforeReward.complaint+3);
  redReceipts.push({sourceIndex,receiptKey:reward.step.receiptKey,script});
  const repeat=s.append(reward.step);
  assert.equal(repeat.ok,false,'duplicate reward accepted');duplicateRejected++;
 }
 if(redReceipts.length===14){
  const stock=summary(s.current());
  assert.equal(stock.blessings,71);assert.equal(stock.complaint,43);
  if(append({type:'manufacture',item:'STR_OFFERING_TO_PURPLE_BLOOM',recipe:'STR_OFFERING_TO_PURPLE_BLOOM',count:1}))
   append({type:'research',id:'STR_OFFERING_TO_PURPLE_BLOOM'});
 }
}
const final=s.current(),addedResearch=[...final.researched].filter(x=>!before.has(x)).sort(),lostResearch=[...before].filter(x=>!final.researched.has(x)).sort();
assert.deepEqual(s.history().slice(0,2110).map(x=>x.step),row.actions);
const report={source:{main:'b4d4aedfa25fefe47649248843100384647924be',worker:'7fecc20a706151fbacc2ed85f0c45e8d36d48b2f',pin,id},prefix:{actions:2110,initial,stateDiff,soldierDiff,fullPrefixReplayed:true},prison:{ok:prisonOk,after:afterPrison},red:{receipts:redReceipts,duplicateRejected},result:{actions:s.actionCount(),addedActions:additions.length,final:summary(final),addedResearch,lostResearch,failures,actualGameCertified:false,productionChanged:false},suffix:additions};
const reportPath=process.argv[2];
if(reportPath)fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log('REPORT '+JSON.stringify(report));
if(failures.length)process.exitCode=2;
