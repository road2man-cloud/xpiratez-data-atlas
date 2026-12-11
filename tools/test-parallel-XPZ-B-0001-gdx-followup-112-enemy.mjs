// followup-112: fresh enemy encounters and briefcase supply.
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










 const prior=JSON.parse(fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-followup-111-civic-result.json'))).record;
 assert.equal(sha(JSON.stringify(prior)),'68fd2747d2286377a6c927ef5b62efd5ab825bf54e1d6c8eb919b2da2ed6bab7');
 const brainerProjection=projectBrainerSupply(projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data));
 const enemyProjection=projectEnemySupply(projectRaiderReceipt(brainerProjection.data));
 const d=enemyProjection.data;
 const large='STR_UFO_POWER_SOURCE';
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const raw=fs.readFileSync(path.join(rawRoot,'Piratez.rul'));assert.equal(sha(raw),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
 const rb=raw.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m).find(x=>x.startsWith('  - name: '+large+'\n')&&x.includes('points: 80'));
 assert(rb&&!/\n    needItem:/.test(rb));assert.match(fs.readFileSync('D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/Mod/RuleResearch.cpp','utf8'),/_needItem\(false\)/);
 d.researchRules[large]={...d.researchRules[large],needItem:false};
 const s=newForwardSession(d,{contextual:true});
 for(const step of prior.steps){const r=s.append(step);assert(r.ok,JSON.stringify({step,reason:r.reason}));}
 assert.equal(s.actionCount(),690);assert.equal(s.current().researched.size,669);assert.equal(s.current().month,19);assert(!s.current().pendingFree);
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
 function acquire(item){
  if(stock(item)>0)return true;
  const u=d.itemSupply[item];if(!u)return false;
  if(claim(item))return true;
  if(u.buyCost>0&&(u.buyRequires??[]).every(active)&&add({type:'purchaseSpecimen',item,count:1,assumeAvailability:true},'indexed purchase'))return true;
  for(const q of mapSpecimenRoutes(d,item,1,s.current().month)){
   if(q.evidence.month!==s.current().month||!q.researchPositive.every(active)||q.researchNegative.some(active)||!q.itemPositive.every(x=>stock(x)>0))continue;
   if(add({type:'externalInputs',items:{[item]:1},functions:[],funds:0,assumption:true,reason:'Original indexed conditional mission recovery',mapLootEvidence:q.evidence},'indexed map recovery'))return true;
  }
  for(const g of u.eventGrants??[])for(const sc of g.scriptRoutes??[]){
   const verdict=eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'});if(verdict.kind==='blocked')continue;
   const n=s.actionCount();if(!add({type:'eventItem',event:g.event,script:sc.script,assumeOutcome:true},'indexed item event'))continue;
   if(claim(item,n)&&stock(item)>0)return true;
   s.undo();attempts.pop();blocked.push({item,event:g.event,reason:'No eligible fresh receipt; event rolled back'});
  }
  for(const r of u.manufacture??[]){
   if(!(r.requires??[]).every(active)||!(r.requiresBaseFunc??[]).every(x=>s.current().baseFunctions.has(x))||!Object.entries(r.requiredItems??{}).every(([id,n])=>stock(id)>=n&&(id!=='STR_GNOME'||stock(id)>n)))continue;
   if(add({type:'manufacture',item,recipe:r.id,count:1},'indexed manufacture')&&stock(item)>0)return true;
  }
  return stock(item)>0;
 }
 function free(id){
  for(const [src,r] of Object.entries(d.researchRules)){
   if(!active(src)||!r.getOneFree?.includes(id))continue;
   const item=r.neededItem??src;
   if(r.needItem&&stock(item)===0&&src==='STR_DATA_DISK_B')acquire(item);
   if(r.needItem&&stock(item)===0)continue;
   if(tx({type:'repeatResearch',id:src,assumeAvailability:true},'eligible source repeat',id)&&active(id))return true;
  }
  return active(id);
 }
 function eventResearch(id){
  for(const g of d.eventResearchSources?.[id]??[])for(const sc of g.scripts??[]){
   const verdict=eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'});if(verdict.kind==='blocked')continue;
   if(tx({type:'eventResearch',event:g.event,script:sc.script,research:id,assumeOutcome:true},'indexed event research',id)&&active(id))return true;
  }
  return active(id);
 }
 function direct(id){
  if(active(id)||!d.researchRules[id]||s.current().disabled.has(id))return active(id);
  const q=d.researchRules[id];if(q.needItem&&stock(q.neededItem??id)===0)acquire(q.neededItem??id);
  if((q.requiresBaseFunc??[]).every(x=>s.current().baseFunctions.has(x))&&(!q.needItem||stock(q.neededItem??id)>0))tx({type:'research',id},'current-state lab research',id);
  if(!active(id))eventResearch(id);
  if(!active(id))free(id);
  return active(id);
 }





 const beforeAssets=Object.fromEntries(['STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_GNOME','STR_NECROPLANE_PARTS'].map(id=>[id,stock(id)]));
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

 const extra=['STR_BLACKMAIL','STR_OGRE_KONVIKT','STR_OGRE_WORKERS','STR_OGRE_RECRUITMENT_PREQ','CIVILIAN_MUT_5','STR_BANDIT_BOSS','STR_HEATVISION','STR_MONSTER_EYE','STR_HUMAN_POWER_ARMOR','STR_ALCHEMY','STR_SHROOM_RED','STR_LASER_WEAPONS','STR_HEAVY_WEAPONS_SUMMARY','STR_HYDRA_LASER','STR_TOXIGUN','STR_ACIDIC_AMMO','STR_HEAVY_FLAMER','STR_FLINTLOCK_BALLS_WP','STR_LONGBOW_QUIVER_TARNIAN','STR_LONGBOW_QUIVER_ACID','STR_LASER_DISASSEMBLY','STR_ACADEMY_SCIENTIST','STR_GRAV_CORPSE','STR_CULTURAL_WEALTH','STR_GOVT_AGENT','STR_RAIDER_BUZZARD'];
 goalList.push(...extra);for(const id of extra)wanted.add(id);
 diagnostics.enemyRoutes=enemyProjection.evidence.routes.map(r=>({script:r.script,gates:Object.fromEntries(r.researchPositive.map(id=>[id,active(id)])),verdict:eventScriptVerdict({...r,eventId:enemyEvent},eventTriggerState(s.current()),{mode:'current'})}));
 function enemyCapture(id){
  if(stock(id)>0)return true;
  for(const r of enemyProjection.evidence.routes){
   if(!r.researchPositive.every(active))continue;
   const n=s.actionCount(),k=attempts.length;
   if(add({type:'eventItem',event:enemyEvent,script:r.script,assumeOutcome:true},'original recurring enemy encounter')&&claim(id,n)&&stock(id)>0)return true;
   rollback(n,k);
  }
  return false;
 }
 function capturedResearch(id,award){
  if(active(id))return true;
  if(!enemyCapture(id))return civic(id,award);
  return lab(id,award);
 }
 function eventAward(source,award){
  if(active(award))return true;
  for(const g of d.eventResearchSources?.[source]??[])for(const sc of g.scripts??[]){
   if(!noFundEvent(g.event)||eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'}).kind==='blocked')continue;
   if(sc.otherConditions?.minScore!=null&&!Number.isFinite(s.current().score))continue;
   const n=s.actionCount(),k=attempts.length;
   if(add({type:'eventResearch',event:g.event,script:sc.script,research:source,assumeOutcome:true},'fresh eligible direct research event')){
    const p=s.current().pendingFree,o=p&&pendingFreeOutcomes(p,s.current()).find(x=>x.id===award&&!s.current().disabled.has(x.id));
    if(o&&add({type:'freeResearch',source:p.source,research:award,assumeOutcome:o.conditional===true},'exact original free award')&&active(award)){
     const receipt=s.itemRewards().find(x=>x.sourceIndex===n);if(!receipt||add(receipt.step,'fresh fixed event receipt'))return true;
    }
   }rollback(n,k);
  }return false;
 }
 // First resolve three shared bandit studies, then ogre and guild routes.
 for(const id of ['STR_BANDIT_RUFFIAN','STR_BANDIT_TROUBLEMAKER','STR_BANDIT_HIGHWAYMAN'])capturedResearch(id);
 if(!active('STR_OGRE_RECRUITMENT_PREQ')){
  civic('CIVILIAN_MUT_5');
  if(!active('STR_OGRE_RECRUITMENT_PREQ'))capturedResearch('STR_OGRE_KONVIKT','STR_OGRE_WORKERS');
  civic('STR_OGRE_WORKERS');
  if(!active('STR_OGRE_RECRUITMENT_PREQ'))civic('STR_BANDIT_BOSS');
 }
 for(const id of ['STR_OGRE_RECRUITMENT','STR_JUDICAL_EDUCATION','STR_SIMPLETON_TRAINING'])civic(id);
 capturedResearch('STR_GUILD_ENGINEER','STR_RAIL_DRIVER');
 if(!active('STR_RAIL_DRIVER')&&enemyCapture('STR_GUILD_ENGINEER'))exactAward('STR_RAIL_DRIVER','STR_GUILD_ENGINEER');
 civic('STR_RAIL_DRIVER');
 if(!active('STR_BRIEFCASE')){
  if(!eventAward('STR_GOVT_AGENT','STR_BRIEFCASE')){
   civic('STR_BLACKMAIL');
   if(!stock('STR_BRIEFCASE')&&active('STR_BLACKMAIL'))add(briefcaseStep,'raw-pinned game briefcase recipe');
   lab('STR_BRIEFCASE');
  }
 }
 civic('STR_GOVT_HACKING');
 // Collect source-backed spawned goods from completed research, not a grant.
 for(const id of ['STR_CULTURAL_WEALTH','STR_CODE_GOVT_PERSONAL']){const r=s.itemRewards(id).find(x=>x.sourceType==='research'&&['STR_NO_CIVILIAN_TRAFFIC','STR_GOVT_HACKING'].includes(x.source));if(r)add(r.step,'original completed research reward receipt');}
 for(const id of ['STR_MONSTER_EYE','STR_HUMAN_POWER_ARMOR','STR_HEATVISION','STR_SMOKEY_ARMOR','STR_PERSONAL_ARMOR_STUDY','STR_TAC_ARMOR','STR_PIRATE_HAT','STR_SHROOM_RED','STR_ALCHEMY','STR_STUDY_ROOM','STR_ANALYTICS'])civic(id);
 if(!active('STR_GRAV_CORPSE')){
  if(!eventAward('STR_RAIDER_BUZZARD','STR_GRAV_CORPSE')){capturedResearch('STR_RAIDER_BUZZARD','STR_GRAV_CORPSE');civic('STR_GRAV_CORPSE');}
 }
 for(const id of ['STR_LEVITATOR','STR_HYDRA_LASER','STR_LASER_DISASSEMBLY','STR_LASER_WEAPONS','STR_HEAVY_WEAPONS_SUMMARY','STR_MINING_LASER','STR_MINING_SHIP_ADVANCE','STR_TOXIGUN','STR_ACIDIC_AMMO','STR_HEAVY_FLAMER','STR_FLINTLOCK_BALLS_WP','STR_LONGBOW_QUIVER_TARNIAN','STR_LONGBOW_QUIVER_ACID','STR_CHEMISTRY','STR_EXAMINATION_ROOM','STR_INDUSTRIAL_PRINTER'])civic(id);
 if(!active('STR_EXAMINATION_ROOM'))eventAward('STR_ACADEMY_SCIENTIST','STR_EXAMINATION_ROOM');
 for(const id of ['STR_INDUSTRIAL_PRINTER','STR_CIVILIZATION','STR_EMANCIPATION','STR_GDX_066'])lab(id);
 const all=[...new Set([...targets,...goalList])],now=s.current(),record=s.exportRoute();
 assert.deepEqual(record.steps.slice(0,690),prior.steps);assert(!now.pendingFree);
 for(const [id,n] of Object.entries(beforeAssets))assert(stock(id)>=n);
 for(const id of all.filter(id=>!active(id))){
  const q=d.researchRules[id],u=d.itemSupply[q?.neededItem??id];
  sources[id]={unmet:unmet(id),functions:(q?.requiresBaseFunc??[]).filter(x=>!now.baseFunctions.has(x)),stock:stock(q?.neededItem??id),needItem:q?.needItem,
   free:Object.entries(d.researchRules).filter(([src,r])=>r.getOneFree?.includes(id)||Object.values(r.getOneFreeProtected??{}).some(ids=>ids.includes(id))).map(([src,r])=>({src,active:active(src),stock:stock(r.neededItem??src)})).slice(0,30),
   unlockers:Object.entries(d.researchRules).filter(([src,r])=>r.unlocks?.includes(id)).map(([src])=>({src,active:active(src)})).slice(0,30),
   events:d.eventResearchSources?.[id]?.map(g=>({event:g.event,scripts:g.scripts?.map(sc=>({script:sc.script,researchPositive:sc.researchPositive,researchNegative:sc.researchNegative,firstMonth:sc.firstMonth,lastMonth:sc.lastMonth,otherConditions:sc.otherConditions}))})),
   supply:u&&{buyCost:u.buyCost,buyRequires:u.buyRequires,events:u.eventGrants?.map(g=>({event:g.event,scriptRoutes:g.scriptRoutes})),mapSources:u.mapLoot?.sources?.length??0,manufacture:u.manufacture}};
 }
 diagnostics.after={functions:[...now.baseFunctions],score:now.score??null,items:Object.fromEntries(['STR_GLAMOUR','STR_CULTURAL_WEALTH','STR_GOVT_CORPSE','STR_BRIEFCASE','STR_BIG_BONE','STR_TORCH','STR_JAVELINS','STR_SCRAP_METAL'].map(id=>[id,stock(id)]))};
 const out={schema:'XPZ_B_FOLLOWUP_112_ENEMY_SUPPLY_V1',start:{actions:690,research:669,month:19,funds:7819000},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,pending:now.pendingFree?.source??null,protected:Object.fromEntries(Object.keys(beforeAssets).map(id=>[id,stock(id)]))},enemyProjection:enemyProjection.evidence,briefcasePatch,diagnostics,attempts,blocked,sources,goals:Object.fromEntries(all.map(id=>[id,active(id)])),record,routeSha256:sha(JSON.stringify(record)),actualGameCertified:false,productionChanged:false};
 fs.writeFileSync(path.join(root,'XPZ-B-0001-gdx-followup-112-enemy-result.json'),JSON.stringify(out)+'\n',{flag:'wx'});
 console.log(JSON.stringify({end:out.end,completed:attempts.flatMap(x=>x.added),attempts:attempts.length,blocked:blocked.slice(-20),remainingCiv:sources.STR_CIVILIZATION?.unmet,diagnostics,routeSha256:out.routeSha256}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
