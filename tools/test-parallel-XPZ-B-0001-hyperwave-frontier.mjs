// followup-82: inspect missing gates of hyperwave mysticism, extend only admissible source-bound actions.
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
 const imp=p=>import(pathToFileURL(path.join(temp,p)).href);
 const {prepareForwardData,newForwardSession}=await imp('public/research-v2/forward/forward-core.js');
 const {bindOriginSources}=await imp('public/research-v2/forward/registered-routes.js');
 const {loadRuntime}=await imp('public/db-runtime.js');
 const read=p=>JSON.parse(fs.readFileSync(path.join(temp,p)));
 const index='public/data/soldiers-modern-index.json',cat=read('public/data/soldier-source-catalog.json'),routes=read('public/research-v2/forward/registered-routes.json'),missing=new Set();
 globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(p.endsWith('.gz'))return new Response(null,{status:404});if(!/^public\/[a-zA-Z0-9_./-]+$/.test(p)||p.includes('..'))throw Error('unexpected runtime fetch '+p);try{return new Response(fs.existsSync(path.join(temp,p))?fs.readFileSync(path.join(temp,p)):get(p));}catch(e){missing.add(p);return new Response(null,{status:404});}};
 const bound=await bindOriginSources(prepareForwardData(read(index),cat),cat,routes);
 const data={...prepareForwardData(await loadRuntime(index),cat),originRows:bound.originRows};
 const {pendingFreeOutcomes,eventScriptVerdict,eventTriggerState}=await imp('public/soldiers/modern/event-chronology.js');
 const {mapSpecimenRoutes}=await imp('public/soldiers/modern/specimen-supply.js');
 const b=fs.readFileSync(path.join(root,'XPZ-B-0001-cloak-coproduct-result.json'));
 assert.equal(sha(b),'0fd0e0f96123874071d6b4a6e33067aafc4dd92261c2bc0286aa6b1965d2104e');
 const prior=JSON.parse(b).record;assert.equal(sha(JSON.stringify(prior)),'356793e2507843ae0f2fc23c0b23e0edd3cb3264efc8d709fae31deb7c444378');
 const d=projectEarlyTrophy(data).data,s=newForwardSession(d,{contextual:true});
 for(const a of prior.steps){const r=s.append(a);assert(r.ok,r.reason);}
 const w=s.current(),active=id=>s.current().researched.has(id)&&!s.current().disabled.has(id);
 const rootId='STR_HYPERWAVE_MYSTICISM',goalIds=[rootId,'STR_HYPERWAVES','STR_SHADOW_CHASING_DEP','STR_SOULSENSE','STR_ANUS','STR_SECTOWEED','STR_UK','STR_ENGINEER_PLUS_PREQ','STR_LARGE_RADAR_SYSTEM','STR_SHADOW_CHASING','STR_DARK_STAR','STR_SHADOWTECH','STR_LOKNAR_RECRUITMENT','STR_LOKNAR_ORIGINS','STR_EMBRACE_THE_POWER','STR_PSI_LAB','STR_MUTANT_ABILITIES','STR_PEASANT_MILITIA','STR_GDX_001','STR_GDX_002'];
 const describe=id=>{const r=d.researchRules[id];return {id,active:active(id),cost:r?.cost,requires:r?.requires,dependencies:r?.dependencies,unlocks:r?.unlocks,needItem:r?.needItem,baseFunctions:r?.requiresBaseFunc,stock:w.items[id]??0,unlocked:w.unlocked?.has?.(id)??null,unlockedKeys:Object.keys(w).filter(k=>/unlock/i.test(k)),eventSources:((d.eventResearchSources||d.researchEventSources)?.[id]??[]).map(e=>({event:e.event,scripts:e.scripts.map(z=>({script:z.script,verdict:eventScriptVerdict({...z,eventId:e.event},eventTriggerState(s.current()),{mode:'current'})}))})).filter(x=>x.scripts.some(z=>z.verdict.kind!=='blocked')).slice(0,4),mapRoutes:mapSpecimenRoutes(d,id,1,s.current().month).filter(x=>x.researchPositive.every(active)&&!x.researchNegative.some(active)).slice(0,3),freeSources:Object.entries(d.researchRules).filter(([k,q])=>q.getOneFree?.includes(id)&&active(k)).map(([k])=>k).slice(0,10)};};
 console.log(JSON.stringify({schema:'XPZ_B_HYPERWAVE_FRONTIER_V1',actions:s.actionCount(),month:w.month,difficulty:w.difficulty,active:[...w.researched],funds:w.funds,score:w.score??null,items:w.items,targets:goalIds.map(describe),missing:[...missing]}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
