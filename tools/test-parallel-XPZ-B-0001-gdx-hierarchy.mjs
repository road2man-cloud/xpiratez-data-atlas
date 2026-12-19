// followup-93: GDX hierarchy continuation.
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






 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-specimen-frontier-result.json'));assert.equal(sha(b),'4fc1db12d0315d757542c09d5ce04aa352b89178d1bb1a974bb7f28cc41a9dcd');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'ab13d3baed6c9dec9568f607f2666b2ffdc3edf51cd239ae42a0ff6de07fd651');
 const d=projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data,s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const ids=['STR_PORN','STR_LINGERIE','STR_LINGERIE_DEP','STR_VODKA','STR_BEER','STR_BEASTMEN','STR_SOCIALIZING','STR_PIRATEZ_HIERARCHY','STR_GDX_003','STR_HYPERWAVE_MYSTICISM','STR_CAPTAIN_PRIEST','STR_GDX_000','STR_GDX_001','STR_GDX_002'];
 const state=()=>{const w=s.current();return {actions:s.actionCount(),research:w.researched.size,month:w.month,funds:w.funds,difficulty:w.difficulty,glamour:w.items.STR_GLAMOUR??0,disks:w.items.STR_DATA_DISK_B??0,items:w.items,active:Object.fromEntries(ids.map(id=>[id,active(id)])),pending:w.pendingFree?.source??null};};
 const start=state(),attempts=[],checks=[],snap=()=>JSON.stringify(s.current(),(k,v)=>v instanceof Set?[...v].sort():v);
 const check=(id,pass)=>{checks.push({id,pass:!!pass});assert(pass,id);};
 const append=(a,label)=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));attempts.push({label,a,ok:true});return r;};
 const deny=(id,a)=>{const before=snap(),n=s.actionCount(),r=s.append(a);check(id,!r.ok&&s.actionCount()===n&&snap()===before);};
 check('prefix_exact',start.actions===141&&start.research===208&&start.month===9&&start.funds===320000&&start.difficulty===1&&start.disks===2&&start.glamour===30&&!start.pending&&start.active.STR_GDX_000);
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const raw=Object.fromEntries(Object.entries(workshopPatch.rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h);return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 const R=raw['Piratez.rul'],E=raw['Piratez_Events.rul'];
 const block=(t,tag,id)=>t.match(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','m'))?.[0];
 const item='STR_PORN',event='STR_DUMBLAZY_CARING_CAPTAIN',script='STR_CAPTAIN_DUMBLAZY_EVENTS_1',gold='STR_GOLD_AT_SEANS_NEW_FACES',gs='STR_CAPTAIN_GOLD_EVENTS_1',disk='STR_DATA_DISK_B';
 const ev=block(E,'name',event),goldRaw=block(E,'name',gold),diskRaw=block(R,'name',disk),linger=block(R,'name','STR_LINGERIE'),social=block(R,'name','STR_SOCIALIZING'),hier=block(R,'name','STR_PIRATEZ_HIERARCHY'),gdx=block(R,'name','STR_GDX_003');
 assert.match(ev,/everyItemList: \[STR_PORN\]/);assert(!/researchList:|funds:/.test(ev));
 assert.match(block(E,'type',script),/STR_DUMBLAZY_CARING_CAPTAIN: \d+/);assert.match(block(E,'type',script),/STR_CAPTAIN_DUMBLAZY: true/);
 assert.match(goldRaw,/STR_GLAMOUR: 5/);assert.match(goldRaw,/researchList: \[[^\n]*\bSTR_LINGERIE\b/);
 assert.match(block(E,'type',gs),/STR_GOLD_AT_SEANS_NEW_FACES: \d+/);assert.match(block(E,'type',gs),/STR_CAPTAIN_GOLD: true/);
 assert.match(diskRaw,/needItem: true\s+destroyItem: true/);assert.match(diskRaw,/getOneFree:[\s\S]*?\n      - STR_VODKA\n      - STR_BEER/);
 assert(!/repeatable: true/.test(diskRaw));assert.match(linger,/unlocks:\s+- STR_LINGERIE_DEP/);assert.match(social,/getOneFree:\s+- STR_HUMANS\s+- STR_BEASTMEN/);assert.match(hier,/\n      - STR_SOCIALIZING/);assert.match(gdx,/\n      - STR_PIRATEZ_HIERARCHY/);
 const nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const nativePins={'Savegame/SavedGame.cpp':'ea740bca12f3fc678f4122bedcb1c14c8c4f0f1ad3cb3494805723125d747bd5','Basescape/ResearchInfoState.cpp':'ec1f1bc533c989b7356fcd35e699c4c934ed2efce12043ed055dd06b26802e28','Mod/RuleResearch.h':'709b9a625e0eef5cca5de11dbd5bfc4d57e27a2e5703515b7ea96f5ca518b119','Geoscape/GeoscapeEventState.cpp':'403a2eaf47c3404847b56e69e01b28da746bd6e2e2cde71b6bda86b9db4c7b90'};
 const native=Object.fromEntries(Object.entries(nativePins).map(([f,h])=>{const b=fs.readFileSync(path.join(nativeRoot,f));assert.equal(sha(b),h);return [f,b.toString('utf8')];}));
 assert.match(native['Savegame/SavedGame.cpp'],/if \(isResearched\(research, false\)\)[\s\S]*?hasUndiscoveredGetOneFree\(research, true\)/);
 assert.match(native['Basescape/ResearchInfoState.cpp'],/if \(_rule->isHoldingNeededItem\(\)\)\s*\{\s*_base->getStorageItems\(\)->removeItem\(_rule->getNeededItem\(\), 1\)/);
 assert.match(native['Mod/RuleResearch.h'],/return _needItem && \(_destroyItem \|\| _returnsItem\)/);
 check('raw_native_source_pins',true);
 deny('gdx3_before_hierarchy',{type:'research',id:'STR_GDX_003'});deny('hierarchy_before_socializing',{type:'research',id:'STR_PIRATEZ_HIERARCHY'});deny('socializing_before_requirements',{type:'research',id:'STR_SOCIALIZING'});deny('sample_research_before_receipt',{type:'research',id:item});
 deny('item_event_without_assumption',{type:'eventItem',event,script,assumeOutcome:false});
 const receive=(id,event,idx)=>{const r=s.itemRewards(id).find(x=>x.source===event&&x.sourceIndex===idx&&x.items?.[id]>0);assert(r,JSON.stringify({id,event,idx}));append(r.step,'receipt');return r.step;};
 const idx=s.actionCount();append({type:'eventItem',event,script,assumeOutcome:true},'item source');const receipt=receive(item,event,idx);check('original_item_count',s.current().items[item]===1);deny('duplicate_item_receipt',receipt);
 append({type:'research',id:item},'lab');check('sample_consumed',active(item)&&s.current().items[item]===0);
 const gi=s.actionCount();append({type:'eventResearch',event:gold,script:gs,research:'STR_LINGERIE',assumeOutcome:true},'gold research');check('explicit_lingerie_unlock',active('STR_LINGERIE')&&active('STR_LINGERIE_DEP'));const gr=receive('STR_GLAMOUR',gold,gi);check('gold_coproduct',s.current().items.STR_GLAMOUR===35);deny('duplicate_gold_receipt',gr);
 const award=(id)=>{const p=s.current().pendingFree;assert(p);const o=pendingFreeOutcomes(p,s.current()).find(x=>x.id===id);assert(o,id);append({type:'freeResearch',source:p.source,research:o.id,assumeOutcome:o.conditional===true},'free');};
 const repeat={type:'repeatResearch',id:disk,assumeAvailability:true};
 append(repeat,'disk repeat 1');check('disk_first_consumed',s.current().items[disk]===1);deny('second_repeat_before_reward',repeat);deny('unlisted_disk_award',{type:'freeResearch',source:disk,research:'STR_GDX_003',assumeOutcome:true});award('STR_VODKA');check('vodka_research',active('STR_VODKA'));
 append(repeat,'disk repeat 2');check('disk_second_consumed',s.current().items[disk]===0);award('STR_BEER');check('beer_research',active('STR_BEER'));deny('no_disk_third_repeat',repeat);
 append({type:'research',id:'STR_SOCIALIZING'},'lab');award('STR_BEASTMEN');check('socializing_and_beastmen',active('STR_SOCIALIZING')&&active('STR_BEASTMEN'));
 append({type:'research',id:'STR_PIRATEZ_HIERARCHY'},'lab');append({type:'research',id:'STR_GDX_003'},'lab');
 const end=state(),record=s.exportRoute();check('all_goals_and_context',end.actions===154&&end.research===217&&end.month===9&&end.funds===320000&&end.disks===0&&end.glamour===35&&end.difficulty===1&&Object.values(end.active).every(Boolean)&&!end.pending);
 check('prefix_preserved',JSON.stringify(record.steps.slice(0,141))===JSON.stringify(prior.steps));check('no_missing_runtime_requests',missing.size===0);
 const frontier=['STR_GDX_004','STR_GDX_005','STR_GDX_006','STR_SECTOID_LEADER','STR_PERSUASION','STR_NAZI_LEADER'].map(id=>({id,active:active(id),unmet:d.researchRules[id]?.dependencies?.filter(x=>!active(x)),requires:d.researchRules[id]?.requires?.filter(x=>!active(x)),needItem:d.researchRules[id]?.needItem,stock:s.current().items[id]??0,eventSources:d.itemSupply?.[id]?.eventGrants?.map(g=>({event:g.event,scriptIds:g.scriptIds}))}));
 console.log(JSON.stringify({schema:'XPZ_B_GDX_HIERARCHY_V1',start,end,checks,attempts,sourcePins:{raw:workshopPatch.rawPins,native:nativePins},frontier,record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],scope:'Conditional event and random free award replay. No new production patch, actual event schedule/score/monthly economy unverified.',actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
