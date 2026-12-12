// followup-77: isolated regression for source-pinned newspaper lab action.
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
 const id='STR_NEWSPAPER',first='STR_NEWSPAPER_001';
 const action={type:'research',id};
 const free=(research=first,assumeOutcome=true,source=id)=>({type:'freeResearch',source,research,assumeOutcome});
 const snap=s=>JSON.stringify({actions:s.actionCount(),world:s.current()},(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v);
 const mk=(d=data,n=1)=>{const s=newForwardSession(d,{contextual:true});if(n)s.current().items[id]=n;return s;};
 const tests=[],test=(id,actual,pass)=>tests.push({id,actual,pass:!!pass});
 const deny=(name,s,a)=>{const before=snap(s),r=s.append(a);test(name,{ok:r.ok,reason:r.reason??null,unchanged:snap(s)===before},!r.ok&&snap(s)===before);};
 const s=mk(),initial=snap(s),r=s.append(action),w=s.current(),p=w.pendingFree;
 test('first_time_admitted',{ok:r.ok,reason:r.reason??null,stock:w.items[id],pending:p,sourceComplete:w.researched.has(id)},r.ok&&w.items[id]===0&&!w.researched.has(id)&&p?.source===id&&p.phase==='before-source'&&p.choices.length===32);
 if(r.ok){
  deny('unrelated_action_while_pending',s,{type:'advanceMonth',month:1,assumeContinuity:true});
  deny('reward_not_in_list',s,free('STR_DOCTOR_X'));
  deny('wrong_reward_source',s,free(first,true,'STR_CAPTAIN_PUSSY'));
  deny('random_reward_without_assumption',s,free(first,false));
  deny('protected_reward_without_guard',s,free('STR_NEWSPAPER_031'));
  const pending=snap(s),reward=s.append(free()),end=s.current();
  test('valid_reward_finishes_source',{ok:reward.ok,reason:reward.reason??null,sourceComplete:end.researched.has(id),rewardComplete:end.researched.has(first),stock:end.items[id],pending:end.pendingFree},reward.ok&&end.researched.has(id)&&end.researched.has(first)&&end.items[id]===0&&!end.pendingFree);
  if(reward.ok){
   deny('duplicate_reward',s,free());
   deny('repeat_newspaper_without_stock',s,action);
   s.undo();test('undo_reward_restores_pending',snap(s)===pending,snap(s)===pending);
  }
  s.undo();test('undo_restores_held_sample',snap(s)===initial,snap(s)===initial);
 }
 deny('missing_sample',mk(data,0),action);
 const disabled=mk();disabled.current().disabled.add(id);deny('disabled_topic',disabled,action);
 const active=mk();active.current().activeResearch.add(id);deny('already_active',active,action);
 const repeat=mk(data,2);repeat.current().researched.add(id);deny('repeat_outside_first_time_scope',repeat,action);
 const protectedSession=mk();protectedSession.current().researched.add('STR_GUILD_ANGRY');const pr=protectedSession.append(action);
 test('protected_ticket_enabled',{ok:pr.ok,reason:pr.reason??null,count:protectedSession.current().pendingFree?.choices.length},pr.ok&&protectedSession.current().pendingFree?.choices.length===33&&protectedSession.current().pendingFree.choices.includes('STR_NEWSPAPER_031'));
 const changedRule=changes=>({...data,researchRules:{...data.researchRules,[id]:{...data.researchRules[id],...changes}}});
 for(const [name,changes] of Object.entries({wrong_sample_id:{neededItem:'STR_OTHER'},no_destroy:{destroyItem:false},returns_item:{returnsItem:true},wrong_rewards:{getOneFree:[first]},wrong_protected_rewards:{getOneFreeProtected:{}},requires_added:{requires:['STR_TEST']},repeatable_changed:{repeatable:true}}))deny(name,mk(changedRule(changes)),action);
 const raw={...data,meta:{...data.meta,source:{...data.meta.source,rules:data.meta.source.rules.map(x=>x.file==='Piratez.rul'?{...x,sha256:'invalid'}:x)}}};
 deny('wrong_raw_hash',mk(raw),action);
 const metadata={...data,meta:{...data.meta,source:{...data.meta.source,metadataSha256:'invalid'}}};deny('wrong_metadata_hash',mk(metadata),action);
 const noItem={...data,sourceItemIds:new Set([...data.sourceItemIds].filter(x=>x!==id))};deny('no_physical_item_definition',mk(noItem),action);
 const other=Object.keys(data.researchRules).find(k=>k!==id&&data.researchRules[k].cost===0&&!data.researchRules[k].needItem);
 deny('unrelated_zero_cost_still_denied',mk(),{type:'research',id:other});
 const forged=mk();deny('forged_observation_does_not_bypass',forged,{type:'research',id:other,labAvailabilitySourceVerified:true,labAvailabilityObserved:true});
 const summary={pass:tests.filter(t=>t.pass).length,fail:tests.filter(t=>!t.pass).length};
 console.log(JSON.stringify({schema:'XPZ_B_NEWSPAPER_ZERO_COST_REGRESSION_V1',A,main,seedBlob,newspaperPatch,summary,tests,scope:'Synthetic inventory/state fixtures for regression only; no new campaign acquisition or native execution certification. First-time newspaper only; repeat lab actions deliberately out of scope.',pinCount:Object.keys(pins).length,missing:[...missing],actualGameCertified:false,productionChanged:false}));
 if(summary.fail)process.exitCode=2;
}finally{fs.rmSync(temp,{recursive:true,force:true});}
