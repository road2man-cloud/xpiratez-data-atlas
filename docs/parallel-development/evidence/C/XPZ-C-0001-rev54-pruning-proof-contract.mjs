// C rev54: scoped branch chronology evidence migration test, exact A module graph.
// A single real archive witness, not a broad search or full archive validation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const repo='road2man-cloud/xpiratez-data-atlas',local='D:/xpiratez-data-atlas',main='3fc950addc5760a9beef8e44ac138bcdeb4778a5',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='279ff24c01ef2186171f51dfbadb65805881e1bc',c='bcefe78c6bdcfa7b0b51f2e7d0d692df7fe71719',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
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
const base='https://xpz-test.invalid/',ctx=vm.createContext({crypto:webcrypto,performance,TextEncoder,TextDecoder,URL,URLSearchParams,atob,btoa,Blob,Response,Request,Headers,DecompressionStream,structuredClone,setTimeout,clearTimeout,console,fetch(){throw Error('unexpected network fetch in isolated module test')}});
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
const checks=[],result={schema:'XPZ_C_REV54_PRUNING_PROOF_CONTRACT_V1',main,a,fast,c,pages,refsBefore:before,checks,productionChanged:false,producerSearchRepeated:false,newBrowserTrials:0,finalAdmission:false};
const check=s=>{checks.push(s);console.log('PASS '+s)};
const data=p=>JSON.parse(exact('public/data/'+p));
const names=['soldier-route-pruning-audit.json','soldier-route-dependency-audit.json','soldier-route-iterative-audit.json'],oldApp='public/soldiers/modern/app.js';
try{
 const modern=data('soldiers-modern-index.json'),catalog=data('soldier-source-catalog.json'),packed=data('soldier-origin-candidates.json');
 const raw=gunzipSync(Buffer.from(packed.payload,'base64'));assert.equal(raw.length,packed.byteLength);assert.equal(createHash('sha256').update(raw).digest('hex'),packed.sha256);
 const report=JSON.parse(raw),originSources=report.records.map(r=>r.sourceProof).sort((a,b)=>a.id.localeCompare(b.id,'en'));
 assert.equal(sha({rules:modern.meta.source.rules,profiles:modern.profiles,soldiers:modern.soldiers,bonuses:modern.bonuses,transforms:modern.transformations,research:modern.researchRules,missionResearch:modern.missionResearchSources||{},itemIds:catalog.itemIds,originSources}),report.sourceHash);
 modern.sourceItemIds=new Set(catalog.itemIds);modern.originRows=report.records.map(r=>r.sourceProof);
 const [pruning,dependencies,iterative]=names.map(data);
 result.auditStats={pruning:pruning.stats,dependencies:dependencies.stats,iterative:iterative.stats,sourceHash:report.sourceHash};
 const growth=await load('public/soldiers/modern/score-growth-12.js'),tie=await load('public/soldiers/modern/origin-route-tiebreak.js'),originalRows=new Map();
 for(const proof of pruning.findings){
  const key=proof.id+'|'+proof.sourceCandidate;if(originalRows.has(key))continue;
  const record=report.records.find(r=>r.profileId===proof.id),source=record?.candidates.find(x=>x.id===proof.sourceCandidate);assert(source,key);
  source.growth=growth.projectCandidateGrowthLimit(record,source,modern);assert.equal(source.growth.kind,'conditional-upper-envelope');originalRows.set(key,{record,source});
 }
 const app=exact(oldApp).toString(),start=app.indexOf("  if(PRUNING?.kind!=="),end=app.indexOf("  if(REPORT.campaignContextAuditVersion",start);assert(start>=0&&end>start);
 const block=app.slice(start,end);Object.assign(ctx,{REPORT:report,DATA:modern,sha,projectCandidateGrowthLimit:growth.projectCandidateGrowthLimit,sameRouteStatVector:tie.sameRouteStatVector});
 const run=async(p,d,i)=>{Object.assign(ctx,{PRUNING:p,DEPENDENCIES:d,ITERATIVE:i});try{await vm.runInContext('(async()=>{'+block+'})()',ctx);return {ok:true,error:null}}catch(e){return {ok:false,error:e.message}}};
 const baseline=await run(pruning,dependencies,iterative);result.baseline=baseline;assert(baseline.ok,baseline.error);assert.equal(pruning.findings.length,28);assert.equal(dependencies.findings.length,28);assert.equal(iterative.findings.length,4);
 result.validationBlock={source:oldApp,sourceBlob:tree.get(oldApp),firstLine:app.slice(0,start).split('\n').length,lastLine:app.slice(0,end).split('\n').length-1,sha256:createHash('sha256').update(block).digest('hex'),sourceCandidatesProjected:originalRows.size};
 check('exact historical proof validation accepts 28+28+4 stored proofs');
 const alteredDep=structuredClone(dependencies),dep=alteredDep.findings.find(p=>p.removedInputs?.some(x=>Object.keys(x.items||{}).length));assert(dep);
 const input=dep.removedInputs.find(x=>Object.keys(x.items||{}).length),item=Object.keys(input.items)[0],oldN=input.items[item];input.items[item]=oldN+1;
 const dcase=await run(pruning,alteredDep,{...iterative,priorAuditHash:sha(alteredDep)});assert(!dcase.ok&&dcase.error.includes('종류·수량이 불일치'),dcase.error);
 const alteredIter=structuredClone(iterative),p=alteredIter.findings[0],second=p.secondTransformIndex;p.secondTransformIndex=second+1;
 const icase=await run(pruning,dependencies,alteredIter);assert(!icase.ok&&icase.error.includes('단계 인덱스 무결성 오류'),icase.error);
 result.negativeCases={dependency:{profile:dep.id,candidate:dep.sourceCandidate,item,oldN,newN:oldN+1,downstreamLinkRecomputed:true,result:dcase},iterative:{profile:p.profileId,candidate:p.sourceCandidate,oldIndex:second,newIndex:second+1,result:icase}};
 check('two semantic mutations rejected by extracted exact validation');
 const pair=iterative.findings.slice().sort((x,y)=>originalRows.get(x.profileId+'|'+x.sourceCandidate).source.steps.length-originalRows.get(y.profileId+'|'+y.sourceCandidate).source.steps.length)[0];
 const {source}=originalRows.get(pair.profileId+'|'+pair.sourceCandidate),first=dependencies.findings.find(x=>x.id===pair.profileId&&x.target===pair.target&&x.sourceCandidate===pair.sourceCandidate&&x.removedStepIndex===pair.firstTransformIndex);assert(first);
 const reduced=source.steps.filter((_,i)=>!pair.removedIndices.includes(i)),single=source.steps.filter((_,i)=>!first.removedIndices.includes(i));assert.equal(sha(source.steps),pair.originalStepsHash);assert.equal(sha(reduced),pair.reducedStepsHash);
 const logic=await load('public/soldiers/modern/logical-research-route.js'),prepared=logic.prepareForwardData(modern,catalog);
 const cases=[['original',source.steps],['one-training',single],['two-training',reduced]].map(([name,steps])=>{const r=logic.replayLogicalResearchRoute(steps,prepared,{contextual:true}),p=r.careerProjection;return {name,actions:steps.length,kind:r.kind,reason:r.reason??null,failedAt:r.failedAt??null,replayed:r.history.length,projection:p?{body:p.body,current:p.current,cap:p.cap}:null,historyHash:sha(r.history)}});
 const both=cases.every(x=>x.kind==='conditional-replayed'&&x.projection),sameBody=both&&cases.every(x=>x.projection.body===cases[0].projection.body),sameCurrent=both&&cases.every(x=>JSON.stringify(x.projection.current)===JSON.stringify(cases[0].projection.current)),sameCap=both&&cases.every(x=>JSON.stringify(x.projection.cap)===JSON.stringify(cases[0].projection.cap));
 result.currentReplay={profile:pair.profileId,candidate:pair.sourceCandidate,first:pair.firstTransform,second:pair.secondTransform,removedIndices:pair.removedIndices,archivedCap:pair.conditionalCeiling,cases,both,sameBody,sameCurrent,sameCap};
 check('three stored action sequences actually replayed under A current engine and outcomes recorded');
 const htmlPaths=[...tree.keys()].filter(p=>/^public\/(soldiers\/|reference\/)/.test(p)&&p.endsWith('.html'));
 const htmlRefs=htmlPaths.map(p=>{const t=exact(p).toString();return {path:p,auditRefs:names.filter(n=>t.includes(n)),scripts:[...t.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>m[1])}});
 result.navigation={htmlRefs,scope:'Soldier and reference HTML direct references only'};
 assert(htmlRefs.every(x=>!x.auditRefs.length&&x.scripts.every(s=>!/(^|\/)app\.js(?:\?|$)/.test(s)||x.path!=='public/soldiers/modern/index.html')));
 check('four Soldier/reference HTML entries inspected; no literal audit links and primary old app not mounted');
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.inputPins=[...paths].map(([path,blob])=>({path,blob}));console.log('RESULT '+JSON.stringify(result))}
