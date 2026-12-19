// C rev54: scoped branch chronology evidence migration test, exact A module graph.
// A single real archive witness, not a broad search or full archive validation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const repo='road2man-cloud/xpiratez-data-atlas',local='D:/xpiratez-data-atlas',main='01b9136bc4235d8a04a375acca15a5b1ef0d057c',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='279ff24c01ef2186171f51dfbadb65805881e1bc',c='e5b8910109d38cec88c533bf2f6c164a78ccfffa',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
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
 const p=pathOf(url),text=exact(p).toString();
 sourceByPath.set(p,text);
 const mod=new vm.SourceTextModule(text,{context:ctx,identifier:url,initializeImportMeta(meta){meta.url=url},importModuleDynamically:async(spec,parent)=>{const target=new URL(spec,parent.identifier).href;const child=make(target);if(child.status==='unlinked')await child.link(linker);if(child.status==='linked')await child.evaluate();return child;}});
 modules.set(url,mod);return mod;
}
function linker(spec,parent){const url=new URL(spec,parent.identifier).href;assert.equal(new URL(url).origin,new URL(base).origin);links.push({from:pathOf(parent.identifier),to:pathOf(url),spec});return make(url);}
async function load(p){const m=make(new URL(p.slice(7),base).href);if(m.status==='unlinked')await m.link(linker);if(m.status==='linked')await m.evaluate();return m.namespace;}
const checks=[],result={schema:'XPZ_C_REV54_BRANCH_PROOF_REALM_RECHECK_V1',main,a,fast,c,pages,refsBefore:before,checks,productionChanged:false,fullRouteRepeated:false,fullArchiveValidation:false,newBrowserTrials:0,actualGameCertified:false,finalAdmission:false};
const check=x=>{checks.push(x);console.log('PASS '+x)};
const digestCandidate=x=>sha({steps:x.steps,raw:x.raw,stats:x.stats,total:x.total,branches:x.branchChoices});
const entryPath='public/soldiers/modern/comparison-main.js',legacyPath='public/soldiers/modern/app.js',careerPath='public/branch-soldier-atlas-career.js',logicPath='public/soldiers/modern/logical-research-route.js',branchPath='public/soldiers/modern/origin-branch-evidence.js',witnessPath='public/soldiers/modern/origin-witness.js',admitPath='public/soldiers/modern/normalized-career-replay-v11.js';
const eq=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
try{
 const probe=vm.runInContext("({set:structuredClone(new Set(['R'])) instanceof Set,map:structuredClone(new Map([['R',1]])) instanceof Map,setValue:structuredClone(new Set(['R'])).has('R'),mapValue:structuredClone(new Map([['R',1]])).get('R')})",ctx);
 result.realmProbe=probe;assert(probe.set&&probe.map&&probe.setValue&&probe.mapValue===1);check('same-realm Set and Map clone preflight');
 const entry=await load(entryPath);
 const modernPath='public/data/soldiers-modern-index.json',catalogPath='public/data/soldier-source-catalog.json',reportPath='public/data/soldier-origin-candidates.json';
 const modern=JSON.parse(exact(modernPath)),catalog=JSON.parse(exact(catalogPath)),encoded=JSON.parse(exact(reportPath));
 assert.equal(encoded.format,'xpz-origin-report-gzip-v2');const raw=gunzipSync(Buffer.from(encoded.payload,'base64'));assert.equal(raw.length,encoded.byteLength);assert.equal(createHash('sha256').update(raw).digest('hex'),encoded.sha256);
 const report=JSON.parse(raw.toString());assert.equal(report.records.length,72);
 const record=report.records.find(x=>x.profileId==='direct:STR_SOLDIER_PEASANT');
 assert(record);
 const candidates=record.candidates.filter(x=>x.branchChoices?.some(y=>y.excludes?.some(z=>z.closedInStep===true))).sort((x,y)=>x.steps.length-y.steps.length||x.id.localeCompare(y.id));
 assert(candidates.length);
 const original=structuredClone(candidates.find(x=>x.id==='1a3b122f27b82bd2b4b8'));assert.equal(original.steps.length,17);assert.equal(digestCandidate(original),original.resultHash);
 const altered=structuredClone(original),choice=altered.branchChoices.find(x=>x.excludes.some(y=>y.closedInStep===true)),edge=choice.excludes.find(x=>x.closedInStep===true),oldEdge=structuredClone(edge);
 edge.closedInStep=false;edge.closureTiming='closed-after';
 const stale=structuredClone(altered);
 altered.resultHash=digestCandidate(altered);
 assert.notEqual(altered.resultHash,original.resultHash);eq(altered.steps,original.steps);eq(altered.stats,original.stats);
 result.witness={profile:record.profileId,id:original.id,actions:original.steps.length,originalHash:original.resultHash,alteredHash:altered.resultHash,choice:choice.id,originalEdge:oldEdge,alteredEdge:edge,fullSourceHash:report.sourceHash,archiveSha256:encoded.sha256,originalCandidates:record.candidates.length};
 const subset=x=>({...report,records:report.records.map(r=>({...r,candidates:r.profileId===record.profileId?[x]:[],rejectedCandidates:[]}))});
 const loadCase=async(candidate)=>{
  const d=structuredClone(modern);
  const out=await entry.loadOriginRows(d,catalog,{report:subset(candidate)});
  const row=out.rows.find(r=>r.originWitness?.id===original.id);
  return {d,row,summary:{sourceVerified:out.sourceVerified,archiveIntegrityVerified:out.archiveIntegrityVerified,errors:out.errors,birthRows:out.rows.filter(r=>r.birthOnly).length,archiveRows:out.rows.filter(r=>r.originWitness).length,accepted:!!row}};
 };
 const genuine=await loadCase(original),unhashed=await loadCase(stale),rehashed=await loadCase(altered);
 result.loadCases={genuine:genuine.summary,unhashed:unhashed.summary,rehashed:rehashed.summary};
 assert(genuine.summary.sourceVerified&&genuine.summary.archiveIntegrityVerified&&genuine.summary.accepted);
 assert(unhashed.summary.sourceVerified&&!unhashed.summary.archiveIntegrityVerified&&!unhashed.summary.accepted&&unhashed.summary.errors.some(x=>x.includes('등록 후보 결과 지문 불일치')));
 assert(rehashed.summary.sourceVerified&&rehashed.summary.archiveIntegrityVerified&&rehashed.summary.accepted);
 eq(genuine.row.current,rehashed.row.current);eq(genuine.row.cap,rehashed.row.cap);eq(genuine.row.originWitness.steps,rehashed.row.originWitness.steps);
 check('actual loadOriginRows rejects stale hash but accepts recomputed branch-only hash; projected stat hints/actions identical');
 const legacyWitness=await load(witnessPath),branch=await load(branchPath);
 const legacyReplay=legacyWitness.replayOriginWitness(original.steps,genuine.d,{requireCompatibleContext:true});
 result.legacyReplay={ok:legacyReplay.ok,reason:legacyReplay.reason??null,steps:legacyReplay.trace.length};
 assert(legacyReplay.ok,legacyReplay.reason);
 const computed=branch.researchBranchEvidence(legacyReplay,genuine.d.researchRules);
 eq(computed,original.branchChoices);assert.notEqual(JSON.stringify(computed),JSON.stringify(altered.branchChoices));
 check('old branch replay comparison detects rehashed false closure from one real unchanged action ledger');
 // Current tracker hashes branch payload but passes only actions to live replay;
 // the exact current timeline rows are derived from replay traces, not branchChoices.
 const logic=await load(logicPath),admission=await load(admitPath);
 const actual=logic.replayLogicalResearchRoute(genuine.row.originWitness.steps,logic.prepareForwardData(genuine.d,catalog),{contextual:true});
 const mutated=logic.replayLogicalResearchRoute(rehashed.row.originWitness.steps,logic.prepareForwardData(rehashed.d,catalog),{contextual:true});
 eq(actual,mutated);assert.equal(actual.kind,'conditional-replayed');assert.equal(actual.history.length,17);assert(actual.failedAt==null);
 const visibleOriginal=admission.visibleCareerResult(actual,genuine.row,{original:original.steps,rules:genuine.d.researchRules});
 const visibleAltered=admission.visibleCareerResult(mutated,rehashed.row,{original:altered.steps,rules:rehashed.d.researchRules});
 eq(visibleOriginal,visibleAltered);
 const timeline=logic.researchTimelineRows(visibleOriginal.history,genuine.d.researchRules);
 const changedTimeline=logic.researchTimelineRows(visibleAltered.history,rehashed.d.researchRules);eq(timeline,changedTimeline);
 const closureRows=timeline.filter(x=>x.closed.includes(edge.id)).map(x=>({index:x.index,id:x.id,closed:x.closed}));
 assert.equal(choice.id,'STR_CAPTAIN_PUSSY');assert.equal(edge.id,'STR_CAPTAIN_JACKASS');assert(closureRows.some(x=>x.id==='STR_CAPTAIN_PUSSY'));assert.equal(closureRows.length,1);result.currentReplay={kind:actual.kind,visibleKind:visibleOriginal.kind,reason:visibleOriginal.reason??null,failedAt:actual.failedAt,historyLength:actual.history.length,historyHash:sha(actual.history),timelineHash:sha(timeline),projection:visibleOriginal.careerProjection??null,closureRows,identicalForRehashedClaim:true};
 check('actual current forward replay, admission and chronological rows ignore changed archived branch claim and agree for identical actions');
 result.proofScope='Rehashed archive claim admission is confirmed; not evidence that the false closure is displayed. Current chronological rows recompute from action replay. Static closure excludes three old audit literals; dynamic/runtime consumers beyond static graph not certified.';
 result.priorComparison={priorHistoryHash:'fe151f410832f1090c5728d07af8ad3bc184a30c675f61834fdcae18e2ca3f5b',priorTimelineHash:'6f9ec43203f75267013c8f0738b34a7dbc7178c5c4939a8940e037bbfff7a379',historySame:result.currentReplay.historyHash==='fe151f410832f1090c5728d07af8ad3bc184a30c675f61834fdcae18e2ca3f5b',timelineSame:result.currentReplay.timelineHash==='6f9ec43203f75267013c8f0738b34a7dbc7178c5c4939a8940e037bbfff7a379'};result.next='If A unchanged, verify semantic admission boundary and exposed proof contract without broad route enumeration; await adopted integration for final browser certification.';result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.inputPins=[...paths].map(([path,blob])=>({path,blob}));console.log('RESULT '+JSON.stringify(result));if(!result.ok||!result.refsUnchanged)process.exitCode=1;}
