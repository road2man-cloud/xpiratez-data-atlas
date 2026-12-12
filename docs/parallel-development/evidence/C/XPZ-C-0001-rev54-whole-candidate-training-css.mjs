// C rev54: actual latest main -> whole candidate training navigation and mobile CSS.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const local='D:/xpiratez-data-atlas',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',c='069263b392e01cb2351f109bf8ca321aabef1f8c',main='3fc950addc5760a9beef8e44ac138bcdeb4778a5';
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
const dataPath='public/data/soldiers-modern-index.json',gzipPath=dataPath+'.gz';
const {gunzipSync}=await import('node:zlib');
const data=JSON.parse(gunzipSync(await assets(gzipPath)));
const id='STR_BASIC_FIREARMS_TRAINING',profileId='event:STR_START_COUNTRY_NIGERIA_EVENT';
const rule=data.transformations.find(x=>x.id===id),profile=data.profiles.find(x=>x.id===profileId);
assert(rule&&profile);assert.deepEqual(rule.requires,[id]);assert.deepEqual(rule.requiredItems,{});assert.equal(rule.cost,5000);assert.equal(rule.recoveryTime,7);assert(rule.allowedSoldierTypes.includes(profile.soldierType));
const fixture={id,name:rule.koName,profileId,profileName:profile.sourceKoName,body:profile.soldierType,requires:rule.requires,items:rule.requiredItems,cost:rule.cost,transferTime:rule.transferTime,recoveryTime:rule.recoveryTime,flat:rule.flatOverallStatChange,trait:rule.traitStats,fixed:rule.fixedEffectiveDelta,forbidden:rule.forbiddenPreviousTransformations};
const css='public/branch-soldier-atlas-table.css',training='public/trainings/index.html',legacy='public/soldiers/index.html',modern='public/soldiers/modern/index.html',mainModule='public/soldiers/modern/comparison-main.js',career='public/branch-soldier-atlas-career.js',acq='public/soldiers/modern/acquisition-tech-view.js',logical='public/soldiers/modern/logical-research-route.js',runtime='public/db-runtime.js';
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
const result={schema:'XPZ_C_REV54_WHOLE_CANDIDATE_TRAINING_CSS_V1',base,main,c,token,planBlob:hash(planBytes),fixture,dataBlob:mt.get(gzipPath),checks:[],cases:[],productionChanged:false,actualGameCertified:false,actualProductionCachePolicyTested:false,fullRouteRepeated:false};
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
const check=x=>{result.checks.push(x);console.log('PASS '+x)};
const pathname=p=>p.endsWith('index.html')?'/'+p.slice(7,-10):'/'+p.slice(7);
const newQuery='?v='+token;
function verifyDocs(start,paths){
 for(const p of paths){const h=phase==='proposal'?planned.get(p).rollout:mt.get(p);assert(requests.slice(start).some(x=>x.p===p&&x.blob===h),'missing actual document '+p)}
}
function paramsMatch(url,expect){const u=new URL(url);assert.equal(u.pathname,'/soldiers/modern/');for(const [k,v] of Object.entries(expect))assert.equal(u.searchParams.get(k),v,k);return u}
async function directNavigation(){
 // An independent context deliberately stops at the modern document request:
 // verifies the real legacy HTML redirect without a second costly table replay.
 const ctx=await browser.newContext(),page=await ctx.newPage(),start=requests.length;
 let hit=null;
 try{
  await page.route('**/soldiers/modern/**',async r=>{if(r.request().isNavigationRequest()){hit=r.request().url();await r.abort();}else await r.continue()});
  const q=new URLSearchParams();q.append('training',id);q.append('training','STR_PROUD_WARRIOR');q.set('trainingDetail',id);q.set('profile',profileId);q.set('metric','birthMin');q.set('min_tu','45');q.set('dataset','transformations');q.set('q','fixture');
  await page.goto(url+'/soldiers/?'+q.toString(),{waitUntil:'commit',timeout:30000}).catch(e=>{if(!/ERR_ABORTED|interrupted/i.test(e.message))throw e});
  for(let i=0;i<100&&!hit;i++)await new Promise(r=>setTimeout(r,100));
  assert(hit,'legacy document did not navigate');
  const u=paramsMatch(hit,{training:id+',STR_PROUD_WARRIOR',profile:profileId,metric:'birthMin',min_tu:'45',dataset:'transformations',q:'fixture'});
  assert.equal(u.searchParams.get('trainingDetail'),phase==='proposal'?id:null);
  verifyDocs(start,[legacy]);
  return {target:u.pathname+u.search,trainingDetail:u.searchParams.get('trainingDetail'),stoppedBeforeModernDocument:true,served:requests.slice(start)};
 }finally{await ctx.close()}
}
async function measure(page,width){
 await page.setViewportSize({width,height:900});
 return page.evaluate(()=>{
  const row=document.querySelector('#originTable tbody tr[data-origin-id]'),head=document.querySelector('#originTable thead tr');
  const one=e=>{const c=getComputedStyle(e),b=e.getBoundingClientRect();return {text:e.textContent.trim(),display:c.display,position:c.position,left:c.left,minWidth:c.minWidth,width:c.width,maxWidth:c.maxWidth,rectWidth:b.width,zIndex:c.zIndex}};
  return {viewport:innerWidth,media600:matchMedia('(max-width:600px)').matches,media640:matchMedia('(max-width:640px)').matches,origin:one(row.querySelector('.sticky-origin')),originHead:one(head.querySelector('.sticky-origin')),body:one(row.querySelector('.sticky-body')),bodyHead:one(head.querySelector('.sticky-body')),rowId:row.dataset.originId,rowKey:row.dataset.routeKey,tableWidth:document.querySelector('#originTable').getBoundingClientRect().width};
 });
}
async function probe(){
 const page=await context.newPage({}),start=requests.length,nav=[],consoleErrors=[],initiators=[];
 let client;page.on('pageerror',e=>{pageErrors.push({phase,message:e.message});console.log('PAGEERROR '+e.message)});
 page.on('console',e=>{if(e.type()==='error')consoleErrors.push(e.text())});
 page.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===page.mainFrame())nav.push(r.url())});
 try{
  await page.setViewportSize({width:620,height:900});
  client=await context.newCDPSession(page);await client.send('Network.enable');
  client.on('Network.requestWillBeSent',e=>{const p='public'+new URL(e.request.url).pathname;if([css,mainModule,career,acq,logical,runtime].includes(p))initiators.push({p,url:e.request.url,type:e.initiator.type,initiator:e.initiator.url??e.initiator.stack?.callFrames?.[0]?.url??null})});
  const q=new URLSearchParams({training:id,origin:'profile:'+profileId});
  await page.goto(url+'/trainings/?'+q.toString(),{waitUntil:'commit',timeout:90000}).catch(e=>{if(!/ERR_ABORTED|interrupted/i.test(e.message))throw e});
  await page.waitForURL('**/soldiers/modern/**',{waitUntil:'domcontentloaded',timeout:120000});
  const reached=nav.find(u=>new URL(u).pathname==='/soldiers/modern/');
  assert(reached,'no real modern nav');const u=paramsMatch(reached,{training:id,profile:profileId});assert.equal(u.searchParams.get('trainingDetail'),phase==='proposal'?id:null);
  const middle=nav.find(u=>new URL(u).pathname==='/soldiers/');assert(middle,'no intermediate document');
  const m=new URL(middle);assert.equal(m.searchParams.get('training'),id);assert.equal(m.searchParams.get('profile'),profileId);assert.equal(m.searchParams.get('trainingDetail'),phase==='proposal'?id:null);
  verifyDocs(start,[training,legacy,modern]);
  await page.waitForFunction(p=>document.querySelector('#origin')?.value===p&&document.querySelector('#originTable thead th.sticky-origin')&&document.querySelector('#rowCount')?.dataset.routeStatus,profileId,{timeout:150000});
  assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  const chip=page.locator('#training').locator('..').locator('button.route-multi-chip[title="'+id+'"]');
  assert.equal(await chip.count(),1);
  let detail=null;
  if(phase==='proposal'){
   await page.locator('#routeResearchDialog[open]').waitFor({timeout:90000});
   assert.equal(await page.locator('#routeResearchTitle').textContent(),rule.koName+' · 훈련 연구경로');
  }else{
   // Wait for the initial post-render yield that would invoke showTrainingResearch.
   await page.waitForFunction(()=>document.querySelector('#rowCount')?.dataset.routeStatus==='loaded'||document.querySelector('#rowCount')?.dataset.routeStatus==='partial'||document.querySelector('#catalogStatus')?.textContent.includes('기존 원장 집계'),null,{timeout:120000});
   assert.equal(await page.locator('#routeResearchDialog').evaluate(e=>e.open),false);
  }
  // Use the real controls and their normal event handlers to select birth-only
  // display while the dialog is open (or immediately after old initialization).
  // This avoids automatically running expensive unrelated career rows.
  await page.evaluate(trainingId=>{
   const sel=document.querySelector('#routeStatus');sel.value='birth';sel.dispatchEvent(new Event('change',{bubbles:true}));
   const chip=document.querySelector('#training').parentElement.querySelector('button.route-multi-chip[title="'+trainingId+'"]');if(!chip)throw Error('training filter chip missing');chip.click();
  },id);
  if(phase==='proposal'){
   const host='#routeResearchContent [data-training-chronology-output]';
   await page.waitForFunction(s=>{const e=document.querySelector(s);return e&&e.dataset.logicalResearchStatus&&e.dataset.logicalResearchStatus!=='loading'},host,{timeout:150000});
   await page.locator('#routeResearchContent details').last().locator('summary').click();
   detail=await page.evaluate(s=>{
    const e=document.querySelector(s),content=document.querySelector('#routeResearchContent'),ledger=e.querySelector('[data-canonical-chronology] ol');
    return {title:document.querySelector('#routeResearchTitle').textContent,status:e.dataset.logicalResearchStatus,chronology:e.textContent,notice:content.querySelector('section p')?.textContent,ledger:ledger?[...ledger.children].map(x=>x.textContent):[],milestones:[...e.querySelectorAll('[data-milestone-status]')].map(x=>({status:x.dataset.milestoneStatus,text:x.textContent})),raw:Object.fromEntries([...content.querySelectorAll('details .table-wrap tbody tr')].map(x=>[x.cells[0].textContent,x.cells[1].textContent])),rawText:content.querySelector('details')?.textContent};
   },host);
   console.log('TRAINING_DETAIL '+JSON.stringify({status:detail.status,actions:detail.ledger.length,notice:detail.notice,milestones:detail.milestones,raw:detail.raw}));
   assert(['conditional-replayed','unresolved'].includes(detail.status));
   assert.match(detail.notice,/실제 시술·소비/);
   assert(detail.raw['직접 선행 연구'].includes(id));assert.equal(detail.raw['필수 재료'],'없음');assert.equal(detail.raw['비용'],String(rule.cost));assert.equal(detail.raw['이송 시간 (규칙값)'],String(rule.transferTime));assert.equal(detail.raw['회복 시간 (규칙값)'],String(rule.recoveryTime));
   assert(detail.raw['허용 병종'].includes(profile.soldierType));assert(detail.raw['금지 이전 변신'].includes('STR_CAREER_SOLDIER'));
   assert(detail.raw['고정 능력치 변화'].includes(': 3')&&detail.raw['고정 능력치 변화'].includes(': 10'));assert(detail.raw['고정 영구 특성 변화'].includes(': 1'));
   if(detail.status==='conditional-replayed'){assert(detail.ledger.length>0);assert(detail.milestones.length===1&&detail.milestones[0].status==='ready');assert.match(detail.chronology,/미인증/)}else assert.match(detail.chronology,/미해결/);
   await page.locator('#routeResearchClose').click();assert.equal(await page.locator('#routeResearchDialog').evaluate(e=>e.open),false);
  }
  await page.waitForFunction(()=>['loaded','partial'].includes(document.querySelector('#rowCount')?.dataset.routeStatus),null,{timeout:150000});
  await page.locator('#originTable tbody tr[data-origin-id="'+profileId+'"]').waitFor({state:'attached',timeout:30000});
  const ui=await page.evaluate(()=>({validation:document.querySelector('#originMaxima').dataset.validation,routeStatus:document.querySelector('#routeStatus').value,metric:document.querySelector('#metric').value,origin:document.querySelector('#origin').value,rows:[...document.querySelectorAll('#originTable tbody tr[data-route-key]')].map(r=>({key:r.dataset.routeKey,origin:r.dataset.originId,body:r.dataset.bodyId,status:r.dataset.careerStatus})),tableStatus:document.querySelector('#rowCount').dataset.routeStatus,errors:document.querySelector('#routeErrors').textContent,rowCount:document.querySelector('#rowCount').textContent}));
  assert.equal(ui.validation,'validated');assert.equal(ui.routeStatus,'birth');assert.equal(ui.metric,'birthMin');assert.equal(ui.origin,profileId);assert.equal(ui.tableStatus,'loaded');assert.equal(ui.errors,'');assert.equal(ui.rows.length,1);assert.equal(ui.rows[0].key,'birth:'+profileId);
  const mobile=await measure(page,620),desktop=await measure(page,1000);
  console.log('CSS '+JSON.stringify({phase,mobile,desktop}));
  assert.equal(mobile.media640,true);assert.equal(mobile.media600,false);
  assert.equal(mobile.origin.display,phase==='proposal'?'table-cell':'none');assert.equal(mobile.originHead.display,mobile.origin.display);
  if(phase==='proposal'){assert(mobile.origin.rectWidth>0);assert.equal(mobile.origin.minWidth,'110px');assert.equal(mobile.body.position,'static');assert.equal(mobile.body.minWidth,'85px');assert.equal(mobile.bodyHead.left,'auto')}
  else assert.equal(mobile.origin.rectWidth,0);
  assert.equal(desktop.media640,false);assert.equal(desktop.origin.display,'table-cell');assert.equal(desktop.originHead.display,'table-cell');assert.equal(desktop.origin.minWidth,'150px');assert(desktop.origin.rectWidth>0);assert.equal(desktop.body.position,'sticky');
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>({url:x.name,transferSize:x.transferSize})));
  const all=resources.map(x=>{const u=new URL(x.url);return {p:'public'+u.pathname,query:u.search,transferSize:x.transferSize}});
  const qCSS=phase==='proposal'?newQuery:'?v=39-shared',cssBlob=phase==='proposal'?planned.get(css).rollout:mt.get(css);
  assert(all.some(x=>x.p===css&&x.query===qCSS));assert(all.filter(x=>x.p===css).every(x=>x.query===qCSS));assert(requests.slice(start).some(x=>x.p===css&&x.query===qCSS&&x.blob===cssBlob));
  const needed=[mainModule,career,acq,logical,runtime,css];
  for(const p of needed)assert(all.some(x=>x.p===p),'required real import missing '+p);
  const actual=all.filter(x=>planned.has(x.p));
  if(phase==='proposal'){
   for(const x of actual){assert.equal(x.query,newQuery,'stale affected module '+x.p);assert(requests.slice(start).some(y=>y.p===x.p&&y.query===newQuery&&y.blob===planned.get(x.p).rollout),'exact response missing '+x.p)}
  }
  const cached=all.filter(x=>!planned.has(x.p)&&x.transferSize===0);
  if(phase==='proposal')assert(cached.length>0);
  const bad=all.filter(x=>/\/(?:items|research)\/(?:acquisition-index|data\/manifest)\.json/.test(x.p));assert.equal(bad.length,0);
  const out={phase,nav,initialFinal:u.pathname+u.search,intermediate:m.pathname+m.search,detail,ui,mobile,desktop,actual,cached,initiators,consoleErrors,requests:requests.slice(start)};
  console.log('DETAIL '+JSON.stringify({phase,ui,nav:nav.map(v=>new URL(v).pathname+new URL(v).search),detailStatus:detail?.status,actions:detail?.ledger.length,affected:actual.length,cached:cached.length,consoleErrors}));
  return out;
 }catch(e){console.log('PAGE_FAILURE '+JSON.stringify({phase,error:String(e.message),nav,body:(await page.locator('body').innerText({timeout:1000}).catch(()=>'' )).slice(0,1800),notFound,serverErrors,pageErrors,consoleErrors}));throw e}
 finally{await client?.detach().catch(()=>{});await page.close()}
}
try{
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});result.browser=browser.version();context=await browser.newContext();
 const a=await probe();a.directNavigation=await directNavigation();result.cases.push(a);check('exact main actual training redirect drops detail ID and 620px hides origin; direct legacy parameters checked');
 phase='proposal';const b=await probe();b.directNavigation=await directNavigation();result.cases.push(b);check('whole candidate actual training chain preserves detail ID, opens real rule and chronology; direct legacy parameters checked');
 assert.deepEqual(a.ui.rows,b.ui.rows);assert.equal(a.desktop.origin.display,b.desktop.origin.display);assert.equal(a.desktop.origin.minWidth,b.desktop.origin.minWidth);check('mobile 620px origin restored with exact stylesheet; desktop origin and birth row retained');
 check('all loaded affected resources use exact new token and bytes, existing cache reused');
 assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);assert.equal(notFound.length,0);assert(result.cases.every(x=>x.consoleErrors.length===0));check('zero browser, server, console and HTTP errors');result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1}
finally{result.requests=requests.length;result.verifiedAssets=cache.size;result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;const out='XPZ-C-0001-rev54-whole-candidate-training-css-'+(result.ok?'result':'failed-'+Date.now())+'.json',bytes=Buffer.from(JSON.stringify(result,null,2)+'\n');fs.writeFileSync(out,bytes,{flag:'wx'});console.log('SAVED '+JSON.stringify({out,blob:hash(bytes),ok:result.ok,checks:result.checks,cases:result.cases.map(x=>({phase:x.phase,trainingDetail:x.detail?.status??null,actions:x.detail?.ledger.length??0,origin:x.mobile.origin.display,width:x.mobile.origin.rectWidth,desktop:x.desktop.origin.display,affected:x.actual.length,cached:x.cached.length,direct:x.directNavigation})),requests:result.requests,assets:result.verifiedAssets,notFound:result.notFound,error:result.error}));await browser?.close();await new Promise(r=>server.close(r))}
