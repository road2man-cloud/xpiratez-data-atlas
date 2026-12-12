// followup-88: native-pinned repeat event awards and electronics source frontier.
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

 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-electronics-repeat-result.json'));
 assert.equal(sha(b),'2ff5938c38eb39d59e5fd616640ec3499015d9f0e9940af8c4c8353e9a10a0a6');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'5102ab6d92588f20e0aba559a742a2f61ab42c3376a54051dbf2b710b5783465');
 const d=projectGoldAnomalyRewards(projectEarlyTrophy(data).data).data,s=newForwardSession(d,{contextual:true});
 const active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 const append=a=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));return r;};
 for(const a of prior.steps)append(a);
 const w=s.current();assert.equal(s.actionCount(),110);assert.equal(w.researched.size,173);assert.equal(w.month,7);assert.equal(w.funds,325000);assert.equal(w.items.STR_GLAMOUR,30);assert.equal(w.difficulty,1);assert(!w.pendingFree);
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const raw=Object.fromEntries(Object.entries(workshopPatch.rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h);return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 const ids=['STR_PRIZE_NEKOMIMI_001','STR_ACADEMY_CORPSE','STR_GNOME','STR_GNOME_RECRUITMENT','STR_DATA_DISK_B','STR_SISTER_VICTIM_RECRUITMENT_BRAINER'];
 const frontier=ids.map(id=>({id,active:active(id),stock:w.items[id]??0,rule:{...d.researchRules[id],getOneFree:undefined,getOneFreeProtected:undefined},supply:{eventGrants:d.itemSupply?.[id]?.eventGrants?.map(g=>({event:g.event,grants:g.grants,scripts:g.scriptIds,ready:g.scriptRoutes?.map(sc=>({script:sc.script,positive:sc.researchPositive,negative:sc.researchNegative,kind:eventScriptVerdict({...sc,eventId:g.event},eventTriggerState(w),{mode:'current'}).kind}))})),manufacture:d.itemSupply?.[id]?.manufacture,randomManufacture:d.itemSupply?.[id]?.randomManufacture},routes:mapSpecimenRoutes(d,id,1,w.month).slice(0,3),freeSources:Object.entries(d.researchRules).filter(([k,q])=>q.getOneFree?.includes(id)).map(([k])=>({id:k,active:active(k)}))}));
 const excerpts={};for(const [f,t] of Object.entries(raw)){for(const id of ['STR_PRIZE_NEKOMIMI_001','STR_CATGIRL_FROM_LAPUTA_EVENT','STR_CATGIRL_FROM_LAPUTA','STR_BLACKMARCH_GNOME_EVENT_2']){const lines=t.split('\n');excerpts[f+':'+id]=lines.flatMap((l,i)=>l.includes(id)?[{line:i+1,text:lines.slice(Math.max(0,i-4),i+12).join('\n')}]:[]).slice(0,12);}}
 const R=raw['Piratez.rul'],E=raw['Piratez_Events.rul'];
 const block=(t,tag,id)=>{const k='\n  - '+tag+': '+id+'\n',i=t.indexOf(k);assert(i>=0,id);return t.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0];};
 const event='STR_DUMBLAZY_AT_SEANS_RABID_FANS',script='STR_CAPTAIN_DUMBLAZY_EVENTS_1',gnome='STR_GNOME',disk='STR_DATA_DISK_B',corpse='STR_ACADEMY_CORPSE',recipe='STR_GNOME_RECRUITMENT_SCI';
 const rawEvent=block(E,'name',event),rawScript=block(E,'type',script),rawRecipe=block(R,'name',recipe);
 const attempts=[],tryStep=a=>{const r=s.append(a);attempts.push({a,ok:r.ok,reason:r.reason??null});return r.ok;};
 const idx=s.actionCount();
 if(tryStep({type:'eventItem',event,script,assumeOutcome:true})){
 const receipt=s.itemRewards(gnome).find(x=>x.source===event&&x.sourceIndex===idx&&x.items[gnome]>0);
 if(receipt&&tryStep(receipt.step)&&tryStep({type:'research',id:gnome})){
 const p=s.current().pendingFree;if(p){const o=pendingFreeOutcomes(p,s.current())[0];if(o)tryStep({type:'freeResearch',source:p.source,research:o.id,assumeOutcome:o.conditional===true});}
 if(!s.current().pendingFree&&tryStep({type:'manufacture',item:disk,recipe,count:1})){
 if(tryStep({type:'research',id:disk})){const p=s.current().pendingFree;const o=p&&pendingFreeOutcomes(p,s.current()).find(x=>x.id===corpse);if(o)tryStep({type:'freeResearch',source:p.source,research:corpse,assumeOutcome:true});}
 }
 }
 }
 assert(active(corpse));assert.equal(s.current().funds,320000);assert.equal(s.current().items[disk],2);assert.equal(s.current().items[gnome],0);
 const lab=id=>{if(active(id))return; if(!tryStep({type:'research',id}))return; const p=s.current().pendingFree;if(p){const o=pendingFreeOutcomes(p,s.current())[0];if(o)tryStep({type:'freeResearch',source:p.source,research:o.id,assumeOutcome:o.conditional===true});}};
 for(const id of ['STR_BASIC_ELECTRONICS','STR_LARGE_RADAR_SYSTEM','STR_HYPERWAVES','STR_HIDEOUT_DETECTOR','STR_CONTACT_CAR_THIEVES','STR_GOLDHAWK_PROCUREMENT','STR_SHADOWTECH','STR_SHADOW_CHASING','STR_SHADOW_CHASING_DEP','STR_HYPERWAVE_MYSTICISM'])lab(id);
 const record=s.exportRoute(); const targets=['STR_BASIC_ELECTRONICS','STR_HYPERWAVES','STR_SHADOW_CHASING_DEP','STR_HYPERWAVE_MYSTICISM'].map(id=>({id,active:active(id),unmet:d.researchRules[id]?.dependencies?.filter(x=>!active(x))}));
 console.log(JSON.stringify({rawEvent,rawScript,rawRecipe,attempts,targets,record,routeSha256:sha(JSON.stringify(record)),end:{actions:s.actionCount(),research:s.current().researched.size,funds:s.current().funds,gnome:s.current().items[gnome],disk:s.current().items[disk],corpse:active(corpse),soldiers:s.current().soldiers},missing:[...missing]}));
 if(false) console.log(JSON.stringify({actions:s.actionCount(),research:w.researched.size,month:w.month,funds:w.funds,glamour:w.items.STR_GLAMOUR,worldKeys:Object.keys(w),frontier,excerpts,missing:[...missing]}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
