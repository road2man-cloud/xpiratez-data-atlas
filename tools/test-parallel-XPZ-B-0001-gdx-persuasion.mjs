// followup-94: persuasion continuation.
import {applyPersuasionCultureProposal,cultureSteps} from './XPZ-B-0001-persuasion-culture-proposal.mjs';
import {applyAcademyCaptureProposal,captureStep} from './XPZ-B-0001-academy-capture-proposal.mjs';
import {applySettledScoutingProposal} from './XPZ-B-0001-settled-scouting-proposal.mjs';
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
 const scoutingPatch=applySettledScoutingProposal(temp);
 const capturePatch=applyAcademyCaptureProposal(temp);
 const culturePatch=applyPersuasionCultureProposal(temp);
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








 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-hierarchy-result.json'));assert.equal(sha(b),'704ede30fdbd33873d1b92c9f15e3cc200b22774da3823331aa9c705000ebaf9');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'c697f76fa9efae1a79e81b761b3f082ba21a35f662c204ece08999a09adac230');
 const d=projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data,s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const targets=['STR_SALVAGE','STR_CEREMONY_DEP','STR_MOST_COMMON_POWER','STR_WENCH_OUTFIT','STR_NEPOTISM','STR_BOOK_OF_SERMONS','STR_PERSUASION','STR_GDX_003','STR_HYPERWAVE_MYSTICISM','STR_CAPTAIN_PRIEST'];
 const state=()=>{const w=s.current();return {actions:s.actionCount(),research:w.researched.size,month:w.month,funds:w.funds,difficulty:w.difficulty,items:w.items,functions:[...w.baseFunctions].sort(),facilities:[...w.facilities].sort(),active:Object.fromEntries(targets.map(id=>[id,active(id)])),pending:w.pendingFree?.source??null};};
 const start=state(),checks=[],attempts=[],snap=()=>JSON.stringify(s.current(),(k,v)=>v instanceof Set?[...v].sort():v);
 const check=(id,pass)=>{checks.push({id,pass:!!pass});assert(pass,id);};
 const append=(a,label)=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));attempts.push({label,a,ok:true});return r;};
 const deny=(id,a)=>{const before=snap(),n=s.actionCount(),r=s.append(a);check(id,!r.ok&&s.actionCount()===n&&snap()===before);};
 const lab=(id,choice)=>{if(active(id))return;append({type:'research',id},'lab');const p=s.current().pendingFree;if(p){const opts=pendingFreeOutcomes(p,s.current()),o=choice?opts.find(x=>x.id===choice):opts[0];assert(o,JSON.stringify({id,choice,opts}));append({type:'freeResearch',source:p.source,research:o.id,assumeOutcome:o.conditional===true},'free');}};
 check('exact_154_prefix',start.actions===154&&start.research===217&&start.month===9&&start.funds===320000&&start.difficulty===1&&stock('STR_GLAMOUR')===35&&stock('STR_DATA_DISK_B')===0&&!start.pending&&start.active.STR_GDX_003);
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const raw=Object.fromEntries(Object.entries(workshopPatch.rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h);return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 const R=raw['Piratez.rul'],E=raw['Piratez_Events.rul'];
 const block=(t,tag,id)=>t.match(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','m'))?.[0];
 const bless='STR_MUTANT_BLESSINGS',be='STR_RED_WANDERING_MONSTERS',bs='STR_CAPTAIN_RED_EVENTS_1';
 assert.match(block(E,'name',be),/STR_MUTANT_BLESSINGS: 5\s+STR_MUTANT_COMPLAINT: 3/);
 assert.match(block(E,'type',bs),/STR_RED_WANDERING_MONSTERS: 100/);assert.match(block(E,'type',bs),/STR_CAPTAIN_RED: true\s+executionOdds: 15/);
 assert.match(block(R,'name','STR_SHAKEUP_CEREMONY'),/unlocks:\s+- STR_CEREMONY_DEP/);assert.match(block(R,'name','STR_PERSUASION'),/requiresBaseFunc: \[CULT\]/);
 check('raw_native_source_pins',true);
 deny('persuasion_initially_blocked',{type:'research',id:'STR_PERSUASION'});deny('glamour_without_cult',{type:'research',id:'STR_GLAMOUR'});deny('order_before_expeditions',cultureSteps.orderPersuasionExpedition);deny('messhall_before_research',cultureSteps.buildPersuasionMessHall);deny('early_receipt',cultureSteps.receivePersuasionExpedition);
 for(const id of ['STR_SHAKEUP_CEREMONY','STR_OLD_EARTH_VOODOO','STR_WENCH_OUTFIT','STR_NEPOTISM'])lab(id);
 check('ceremony_unlock_and_basic_research',active('STR_CEREMONY_DEP')&&active('STR_WENCH_OUTFIT')&&active('STR_NEPOTISM'));
 const bi=s.actionCount();append({type:'eventItem',event:be,script:bs,assumeOutcome:true},'blessing source');const br=s.itemRewards(bless).find(x=>x.sourceIndex===bi&&x.source===be&&x.items?.[bless]===5);assert(br);append(br.step,'blessing receipt');check('blessing_full_bundle',stock(bless)===5&&stock('STR_MUTANT_COMPLAINT')===3);deny('duplicate_blessing_receipt',br.step);lab(bless);check('blessings_nonconsumed',active(bless)&&stock(bless)===5);
 lab('STR_EXPEDITIONS');check('expedition_purchase_gate',active('STR_EXPEDITION_RESEARCH_INCOMPLETE'));lab('STR_MESS_HALL');
 deny('still_wrong_coordinate',{...cultureSteps.retainPersuasionStill,x:1});append(cultureSteps.retainPersuasionStill,'retained original still');check('still_function',s.current().baseFunctions.has('ALKO')&&!s.current().baseFunctions.has('CULT'));deny('duplicate_still',cultureSteps.retainPersuasionStill);
 deny('messhall_wrong_coordinate',{...cultureSteps.buildPersuasionMessHall,x:3});append(cultureSteps.buildPersuasionMessHall,'paid construction');check('messhall_paid_no_early_function',s.current().funds===95000&&!s.current().baseFunctions.has('CULT'));deny('duplicate_messhall_build',cultureSteps.buildPersuasionMessHall);deny('early_messhall_complete',cultureSteps.completePersuasionMessHall);
 deny('unverified_storage',{...cultureSteps.orderPersuasionExpedition,assume75FreeStorage:false});append(cultureSteps.orderPersuasionExpedition,'paid expedition order');check('purchase_paid_not_delivered',s.current().funds===45000&&stock('STR_EXPEDITION_RESEARCH')===0);deny('duplicate_expedition_order',cultureSteps.orderPersuasionExpedition);
 append({type:'advanceMonth',month:10,assumeContinuity:true},'month');deny('messhall_one_boundary',cultureSteps.completePersuasionMessHall);deny('expedition_one_boundary',cultureSteps.receivePersuasionExpedition);
 append({type:'advanceMonth',month:11,assumeContinuity:true},'month');append(cultureSteps.completePersuasionMessHall,'completed messhall');check('cult_and_gamb_available',s.current().baseFunctions.has('CULT')&&s.current().baseFunctions.has('GAMB'));deny('duplicate_messhall_completion',cultureSteps.completePersuasionMessHall);deny('expedition_two_boundaries',cultureSteps.receivePersuasionExpedition);
 for(const id of ['STR_GLAMOUR','STR_SALVAGE','STR_RIBBON','STR_MOST_COMMON_POWER'])lab(id);
 check('five_persuasion_gates',targets.slice(0,5).every(active));deny('persuasion_without_book',{type:'research',id:'STR_PERSUASION'});
 append({type:'advanceMonth',month:12,assumeContinuity:true},'month');append(cultureSteps.receivePersuasionExpedition,'delivery');check('expedition_received',stock('STR_EXPEDITION_RESEARCH')===1&&s.current().funds===45000);deny('duplicate_expedition_delivery',cultureSteps.receivePersuasionExpedition);
 deny('invalid_debrief_bundle',{...cultureSteps.settleExpeditionDebrief,randomBundle:{STR_LOOTBOX_EXPEDITION:9}});deny('open_before_box',cultureSteps.settleExpeditionSermons);append(cultureSteps.settleExpeditionDebrief,'debrief fixed bundle');check('debrief_full_coproduct',stock('STR_EXPEDITION_RESEARCH')===0&&stock('STR_EXPEDITION_REPORTS')===1&&stock('STR_LOOTBOX_EXPEDITION')===1);deny('duplicate_debrief',cultureSteps.settleExpeditionDebrief);
 deny('forged_sermon_bundle',{...cultureSteps.settleExpeditionSermons,randomBundle:{STR_BOOK_OF_SERMONS:2}});deny('unverified_engineer',{...cultureSteps.settleExpeditionSermons,assumeIdleEngineerAndWorkspace:false});append(cultureSteps.settleExpeditionSermons,'open exact bundle');check('complete_random_and_fixed_bundle',stock('STR_LOOTBOX_EXPEDITION')===0&&stock('STR_SCRAP_METAL')===1&&stock('STR_MEDALLION')===3&&stock('STR_COINS')===3&&stock('STR_BOOK_OF_SERMONS')===1);deny('duplicate_open',cultureSteps.settleExpeditionSermons);
 lab('STR_BOOK_OF_SERMONS');check('book_consumed',active('STR_BOOK_OF_SERMONS')&&stock('STR_BOOK_OF_SERMONS')===0);lab('STR_PERSUASION');
 const end=state(),record=s.exportRoute();check('persuasion_and_context',Object.values(end.active).every(Boolean)&&end.funds===45000&&end.month===12&&end.difficulty===1&&stock('STR_GLAMOUR')===35&&!end.pending);
 check('prefix_unchanged',JSON.stringify(record.steps.slice(0,154))===JSON.stringify(prior.steps));check('runtime_requests_complete',missing.size===0);
 const frontier=['STR_GDX_004','STR_GDX_005','STR_GDX_006','STR_SECTOID_LEADER','STR_NAZI_LEADER','STR_PSI_LAB_PREQ','STR_PLOTTING'].map(id=>({id,active:active(id),unmet:d.researchRules[id]?.dependencies?.filter(x=>!active(x)),needItem:d.researchRules[id]?.needItem,stock:stock(id)}));
 console.log(JSON.stringify({schema:'XPZ_B_GDX_PERSUASION_V1',start,end,checks,attempts,culturePatch,frontier,record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],scope:'Compact witness, conditional retained starting still and source-bound paid construction and expedition settlement. Explicit calendar continuity, storage, idle engineer, research and event outcomes assumed; native monthly upkeep, actual game timing/production not certified. No production changes.',actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
