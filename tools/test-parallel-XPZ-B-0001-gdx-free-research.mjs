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
const target='STR_SLAVE_MAGICAL',source='STR_SMUGGLER_CAPTAIN';
const start={actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,funds:s.current().funds,sourceStock:stock(source),hostage:stock('STR_HOSTAGE_LOVER_OF_DR_X')};
assert.equal(start.actions,2131);assert.equal(start.sourceStock,1);assert.equal(start.hostage,1);assert(has(source));assert(!has(target));assert(data.researchRules[source].getOneFree.includes(target));
const before=new Set(s.current().researched),log=[];
function attempt(step,tag){const n=s.actionCount(),r=s.append(step);log.push({tag,step,ok:r.ok,reason:r.reason??null,actions:s.actionCount(),sourceStock:stock(source),pending:s.current().pendingFree?.source??null,added:r.trace?.added??[]});if(!r.ok)assert.equal(s.actionCount(),n);return r.ok;}
assert(!attempt({type:'research',id:source},'ordinary duplicate must be rejected'));
assert(!attempt({type:'freeResearch',source,research:target,assumeOutcome:true},'free grant without pending draw rejected'));
const repeated=attempt({type:'repeatResearch',id:source,assumeAvailability:true},'conditional repeat with existing specimen');
if(repeated){
 assert.equal(stock(source),start.sourceStock-1);
 assert.equal(s.current().pendingFree?.source,source);
 assert(s.current().pendingFree.choices.includes(target));
 assert(attempt({type:'freeResearch',source,research:target,assumeOutcome:true},'listed free research outcome'));
 assert(has(target));
 assert(!attempt({type:'freeResearch',source,research:target,assumeOutcome:true},'duplicate free choice rejected'));
}
const end={actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,funds:s.current().funds,sourceStock:stock(source),hostage:stock('STR_HOSTAGE_LOVER_OF_DR_X'),target:has(target),pending:s.current().pendingFree?.source??null};
const missing=(data.researchRules.STR_HOSTAGE_LOVER_OF_DR_X.dependencies||[]).filter(id=>!has(id));
const report={schema:'XPZ_B_GDX_FREE_RESEARCH_V1',source:p.source,start,end,missingHostageResearch:missing,log,lost:[...before].filter(id=>!has(id)),added:[...s.current().researched].filter(id=>!before.has(id)),suffix:s.history().slice(2131).map(x=>x.step),actualGameCertified:false,productionChanged:false};
assert.equal(end.month,30);assert.equal(end.funds,start.funds);assert.equal(report.lost.length,0);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));