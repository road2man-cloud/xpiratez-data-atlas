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
const result={schema:'XPZ_C_REV54_SEED_ATTEMPT_WITNESS_CORRECTION_V1',main,a,fast,c,pages,refsBefore:before,productionChanged:false,actualGameCertified:false};
try{
 const modern=JSON.parse(exact('public/data/soldiers-modern-index.json')),catalog=JSON.parse(exact('public/data/soldier-source-catalog.json')),pack=JSON.parse(exact('public/research-v2/forward/registered-routes.json'));
 const forward=await load('public/research-v2/forward/forward-core.js'),registered=await load('public/research-v2/forward/registered-routes.js'),supply=await load('public/soldiers/modern/specimen-supply.js');
 const route=pack.routes.find(r=>r.candidateId==='116a9d941bc241d5a240');assert(route);
 const target='STR_ZOMBIE_EMBODIMENT',end=698;
 assert(route.researchTrace.some(t=>t.index+1===end&&t.added.includes(target)));
 const data=forward.prepareForwardData(modern,catalog);assert(data.sourceItemIds instanceof Set);
 const bound=await registered.bindRegisteredPack(data,catalog,{...pack,routes:[route]});
 assert(bound.sourceItemIds===data.sourceItemIds);
 const guide=registered.guideRegisteredRoute(bound,route);
 const external=route.steps.slice(0,end).flatMap((s,i)=>s.type==='externalInputs'?Object.entries(s.items||{}).filter(([id,n])=>Number(n)>0).map(([id,n])=>({step:i+1,id,n,known:bound.sourceItemIds.has(id),finite:supply.indexedFiniteSupply(bound,id)})):[]);
 result.input={candidate:route.candidateId,profile:route.profileId,target,end,step2:route.steps[1],sourceItemIds:bound.sourceItemIds.size,codexKnown:bound.sourceItemIds.has('STR_CODEX_GREEN'),externalInputs:external};
 let failure=null,firstActive=null;
 for(let i=0;i<end;i++){
  const rr=guide.advance();
  if(!rr.ok){failure={at:i+1,step:route.steps[i],reason:rr.reason};break;}
  const world=guide.session.current();
  if(firstActive===null&&world.researched.has(target)&&!world.disabled.has(target)&&!world.pendingFree)firstActive=i+1;
 }
 const world=guide.session.current();
 result.replay={actionsReplayed:guide.cursor(),failure,firstActive,active:world.researched.has(target)&&!world.disabled.has(target),pendingFree:!!world.pendingFree,finiteExternalInputs:external.filter(x=>x.finite)};
 result.previousHarness={data:'raw modern without sourceItemIds',failureAt:2,reason:'missing original item STR_CODEX_GREEN',corrected:'prepareForwardData before bindRegisteredPack, as in actual forward-app.js'};
 result.scope='One exact registered prefix, current A effective-identity branch bytes without fast overlay; conditional guide replay, not canonical cold-search success or actual game. No scheduler rerun.';
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.inputPins=[...paths].map(([path,blob])=>({path,blob}));console.log('RESULT '+JSON.stringify(result));if(!result.ok||!result.refsUnchanged)process.exitCode=1;}
