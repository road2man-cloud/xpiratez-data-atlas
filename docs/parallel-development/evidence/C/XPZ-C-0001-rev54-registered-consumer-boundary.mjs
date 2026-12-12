// C rev54: scoped branch chronology evidence migration test, exact A module graph.
// A single real archive witness, not a broad search or full archive validation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {createHash,webcrypto} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const repo='road2man-cloud/xpiratez-data-atlas',local='D:/xpiratez-data-atlas',main='01b9136bc4235d8a04a375acca15a5b1ef0d057c',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='279ff24c01ef2186171f51dfbadb65805881e1bc',c='a96c8a4513d060bb57cb1667c26241d48a5e7edd',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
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
const result={schema:'XPZ_C_REV54_REGISTERED_CONSUMER_BOUNDARY_V1',main,a,fast,c,pages,refsBefore:before,checks:[],productionChanged:false,actualGameCertified:false,finalAdmission:false};
const check=t=>{result.checks.push(t);console.log('PASS '+t)};
const data=p=>JSON.parse(exact(p));
try{
const probe=vm.runInContext("structuredClone(new Set()) instanceof Set && structuredClone(new Map()) instanceof Map",ctx);assert(probe);check('same-realm clone control');
const modern=data('public/data/soldiers-modern-index.json'),catalog=data('public/data/soldier-source-catalog.json');
const pack=data('public/research-v2/forward/registered-routes.json');
const registered=await load('public/research-v2/forward/registered-routes.js');
assert.equal(pack.schema,registered.REGISTERED_SCHEMA);
const eligible=pack.routes.filter(r=>r.profileId!=='direct:STR_SOLDIER_PEASANT'&&r.researchTrace?.length>=2&&r.researchTrace[0].added?.length&&r.researchTrace.slice(1).some(t=>t.added?.some(id=>!r.researchTrace[0].added.includes(id)))).sort((a,b)=>a.steps.length-b.steps.length||a.candidateId.localeCompare(b.candidateId));
assert(eligible.length);
const route=structuredClone(eligible[0]);
const first=route.researchTrace[0];
const later=route.researchTrace.slice(1).find(t=>t.added.some(id=>!first.added.includes(id)));
const target=later.added.find(id=>!first.added.includes(id)&&!route.researchTrace.slice(0,route.researchTrace.indexOf(later)).some(t=>t.added.includes(id)));
assert(target);
const genuine={...pack,routes:[route]},forged=structuredClone(genuine),changed=forged.routes[0];
changed.researchTrace[0].added.push(target);
const stale=structuredClone(forged);
changed.routeHash=await registered.registeredRouteHash(forged.sourceHash,changed,forged.schema);
assert.notEqual(changed.routeHash,route.routeHash);
const bound=await registered.bindRegisteredPack(modern,catalog,genuine);
let rejected=false,reason=null;
try{await registered.bindRegisteredPack(modern,catalog,stale)}catch(e){rejected=true;reason=e.message}
assert(rejected);await registered.bindRegisteredPack(modern,catalog,forged);
check('genuine accepted; stale digest rejected; rehashed false discovery trace accepted');
const originalRows=registered.buildRegisteredCoverage(genuine).get(target),mutatedRows=registered.buildRegisteredCoverage(forged).get(target);
assert.equal(originalRows[0].step,later.index+1);assert.equal(mutatedRows[0].step,first.index+1);assert(mutatedRows[0].step<originalRows[0].step);
check('registered coverage reports a false earlier discovery for unchanged action ledger');
const guide=registered.guideRegisteredRoute(bound,route);
const advanced=[];
for(let i=0;i<=later.index;i++){const x=guide.advance();assert(x.ok,(i+1)+': '+x.reason);const world=guide.session.current();advanced.push({step:i+1,active:world.researched.has(target)&&!world.disabled.has(target),researched:world.researched.has(target)})}
assert(!advanced[first.index].researched);assert(advanced[later.index].researched);
check('actual guide replay refutes early discovery and confirms original later discovery');
const forwardApp=exact('public/research-v2/forward/forward-app.js').toString(),forwardHtml=exact('public/research-v2/forward/index.html').toString(),capHtml=exact('public/captains/index.html').toString(),cap=exact('public/all-origin-cap-frontier.js').toString(),catalogJs=exact('public/branch-soldier-catalog.js').toString();
assert(forwardApp.includes('bindRegisteredPack(data,catalog,candidate)')&&forwardApp.includes('coverage=buildRegisteredCoverage(pack)')&&forwardApp.includes("file.text().then(JSON.parse)")&&forwardHtml.includes('forward-app.js'));
assert(capHtml.includes('data-all-origin-cap-frontier')&&capHtml.includes('all-origin-cap-frontier.js')&&cap.includes('archiveEvidence[c.id]?.branchChoices')&&cap.includes('y.excludes.map(label)')&&catalogJs.includes('branch-soldier-results.json.gz'));
check('actual HTML and module consumers linked; captain archive consumer separately identified');
result.witness={packRoutes:pack.routes.length,profile:route.profileId,candidateId:route.candidateId,actions:route.steps.length,target,originalStep:later.index+1,falseStep:first.index+1,originalHash:route.routeHash,forgedHash:changed.routeHash,staleReason:reason,originalRows,mutatedRows,actualReplay:advanced};
result.consumers={forward:{entry:'public/research-v2/forward/index.html',app:'public/research-v2/forward/forward-app.js',actualFunctions:['bindRegisteredPack','buildRegisteredCoverage','guideRegisteredRoute'],browserRun:false},captains:{entry:'public/captains/index.html',module:'public/all-origin-cap-frontier.js',data:'public/data/branch-soldier-results.json.gz',staticOnly:true,distinctSimplifiedArchive:true}};
result.next='Verify geography eligibility and actual target rendering boundary for the selected witness if not already checked; independently assess simplified captain archive producer/consumer semantic contract; do not repeat farmer or guide replay unless pins change. Wait for adopted A candidate for final integration.';
result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.inputPins=[...paths].map(([path,blob])=>({path,blob}));console.log('RESULT '+JSON.stringify(result));if(!result.ok||!result.refsUnchanged)process.exitCode=1;}
