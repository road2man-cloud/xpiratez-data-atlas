// Real Chromium diagnostics for the current comparison UI and the existing artifact.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const mode=process.argv[2],root=path.resolve('public'),archive=process.argv[3]&&path.resolve(process.argv[3]);
assert(['table','artifact'].includes(mode));
if(mode==='artifact')assert(archive);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/octet-stream','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'),name=decodeURIComponent(url.pathname);
  if(name==='/__a0003/probe.html'){res.writeHead(200,{'Content-Type':mime['.html']});return res.end('<!doctype html><title>Archive probe</title>');}
  if(name==='/favicon.ico'&&!fs.existsSync(path.join(root,'favicon.ico'))){res.writeHead(204);return res.end();}
  const isArchive=name.startsWith('/__a0003/');
  const base=isArchive?archive:root;
  assert(base);
  let f=path.resolve(base,'.'+(isArchive?name.slice('/__a0003'.length):name));
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!f.startsWith(base+path.sep)||!fs.existsSync(f))throw Error('404');
  res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(f).pipe(res);
 }catch{res.writeHead(404).end('not found');}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.EDGE_PATH,'/usr/bin/google-chrome','/usr/bin/chromium',chromium.executablePath()].find(x=>x&&fs.existsSync(x));
let browser;
const started=Date.now(),errors=[],httpErrors=[],failed=[],requests=new Map();
const record=(list,x)=>{if(list.length<40)list.push(x);};
try{
 assert(chrome,'Browser required');
 browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-gpu']});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 page.on('pageerror',e=>record(errors,e.stack||e.message));
 page.on('console',m=>{if(m.type()==='error')record(errors,{text:m.text(),location:m.location()});});
 page.on('request',r=>requests.set(r.url(),{start:Date.now(),status:'pending'}));
 page.on('response',r=>{const x=requests.get(r.url());if(x)x.status=r.status();if(r.status()>=400)record(httpErrors,{url:r.url(),status:r.status()});});
 page.on('requestfailed',r=>record(failed,{url:r.url(),reason:r.failure()?.errorText}));
 if(mode==='table'){
  await page.goto(base+'/soldiers/modern/',{waitUntil:'domcontentloaded'});
  let waitError=null;
  try{
   await page.waitForFunction(()=>['loaded','partial'].includes(document.querySelector('#rowCount')?.dataset.routeStatus)||document.querySelector('#originMaxima')?.dataset.validation==='error',null,{timeout:60000});
  }catch(e){waitError=e.message;}
  const snapshot=await Promise.race([page.evaluate(()=>({
   routeStatus:document.querySelector('#rowCount')?.dataset.routeStatus||null,
   validation:document.querySelector('#originMaxima')?.dataset.validation||null,
   status:document.querySelector('#rowCount')?.textContent?.slice(0,2000),
   catalog:document.querySelector('#catalogStatus')?.textContent?.slice(0,2000),
   routeErrors:document.querySelector('#routeErrors')?.textContent?.slice(0,3000),
   rows:document.querySelectorAll('#originTable tbody tr[data-route-key]').length,
   controls:{catalogGrouping:!!document.querySelector('#catalogGrouping'),careerScopeLink:!!document.querySelector('#careerScopeLink'),routeStatus:document.querySelector('#routeStatus')?.value||null}
  })),new Promise(resolve=>{const timer=setTimeout(()=>resolve({snapshotTimeout:true}),5000);timer.unref();})]);
  console.log('A0003_TABLE_DIAGNOSTICS '+JSON.stringify({elapsedMs:Date.now()-started,waitError,snapshot,errors,httpErrors,failed,pending:[...requests].filter(([,v])=>v.status==='pending').map(([url,v])=>({url,elapsedMs:Date.now()-v.start})).slice(0,20)}));
  assert.equal(waitError,null,'Original 60 second readiness deadline');
  assert.equal(snapshot.routeStatus,'loaded','Comparison table must fully load; partial is failure');
  assert.equal(snapshot.validation,'validated','Origin source validation must succeed');
  assert(snapshot.rows>0,'Expected current combined comparison rows');
  assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);assert.deepEqual(failed,[]);
 }else{
  await page.goto(base+'/__a0003/probe.html');
  const result=await page.evaluate(async()=>{
   const {openCareerTransport}=await import('/soldiers/modern/normalized-career-browser-transport.js');
   const {readCareerArchive,decodeCareerBytes}=await import('/soldiers/modern/normalized-career-archive.js');
   const chunks=await openCareerTransport('/__a0003/career');
   const counts={};
   const p=await readCareerArchive(decodeCareerBytes(chunks),{sections:[],counts});
   return {schema:p.schema,counts,sourceMetadataSha256:p.sourceMetadataSha256};
  });
  console.log('A0003_REAL_BROWSER_ARTIFACT '+JSON.stringify({elapsedMs:Date.now()-started,result,errors,httpErrors,failed}));
  assert.equal(result.schema,'ATLAS_CAREER_NORMALIZED_V2');
  assert.equal(result.sourceMetadataSha256,'a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e');
  assert.deepEqual(result.counts,{rows:244,attempts:2,carryover:20379});
  assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);assert.deepEqual(failed,[]);
  assert.equal([...requests.keys()].filter(u=>u.includes('/__a0003/career.parts/part-')).length,3);
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
