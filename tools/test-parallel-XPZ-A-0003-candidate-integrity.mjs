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
  ['candidate-stats','**/soldier-origin-candidates.json',j=>{const r=decodeOriginReport(j);const c=r.records.find(x=>x.candidates.length).candidates[0];c.stats.health+=999;return encodeOriginReport(r)}],
  ['candidate-context','**/soldier-origin-candidates.json',j=>{const r=decodeOriginReport(j);const c=r.records.find(x=>x.candidates.some(y=>y.campaignContext?.kind==='compatible')).candidates.find(y=>y.campaignContext?.kind==='compatible');c.campaignContext.allowedDifficulties=[99];return encodeOriginReport(r)}]
 ];
 for(const [id,pattern,change] of cases){
  const page=await browser.newPage(),errors=[];let intercepted=0;page.on('pageerror',e=>errors.push(e.message));
  await page.route(pattern,async route=>{const res=await route.fetch();const encoded=change(await res.json());const body=JSON.parse(encoded);assert.equal(body.format,'xpz-origin-report-gzip-v2');assert.equal(decodeOriginReport(body).sourceVersion,'v.o2');intercepted++;await route.fulfill({response:res,json:body})});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#originMaxima')?.dataset.validation==='rejected',null,{timeout:90000});
  assert(intercepted>0,id+' must exercise actual modified source');
  assert.equal(await page.locator('#originTable tbody tr[data-route-key]').count(),0);
  assert.equal(await page.locator('[data-terminal-supply-plan]').count(),0);
  const message=await page.locator('#catalogStatus').innerText();
  assert(message.includes('표시 중단'));
  assert(message.includes(id==='candidate-stats'?'등록 후보 결과 지문 불일치':'캠페인 난이도 공동 조건의 감사 근거 불일치'),message);
  assert.deepEqual(errors,[]);
  console.log('A0003_CANDIDATE_REJECT '+JSON.stringify({id,intercepted,errors}));
  await page.close();
 }
}finally{await browser?.close();server.closeAllConnections?.();await new Promise(ok=>server.close(ok))}
