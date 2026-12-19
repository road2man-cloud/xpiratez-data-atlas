// C rev54: scoped branch chronology evidence migration test, exact A module graph.
// A single real archive witness, not a broad search or full archive validation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
const repo='road2man-cloud/xpiratez-data-atlas',local='D:/xpiratez-data-atlas',main='5e4535dbf8a4867157b6fbd1660c477034f5e55e',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='279ff24c01ef2186171f51dfbadb65805881e1bc',c='a4efad7b1c650188f5fe43cf442dfe183617c01c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=x=>execFileSync('git',x,opts);
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208']).toString().trim().split(/\r?\n/).map(l=>l.split(/\s+/).reverse()));
const before=refs();for(const [k,v] of Object.entries({'main':main,'gh-pages':pages,'worker/c-0001':c,'worker/a-0003-effective-identity':a,'worker/a-0003-forward-fast-20261208':fast}))assert.equal(before['refs/heads/'+k],v,k);
const tree=new Map(git(['ls-tree','-r','-z',a,'public']).toString().split('\0').filter(Boolean).map(l=>{const [h,p]=l.split('\t');return [p,h.split(' ')[2]]}));
const objects=new Map(),paths=new Map();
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
 const p=pathOf(url),text=exact(p).toString()+(p==='public/all-origin-cap-frontier.js'?'\nexport {mount as __testMount};\n':'');
 sourceByPath.set(p,text);
 const mod=new vm.SourceTextModule(text,{context:ctx,identifier:url,initializeImportMeta(meta){meta.url=url},importModuleDynamically:async(spec,parent)=>{const target=new URL(spec,parent.identifier).href;const child=make(target);if(child.status==='unlinked')await child.link(linker);if(child.status==='linked')await child.evaluate();return child;}});
 modules.set(url,mod);return mod;
}
function linker(spec,parent){const url=new URL(spec,parent.identifier).href;assert.equal(new URL(url).origin,new URL(base).origin);links.push({from:pathOf(parent.identifier),to:pathOf(url),spec});return make(url);}
async function load(p){const m=make(new URL(p.slice(7),base).href);if(m.status==='unlinked')await m.link(linker);if(m.status==='linked')await m.evaluate();return m.namespace;}
const result={schema:'XPZ_C_REV54_CAPTAIN_ARCHIVE_CONSUMER_V1',main,a,fast,c,pages,refsBefore:before,checks:[],productionChanged:false,actualGameCertified:false,fullRegistryValidation:false,domBrowserRun:false};
const check=t=>{result.checks.push(t);console.log('PASS '+t)};
const bytesSha=b=>createHash('sha256').update(b).digest('hex');
function historical(ref,p){
 const line=git(['ls-tree',ref,'--',p]).toString().trim();assert(line,ref+':'+p);
 const h=line.split(/\s+/)[2];paths.set(ref+':'+p,h);
 if(objects.has(h))return objects.get(h);
 let b;try{b=git(['cat-file','blob',h])}catch{}
 if(!b){try{b=git(['-C',local,'cat-file','blob',h])}catch{}}
 if(!b){const j=JSON.parse(execFileSync('gh',['api','repos/'+repo+'/git/blobs/'+h],opts));assert.equal(j.sha,h);b=Buffer.from(j.content,'base64');assert.equal(b.length,j.size)}
 assert.equal(hash(b),h,p);objects.set(h,b);return b;
}
try{
 assert(vm.runInContext('structuredClone(new Set()) instanceof Set && structuredClone(new Map()) instanceof Map',ctx));
 const registryBytes=exact('public/data/branch-soldier-results.json.gz'),db=JSON.parse(gunzipSync(registryBytes)),o=db.originCap12;
 assert(o&&o.schemaVersion===1);assert.equal(o.sourceMetadataSha256,db.sourceMetadataSha256);
 const currentArchive=exact('public/data/soldier-origin-candidates.json');
 const currentArchiveSha=bytesSha(currentArchive);
 const archive=currentArchiveSha===o.archiveSHA256?currentArchive:historical(o.baseCommit,'public/data/soldier-origin-candidates.json');
 assert.equal(bytesSha(archive),o.archiveSHA256,'registry recorded archive digest');
 const enc=JSON.parse(archive),raw=gunzipSync(Buffer.from(enc.payload,'base64'));assert.equal(raw.length,enc.byteLength);assert.equal(bytesSha(raw),enc.sha256);
 const report=JSON.parse(raw);assert.equal(report.sourceHash,o.archiveSourceHash);
 result.registry={gzipBytes:registryBytes.length,baseCommit:o.baseCommit,archiveSHA256:o.archiveSHA256,currentArchiveSha,usesCurrentArchive:currentArchiveSha===o.archiveSHA256,archiveSourceHash:o.archiveSourceHash,archiveEvidenceCount:Object.keys(o.archiveEvidence).length,models:Object.keys(o.models).length,sourceRecords:report.records.length};
 check('exact registry and its producer-pinned archive bytes agree with recorded digests');
 const selected=[];
 for(const m of Object.values(o.models))for(const cand of m.candidates){
   if(cand.scope!=='full-route'||['direct:STR_SOLDIER_PEASANT','manufacture:STR_DAMSEL_RECRUITMENT'].includes(m.profileId))continue;
   const ev=o.archiveEvidence[cand.id],choice=ev?.branchChoices.find(b=>b.id.startsWith('STR_CAPTAIN_')&&b.excludes.length);
   const wid=m.witnessIds.find(id=>db.witnesses[id]?.source==='ORIGINCAP12');
   if(choice&&wid)selected.push({m,cand,ev,choice,wid});
 }
 assert(selected.length);
 selected.sort((x,y)=>x.cand.actionEnd-y.cand.actionEnd||x.cand.id.localeCompare(y.cand.id));
 const {m,cand,ev,choice,wid}=selected[0],r=o.records[m.profileId],source=report.records.find(x=>x.profileId===m.profileId)?.candidates.find(x=>x.id===cand.id);assert(source);
 const projected=(source.branchChoices||[]).map(x=>({id:x.id,at:x.at,excludes:(x.excludes||[]).filter(y=>y.closedAtEnd).map(y=>y.id)}));
 assert.equal(JSON.stringify(projected),JSON.stringify(ev.branchChoices));assert.equal(sha(source.steps),ev.actionSHA256);assert.equal(source.steps.length,cand.actionEnd);assert.equal(source.profileId,ev.profileId);
 check('one genuine full-route simplified branch record equals exact producer projection and action digest');
 const profileIds=[...new Set([r.sameBodyProfile,r.lineageProfile,...Object.values(r.bodyProfiles)].filter(Boolean))],profiles=Object.fromEntries(profileIds.map(id=>[id,db.profiles[id]])),witnessIds=new Set([wid]);
 for(const v of Object.values(profiles)){assert(v);for(const id of [...Object.values(v.objectives||{}),...(v.best||[]),...(v.feeTotalFrontier||[])])if(id&&typeof id==='string')witnessIds.add(id)}
 const witnesses=Object.fromEntries([...witnessIds].map(id=>[id,db.witnesses[id]]));assert(Object.values(witnesses).every(Boolean));
 // Controlled subset: real selected model, route, profile and linked witnesses. Unrelated optional codecs intentionally absent.
 const subset={schemaVersion:db.schemaVersion,sourceMetadataSha256:db.sourceMetadataSha256,globalEvidence:{},stats:db.stats,labels:db.labels,profiles,witnesses,originCap12:{schemaVersion:o.schemaVersion,sourceMetadataSha256:o.sourceMetadataSha256,archiveSHA256:o.archiveSHA256,archiveSourceHash:o.archiveSourceHash,baseCommit:o.baseCommit,generatedAt:o.generatedAt,summary:o.summary,records:{[r.profileId]:r},models:{[m.id??Object.keys(o.models).find(k=>o.models[k]===m)]:{...m,candidates:[cand],witnessIds:[wid]}},archiveEvidence:{[cand.id]:ev}}};
 // Model key must match genuine witness reference for the real detail renderer.
 const modelKey=db.witnesses[wid].reference;assert(o.models[modelKey]===m);subset.originCap12.models={[modelKey]:{...m,candidates:[cand],witnessIds:[wid]}};
 const mutated=structuredClone(subset),changed=mutated.originCap12.archiveEvidence[cand.id],edge=changed.branchChoices.find(x=>x.id===choice.id&&x.at===choice.at);
 const removed=edge.excludes[0];edge.excludes=edge.excludes.slice(1);
 assert.equal(changed.actionSHA256,ev.actionSHA256);assert.equal(mutated.originCap12.archiveSHA256,subset.originCap12.archiveSHA256);
 const switched=structuredClone(subset),wrong=Object.values(o.archiveEvidence).flatMap(e=>e.branchChoices.map(x=>x.id)).find(id=>id.startsWith('STR_CAPTAIN_')&&!ev.branchChoices.some(x=>x.id===id));assert(wrong);
 switched.originCap12.archiveEvidence[cand.id].branchChoices.find(x=>x.id===choice.id&&x.at===choice.at).id=wrong;
 const panel=await load('public/all-origin-cap-frontier.js');
 function rootStub(){
  const defaults={'[data-oc-origin]':'','[data-oc-body]':'','[data-oc-captain]':'','[data-oc-stat]':'total','[data-oc-depth]':'0','[data-oc-scope]':'all','[data-oc-mode]':'all'};
  const nodes=new Map(),make=sel=>({value:defaults[sel]??'',innerHTML:'',textContent:'',disabled:false,dataset:{},events:{},addEventListener(t,f){this.events[t]=f},scrollIntoView(){}});
  return {innerHTML:'',dataset:{},events:{},querySelector(sel){if(!nodes.has(sel))nodes.set(sel,make(sel));return nodes.get(sel)},addEventListener(t,f){this.events[t]=f},insertAdjacentHTML(){throw Error('unexpected baseline mount')}};
 }
 async function render(fixture,tag){
  const b=gzipSync(Buffer.from(JSON.stringify(fixture)));let fetched=0;
  ctx.fetch=async(url)=>{assert.equal(new URL(url).pathname,'/data/branch-soldier-results.json.gz');fetched++;return new Response(b,{status:200})};
  const loader=await load('public/branch-soldier-catalog.js?c-fixture='+tag),loaded=await loader.loadBranchSoldierResults();assert.equal(fetched,1);
  const root=rootStub();panel.__testMount(root,loaded);
  const captain=root.querySelector('[data-oc-captain]'),count=root.querySelector('[data-oc-count]'),detail=root.querySelector('[data-oc-detail]');
  const getTrace=()=>detail.innerHTML.split('<summary>선택한 등록 연구 경로의 선장·배제 기록</summary>')[1]?.split('</details>')[0]??'';
  const initial={count:count.textContent,trace:getTrace()};
  captain.value=choice.id;captain.events.change();const oldFilter={count:count.textContent,trace:getTrace()};
  captain.value=wrong;captain.events.change();const otherFilter={count:count.textContent,trace:getTrace()};
  return {initial,oldFilter,otherFilter,loaderAccepted:true};
 }
 const original=await render(subset,'normal'),altered=await render(mutated,'exclude'),changedCaptain=await render(switched,'captain');
 assert(original.initial.trace&&altered.initial.trace&&original.initial.trace!==altered.initial.trace);
 assert(original.initial.trace.includes(db.labels[removed]||removed));
 assert(!altered.initial.trace.includes(db.labels[removed]||removed)||choice.excludes.slice(1).some(id=>(db.labels[id]||id)===(db.labels[removed]||removed)));
 assert(original.oldFilter.count.startsWith('1개')&&original.otherFilter.count.startsWith('0개'));
 assert(changedCaptain.oldFilter.count.startsWith('0개')&&changedCaptain.otherFilter.count.startsWith('1개'));
 check('actual registry loader and instrumented panel accept altered closure display and switch captain filter membership without action/archive digest change');
 const producer=historical(a,'tools/build-all-origin-cap12.mjs').toString(),attach=historical(a,'tools/branch-soldier-origin-cap.mjs').toString();assert(producer.includes('actionSHA256:stable(c.steps)')&&producer.includes('filter(y=>y.closedAtEnd)')&&attach.includes('archiveEvidence:artifact.archiveEvidence'));
 check('actual source producer and registry attachment use the same summarized evidence contract');
 result.witness={profile:m.profileId,candidate:cand.id,actions:cand.actionEnd,modelKey,wid,choice,removed,removedLabel:db.labels[removed]||removed,wrongCaptain:wrong,actionSHA256:ev.actionSHA256,sourceBranchChoices:projected,fixtureWitnessCount:Object.keys(witnesses).length,normal:original,removedClosure:altered,switchedCaptain:changedCaptain};
 result.scope='actual gzip loader and source mount with single real-record subset, instrumented export and minimal DOM stubs; no browser DOM, no full registry mutation, no actual deployed corruption or game certification.';
 result.next='Recheck A and main; refresh main cache plan from the two changed data blobs if no adopted integration. Validate seed input identity and retained proof access, without repeating registered or captain tests. A owns production fix.';
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.inputPins=[...paths].map(([path,blob])=>({path,blob}));console.log('RESULT '+JSON.stringify(result));if(!result.ok||!result.refsUnchanged)process.exitCode=1;}
