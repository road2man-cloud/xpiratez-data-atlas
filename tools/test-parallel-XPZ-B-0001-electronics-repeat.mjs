// followup-88: native-pinned repeat event awards and electronics source frontier.
import {applyWorkshopProposal,projectGoldAnomalyRewards,fundsStep,wellBuildStep,wellCompleteStep,goldManufactureStep} from './XPZ-B-0001-workshop-capacity-proposal.mjs';
import {applyStartingAssetsProposal,startingAssetsStep} from './XPZ-B-0001-starting-assets-proposal.mjs';
import {applyStartingWellProposal,step as wellStep} from './XPZ-B-0001-starting-well-proposal.mjs';
import {projectEarlyTrophy,trophyId,deployment,script,race} from './XPZ-B-0001-early-trophy-source-proposal.mjs';
import {applyNewspaperProposal} from './XPZ-B-0001-newspaper-zero-cost-proposal.mjs';
import {applyCombinedProposal} from './XPZ-B-0001-combined-fix-proposal.mjs';
import {applyDuelProposal} from './XPZ-B-0001-duel-fixed-map-proposal.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const A='20e2eef844bfe93fde567cc867d083821c22bccd', main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03', seedPath='public/soldiers/modern/precomputed-research-seeds-v10.js', seedBlob='2d818c0f7d36705b81a7cfa59361513e5868d8fd';
const root=process.cwd(),git=(...args)=>execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),...args],{maxBuffer:100*1024*1024});
const sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const seed=git('show',main+':'+seedPath);assert.equal(blob(seed),seedBlob);
const pack=JSON.parse(seed.toString().split('export const RESEARCH_SEED_PACK=')[1].trim().replace(/;$/,''));
assert.equal(pack.schema,'ATLAS_CANONICAL_RESEARCH_SEEDS_V10');assert.equal(pack.sourceVersion,'v.o2');
const pins={},get=p=>{const b=git('show',A+':'+p);const h=git('rev-parse',A+':'+p).toString().trim();assert.equal(blob(b),h,p);pins[p]=h;return b;};
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'xpz-b-a-residence-seed-frontier-'));
try{
 const zip=path.join(temp,'a.tar'),paths=['package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward','public/soldiers/modern'];
 git('archive','--format=tar','--output='+zip,A,...paths);execFileSync('tar.exe',['-xf','a.tar'],{cwd:temp});fs.unlinkSync(zip);
 for(const line of git('ls-tree','-r',A,...paths).toString().trim().split('\n')){const m=line.match(/^\d+ blob ([a-f0-9]+)\t(.+)$/);assert(m,line);const p=path.join(temp,m[2]);let b=fs.readFileSync(p);if(blob(b)!==m[1]){b=get(m[2]);fs.writeFileSync(p,b);}assert.equal(blob(b),m[1],m[2]);pins[m[2]]=m[1];}
 const visited=new Set();
 function deps(p){if(visited.has(p))return;visited.add(p);const dst=path.join(temp,p);if(!fs.existsSync(dst)){fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,get(p));}for(const m of fs.readFileSync(dst,'utf8').matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)){const q=path.posix.normalize(path.posix.join(path.posix.dirname(p),m[1].split('?')[0]));if(/\.(?:m?js)$/.test(q))deps(q);}}
 for(const p of ['public/research-v2/forward/forward-core.js','public/soldiers/modern/specimen-supply.js','public/db-runtime.js'])deps(p);
 const patchChanges=applyCombinedProposal(temp,git('cat-file','blob','ddb120b0c7def5a639116e9c085799013ae7a819'),git('cat-file','blob','09d50354f298399314a1948975908f3ba3ba3820'));const duelPatch=applyDuelProposal(temp);
 const newspaperPatch=applyNewspaperProposal(temp);
 const wellPatch=applyStartingWellProposal(temp);
 const assetPatch=applyStartingAssetsProposal(temp);
 const workshopPatch=applyWorkshopProposal(temp);
 const imp=p=>import(pathToFileURL(path.join(temp,p)).href);
 const {prepareForwardData,newForwardSession}=await imp('public/research-v2/forward/forward-core.js');
 const {bindOriginSources}=await imp('public/research-v2/forward/registered-routes.js');
 const {loadRuntime}=await imp('public/db-runtime.js');
 const read=p=>JSON.parse(fs.readFileSync(path.join(temp,p)));
 const index='public/data/soldiers-modern-index.json',cat=read('public/data/soldier-source-catalog.json'),routes=read('public/research-v2/forward/registered-routes.json'),missing=new Set();
 globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(p.endsWith('.gz'))return new Response(null,{status:404});if(!/^public\/[a-zA-Z0-9_./-]+$/.test(p)||p.includes('..'))throw Error('unexpected runtime fetch '+p);try{return new Response(fs.existsSync(path.join(temp,p))?fs.readFileSync(path.join(temp,p)):get(p));}catch(e){missing.add(p);return new Response(null,{status:404});}};
 const bound=await bindOriginSources(prepareForwardData(read(index),cat),cat,routes);
 const data={...prepareForwardData(await loadRuntime(index),cat),originRows:bound.originRows};
 const {pendingFreeOutcomes,eventResearchEligibility,eventScriptVerdict,eventTriggerState}=await imp('public/soldiers/modern/event-chronology.js');
 const {mapSpecimenRoutes}=await imp('public/soldiers/modern/specimen-supply.js');
 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-workshop-codex-result.json'));
 assert.equal(sha(b),'dd1b91fb4e161e47f8dcfd9c70e553e1f2652a98beed73fd402f70c9f506f97d');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'9bf7d2a754fe168552ea3ab56e1facb1dd114b70945a56de5af57d423c016ce9');
 const d=projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data,s=newForwardSession(d,{contextual:true});
 const nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const nativePins={'Geoscape/GeoscapeEventState.cpp':'403a2eaf47c3404847b56e69e01b28da746bd6e2e2cde71b6bda86b9db4c7b90','Savegame/SavedGame.cpp':'ea740bca12f3fc678f4122bedcb1c14c8c4f0f1ad3cb3494805723125d747bd5'};
 const native=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>{const b=fs.readFileSync(path.join(nativeRoot,f));assert.equal(sha(b),h,f);return [f,b.toString('utf8')];}));
 assert.match(native['Geoscape/GeoscapeEventState.cpp'],/!save->isResearched\(rRule, false\) \|\| save->hasUndiscoveredGetOneFree\(rRule, true\)/);
 assert.match(native['Geoscape/GeoscapeEventState.cpp'],/save->selectGetOneFree\(eventResearch\)/);
 assert.match(native['Savegame/SavedGame.cpp'],/hasUndiscoveredGetOneFree\(const RuleResearch \* r, bool checkOnlyAvailableTopics\) const/);
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',rawPins=workshopPatch.rawPins;
 const raw=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h);return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 const R=raw['Piratez.rul'],E=raw['Piratez_Events.rul'];
 const block=(t,tag,id)=>{const k='\n  - '+tag+': '+id+'\n',i=t.indexOf(k);assert(i>=0,id);return t.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0];};
 const event='STR_GOLD_AT_SEANS_NEW_FACES',script='STR_CAPTAIN_GOLD_EVENTS_1',elec='STR_BASIC_ELECTRONICS';
 const list=block(E,'name',event).match(/researchList: \[([^\n]+)\]/)[1].split(',').map(x=>x.trim());
 assert.match(block(E,'type',script),/STR_GOLD_AT_SEANS_NEW_FACES: 150/);
 assert.match(block(E,'type',script),/researchTriggers:\s+STR_CAPTAIN_GOLD: true\s+executionOdds: 15/);
 const plan=[['STR_SMUGGLER_ENGINEER','STR_STUN_BATON'],['STR_GOVT_AGENT','STR_GOVT_CORPSE'],['STR_GOVT_AGENT','STR_PADD']];
 for(const [id,free] of plan){assert(list.includes(id));assert(block(R,'name',id).split('getOneFree:')[1].includes('\n      - '+free+'\n'));assert(d.researchRules[id].getOneFree.includes(free));}
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 const state=()=>{const w=s.current();return {actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty,funds:w.funds,score:w.score??null,glamour:w.items.STR_GLAMOUR??0,met:d.researchRules[elec].dependencies.filter(active),unmet:d.researchRules[elec].dependencies.filter(x=>!active(x)),codex:active('STR_CODEX_GOLD'),cloak:active('STR_CLOAKING_DEVICE'),aux:active('STR_CRAFT_AUXILARY_SYSTEMS'),pending:w.pendingFree?.source??null};};
 const checks=[],test=(id,pass,details={})=>{checks.push({id,pass:!!pass,...details});assert(pass,id+': '+JSON.stringify(details));};
 const snap=()=>JSON.stringify({actions:s.actionCount(),world:s.current()},(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v);
 const deny=(id,a)=>{const before=snap(),r=s.append(a);test(id,!r.ok&&snap()===before,{reason:r.reason??null});};
 const append=a=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));return r;};
 for(const a of prior.steps)append(a);
 const start=state();test('exact_97_prefix',start.actions===97&&start.research===157&&start.codex&&start.unmet.length===4);
 deny('electronics_before_samples',{type:'research',id:elec});
 const awards=[];
 for(const [id,free] of plan){
   const w=s.current(),gate=eventResearchEligibility(w,id,d.researchRules);
   assert(gate.eligible&&gate.repeated);
   const source=(d.eventResearchSources||d.researchEventSources)[id].find(x=>x.event===event),sc=source.scripts.find(x=>x.script===script);
   const verdict=eventScriptVerdict({...sc,eventId:event},eventTriggerState(w),{mode:'current'});assert(verdict.kind!=='blocked');
   deny('no_sample_repeat_'+free,{type:'repeatResearch',id,assumeAvailability:true});
   append({type:'eventResearch',event,script,research:id,assumeOutcome:true});
   const p=s.current(),choice=pendingFreeOutcomes(p.pendingFree,p).find(x=>x.id===free);assert(choice&&choice.conditional);
   deny('cannot_skip_pending_'+free,{type:'research',id:elec});
   append({type:'freeResearch',source:id,research:free,assumeOutcome:true});
   test('repeat_award_'+free,active(id)&&active(free)&&!s.current().pendingFree&&(s.current().items[id]??0)===0&&(s.current().items[free]??0)===0,{choice});
   awards.push({id,free,gate,choice,verdict});
 }
 const receipts=s.itemRewards().filter(x=>x.sourceType==='event'&&x.source===event);
 test('three_new_distinct_coproducts',receipts.length===3&&receipts.every(x=>x.items.STR_GLAMOUR===5));
 for(const r of receipts){append(r.step);deny('duplicate_'+r.receiptKey,r.step);}
 const lab=id=>{if(active(id))return;append({type:'research',id});const w=s.current();if(w.pendingFree){const o=pendingFreeOutcomes(w.pendingFree,w)[0];assert(o);append({type:'freeResearch',source:w.pendingFree.source,research:o.id,assumeOutcome:o.conditional===true});}};
 lab('STR_CRAFT_WEAPONS_SUMMARY');lab('STR_CRAFT_AUXILARY_SYSTEMS');
 test('auxiliary_systems_complete',active('STR_CRAFT_AUXILARY_SYSTEMS')&&active('STR_CRAFT_BATTERY_PACK'));
 const end=state();test('electronics_only_academy_missing',end.unmet.length===1&&end.unmet[0]==='STR_ACADEMY_CORPSE');
 deny('electronics_corpse_gate',{type:'research',id:elec});
 const remaining=['STR_ACADEMY_CORPSE','STR_DATA_DISK_B','STR_DATA_DISK','STR_SECTOID_SOLDIER','STR_SECTOID_EXPLORER','STR_SECTOID_MEDIC','STR_SECTOID_ENGINEER','STR_ACADEMY_SCIENTIST','STR_ACADEMY_COUNSELLOR','STR_GNOME','STR_SISTER_VICTIM','STR_RAIDER_CORPSE','STR_CRACK'];
 const frontier=remaining.map(id=>{
 const w=s.current(),r=d.researchRules[id],sup=d.itemSupply?.[id],routes=mapSpecimenRoutes(d,id,1,w.month);
 return {id,active:active(id),stock:w.items[id]??0,cost:r?.cost,dependencies:r?.dependencies?.filter(x=>!active(x)),routeCount:routes.length,routes:routes.slice(0,2).map(x=>({deployment:x.deployment,script:x.script,researchPositive:x.researchPositive,researchNegative:x.researchNegative,ready:x.researchPositive.every(active)&&!x.researchNegative.some(active),race:x.race,source:x.source})),eventGrants:(sup?.eventGrants??[]).slice(0,5).map(g=>({event:g.event,scriptIds:g.scriptIds,grants:g.grants})),manufacture:(sup?.manufacture??[]).slice(0,3).map(m=>({id:m.id,requires:m.requires,requiredItems:m.requiredItems})),events:((d.eventResearchSources||d.researchEventSources)?.[id]??[]).slice(0,2).map(e=>({event:e.event,scripts:e.scripts.slice(0,2).map(x=>{const v=eventScriptVerdict({...x,eventId:e.event},eventTriggerState(w),{mode:'current'});return {script:x.script,kind:v.kind,blocked:v.blocked};})})),freeSources:Object.entries(d.researchRules).filter(([k,q])=>q.getOneFree?.includes(id)&&active(k)).map(([k])=>k)};
 });
 const record=s.exportRoute();test('context_preserved',end.codex&&end.cloak&&end.month===7&&end.difficulty===1&&end.score===null&&end.funds===325000&&end.glamour===30&&!end.pending);
 console.log(JSON.stringify({schema:'XPZ_B_ELECTRONICS_REPEAT_CONTINUATION_V1',A,main,rawPins,nativePins,start,end,checks,awards,receipts,frontier,record,suffix:record.steps.slice(97),routeSha256:sha(JSON.stringify(record)),missing:[...missing],scope:'Native source permits repeat event only with undiscovered available bonus; assumed three distinct weighted occurrences and random outcomes, no samples or score injected. Native game calendar/RNG not certified.',actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
