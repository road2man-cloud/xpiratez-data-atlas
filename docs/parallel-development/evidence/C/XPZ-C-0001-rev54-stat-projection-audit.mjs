// C rev54: scoped branch chronology evidence migration test, exact A module graph.
// A single real archive witness, not a broad search or full archive validation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const repo='road2man-cloud/xpiratez-data-atlas',local='D:/xpiratez-data-atlas',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',a='9a79925949952e69f786417b49abe43842498062',fast='d453e897364536fab1c4d254526331b58e3a5143',c='b83674982fbac5a5f747446a80c927df5fa91c07',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=x=>execFileSync('git',x,opts);
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208']).toString().trim().split(/\r?\n/).map(l=>l.split(/\s+/).reverse()));
const before=refs();for(const [k,v] of Object.entries({'main':main,'gh-pages':pages,'worker/c-0001':c,'worker/a-0003-effective-identity':'ba7b60805fe0bb059717d239ad7507fd4175cd45','worker/a-0003-forward-fast-20261208':fast}))assert.equal(before['refs/heads/'+k],v,k);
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
const result={schema:'XPZ_C_REV54_STAT_PROJECTION_AUDIT_V1',candidate:a,checks:[],ok:false};
try{
 const modern=JSON.parse(exact('public/data/soldiers-modern-index.json')),envelope=JSON.parse(exact('public/data/soldier-origin-candidates.json')),bytes=gunzipSync(Buffer.from(envelope.payload,'base64'));
 assert.equal(bytes.length,envelope.byteLength);assert.equal(createHash('sha256').update(bytes).digest('hex'),envelope.sha256);
 const report=JSON.parse(bytes),score=await load('public/soldiers/modern/score-12.js'),growth=await load('public/soldiers/modern/score-growth-12.js'),tie=await load('public/soldiers/modern/origin-route-tiebreak.js');
 const failures={},examples=[],groups=new Map();let valid=0,total=0;
 for(const rec of report.records){for(const c of rec.candidates){total++;try{const d=score.projectCandidateStats(rec,c,modern);valid++;if(rec.profileId==='manufacture:STR_APOSTATE_OF_APOCALYPSE_RECRUITMENT'){const g=growth.projectCandidateGrowthLimit(rec,c,modern);if(g.kind==='conditional-upper-envelope'){const k=g.total;if(!groups.has(k))groups.set(k,[]);groups.get(k).push({id:c.id,finalSoldierType:c.finalSoldierType,growth:g,display:d,steps:c.steps});}}}catch(e){const kind=e.message.split(':')[0];failures[kind]=(failures[kind]||0)+1;if(examples.length<10)examples.push({id:c.id,origin:rec.profileId,error:e.message});}}}
 result.archive={total,valid,failures,examples};
 const pairs=[];for(const [total,cs] of groups)for(const x of cs){const y=cs.find(z=>z.id!==x.id&&!tie.sameRouteStatVector(x,z));if(y){pairs.push({total,a:{id:x.id,body:x.finalSoldierType,vector:x.growth.stats,actions:x.steps.length},b:{id:y.id,body:y.finalSoldierType,vector:y.growth.stats,actions:y.steps.length}});break;}}
 result.pairs=pairs;result.ok=true;
}catch(e){result.error=String(e.stack??e)}finally{result.inputPins=[...paths].map(([path,blob])=>({path,blob}));fs.writeFileSync('XPZ-C-0001-rev54-stat-projection-audit-result.json',JSON.stringify(result,null,2)+'\n');console.log('RESULT '+JSON.stringify(result));}
if(!result.ok)process.exitCode=1;
