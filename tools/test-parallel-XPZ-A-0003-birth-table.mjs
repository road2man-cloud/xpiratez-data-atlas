import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright-core';
const root=path.resolve('public');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/octet-stream'};
const server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f))throw Error('404');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)}catch{res.writeHead(404).end('not found')}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port+'/';
const chrome=[process.env.EDGE_PATH,'/usr/bin/google-chrome','/usr/bin/chromium',chromium.executablePath()].find(x=>x&&fs.existsSync(x));
let browser;
try{
 assert(chrome,'browser required');
 browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'soldiers/modern/?routeStatus=birth',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
 assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
 const source=await page.evaluate(async()=>{
  const {loadRuntime}=await import(new URL('../../db-runtime.js',location.href));
  const modern=await loadRuntime('../../data/soldiers-modern-index.json');
  return modern.profiles.map(p=>({id:p.id,body:p.soldierType,stats:p.effectiveStats}));
 });
 const keys=['tu','stamina','health','bravery','reactions','firing','throwing','strength','psiStrength','psiSkill','melee','mana'];
 const rows=page.locator('#originTable tbody tr[data-career-status="birth"]');
 const read=()=>rows.evaluateAll(rs=>rs.map(r=>({id:r.dataset.originId,body:r.dataset.bodyId,values:[...r.querySelectorAll('td.num')].slice(0,13).map(c=>c.textContent.trim())})));
 const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'—';
 const verify=async metric=>{
  const records=await read(),map=new Map(source.map(p=>[p.id,p]));
  assert.equal(records.length,source.length);assert.equal(new Set(records.map(r=>r.id)).size,source.length);
  for(const row of records){
   const p=map.get(row.id);assert(p);assert.equal(row.body,p.body);
   const values=keys.map(k=>p.stats?.[metric]?.[k]);
   assert.deepEqual(row.values,[...values.map(fmt),fmt(values.every(Number.isFinite)?values.reduce((a,b)=>a+b,0):null)],row.id+' '+metric);
  }
  return records;
 };
 await page.locator('#pageSize').selectOption('200');
 assert.equal(await page.locator('#metric').inputValue(),'birthMin');
 const min=await verify('min');
 await page.locator('#metric').selectOption('birthMax');await verify('max');
 await page.locator('#pageSize').selectOption('50');
 const first=(await read()).map(r=>r.id);assert.equal(first.length,50);
 await page.locator('#next').click();const second=(await read()).map(r=>r.id);
 assert.equal(new Set([...first,...second]).size,source.length);assert.equal(first.length+second.length,source.length);
 await page.locator('#prev').click();
 await page.locator('#originTable thead th').filter({has:page.getByRole('button',{name:/^사격/})}).locator('button').click();
 const sorted=(await read()).map(r=>Number(r.values[5].replaceAll(',','')));
 assert(sorted.every(Number.isFinite));assert(sorted.every((n,i)=>i===0||sorted[i-1]>=n));
 const target=rows.first();const chosen=await target.getAttribute('data-origin-id');
 await target.locator('td.sticky-select input').check();
 await page.locator('#selectedOnly').check();
 assert.equal(await rows.count(),1);assert.equal(await rows.first().getAttribute('data-origin-id'),chosen);
 await page.locator('#clearSelection').click();assert.equal(await rows.count(),50);
 const mobile=await page.evaluate(()=>{
  const table=document.querySelector('#originTable'),shell=document.querySelector('#originTableScroll'),origin=table.querySelector('td.sticky-origin');
  return {pageWidth:document.documentElement.scrollWidth,viewport:innerWidth,table:table.getBoundingClientRect().width,panel:shell.clientWidth,sticky:getComputedStyle(origin).position,nameWidth:origin.getBoundingClientRect().width};
 });
 assert(mobile.pageWidth<=mobile.viewport+1,JSON.stringify(mobile));
 assert(mobile.table>mobile.panel&&mobile.sticky==='sticky'&&mobile.nameWidth>=100&&mobile.nameWidth<=135,JSON.stringify(mobile));
 const originLeft=await page.locator('#originTable tbody td.sticky-origin').first().evaluate(e=>e.getBoundingClientRect().left);
 await page.locator('#scrollStatsRight').click();
 await page.waitForFunction(()=>document.querySelector('#originTableScroll').scrollLeft>=240);
 const pinned=await page.locator('#originTable tbody td.sticky-origin').first().evaluate(e=>({left:e.getBoundingClientRect().left,width:e.getBoundingClientRect().width,display:getComputedStyle(e).display}));
 assert(pinned.width>=100&&pinned.display==='table-cell'&&Math.abs(pinned.left-originLeft)<=2,JSON.stringify({originLeft,pinned}));
 assert.equal(await page.locator('input[type=file],#catalogGrouping,#legacyMaximaArchive').count(),0);
 assert.deepEqual(errors,[]);
 console.log('A0003_BIRTH_TABLE '+JSON.stringify({origins:min.length,stats:keys.length,verifiedCells:min.length*13*2,paging:true,sorting:true,selection:true,mobile,errors}));
}finally{await browser?.close();server.closeAllConnections?.();await new Promise(ok=>server.close(ok))}
