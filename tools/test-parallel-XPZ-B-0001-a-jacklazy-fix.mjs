// followup-67: Jacklazy runtime regression on pinned A; synthetic pre-event state.
import {applyJacklazyProposal} from './XPZ-B-0001-jacklazy-fix-proposal.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const A='20e2eef844bfe93fde567cc867d083821c22bccd';
const root=process.cwd(),git=(...args)=>execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),...args],{maxBuffer:100*1024*1024});
const sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pins={},get=p=>{const b=git('show',A+':'+p);const h=git('rev-parse',A+':'+p).toString().trim();assert.equal(blob(b),h,p);pins[p]=h;return b;};
const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const rawBytes=fs.readFileSync(path.join(rawRoot,'Piratez_Events.rul'));const rawHash=sha(rawBytes);assert.equal(rawHash,'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const priorBytes=fs.readFileSync('XPZ-B-0001-gdx-knight-jacklazy-disk-result.json');assert.equal(sha(priorBytes),'40bb77dd28aafa9a78b5e07ea472e0d9b953073fe3a51da3da0f8afccd8d4478');const prior=JSON.parse(priorBytes);
const raw=rawBytes.toString('utf8').replace(/\r\n/g,'\n'),event='STR_JACKLAZY_RESEARCH',item='STR_DATA_DISK_B',gate='STR_CAPTAIN_JACKLAZY',ids=[1,2,3].map(n=>'STR_CAPTAIN_JACKLAZY_EVENTS_'+n);
const block=(tag,id)=>{const start=raw.indexOf('\n  - '+tag+': '+id+'\n');assert(start>=0,id);return raw.slice(start+1).split(/\n  - (?:type|name|id): |\n\S/)[0].trimEnd();};
const rawEvent=block('name',event),scripts=ids.map(id=>block('type',id));
assert.equal(rawEvent,prior.projection.rawEvent);assert.equal(scripts[0],prior.projection.rawScript);
assert.match(rawEvent,/everyItemList: \[STR_DATA_DISK_B\]/);assert(!/researchList:|randomItemList:|randomMultiItemList:|everyMultiItemList:/.test(rawEvent));
assert.match(scripts[0],/eventWeights: &JacklazyEvents/);const weights=Object.fromEntries([...scripts[0].matchAll(/^ {8}(\w+): (\d+)$/gm)].map(m=>[m[1],Number(m[2])]));assert.equal(weights[event],70);assert.equal(Object.values(weights).reduce((a,b)=>a+b,0),1490);assert.equal(Object.keys(weights).length,17);
for(let i=0;i<3;i++){assert.match(scripts[i],/researchTriggers:\s*STR_CAPTAIN_JACKLAZY: true\s*executionOdds: 20$/);if(i)assert.match(scripts[i],/eventWeights: \*JacklazyEvents/);assert(!/firstMonth:|lastMonth:|oneTime|itemTriggers:|facilityTriggers:|minDifficulty:|maxDifficulty:/.test(scripts[i]));}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'xpz-b-a-jacklazy-'));
const files=['package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward/forward-core.js','public/soldiers/modern/specimen-supply.js'];
try{
 const zip=path.join(temp,'a.zip');
 git('archive','--format=zip','--output='+zip,A,'package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward','public/soldiers/modern');
 execFileSync('tar.exe',['-xf',zip,'-C',temp]);fs.unlinkSync(zip);
 const listed=git('ls-tree','-r',A,'package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward','public/soldiers/modern').toString().trim().split('\n');
 for(const line of listed){const m=line.match(/^\d+ blob ([a-f0-9]+)\t(.+)$/);assert(m,line);const p=path.join(temp,m[2]);let b=fs.readFileSync(p);if(blob(b)!==m[1]){b=get(m[2]);fs.writeFileSync(p,b);}assert.equal(blob(b),m[1],m[2]);pins[m[2]]=m[1];}
 const visited=new Set();
 function deps(p){if(visited.has(p))return;visited.add(p);const dst=path.join(temp,p);if(!fs.existsSync(dst)){fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,get(p));}const t=fs.readFileSync(dst,'utf8');for(const m of t.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)){const q=path.posix.normalize(path.posix.join(path.posix.dirname(p),m[1].split('?')[0]));if(/\.(?:m?js)$/.test(q))deps(q);}}
 for(const p of ['public/research-v2/forward/forward-core.js','public/soldiers/modern/specimen-supply.js','public/db-runtime.js'])deps(p);
 const patchChanges=applyJacklazyProposal(temp);
 const imp=p=>import(pathToFileURL(path.join(temp,p)).href);
 const {prepareForwardData,newForwardSession}=await imp('public/research-v2/forward/forward-core.js');
 const {itemOnlyEventScript}=await imp('public/soldiers/modern/item-only-event.js');
 const {loadRuntime,restoreJacklazyResearchItemRoutes}=await imp('public/db-runtime.js');
 const catalog=JSON.parse(fs.readFileSync(path.join(temp,files[3])));
 const dataFetch=[],missing=[];
 globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(p.endsWith('.gz'))return new Response(null,{status:404});if(!/^public\/[a-zA-Z0-9_./-]+$/.test(p)||p.includes('..'))throw Error('unexpected runtime fetch '+p);try{let b=fs.existsSync(path.join(temp,p))?fs.readFileSync(path.join(temp,p)):get(p);dataFetch.push(p);return new Response(b);}catch(e){missing.push(p);return new Response(null,{status:404});}};
 const baseline=prepareForwardData(await loadRuntime(files[2]),catalog);assert(baseline.sourceItemIds.has(item));
 const rawIndex=JSON.parse(fs.readFileSync(path.join(temp,files[2])));
 const findGrant=d=>d.itemSupply[item].eventGrants.find(g=>g.event===event);
 const restored=findGrant(baseline);assert.equal(restored.scriptRoutes.length,3);
 const tests=[],test=(id,expected,actual,pass)=>tests.push({id,expected,actual,pass:!!pass});
 const mk=(d=baseline,hasGate=true,month=34)=>{const s=newForwardSession(d),w=s.current();w.month=month;w.difficulty=1;w.funds=1000;if(hasGate)w.researched.add(gate);return s;};
 const snap=s=>JSON.stringify({actions:s.actionCount(),world:s.current()},(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v);
 const stock=s=>s.current().items[item]??0,occ=s=>s.current().generatedEvents[event]??0;
 const eventStep=i=>({type:'eventItem',event,script:ids[i],assumeOutcome:true});
 const denied=(id,s,a)=>{const before=snap(s),r=s.append(a);test(id,'reject unchanged',{ok:r.ok,reason:r.reason??null,unchanged:snap(s)===before},!r.ok&&snap(s)===before);};
 const receipt=s=>s.itemRewards().find(x=>x.source===event);
 for(let i=0;i<3;i++){
   const route=itemOnlyEventScript(baseline,event,ids[i]);
   test('runtime_route_'+(i+1),'raw gate and 20%, 70/1490',route,route?.executionOdds===20&&route.monthWeights[0].weight===70&&route.monthWeights[0].totalWeight===1490&&route.researchPositive.length===1&&route.researchPositive[0]===gate);
   const s=mk(),before=snap(s),ev=s.append(eventStep(i));test('occurrence_'+(i+1),'occurrence +1 no stock',{ok:ev.ok,stock:stock(s),occ:occ(s)},ev.ok&&stock(s)===0&&occ(s)===1);
   const pending=snap(s),r=receipt(s);assert(r);const a=s.append(r.step);test('receipt_'+(i+1),'exactly 1 disk',{ok:a.ok,stock:stock(s),items:r.items},a.ok&&stock(s)===1&&Object.keys(r.items).length===1&&r.items[item]===1);
   denied('duplicate_receipt_'+(i+1),s,r.step);
   s.undo();test('undo_receipt_'+(i+1),'exact occurrence state',snap(s),snap(s)===pending);
   s.undo();test('undo_occurrence_'+(i+1),'exact initial state',snap(s),snap(s)===before);
   denied('missing_gate_'+(i+1),mk(baseline,false),eventStep(i));
 }
 const s=mk();denied('unassumed',s,{...eventStep(0),assumeOutcome:false});denied('wrong_script',s,{...eventStep(0),script:'STR_CAPTAIN_JACKLAZY_EVENTS_4'});
 const disabled=mk();disabled.current().disabled.add(gate);denied('disabled_gate',disabled,eventStep(0));
 const noEvent=mk();denied('receipt_without_event',noEvent,{type:'collectItemReward',sourceType:'event',source:event,script:ids[0],sourceIndex:0,receiptKey:'event:'+event,assumeDelivery:true});
 const injected=mk();const er=injected.append({...eventStep(0),items:{[item]:999},funds:999,functions:['WORKS']});test('event_payload_no_credit','ignored or rejected without arbitrary credit',{ok:er.ok,stock:stock(injected),funds:injected.current().funds,functions:[...injected.current().baseFunctions]},stock(injected)===0&&injected.current().funds===1000&&injected.current().baseFunctions.size===0);
 const repeated=mk();assert(repeated.append(eventStep(0)).ok);const first=receipt(repeated);assert(repeated.append(first.step).ok);assert(repeated.append({type:'advanceMonth',month:35,assumeContinuity:true}).ok);assert(repeated.append(eventStep(2)).ok);const second=receipt(repeated);assert(second);test('distinct_weighted_occurrences','separate receipts', {first:first.step,second:second.step},first.step.receiptKey!==second.step.receiptKey&&second.step.sourceIndex!==first.step.sourceIndex);assert(repeated.append(second.step).ok);test('two_real_replayed_occurrences','two disks',stock(repeated),stock(repeated)===2);denied('duplicate_second_receipt',repeated,second.step);
 const pre=mk();assert(pre.append(eventStep(0)).ok);const p=receipt(pre);denied('receipt_wrong_script',pre,{...p.step,script:ids[1]});denied('receipt_wrong_index',pre,{...p.step,sourceIndex:99});denied('receipt_unassumed_delivery',pre,{...p.step,assumeDelivery:false});const rr=pre.append({...p.step,items:{[item]:999},funds:999,functions:['WORKS']});test('receipt_payload_fixed','at most indexed disk and no unrelated credit',{ok:rr.ok,stock:stock(pre),funds:pre.current().funds,functions:[...pre.current().baseFunctions]},rr.ok&&stock(pre)===1&&pre.current().funds===1000&&pre.current().baseFunctions.size===0);
 const early=mk(baseline,true,0),late=mk(baseline,true,60);test('month_zero_and_late','weighted route at both months',{early:early.append(eventStep(0)).ok,late:late.append(eventStep(1)).ok},occ(early)===1&&occ(late)===1);
 const fixture=()=>({meta:structuredClone(rawIndex.meta),researchRules:{[gate]:structuredClone(rawIndex.researchRules[gate])},itemSupply:{[item]:{exists:true,eventGrants:[structuredClone(findGrant(rawIndex))]}},eventResearchSources:{}});
 const reject=(id,mutate)=>{const d=fixture();mutate(d);const before=JSON.stringify(d),r=restoreJacklazyResearchItemRoutes(d);test(id,'no mutation',{result:r,unchanged:JSON.stringify(d)===before},r===false&&JSON.stringify(d)===before);};
 reject('wrong_version',d=>d.meta.mod.version='other');reject('wrong_metadata',d=>d.meta.source.metadataSha256='invalid');reject('wrong_raw_hash',d=>d.meta.source.rules.find(r=>r.file==='Piratez_Events.rul').sha256='invalid');reject('missing_research_rule',d=>delete d.researchRules[gate]);reject('wrong_item_count',d=>findGrant(d).grants[0].count=2);reject('wrong_item_mode',d=>findGrant(d).grants[0].mode='randomOneOf');reject('wrong_script_ids',d=>findGrant(d).scriptIds.pop());reject('extra_event_item',d=>d.itemSupply.other={exists:true,eventGrants:[structuredClone(findGrant(d))]});reject('research_award',d=>findGrant(d).directResearchAwards=[gate]);reject('research_source',d=>d.eventResearchSources[gate]=[{event}]);reject('conflicting_existing_route',d=>findGrant(d).scriptRoutes=[{...restored.scriptRoutes[0],executionOdds:100}]);
 const partial=fixture(),existing=structuredClone(restored.scriptRoutes[1]);findGrant(partial).scriptRoutes=[existing];const restore=restoreJacklazyResearchItemRoutes(partial);test('preserve_consistent_existing_route','retain existing reference and restore two missing',{restore,count:findGrant(partial).scriptRoutes.length},restore&&findGrant(partial).scriptRoutes[0]===existing&&findGrant(partial).scriptRoutes.length===3);
 const fx=fixture(),firstRestore=restoreJacklazyResearchItemRoutes(fx),stable=JSON.stringify(fx),secondRestore=restoreJacklazyResearchItemRoutes(fx);test('restore_idempotence','first true, second false, no mutation',{firstRestore,secondRestore},firstRestore&&!secondRestore&&JSON.stringify(fx)===stable);
 const result={schema:'XPZ_B_JACKLAZY_RUNTIME_REGRESSION_V1',A,pins,patchChanges,rawHash,priorSha256:sha(priorBytes),rawEvent,rawScripts:scripts,weights,restored,dataFetch,missing,scope:'actual patched db-runtime and pinned A forward session; directly seeded research gate; weighted event occurrence/receipt conditional only, not RNG or full campaign certification',tests,pass:tests.filter(t=>t.pass).length,fail:tests.filter(t=>!t.pass).length,productionChanged:false,actualGameCertified:false};
 assert(process.argv[2]);fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({A,pass:result.pass,fail:result.fail,failed:tests.filter(t=>!t.pass),patchChanges,missing,pins:Object.keys(pins).length}));if(result.fail)process.exitCode=1;
}finally{fs.rmSync(temp,{recursive:true,force:true});}
