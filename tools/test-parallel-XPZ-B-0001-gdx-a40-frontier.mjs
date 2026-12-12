// followup-101: A40 and knight frontier.
import {applyA40Proposal,a40Steps} from './XPZ-B-0001-a40-material-proposal.mjs';
import {applyFundedLabsProposal,fundedSteps} from './XPZ-B-0001-funded-labs-proposal.mjs';
import {applyKnightLibraryProposal,librarySteps} from './XPZ-B-0001-knight-library-proposal.mjs';
import {applyAllianceBountyProposal,bountySteps,projectAlliancePrizeRecipes} from './XPZ-B-0001-alliance-bounty-proposal.mjs';
import {applyPassengerCrewProposal,crewStep} from './XPZ-B-0001-passenger-crew-proposal.mjs';
import {applyLeaderPrisonProposal,leaderStep,prisonStep,prisonResearchStep} from './XPZ-B-0001-leader-prison-proposal.mjs';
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
 const leaderPrisonPatch=applyLeaderPrisonProposal(temp);
 const crewPatch=applyPassengerCrewProposal(temp);
 const bountyPatch=applyAllianceBountyProposal(temp);
 const libraryPatch=applyKnightLibraryProposal(temp);
 const fundedPatch=applyFundedLabsProposal(temp);
 const a40Patch=applyA40Proposal(temp);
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









 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-funded-frontier-result.json'));assert.equal(sha(b),'23362e9144290615bde37e070878c39d0424dfdd6167faa68325d6ca35bec32d');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'9358d54a53a8ec2b657950412151ab15def66acd80c4ae65de69705c1c777d52');
 const d=projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data),s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const w=s.current();assert.equal(s.actionCount(),379);assert.equal(w.researched.size,407);assert.equal(w.month,16);assert.equal(w.funds,9050000);assert.equal(w.difficulty,1);assert.equal(stock('STR_GLAMOUR'),113);assert(!w.pendingFree);assert(active('STR_PERSUASION'));for(const x of ['ALKO','CULT','GAMB'])assert(w.baseFunctions.has(x));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const fspec=['Piratez.rul','Piratez_Factions.rul','Piratez_Events.rul','Piratez_Planet.rul','Piratez_Armors.rul'];const raw=Object.fromEntries(fspec.map(f=>{const b=fs.readFileSync(path.join(rawRoot,f));assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===sha(b)),f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const entries=t=>[...t.matchAll(/^  - (?:type|name|id): (\w+)(?:[^\n]*)\n([\s\S]*?)(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm)].map(m=>({id:m[1],body:m[0]}));
 const rows=Object.entries(raw).flatMap(([f,t])=>entries(t).map(x=>({...x,f})));












 const attempts=[],checks=[],snap=()=>JSON.stringify(s.current(),(k,v)=>v instanceof Set?[...v].sort():v);
 const step=(a,label)=>{const n=s.actionCount(),before=snap(),r=s.append(a);attempts.push({a,label,ok:r.ok,reason:r.reason??null});assert(r.ok,JSON.stringify({a,reason:r.reason}));return r;};
 const deny=(id,a)=>{const n=s.actionCount(),before=snap(),r=s.append(a);assert(!r.ok&&s.actionCount()===n&&snap()===before,id);checks.push({id,pass:true});};
 const award=id=>{const p=s.current().pendingFree;const o=p&&pendingFreeOutcomes(p,s.current()).find(x=>x.id===id);assert(o,JSON.stringify({id,source:p?.source,options:p&&pendingFreeOutcomes(p,s.current()).map(x=>x.id)}));step({type:'freeResearch',source:p.source,research:id,assumeOutcome:o.conditional===true},'free');};
 const lab=(id,choice)=>{if(active(id))return;step({type:'research',id},'lab');const p=s.current().pendingFree;if(p)award(choice||pendingFreeOutcomes(p,s.current())[0].id);};
 const repeat=(source,id)=>{if(active(id))return;step({type:'repeatResearch',id:source,assumeAvailability:true},'repeat');award(id);};
 deny('wrong_historical_occurrence',{...a40Steps.duel,captureActionIndex:259});
 step(a40Steps.duel,'reconcile prior duel loot');deny('duplicate_duel_loot',a40Steps.duel);
 lab('STR_OCCULAR');lab('STR_GDXCAR_ITEM');lab('STR_GDXCAR_EX');
 for(const key of ['purse','donation','wheel','coupon'])step(a40Steps[key],'full recipe bundle '+key);
 assert.equal(stock('STR_AY_GOGGLES'),1);assert.equal(stock('STR_CHEM_COAT'),1);assert.equal(stock('STR_GAS_MASK'),1);
 const a40='STR_DOCTOR_X_A40';
 step({type:'manufacture',item:a40,recipe:'STR_APPEASE_DR_X',count:1},'original A40 manufacture');
 assert.equal(stock(a40),1);assert.equal(stock('STR_DOCTOR_X_A35'),0);
 lab(a40,'STR_GDX_105');
 for(const id of ['STR_HUMANIST_ORIGINS','STR_GDX_102','STR_GDX_103','STR_GDX_107','STR_GDX_108','STR_GDX_109','STR_GDX_110'])repeat(a40,id);
 step(a40Steps.build,'paid workshop');deny('early_workshop_completion',a40Steps.complete);
 for(const month of [17,18,19])step({type:'advanceMonth',month,assumeContinuity:true},'calendar');
 step(a40Steps.complete,'completed workshop');
 const es=d.eventResearchSources||d.researchEventSources;
 const inspect=id=>{const q=d.researchRules[id],u=d.itemSupply[id];return {id,active:active(id),stock:stock(id),unmet:[...(q?.dependencies??[]),...(q?.requires??[])].filter(x=>!active(x)),need:q?.needItem,functions:q?.requiresBaseFunc,free:Object.entries(d.researchRules).filter(([k,v])=>v.getOneFree?.includes(id)||Object.values(v.getOneFreeProtected??{}).flat().includes(id)).map(([k,v])=>({id:k,active:active(k),stock:stock(k)})).filter(x=>x.active||x.stock).slice(0,8),events:es[id]?.flatMap(g=>g.scripts.map(sc=>({event:g.event,script:sc.script,kind:eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'}).kind}))).filter(x=>x.kind!=='blocked').slice(0,4),maps:u?.mapLoot?.sources?.flatMap(x=>(x.missionPaths??[]).map(m=>({terrain:x.terrain,block:x.block,count:x.count,placement:x.placement,deployment:m.deployment,script:m.script,positive:m.researchPositive,negative:m.researchNegative}))).slice(0,6)};};
 const goals=['STR_OCCULAR','STR_GDXCAR_ITEM','STR_GDXCAR_EX',a40,'STR_HUMANIST_ORIGINS','STR_GDX_102','STR_GDX_103','STR_GDX_105','STR_GDX_107','STR_GDX_108','STR_GDX_109','STR_GDX_110'];
 const frontier=['STR_GDX_064_PREQ','STR_GDX_066','STR_LOC_GDX_HOUSE_DONE','STR_BOOK_OF_SORCERY','STR_FOWLER_SWORD','STR_BLACK_SUN_CULT','STR_CIVILIZATION','STR_SLAVE_SKILLED_TRAINING','STR_EMANCIPATION','STR_GDX_106','STR_GDX_064','STR_LINGERIE','STR_CROWNING_UC'].map(inspect);
 const now=s.current(),record=s.exportRoute(),check=(id,pass)=>{assert(pass,id);checks.push({id,pass:true});};
 check('prior_prefix',JSON.stringify(record.steps.slice(0,379))===JSON.stringify(prior.steps));check('goals',goals.every(active)&&stock(a40)===1&&now.baseFunctions.has('WORKS')&&!now.pendingFree);check('no_missing_runtime',missing.size===0);
 console.log(JSON.stringify({schema:'XPZ_B_GDX_A40_FRONTIER_V1',start:{actions:379,research:407,month:16,funds:9050000,glamour:113},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,difficulty:now.difficulty,items:now.items,functions:[...now.baseFunctions],active:Object.fromEntries(goals.map(id=>[id,active(id)])),pending:now.pendingFree?.source??null},checks,attempts,a40Patch,frontier,record:process.argv.includes('--compact')?{...record,steps:record.steps.slice(379)}:record,recordPrefixLength:process.argv.includes('--compact')?379:0,routeSha256:sha(JSON.stringify(record)),missing:[...missing],actualGameCertified:false,productionChanged:false,scope:'Source-pinned one-time omitted loot reconciliation from earlier conditional duel; original recipe bundles, conditional wheel/coupon results, paid workshop. Existing user-authorized sufficient cash retained. Actual extraction, outcome timing, production capacity and economics not certified.'}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
