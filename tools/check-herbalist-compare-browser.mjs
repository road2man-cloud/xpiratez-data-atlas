import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=path.resolve('public');
const chrome=[process.env.CHROME_PATH,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium',chromium.executablePath()].filter(Boolean).find(fs.existsSync);
if(!chrome)throw Error('Chromium browser not found');
const server=http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))throw Error('404');
  res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'})[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404).end('not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/soldiers/modern/';
let browser;
try{
 browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-gpu']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],requests=[];
 page.on('pageerror',err=>errors.push(err.message));page.on('request',req=>requests.push(req.url()));
 const landing=await page.request.get(url);
 assert.ok((await landing.text()).includes('href="herbalist-compare.html"'));
 await page.goto(url+'herbalist-compare.html');
 await page.locator('#content:not([hidden])').waitFor({timeout:30000});
 assert.match(await page.locator('#status').innerText(),/1,631/);
 assert.equal(await page.locator('#groups tbody tr').count(),2);
 assert.equal(await page.locator('#comparison tbody tr').count(),12);
 await page.locator('#frontier').uncheck();assert.equal(await page.locator('#groups tbody tr').count(),3);
 await page.locator('#rank').selectOption('3');await page.locator('#growth').selectOption('1');
 assert.equal(await page.locator('#groups tbody tr').count(),8);
 await page.locator('#quick button[data-pick="G0043"]').click();
 assert.equal(await page.locator('#target').inputValue(),'G0043');
 assert.match(await page.locator('#comparison').innerText(),/227,000/);
 assert.match(await page.locator('#comparison tbody tr').filter({hasText:'마나'}).innerText(),/96/);
 assert.match(await page.locator('#routes').innerText(),/계급 3 승급 가정/);
 assert.match(await page.locator('#routes').innerText(),/섹토위드 11 → 1/);
 await page.locator('#sort').selectOption('mana');
 assert.match(await page.locator('#groups tbody tr').first().innerText(),/96/);
 await page.locator('#length').selectOption('2');
 await page.locator('#query').fill('약초의 길 → 기본 총기 훈련');
 assert.equal(await page.locator('#sequence option').count(),1);
 assert.equal(await page.locator('#placements tbody tr').count(),4);
 assert.match(await page.locator('#placements tbody tr').first().innerText(),/G0006/);
 await page.locator('#query').fill('약초의 길 → 완파의 기술');
 assert.match(await page.locator('#placements tbody tr').first().innerText(),/실패/);
 await page.locator('#query').fill('NOT-A-TRAINING');assert.ok(await page.locator('#sequence').isDisabled());
 assert.match(await page.locator('#placements').innerText(),/없습니다/);
 await page.locator('#query').fill('');await page.locator('#length').selectOption('all');
 assert.equal(await page.locator('#sequence option').count(),261);
 // Both 12-stat and sequence tables scroll within their regions, not the page.
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'mobile horizontal overflow');
 assert.ok(await page.locator('#groups').evaluate(e=>e.scrollWidth>e.parentElement.clientWidth));
 assert.equal(errors.length,0,errors.join('\n'));
 assert.equal(requests.filter(x=>x.includes('herbalist-catalog-v78.json')).length,1);
 assert.equal(requests.some(x=>x.includes('campaign-career-v78-herbalist-comparison.json')),false);
 // Confirm fail-closed loading message instead of empty results.
 const failed=await browser.newPage();
 await failed.route('**/herbalist-catalog-v78.json*',route=>route.fulfill({status:404,body:'not found'}));
 await failed.goto(url+'herbalist-compare.html');
 await failed.locator('#status[data-error="true"]').waitFor();
 assert.ok(await failed.locator('#content').isHidden());
 console.log('V79 browser: navigation, filters, frontier, route detail, order lookup, failures, mobile layout and missing-data handling passed');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
