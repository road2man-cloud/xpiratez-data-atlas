// C rev54: fault injection into actual financed-career detail loading; no repeat of A positive CI.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const local='D:/xpiratez-data-atlas',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',c='9147633d3322ec2f63ec5021cde5b4d0a95f2288',main='3fc950addc5760a9beef8e44ac138bcdeb4778a5';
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

const {gunzipSync,gzipSync}=await import('node:zlib');
const registryPath='public/data/branch-soldier-results.json.gz';
const registryBlob=mt.get(registryPath);assert.equal(registryBlob,'6db5c8c182ba4bc7533c1b67dab94476470672b2');
const registry=JSON.parse(gunzipSync(await assets(registryPath))),completion=registry.careerCompletion;
const fixtureId='cdd591e3c7288f9310b7cf0d597dd982998509edb5e65a00796efe440ad566b2',record=completion.financedCareerCalendar.records[fixtureId];
assert.equal(record.status,'PARTIAL_FINANCED_CAREER');assert.equal(record.completeCampaigns,0);
const detailPath='public/'+record.detailFile,detailBlob=mt.get(detailPath);
assert.equal(detailBlob,'74c02b035937a20bab71ab55acdb6d8bcd950963');
const goodGzip=await assets(detailPath),goodBytes=gunzipSync(goodGzip);
const rawHash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(goodBytes.length,record.detailBytes);assert.equal(rawHash(goodBytes),record.detailHash);
const detail=JSON.parse(goodBytes);
for(const k of ['routeId','calendarHash','prefixHash','actionHash'])assert.equal(detail[k],record[k]);
const modified=goodBytes.toString().replace(/("closingCash"\s*:\s*)(\d)/,(_,a,b)=>a+(b==='9'?'8':String(Number(b)+1)));
const corruptBytes=Buffer.from(modified);assert.equal(corruptBytes.length,goodBytes.length);assert.notEqual(rawHash(corruptBytes),record.detailHash);
const altered=JSON.parse(corruptBytes);assert.notEqual(altered.closingCash,detail.closingCash);
for(const k of ['routeId','calendarHash','prefixHash','actionHash'])assert.equal(altered[k],record[k]);
const corruptGzip=gzipSync(corruptBytes);assert.deepEqual(gunzipSync(corruptGzip),corruptBytes);
let fault='http503';
const fixture={id:fixtureId,routeId:record.routeId,detailPath,detailBlob,detailHash:record.detailHash,detailBytes:record.detailBytes,corruptHash:rawHash(corruptBytes),corruptBytes:corruptBytes.length,corruptGzipBlob:hash(corruptGzip),originalClosingCash:detail.closingCash,alteredClosingCash:altered.closingCash,status:record.status,finished:record.finishedActions,total:record.totalActions,blocked:detail.blocked,unresolved:detail.unresolved.length,logical:detail.logicalSteps.length,completeCampaigns:record.completeCampaigns};
let phase='proposal',browser,context;
const requests=[],notFound=[],serverErrors=[],pageErrors=[],cacheEvents=[];
const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':p.endsWith('.woff2')?'font/woff2':'application/octet-stream';
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
 let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
 if(p===detailPath&&fault!=='valid'){
   const f=fault;const b=f==='http503'?Buffer.from('test-only service unavailable'):corruptGzip;
   const status=f==='http503'?503:200;
   requests.push({phase,p,query:u.search,blob:hash(b),fault:f,status});
   res.writeHead(status,{'content-type':'application/octet-stream','cache-control':'no-store','content-length':b.length});res.end(b);return;
 }
 const b=phase==='proposal'&&overlay.has(p)?overlay.get(p):await assets(p);
 if(!b){notFound.push({phase,p});res.writeHead(404).end('not found');return}
 requests.push({phase,p,query:u.search,blob:hash(b)});
 res.writeHead(200,{'content-type':mime(p),'cache-control':p.endsWith('.html')?'no-store':'public, max-age=3600','content-length':b.length});res.end(b);
}catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
const url='http://127.0.0.1:'+server.address().port;

