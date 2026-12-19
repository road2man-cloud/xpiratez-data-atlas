import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
const candidate='1f41747f81bcceb0e29c533af2d14219faedde56',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',local='D:/xpiratez-data-atlas';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const tree=new Map(git(['ls-tree','-r','-z',candidate]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const cache=new Map(),pending=new Map(),asyncExec=promisify(execFile),requests=[],serverErrors=[],httpErrors=[],consoleErrors=[],messages=[],diagnostics=[];
const result={schema:'XPZ_C_REV54_PRUNING_PANEL_BROWSER_V1',candidate,main,gate:tree.get('tools/check-atlas-completion-browser.mjs'),ok:false,scopeOnly:false,productionPublished:false};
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
const part=process.argv[2]||'valid';result.part=part;
try{
 assert(['valid','dependency','iterative'].includes(part));result.module=tree.get('public/soldiers/modern/route-pruning-evidence.js');assert.equal(result.module,'80400297d8a0d09c1d3f3a151e0facc63db5437a');
 server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
  let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
  let b,generated=false;if(tree.has(p))b=await exact(p);else if(p==='public/data/soldier-source-catalog.json.gz'){synthetic??=gzipSync(await exact(p.slice(0,-3)),{level:9});b=synthetic;generated=true;}else{httpErrors.push({p,status:404});res.writeHead(404).end('missing');return}
  requests.push({p,query:u.search,blob:hash(b),generated});res.writeHead(200,{'content-type':mime(p),'cache-control':'no-store','content-length':b.length});res.end(b);
 }catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)});
 const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});
 result.browser=browser.version();
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];let tampered=0;
  page.on('pageerror',e=>errors.push(e.message));
  if(part!=='valid')await page.route('**/soldier-route-'+part+'-audit.json',async route=>{
   const response=await route.fetch(),j=await response.json();
   if(part==='dependency')j.findings[0].removedInputs[0].items.STR_GOVT_CORPSE+=1;
   else j.findings[0].secondTransformIndex+=1;
   tampered++;await route.fulfill({response,json:j});
  });
  await page.goto(base+'soldiers/modern/?routeStatus=birth',{waitUntil:'commit',timeout:90000});
  await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
  assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  const panel=page.locator('#routePruningEvidence');
  assert.equal(await panel.getAttribute('data-pruning-status'),'idle');
  assert.equal(requests.filter(x=>x.p.endsWith('-audit.json')).length,0,'proof requests must be lazy');
  await panel.locator(':scope > summary').click();
  await page.waitForFunction(()=>['validated','rejected'].includes(document.querySelector('#routePruningEvidence')?.dataset.pruningStatus),null,{timeout:90000});
  const status=await panel.getAttribute('data-pruning-status'),content=page.locator('#routePruningEvidenceContent'),message=await content.innerText();result.status=status;result.message=message.slice(0,1000);
  if(part==='valid'){
   assert.equal(status,'validated',message);const summary=content.locator('#routePruningScope');
   const counts=await summary.evaluate(e=>Object.fromEntries(Object.entries(e.dataset).map(([k,v])=>[k,Number(v)])));
   assert.deepEqual(counts,{single:28,research:25,inputs:28,double:4,triple:0});
   assert.equal(await content.locator('[data-pruning-proof]').count(),28);
   assert.equal(await content.locator('[data-iterative-proof]').count(),4);
   const normal=content.locator('details[data-pruning-origin="manufacture:STR_POLTERGEIST_EMBODIMENT"][data-pruning-target="origin"]');
   await normal.locator(':scope > summary').click();
   assert.equal(await normal.locator('[data-pruning-proof]').count(),4);assert.equal(await normal.locator('[data-iterative-proof]').count(),0);
   const first=normal.locator('[data-dependency-proof]').first();
   assert.equal(await first.getAttribute('data-research-removed'),'1');assert.equal(await first.getAttribute('data-input-removed'),'1');assert((await first.innerText()).includes('50,000'));
   const mrshan=content.locator('details[data-pruning-origin="event:STR_MRSHAN_FIGHTER_EVENT"][data-pruning-target="chort"]');
   await mrshan.locator(':scope > summary').click();assert.equal(await mrshan.locator('[data-pruning-proof]').count(),16);assert.equal(await mrshan.locator('[data-iterative-proof]').count(),4);
   await mrshan.locator('[data-iterative-proof] summary').first().click();assert((await mrshan.locator('[data-iterative-proof]').first().innerText()).includes('원래 시술 4 → 2단계'));
   const links=await content.locator('a[data-pruning-source]').evaluateAll(xs=>xs.map(x=>({key:x.dataset.pruningSource,href:x.href,target:x.closest('[data-pruning-proof]').dataset.pruningTarget})));
   assert.equal(links.length,28);for(const x of links){const u=new URL(x.href);assert.equal(u.searchParams.get('q'),x.key);assert.equal(u.searchParams.get('routeStatus'),'all');assert.equal(u.searchParams.get('careerClass'),x.target==='chort'?'chort':'ordinary');assert.equal(x.key.startsWith('origin-archive:'+u.searchParams.get('origin')+':'),true)}
   assert((await content.textContent()).includes('현재 엔진 전체 재생')&&(await content.textContent()).includes('미인증'));
   const mobile=await page.evaluate(()=>({viewport:innerWidth,width:document.documentElement.scrollWidth}));
   assert(mobile.width<=mobile.viewport+1,JSON.stringify(mobile));
   result.proof={counts,links:links.length,normal:4,chort:16,firstFunding:true,mobile};
   console.log('PRUNING_VALID '+JSON.stringify(result.proof));
  }else{
   assert.equal(tampered,1);assert.equal(status,'rejected',message);assert(message.includes('표시 중단'));assert.equal(await content.locator('[data-pruning-proof],a[data-pruning-source]').count(),0);
   assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
   assert.equal(await page.locator('#originTable tbody tr[data-career-status="birth"]').count(),72);
   result.tampered=tampered;result.independentTablePreserved=true;console.log('PRUNING_REJECT '+JSON.stringify({part,message,tampered}));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(serverErrors,[]);assert.deepEqual(httpErrors,[]);
  result.uiErrors=errors;assert(requests.some(x=>x.p==='public/soldiers/modern/route-pruning-evidence.js'&&x.blob===result.module&&x.query==='?v=xpz-c-whole-candidate-54-7'));
  result.ok=true;
 }finally{await browser.close()}
}catch(e){result.error=String(e.message??e).slice(0,4000)}finally{if(server?.listening){server.closeAllConnections?.();await new Promise(ok=>server.close(ok))}result.serverErrors=serverErrors;result.httpErrors=httpErrors;result.requests=requests;result.verifiedAssets=cache.size;result.finishedAt=new Date().toISOString();fs.writeFileSync('XPZ-C-0001-rev54-pruning-panel-'+part+'-result.json',JSON.stringify(result,null,2)+'\n');console.log('RESULT '+JSON.stringify({ok:result.ok,part,status:result.status,message:result.message,proof:result.proof,tampered:result.tampered,requests:requests.length,assets:cache.size,error:result.error}));}
if(!result.ok)process.exitCode=1;
