// C rev54: actual latest main -> full proposed candidate crafts regression.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const local='D:/xpiratez-data-atlas',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',c='3076b82befc80e02c826985befeaf3a3b724b4ab',main='3fc950addc5760a9beef8e44ac138bcdeb4778a5';
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const opts={maxBuffer:192*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},timeout:60000,stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const tree=ref=>new Map(git(['ls-tree','-r','-z',ref,'public']).toString().split('\0').filter(Boolean).map(x=>{const [a,p]=x.split('\t');return [p,a.split(' ')[2]]}));
const bt=tree(base),mt=tree(main),cache=new Map(),pending=new Map(),asyncExec=promisify(execFile);
async function exact(p,h){
 assert(h,p);if(cache.has(h))return cache.get(h);if(pending.has(h))return pending.get(h);
 const task=(async()=>{let b;try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}
 for(const l of [true,false]){if(b)break;try{const x=git([...(l?['-C',local]:[]),'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const r=JSON.parse(stdout);assert.equal(r.sha,h);assert.equal(r.encoding,'base64');b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size);}
 assert.equal(hash(b),h,p);cache.set(h,b);return b;})();
 pending.set(h,task);try{return await task}finally{pending.delete(h)}
}
const planFile='XPZ-C-0001-rev54-whole-candidate-cache-result.json',planBytes=fs.readFileSync(planFile);
assert.equal(hash(planBytes),'68f7d451c38c271a09ea1382c28e6f725a6274ea');const plan=JSON.parse(planBytes);assert.equal(plan.base,base);
const token=plan.token,planned=new Map(plan.blobs.map(x=>[x.path,x]));assert.equal(planned.size,62);assert.equal(plan.rewrites.length,107);assert.equal(plan.main,main);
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
for(const x of plan.mainDelta){assert.equal(hash(effective.get(x.path)),x.base);effective.set(x.path,await exact(x.path,x.newMain));}
for(const x of plan.blobs)assert.equal(hash(effective.get(x.path)),x.effective,x.path);
const overlay=new Map(effective);
for(const [p,bytes] of effective){
 const lines=bytes.toString().split('\n');
 const grouped=new Map();
 for(const e of plan.rewrites.filter(e=>e.from===p)){const k=JSON.stringify([e.line,e.old,e.new]);grouped.set(k,(grouped.get(k)||0)+1)}
 for(const [k,n] of grouped){const [line,from,to]=JSON.parse(k);const s=lines[line-1];assert.equal(s.split(from).length-1,n,p+':'+line);lines[line-1]=s.split(from).join(to)}
 overlay.set(p,Buffer.from(lines.join('\n')));
}
for(const x of plan.blobs)assert.equal(hash(overlay.get(x.path)),x.rollout,x.path);
console.log('OVERLAY '+JSON.stringify({files:overlay.size,rewrites:plan.rewrites.length,planBlob:hash(planBytes),allHashesMatch:true}));
const assets=async p=>{if(!mt.has(p))return null;if(!planned.has(p))assert.equal(mt.get(p),bt.get(p),'untracked candidate change '+p);return exact(p,mt.get(p));};
const craftPath='public/data/crafts-runtime.json.gz',progPath='public/data/progression.json.gz',labelPath='public/data/soldier-research-labels.json.gz';
const {gunzipSync}=await import('node:zlib');
const craftData=JSON.parse(gunzipSync(await assets(craftPath))),id='STR_BIG_BIRD',fixture=craftData.crafts.find(x=>x.id===id);
assert.equal(craftData.crafts.length,96);assert.equal(fixture.soldiers,12);assert.equal(fixture.speedMax,325);assert.equal(fixture.weapons,1);assert.deepEqual(fixture.weaponTypes[0].id,[22,26]);assert.equal(fixture.costBuy,90000);
const planId=fixture.acquisitionPaths.find(x=>x.kind==='buy').researchPlanId;
const planPath='public/data/progression-plans/'+planId[0]+'.json',topicPath='public/data/progression-research.json';
const planTopics=JSON.parse(await assets(planPath)).plans[planId].topics;
const researchTopics=JSON.parse(await assets(topicPath)).topics;
const researchRows=planTopics.map(i=>researchTopics[i]).filter(Boolean);
assert(researchRows.length>0);
const app='public/crafts/app.js',runtime='public/db-runtime.js',html='public/crafts/index.html';
const expectedData=[craftPath,progPath,labelPath,planPath,topicPath].map(p=>({p,blob:mt.get(p)}));assert(expectedData.every(x=>x.blob));
let phase='old',browser,context;
const requests=[],notFound=[],serverErrors=[],pageErrors=[],cacheEvents=[];
const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':p.endsWith('.woff2')?'font/woff2':'application/octet-stream';
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
 let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
 const b=phase==='proposal'&&overlay.has(p)?overlay.get(p):await assets(p);
 if(!b){notFound.push({phase,p});res.writeHead(404).end('not found');return}
 requests.push({phase,p,query:u.search,blob:hash(b)});
 res.writeHead(200,{'content-type':mime(p),'cache-control':p.endsWith('.html')?'no-store':'public, max-age=3600','content-length':b.length});res.end(b);
}catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
const url='http://127.0.0.1:'+server.address().port;
const result={schema:'XPZ_C_REV54_WHOLE_CANDIDATE_CRAFTS_V1',base,main,c,planBlob:hash(planBytes),token,fixture,sourceVersion:'v.o1.1.1',planId,planResearch:researchRows.map(x=>({id:x.id,koName:x.koName,cost:x.cost})),expectedData,checks:[],cases:[],productionChanged:false,actualGameCertified:false,actualProductionCachePolicyTested:false,fullRouteRepeated:false};
const check=s=>{result.checks.push(s);console.log('PASS '+s)};
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
async function probe(){
 const page=await context.newPage(),start=requests.length,initiators=[],consoleErrors=[];
 let client;
 page.on('pageerror',e=>{pageErrors.push({phase,message:e.message});console.log('PAGEERROR '+e.message)});
 page.on('console',e=>{if(e.type()==='error')consoleErrors.push(e.text())});
 try{
  client=await context.newCDPSession(page);await client.send('Network.enable');
  client.on('Network.requestWillBeSent',e=>{const p='public'+new URL(e.request.url).pathname;if([app,runtime,...expectedData.map(x=>x.p)].includes(p))initiators.push({p,url:e.request.url,initiator:e.initiator.url??e.initiator.stack?.callFrames?.[0]?.url??null,type:e.initiator.type})});
  await page.goto(url+'/crafts/',{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#craftTable tbody tr').first().waitFor({timeout:90000});
  const allCount=await page.locator('#craftTable tbody tr').count();assert.equal(allCount,craftData.crafts.length);
  const summary=await page.locator('#summary').innerText();assert.match(summary,/전체 96종/);
  await page.locator('#capacity').selectOption('large');
  const largeCount=await page.locator('#craftTable tbody tr').count();assert.equal(largeCount,craftData.crafts.filter(x=>x.soldiers>=10).length);
  await page.locator('#search').fill(id);const row=page.locator('#craftTable tbody tr[data-id="'+id+'"]');await row.waitFor({timeout:30000});
  await page.waitForFunction(()=>document.querySelector('#craftTable tbody').children.length===1);
  const cells=await row.locator('td').allTextContents();
  const fmt=n=>new Intl.NumberFormat('ko-KR',{maximumFractionDigits:1}).format(n);
  assert.equal(cells[1],fmt(fixture.soldiers));assert.equal(cells[3],fmt(fixture.speedMax));assert.equal(cells[6],fmt(fixture.weapons));assert.equal(cells[9],fmt(fixture.costBuy));assert(cells[0].includes(fixture.id));
  await row.click();await page.locator('#detailDialog[open] #detailBody h2').waitFor({timeout:90000});
  assert.equal(await page.locator('#detailBody h2').innerText(),fixture.koName);
  const detail=await page.locator('#detailBody').innerText();assert.match(detail,/장비 슬롯·무장 용도 상세/);assert.match(detail,/직접 구매/);assert.match(detail,/90,000/);assert.match(detail,/허용 타입 22, 26/);assert.match(detail,/v\.o1\.1\.1/);
  const load=page.locator('#detailBody button.plan-load[data-plan="'+planId+'"]');await load.click();
  const planTable=page.locator('[data-plan-body="'+planId+'"] .plan-table');await planTable.waitFor({timeout:90000});
  const actualPlanRows=await planTable.locator('tbody tr').evaluateAll(rs=>rs.map(r=>[...r.cells].map(c=>c.textContent)));
  assert.equal(actualPlanRows.length,researchRows.length);
  assert.deepEqual(actualPlanRows.map(r=>[r[0],r[1]]),researchRows.map(x=>[x.koName,fmt(x.cost)]));
  await page.locator('#closeDialog').click();assert.equal(await page.locator('#detailDialog').evaluate(e=>e.open),false);
  const ui={allCount,largeCount,summary,cells,detail,actualPlanRows,header:await page.locator('header .eyebrow').textContent()};
  assert.match(ui.header,/v\.o1\.1\.1/);
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>({url:x.name,transferSize:x.transferSize})));
  const all=resources.map(x=>{const u=new URL(x.url);return {p:'public'+u.pathname,query:u.search,transferSize:x.transferSize}});
  const required=[app,runtime];
  for(const p of required){const q=phase==='proposal'?'?v='+token:p===app?'?v=large-db-perf-20261011':'';const h=phase==='proposal'?planned.get(p).rollout:mt.get(p);assert(all.some(x=>x.p===p&&x.query===q),'missing actual module '+p);assert(all.filter(x=>x.p===p).every(x=>x.query===q),'stale module '+p);assert(requests.slice(start).some(x=>x.p===p&&x.query===q&&x.blob===h),'wrong response '+p)}
  assert(requests.slice(start).some(x=>x.p===html&&x.blob===(phase==='proposal'?planned.get(html).rollout:mt.get(html))));
  for(const d of expectedData){
    assert(all.some(x=>x.p===d.p),'missing actual data '+d.p);
    const served=requests.filter(x=>x.p===d.p);
    assert(served.length&&served.every(x=>x.blob===d.blob),'unexpected data '+d.p);
  }
  assert(!all.some(x=>/\/data\/(?:soldiers-modern-index|items-v2-index|research-v2-index|soldier-source-catalog|manufacture-v2-index)\.json/.test(x.p)),'v.o2 cross-version load');
  const cached=all.filter(x=>!planned.has(x.p)&&x.transferSize===0);
  if(phase==='proposal')assert(cached.length>0);
  // Verify actual runtime import instance rather than fetch a separate URL.
  const beforeExtra=requests.length;
  const exported=await page.evaluate(async({q,phase})=>{
   const r=await import('/db-runtime.js'+q);
   const data=await r.loadRuntime('../data/crafts-runtime.json?v=large-db-perf-20261011');
   const {crafts,recipes,events}=data;
   return {exports:Object.keys(r).sort(),craftCount:crafts.length,hasModernData:!!data.researchRules||!!data.itemSupply,fixture:crafts.find(x=>x.id==='STR_BIG_BIRD')};
  },{q:phase==='proposal'?'?v='+token:'',phase});
  assert.deepEqual(exported.fixture,fixture);assert.equal(exported.craftCount,96);assert.equal(exported.hasModernData,false);
  assert.equal(exported.exports.includes('restoreRedWanderingItemEventRoutes'),phase==='proposal');
  assert.equal(requests.length,beforeExtra,'runtime reimport/refetch unexpected');
  const report={phase,ui,uiDigest:digest(ui),exported,initiators,modules:all.filter(x=>required.includes(x.p)),cached,consoleErrors,requests:requests.slice(start)};
  console.log('DETAIL '+JSON.stringify({phase,uiDigest:report.uiDigest,rows:allCount,large:largeCount,planRows:actualPlanRows.length,modules:report.modules,cached:cached.length,consoleErrors}));
  return report;
 }catch(e){console.log('PAGE_FAILURE '+JSON.stringify({phase,error:String(e.message),body:(await page.locator('body').innerText({timeout:1000}).catch(()=>'' )).slice(0,1800),notFound,serverErrors,pageErrors,consoleErrors}));throw e}
 finally{await client?.detach().catch(()=>{});await page.close()}
}
try{
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu']});result.browser=browser.version();context=await browser.newContext();
 const a=await probe();result.cases.push(a);check('latest-main actual craft table, filter, detail and stored research plan verified');
 phase='proposal';const b=await probe();result.cases.push(b);check('whole candidate actual UI imports exact versioned app and changed shared runtime; exact legacy data remains');
 assert.deepEqual(a.ui,b.ui);assert.deepEqual(a.exported.fixture,b.exported.fixture);check('UI identical, legacy data isolated, old cache reused, new runtime export actually instantiated');
 assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);assert.equal(notFound.length,0);assert(result.cases.every(x=>x.consoleErrors.length===0));check('zero browser, server, console and HTTP errors');result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1}
finally{result.requests=requests.length;result.verifiedAssets=cache.size;result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;const out='XPZ-C-0001-rev54-whole-candidate-crafts-'+(result.ok?'result':'failed-'+Date.now())+'.json',bytes=Buffer.from(JSON.stringify(result,null,2)+'\n');fs.writeFileSync(out,bytes,{flag:'wx'});console.log('SAVED '+JSON.stringify({out,blob:hash(bytes),ok:result.ok,checks:result.checks,cases:result.cases.map(x=>({phase:x.phase,uiDigest:x.uiDigest,rows:x.ui.allCount,large:x.ui.largeCount,planRows:x.ui.actualPlanRows.length,cached:x.cached.length})),requests:result.requests,assets:result.verifiedAssets,notFound:result.notFound,error:result.error}));await browser?.close();await new Promise(r=>server.close(r))}