const result={schema:'XPZ_C_REV54_TERMINAL_DETAIL_NEGATIVE_V1',base,c,main,token,planBlob:hash(planBytes),fixture,priorA:{terminalRun:47576799338,terminalHead:'03403cbdf272205d556dfa8d5b83b17bacc76cf9',transportPR:175,transportRun:47449430062,scopeRun:47549421011},checks:[],attempts:[],productionChanged:false,fullRouteRepeated:false,actualGameCertified:false,actualProductionCachePolicyTested:false};
const check=x=>{result.checks.push(x);console.log('PASS '+x)};
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
let page;
try{
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});result.browser=browser.version();context=await browser.newContext();page=await context.newPage();
 const consoleErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));page.on('console',e=>{if(e.type()==='error')consoleErrors.push(e.text())});
 await page.goto(url+'/soldiers/modern/?routeStatus=birth&metric=birthMin',{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>['loaded','partial'].includes(document.querySelector('#rowCount')?.dataset.routeStatus),null,{timeout:180000});
 assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
 assert.equal(await page.locator('#rowCount').getAttribute('data-route-status'),'loaded');
 assert.equal(await page.locator('#routeErrors').textContent(),'');
 assert.equal(await page.locator('#routeStatus').inputValue(),'birth');
 const host=page.locator('#terminalResearchProgress'),row=host.locator('[data-financed-career-detail="'+fixtureId+'"]'),body=row.locator('[data-financed-career-body]');
 assert.equal(await row.count(),1);assert.equal(await host.locator('[data-financed-career-ledger="base"] [data-financed-career-row]').count(),60);
 assert.equal(await body.textContent(),'펼칠 때 상세 자료를 읽습니다.');
 assert.equal(requests.filter(x=>x.p.includes('/soldier-financed-career-details/')).length,0);
 const open=async()=>{await row.evaluate(el=>{for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;})};
 const close=async()=>{await row.evaluate(el=>el.open=false);await page.waitForFunction(id=>!document.querySelector('[data-financed-career-detail="'+id+'"]').open,fixtureId);};
 const modules=['public/soldiers/modern/comparison-main.js','public/soldiers/modern/terminal-career-details.js','public/soldiers/modern/financed-career-view.js'];
 const loaded=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>({p:'public'+new URL(x.name).pathname,query:new URL(x.name).search,transferSize:x.transferSize})));
 for(const p of modules){
  assert(loaded.some(x=>x.p===p),'actual module absent '+p);
  const pp=planned.get(p);const h=pp?pp.rollout:mt.get(p);
  assert(requests.some(x=>x.p===p&&x.blob===h),'wrong module '+p);
  if(pp)assert(loaded.filter(x=>x.p===p).every(x=>x.query==='?v='+token));
 }
 check('actual mounted candidate source identity validated; no detail prefetch; 60 stored base records');
 for(const [mode,reason] of [['http503','HTTP 503'],['same-length-tamper','상세 자료 해시 불일치']]){
  fault=mode;const start=requests.length;await open();
  await page.waitForFunction(({id,reason})=>{const b=document.querySelector('[data-financed-career-detail="'+id+'"] [data-financed-career-body]');return b.textContent.includes('상세 자료 조회 실패: '+reason)&&!b.dataset.loading},{id:fixtureId,reason},{timeout:45000});
  const state=await body.evaluate(b=>({text:b.textContent,loaded:b.dataset.loaded??null,loading:b.dataset.loading??null,renderedLists:b.querySelectorAll('[data-financed-list]').length,rows:b.querySelectorAll('li,tr').length}));
  assert.equal(state.loaded,null);assert.equal(state.loading,null);assert.equal(state.renderedLists,0);assert.equal(state.rows,0);
  const served=requests.slice(start).filter(x=>x.p.includes('/soldier-financed-career-details/'));
  assert.equal(served.length,1);assert.equal(served[0].p,detailPath);assert.equal(served[0].fault,mode);assert.equal(served[0].status,mode==='http503'?503:200);
  if(mode!=='http503')assert.equal(served[0].blob,fixture.corruptGzipBlob);
  result.attempts.push({mode,state,served});await close();
  check(mode==='http503'?'HTTP 503 rejected; no loaded flag and no ledger rows; retry available':'same-length valid gzip/JSON with wrong SHA-256 rejected before display; no ledger rows');
 }
 fault='valid';const start=requests.length;await open();
 await body.locator('[data-financed-list="logical"]').waitFor({state:'attached',timeout:60000});
 await page.waitForFunction(id=>document.querySelector('[data-financed-career-detail="'+id+'"] [data-financed-career-body]').dataset.loaded==='1',fixtureId,{timeout:30000});
 const served=requests.slice(start).filter(x=>x.p.includes('/soldier-financed-career-details/'));assert.equal(served.length,1);assert.equal(served[0].p,detailPath);assert.equal(served[0].blob,detailBlob);
 const summary=await body.locator('p').first().textContent(),blocked=await body.locator('p').nth(1).textContent();
 const fmt=n=>Number(n).toLocaleString('ko-KR');
 assert(summary.includes('재생 중단'));assert(summary.includes('종료 잔액 '+fmt(detail.closingCash)+'달러'));assert(summary.includes('미해결 표본·시설 '+fmt(detail.unresolved.length)+'건'));assert(blocked.includes('중단:'));assert(blocked.includes(detail.blocked.reason));assert(blocked.includes('행동 '+fmt(detail.blocked.at)));
 assert(!summary.includes(fmt(altered.closingCash)));
 check('correct retry fetched exact original shard; partial status and actual blocker/stock obligations retained');
 const list=body.locator('[data-financed-list="logical"]'),more=body.locator('[data-financed-more="logical"]');
 await list.locator('..').evaluate(el=>el.open=true);
 await list.locator('li').first().waitFor({timeout:30000});assert.equal(await list.locator('li').count(),100);
 await more.click();assert.equal(await list.locator('li').count(),200);
 await more.click();assert.equal(await list.locator('li').count(),detail.logicalSteps.length);assert.equal(await more.isHidden(),true);
 const rows=await list.locator('li').allTextContents(),starts=await list.locator('ol').evaluateAll(es=>es.map(x=>x.start));
 assert.deepEqual(starts,[1,101,201]);assert.equal(rows.length,268);
 // The source's exact ordered action number/type/month/cash is independently
 // compared against every DOM row, not just the presence of a pagination button.
 for(let i=0;i<rows.length;i++){
  const a=detail.logicalSteps[i],text=rows[i];
  assert(text.startsWith(fmt(a.at)+' · '+a.action.type+' · '),'action index/type mismatch '+i);
  assert(text.endsWith(' · '+fmt(a.month)+'월 · '+fmt(a.funds)+'달러'),'month/funds mismatch '+i);
 }
 const snapshot={summary,blocked,rows,starts,moreHidden:true};
 const before=requests.length;await close();await open();await page.waitForTimeout(500);
 assert.equal(await body.getAttribute('data-loaded'),'1');assert.deepEqual(await list.locator('li').allTextContents(),rows);
 assert(!requests.slice(before).some(x=>x.p.includes('/soldier-financed-career-details/')));
 result.attempts.push({mode:'valid',served,snapshot,rowsDigest:digest(rows),noRefetchAfterReopen:true});
 check('all 268 stored logical action rows match source order/type/month/funds across 100/100/68 pages; reopen does not duplicate/refetch');
 assert.equal(requests.filter(x=>x.p.includes('/soldier-financed-career-details/')).length,3);
 assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);assert.equal(notFound.length,0);
 assert(consoleErrors.every(s=>/503|Service Unavailable/i.test(s)),'unexpected console errors '+JSON.stringify(consoleErrors));
 result.consoleErrors=consoleErrors;result.loadedModules=loaded.filter(x=>modules.includes(x.p));result.moduleResponses=requests.filter(x=>modules.includes(x.p));
 check('only one selected shard requested three times; no unexpected browser/server errors');
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1;console.log('FAIL '+result.error);if(page)console.log('PAGE '+(await page.locator('#catalogStatus').textContent({timeout:1000}).catch(()=>'')))}
finally{
 result.requests=requests.length;result.verifiedAssets=cache.size;result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;
 result.shardRequests=requests.filter(x=>x.p.includes('/soldier-financed-career-details/'));
 const out='XPZ-C-0001-rev54-terminal-detail-negative-'+(result.ok?'result':'failed-'+Date.now())+'.json',bytes=Buffer.from(JSON.stringify(result,null,2)+'\n');fs.writeFileSync(out,bytes,{flag:'wx'});
 console.log('SAVED '+JSON.stringify({out,blob:hash(bytes),ok:result.ok,checks:result.checks,fixture:result.fixture,attempts:result.attempts.map(x=>({mode:x.mode,state:x.state,served:x.served,rows:x.snapshot?.rows.length,rowsDigest:x.rowsDigest})),requests:result.requests,assets:result.verifiedAssets,notFound:result.notFound,errors:result.error,consoleErrors:result.consoleErrors,modules:result.moduleResponses}));await browser?.close();await new Promise(r=>server.close(r));
}
