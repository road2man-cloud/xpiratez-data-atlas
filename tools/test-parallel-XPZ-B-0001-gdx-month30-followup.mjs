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
const initialResearch=new Set(s.current().researched);
assert.equal(initialResearch.size,1423);assert.equal(s.current().month,30);
const targets=['STR_GDX_009','STR_HIDDEN_DESIRES','STR_WASTELAND_SORCERESS','STR_SLAVE_MAGICAL','STR_HYPERWAVE_MYSTICISM','STR_SHADOW_CHASING_DEP','STR_SHADOW_CHASING','STR_DARK_STAR','STR_WASTELAND_PRIESTESS','STR_WASTELAND_PRIESTESS_2','STR_WASTELAND_PRIESTESS_3','STR_WASTELAND_PRIESTESS_4','STR_SIVALINGA_RESURRECTION','STR_OFFERING_TO_PURPLE_BLOOM','STR_HOSTAGE_LOVER_OF_DR_X','STR_GDX_010','STR_DOCTOR_X','STR_GDX_011'];
const snapshot=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,funds:s.current().funds,pending:s.current().pendingFree?.source??null,stock:Object.fromEntries(['STR_SECTOID_LEADER','STR_SECTOID_COMMANDER','STR_NINJA_ENDURING','STR_SMUGGLER_NEGOTIATOR','STR_GLAMOUR','STR_MUTANT_BLESSINGS','STR_MUTANT_COMPLAINT','STR_CASINO_KUPON_5','STR_CASINO_KUPON_6','STR_HOSTAGE_LOVER_OF_DR_X','STR_DOCTOR_X'].map(id=>[id,stock(id)])),targets:targets.map(id=>({id,done:has(id),disabled:disabled(id),missing:[...(data.researchRules[id]?.dependencies||[]),...(data.researchRules[id]?.requires||[])].filter(x=>!has(x)),stock:stock(data.researchRules[id]?.neededItem??id),hasSupply:!!data.itemSupply[id]}))});
const start=snapshot(),log=[];
function step(a,tag='follow-up'){const r=s.append(a);log.push({tag,index:s.actionCount(),step:a,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],closed:r.trace?.closed??[]});return r.ok;}
const research=id=>has(id)||step({type:'research',id});
const event=(research,event,script)=>has(research)||step({type:'eventResearch',research,event,script,assumeOutcome:true});
research('STR_GDX_009');
event('STR_WASTELAND_SORCERESS','STR_WASTELAND_SORCERESS','STR_WASTELAND_SORCERESS');
research('STR_HIDDEN_DESIRES');
event('STR_WASTELAND_PRIESTESS','STR_BLESSINGS','STR_BLESSINGS');
if(!has('STR_SLAVE_MAGICAL')){
 const source=data.itemSupply.STR_SLAVE_MAGICAL;
 for(const r of source?.manufacture||[]){
  if(!(r.requires||[]).every(has)||!Object.entries(r.requiredItems||{}).every(([k,v])=>stock(k)>=v)||!(r.requiresBaseFunc||[]).every(k=>s.current().baseFunctions.has(k)))continue;
  if(s.current().funds<(r.cost||0)){log.push({tag:'unfunded-source',id:r.id,cost:r.cost,funds:s.current().funds});continue;}
  if(step({type:'manufacture',item:'STR_SLAVE_MAGICAL',recipe:r.id,count:1},'source-manufacture')){research('STR_SLAVE_MAGICAL');break;}
 }
 for(const r of source?.randomManufacture||[]){
  if(has('STR_SLAVE_MAGICAL'))break;
  if(!(r.requires||[]).every(has)||!Object.entries(r.requiredItems||{}).every(([k,v])=>stock(k)>=v)||!(r.requiresBaseFunc||[]).every(k=>s.current().baseFunctions.has(k)))continue;
  if(step({type:'manufacture',item:'STR_SLAVE_MAGICAL',recipe:r.id,count:1,assumeOutcome:true},'source-random-manufacture'))research('STR_SLAVE_MAGICAL');
 }
}
if(!has('STR_SLAVE_MAGICAL')&&stock('STR_SLAVE_MAGICAL'))research('STR_SLAVE_MAGICAL');
event('STR_SIVALINGA_RESURRECTION','STR_SIVALINGA_RESURRECTION_EVENT','STR_SIVALINGA_RESURRECTION_EVENT');
if(has('STR_SIVALINGA_RESURRECTION')){
 if(event('STR_WASTELAND_PRIESTESS_2','STR_WASTELAND_PRIESTESS_2','STR_BLESSINGS_2')&&research('STR_WASTELAND_PRIESTESS_3')){
  if(s.current().pendingFree?.source==='STR_WASTELAND_PRIESTESS_3')step({type:'freeResearch',source:'STR_WASTELAND_PRIESTESS_3',research:'STR_WASTELAND_PRIESTESS_4',assumeOutcome:false});
  research('STR_DARK_STAR');research('STR_HYPERWAVE_MYSTICISM');
 }
}
if(!s.current().pendingFree)research('STR_HOSTAGE_LOVER_OF_DR_X');
assert.equal(s.current().month,30);
const lost=[...initialResearch].filter(x=>!has(x)).sort();
const added=[...s.current().researched].filter(x=>!initialResearch.has(x)).sort();
const report={schema:'XPZ_B_GDX_MONTH30_FOLLOWUP_V1',source:p.source,latestMainObserved:'9d8776d50e41732e70efcc9f9989bde0179e3840',start,end:snapshot(),log,lost,added,suffix:s.history().slice(2129).map(x=>x.step),actualGameCertified:false,productionChanged:false};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
