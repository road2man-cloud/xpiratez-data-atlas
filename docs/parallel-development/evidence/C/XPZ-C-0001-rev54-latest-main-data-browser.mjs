// C rev54: actual old hardened -> latest-main data-module browser delivery only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const local='D:/xpiratez-data-atlas',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',c='8b2334527147460bf1d197001192337554bf8742';
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const opts={maxBuffer:192*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},timeout:60000,stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const tree=ref=>new Map(git(['ls-tree','-r','-z',ref,'public']).toString().split('\0').filter(Boolean).map(x=>{const [a,p]=x.split('\t');return [p,a.split(' ')[2]]}));
const bt=tree(base),cache=new Map(),pending=new Map(),asyncExec=promisify(execFile);
async function exact(p,h){
 assert(h,p);if(cache.has(h))return cache.get(h);if(pending.has(h))return pending.get(h);
 const task=(async()=>{let b;try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}
 for(const l of [true,false]){if(b)break;try{const x=git([...(l?['-C',local]:[]),'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const r=JSON.parse(stdout);assert.equal(r.sha,h);assert.equal(r.encoding,'base64');b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size);}
 assert.equal(hash(b),h,p);cache.set(h,b);return b;})();
 pending.set(h,task);try{return await task}finally{pending.delete(h)}
}
const planFile='XPZ-C-0001-rev54-latest-main-import-graph-result.json',planBytes=fs.readFileSync(planFile);
assert.equal(hash(planBytes),'63e2ebc7ae6f68bf1ab2ed87df58ed65f2dea6a3');const plan=JSON.parse(planBytes);assert.equal(plan.base,base);
const token=plan.token,planned=new Map(plan.blobs.map(x=>[x.path,x]));assert.equal(planned.size,47);assert.equal(plan.rewrites.length,76);
const priorBytes=fs.readFileSync('XPZ-C-0001-rev53-hardened-import-graph-result.json');assert.equal(hash(priorBytes),'41288e13cbe807b52c52b7ccba39d08b63754f93');const prior=JSON.parse(priorBytes);const priorPlanned=new Map(prior.blobs.map(x=>[x.path,x]));
const mode=process.argv[2];assert(['coverage','soldier'].includes(mode));
const old=new Map(),effective=new Map();
for(let i=0;i<plan.blobs.length;i+=6)await Promise.all(plan.blobs.slice(i,i+6).map(async x=>{assert.equal(bt.get(x.path),x.before);old.set(x.path,await exact(x.path,x.before));}));
for(const [p,b] of old)effective.set(p,b);
for(const x of plan.patchInputs)await exact(x.path,x.blob);
const bInput=plan.patchInputs.find(x=>x.path.startsWith('docs/'));
const roots=new Set(plan.rootEngineBlobs.map(x=>x.path));
const virtualFs={readFileSync(p){const b=effective.get(p)||(p===bInput.path?cache.get(bInput.blob):null);assert(b,p);return b},writeFileSync(p,b){assert(roots.has(p),p);effective.set(p,Buffer.from(b))}};
const forward='public/research-v2/forward/forward-core.js';assert.equal(hash(effective.get(forward)),'229444f907104e9767b6c16a2f77a59d1f44e639');
for(const name of ['shared','hardened']){
 const x=plan.patchInputs.find(x=>x.path.endsWith('residence-'+name+'-patch.mjs'));
 const src=cache.get(x.blob).toString().replace(/^import .*;\r?$/gm,'');
 vm.runInNewContext(src,{fs:virtualFs,assert,createHash,Buffer,process:{argv:['node',x.path,bInput.path]},console},{filename:x.path,timeout:10000});
}
function buildOverlay(p,src){
 const out=new Map();
 for(const x of p.blobs){
  assert.equal(hash(src.get(x.path)),x.effective,x.path);
  const lines=src.get(x.path).toString().split('\n'),grouped=new Map();
  for(const e of p.rewrites.filter(e=>e.from===x.path)){const k=JSON.stringify([e.line,e.old,e.new]);grouped.set(k,(grouped.get(k)||0)+1)}
  for(const [k,n] of grouped){const [line,from,to]=JSON.parse(k);const s=lines[line-1];assert.equal(s.split(from).length-1,n,x.path+':'+line);lines[line-1]=s.split(from).join(to)}
  const b=Buffer.from(lines.join('\n'));assert.equal(hash(b),x.rollout,x.path);out.set(x.path,b);
 }
 return out;
}
const oldOverlay=buildOverlay(prior,effective);
for(const x of plan.mainDelta){assert.equal(hash(effective.get(x.path)),x.base);effective.set(x.path,await exact(x.path,x.newMain))}
const overlay=buildOverlay(plan,effective);
console.log('OVERLAYS '+JSON.stringify({old:oldOverlay.size,new:overlay.size,oldURLs:prior.rewrites.length,newURLs:plan.rewrites.length,exact:true}));
const assets=async p=>bt.has(p)?exact(p,bt.get(p)):null;
const seed='public/soldiers/modern/precomputed-research-seeds-v10.js',direct='public/data/soldier-career-normalized-v1-direct.js',career='public/branch-soldier-atlas-career.js',logical='public/soldiers/modern/logical-research-route.js',tech='public/tech-v2.js',comparison='public/soldiers/modern/comparison-main.js';
const seedOldQuery='?v=20',directOldQuery='?v=20261202-alt4-forward-10';
function parseExport(bytes,k){const s=bytes.toString(),a=s.match(new RegExp('(?:^|\\n)export const '+k+'\\s*=\\s*'));assert(a,k);let x=s.slice(a.index+a[0].length).trim();const next=x.search(/;\s*(?:\r?\n)export const /);if(next>=0)x=x.slice(0,next);else x=x.replace(/;\s*$/,'');return JSON.parse(x)}
function seedSummary(bytes){const a=parseExport(bytes,'RESEARCH_SEED_PACK');return {digest:digest(a),rows:Object.keys(a.rows).length,rowDigest:digest(a.rows),targetsDigest:digest(a.targets),prefixDigest:digest(a.prefixIndex),metadata:a.sourceMetadataSha256,seedExpansion:digest(a.seedExpansion),careerResearchScan:digest(a.careerResearchScan)}}
function directSummary(bytes){const a=parseExport(bytes,'directCareerRows'),k=Object.keys(a)[0],v=a[k];assert.equal(Object.keys(a).length,1);return {digest:digest(a),metadata:parseExport(bytes,'directCareerMetadata'),key:k,hash:v.hash,origin:v.origin,body:v.body,order:v.order,kind:v.kind,actions:v.actions.length,actionsDigest:digest(v.actions),repairDigest:digest(v.repairChanges),cloudAttempts:digest(v.extensionReplay.cloudAttempts),actualGameCertified:v.actualGameCertified,finalAdmission:v.finalAdmission}}
const expected={old:{seed:seedSummary(old.get(seed)),direct:directSummary(old.get(direct))},proposal:{seed:seedSummary(effective.get(seed)),direct:directSummary(effective.get(direct))}};
assert.equal(expected.old.seed.rowDigest,expected.proposal.seed.rowDigest);
assert.equal(expected.old.seed.prefixDigest,expected.proposal.seed.prefixDigest);
assert.equal(expected.old.direct.actionsDigest,expected.proposal.direct.actionsDigest);
assert.notEqual(expected.old.seed.digest,expected.proposal.seed.digest);
assert.notEqual(expected.old.direct.digest,expected.proposal.direct.digest);
let phase='old',browser,context;
const requests=[],notFound=[],serverErrors=[],pageErrors=[],cacheEvents=[];
const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':p.endsWith('.woff2')?'font/woff2':'application/octet-stream';
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
 let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
 const b=(phase==='proposal'?overlay:oldOverlay).get(p)??await assets(p);
 if(!b){notFound.push({phase,p});res.writeHead(404).end('not found');return}
 requests.push({phase,p,query:u.search,blob:hash(b)});
 res.writeHead(200,{'content-type':mime(p),'cache-control':p.endsWith('.html')?'no-store':'public, max-age=3600','content-length':b.length});res.end(b);
}catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
const url='http://127.0.0.1:'+server.address().port;
const result={schema:'XPZ_C_REV54_LATEST_DATA_BROWSER_V1',mode,base,c,main:plan.main,oldPlanBlob:hash(priorBytes),planBlob:hash(planBytes),expected,checks:[],cases:[],productionChanged:false,actualGameCertified:false,actualProductionCachePolicyTested:false,fullRouteRepeated:false,recordAdmissionReplayed:false};
const check=s=>{result.checks.push(s);console.log('PASS '+s)};
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
async function probe(){
 const page=await context.newPage();page.on('pageerror',e=>{pageErrors.push({phase,message:e.message});console.log('PAGEERROR '+e.message)});
 const start=requests.length;
 let client;const initiators=[];
 try{
  client=await context.newCDPSession(page);await client.send('Network.enable');
  client.on('Network.requestWillBeSent',e=>{const p='public'+new URL(e.request.url).pathname;if([seed,direct,career,logical,tech,comparison].includes(p)){initiators.push({p,url:e.request.url,type:e.initiator.type,initiatorUrl:e.initiator.url??e.initiator.stack?.callFrames?.[0]?.url??null})}});
  let ui;
  if(mode==='coverage'){
   await page.goto(url+'/research-v2/',{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>document.querySelector('#status')?.dataset.state==='validated'&&document.querySelector('#stored-route-filter')?.disabled===false,null,{timeout:120000});
   await page.locator('#search').fill('STR_JACKSTOWN_SCOUTING');
   const row=page.locator('#rows tr[data-id="STR_JACKSTOWN_SCOUTING"]');await row.waitFor({timeout:30000});
   ui=await page.evaluate(()=>({status:document.querySelector('#status').textContent,row:document.querySelector('#rows tr[data-id="STR_JACKSTOWN_SCOUTING"]').textContent,filterDisabled:document.querySelector('#stored-route-filter').disabled,detailHidden:document.querySelector('#detail').hidden}));
   assert.match(ui.status,/현재 재생·게임 인증 아님/);assert.match(ui.row,/확보/);assert(ui.detailHidden);
  }else{
   // Select only birth rows: load actual dependency graph, do not rerun ALT4
   // or any expensive automatic research path.
   await page.goto(url+'/soldiers/modern/?routeStatus=birth&metric=birthMin',{waitUntil:'domcontentloaded',timeout:120000});
   await page.waitForFunction(()=>['validated','partial','rejected','error'].includes(document.querySelector('#originMaxima')?.dataset.validation),null,{timeout:150000});
   const validation=await page.locator('#originMaxima').getAttribute('data-validation');
   if(['validated','partial'].includes(validation))await page.waitForFunction(()=>['loaded','partial'].includes(document.querySelector('#rowCount')?.dataset.routeStatus),null,{timeout:150000});
   ui=await page.evaluate(()=>({validation:document.querySelector('#originMaxima').dataset.validation,routeStatus:document.querySelector('#routeStatus').value,metric:document.querySelector('#metric').value,tableState:document.querySelector('#rowCount').dataset.routeStatus??null,rowCount:document.querySelector('#rowCount').textContent,catalogStatus:document.querySelector('#catalogStatus').textContent,errors:document.querySelector('#routeErrors').textContent,rows:document.querySelectorAll('#originTable tbody tr').length}));
   console.log('SOLDIER_UI '+JSON.stringify(ui));assert.equal(ui.validation,'validated');assert.equal(ui.routeStatus,'birth');assert.equal(ui.metric,'birthMin');assert(['loaded','partial'].includes(ui.tableState));assert(ui.rows>0);
  }
  // Capture real UI initiated resources BEFORE explicit verification imports.
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>({url:x.name,transferSize:x.transferSize})));
  const all=resources.map(x=>{const u=new URL(x.url);return {p:'public'+u.pathname,query:u.search,transferSize:x.transferSize}});
  const required=mode==='coverage'?[tech,seed]:[comparison,career,logical,seed,direct];
  const q=p=>phase==='proposal'?'?v='+token:p===seed?seedOldQuery:p===direct?directOldQuery:'?v='+prior.token;
  for(const p of required)assert(all.some(x=>x.p===p&&x.query===q(p)),'not loaded by real page: '+p+' '+q(p));
  const checked=all.filter(x=>required.includes(x.p));
  assert(checked.every(x=>x.query===q(x.p)),'stale/mixed URL on real page');
  for(const p of required){
   const expectedHash=phase==='proposal'?planned.get(p).rollout:priorPlanned.has(p)?priorPlanned.get(p).rollout:bt.get(p);
   assert(requests.slice(start).some(x=>x.p===p&&x.query===q(p)&&x.blob===expectedHash),'exact real HTTP response absent '+p);
  }
  // Read already instantiated module exports (same URLs); proof of delivered
  // content, not another independent URL or execution of old route ledgers.
  const beforeExtra=requests.length;
  const exports=await page.evaluate(async({seedUrl,directUrl,mode})=>{
   const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v))))).map(x=>x.toString(16).padStart(2,'0')).join('');
   const {RESEARCH_SEED_PACK:a}=await import(seedUrl);
   const seed={digest:await digest(a),rows:Object.keys(a.rows).length,rowDigest:await digest(a.rows),targetsDigest:await digest(a.targets),prefixDigest:await digest(a.prefixIndex),metadata:a.sourceMetadataSha256,seedExpansion:await digest(a.seedExpansion),careerResearchScan:await digest(a.careerResearchScan)};
   if(mode==='coverage')return {seed};
   const {directCareerRows:b,directCareerMetadata:metadata}=await import(directUrl),k=Object.keys(b)[0],v=b[k];
   return {seed,direct:{digest:await digest(b),metadata,key:k,hash:v.hash,origin:v.origin,body:v.body,order:v.order,kind:v.kind,actions:v.actions.length,actionsDigest:await digest(v.actions),repairDigest:await digest(v.repairChanges),cloudAttempts:await digest(v.extensionReplay.cloudAttempts),actualGameCertified:v.actualGameCertified,finalAdmission:v.finalAdmission}};
  },{seedUrl:'/'+seed.slice(7)+q(seed),directUrl:'/'+direct.slice(7)+q(direct),mode});
  assert.deepEqual(exports.seed,expected[phase].seed);if(mode==='soldier')assert.deepEqual(exports.direct,expected[phase].direct);
  assert(!requests.slice(beforeExtra).some(x=>[seed,direct].includes(x.p)),'verification import caused new fetch instead of using actual module');
  const cachedUnaffected=all.filter(x=>!planned.has(x.p)&&x.transferSize===0);
  if(phase==='proposal')assert(cachedUnaffected.length>0,'warm cache reuse unproven');
  const actual=all.filter(x=>planned.has(x.p));
  console.log('DETAIL '+JSON.stringify({phase,ui,checked,initiators,exports,cachedUnaffected:cachedUnaffected.length}));
  return {phase,ui,checked,initiators,exports,cachedUnaffected,actual,requests:requests.slice(start).filter(x=>required.includes(x.p))};
 }catch(e){console.log('PAGE_FAILURE '+JSON.stringify({phase,error:String(e.message),body:(await page.locator('body').innerText({timeout:1000}).catch(()=>'' )).slice(0,1200),notFound,serverErrors,pageErrors}));throw e}
 finally{await client?.detach().catch(()=>{});await page.close()}
}
try{
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});result.browser=browser.version();context=await browser.newContext();
 const a=await probe();result.cases.push(a);check('old hardened real page loaded pinned modules and exports');
 phase='proposal';const b=await probe();result.cases.push(b);check('new real page loaded exact latest module URLs and exports, old cache preserved');
 assert.deepEqual(a.ui,b.ui);assert.equal(a.exports.seed.rowDigest,b.exports.seed.rowDigest);assert.equal(a.exports.seed.prefixDigest,b.exports.seed.prefixDigest);assert.notEqual(a.exports.seed.digest,b.exports.seed.digest);
 if(mode==='soldier'){assert.equal(a.exports.direct.actionsDigest,b.exports.direct.actionsDigest);assert.notEqual(a.exports.direct.cloudAttempts,b.exports.direct.cloudAttempts)}
 check('unchanged visible scoped UI and action data; updated progress metadata actually delivered');
 assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);check('no browser page or server errors');result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1}
finally{result.requests=requests.length;result.verifiedAssets=cache.size;result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;const out='XPZ-C-0001-rev54-latest-main-data-browser-'+mode+(result.ok?'-result.json':'-failed-'+Date.now()+'.json');const bytes=Buffer.from(JSON.stringify(result,null,2)+'\n');fs.writeFileSync(out,bytes,{flag:'wx'});console.log('SAVED '+JSON.stringify({out,blob:hash(bytes),ok:result.ok,checks:result.checks,cases:result.cases.map(x=>({phase:x.phase,ui:x.ui,checked:x.checked.length,cached:x.cachedUnaffected.length})),requests:result.requests,assets:result.verifiedAssets,notFound:result.notFound,error:result.error}));await browser?.close();await new Promise(r=>server.close(r))}
