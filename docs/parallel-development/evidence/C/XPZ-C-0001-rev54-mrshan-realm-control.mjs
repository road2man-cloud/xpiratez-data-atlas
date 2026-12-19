// C rev54: scoped branch chronology evidence migration test, exact A module graph.
// A single real archive witness, not a broad search or full archive validation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const repo='road2man-cloud/xpiratez-data-atlas',local='D:/xpiratez-data-atlas',main='01b9136bc4235d8a04a375acca15a5b1ef0d057c',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='279ff24c01ef2186171f51dfbadb65805881e1bc',c='8bb8b82ce1087a145369e5ad0ccf91b1f058ce4a',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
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
const base='https://xpz-test.invalid/',ctx=vm.createContext({...(process.argv.includes('--same-realm')?{Set,Map}:{}),crypto:webcrypto,performance,TextEncoder,TextDecoder,URL,URLSearchParams,atob,btoa,Blob,Response,Request,Headers,DecompressionStream,structuredClone,setTimeout,clearTimeout,console,fetch(){throw Error('unexpected network fetch in isolated module test')}});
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
const corrected=process.argv.includes('--same-realm'),checks=[],result={schema:'XPZ_C_REV54_MRSHAN_REALM_CONTROL_V1',main,a,fast,c,pages,refsBefore:before,corrected,checks,productionChanged:false,actualGameCertified:false,finalAdmission:false};
const check=s=>{checks.push(s);console.log('PASS '+s)};
const data=p=>JSON.parse(exact('public/data/'+p));
try{
 const probe=vm.runInContext("(()=>{const s=new Set(['R']),clone=structuredClone(s);return {original:s instanceof Set,cloned:clone instanceof Set,has:clone.has('R'),mapClone:structuredClone(new Map([['R',1]])) instanceof Map}})()",ctx);
 result.realmProbe=probe;assert(probe.original&&probe.has);assert.equal(probe.cloned,corrected);assert.equal(probe.mapClone,corrected);check('realm clone control isolated');
 const modern=data('soldiers-modern-index.json'),catalog=data('soldier-source-catalog.json'),pack=data('soldier-origin-candidates.json');
 const raw=gunzipSync(Buffer.from(pack.payload,'base64'));assert.equal(raw.length,pack.byteLength);assert.equal(createHash('sha256').update(raw).digest('hex'),pack.sha256);
 const report=JSON.parse(raw),record=report.records.find(r=>r.profileId==='event:STR_MRSHAN_FIGHTER_EVENT'),source=record.candidates.find(x=>x.id==='37e5e109f6dec5e4017f');
 const originSources=report.records.map(r=>r.sourceProof).sort((a,b)=>a.id.localeCompare(b.id,'en'));
 assert.equal(sha({rules:modern.meta.source.rules,profiles:modern.profiles,soldiers:modern.soldiers,bonuses:modern.bonuses,transforms:modern.transformations,research:modern.researchRules,missionResearch:modern.missionResearchSources||{},itemIds:catalog.itemIds,originSources}),report.sourceHash);
 modern.originRows=originSources;modern.sourceItemIds=new Set(catalog.itemIds);
 const target=source.steps[90];assert.equal(target.type,'recruit');assert.equal(target.profile,record.profileId);
 const profile=modern.profiles.find(p=>p.id===record.profileId),alt=record.sourceProof.prerequisites.event.alternatives.find(x=>x.script===target.script);assert(alt);
 const origin=await load('public/soldiers/modern/origin-witness.js'),events=await load('public/soldiers/modern/event-chronology.js'),forward=await load('public/research-v2/forward/forward-core.js');
 const dataPrepared=forward.prepareForwardData(modern,catalog),session=forward.newForwardSession(dataPrepared,{contextual:true});
 for(const [i,step] of source.steps.slice(0,90).entries()){const r=session.append(step);assert(r.ok,(i+1)+': '+r.reason)}
 const script=origin.originEventScript(alt,profile.sourceId),world=session.current(),clone=structuredClone(world);
 const verdict=events.eventScriptVerdict(script,world,{mode:'current'}),cloneVerdict=events.eventScriptVerdict(script,clone,{mode:'current'});
 const needed=script.researchPositive.map(id=>({id,researched:world.researched.has(id),disabled:world.disabled.has(id),firstAdded:session.history().findIndex(r=>r.trace.added.includes(id))+1}));
 const attempt=session.append(target);result.action91={action:target,event:profile.sourceId,script:alt.script,needed,worldResearchCount:world.researched.size,verdict,cloneVerdict,attempt:{ok:attempt.ok,reason:attempt.reason??null},worldRealmSet:vm.runInContext('Set',ctx)===world.researched.constructor,clonedRealmSet:vm.runInContext('Set',ctx)===clone.researched.constructor,historyHash:sha(session.chronologicalHistory().slice(0,90))};
 assert.equal(needed.length,5);assert(needed.every(x=>x.researched&&!x.disabled&&x.firstAdded>0));assert.notEqual(verdict.kind,'blocked');assert.equal(cloneVerdict.kind==='blocked',!corrected);assert.equal(attempt.ok,corrected);
 check('all five required researches present before recruit; only incompatible clone realm creates false missing gate');
 if(corrected){
  const dep=data('soldier-route-dependency-audit.json'),it=data('soldier-route-iterative-audit.json'),pair=it.findings.find(x=>x.profileId===record.profileId&&x.sourceCandidate===source.id&&x.secondTransformIndex===116&&x.firstTransformIndex===160);assert(pair);
  const first=dep.findings.find(x=>x.id===record.profileId&&x.sourceCandidate===source.id&&x.removedStepIndex===pair.firstTransformIndex);assert(first);
  const logic=await load('public/soldiers/modern/logical-research-route.js'),prepared=logic.prepareForwardData(modern,catalog);
  const cases=[['original',source.steps],['one-training',source.steps.filter((_,i)=>!first.removedIndices.includes(i))],['two-training',source.steps.filter((_,i)=>!pair.removedIndices.includes(i))]].map(([name,steps])=>{const r=logic.replayLogicalResearchRoute(steps,prepared,{contextual:true}),p=r.careerProjection;return {name,actions:steps.length,kind:r.kind,failedAt:r.failedAt??null,reason:r.reason??null,historyLength:r.history.length,projection:p?{body:p.body,current:p.current,cap:p.cap,capTotal:p.cap.reduce((a,b)=>a+b,0)}:null,historyHash:sha(r.history)}});
  const both=cases.every(x=>x.kind==='conditional-replayed'&&x.projection);
  result.correctedReplay={cases,both,sameBody:both&&cases.every(x=>x.projection.body===cases[0].projection.body),sameCurrent:both&&cases.every(x=>JSON.stringify(x.projection.current)===JSON.stringify(cases[0].projection.current)),sameCap:both&&cases.every(x=>JSON.stringify(x.projection.cap)===JSON.stringify(cases[0].projection.cap)),archivedCap:pair.conditionalCeiling};
  check('rerun only affected three sequences with repaired harness; preserve actual replay classifications');
 }
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.inputPins=[...paths].map(([path,blob])=>({path,blob}));console.log('RESULT '+JSON.stringify(result))}
