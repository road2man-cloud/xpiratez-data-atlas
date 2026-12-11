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









 const prior=JSON.parse(fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-emancipation-settled-frontier-result.json'))).record;
 assert.equal(sha(JSON.stringify(prior)),'8d76fc6e96144fd04057f9f3724861ca89f684a363506216c63f0002e1ccbe9a');
 const d=projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data),s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 for(const step of prior.steps){const r=s.append(step);assert(r.ok,JSON.stringify({step,reason:r.reason}));}
 assert.equal(s.actionCount(),579);assert.equal(s.current().researched.size,590);assert.equal(s.current().month,19);assert(!s.current().pendingFree);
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
 const large='STR_UFO_POWER_SOURCE';
 const rawLarge=rawResearch(large);assert(rawLarge&&!/\n    needItem:/.test(rawLarge.body));
 const nativePath='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/Mod/RuleResearch.cpp';
 const native=fs.readFileSync(nativePath,'utf8');assert.match(native,/_needItem\(false\)/);
 const originalNeed=d.researchRules[large].needItem;
 d.researchRules[large]={...d.researchRules[large],needItem:false};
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

 const priority=['STR_POLICE_SHIELD','STR_CHAINSAW_GOOD','STR_GAT_LASCANNON_PARTS','STR_GAUSS_CANNON_PARTS','STR_PLASMA_SPITTER_PARTS','STR_NECROPLANE_PARTS_RECYCLING','STR_VESSEL_RUSTFIGHTER3','STR_CONTACT_SHIP_JUNKYARD','STR_UFO_POWER_SOURCE_SMALL',large];
 // Only actual previously recorded acquisition actions are candidates; no stock or completed research transfer.
 const candidates=[];
 for(const file of fs.readdirSync(root).filter(f=>/^XPZ-B-0001-.*result\.json$/.test(f))){
  const j=JSON.parse(fs.readFileSync(path.join(root,file)));for(const step of [...(j.record?.steps??[]),...(j.suffix??[])]){
   if(!['research','repeatResearch','freeResearch','advanceMonth'].includes(step.type)&&priority.some(id=>JSON.stringify(step).includes(id)))candidates.push({file,step});
  }
 }
 const seen=new Set();for(const {file,step} of candidates){const key=JSON.stringify(step);if(seen.has(key)||halt)continue;seen.add(key);
  // Receipts with old source indices cannot be transplanted.
  if(step.sourceIndex!==undefined||step.receiptKey!==undefined)continue;
  add(step,'historical acquisition candidate '+file);if(s.current().pendingFree)settle();
 }
 for(const id of [large,...priority,...focus,...civilization,'STR_EMANCIPATION','STR_GDX_066']){if(!halt)solve(id);}
 const now=s.current(),record=s.exportRoute();
 assert.deepEqual(record.steps.slice(0,579),prior.steps);for(const id of ['STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_GNOME'])assert.equal(stock(id),1);
 const out={schema:'XPZ_B_FOLLOWUP_105_SUPPLY_V1',start:{actions:579,research:590,month:19},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,pending:now.pendingFree?.source??null},nativeDefault:{id:large,originalNeed,needItem:false,raw:rawLarge.body,nativeSha:sha(native)},candidates,attempts,blocked,halt,goals:Object.fromEntries([...priority,...focus,...civilization,'STR_EMANCIPATION','STR_GDX_066'].map(id=>[id,active(id)])),record,routeSha256:sha(JSON.stringify(record)),actualGameCertified:false,productionChanged:false};
 fs.writeFileSync(path.join(root,'XPZ-B-0001-gdx-followup-105-supply-result.json'),JSON.stringify(out)+'\n',{flag:'wx'});console.log(JSON.stringify({end:out.end,goals:out.goals,candidates:candidates.length,attempts,blocked,halt}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
