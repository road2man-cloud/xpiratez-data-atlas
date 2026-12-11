// followup-104: settle the mandatory prior award and extend the industrial frontier.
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









 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-residence-compact-frontier-result.json'));assert.equal(sha(b),'6b64c4e1e831fbfb752c4ef1b687e4bf16ea0f84c2571868c298d86d56063df8');
 const prior102=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior102)),'8c9cc6f04a37b4c87516b2ca82d7d229dbc4536f9c810ce44a0734d797947b91');
 const b103=fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-emancipation-compact-frontier-result.json'));assert.equal(sha(b103),'3b1ebb4b577ad4f23462a85ec62823af3e4620fe18e426ac6062a1f98883f213');
 const j103=JSON.parse(b103);assert.equal(j103.suffix.length,74);
 const prior=Object.fromEntries(Object.keys(prior102).map(k=>[k,k==='steps'?[...prior102.steps,...j103.suffix]:j103.recordHeader[k]]));
 assert.equal(sha(JSON.stringify(prior)),'0427274fe7425acd8ec32f8e2a80ba91e7cf90df238593a7b671d4d81fc86eb7');
 const d=projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data),s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
 const w=s.current();assert.equal(s.actionCount(),559);assert.equal(w.researched.size,555);assert.equal(w.month,19);assert.equal(w.funds,8150000);assert.equal(w.difficulty,1);assert.equal(w.pendingFree?.source,'STR_TAKE_ME_TO_YOUR_DEALER');assert(active('STR_GDX_064'));assert.equal(stock('STR_DOCTOR_X_A40'),1);assert.equal(stock('STR_FOWLER_SWORD'),1);assert.equal(stock('STR_GNOME'),1);
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const fspec=['Piratez.rul','Piratez_Factions.rul','Piratez_Events.rul','Piratez_Planet.rul','Piratez_Armors.rul'];const raw=Object.fromEntries(fspec.map(f=>{const b=fs.readFileSync(path.join(rawRoot,f));assert(d.meta.source.rules.some(x=>x.file===f&&x.sha256===sha(b)),f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const entries=t=>[...t.matchAll(/^  - (?:type|name|id): (\w+)(?:[^\n]*)\n([\s\S]*?)(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm)].map(m=>({id:m[1],body:m[0]}));
 const rows=Object.entries(raw).flatMap(([f,t])=>entries(t).map(x=>({...x,f})));














 const gnome='STR_GNOME',industrial='STR_INDUSTRIAL_TOOLS',skilled='STR_SLAVE_SKILLED_TRAINING',civil='STR_CIVILIZATION';
 const focus=['STR_POWER_TOOLS','STR_PLATE_MAIL','STR_UFO_POWER_SOURCE','STR_UFO_POWER_SOURCE_SMALL','STR_CANNONS_ASSEMBLY_2','STR_LIFTER',industrial,skilled];
 const civilization=['STR_SCHOOLING_2_B','STR_ANALYTICS','STR_LUXURY_SPA','STR_INDUSTRIAL_PRINTER','STR_GOVT_HACKING','STR_MINING_SHIP_ADVANCE','STR_GLAMOUR_USE','STR_PIRATEY_LINGERIE','STR_GLADIATOR_TRAINING','STR_PIRATE_HAT','STR_CONTACT_GNOME_MUSEUM','STR_JUDICAL_EDUCATION','STR_SIMPLETON_TRAINING','STR_CAPTAINS_RANK_08',civil];
 const attempts=[],blocked=[],checks=[],wanted=new Set(),busy=new Set();let halt=null;const mandatoryAwards=[];
 const prereqs=q=>[...new Set([...(q?.dependencies??[]),...(q?.requires??[])])];
 const closure=(id)=>{if(active(id)||wanted.has(id)||!d.researchRules[id]||/^STR_GDX_/.test(id))return;wanted.add(id);for(const x of prereqs(d.researchRules[id]))closure(x);};
 for(const id of [...focus,...civilization])closure(id);
 const add=(a,label)=>{const r=s.append(a);if(!r.ok){blocked.push({a,label,reason:r.reason});return false;}attempts.push({a,label,ok:true});return true;};
 const rawResearch=id=>rows.find(x=>x.id===id&&x.f==='Piratez.rul'&&x.body.startsWith('  - name:')&&!/category:/.test(x.body));
 const soleDirect=(source,id)=>{
   const a=rawResearch(source),b=rawResearch(id);if(!a||!b||/^STR_GDX_/.test(id)||/\n    disables:/.test(b.body))return false;
   const m=a.body.match(/\n    getOneFree:\s*\n((?:      - [^\n]+\n?)+)/);
   if(!m)return false;const ids=[...m[1].matchAll(/      - (\w+)/g)].map(x=>x[1]);return ids.length===1&&ids[0]===id;
 };
 const settle=(preferred)=>{const p=s.current().pendingFree;if(!p)return true;const opts=pendingFreeOutcomes(p,s.current());const eligible=opts.filter(x=>!active(x.id)&&!s.current().disabled.has(x.id)&&!/^STR_GDX_/.test(x.id));let o=eligible.find(x=>x.id===preferred)||eligible.find(x=>wanted.has(x.id));if(!o&&opts.length===1&&eligible.length===1&&soleDirect(p.source,eligible[0].id)){o=eligible[0];mandatoryAwards.push({source:p.source,id:o.id,raw:rawResearch(p.source).body});}if(!o){halt={reason:'No permitted free outcome; no unrelated branch selected',source:p.source,options:opts.map(x=>x.id)};return false;}if(!add({type:'freeResearch',source:p.source,research:o.id,assumeOutcome:o.conditional===true},'source-indexed free research')){halt={reason:'Free research rejected',source:p.source,id:o.id};return false;}return true;};
 const dealer='STR_TAKE_ME_TO_YOUR_DEALER',mut='CIVILIAN_MUT_3';
 assert(soleDirect(dealer,mut),'raw sole mandatory award missing');
 assert.equal(pendingFreeOutcomes(s.current().pendingFree,s.current()).length,1);
 assert(settle(mut),'mandatory award rejected');assert(!s.current().pendingFree);assert(active(mut));
 const canGnome=id=>active(gnome)&&stock(gnome)>0&&d.researchRules[gnome]?.getOneFree?.includes(id);
 const solve=id=>{
   if(active(id))return true;if(halt||busy.has(id)||s.current().disabled.has(id)||/^STR_GDX_/.test(id))return false;
   const q=d.researchRules[id];if(!q)return false;
   busy.add(id);
   try{
     for(const p of prereqs(q))if(!active(p))solve(p);
     if(halt||active(id))return active(id);
     if(!halt&&q.needItem&&stock(q.neededItem??id)===0){
       const item=q.neededItem??id,u=d.itemSupply[item];
       if(u?.buyCost>0&&(u.buyRequires??[]).every(active)&&s.current().funds>=u.buyCost)add({type:'purchaseSpecimen',item,count:1,assumeAvailability:true},'indexed purchase; availability assumed');
     }
     if(prereqs(q).every(active)&&(q.requiresBaseFunc??[]).every(x=>s.current().baseFunctions.has(x))&&(!q.needItem||stock(q.neededItem??id)>0)){
       if(add({type:'research',id},'eligible prerequisite research'))settle(id);
     }
     if(!halt&&!active(id)&&canGnome(id)){
       if(add({type:'repeatResearch',id:gnome,assumeAvailability:true},'retained gnome original free award'))settle(id);
     }
     return active(id);
   }finally{busy.delete(id);}
 };
 for(const targets of [focus,civilization])for(let pass=0;pass<3&&!halt;pass++){const n=s.actionCount();for(const id of targets){if(halt)break;solve(id);}if(s.actionCount()===n)break;}
 const es=d.eventResearchSources||d.researchEventSources||{};
 const inspect=id=>{const q=d.researchRules[id],u=d.itemSupply[id];return {id,active:active(id),stock:stock(q?.neededItem??id),unmet:prereqs(q).filter(x=>!active(x)),need:q?.needItem,functions:q?.requiresBaseFunc,free:Object.entries(d.researchRules).filter(([k,v])=>v.getOneFree?.includes(id)).map(([k,v])=>({id:k,active:active(k),stock:stock(k)})).filter(x=>x.active||x.stock).slice(0,8),events:(es[id]??[]).flatMap(g=>g.scripts.map(sc=>({event:g.event,script:sc.script,kind:eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'}).kind}))).filter(x=>x.kind!=='blocked').slice(0,4),supply:u&&{buyCost:u.buyCost,buyRequires:u.buyRequires,manufacture:u.manufacture,researchGrants:u.researchGrants},raw:rows.filter(x=>x.id===id&&x.f==='Piratez.rul'&&x.body.startsWith('  - name:')).map(x=>x.body.slice(0,1600))};};
 const now=s.current(),record=s.exportRoute();
 const check=(id,pass)=>{assert(pass,id);checks.push({id,pass:true});};
 check('prior_prefix',JSON.stringify(record.steps.slice(0,559))===JSON.stringify(prior.steps));check('protected_assets',active('STR_GDX_064')&&stock('STR_DOCTOR_X_A40')===1&&stock('STR_FOWLER_SWORD')===1&&stock(gnome)===1);check('all_appended_accepted',record.steps.length===559+attempts.length&&attempts.every(x=>x.ok));check('runtime',missing.size===0);
 const unresolved=[...new Set([...focus,...civilization,...wanted])].filter(id=>!active(id));
 const frontier=[...new Set([...focus,...civilization,'STR_EMANCIPATION','STR_GDX_066',...unresolved])].map(id=>{const x=inspect(id);return {...x,supply:x.supply&&{buyCost:x.supply.buyCost,buyRequires:x.supply.buyRequires,manufacture:x.supply.manufacture?.slice(0,3)},raw:x.raw?.slice(0,1)};});
 const out={schema:'XPZ_B_GDX_EMANCIPATION_SETTLED_FRONTIER_V1',start:{actions:559,research:555,month:19,funds:8150000},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,items:now.items,functions:[...now.baseFunctions],pending:now.pendingFree?.source??null},goals:Object.fromEntries([...focus,...civilization].map(id=>[id,active(id)])),checks,attempts,blocked,halt,mandatoryAwards,frontier,record,routeSha256:sha(JSON.stringify(record)),missing:[...missing],actualGameCertified:false,productionChanged:false,next:unresolved,scope:'Exact 559-action prefix; mandatory original sole dealer award settled; accepted lab/repeat/free research and indexed purchases only. Actual availability and timing uncertified. No arbitrary item grants.'};
 const resultPath=path.join(root,'XPZ-B-0001-gdx-emancipation-settled-frontier-result.json');
 fs.writeFileSync(resultPath,JSON.stringify(out)+'\n',{flag:'wx'});
 console.log(JSON.stringify({resultPath,end:{actions:out.end.actions,research:out.end.research,month:out.end.month,funds:out.end.funds,pending:out.end.pending},goals:out.goals,checks,halt,mandatoryAwards:mandatoryAwards.map(({source,id})=>({source,id})),routeSha256:out.routeSha256,blockedCount:blocked.length,next:unresolved.slice(0,20)}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
