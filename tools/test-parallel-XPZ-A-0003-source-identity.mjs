import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright-core';
import {decodeOriginReport,encodeOriginReport} from './origin-report-codec.mjs';
const root=path.resolve('public'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/octet-stream'};
const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f))throw Error('404');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(404).end('not found')}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port+'/soldiers/modern/';
const chrome=[process.env.EDGE_PATH,'/usr/bin/google-chrome','/usr/bin/chromium',chromium.executablePath()].find(x=>x&&fs.existsSync(x));
let browser;
try{
 assert(chrome,'browser required');browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox']});
 const cases=[
  ['catalog-version','**/soldier-source-catalog.json',j=>({...j,sourceVersion:'v.o1.1.1'})],
  ['catalog-hash','**/soldier-source-catalog.json',j=>({...j,sourceHashes:{...j.sourceHashes,__invalid:'bad'}})],
  ['origin-proof','**/soldier-origin-candidates.json',j=>{const r=decodeOriginReport(j);r.sourceHash='0'.repeat(64);return encodeOriginReport(r)}]
 ];
 for(const [id,pattern,change] of cases){
  const page=await browser.newPage(),errors=[];let intercepted=0;page.on('pageerror',e=>errors.push(e.message));
  await page.route(pattern,async route=>{const res=await route.fetch();const body=change(await res.json());intercepted++;await route.fulfill({response:res,json:body})});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#originMaxima')?.dataset.validation==='rejected',null,{timeout:90000});
  assert(intercepted>0,id+' must exercise actual modified source');
  assert.equal(await page.locator('#originTable tbody tr[data-route-key]').count(),0);
  assert.equal(await page.locator('[data-terminal-supply-plan]').count(),0);
  assert((await page.locator('#catalogStatus').innerText()).includes('표시 중단'));
  assert.deepEqual(errors,[]);
  console.log('A0003_SOURCE_REJECT '+JSON.stringify({id,intercepted,errors}));
  await page.close();
 }
}finally{await browser?.close();server.closeAllConnections?.();await new Promise(ok=>server.close(ok))}
