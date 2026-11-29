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
  const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())throw Error('404');
  res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'})[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404).end('not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/soldiers/modern/';
let browser;
try{
 browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-gpu']});
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.goto(url+'herbalist-compare.html');
 await page.locator('a[href="herbalist-repeat.html"]').click();
 await page.locator('#content:not([hidden])').waitFor();
 assert.match(await page.locator('#status').innerText(),/198/);
 assert.equal(await page.locator('#families tbody tr').count(),9);
 assert.equal(await page.locator('#repeats tbody tr').count(),22);
 assert.equal(await page.locator('#count').inputValue(),'1');
 assert.match(await page.locator('#result').innerText(),/96/);
 await page.locator('#count').selectOption('2');
 assert.match(await page.locator('#marginal').innerText(),/마나 상승 없음/);
 assert.match(await page.locator('#result').innerText(),/297,000/);
 await page.locator('button[data-family="herb-gun-repeat"]').click();
 assert.equal(await page.locator('#count').inputValue(),'10');
 assert.match(await page.locator('#result').innerText(),/1,097,000/);
 await page.locator('button[data-count="1"]').click();
 assert.match(await page.locator('#result').innerText(),/87/);
 assert.equal(await page.locator('#stats tbody tr').count(),12);
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile page overflow');
 assert.equal(errors.length,0,errors.join('\n'));
 const failed=await browser.newPage();
 await failed.route('**/herbalist-repeat-v80.json*',r=>r.fulfill({status:404,body:'not found'}));
 await failed.goto(url+'herbalist-repeat.html');
 await failed.locator('#status[data-error="true"]').waitFor();
 assert.ok(await failed.locator('#content').isHidden());
 console.log('V80 browser: navigation, nine families, repeat selection, marginal cost, stat details, mobile and missing-data handling OK');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
