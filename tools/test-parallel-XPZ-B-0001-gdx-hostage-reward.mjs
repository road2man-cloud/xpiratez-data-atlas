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
const item='STR_HOSTAGE_LOVER_OF_DR_X',source='STR_GDX_009',sourceIndex=s.history().findIndex(x=>x.step.type==='research'&&x.step.id===source);
assert.equal(sourceIndex,2129);
const indexed=read('public/data/research-v2-index.json').entries.find(x=>x.id===source);
assert.equal(indexed.fields.spawnedItem,item);
assert.deepEqual(data.itemSupply[item].researchGrants,[{research:source,count:1}]);
const startingStock=stock(item),log=[];
assert.equal(startingStock,0);
const choices=s.itemRewards(item).filter(r=>r.source===source&&r.sourceIndex===sourceIndex);
assert.equal(choices.length,1);const receipt=choices[0].step;
assert.equal(receipt.sourceType,'research');
function attempt(step,tag){const before=s.actionCount(),n=stock(item),r=s.append(step);const out={tag,step,ok:r.ok,reason:r.reason??null,actionCount:s.actionCount(),stock:stock(item),added:r.trace?.added??[]};log.push(out);if(!r.ok){assert.equal(s.actionCount(),before);assert.equal(stock(item),n);}return r.ok;}
assert(!attempt({...receipt,sourceIndex:sourceIndex-1},'wrong source index'));
assert(!attempt({...receipt,source:'STR_GDX_008'},'wrong research source'));
assert(attempt(receipt,'valid spawned-item receipt'));
assert.equal(stock(item),1);
assert(!attempt(receipt,'duplicate receipt'));
assert(!attempt({type:'research',id:item},'incomplete prerequisite rejection'));
assert.equal(stock(item),1);
const candidates=['STR_SMUGGLER_CATGIRL','STR_SMUGGLER_CAPTAIN','STR_PILLOW_BOOK','STR_ARCANE_BOOK','STR_NINJA_ENDURING','STR_MAGICAL_GIRL','STR_HAREM_COLLAR'];
const inspect=id=>{const r=data.researchRules[id],sup=data.itemSupply[r?.neededItem??id];return {id,done:has(id),disabled:disabled(id),stock:stock(r?.neededItem??id),missing:[...(r?.dependencies||[]),...(r?.requires||[])].filter(x=>!has(x)),free:r?.getOneFree,protected:r?.getOneFreeProtected,supply:sup?{buy:sup.buyCost,requires:sup.buyRequires,grants:sup.researchGrants,events:sup.eventGrants?.map(g=>({event:g.event,scripts:g.scriptRoutes?.map(t=>({script:t.script,positive:t.researchPositive,negative:t.researchNegative,firstMonth:t.firstMonth,lastMonth:t.lastMonth}))})),manufacture:sup.manufacture,randomManufacture:sup.randomManufacture,mapCount:sup.mapLoot?.sourceCount}:null};};
const slaveSources=candidates.map(inspect);
const manufacturing=data.itemSupply.STR_SLAVE_MAGICAL.manufacture.map(r=>({id:r.id,cost:r.cost,missingResearch:r.requires.filter(x=>!has(x)),missingItems:Object.entries(r.requiredItems).filter(([k,v])=>stock(k)<v),missingFunctions:r.requiresBaseFunc.filter(k=>!s.current().baseFunctions.has(k))}));
const report={schema:'XPZ_B_GDX_HOSTAGE_REWARD_V1',source:p.source,mainObserved:'b3d3ff3e7f5a474b865787814ed5d7824a1f5b80',start:{actions:2130,research:1424,month:30,stock:startingStock},end:{actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,stock:stock(item),funds:s.current().funds},grant:{item,source,sourceIndex,raw:indexed.fields.spawnedItem,projection:data.itemSupply[item].researchGrants,receipt},log,slaveSources,manufacturing,lost:[...initialResearch].filter(x=>!has(x)),suffix:s.history().slice(2130).map(x=>x.step),actualGameCertified:false,productionChanged:false};
assert.equal(report.end.actions,2131);assert.equal(report.end.month,30);assert.equal(report.lost.length,0);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
