import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright-core';

const root=path.resolve('public');
const external=process.argv.find(a=>a.startsWith('--base='))?.slice(7);
let server;
if(!external){
  server=http.createServer((req,res)=>{
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      let file=path.resolve(root,'.'+pathname);
      if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
      if(!file.startsWith(root+path.sep)||!fs.existsSync(file))throw Error('404');
      const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
        '.json':'application/json','.css':'text/css; charset=utf-8'};
      res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
      fs.createReadStream(file).pipe(res);
    }catch{res.writeHead(404).end('not found');}
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
}
const base=external||('http://127.0.0.1:'+server.address().port+'/');
const url=new URL('soldiers/modern/chort-readiness.html',base).href;
const browsers=[
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium',chromium.executablePath()
];
const executablePath=browsers.find(x=>fs.existsSync(x));
if(!executablePath)throw Error('Browser executable not found');
let browser;
try{
  browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-gpu']});
  const {checkChortReference}=await import('./check-soldier-chort-reference-contract.mjs');
  const {checkChortSource}=await import('./check-soldier-chort-source-contract.mjs');
  const source=checkChortSource();
  await checkChortReference(browser,{base,source});
  console.log('PASS source-backed Chort reference and scoped exact route navigation');
}finally{await browser?.close();await new Promise(ok=>server?server.close(ok):ok());}
