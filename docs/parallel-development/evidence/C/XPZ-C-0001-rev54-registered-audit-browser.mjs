import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
const candidate='3cee666a60386c80a39c095973d9c1f7eb0c835b',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',local='D:/xpiratez-data-atlas';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const tree=new Map(git(['ls-tree','-r','-z',candidate]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const cache=new Map(),pending=new Map(),asyncExec=promisify(execFile),requests=[],serverErrors=[],httpErrors=[],consoleErrors=[],messages=[],diagnostics=[];
const result={schema:'XPZ_C_REV54_REGISTERED_AUDIT_BROWSER_V1',candidate,main,gate:tree.get('tools/check-atlas-completion-browser.mjs'),ok:false,scopeOnly:false,productionPublished:false};
async function exact(p){const h=tree.get(p);assert(h,p);if(cache.has(h))return cache.get(h);if(pending.has(h))return pending.get(h);
 const task=(async()=>{let b;try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}for(const l of [true,false]){if(b)break;try{const x=git([...(l?['-C',local]:[]),'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){try{const {stdout}=await asyncExec('git',['cat-file','blob',h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'buffer',env:{...process.env,GIT_NO_LAZY_FETCH:'0'}});if(hash(stdout)===h)b=stdout}catch{}}
 if(!b){const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const j=JSON.parse(stdout);assert.equal(j.sha,h);assert.equal(j.encoding,'base64');b=Buffer.from(j.content,'base64');assert.equal(b.length,j.size)}
 assert.equal(hash(b),h,p);cache.set(h,b);return b;})();pending.set(h,task);try{return await task}finally{pending.delete(h)}
}
const codec=async p=>import('data:text/javascript;base64,'+(await exact(p)).toString('base64'));
const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':'application/octet-stream';
let server,synthetic;
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
const target='STR_DAMSEL_RECRUITMENT',id='1b3675f386acad4cb7d6',packPath='public/research-v2/forward/registered-routes.json';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
try{
 result.module=tree.get('public/research-v2/forward/registered-routes.js');assert.equal(result.module,'4fd572685b12544f159a39ab5f4ef5f7682dda9d');
 result.app=tree.get('public/research-v2/forward/forward-app.js');assert.equal(result.app,'4ea3033a1b8091036f7c229db56586cf643c19ab');
 const pack=JSON.parse(await exact(packPath)),route=pack.routes.find(r=>r.candidateId===id);assert(route);assert.equal(route.steps.length,98);
 const routeHash=r=>sha([pack.sourceHash,r.profileId,r.candidateId,r.originalResultHash,r.steps,r.researchTrace,r.finalActive,r.finalDisabled,r.conditional]);
 assert.equal(routeHash(route),route.routeHash);const first=route.researchTrace.find(t=>t.added.includes(target));assert.equal(first.index+1,3);
 const genuine={...pack,routes:[route]},altered=structuredClone(genuine),bad=altered.routes[0];
 assert.equal(bad.researchTrace[0].index+1,2);assert(!bad.researchTrace[0].added.includes(target));bad.researchTrace[0].added.push(target);
 const stale=structuredClone(altered);bad.routeHash=routeHash(bad);assert.notEqual(bad.routeHash,route.routeHash);assert.equal(sha(bad.steps),sha(route.steps));
 result.witness={id,profile:route.profileId,target,actions:route.steps.length,sourcePackCount:pack.routes.length,sourcePackActions:pack.routes.reduce((n,r)=>n+r.steps.length,0),originalStep:3,forgedStep:2,originalHash:route.routeHash,forgedHash:bad.routeHash,actionHash:sha(route.steps)};
 server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
  let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
  let b,generated=false;if(tree.has(p))b=await exact(p);else if(p==='public/data/soldier-source-catalog.json.gz'){synthetic??=gzipSync(await exact(p.slice(0,-3)),{level:9});b=synthetic;generated=true;}else{httpErrors.push({p,status:404});res.writeHead(404).end('missing');return}
  requests.push({p,query:u.search,blob:hash(b),generated});res.writeHead(200,{'content-type':mime(p),'cache-control':'no-store','content-length':b.length});res.end(b);
 }catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)});
 const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});
 result.browser=browser.version();
 const checkpoint=(name,obj)=>{result[name]=obj;fs.writeFileSync('XPZ-C-0001-rev54-registered-audit-browser-checkpoint.json',JSON.stringify(result,null,2)+'\n');console.log(name+' '+JSON.stringify(obj));};
 try{
  const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
  await page.goto(base+'research-v2/forward/',{waitUntil:'commit',timeout:90000});
  await page.waitForFunction(()=>!document.querySelector('#controls')?.hidden&&document.querySelector('#message')?.textContent.includes('원본 출처 해시 일치'),null,{timeout:90000});
  const panel=page.locator('details.forward-panel').filter({has:page.locator('#registered-load')});
  await panel.locator(':scope > summary').click();
  await page.locator('#target-search').fill(target);
  const status=page.locator('#coverage-status'),group=page.locator('[data-registered-research="'+target+'"]');
  const hint=group.locator('[data-candidate-id="'+id+'"][data-registered-proof="hint"]');
  const verified=group.locator('[data-candidate-id="'+id+'"][data-first-discovery]');
  const auditMessage=page.locator('#registered-audit-message'),liveBefore=await page.locator('#export').inputValue();
  const count=()=>status.evaluate(e=>Object.fromEntries(Object.entries(e.dataset).map(([k,v])=>[k,Number(v)])));
  await page.locator('#registered-load').click();
  await page.waitForFunction(()=>Number(document.querySelector('#coverage-status')?.dataset.pending)>1,null,{timeout:90000});
  const fullCounts=await count();assert.equal(fullCounts.verified,0);assert.equal(fullCounts.recomputed,0);assert.equal(fullCounts.unresolved,0);assert(fullCounts.pending<=144);
  assert.equal(await page.locator('[data-first-discovery]').count(),0);
  assert.equal(await hint.count(),1);assert(!(await hint.innerText()).includes('단계에서 첫 발견'));
  checkpoint('FULL_PACK_LOADED',{counts:fullCounts,hint:await hint.innerText(),options:await page.locator('#registered-select option').count()});
  await hint.getByRole('button',{name:'전체 경로 독립 검증'}).click();
  await page.waitForFunction(()=>document.querySelector('#coverage-status')?.dataset.verified==='1'||document.querySelector('#coverage-status')?.dataset.unresolved==='1',null,{timeout:90000});
  const goodCounts=await count(),goodMessage=await auditMessage.innerText();assert.equal(goodCounts.verified,1,goodMessage);assert.equal(goodCounts.recomputed,0,goodMessage);
  assert.equal(await verified.getAttribute('data-first-discovery'),'3');assert.equal(await verified.getAttribute('data-registered-proof'),'matched');
  assert.equal(await page.locator('#export').inputValue(),liveBefore);
  checkpoint('GENUINE_VERIFIED',{counts:goodCounts,message:goodMessage,display:await verified.innerText()});
  const input=page.locator('#registered-file'),loadFile=async(value,name)=>{await input.setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});};
  await loadFile(stale,'stale-digest.json');await page.waitForFunction(()=>document.querySelector('#message')?.textContent.includes('등록 경로 파일 거부'),null,{timeout:30000});
  assert.deepEqual(await count(),goodCounts);assert.equal(await verified.getAttribute('data-first-discovery'),'3');
  checkpoint('STALE_DIGEST_REJECTED',{message:await page.locator('#message').innerText(),priorIndexPreserved:true});
  await loadFile(altered,'rehashed-early-discovery.json');
  await page.waitForFunction(()=>document.querySelector('#coverage-status')?.dataset.pending==='1'&&document.querySelector('#coverage-status')?.dataset.verified==='0',null,{timeout:90000});
  assert.equal(await page.locator('[data-first-discovery]').count(),0);assert.equal(await hint.count(),1);assert(!(await hint.innerText()).includes('2단계에서 첫 발견'));
  checkpoint('REHASHED_IMPORTED_HINT_ONLY',{counts:await count(),hint:await hint.innerText()});
  await page.locator('#registered-verify').click();
  await page.waitForFunction(()=>document.querySelector('#coverage-status')?.dataset.verified==='1'||document.querySelector('#coverage-status')?.dataset.unresolved==='1',null,{timeout:90000});
  const alteredCounts=await count(),alteredMessage=await auditMessage.innerText();assert.equal(alteredCounts.verified,1,alteredMessage);assert.equal(alteredCounts.recomputed,1,alteredMessage);assert.equal(alteredCounts.pending,0);
  assert(alteredMessage.includes('저장 기록 불일치')&&alteredMessage.includes('연구 발견·폐쇄·재개방 시점'),alteredMessage);
  assert.equal(await verified.getAttribute('data-first-discovery'),'3');assert.equal(await verified.getAttribute('data-registered-proof'),'recomputed');
  assert(!(await group.innerText()).includes('2단계에서 첫 발견'));assert.equal(await page.locator('#export').inputValue(),liveBefore);
  checkpoint('REHASHED_RECOMPUTED',{counts:alteredCounts,message:alteredMessage,display:await verified.innerText()});
  await verified.getByRole('button',{name:'목표 연구까지 시작부터 재생'}).click();
  await page.waitForFunction(()=>document.querySelector('#message')?.textContent.includes('목표 활성 상태 도달'),null,{timeout:30000});
  const message=await page.locator('#message').innerText();assert(message.includes('3단계'),message);
  const live=JSON.parse(await page.locator('#export').inputValue());assert.equal(live.steps.length,3);
  checkpoint('GUIDE_TARGET',{message,actions:live.steps.length});
  assert(requests.some(x=>x.p==='public/research-v2/forward/registered-routes.js'&&x.blob===result.module&&x.query==='?v=xpz-c-whole-candidate-54-9'));
  assert(requests.some(x=>x.p===packPath&&x.blob===tree.get(packPath)));
  assert.deepEqual(errors,[]);assert.deepEqual(serverErrors,[]);assert.deepEqual(httpErrors,[]);assert.deepEqual(consoleErrors,[]);
  result.uiErrors=errors;result.ok=true;
 }finally{await browser.close()}
}catch(e){result.error=String(e.message??e).slice(0,5000)}finally{if(server?.listening){server.closeAllConnections?.();await new Promise(ok=>server.close(ok))}result.serverErrors=serverErrors;result.httpErrors=httpErrors;result.consoleErrors=consoleErrors;result.requests=requests;result.verifiedAssets=cache.size;result.finishedAt=new Date().toISOString();fs.writeFileSync('XPZ-C-0001-rev54-registered-audit-browser-result.json',JSON.stringify(result,null,2)+'\n');console.log('RESULT '+JSON.stringify({ok:result.ok,witness:result.witness,full:result.FULL_PACK_LOADED,genuine:result.GENUINE_VERIFIED,stale:result.STALE_DIGEST_REJECTED,altered:result.REHASHED_RECOMPUTED,guide:result.GUIDE_TARGET,requests:requests.length,assets:cache.size,httpErrors,serverErrors,consoleErrors:consoleErrors.slice(0,6),error:result.error}));}
if(!result.ok)process.exitCode=1;
