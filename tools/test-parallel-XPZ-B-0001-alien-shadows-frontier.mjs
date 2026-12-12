// followup-80: dual-purpose capture source frontier from saved 25-action route.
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
 const {mapSpecimenRoutes}=await imp('public/soldiers/modern/specimen-supply.js');
 const {pendingFreeOutcomes,eventScriptVerdict,eventTriggerState}=await imp('public/soldiers/modern/event-chronology.js');
 const savedBytes=fs.readFileSync(path.join(root,'XPZ-B-0001-early-trophy-source-bound-result.json'));
 assert.equal(sha(savedBytes),'b13a11b712450fd117534461a4f9d57f5bab263dd09868152b92751e656b9fb4');
 const saved=JSON.parse(savedBytes),record=saved.record;assert.equal(sha(JSON.stringify(record)),'fa736e21d270616c616e94622a705e5fcb7cf64bc8c95da825392d42f013fdde');
 const d=projectEarlyTrophy(data).data,s=newForwardSession(d,{contextual:true});
 for(const a of record.steps){const r=s.append(a);assert(r.ok,r.reason);}
 const w=s.current(),active=id=>w.researched.has(id)&&!w.disabled.has(id);
 const candidates=Object.entries(d.researchRules).filter(([id,r])=>r.unlocks?.includes('STR_ALIEN_ORIGINS')&&r.getOneFree?.includes('STR_SHADOWS'));
 const frontier=candidates.map(([id,r])=>{const sup=d.itemSupply?.[id],rs=mapSpecimenRoutes(d,id,1,w.month);return {id,cost:r.cost,requires:r.requires,dependencies:r.dependencies,baseFunctions:r.requiresBaseFunc,stock:w.items[id]??0,sourceCount:sup?.mapLoot?.sourceCount??0,routeCount:rs.length,ready:rs.filter(x=>x.researchPositive.every(active)&&!x.researchNegative.some(active)).slice(0,2),other:rs.filter(x=>!x.researchPositive.every(active)||x.researchNegative.some(active)).slice(0,1),eventSources:((d.eventResearchSources||d.researchEventSources)?.[id]??[]).map(e=>({event:e.event,scripts:e.scripts.map(z=>({script:z.script,researchPositive:z.researchPositive,otherConditions:z.otherConditions}))})).slice(0,2),supplyKeys:Object.keys(sup||{})};});
 console.log(JSON.stringify({schema:'XPZ_B_ALIEN_SHADOWS_FRONTIER_V1',actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty,score:w.score??null,frontier,missing:[...missing],actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
