// Continue verified 248-action GDX branch. Read-only, no forced grants.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const prior=read(process.argv[2]||'XPZ-B-0001-gdx-early-continuation-report.json');
for(const [p,h] of Object.entries(prior.source.pin))assert.equal(blob(p),h,p);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
globalThis.fetch=async u=>{const p=String(u).split('?')[0];return fs.existsSync(p)?new Response(fs.readFileSync(p)):new Response(null,{status:404});};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const text=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ';
const row=JSON.parse(text.slice(text.indexOf(marker)+marker.length).trim().replace(/;$/,''))[prior.source.id];
const s=newForwardSession(data,{contextual:true}),log=[];
for(const a of [...row.actions.slice(0,188),...prior.newActions]){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
assert.equal(s.actionCount(),248);
const has=id=>s.current().researched.has(id);
const info=id=>{const w=s.current(),r=data.researchRules[id],x=data.itemSupply[id];return {id,done:has(id),disabled:w.disabled.has(id),stock:w.items[id]??0,missing:(r?.dependencies||[]).filter(k=>!has(k)),item:r?.needItem?r.neededItem:null,functions:(r?.requiresBaseFunc||[]).filter(k=>!w.baseFunctions.has(k)),supply:x?{buy:x.buyCost,buyRequires:x.buyRequires,events:x.eventGrants?.map(g=>({event:g.event,scriptRoutes:g.scriptRoutes?.map(t=>({script:t.script,positive:t.researchPositive,negative:t.researchNegative,firstMonth:t.firstMonth,lastMonth:t.lastMonth}))})),manufacture:x.manufacture,randomManufacture:x.randomManufacture}:null};};
function step(a){const r=s.append(a);log.push({index:s.actionCount(),step:a,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],closed:r.trace?.closed??[]});return r.ok;}
function research(id){return has(id)||step({type:'research',id});}
function eventResearch(id,event,script){return has(id)||step({type:'eventResearch',research:id,event,script,assumeOutcome:true});}
function reward(id,event,script){
 const sourceIndex=s.actionCount();
 if(!step({type:'eventItem',event,script,assumeOutcome:true}))return false;
 const r=s.itemRewards(id).find(r=>r.source===event&&r.sourceIndex===sourceIndex);
 if(!r){log.push({ok:false,id,event,reason:'No matching actual receipt'});return false;}
 return step(r.step);
}
const targets=['STR_PERSUASION','STR_CEREMONY_DEP','STR_SHAKEUP_CEREMONY','STR_PARTY','STR_MOST_COMMON_POWER','STR_OLD_EARTH_VOODOO','STR_SECTOWEED','STR_RIBBON','STR_MUTANT_BLESSINGS','STR_WENCH_OUTFIT','STR_LINGERIE','STR_BOOK_OF_SERMONS','STR_CAPTAIN_RED','STR_CAPTAIN_JACKLAZY','STR_GAMBLING'];
const initial=targets.map(info);
// Try known lab prerequisites and direct event sources without inserting
// unobserved stock, changing the month, or changing the rule projection.
research('STR_SHAKEUP_CEREMONY');
if(!has('STR_SECTOWEED'))eventResearch('STR_SECTOWEED','STR_GOLD_AT_SEANS_NEW_FACES','STR_CAPTAIN_GOLD_EVENTS_1');
research('STR_OLD_EARTH_VOODOO');
eventResearch('STR_LINGERIE','STR_GOLD_AT_SEANS_NEW_FACES','STR_CAPTAIN_GOLD_EVENTS_1');
if(!has('STR_MUTANT_BLESSINGS')&&reward('STR_MUTANT_BLESSINGS','STR_RED_WANDERING_MONSTERS','STR_CAPTAIN_RED_EVENTS_1'))research('STR_MUTANT_BLESSINGS');
research('STR_RIBBON');
research('STR_MOST_COMMON_POWER');
research('STR_WENCH_OUTFIT');
const final=targets.map(info);
const report={schema:'XPZ_B_GDX_PERSUASION_PROBE_V1',source:prior.source,initial,final,log,actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,pendingFree:s.current().pendingFree?.source??null,suffix:s.history().slice(248).map(x=>x.step),actualGameCertified:false,productionChanged:false};
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({initial:initial.map(({supply,...x})=>x),final:final.map(({supply,...x})=>x),bookSupply:final.find(x=>x.id==='STR_BOOK_OF_SERMONS')?.supply,log,actions:report.actions,research:report.research,month:report.month,pendingFree:report.pendingFree}));
