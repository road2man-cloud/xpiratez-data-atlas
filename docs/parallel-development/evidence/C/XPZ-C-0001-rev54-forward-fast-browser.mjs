// C rev54: browser delivery of exact forward-fast overlay and stale module isolation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const local='D:/xpiratez-data-atlas',repo='road2man-cloud/xpiratez-data-atlas';
const main='3fc950addc5760a9beef8e44ac138bcdeb4778a5',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='acb59a92c1832d812582809bc26e3828f00e67a0',fastNow='970433441735c38380d637410493edee2e185b63',c='84f82219343c4b230685dbef9e70ff18486da3fb';
const core='public/research-v2/forward/forward-core.js',frontier='public/research-v2/forward/incremental-lab-frontier.mjs',app='public/research-v2/forward/forward-app.js',html='public/research-v2/forward/index.html',runtime='public/db-runtime.js';
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const opts={maxBuffer:192*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},timeout:60000,stdio:['pipe','pipe','pipe']};
const git=a=>execFileSync('git',a,opts);
const pin=(r,p)=>git(['rev-parse',r+':'+p]).toString().trim();
const tree=r=>new Map(git(['ls-tree','-r','-z',r,'public']).toString().split('\0').filter(Boolean).map(x=>{const [a,p]=x.split('\t');return [p,a.split(' ')[2]]}));
const bt=tree(base),mt=tree(main),ft=tree(fast),objects=new Map(),inflight=new Map(),ae=promisify(execFile);
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208']).toString().trim().split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before=refs();assert.equal(before['refs/heads/main'],main);assert.equal(before['refs/heads/worker/c-0001'],c);assert.equal(before['refs/heads/worker/a-0003-effective-identity'],base);assert.equal(before['refs/heads/worker/a-0003-forward-fast-20261208'],fastNow);
const comparison=JSON.parse(execFileSync('gh',['api','repos/'+repo+'/compare/'+fast+'...'+fastNow,'--jq','{ahead_by,behind_by,files:[.files[].filename]}'],opts));
assert.equal(comparison.behind_by,0);assert(comparison.files.every(p=>p.startsWith('docs/parallel-development/evidence/A/')));
async function exact(p,h){
 assert(h,p);if(objects.has(h))return objects.get(h);if(inflight.has(h))return inflight.get(h);
 const task=(async()=>{let b;try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}
 for(const l of [true,false]){if(b)break;try{const x=git([...(l?['-C',local]:[]),'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){const {stdout}=await ae('gh',['api','repos/'+repo+'/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const r=JSON.parse(stdout);assert.equal(r.sha,h);b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size)}
 assert.equal(hash(b),h,p);objects.set(h,b);return b})();
 inflight.set(h,task);try{return await task}finally{inflight.delete(h)}
}
const planPath='XPZ-C-0001-rev54-forward-fast-cache-delta-result.json',pb=fs.readFileSync(planPath);
assert.equal(hash(pb),'ba45859b50b0fb3424b7618e471faf17eb8b5071');const plan=JSON.parse(pb);assert.equal(plan.fast,fast);assert.equal(plan.candidate.files,63);
const prevPath='docs/parallel-development/evidence/C/XPZ-C-0001-rev54-whole-candidate-cache-result.json',prevBytes=await exact(prevPath,'68f7d451c38c271a09ea1382c28e6f725a6274ea'),prev=JSON.parse(prevBytes);
const planned=new Map(plan.blobs.map(x=>[x.path,x])),patched=new Map(),rollout=new Map(),token=plan.token;
const roots=new Set(prev.rootEngineBlobs.map(x=>x.path)),bInput=prev.patchInputs.find(x=>x.path.startsWith('docs/'));
for(const p of roots)patched.set(p,await exact(p,bt.get(p)));
for(const x of prev.patchInputs)await exact(x.path,x.blob);
const originalCore=await exact(core,bt.get(core));
const vf={readFileSync(p){const b=patched.get(p)||(p===core?originalCore:p===bInput.path?objects.get(bInput.blob):null);assert(b,p);return b},writeFileSync(p,b){assert(roots.has(p));patched.set(p,Buffer.from(b))}};
for(const name of ['shared','hardened']){const x=prev.patchInputs.find(x=>x.path.endsWith('residence-'+name+'-patch.mjs'));const code=objects.get(x.blob).toString().replace(/^import .*;\r?$/gm,'');vm.runInNewContext(code,{fs:vf,assert,createHash,Buffer,process:{argv:['node',x.path,bInput.path]},console:{log:()=>{}}},{filename:x.path,timeout:10000})}
for(const [p,b] of patched)assert.equal(hash(b),planned.get(p).effective);
async function asset(p){
 if(rollout.has(p))return rollout.get(p);
 const x=planned.get(p);
 if(!x){assert.equal(mt.get(p),ft.get(p),'unplanned tree difference '+p);if(!mt.has(p))return null;return exact(p,mt.get(p))}
 const b=patched.get(p)||await exact(p,x.effective);assert.equal(hash(b),x.effective);
 const lines=b.toString().split('\n'),groups=new Map();for(const e of plan.rewrites.filter(e=>e.from===p)){const k=JSON.stringify([e.line,e.old,e.new]);groups.set(k,(groups.get(k)||0)+1)}
 for(const [k,n] of groups){const [line,from,to]=JSON.parse(k),s=lines[line-1];assert.equal(s.split(from).length-1,n,p);lines[line-1]=s.split(from).join(to)}
 const out=Buffer.from(lines.join('\n'));assert.equal(hash(out),x.rollout,p);rollout.set(p,out);return out
}
const stalePath='docs/parallel-development/evidence/A/forward-fast-20261208/incremental-lab-frontier-v2.mjs',stale=await exact(stalePath,'e82a28e422381fcd213f561e612c74b32512e6c2');
const current=await asset(frontier);assert.notEqual(hash(stale),hash(current));
const requests=[],serverErrors=[],pageErrors=[],consoleErrors=[],notFound=[],cdpResponses=[],checks=[];
let phase='warm',browser,context,client;
const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':'application/octet-stream';
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname==='/probe.html'){res.writeHead(200,{'content-type':'text/html','cache-control':'no-store'}).end('<!doctype html><title>cache probe</title>');return}
 if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
 let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
 const b=phase==='warm'&&p===frontier?stale:await asset(p);
 if(!b){notFound.push({phase,p});res.writeHead(404).end('not found');return}
 const type=mime(p);requests.push({phase,p,query:u.search,blob:hash(b),mime:type});
 res.writeHead(200,{'content-type':type,'cache-control':p.endsWith('.html')?'no-store':'public, max-age=3600','content-length':b.length}).end(b);
}catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const url=p=>'/'+p.slice(7),q='?v='+token;
const result={schema:'XPZ_C_REV54_FORWARD_FAST_BROWSER_V1',main,base,fast,fastNow,c,planBlob:hash(pb),token,staleBlob:hash(stale),currentBlob:hash(current),comparison,checks,productionChanged:false,actualProductionCachePolicyTested:false,fullRouteRepeated:false,finalAdmission:false};
const check=s=>{checks.push(s);console.log('PASS '+s)};
try{
 const {chromium}=createRequire(local+'/package.json')('playwright-core');
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});
 result.browser=browser.version();context=await browser.newContext();const page=await context.newPage();
 page.on('pageerror',e=>pageErrors.push(e.message));page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});
 client=await context.newCDPSession(page);await client.send('Network.enable');
 const cachedIds=new Set();client.on('Network.requestServedFromCache',e=>cachedIds.add(e.requestId));client.on('Network.responseReceived',e=>{const u=new URL(e.response.url);if(u.origin===origin)cdpResponses.push({phase,path:u.pathname,query:u.search,mime:e.response.mimeType,status:e.response.status,fromDiskCache:!!e.response.fromDiskCache,servedFromCache:cachedIds.has(e.requestId)})});
 await page.goto(origin+'/probe.html');
 const oldExports=await page.evaluate(async p=>Object.keys(await import(p)),url(frontier));assert(oldExports.includes('createLabFrontier'));
 assert(requests.some(x=>x.phase==='warm'&&x.p===frontier&&!x.query&&x.blob===hash(stale)));
 phase='stale-control';await page.goto(origin+'/probe.html?second=1');
 assert((await page.evaluate(async p=>Object.keys(await import(p)),url(frontier))).includes('createLabFrontier'));
 assert(!requests.some(x=>x.phase==='stale-control'&&x.p===frontier),'unversioned warm cache did not persist');
 check('prior exact v2 module remains cached at unversioned URL');
 phase='proposal';await page.goto(origin+'/research-v2/forward/',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>document.querySelector('#message')?.textContent.includes('원본 출처 해시 일치'),null,{timeout:120000});
 const first={summary:await page.locator('#summary').innerText(),count:await page.locator('#count').innerText(),message:await page.locator('#message').innerText()};
 assert(first.summary.includes('현재 완료 0개'));result.first=first;
 for(const p of [html,app,core,frontier]){const got=requests.filter(x=>x.phase==='proposal'&&x.p===p);assert.equal(got.length,1,p);assert.equal(got[0].blob,planned.get(p).rollout);assert.equal(got[0].query,p===html?'':q);if(p.endsWith('.mjs'))assert.match(got[0].mime,/javascript/)}
 assert(!requests.some(x=>x.phase==='proposal'&&x.p===frontier&&x.query!==q));
 check('real forward page loads exact versioned v3 core and frontier, JS MIME, no unversioned fetch');
 const inbound=plan.coreInbound.map(x=>({from:x.from,resolved:new URL(x.new,origin+url(x.from)).href}));
 assert.equal(new Set(inbound.map(x=>x.resolved)).size,1);result.inbound=inbound;
 for(const e of plan.coreInbound){const b=await asset(e.from);assert.equal(hash(b),planned.get(e.from).rollout);assert(b.toString().includes(e.new))}
 check('three production importers resolve to same versioned core URL');
 const short=await page.evaluate(async({corePath,runtimePath,token})=>{
   const q='?v='+token,core=await import(corePath+q),runtime=await import(runtimePath+q);
   const raw=await runtime.loadRuntime('../../data/soldiers-modern-index.json'),cat=await runtime.loadRuntime('../../data/soldier-source-catalog.json');
   const data=core.prepareForwardData(raw,cat),index=core.makeForwardIndex(data),s=core.newForwardSession(data);
   const snap=()=>{const w=s.current(),a=core.forwardLabCandidatesFull(index,w),b=core.forwardLabCandidates(index,w);if(JSON.stringify(a)!==JSON.stringify(b))throw Error('candidate mismatch');return {count:b.length,ready:b.filter(core.directlyReady).length,stats:core.forwardLabCandidateStats(index),candidates:b}};
   const initial=snap();const id=initial.candidates.find(x=>core.directlyReady(x)&&x.id==='STR_MAD_SCRIBBLINGS')??initial.candidates.find(core.directlyReady);if(!id)throw Error('no ready research');
   const receipt=s.append(id.step);if(!receipt.ok)throw Error(receipt.reason);const after=snap(),pending=!!s.current().pendingFree;const actions=s.actionCount();s.undo();const undone=snap();
   if(JSON.stringify(initial.candidates)!==JSON.stringify(undone.candidates)||s.actionCount()!==0)throw Error('undo mismatch');
   const again=s.append(id.step);if(!again.ok)throw Error(again.reason);const replay=snap();if(JSON.stringify(after.candidates)!==JSON.stringify(replay.candidates))throw Error('reappend mismatch');
   const pick=({count,ready,stats})=>({count,ready,stats});
   return {id:id.id,actions,pending,initial:pick(initial),after:pick(after),undone:pick(undone),replay:pick(replay),trace:receipt.trace};
 },{corePath:url(core),runtimePath:url(runtime),token});
 result.short=short;assert.equal(short.actions,1);check('one real-rule research step, undo, reappend match full scan in browser');
 assert.equal(requests.filter(x=>x.phase==='proposal'&&x.p===core).length,1);
 assert.equal(requests.filter(x=>x.phase==='proposal'&&x.p===frontier).length,1);
 const cd=cdpResponses.filter(x=>x.phase==='proposal'&&x.path===url(frontier));assert(cd.some(x=>x.status===200&&!x.fromDiskCache&&!x.servedFromCache&&/javascript/.test(x.mime)));
 assert.deepEqual(pageErrors,[]);assert.deepEqual(serverErrors,[]);result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);console.log('FAIL '+result.error)}
finally{result.refsBefore=before;result.refsAfter=refs();result.refsUnchanged=JSON.stringify(result.refsBefore)===JSON.stringify(result.refsAfter);result.requests=requests.filter(x=>[html,app,core,frontier,runtime].includes(x.p));result.cdpResponses=cdpResponses.filter(x=>[url(core),url(frontier)].includes(x.path));result.requestCount=requests.length;result.objectsVerified=objects.size;result.rolloutAssetsVerified=rollout.size;result.notFound=notFound;result.pageErrors=pageErrors;result.consoleErrors=consoleErrors;result.serverErrors=serverErrors;console.log('RESULT '+JSON.stringify(result));await browser?.close();await new Promise(r=>server.close(r));}
if(!result.ok)process.exitCode=1;
