// followup-119: paid 2x2 industrial printer, completion gate, school frontier.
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
import {applyIndustrialSupplyProposal,industrialSupplySteps} from './XPZ-B-0001-industrial-supply-proposal.mjs';
import {applyEuropeanSalvageProposal,salvageStep} from './XPZ-B-0001-european-salvage-proposal.mjs';
import {projectBrainerSupply,brainerEvent,brainerBundle} from './XPZ-B-0001-brainer-supply-proposal.mjs';
import {applyHuntingSupplyProposal,huntingStep} from './XPZ-B-0001-hunting-supply-proposal.mjs';
import {applyRaiderFeeProposal,projectRaiderReceipt,raiderEvent,raiderScript,raiderFee} from './XPZ-B-0001-raider-fee-proposal.mjs';
import {applyBoneHuntProposal,boneHuntStep} from './XPZ-B-0001-museum-bone-proposal.mjs';
import {projectEnemySupply,enemyEvent,briefcaseStep,applyBriefcaseProposal} from './XPZ-B-0001-enemy-briefcase-proposal.mjs';
import {captureRoutes,civicCaptureStep,applyCivicCaptureProposal} from './XPZ-B-0001-civic-capture-proposal.mjs';
import {mansionRoutes,mansionCaptureStep,applyMansionCaptureProposal} from './XPZ-B-0001-guild-mansion-proposal.mjs';
import {applyMedicalBayProposal,medSteps} from './XPZ-B-0001-medical-bay-proposal.mjs';
import {applyZombieSupplyProposal,zombieStep,freshMedicStep} from './XPZ-B-0001-zombie-supply-proposal.mjs';
import {projectKnockKnockSupply,knockEvent,knockItem} from './XPZ-B-0001-knock-knock-supply-proposal.mjs';
import {applySmugglerSupplyProposal,smugglerStep} from './XPZ-B-0001-smuggler-supply-proposal.mjs';
import {applyPrinterFacilityProposal,printerSteps} from './XPZ-B-0001-printer-facility-proposal.mjs';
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
 const industrialPatch=applyIndustrialSupplyProposal(temp);
 const salvagePatch=applyEuropeanSalvageProposal(temp);
 const huntingPatch=applyHuntingSupplyProposal(temp);
 const raiderPatch=applyRaiderFeeProposal(temp);
 const bonePatch=applyBoneHuntProposal(temp);
 const briefcasePatch=applyBriefcaseProposal(temp);
 const civicCapturePatch=applyCivicCaptureProposal(temp);
 const mansionPatch=applyMansionCaptureProposal(temp);
 const medPatch=applyMedicalBayProposal(temp);
 const zombiePatch=applyZombieSupplyProposal(temp);
 const smugglerPatch=applySmugglerSupplyProposal(temp);
 const printerPatch=applyPrinterFacilityProposal(temp);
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










 const prior=JSON.parse(fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-followup-118-smuggler-resolved-result.json'))).record;
 assert.equal(sha(JSON.stringify(prior)),'29adf67fdf5fa936162f4facdf22f0932da11ceb9818e78e8ac594a01458c848');
 const brainerProjection=projectBrainerSupply(projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data));
 const enemyProjection=projectEnemySupply(projectRaiderReceipt(brainerProjection.data));
 const knockProjection=projectKnockKnockSupply(enemyProjection.data);
 const d=knockProjection.data;
 const large='STR_UFO_POWER_SOURCE';
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const raw=fs.readFileSync(path.join(rawRoot,'Piratez.rul'));assert.equal(sha(raw),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
 const rb=raw.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m).find(x=>x.startsWith('  - name: '+large+'\n')&&x.includes('points: 80'));
 assert(rb&&!/\n    needItem:/.test(rb));assert.match(fs.readFileSync('D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/Mod/RuleResearch.cpp','utf8'),/_needItem\(false\)/);
 d.researchRules[large]={...d.researchRules[large],needItem:false};
 const s=newForwardSession(d,{contextual:true});
 for(const step of prior.steps){const r=s.append(step);assert(r.ok,JSON.stringify({step,reason:r.reason}));}
 assert.equal(s.actionCount(),828);assert.equal(s.current().researched.size,777);assert.equal(s.current().month,21);assert(!s.current().pendingFree);
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id),stock=id=>s.current().items[id]??0;
 const attempts=[],blocked=[],sources={},targets=['STR_POLICE_SHIELD','STR_CHAINSAW_GOOD','STR_GAT_LASCANNON_PARTS','STR_GAUSS_CANNON_PARTS','STR_PLASMA_SPITTER_PARTS','STR_NECROPLANE_PARTS','STR_NECROPLANE_PARTS_RECYCLING','STR_VESSEL_RUSTFIGHTER3','STR_CONTACT_SHIP_JUNKYARD','STR_UFO_POWER_SOURCE_SMALL','STR_LIFTER','STR_CANNONS_ASSEMBLY_2','STR_POWER_TOOLS','STR_PLATE_MAIL','STR_INDUSTRIAL_TOOLS','STR_SLAVE_SKILLED_TRAINING','STR_CIVILIZATION','STR_EMANCIPATION','STR_GDX_066'];
 const wanted=new Set(targets);
 const add=(a,label)=>{const r=s.append(a);if(!r.ok){blocked.push({a,label,reason:r.reason});return false;}attempts.push({a,label,added:r.trace?.added??[]});return true;};
 function settle(preferred){
  const p=s.current().pendingFree;if(!p)return true;
  const opts=pendingFreeOutcomes(p,s.current());const o=opts.find(x=>x.id===preferred&&!active(x.id))||opts.find(x=>wanted.has(x.id)&&!active(x.id))||(opts.length===1&&!s.current().disabled.has(opts[0].id)?opts[0]:null);
  if(!o)return false;
  return add({type:'freeResearch',source:p.source,research:o.id,assumeOutcome:o.conditional===true},'source-bound free award');
 }
 function tx(a,label,preferred){
  if(!add(a,label))return false;
  if(settle(preferred))return true;
  s.undo();attempts.pop();blocked.push({a,label,reason:'unrelated pending free award; action rolled back'});return false;
 }
 function claim(item,index){
  const r=s.itemRewards(item).find(x=>(x.items[item]??0)>0&&(index===undefined||x.sourceIndex===index));
  return !!r&&add(r.step,'indexed reward receipt');
 }


 const all=[...new Set([...targets,'STR_INDUSTRIAL_PRINTER','STR_EXAMINATION_ROOM','STR_ART_PIECE','STR_SCHOOLING_2_B','STR_POWER_SOURCE_TWEAKING','STR_MUTANT_PHYSIOLOGY','STR_MAGNETOHARMONICS','STR_DIPLOMACY','STR_EXOSUITS','STR_CAPTAINS_RANK_08','STR_PRECISION_MANUFACTURING','STR_STUDY_ROOM','STR_CONTACT_DEALERS','STR_CONTACT_THEBAN','STR_CONTACT_ROMANICA','STR_PERSON_OF_CULTURE_TRAINING','STR_CAPTAINS_LOG_02','STR_CAPTAINS_RANK_06','STR_CAPTAINS_RANK_07','STR_ACADEMY_MED_KNOWHOW','STR_BASIC_INTERCEPTOR','STR_BTX_DODGER','STR_UFO_CONSTRUCTION','STR_GLADIUS','STR_PBA_TRAINING','STR_DURATHREAD_BACKPACK','STR_CHILLER_ARMOR','STR_PILOT_PLUS','STR_CONTACT_BLACKMARCH','STR_PISTOL_BM','STR_SIDEWINDER_MISSILES','STR_CRAFT_MISSILES_BASIC','STR_WASTELANDER_BACKPACK','STR_HUMAN_POWER_ARMOR','STR_MINI_POWER_SOURCE','STR_UNDERSEA_OPERATIONS','STR_DIVER_OUTFIT','STR_PIRATE_AIRFORCE','STR_TIGERSHARK_INTERCEPTOR','STR_PIRATE_AIRFORCE_PREQ','STR_UFO_CONSTRUCTION_PREQ'])];
 for(const id of all)wanted.add(id);
 const beforeAssets=Object.fromEntries(['STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_GNOME','STR_NECROPLANE_PARTS','CIVILIAN_YOUNG_UBER'].map(id=>[id,stock(id)]));
 const stockIds=['STR_EXAMINATION_ROOM','STR_LOOTBOX_SMUGGLER','STR_ART_PIECE','STR_ELECTRONIC_PIECES','STR_ALIEN_ALLOYS','STR_GOVT_CORPSE','STR_CULTURAL_WEALTH'];
 const snapshot=()=>({month:s.current().month,funds:s.current().funds,functions:[...s.current().baseFunctions],facilities:[...s.current().facilities],stock:Object.fromEntries(stockIds.map(id=>[id,stock(id)])),score:s.current().score??null});
 const diagnostics={before:snapshot()};
 assert(active('STR_INDUSTRIAL_PRINTER')&&stock('STR_EXAMINATION_ROOM')===2&&!s.current().baseFunctions.has('PRINT'));
 assert(add(printerSteps.build,'paid original 2x2 printer construction'),JSON.stringify({blocked,facilities:[...s.current().facilities]}));
 assert.equal(s.current().funds,3761000);assert.equal(stock('STR_EXAMINATION_ROOM'),0);assert(!s.current().baseFunctions.has('PRINT'));
 diagnostics.afterBuild=snapshot();
 for(let m=22;m<=24;m++)assert(add({type:'advanceMonth',month:m,assumeContinuity:true},'construction calendar boundary'));
 assert(!s.current().baseFunctions.has('PRINT'));
 assert(add(printerSteps.complete,'complete paid industrial printer after 35-day minimum'));
 assert(s.current().baseFunctions.has('PRINT')&&s.current().facilities.has('STR_INDUSTRIAL_PRINTER'));assert.equal(s.current().funds,3761000);
 diagnostics.afterCompletion=snapshot();
 // Continue directly useful diplomacy research with one remaining smuggler box, only if the art topic lacks actual stock.
 if(!active('STR_ART_PIECE')){
  if(!stock('STR_ART_PIECE')&&stock('STR_LOOTBOX_SMUGGLER')>0)add(printerSteps.art,'original fresh smuggler art extraction');
  if(stock('STR_ART_PIECE'))tx({type:'research',id:'STR_ART_PIECE'},'diplomacy art prerequisite','STR_ART_PIECE');
 }
 // Resolve only genuinely available new prerequisite research; no new funding, no guessed score or inventory.
 const unmetDeps=id=>{const q=d.researchRules[id];return [...new Set([...(q?.requires??[]),...(q?.dependencies??[])])].filter(x=>!active(x));};
 function direct(id){
  if(active(id))return true;const q=d.researchRules[id];if(!q||s.current().disabled.has(id)||unmetDeps(id).length||(q.requiresBaseFunc??[]).some(x=>!s.current().baseFunctions.has(x)))return false;
  if(q.needItem&&stock(q.neededItem??id)===0)return false;
  const n=s.actionCount(),k=attempts.length;
  if(tx({type:'research',id},'available school prerequisite',id)&&active(id))return true;
  while(s.actionCount()>n)s.undo();attempts.length=k;return false;
 }
 for(const id of ['STR_PILOT_PLUS','STR_SIDEWINDER_MISSILES','STR_CRAFT_MISSILES_BASIC','STR_PIRATE_AIRFORCE_PREQ','STR_TIGERSHARK_INTERCEPTOR','STR_PIRATE_AIRFORCE','STR_BASIC_INTERCEPTOR','STR_PISTOL_BM','STR_CONTACT_BLACKMARCH','STR_BTX_DODGER','STR_POWER_SOURCE_TWEAKING','STR_HUMAN_POWER_ARMOR','STR_MINI_POWER_SOURCE','STR_GLADIUS','STR_UFO_CONSTRUCTION_PREQ','STR_UFO_CONSTRUCTION','STR_MAGNETOHARMONICS','STR_WASTELANDER_BACKPACK','STR_DURATHREAD_BACKPACK','STR_PBA_TRAINING','STR_UNDERSEA_OPERATIONS','STR_DIVER_OUTFIT','STR_CHILLER_ARMOR','STR_EXOSUITS','STR_CONTACT_THEBAN','STR_CONTACT_ROMANICA','STR_PERSON_OF_CULTURE_TRAINING','STR_CAPTAINS_LOG_02','STR_DIPLOMACY','STR_MUTANT_PHYSIOLOGY','STR_SCHOOLING_2_B','STR_CIVILIZATION','STR_EMANCIPATION','STR_GDX_066'])direct(id);
 const now=s.current(),record=s.exportRoute();assert.deepEqual(record.steps.slice(0,828),prior.steps);assert(!now.pendingFree);
 for(const [id,n] of Object.entries(beforeAssets))assert(stock(id)>=n,id);
 assert.equal(now.funds,3761000-1000*attempts.filter(x=>x.a.type==='settleSmugglerArt').length);
 for(const id of all.filter(id=>!active(id))){
  const q=d.researchRules[id],u=d.itemSupply[q?.neededItem??id];
  sources[id]={unmet:unmetDeps(id),functions:(q?.requiresBaseFunc??[]).filter(x=>!now.baseFunctions.has(x)),stock:stock(q?.neededItem??id),needItem:q?.needItem,free:Object.entries(d.researchRules).filter(([src,r])=>r.getOneFree?.includes(id)).map(([src,r])=>({src,active:active(src),stock:stock(r.neededItem??src)})),buy:u&&{cost:u.buyCost,requires:u.buyRequires},events:d.eventResearchSources?.[id]?.map(g=>({event:g.event,scripts:g.scripts?.map(sc=>({script:sc.script,researchPositive:sc.researchPositive,researchNegative:sc.researchNegative,otherConditions:sc.otherConditions}))}))};
 }
 diagnostics.after=snapshot();
 const out={schema:'XPZ_B_FOLLOWUP_119_PRINTER_FACILITY_V1',start:{actions:828,research:777,month:21,funds:7011000},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,pending:now.pendingFree?.source??null,protected:Object.fromEntries(Object.keys(beforeAssets).map(id=>[id,stock(id)]))},printerPatch,diagnostics,attempts,blocked,sources,goals:Object.fromEntries(all.map(id=>[id,active(id)])),record,routeSha256:sha(JSON.stringify(record)),actualGameCertified:false,productionChanged:false};
 fs.writeFileSync(path.join(root,'XPZ-B-0001-gdx-followup-119-printer-result.json'),JSON.stringify(out)+'\n',{flag:'wx'});
 console.log(JSON.stringify({end:out.end,attempts,blocked,after:diagnostics.after,school:sources.STR_SCHOOLING_2_B,civilization:sources.STR_CIVILIZATION,routeSha256:out.routeSha256}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
