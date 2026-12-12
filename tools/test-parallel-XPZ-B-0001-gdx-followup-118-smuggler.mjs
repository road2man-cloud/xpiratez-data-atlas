// followup-118: direct examination room extraction chain, preserving A40.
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










 const prior=JSON.parse(fs.readFileSync(path.join(root,'XPZ-B-0001-gdx-followup-117-knock-knock-result.json'))).record;
 assert.equal(sha(JSON.stringify(prior)),'c859b2990c7cee11efd08e0d3a4b6e3cd0b6b52896bd26289811733e4f694d07');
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
 assert.equal(s.actionCount(),816);assert.equal(s.current().researched.size,774);assert.equal(s.current().month,21);assert(!s.current().pendingFree);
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

 const box='STR_LOOTBOX_SCAVENGING_EUROPE',smug='STR_LOOTBOX_SMUGGLER',room='STR_EXAMINATION_ROOM',printer='STR_INDUSTRIAL_PRINTER',cave='STR_GOLD_MYSTERIOUS_CAVE_STORAGE';
 const all=[...new Set([...targets,box,smug,room,printer,'STR_PRECISION_MANUFACTURING','STR_SCHOOLING_2_B','STR_CAPTAINS_RANK_08','STR_CIVILIZATION','STR_EMANCIPATION','STR_GDX_066'])];for(const id of all)wanted.add(id);
 const beforeAssets=Object.fromEntries(['STR_DOCTOR_X_A40','STR_FOWLER_SWORD','STR_GNOME','STR_NECROPLANE_PARTS','CIVILIAN_YOUNG_UBER'].map(id=>[id,stock(id)]));
 const eventBytes=fs.readFileSync(path.join(rawRoot,'Piratez_Events.rul'));assert.equal(sha(eventBytes),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
 const ev=eventBytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m);
 const e=ev.find(b=>b.startsWith('  - name: '+cave+'\n'));assert(e.includes('researchList: [STR_LOOTBOX_SCAVENGING]'));assert(!/^    (funds|fundsRandom):/m.test(e));const choices=e.match(/randomItemList: \[([^\]]+)\]/)[1].split(', ');assert.equal(choices.filter(x=>x===box).length,3);
 const route=d.eventResearchSources?.STR_LOOTBOX_SCAVENGING?.find(g=>g.event===cave);assert(route?.scripts?.length,'settled cave event research scripts missing');
 const diagnostics={before:{stock:Object.fromEntries([box,smug,room,'STR_ELECTRONIC_PIECES','STR_ALIEN_ALLOYS'].map(id=>[id,stock(id)])),active:Object.fromEntries(['STR_CAPTAIN_GOLD','STR_LOOTBOX_SCAVENGING',smug,room,printer].map(id=>[id,active(id)])),functions:[...s.current().baseFunctions]},caveChoices:choices.length,caveEuropeanWeight:3,caveRoutes:route?.scripts};
 const rollback=(n,k)=>{while(s.actionCount()>n)s.undo();attempts.length=k;};
 function freshBox(){
  const priorScripts=new Set(s.exportRoute().steps.filter(x=>['eventItem','eventResearch'].includes(x.type)&&x.event===cave).map(x=>x.script));
  for(const sc of route.scripts){
   if(priorScripts.has(sc.script))continue;
   const verdict=eventScriptVerdict({...sc,eventId:cave},eventTriggerState(s.current()),{mode:'current'});
   if(verdict.kind==='blocked')continue;
   const n=s.actionCount(),k=attempts.length,old=stock(box);
   if(add({type:'eventItem',event:cave,script:sc.script,assumeOutcome:true},'fresh Captain Gold cave')&&claim(box,n)&&stock(box)===old+1)return true;
   rollback(n,k);
  }
  // A separate current, indexed scavenging occurrence, no funding.
  for(const g of d.itemSupply[box]?.eventGrants??[])for(const sc of g.scriptRoutes??[]){
   if(g.event===cave||!ev.some(b=>b.startsWith('  - name: '+g.event+'\n')&&!/^    (funds|fundsRandom):/m.test(b)))continue;
   if(eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(s.current()),{mode:'current'}).kind==='blocked')continue;
   const n=s.actionCount(),k=attempts.length,old=stock(box);
   if(add({type:'eventItem',event:g.event,script:sc.script,assumeOutcome:true},'fresh original scavenging event')&&claim(box,n)&&stock(box)===old+1)return true;
   rollback(n,k);
  }
  return false;
 }
 function open(recipe){const n=1+s.exportRoute().steps.filter(x=>x.type==='openSmugglerSupply'&&x.recipe===recipe).length;return add(smugglerStep(recipe,n),'source-pinned extraction');}
 // One European box is three smuggler boxes. One specimen for research, one for examination-room research, and two retained for future printer construction.
 for(let i=0;i<2;i++){
  if(stock(room)>=2&&active(room)&&active(printer))break;
  if(stock(smug)===0){if(stock(box)===0&&!freshBox())break;if(!open(box))break;}
  if(!active(smug)){if(!tx({type:'research',id:smug},'smuggler box research',smug))break;}
  while(stock(smug)>0&&stock(room)<(active(room)?2:3)){
   if(!open('STR_LOOTBOX_SMUGGLER_EX'))break;
   if(!active(room)&&stock(room)>0)tx({type:'research',id:room},'physical examination room research',room);
   if(active(room)&&!active(printer))tx({type:'research',id:printer},'industrial printer research',printer);
  }
 }
 const now=s.current(),record=s.exportRoute();assert.deepEqual(record.steps.slice(0,816),prior.steps);assert(!now.pendingFree);
 for(const [id,n] of Object.entries(beforeAssets))assert(stock(id)>=n,id);
 assert.equal(now.funds,7014000-1000*attempts.filter(x=>x.a.type==='openSmugglerSupply'&&x.a.recipe==='STR_LOOTBOX_SMUGGLER_EX').length);
 for(const id of all.filter(id=>!active(id))){const q=d.researchRules[id];sources[id]={unmet:[...new Set([...(q?.requires??[]),...(q?.dependencies??[])])].filter(x=>!active(x)),functions:(q?.requiresBaseFunc??[]).filter(x=>!now.baseFunctions.has(x)),stock:stock(q?.neededItem??id),needItem:q?.needItem};}
 diagnostics.after={stock:Object.fromEntries([box,smug,room,'STR_ELECTRONIC_PIECES','STR_ALIEN_ALLOYS'].map(id=>[id,stock(id)])),functions:[...now.baseFunctions],score:now.score??null};
 const out={schema:'XPZ_B_FOLLOWUP_118_SMUGGLER_SUPPLY_V1',start:{actions:816,research:774,month:21,funds:7014000},end:{actions:s.actionCount(),research:now.researched.size,month:now.month,funds:now.funds,pending:now.pendingFree?.source??null,protected:Object.fromEntries(Object.keys(beforeAssets).map(id=>[id,stock(id)]))},smugglerPatch,diagnostics,attempts,blocked,sources,goals:Object.fromEntries(all.map(id=>[id,active(id)])),record,routeSha256:sha(JSON.stringify(record)),actualGameCertified:false,productionChanged:false};
 fs.writeFileSync(path.join(root,'XPZ-B-0001-gdx-followup-118-smuggler-resolved-result.json'),JSON.stringify(out)+'\n',{flag:'wx'});
 console.log(JSON.stringify({end:out.end,room:active(room),printer:active(printer),attempts:attempts.map(x=>x.a),blocked:blocked.slice(-8),before:diagnostics.before,after:diagnostics.after,routeSha256:out.routeSha256}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
