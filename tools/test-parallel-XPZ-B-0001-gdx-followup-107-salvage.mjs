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
import {applyIndustrialSupplyProposal,industrialSupplySteps} from './XPZ-B-0001-industrial-supply-proposal.mjs';
import {applyEuropeanSalvageProposal,salvageStep} from './XPZ-B-0001-european-salvage-proposal.mjs';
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










 const prior=JSON.parse(fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-followup-106-source-supply-result.json'))).record;
 assert.equal(sha(JSON.stringify(prior)),'e8d34f8a68a38488cf72bcce49f839dc66b775a7d4e82f6b0824d47a1bffa8b8');
 const d=projectAlliancePrizeRecipes(projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data);
 const large='STR_UFO_POWER_SOURCE';
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const raw=fs.readFileSync(path.join(rawRoot,'Piratez.rul'));assert.equal(sha(raw),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
 const rb=raw.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m).find(x=>x.startsWith('  - name: '+large+'\n')&&x.includes('points: 80'));
 assert(rb&&!/\n    needItem:/.test(rb));assert.match(fs.readFileSync('D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/Mod/RuleResearch.cpp','utf8'),/_needItem\(false\)/);
 d.researchRules[large]={...d.researchRules[large],needItem:false};
 const s=newForwardSession(d,{contextual:true});
 for(const step of prior.steps){const r=s.append(step);assert(r.ok,JSON.stringify({step,reason:r.reason}));}
 assert.equal(s.actionCount(),584);assert.equal(s.current().researched.size,593);assert.equal(s.current().month,19);assert(!s.current().pendingFree);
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

 // Target only new supply chains. No historical event receipts or inventory copied.
 const parts='STR_NECROPLANE_PARTS',box='STR_LOOTBOX_SCAVENGING_EUROPE',extraction='STR_LOOTBOX_SCAVENGING',disk='STR_DATA_DISK_B';
 const cave='STR_GOLD_MYSTERIOUS_CAVE_STORAGE',goldScript='STR_CAPTAIN_GOLD_EVENTS_1',scavenge='STR_SCAVENGING_OPERATIONS',brainers='STR_INTREPID_BRAINERS';
 const eventBytes=fs.readFileSync(path.join(rawRoot,'Piratez_Events.rul'));assert.equal(sha(eventBytes),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
 const ev=eventBytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m);
 const one=(tag,id)=>{const q=ev.filter(x=>x.startsWith('  - '+tag+': '+id+'\n'));assert.equal(q.length,1,id);return q[0];};
 assert.match(one('name',cave),/researchList: \[STR_LOOTBOX_SCAVENGING\]/);
 assert(one('name',cave).includes('STR_LOOTBOX_SCAVENGING_EUROPE'));assert(one('name',scavenge).includes(box));
 assert.match(one('type',goldScript),/STR_GOLD_MYSTERIOUS_CAVE_STORAGE: 100/);
 assert.match(one('type',goldScript),/STR_CAPTAIN_GOLD: true/);
 assert.match(one('type',brainers),/STR_SISTER_VICTIM_RECRUITMENT_BRAINER: true/);
 assert.match(one('name',brainers),/everyItemList: \[STR_DATA_DISK_B, STR_OLD_BOOKS, STR_AMPHORE, STR_AMPHORE, STR_AMPHORE, STR_COINS, STR_COINS, STR_COINS\]/);
 const diagnostics={before:Object.fromEntries(['STR_CAPTAIN_GOLD','STR_CONTACT_SCAVENGERS','STR_PEASANT_REVOLUTION',extraction,'STR_SISTER_VICTIM_RECRUITMENT_BRAINER','STR_CONTACT_SHIP_JUNKYARD','STR_CONTACT_TIGER_TRANSPORT','STR_INSPECT_MACHINERY'].map(id=>[id,active(id)])),supply:{box:d.itemSupply[box]?.eventGrants,disk:d.itemSupply[disk]?.eventGrants},caveResearch:d.eventResearchSources?.[extraction]};
 const beforeAssets=Object.fromEntries(['STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_GNOME'].map(id=>[id,stock(id)]));
 if(!active(extraction))eventResearch(extraction);
 if(!stock(box)){
   if(!claim(box))acquire(box);
   if(!stock(box)&&active('STR_CAPTAIN_GOLD')&&!active(extraction)){
     const i=s.actionCount();if(tx({type:'eventResearch',event:cave,script:goldScript,research:extraction,assumeOutcome:true},'cave extraction research',extraction))claim(box,i);
   }
 }
 if(!active(extraction)&&active('STR_CONTACT_SCAVENGERS')&&active('STR_TREASURE_HUNTING'))direct(extraction);
 if(!active(parts)&&stock(parts)===0&&stock(box)>0&&active(extraction))add(salvageStep,'source-pinned fixed and random extraction outputs');
 for(const id of [parts,'STR_NECROPLANE_PARTS_RECYCLING','STR_CONTACT_SHIP_JUNKYARD','STR_UFO_POWER_SOURCE_SMALL','STR_LIFTER'])direct(id);
 // Complete actual fixed event receipts and consume each disk with a permitted free award.
 const diskAwards=['STR_GAT_LASCANNON_PARTS','STR_GAUSS_CANNON_PARTS','STR_CANNON_PARTS','STR_MED_CANNON_PARTS'];
 for(const id of diskAwards){
   if(active(id))continue;
   if(!d.researchRules[disk]?.getOneFree?.includes(id))continue;
   if(stock(disk)===0){
     if(!claim(disk)){
       const i=s.actionCount();
       if(add({type:'eventItem',event:brainers,script:brainers,assumeOutcome:true},'original brainer expedition event')){
         if(!claim(disk,i)){s.undo();attempts.pop();blocked.push({id,reason:'brainer event not backed by fresh receipt'});}
       }
     }
   }
   if(stock(disk)===0)acquire(disk);
   if(stock(disk)>0){
     const n=s.actionCount();
     if(add({type:'repeatResearch',id:disk,assumeAvailability:true},'consume actual disk for target award')){
       const o=pendingFreeOutcomes(s.current().pendingFree,s.current()).find(x=>x.id===id);
       if(!o||!add({type:'freeResearch',source:disk,research:id,assumeOutcome:o.conditional===true},'exact disk award')){
         while(s.actionCount()>n){s.undo();attempts.pop();}
         blocked.push({id,reason:'exact free award unavailable; research rolled back'});
       }
     }
   }
 }
 for(const id of ['STR_PLASMA_SPITTER_PARTS','STR_RPC_PARTS','STR_SONIC_OSCILLATOR_PARTS','STR_CANNONS_ASSEMBLY','STR_CANNONS_ASSEMBLY_2','STR_INDUSTRIAL_TOOLS','STR_SLAVE_SKILLED_TRAINING','STR_CIVILIZATION','STR_EMANCIPATION','STR_GDX_066'])direct(id);
 const now=s.current(),record=s.exportRoute();assert.deepEqual(record.steps.slice(0,584),prior.steps);assert(!now.pendingFree);
 for(const [id,n] of Object.entries(beforeAssets))assert(stock(id)>=n);
 for(const id of [...new Set([...targets,...diskAwards,extraction])].filter(id=>!active(id))){const q=d.researchRules[id];sources[id]={unmet:[...new Set([...(q?.requires??[]),...(q?.dependencies??[])])].filter(x=>!active(x)),stock:stock(q?.neededItem??id),needItem:q?.needItem};}
 const out={schema:'XPZ_B_FOLLOWUP_107_EUROPEAN_SALVAGE_V1',start:{actions:584,research:593,month:19,funds:8150000},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,pending:now.pendingFree?.source??null,protected:Object.fromEntries(Object.keys(beforeAssets).map(id=>[id,stock(id)])),stocks:Object.fromEntries([parts,box,disk,'STR_SCRAP_METAL','STR_UFO_POWER_SOURCE_SMALL'].map(id=>[id,stock(id)]))},salvagePatch,attempts,blocked,diagnostics,sources,goals:Object.fromEntries([...new Set([...targets,...diskAwards,extraction])].map(id=>[id,active(id)])),record,routeSha256:sha(JSON.stringify(record)),actualGameCertified:false,productionChanged:false};
 fs.writeFileSync(path.join(root,'XPZ-B-0001-gdx-followup-107-salvage-result.json'),JSON.stringify(out)+'\n',{flag:'wx'});
 console.log(JSON.stringify({end:out.end,goals:out.goals,attempts,blocked:blocked.slice(0,30),diagnostics:{before:diagnostics.before,boxEventCount:diagnostics.supply.box?.length??0,diskEventCount:diagnostics.supply.disk?.length??0,caveSources:diagnostics.caveResearch?.length??0},routeSha256:out.routeSha256}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
