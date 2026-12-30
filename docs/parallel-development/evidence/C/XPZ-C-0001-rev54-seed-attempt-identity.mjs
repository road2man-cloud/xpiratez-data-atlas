// C rev54: scoped branch chronology evidence migration test, exact A module graph.
// A single real archive witness, not a broad search or full archive validation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const repo='road2man-cloud/xpiratez-data-atlas',local='D:/xpiratez-data-atlas',main='5e4535dbf8a4867157b6fbd1660c477034f5e55e',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='279ff24c01ef2186171f51dfbadb65805881e1bc',c='6ef353d3a6c786cd6bdfd46b35d9d057db192b41',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=x=>execFileSync('git',x,opts);
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208']).toString().trim().split(/\r?\n/).map(l=>l.split(/\s+/).reverse()));
const before=refs();for(const [k,v] of Object.entries({'main':main,'gh-pages':pages,'worker/c-0001':c,'worker/a-0003-effective-identity':a,'worker/a-0003-forward-fast-20261208':fast}))assert.equal(before['refs/heads/'+k],v,k);
const tree=new Map(git(['ls-tree','-r','-z',a,'public','tools']).toString().split('\0').filter(Boolean).map(l=>{const [h,p]=l.split('\t');return [p,h.split(' ')[2]]}));
const objects=new Map(),paths=new Map();
const seedPath='public/soldiers/modern/precomputed-research-seeds-v10.js';tree.set(seedPath,git(['rev-parse',main+':'+seedPath]).toString().trim());
function exact(p){
 const h=tree.get(p);assert(h,p);paths.set(p,h);if(objects.has(h))return objects.get(h);let b;
 try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}
 for(const args of [['-C',local],[]]){if(b)break;try{const x=git([...args,'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){const j=JSON.parse(execFileSync('gh',['api','repos/'+repo+'/git/blobs/'+h],opts));assert.equal(j.sha,h);b=Buffer.from(j.content,'base64');assert.equal(b.length,j.size)}
 assert.equal(hash(b),h,p);objects.set(h,b);return b;
}
const base='https://xpz-test.invalid/',ctx=vm.createContext({Set,Map,crypto:webcrypto,performance,TextEncoder,TextDecoder,URL,URLSearchParams,atob,btoa,Blob,Response,Request,Headers,DecompressionStream,structuredClone,setTimeout,clearTimeout,console,fetch(){throw Error('unexpected network fetch in isolated module test')}});
const modules=new Map(),sourceByPath=new Map(),links=[];
const pathOf=url=>'public'+new URL(url).pathname;
function make(url){
 if(modules.has(url))return modules.get(url);
 const p=pathOf(url),text=exact(p).toString();
 sourceByPath.set(p,text);
 const mod=new vm.SourceTextModule(text,{context:ctx,identifier:url,initializeImportMeta(meta){meta.url=url},importModuleDynamically:async(spec,parent)=>{const target=new URL(spec,parent.identifier).href;const child=make(target);if(child.status==='unlinked')await child.link(linker);if(child.status==='linked')await child.evaluate();return child;}});
 modules.set(url,mod);return mod;
}
function linker(spec,parent){const url=new URL(spec,parent.identifier).href;assert.equal(new URL(url).origin,new URL(base).origin);links.push({from:pathOf(parent.identifier),to:pathOf(url),spec});return make(url);}
async function load(p){const m=make(new URL(p.slice(7),base).href);if(m.status==='unlinked')await m.link(linker);if(m.status==='linked')await m.evaluate();return m.namespace;}
const result={schema:'XPZ_C_REV54_SEED_ATTEMPT_IDENTITY_V1',main,a,fast,c,pages,refsBefore:before,checks:[],productionChanged:false,actualGameCertified:false,fullArchiveReplay:false,broadSearch:false};
const check=t=>{result.checks.push(t);console.log('PASS '+t)};
try{
 assert(vm.runInContext('structuredClone(new Set()) instanceof Set && structuredClone(new Map()) instanceof Map',ctx));
 const producerPath='tools/build-canonical-research-prefix-index.mjs',source=exact(producerPath).toString();
 assert.equal(hash(Buffer.from(source)),git(['rev-parse',main+':'+producerPath]).toString().trim());
 const pack=JSON.parse(JSON.stringify((await load(seedPath)).RESEARCH_SEED_PACK));
 const modern=JSON.parse(exact('public/data/soldiers-modern-index.json')),catalog=JSON.parse(exact('public/data/soldier-source-catalog.json'));
 const forward=await load('public/research-v2/forward/forward-core.js'),logic=await load('public/soldiers/modern/logical-research-route.js'),methods=await load('public/research-methods-v173.js'),supply=await load('public/soldiers/modern/specimen-supply.js'),registered=await load('public/research-v2/forward/registered-routes.js');
 const data=forward.prepareForwardData(modern,catalog),index=pack.prefixIndex;
 Object.assign(ctx,{createHash,newForwardSession:forward.newForwardSession,prepareForwardData:forward.prepareForwardData,produceLogicalResearchRoute:logic.produceLogicalResearchRoute,replayLogicalResearchRoute:logic.replayLogicalResearchRoute,indexedResearchPrefixes:logic.indexedResearchPrefixes,researchMethodIndex:methods.researchMethodIndex,researchMethods:methods.researchMethods,indexedFiniteSupply:supply.indexedFiniteSupply,specimenPurchase:supply.specimenPurchase});
 // Exact functions in a test-only module: imports injected from pinned actual modules; no CLI main.
 const body=source.replace(/^import .*;\r?$/gm,'').replace(/^if\(process\.argv\[1\].*await main\(\);\r?$/m,'')+'\nexport {blockerPrefixCandidates as __blockers};';
 const mod=new vm.SourceTextModule(body,{context:ctx,identifier:base+'tools/build-canonical-research-prefix-index.mjs',initializeImportMeta(meta){meta.url=base+'tools/build-canonical-research-prefix-index.mjs'}});
 await mod.link(()=>{throw Error('unexpected remaining import')});await mod.evaluate();const api=mod.namespace;
 const attempts=pack.seedExpansion.attempts,known=new Map(index.sources.map(x=>[x.source,x.targetActive]));
 const missing=pack.targets.filter(id=>id!=='STR_UNAVAILABLE'&&data.researchRules[id]&&(!pack.rows[id]||known.get(id)===false)&&!index.rows[id]?.length);
 const exhausted=missing.filter(id=>(attempts[id]?.tries||0)>=3);
 const staleEngine=Object.entries(pack.engineBlobs).filter(([path,declared])=>tree.get(path)!==declared);
 assert(staleEngine.length>0);
 const skip=[],novel=[];
 for(const id of exhausted){const old=attempts[id],hints=[...new Set([old.reason,...(Array.isArray(old.blockerReasons)?old.blockerReasons:[])].filter(x=>typeof x==='string'&&x))].slice(0,4).join(' / '),prefixes=api.__blockers(id,hints,pack,data,512),seen=new Set(old.triedPrefixes||[]);const item={id,tries:old.tries,reason:old.reason,availablePrefixes:prefixes.length,triedPrefixes:seen.size,novelPrefixes:prefixes.filter(x=>!seen.has(x.key)).length,keys:prefixes.map(x=>x.key),shortest:Math.min(...prefixes.map(x=>x.steps.length))};(item.novelPrefixes?novel:skip).push(item);}
 result.identity={declaredEngines:Object.keys(pack.engineBlobs).length,mismatchedA:staleEngine.map(([path,declared])=>({path,declared,actual:tree.get(path)??null})),schema:pack.schema,metadata:pack.sourceMetadataSha256};
 result.scan={missingUnderStoredIndex:missing.length,storedAttempts:Object.keys(attempts).length,exhaustedMissing:exhausted.length,noNovelPrefix:skip.length,hasNovelPrefix:novel.length,exhaustedSample:[...skip,...novel].slice(0,10),allAttemptsTries:Object.entries(attempts).reduce((o,[id,v])=>(o[v.tries||0]=(o[v.tries||0]||0)+1,o),{}),storedIndexRequiresCurrentReplay:index.requiresCurrentReplay,firstTrial:'assert(skip.length) failed; no completely skipped candidate found under this stored index'};
 check('actual stored attempt and prefix predicates evaluated without assuming a present skip');
 const routePack=JSON.parse(exact('public/research-v2/forward/registered-routes.json')),exhaustedIds=new Set(exhausted),matches=[];
 for(const route of routePack.routes)for(const trace of route.researchTrace||[])for(const id of trace.added||[])if(exhaustedIds.has(id))matches.push({id,route,end:trace.index+1});
 matches.sort((x,y)=>x.end-y.end||x.id.localeCompare(y.id)||x.route.candidateId.localeCompare(y.route.candidateId));
 const pick=matches[0]??null,target=pick?.id??skip[0]?.id??novel.sort((x,y)=>x.shortest-y.shortest||x.id.localeCompare(y.id))[0]?.id??missing.find(id=>attempts[id]);
 result.scan.matchingRegisteredTraces=matches.length;result.scan.selected=target??null;
 assert(target,'no historical attempt target in missing set');
 const fixture={...pack,targets:[target],priorityTargets:[target]};
 const cap=api.CANONICAL_RESEARCH_PACK_CHAR_BUDGET;
 const fullChars=JSON.stringify(pack).length,fixtureChars=JSON.stringify(fixture).length;
 const run=(p,idx=index,opts={})=>{const calls=[];const out=api.expandCanonicalResearchSeeds(p,data,idx,{maxTargets:1,maxMs:30000,maxPackChars:10_000_000,nativeBinary:null,produce:(id,d,o)=>{calls.push({id,continuation:!!o?.newSession});return {kind:'unresolved',reason:'C-scheduling-probe-no-search',history:[]}},...opts});return {tried:out.tried,added:out.added,missing:out.missing,blockerTrials:out.blockerTrials,calls,attempt:out.pack.seedExpansion.attempts[target]};};
 const freshPack=structuredClone(fixture);delete freshPack.seedExpansion.attempts[target];
 const historical=run(fixture),fresh=run(freshPack);
 assert.equal(historical.missing,1);assert.equal(fresh.missing,1);assert.equal(fresh.tried,1);assert(fresh.calls.some(x=>!x.continuation));
 const chosen=skip.find(x=>x.id===target)||novel.find(x=>x.id===target);
 if(chosen){assert(!historical.calls.some(x=>!x.continuation));check('actual exhausted attempt suppresses cold JS search even with an engine fingerprint mismatch; reset enables cold call');}
 const blockedPack=structuredClone(fixture),prior=blockedPack.seedExpansion.attempts[target];
 if(chosen){prior.triedPrefixes=[...new Set([...(prior.triedPrefixes||[]),...chosen.keys])];}
 else{prior.tries=3;const hints=[...new Set([prior.reason,...(prior.blockerReasons||[])].filter(Boolean))].slice(0,4).join(' / ');prior.triedPrefixes=api.__blockers(target,hints,blockedPack,data,512).map(x=>x.key);}
 const allKnown=run(blockedPack);assert.equal(allKnown.tried,0);assert.equal(allKnown.calls.length,0);
 check('counterfactual no-novel-prefix condition suppresses every search callback; reset control restores cold call');
 const defaultBudget=run(freshPack,index,{maxPackChars:cap});
 result.scheduling={target,selected:chosen??null,historical,fresh,allKnownCounterfactual:allKnown,fullChars,fixtureChars,cap,defaultBudget};
 if(fixtureChars>=cap){assert.equal(defaultBudget.tried,0);check('independent character-capacity gate on selected full-row fixture blocks new search even after attempt reset');}
 if(pick){
  const bound=await registered.bindRegisteredPack(modern,catalog,{...routePack,routes:[pick.route]}),guide=registered.guideRegisteredRoute(bound,pick.route);
  const steps=pick.route.steps.slice(0,pick.end);let failure=null;
  for(let i=0;i<steps.length;i++){const rr=guide.advance();if(!rr.ok){failure={at:i+1,reason:rr.reason};break;}}
  const world=guide.session.current(),active=world.researched.has(target)&&!world.disabled.has(target);
  result.realWitness={candidate:pick.route.candidateId,profile:pick.route.profileId,target,end:pick.end,actionsReplayed:guide.cursor(),failure,active,pendingFree:!!world.pendingFree};
  if(!failure&&active&&!world.pendingFree)check('selected historical target becomes active in actual registered action replay under A snapshot');
 }
 result.scope='Actual JS scheduling functions with original attempt/index metadata, one target and a callback spy that performs no cold search. Stored prefix index is not freshly replayed; no claim of full current exhaustion. Completely skipped targets under stored index were not found; a separate all-known-prefix counterfactual is labelled. Optional genuine registered witness uses actual guide replay only.';
 result.next='If A unchanged, independently verify supply attempt identity and retained pruning proof access or test a real missing target under a controlled current replay index. Do not duplicate broad A search. If integrated candidate selected, verify adopted identity and final gate.';
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.inputPins=[...paths].map(([path,blob])=>({path,blob}));console.log('RESULT '+JSON.stringify(result));if(!result.ok||!result.refsUnchanged)process.exitCode=1;}
