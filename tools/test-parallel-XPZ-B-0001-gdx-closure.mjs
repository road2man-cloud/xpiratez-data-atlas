// Read-only alternative-order test of the GDX faithful pupil closure.
// Run in the same pinned main + B overlay used by current-prefix.mjs.
// Usage: node tools/test-parallel-XPZ-B-0001-gdx-closure.mjs [prior-report.json] [new-report.json]
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const prior=read(process.argv[2]||'XPZ-B-0001-current-prefix-report-typed.json');
for(const [p,h] of Object.entries(prior.source.pin))assert.equal(blob(p),h,p);
assert.equal(blob('public/data/research-v2-index.json'),'3469de6013a0e8ae963889fbbe83be84de4b6a5e');
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
globalThis.fetch=async u=>{const p=String(u).split('?')[0];return fs.existsSync(p)?new Response(fs.readFileSync(p)):new Response(null,{status:404});};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const text=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ';
const row=JSON.parse(text.slice(text.indexOf(marker)+marker.length).trim().replace(/;$/,''))[prior.source.id];
const target='STR_GDX_190_PREQ',pupil='STR_GDX_190',books='STR_SCHOOL_BOOKS',bookItem='STR_SCHOOL_BOOKS_ITEM';
const rule=id=>data.researchRules[id];
const source=read('public/data/research-v2-index.json').entries;
const rawRules=Object.fromEntries([target,pupil,books,bookItem,'STR_GDX_000','STR_GDX_008','STR_LIBRARY','STR_GDX_004','STR_GDX_005'].map(id=>[id,source.find(r=>r.id===id)]));
const closing=Object.entries(data.researchRules).filter(([,r])=>r.disables?.includes(target)).map(([id])=>id);
const reopening=Object.entries(data.researchRules).filter(([,r])=>r.reenables?.includes(target)).map(([id])=>id);
assert.deepEqual(closing,[books]);assert.deepEqual(reopening,[]);
const originalClosure=row.extensionReplay.incrementalCheckpoint.chronologicalHistory.findIndex(h=>h.trace?.closed?.includes(target));assert.equal(originalClosure,188);
const s=newForwardSession(data,{contextual:true});
function apply(session,a){const r=session.append(a);return {ok:r.ok,reason:r.reason??null,step:a,added:r.trace?.added??[],closed:r.trace?.closed??[]};}
function requireStep(session,a){const r=apply(session,a);if(!r.ok)throw Error(JSON.stringify(r));return r;}
for(const a of [...row.actions,...prior.suffix])requireStep(s,a);
assert.equal(s.actionCount(),2158);assert.equal(s.current().researched.size,1421);
const current={actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,done:s.current().researched.has('STR_GDX_000'),disabled:s.current().disabled.has(target)};
assert(current.done&&current.disabled);
const rejected=[target,pupil,'STR_GDX_008'].map(id=>apply(s,{type:'research',id}));
assert(rejected.every(r=>!r.ok));assert.equal(s.actionCount(),2158);
const early=newForwardSession(data,{contextual:true});
for(const a of row.actions.slice(0,188))requireStep(early,a);
const gates=['STR_CAPTAIN_JACKDUMB','STR_SECTOID_MEDIC','STR_SECTOID_SOLDIER','STR_ACADEMY_NURSE','STR_SCHOOLING_1','STR_GOVT_CORPSE','STR_PERSUASION','STR_PIRATEZ_HIERARCHY','STR_MUTANT_ORIGINS','STR_DIVERGING_PATHS','STR_SECTOID','STR_SECTOID_LEADER'];
const state=()=>({month:early.current().month,research:early.current().researched.size,disabled:early.current().disabled.has(target),pending:early.current().pendingFree?.source??null,gates:Object.fromEntries(gates.map(id=>[id,{done:early.current().researched.has(id),disabled:early.current().disabled.has(id),stock:early.current().items[id]??0}]))});
const earlyState=state();
const laterAward=row.actions[1771];assert.equal(laterAward.source,'STR_GNOME');
const swap=apply(early,laterAward);
let swapBlocked=null;
if(swap.ok){for(let i=189;i<=214;i++){const r=apply(early,row.actions[i]);if(!r.ok){swapBlocked={index:i,...r};break;}}}
while(early.actionCount()>188)early.undo();
const alternative=[];
function alt(a){const r=apply(early,a);alternative.push(r);return r.ok;}
function catchItem(id){const event='STR_TROUBLESEEKING_ENEMY',script='STR_CAPTAIN_JACKDUMB_EVENTS_1',sourceIndex=early.actionCount();if(!alt({type:'eventItem',event,script,assumeOutcome:true}))return false;const receipt=early.itemRewards(id).find(r=>r.source===event&&r.sourceIndex===sourceIndex);if(!receipt){alternative.push({ok:false,reason:'No source-bound reward',id,sourceIndex});return false;}return alt(receipt.step);}
const research=id=>alt({type:'research',id});
const free=(source,research)=>alt({type:'freeResearch',source,research,assumeOutcome:true});
let earlyGdx=false;
if(alt(laterAward)&&catchItem('STR_ACADEMY_NURSE')&&research('STR_ACADEMY_NURSE')&&free('STR_ACADEMY_NURSE','STR_GDX_001')){
 earlyGdx=research('STR_GDX_000');
 if(earlyGdx){
  const event={type:'eventResearch',research:'STR_GDX_002',event:'STR_GDX_EVENT_ORDERS_2',script:'STR_GDX_EVENT_ORDERS_2',assumeOutcome:true};
  const before=apply(early,event);alternative.push({...before,test:'month4-attempt'});assert(!before.ok);
 }
}
const afterEarly=state();
const report={schema:'XPZ_B_GDX_CLOSURE_V1',source:prior.source,rawRules,closing,reopening,originalClosure:{index:originalClosure,step:row.actions[originalClosure]},current,rejected,earlyState,swap:{originalIndex:188,laterIndex:1771,step:laterAward,result:swap,firstBlocked:swapBlocked},alternative:{steps:alternative,after:afterEarly,earlyGdx,preqCompleted:early.current().researched.has(target),pupilCompleted:early.current().researched.has(pupil)},productionChanged:false,actualGameCertified:false};
const out=process.argv[3];if(out)fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
