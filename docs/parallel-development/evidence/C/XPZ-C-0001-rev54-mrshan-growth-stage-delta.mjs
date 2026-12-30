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
const result={schema:'XPZ_C_REV54_MRSHAN_GROWTH_STAGE_DELTA_V1',main,a,c,refsBefore:before,productionChanged:false,routeReplayRepeated:false};
try{
 const loadData=p=>JSON.parse(exact('public/data/'+p));
 const modern=loadData('soldiers-modern-index.json'),packed=loadData('soldier-origin-candidates.json'),raw=gunzipSync(Buffer.from(packed.payload,'base64'));
 assert.equal(raw.length,packed.byteLength);assert.equal(createHash('sha256').update(raw).digest('hex'),packed.sha256);
 const report=JSON.parse(raw),record=report.records.find(r=>r.profileId==='event:STR_MRSHAN_FIGHTER_EVENT'),candidate=record.candidates.find(x=>x.id==='37e5e109f6dec5e4017f');
 const prevBytes=fs.readFileSync('XPZ-C-0001-rev54-mrshan-stat-contract-result.json'),prev=JSON.parse(prevBytes);assert(prev.ok&&prev.refsUnchanged&&prev.a===a&&prev.finalOnlyControl.total===2123);
 result.priorBlob=hash(prevBytes);
 const p='public/soldiers/modern/score-growth-12.js',src=exact(p).toString();
 const modified=src.replace('const grown=futureGrowth(bounds,state,data);','const grown=bounds;').replace('bounds=futureGrowth(bounds,state,data);','bounds=bounds;');
 assert.notEqual(src,modified);
 const url=base+'soldiers/modern/score-growth-12.js?c-no-growth',mod=new vm.SourceTextModule(modified,{context:ctx,identifier:url,initializeImportMeta(meta){meta.url=url}});await mod.link(linker);await mod.evaluate();
 const noGrowth=mod.namespace.projectCandidateGrowthLimit(record,candidate,modern);
 assert.equal(noGrowth.kind,'conditional-upper-envelope');
 result.noGrowth=noGrowth;
 const rows=prev.finalOnlyControl.rows.map(r=>{
  const beforeFinal=noGrowth.stats[r.key],floor=Math.max(beforeFinal,r.current);
  assert(r.finalOnly>=floor,r.key);
  return {...r,beforeFinal,aboveScalarBeforeFinal:floor-r.current,finalGrowthBeyondFloor:r.finalOnly-floor}
 });
 const sum=k=>rows.reduce((s,r)=>s+r[k],0);
 result.rows=rows;result.partition={preTransformGrowth:sum('preTransformGrowth'),aboveScalarBeforeFinal:sum('aboveScalarBeforeFinal'),finalGrowthBeyondFloor:sum('finalGrowthBeyondFloor'),total:sum('preTransformGrowth')+sum('aboveScalarBeforeFinal')+sum('finalGrowthBeyondFloor')};
 assert.equal(result.partition.total,48);
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.inputPins=[...paths].map(([path,blob])=>({path,blob}));console.log('RESULT '+JSON.stringify(result))}
