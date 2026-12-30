// C rev54: compare two exact stat projection contracts without repeating forward searches.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const repo='road2man-cloud/xpiratez-data-atlas',local='D:/xpiratez-data-atlas',main='01b9136bc4235d8a04a375acca15a5b1ef0d057c',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='279ff24c01ef2186171f51dfbadb65805881e1bc',c='655b1af4bf3d70d354631d58ccf95d68c4b144a0',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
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
const checks=[],result={schema:'XPZ_C_REV54_MRSHAN_STAT_CONTRACT_V1',main,a,fast,c,pages,refsBefore:before,checks,productionChanged:false,forwardReplayRepeated:false,actualGameCertified:false,finalAdmission:false};
const check=s=>{checks.push(s);console.log('PASS '+s)},data=p=>JSON.parse(exact('public/data/'+p)),eq=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b)),sum=x=>x.reduce((a,b)=>a+b,0);
try{
 assert(vm.runInContext("structuredClone(new Set(['R'])) instanceof Set && structuredClone(new Map()) instanceof Map",ctx));
 const modern=data('soldiers-modern-index.json'),catalog=data('soldier-source-catalog.json'),packed=data('soldier-origin-candidates.json'),raw=gunzipSync(Buffer.from(packed.payload,'base64'));assert.equal(raw.length,packed.byteLength);assert.equal(createHash('sha256').update(raw).digest('hex'),packed.sha256);
 const report=JSON.parse(raw),record=report.records.find(r=>r.profileId==='event:STR_MRSHAN_FIGHTER_EVENT'),source=record.candidates.find(x=>x.id==='37e5e109f6dec5e4017f'),originSources=report.records.map(r=>r.sourceProof).sort((a,b)=>a.id.localeCompare(b.id,'en'));
 assert.equal(sha({rules:modern.meta.source.rules,profiles:modern.profiles,soldiers:modern.soldiers,bonuses:modern.bonuses,transforms:modern.transformations,research:modern.researchRules,missionResearch:modern.missionResearchSources||{},itemIds:catalog.itemIds,originSources}),report.sourceHash);
 modern.originRows=originSources;modern.sourceItemIds=new Set(catalog.itemIds);
 const dep=data('soldier-route-dependency-audit.json'),it=data('soldier-route-iterative-audit.json'),pair=it.findings.find(x=>x.profileId===record.profileId&&x.sourceCandidate===source.id&&x.firstTransformIndex===160&&x.secondTransformIndex===116),first=dep.findings.find(x=>x.id===record.profileId&&x.sourceCandidate===source.id&&x.removedStepIndex===pair.firstTransformIndex);
 const prevBytes=fs.readFileSync('XPZ-C-0001-rev54-mrshan-realm-control-corrected.json');assert.equal(hash(prevBytes),'01c8b0b376a81ddd53b6c8278b6a7eaed58f202f');const prev=JSON.parse(prevBytes);assert(prev.ok&&prev.corrected&&prev.correctedReplay.both);
 const growth=await load('public/soldiers/modern/score-growth-12.js'),score=await load('public/soldiers/modern/score-12.js'),origin=await load('public/soldiers/modern/origin-witness.js'),logic=await load('public/soldiers/modern/logical-research-route.js'),scalar=await load('public/soldiers/modern/career-context-step.js'),keys=['tu','stamina','health','bravery','reactions','firing','throwing','strength','psiStrength','psiSkill','melee','mana'],body=modern.soldiers.find(x=>x.id==='STR_SOLDIER_CHORT'),cache=new Map();
 assert.deepEqual([...keys].sort(),Array.from(score.DISPLAY_STATS).sort());
 const records=[];
 for(const [name,removed] of [['original',[]],['first-training-only',[pair.firstTransformIndex]],['one-training',first.removedIndices],['two-training',pair.removedIndices]]){
  const steps=source.steps.filter((_,i)=>!removed.includes(i)),candidate={...source,steps,transforms:steps.filter(s=>s.type==='transform').map(s=>s.transform)};
  const g=growth.projectCandidateGrowthLimit(record,candidate,modern);assert.equal(g.kind,'conditional-upper-envelope');assert.equal(g.total,pair.conditionalCeiling);
  const r=origin.replayOriginWitness(steps,modern,{requireCompatibleContext:true,birthCache:cache});assert(r.ok&&r.exact&&r.campaignCompatible,r.reason);
  const p=logic.projectReplayedCareer(r.world,modern);assert(p);
  const member=r.world.soldiers.find(x=>x.id==='origin');
  const previous=prev.correctedReplay.cases.find(x=>x.name===name);if(previous){eq(p.current,previous.projection.current);eq(p.cap,previous.projection.cap);assert.equal(p.body,previous.projection.body);}
  eq(keys.map(k=>scalar.scalarGrowth(body,k,member.state.currentStats[k],modern)),p.capRaw);
  const rows=keys.map((k,i)=>({key:k,bodyCap:body.statCaps[k],legacyRaw:g.raw[k],legacyBonus:g.bonus[k],legacyCap:g.stats[k],currentRaw:p.raw[i],currentBonus:p.permanent[i],currentCapRaw:p.capRaw[i],currentCap:p.cap[i],current:p.current[i],delta:g.stats[k]-p.cap[i],rawDelta:g.raw[k]-p.capRaw[i],bonusDelta:g.bonus[k]-p.permanent[i]}));
  assert.equal(sum(rows.map(x=>x.delta)),48);assert(rows.every(x=>x.delta===x.rawDelta+x.bonusDelta));
  records.push({name,actions:steps.length,removed,transforms:candidate.transforms,legacyGrowth:g,legacyReplay:{ok:r.ok,raw:r.raw,bonus:r.bonus,stats:r.stats,total:r.total,exact:r.exact},member:{rank:member.state.rank,commendations:member.commendations,bonusIds:[...member.state.bonusIds],history:[...member.state.history]},projection:{body:p.body,current:p.current,cap:p.cap,raw:p.raw,capRaw:p.capRaw,permanent:p.permanent},rows});
 }
 result.records=records;result.keys=keys;result.bodyCap=body.statCaps;result.growthRules=modern.growthRules;
 assert.equal(records[0].legacyGrowth.total,2133);assert.equal(sum(records[0].projection.cap),2085);assert(records.every(x=>x.rows.every(r=>r.bonusDelta===0)));
 assert(records.every(x=>x.member.rank===records[0].member.rank&&Object.keys(x.member.commendations||{}).length===0));
 check('exact legacy growth projection and current projection on independently replayed witnesses match stored evidence; 48-point delta entirely raw, not bonus');
 const [orig,firstOnly,one,two]=records;
 eq(orig.legacyReplay.raw,source.raw);eq(orig.legacyReplay.stats,source.stats);
 for(const x of [one,two]){eq(x.legacyReplay.raw,firstOnly.legacyReplay.raw);eq(x.legacyReplay.stats,firstOnly.legacyReplay.stats);eq(x.legacyReplay.bonus,firstOnly.legacyReplay.bonus);}
 assert.notEqual(JSON.stringify(orig.legacyReplay.stats),JSON.stringify(one.legacyReplay.stats));eq(one.projection.current,two.projection.current);
 result.ungrownDelta=keys.map((key,i)=>({key,original:orig.projection.current[i],reduced:two.projection.current[i],loss:orig.projection.current[i]-two.projection.current[i]})).filter(x=>x.loss!==0);
 check('legacy original differs from first omission; dependency/iterative proofs compare to already reduced baseline, confirmed exact raw/bonus/stat equality thereafter');
 const growthSrc=exact('public/soldiers/modern/growth-envelope.js').toString(),scoreSrc=exact('public/soldiers/modern/score-growth-12.js').toString(),scalarSrc=exact('public/soldiers/modern/career-context-step.js').toString(),prune=git(['show',a+':tools/audit-soldier-route-pruning.mjs']).toString(),dependencies=git(['show',a+':tools/audit-soldier-route-dependencies.mjs']).toString(),iterative=git(['show',a+':tools/audit-soldier-iterative-pruning.mjs']).toString();
 assert(growthSrc.includes('cap+offset')&&growthSrc.includes('cap+1')&&growthSrc.includes('k==="bravery"?9:5'));
 assert(scoreSrc.includes('const grown=futureGrowth(bounds,state,data)')&&scalarSrc.includes('value+10*Math.floor((c-value)/10)'));
 assert(prune.includes('sameRouteStatVector(proposal,candidate)')&&dependencies.includes('const baseline=verify(removed,null)')&&iterative.includes('const reference=replay(base.steps)'));
 // Controlled alternate legacy projection suppresses BEFORE-transform growth
 // only; final envelope stays unchanged. Execute exact source with one
 // replacement, not a production edit, to distinguish propagated vs final growth.
 const p='public/soldiers/modern/score-growth-12.js',url=base+'soldiers/modern/score-growth-12.js?c-final-only',modified=scoreSrc.replace('const grown=futureGrowth(bounds,state,data);','const grown=bounds;');
 assert.notEqual(modified,scoreSrc);const mod=new vm.SourceTextModule(modified,{context:ctx,identifier:url,initializeImportMeta(meta){meta.url=url}});await mod.link(linker);await mod.evaluate();
 const finalOnly=mod.namespace.projectCandidateGrowthLimit(record,source,modern);
 assert.equal(finalOnly.kind,'conditional-upper-envelope');
 result.finalOnlyControl={sourceBlob:tree.get(p),inMemoryReplacement:'const grown=futureGrowth(bounds,state,data); -> const grown=bounds;',stats:finalOnly.stats,raw:finalOnly.raw,bonus:finalOnly.bonus,total:finalOnly.total,rows:orig.rows.map(r=>({key:r.key,legacy:r.legacyCap,finalOnly:finalOnly.stats[r.key],current:r.currentCap,preTransformGrowth:r.legacyCap-finalOnly.stats[r.key],remainingEnvelopeVsScalar:finalOnly.stats[r.key]-r.currentCap}))};
 assert.equal(sum(result.finalOnlyControl.rows.map(x=>x.preTransformGrowth+x.remainingEnvelopeVsScalar)),48);
 check('executed exact legacy growth code with only pre-transform growth suppressed; partitioned difference from final-body scalar policy');
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.inputPins=[...paths].map(([path,blob])=>({path,blob}));console.log('RESULT '+JSON.stringify(result))}
