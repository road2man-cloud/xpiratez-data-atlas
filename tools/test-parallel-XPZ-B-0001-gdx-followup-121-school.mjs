// followup-121: source-bound extraction and school prerequisite research.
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
import {applyStudyRoomProposal,studySteps} from './XPZ-B-0001-study-room-proposal.mjs';
import {applySchoolExtractionProposal,schoolExtractionStep} from './XPZ-B-0001-school-extraction-proposal.mjs';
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
 const studyPatch=applyStudyRoomProposal(temp);
 const schoolPatch=applySchoolExtractionProposal(temp);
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










 const prior=JSON.parse(fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-followup-120-study-result.json'))).record;
 assert.equal(sha(JSON.stringify(prior)),'32e181b6f6a09a124be123cecab41242cefaf99f0626e919315d7ae385acb46e');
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
 assert.equal(s.actionCount(),857);assert.equal(s.current().researched.size,793);assert.equal(s.current().month,38);assert(!s.current().pendingFree);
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



 const beforeAssets=Object.fromEntries(['STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_GNOME','STR_NECROPLANE_PARTS','CIVILIAN_YOUNG_UBER'].map(id=>[id,stock(id)]));
 const civ=['STR_SCHOOLING_2_B','STR_ANALYTICS','STR_LUXURY_SPA','STR_INDUSTRIAL_PRINTER','STR_GOVT_HACKING','STR_MINING_SHIP_ADVANCE','STR_GLAMOUR_USE','STR_PIRATE_HAT','STR_CONTACT_GNOME_MUSEUM','STR_JUDICAL_EDUCATION','STR_SIMPLETON_TRAINING','STR_CAPTAINS_RANK_08'];
 const rawEventBytes=fs.readFileSync(path.join(rawRoot,'Piratez_Events.rul'));assert.equal(sha(rawEventBytes),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
 const eventRows=rawEventBytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m);
 const rawEvents=new Map(eventRows.filter(b=>b.startsWith('  - name: ')).map(b=>[b.split('\n')[0].slice(10),b]));
 const noFundEvent=id=>rawEvents.has(id)&&!/^    (funds|fundsRandom):/m.test(rawEvents.get(id));
 const protectedIds=new Set(Object.keys(beforeAssets));
 const unmet=id=>{const r=d.researchRules[id];return [...new Set([...(r?.requires??[]),...(r?.dependencies??[])])].filter(x=>!active(x));};
 const diagnostics={before:{functions:[...s.current().baseFunctions],score:s.current().score??null,items:Object.fromEntries(['STR_GLAMOUR','STR_CULTURAL_WEALTH','STR_GOVT_CORPSE','STR_BRIEFCASE','STR_BIG_BONE','STR_TORCH','STR_JAVELINS','STR_SCRAP_METAL'].map(id=>[id,stock(id)]))}};
 const goalList=[...civ,'STR_CAPTAINS_LOG_01','STR_PERSONAL_ATTENTION','STR_HUMAN_HOE','STR_PIMPCRAFT','STR_HUMAN_GOLDEN_BOY','STR_STOP_SIGN','STR_BANDIT_RUFFIAN','STR_BANDIT_TROUBLEMAKER','STR_BANDIT_HIGHWAYMAN','STR_BIG_BONE','STR_PERSONAL_ARMOR_STUDY','STR_HUMAN_CARAPACE_ARMOR','STR_SMOKEY_ARMOR','STR_TAC_ARMOR','STR_ONSEN','STR_BRIEFCASE','STR_STUDY_ROOM','STR_VIP_CLUB_FAC','STR_MINING_LASER','STR_RAIL_DRIVER','STR_VESSEL_EXCAVATOR_BLUEPRINT','STR_LEVITATOR','STR_GRAV_CORPSE','STR_EXAMINATION_ROOM','STR_GUILD_ENGINEER','STR_CHEMISTRY','STR_OGRE_RECRUITMENT','STR_FIREARMS_SUMMARY','STR_CLOCKWORK_GUN_PRODUCTION','STR_RIFLES_SUMMARY','STR_FLINTLOCKS_PRODUCTION','STR_POWER_SOURCE_TWEAKING','STR_QUANTUM_MECHANICS','STR_MUTANT_PHYSIOLOGY','STR_MAGNETOHARMONICS','STR_DIPLOMACY','STR_EXOSUITS','STR_JAPAN','STR_RUSSIA','STR_SPAIN','STR_ITALY','STR_CAPTAINS_RANK_06','STR_CAPTAINS_RANK_07','STR_CIVILIZATION','STR_EMANCIPATION','STR_GDX_066'];
 for(const id of goalList)wanted.add(id);
 function rollback(n,k){while(s.actionCount()>n)s.undo();attempts.length=k;}
 function exactAward(id,source,kind='repeatResearch'){
  if(active(id))return true;
  const n=s.actionCount(),k=attempts.length,r=d.researchRules[source];
  if(!r||protectedIds.has(r.neededItem??source)&&r.destroyItem)return false;
  if(!add({type:kind,id:source,...(kind==='repeatResearch'?{assumeAvailability:true}:{})},'source-bound exact civic award'))return false;
  const p=s.current().pendingFree,o=p&&pendingFreeOutcomes(p,s.current()).find(x=>x.id===id&&!s.current().disabled.has(x.id));
  if(o&&add({type:'freeResearch',source:p.source,research:id,assumeOutcome:o.conditional===true},'exact civic free award')&&active(id))return true;
  rollback(n,k);return false;
 }
 function settleUseful(preferred){
  const p=s.current().pendingFree;if(!p)return true;
  const opts=pendingFreeOutcomes(p,s.current()).filter(x=>!active(x.id)&&!s.current().disabled.has(x.id));
  const order=[preferred,...goalList,'STR_RAIDER_CLANS','STR_VESSEL_RAIDER','STR_AUTO_AXE'];
  const o=order.map(id=>opts.find(x=>x.id===id)).find(Boolean)||opts.find(x=>!x.id.startsWith('STR_PINUP'))||opts[0];
  return !!o&&add({type:'freeResearch',source:p.source,research:o.id,assumeOutcome:o.conditional===true},'settle actual permitted source award');
 }
 function civicEvent(id){
  for(const g of d.eventResearchSources?.[id]??[])for(const sc of g.scripts??[]){
   if(!noFundEvent(g.event))continue;
   const v=eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'});
   if(v.kind==='blocked'||sc.otherConditions?.minScore!=null&&(!Number.isFinite(s.current().score)||s.current().score<sc.otherConditions.minScore))continue;
   const n=s.actionCount(),k=attempts.length;
   if(!add({type:'eventResearch',event:g.event,script:sc.script,research:id,assumeOutcome:true},'original no-funds civic event'))continue;
   if(!settleUseful(id)||!active(id)){rollback(n,k);continue;}
   // Collect the complete deterministic item bundle once, where present.
   const receipt=s.itemRewards().find(x=>x.sourceIndex===n);
   if(receipt&&!add(receipt.step,'fresh civic event receipt')){rollback(n,k);continue;}
   return true;
  }return active(id);
 }
 function civicAcquire(id,count=1){
  if(stock(id)>=count)return true;const u=d.itemSupply[id];if(!u||protectedIds.has(id))return false;
  if(claim(id)&&stock(id)>=count)return true;
  if(u.buyCost>0&&(u.buyRequires??[]).every(active)&&add({type:'purchaseSpecimen',item:id,count:count-stock(id),assumeAvailability:true},'original civic input purchase')&&stock(id)>=count)return true;
  for(const q of mapSpecimenRoutes(d,id,1,s.current().month)){
   if(q.evidence.month!==s.current().month||!q.researchPositive.every(active)||q.researchNegative.some(active)||!q.itemPositive.every(x=>stock(x)>0))continue;
   if(add({type:'externalInputs',items:{[id]:1},functions:[],funds:0,assumption:true,reason:'Original indexed conditional mission recovery',mapLootEvidence:q.evidence},'indexed source recovery')&&stock(id)>=count)return true;
   break;
  }
  for(const g of u.eventGrants??[])for(const sc of g.scriptRoutes??[]){
   if(!noFundEvent(g.event))continue;
   const v=eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'});
   if(v.kind==='blocked'||sc.otherConditions?.minScore!=null&&!Number.isFinite(s.current().score))continue;
   const n=s.actionCount(),k=attempts.length;
   if(add({type:'eventItem',event:g.event,script:sc.script,assumeOutcome:true},'source-bound item event')&&claim(id,n)&&stock(id)>=count)return true;
   rollback(n,k);
  }
  for(const r of u.manufacture??[]){
   if(!(r.requires??[]).every(active)||!(r.requiresBaseFunc??[]).every(x=>s.current().baseFunctions.has(x)))continue;
   for(let i=0;i<count&&stock(id)<count;i++){
    if(!Object.entries(r.requiredItems??{}).every(([x,n])=>stock(x)>=n&&!protectedIds.has(x)))break;
    if(!add({type:'manufacture',item:id,recipe:r.id,count:1},'original civic input manufacture'))break;
   }if(stock(id)>=count)return true;
  }
  return stock(id)>=count;
 }
 const disk='STR_DATA_DISK_B';
 function diskAward(id){
  if(active(id))return true;if(!d.researchRules[disk]?.getOneFree?.includes(id))return false;
  const n=s.actionCount(),k=attempts.length;
  if(!stock(disk)&&(!add({type:'eventItem',event:brainerEvent,script:brainerEvent,assumeOutcome:true},'fresh brainer expedition')||!claim(disk,n))){rollback(n,k);return false;}
  if(exactAward(id,disk))return true;rollback(n,k);return false;
 }
 function sourceAward(id){
  for(const [src,r] of Object.entries(d.researchRules)){
   if(!active(src)||src===disk||(!r.getOneFree?.includes(id)&&!Object.entries(r.getOneFreeProtected??{}).some(([gate,ids])=>active(gate)&&ids.includes(id))))continue;
   if(r.needItem&&stock(r.neededItem??src)===0)continue;
   if(exactAward(id,src))return true;
  }return active(id);
 }
 function lab(id,preferred){
  if(active(id))return true;const q=d.researchRules[id];if(!q||s.current().disabled.has(id))return false;
  if((q.requiresBaseFunc??[]).some(x=>!s.current().baseFunctions.has(x)))return false;
  if(q.needItem&&protectedIds.has(q.neededItem??id)&&q.destroyItem)return false;
  if(q.needItem&&!stock(q.neededItem??id)&&!civicAcquire(q.neededItem??id))return false;
  const n=s.actionCount(),k=attempts.length;
  if(!add({type:'research',id},'civic lab research'))return false;
  if(settleUseful(preferred)&&active(id))return true;rollback(n,k);return false;
 }
 function civic(id,preferred){
  if(active(id))return true;if(!d.researchRules[id]||s.current().disabled.has(id))return false;
  if(sourceAward(id)||diskAward(id)||civicEvent(id))return true;
  return lab(id,preferred);
 }






 const extra=['STR_GOLDEN_CROSS','STR_GOLDEN_CUP','STR_CONTACT_ROMANICA','STR_PBA_CORPSE','STR_HUMAN_POWER_ARMOR','STR_PBA_TRAINING','STR_MINI_POWER_SOURCE','STR_GLADIUS','STR_MAGNETOHARMONICS','STR_LOOTBOX_SUPPLIES','STR_SIDEWINDER_MISSILES','STR_CRAFT_MISSILES_BASIC','STR_CRAFT_WEAPONS_SUMMARY','STR_WE_NEED_CRAFT_WEAPONS','STR_OLD_AIRCRAFT_REPAIRED','STR_LITTLE_BIRD','STR_RED_BARON_INTERCEPTOR','STR_HURICANE_INTERCEPTOR','STR_SPITFIRE_INTERCEPTOR','STR_UK','STR_AERODYNAMICS','STR_BUCKAROO_INTERCEPTOR','STR_HULL_REINFORCEMENT','STR_TIGERSHARK_INTERCEPTOR','STR_HELLERIUM_FLIGHT_BASICS','STR_PIRATE_AIRFORCE_PREQ','STR_PIRATE_AIRFORCE','STR_BASIC_INTERCEPTOR','STR_PISTOL_BM','STR_GERMANY','STR_CONTACT_CAR_THIEVES','STR_CONTACT_BLACKMARCH','STR_GUILD_PILOT','STR_GOVT_PILOT','STR_SMUGGLER_CAPTAIN','STR_SMUGGLER_ENGINEER','STR_RET_COMMANDO','STR_PILOT_PLUS','STR_BTX_DODGER','STR_WASTELANDER_BACKPACK','STR_VOLUNTEER_SOLDIER','STR_JOURNEY_NOTES','STR_DURATHREAD_BACKPACK','STR_HARPOON','STR_UNDERSEA_OPERATIONS','STR_DIVER_OUTFIT','STR_SWIMSUIT_PRODUCTION','STR_CHILLER_ARMOR','STR_EXOSUITS','STR_ACADEMY_MED_KNOWHOW','STR_MUTANT_PHYSIOLOGY','STR_INTERROGATION','STR_CONTACT_DEALERS','STR_BOUNTY_HUNTING_PRIZE_BANK_FAVORS','STR_CAPTAINS_LOG_02','STR_CAPTAINS_RANK_06','STR_CAPTAINS_RANK_07','STR_CAPTAINS_RANK_08','STR_SCHOOLING_2_B','STR_CIVILIZATION','STR_EMANCIPATION','STR_GDX_066'];
 goalList.push(...extra);for(const id of extra)wanted.add(id);
 const cave='STR_GOLD_MYSTERIOUS_CAVE_STORAGE',box='STR_LOOTBOX_SCAVENGING_EUROPE',supply='STR_LOOTBOX_SUPPLIES',route=d.eventResearchSources?.STR_LOOTBOX_SCAVENGING?.find(g=>g.event===cave);
 assert(route?.scripts?.length===3);
 const choice=rawEvents.get(cave).match(/randomItemList: \[([^\]]+)\]/)[1].split(', ');assert.equal(choice.filter(x=>x===box).length,3);assert.equal(choice.filter(x=>x===supply).length,7);
 assert(noFundEvent(cave)&&active('STR_LOOTBOX_SCAVENGING'));
 // At month38, each distinct recurring Gold script may execute once. Earlier receipts are not reused.
 let month=0;const used=new Set();for(const step of prior.steps){if(step.type==='advanceMonth')month=step.month;if(month===38&&step.event===cave)used.add(step.script);}
 function freshCave(id){
  if(stock(id)>0)return true;
  for(const sc of route.scripts){
   if(used.has(sc.script)||eventScriptVerdict({...sc,eventId:cave},eventTriggerState(s.current()),{mode:'current'}).kind==='blocked')continue;
   const n=s.actionCount(),k=attempts.length,old=stock(id);
   if(add({type:'eventItem',event:cave,script:sc.script,assumeOutcome:true},'new month38 original Gold cave occurrence')&&claim(id,n)&&stock(id)===old+1){used.add(sc.script);return true;}
   rollback(n,k);
  }return false;
 }
 diagnostics.cave={month:38,initialUsed:[...used],scripts:route.scripts.map(x=>x.script),poolSize:choice.length,weights:{europe:3,supplies:7}};
 if(!active('STR_GOLDEN_CROSS')||!active('STR_GOLDEN_CUP')){
  if(freshCave(box)&&add(schoolExtractionStep('romanica'),'original Orthodox treasure bundle'))for(const id of ['STR_GOLDEN_CROSS','STR_GOLDEN_CUP','STR_CONTACT_ROMANICA'])lab(id);
 }
 if(!active('STR_HUMAN_POWER_ARMOR')){
  if(!stock('STR_PBA_CORPSE')&&freshCave(box))add(schoolExtractionStep('pba'),'original PBA wreckage bundle');
  if(stock('STR_PBA_CORPSE'))lab('STR_PBA_CORPSE');
 }
 for(const id of ['STR_PBA_TRAINING','STR_MINI_POWER_SOURCE','STR_GLADIUS'])lab(id);
 if(!active('STR_SIDEWINDER_MISSILES')){
  if(freshCave(supply)&&lab(supply)&&stock(supply)>0&&add(schoolExtractionStep('missile'),'original supply box missile result'))lab('STR_SIDEWINDER_MISSILES');
 }
 for(const id of ['STR_CRAFT_MISSILES_BASIC','STR_CRAFT_WEAPONS_SUMMARY','STR_WE_NEED_CRAFT_WEAPONS','STR_UK','STR_SPITFIRE_INTERCEPTOR','STR_AERODYNAMICS','STR_BUCKAROO_INTERCEPTOR','STR_HULL_REINFORCEMENT','STR_TIGERSHARK_INTERCEPTOR'])civic(id);
 // Bounded existing source awards and direct available inputs. No purchased pilot or funding activities.
 for(const id of ['STR_GUILD_PILOT','STR_SMUGGLER_CAPTAIN','STR_SMUGGLER_ENGINEER','STR_RET_COMMANDO','STR_PILOT_PLUS','STR_GERMANY','STR_PISTOL_BM','STR_CONTACT_CAR_THIEVES','STR_CONTACT_BLACKMARCH','STR_BTX_DODGER','STR_HELLERIUM_FLIGHT_BASICS','STR_PIRATE_AIRFORCE_PREQ','STR_PIRATE_AIRFORCE','STR_BASIC_INTERCEPTOR','STR_POWER_SOURCE_TWEAKING','STR_HARPOON','STR_UNDERSEA_OPERATIONS','STR_DIVER_OUTFIT','STR_SWIMSUIT_PRODUCTION','STR_CHILLER_ARMOR','STR_WASTELANDER_BACKPACK','STR_DURATHREAD_BACKPACK','STR_EXOSUITS','STR_GLADIUS','STR_MAGNETOHARMONICS']) {
  if(active(id))continue;
  if(['STR_GUILD_PILOT','STR_SMUGGLER_CAPTAIN','STR_SMUGGLER_ENGINEER','STR_RET_COMMANDO'].includes(id)){sourceAward(id)||diskAward(id); /* all three Gold scripts already consumed this month */}
  else if(['STR_PISTOL_BM','STR_HARPOON','STR_WASTELANDER_BACKPACK'].includes(id))civic(id);
  else if(!unmet(id).length)civic(id);
 }
 for(const id of ['STR_CONTACT_ROMANICA','STR_SCHOOLING_2_B','STR_CIVILIZATION','STR_EMANCIPATION','STR_GDX_066'])if(!unmet(id).length)lab(id);
 const all=[...new Set([...targets,...goalList])];
 const now=s.current(),record=s.exportRoute();assert.deepEqual(record.steps.slice(0,857),prior.steps);assert(!now.pendingFree);const monthlyGold=record.steps.slice(857).filter(a=>['eventResearch','eventItem'].includes(a.type)&&/^STR_CAPTAIN_GOLD_EVENTS_[123]$/.test(a.script));assert.equal(new Set(monthlyGold.map(a=>a.script)).size,monthlyGold.length);assert.equal(now.funds,1260000);
 for(const [id,n] of Object.entries(beforeAssets))assert(stock(id)>=n,id);
 for(const id of all.filter(id=>!active(id))){
  const q=d.researchRules[id],u=d.itemSupply[q?.neededItem??id];
  sources[id]={unmet:unmet(id),functions:(q?.requiresBaseFunc??[]).filter(x=>!now.baseFunctions.has(x)),stock:stock(q?.neededItem??id),needItem:q?.needItem,free:Object.entries(d.researchRules).filter(([src,r])=>r.getOneFree?.includes(id)||Object.values(r.getOneFreeProtected??{}).some(a=>a.includes(id))).map(([src,r])=>({src,active:active(src),stock:stock(r.neededItem??src)})),buy:u&&{cost:u.buyCost,requires:u.buyRequires},events:d.eventResearchSources?.[id]?.map(g=>({event:g.event,scripts:g.scripts?.map(sc=>({script:sc.script,researchPositive:sc.researchPositive,researchNegative:sc.researchNegative,otherConditions:sc.otherConditions}))}))};
 }
 diagnostics.after={functions:[...now.baseFunctions],funds:now.funds,score:now.score??null,stock:Object.fromEntries([box,supply,'STR_GOLDEN_CROSS','STR_GOLDEN_CUP','STR_PBA_CORPSE','STR_SIDEWINDER_MISSILES','STR_WASTELANDER_BACKPACK','STR_GOVT_CORPSE','STR_CULTURAL_WEALTH'].map(id=>[id,stock(id)])),used:[...used]};
 const out={schema:'XPZ_B_FOLLOWUP_121_SCHOOL_EXTRACTION_V1',start:{actions:857,research:793,month:38,funds:1260000},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,pending:now.pendingFree?.source??null,protected:Object.fromEntries(Object.keys(beforeAssets).map(id=>[id,stock(id)]))},schoolPatch,diagnostics,attempts,blocked,sources,goals:Object.fromEntries(all.map(id=>[id,active(id)])),record,routeSha256:sha(JSON.stringify(record)),actualGameCertified:false,productionChanged:false,economyCertified:false};
 fs.writeFileSync(path.join(root,'XPZ-B-0001-gdx-followup-121-school-resolved-result.json'),JSON.stringify(out)+'\n',{flag:'wx'});
 console.log(JSON.stringify({end:out.end,attempts:attempts.map(x=>({a:x.a,added:x.added})),blocked:blocked.slice(-10),after:diagnostics.after,school:sources.STR_SCHOOLING_2_B,diplomacy:sources.STR_DIPLOMACY,exosuits:sources.STR_EXOSUITS,power:sources.STR_POWER_SOURCE_TWEAKING,routeSha256:out.routeSha256}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
