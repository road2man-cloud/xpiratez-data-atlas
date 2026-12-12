// followup-75: strict new canonical seed prefix screening, no state seeding.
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
const ids=['STR_CLOAKING_DEVICE','STR_CAPTAINS_RANK_04','STR_WASTELAND_SORCERESS','STR_WASTELAND_PRIESTESS','STR_HYPERWAVE_MYSTICISM','STR_HIDDEN_DESIRES','STR_DOCTOR_X','STR_GDX_011','STR_EMBRACE_THE_POWER','STR_SLAVE_MAGICAL','STR_HOSTAGE_LOVER_OF_DR_X','STR_GDX_009','STR_GDX_010','STR_DOCTOR_X_KNIGHT_60'];
const generic=a=>a.type==='externalInputs'&&!a.mapLootEvidence&&!a.facilityEvidence&&((a.funds??0)!==0||Object.values(a.items??{}).some(n=>n!==0)||(a.functions??[]).length>0);
const easy=a=>a.type==='eventResearch'&&a.script==='STR_ENJOYING_THE_DREAM';
const has=(a,id)=>a.id===id||a.research===id;
const rows=Object.entries(pack.rows).filter(([,r])=>Array.isArray(r.steps));
const audit={rows:rows.length,easy:rows.filter(([,r])=>r.steps.some(easy)).length,generic:rows.filter(([,r])=>r.steps.some(generic)).length,ordinaryCloak:rows.filter(([,r])=>r.steps.some(a=>a.type==='research'&&a.id==='STR_CLOAKING_DEVICE')).length};
const candidates=new Map(),unindexed=[];
for(const id of ids){
 const refs=[...(pack.prefixIndex.rows[id]??[])];
 if(pack.rows[id]?.steps)refs.push({source:id,end:pack.rows[id].steps.length});
 if(!refs.length)unindexed.push(id);
 for(const ref of refs){const row=pack.rows[ref.source];assert(Array.isArray(row?.steps),ref.source);const steps=row.steps.slice(0,ref.end);assert.equal(steps.length,ref.end);const hash=sha(JSON.stringify(steps));let c=candidates.get(hash);if(!c){c={hash,source:ref.source,end:ref.end,steps,targets:[]};candidates.set(hash,c);}if(!c.targets.includes(id))c.targets.push(id);}
}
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
 const imp=p=>import(pathToFileURL(path.join(temp,p)).href);
 const {prepareForwardData,newForwardSession}=await imp('public/research-v2/forward/forward-core.js');
 const {bindOriginSources}=await imp('public/research-v2/forward/registered-routes.js');
 const {loadRuntime}=await imp('public/db-runtime.js');
 const read=p=>JSON.parse(fs.readFileSync(path.join(temp,p)));
 const index='public/data/soldiers-modern-index.json',cat=read('public/data/soldier-source-catalog.json'),routes=read('public/research-v2/forward/registered-routes.json'),missing=new Set();
 globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(p.endsWith('.gz'))return new Response(null,{status:404});if(!/^public\/[a-zA-Z0-9_./-]+$/.test(p)||p.includes('..'))throw Error('unexpected runtime fetch '+p);try{return new Response(fs.existsSync(path.join(temp,p))?fs.readFileSync(path.join(temp,p)):get(p));}catch(e){missing.add(p);return new Response(null,{status:404});}};
 const bound=await bindOriginSources(prepareForwardData(read(index),cat),cat,routes);
 const data={...prepareForwardData(await loadRuntime(index),cat),originRows:bound.originRows};
 const results=[];
 for(const c of candidates.values()){
   const s=newForwardSession(data,{contextual:true});
   const state=()=>{const w=s.current();return {actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty??null,funds:w.funds,knight60:w.items.STR_DOCTOR_X_KNIGHT_60??0,activeTargets:c.targets.filter(id=>w.researched.has(id)&&!w.disabled.has(id))};};
   const row={source:c.source,end:c.end,hash:c.hash,targets:c.targets,firstEasy:c.steps.findIndex(easy),firstGeneric:c.steps.findIndex(generic),ordinaryCloak:c.steps.findIndex(a=>a.type==='research'&&a.id==='STR_CLOAKING_DEVICE'),failure:null};
   if(row.firstEasy!==-1){row.status='known-difficulty-0-conflict';row.endState=state();results.push(row);continue;}
   for(let i=0;i<c.steps.length;i++){
    const a=c.steps[i];
    if(generic(a)){row.failure={index:i,step:a,reason:'strict screen: generic external acquisition lacks map/facility witness; no manual injection attempted'};row.status='unbound-acquisition';break;}
    let r;try{r=s.append(a);}catch(e){r={ok:false,reason:String(e)};}
    if(!r.ok){row.failure={index:i,step:a,reason:r.reason??null};row.status='engine-rejected';break;}
   }
   row.endState=state();
   if(!row.status)row.status=row.endState.difficulty!==null&&row.endState.difficulty!==1?'non-target-difficulty':row.endState.activeTargets.length===c.targets.length?'prefix-replayed':'target-not-active';
   results.push(row);
 }
 const summary=Object.fromEntries([...new Set(results.map(r=>r.status))].map(k=>[k,results.filter(r=>r.status===k).length]));
 console.log(JSON.stringify({schema:'XPZ_B_SEED_FRONTIER_V1',main,A,seedBlob,seedSha256:sha(seed),audit,unindexed,summary,uniquePrefixes:candidates.size,results,pinCount:Object.keys(pins).length,missing:[...missing],scope:'pinned combined engine, fresh contextual sessions, strict exclusion of generic external inputs, no difficulty or state injection; screening is not a proof of route infeasibility',actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
