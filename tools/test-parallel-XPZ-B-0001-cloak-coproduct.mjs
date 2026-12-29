// followup-80: explicit deterministic event coproduct receipt after exact cloak witness.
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
 const savedBytes=fs.readFileSync(path.join(root,'XPZ-B-0001-alien-shadows-cloak-result.json'));
 assert.equal(sha(savedBytes),'ecb6706078f23ef149bc961c07302b2e76573393d11b686be75104da34edfb02');
 const saved=JSON.parse(savedBytes),record=saved.record;
 assert.equal(sha(JSON.stringify(record)),'22c1d13c1e630d730d93ff4f9b6ea5ee9b469c76eaef6f8b80c240a66d3413b3');
 const d=projectEarlyTrophy(data).data,s=newForwardSession(d,{contextual:true});
 const eid='STR_GOLD_AT_SEANS_NEW_FACES',sid='STR_CAPTAIN_GOLD_EVENTS_1';
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const rawBytes=fs.readFileSync(path.join(rawRoot,'Piratez_Events.rul'));
 assert.equal(sha(rawBytes),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
 const raw=rawBytes.toString('utf8').replace(/\r\n/g,'\n');
 const i=raw.indexOf('\n  - name: '+eid+'\n');assert(i>=0);
 const ev=raw.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0];
 assert.match(ev,/everyMultiItemList:\s+STR_GLAMOUR: 5/);
 for(const a of record.steps){const r=s.append(a);assert(r.ok,r.reason);}
 const state=()=>{const w=s.current();return {actions:s.actionCount(),month:w.month,difficulty:w.difficulty,research:w.researched.size,funds:w.funds,score:w.score??null,glamour:w.items.STR_GLAMOUR??0,cloak:w.researched.has('STR_CLOAKING_DEVICE')&&!w.disabled.has('STR_CLOAKING_DEVICE'),pending:w.pendingFree?.source??null};};
 const start=state();assert(start.actions===32&&start.glamour===0&&start.cloak);
 const reward=s.itemRewards().find(x=>x.sourceType==='event'&&x.source===eid&&x.script===sid&&x.sourceIndex===25);
 const checks=[];const test=(id,pass,details={})=>{checks.push({id,pass:!!pass,...details});assert(pass,id+': '+JSON.stringify(details));};
 test('indexed_event_receipt',!!reward&&reward.items.STR_GLAMOUR===5,{reward});
 const snap=()=>JSON.stringify({actions:s.actionCount(),world:s.current()},(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v);
 const deny=(id,a)=>{const before=snap(),r=s.append(a);test(id,!r.ok&&snap()===before,{reason:r.reason??null});};
 deny('wrong_receipt_index',{...reward.step,sourceIndex:24});
 deny('missing_delivery_assumption',{...reward.step,assumeDelivery:false});
 const result=s.append(reward.step);test('actual_receipt',result.ok&&state().glamour===5,{reason:result.reason??null});
 deny('duplicate_receipt',reward.step);
 const end=state(),exported=s.exportRoute();test('cloak_preserved',end.actions===33&&end.research===63&&end.month===5&&end.difficulty===1&&end.cloak&&end.score===null);
 console.log(JSON.stringify({schema:'XPZ_B_CLOAK_COPRODUCT_REPLAY_V1',A,main,start,end,checks,reward,record:exported,suffix:exported.steps.slice(32),routeSha256:sha(JSON.stringify(exported)),missing:[...missing],actualGameCertified:false,productionChanged:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
