// C rev54: diagnose mobile final-body column geometry in actual birth table, no career replay.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const local='D:/xpiratez-data-atlas',repo='road2man-cloud/xpiratez-data-atlas';
const main='3fc950addc5760a9beef8e44ac138bcdeb4778a5',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='acb59a92c1832d812582809bc26e3828f00e67a0',fastNow='279ff24c01ef2186171f51dfbadb65805881e1bc',c='f2ab6ccd4e3e6cf3022b3b0f75a7ce6c6e735505';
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
const css='public/branch-soldier-atlas-table.css',modern='public/soldiers/modern/index.html';
const cssBytes=await asset(css);assert.equal(hash(cssBytes),'42b94f1876b2d431dc6a4a9e874e845697f8989e');
const mobileRule='.route-table-active #originTable th.sticky-body{left:auto;z-index:4}';
assert.equal(cssBytes.toString().split(mobileRule).length,2);
const patchRule='.route-table-active #originTable th.sticky-body{left:auto;z-index:4;min-width:85px;width:85px;max-width:85px}';
const patchedCSS=Buffer.from(cssBytes.toString().replace(mobileRule,patchRule));
const requests=[],notFound=[],serverErrors=[],pageErrors=[],consoleErrors=[],checks=[];
const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':'application/octet-stream';
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
 let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));const b=await asset(p);
 if(!b){notFound.push(p);res.writeHead(404).end('not found');return}
 requests.push({p,query:u.search,blob:hash(b)});res.writeHead(200,{'content-type':mime(p),'cache-control':p.endsWith('.html')?'no-store':'public,max-age=3600','content-length':b.length}).end(b);
}catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
let browser,context;
const result={schema:'XPZ_C_REV54_MOBILE_BODY_WIDTH_V1',main,base,fast,fastNow,c,planBlob:hash(pb),token,cssBlob:hash(cssBytes),proposedCSSBlob:hash(patchedCSS),mobileRule,patchRule,checks,productionChanged:false,fullRouteRepeated:false,actualGameCertified:false,finalAdmission:false,measurements:[]};
const check=s=>{checks.push(s);console.log('PASS '+s)};
async function measure(page,width,mode){
 await page.setViewportSize({width,height:900});
 await page.evaluate(()=>{document.querySelector('#originTableScroll').scrollTo({left:0,behavior:'instant'})});
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 return page.evaluate(({mode,width})=>{
 const table=document.querySelector('#originTable'),scroll=document.querySelector('#originTableScroll'),th=table.querySelector('th.sticky-body'),tds=[...table.querySelectorAll('tbody tr[data-origin-id] td.sticky-body')],originH=table.querySelector('th.sticky-origin'),originD=table.querySelector('td.sticky-origin'),selection=table.querySelector('th.sticky-select');
 const box=e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return {text:e.textContent.trim(),width:r.width,left:r.left,right:r.right,height:r.height,minWidth:c.minWidth,maxWidth:c.maxWidth,cssWidth:c.width,position:c.position,display:c.display,cssLeft:c.left,paddingLeft:c.paddingLeft,paddingRight:c.paddingRight,whiteSpace:c.whiteSpace,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}};
 const h=box(th),o=box(originH),d=box(originD),s=box(selection),cells=tds.map(box),tableWidth=table.getBoundingClientRect().width;scroll.scrollTo({left:300,behavior:'instant'});const scrollLeft=scroll.scrollLeft,scrollBehavior=getComputedStyle(scroll).scrollBehavior,scrolled={origin:box(originH),originBody:box(originD),body:box(th),select:box(selection)};scroll.scrollTo({left:0,behavior:'instant'});
 const rows=[...table.querySelectorAll('tbody tr[data-origin-id]')].map(r=>({key:r.dataset.routeKey,body:r.dataset.bodyId,origin:r.dataset.originId,values:[...r.cells].map(c=>c.textContent.trim())}));
 return {mode,width,media640:matchMedia('(max-width:640px)').matches,header:h,body:cells[0],bodyWidthRange:[Math.min(...cells.map(x=>x.width)),Math.max(...cells.map(x=>x.width))],origin:o,originBody:d,selection:s,tableWidth,scrollLeft,scrollBehavior,scrolled,rows,headerButton:box(th.querySelector('button')||th),validation:document.querySelector('#originMaxima').dataset.validation,status:document.querySelector('#rowCount').dataset.routeStatus,routeStatus:document.querySelector('#routeStatus').value,metric:document.querySelector('#metric').value};
 },{mode,width});
}
try{
 const {chromium}=createRequire(local+'/package.json')('playwright-core');
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});
 result.browser=browser.version();context=await browser.newContext();const page=await context.newPage({viewport:{width:620,height:900}});
 page.on('pageerror',e=>pageErrors.push(e.message));page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});
 const query=new URLSearchParams({routeStatus:'birth',metric:'birthMin',profile:'event:STR_START_COUNTRY_NIGERIA_EVENT'});
 await page.goto(origin+'/soldiers/modern/?'+query,{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>document.querySelector('#originMaxima')?.dataset.validation==='validated'&&document.querySelector('#rowCount')?.dataset.routeStatus==='loaded'&&document.querySelector('tbody tr[data-origin-id] td.sticky-body'),null,{timeout:150000});
 const actualCSS=requests.find(x=>x.p===css);assert(actualCSS&&actualCSS.blob===hash(cssBytes)&&actualCSS.query==='?v='+token);
 const baseline=await measure(page,620,'baseline');result.measurements.push(baseline);assert.equal(baseline.routeStatus,'birth');assert.equal(baseline.rows.length,1);assert.equal(baseline.rows[0].origin,'event:STR_START_COUNTRY_NIGERIA_EVENT');assert.equal(baseline.header.minWidth,'102px');assert.equal(baseline.body.minWidth,'85px');assert.equal(baseline.body.width,102);assert.equal(baseline.header.width,102);
 check('real candidate table: header min-width 102px forces mobile body cell to 102px despite 85px body rule');
 // Counterfactual: alter ONLY header width declarations, keeping all other stylesheet bytes and DOM.
 const handle=await page.addStyleTag({content:'@media(max-width:640px){'+patchRule+'}'});
 const patched620=await measure(page,620,'header-only');result.measurements.push(patched620);
 assert.equal(patched620.header.minWidth,'85px');assert.equal(patched620.body.minWidth,'85px');assert.equal(patched620.header.width,85);assert.equal(patched620.body.width,85);assert.deepEqual(patched620.rows,baseline.rows);assert.equal(patched620.origin.width,110);assert.equal(patched620.originBody.width,110);assert.equal(patched620.body.position,'static');
 check('header-only 85px counterfactual fixes both header/body to 85px with identical row values');
 for(const width of [320,375,480,640,641,1000])result.measurements.push(await measure(page,width,'header-only'));
 const m=result.measurements.filter(x=>x.mode==='header-only');
 for(const x of m){assert.deepEqual(x.rows,baseline.rows);assert.equal(x.origin.display,'table-cell');assert.equal(x.originBody.display,'table-cell');assert.equal(x.header.width,x.width<=640?85:102);assert.equal(x.body.width,x.header.width);assert.equal(x.origin.width,x.width<=640?110:150);assert.equal(x.body.position,x.width<=640?'static':'sticky');assert(x.scrollLeft>0);assert(Math.abs(x.scrolled.origin.left-x.origin.left)<1);assert(Math.abs(x.scrolled.originBody.left-x.originBody.left)<1);assert(Math.abs(x.scrolled.select.left-x.selection.left)<1);}
 check('seven viewport widths: 320/375/480/620/640 mobile, 641/1000 desktop; sticky origin retained during horizontal scroll');
 await handle.evaluate(e=>e.remove());
 const restored=await measure(page,620,'restored');result.measurements.push(restored);assert.equal(restored.body.width,102);assert.equal(restored.header.width,102);assert.deepEqual(restored.rows,baseline.rows);
 check('removing only override restores exact 102px symptom');
 assert.deepEqual(pageErrors,[]);assert.deepEqual(serverErrors,[]);result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);console.log('FAIL '+result.error)}
finally{result.refsBefore=before;result.refsAfter=refs();result.requests=requests.filter(x=>[css,modern].includes(x.p));result.requestCount=requests.length;result.objectsVerified=objects.size;result.rolloutAssetsVerified=rollout.size;result.notFound=notFound;result.pageErrors=pageErrors;result.consoleErrors=consoleErrors;result.serverErrors=serverErrors;console.log('RESULT '+JSON.stringify(result));await browser?.close();await new Promise(r=>server.close(r))}
if(!result.ok)process.exitCode=1;
