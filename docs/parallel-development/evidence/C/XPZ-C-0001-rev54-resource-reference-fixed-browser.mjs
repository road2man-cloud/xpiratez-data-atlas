import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
const candidate='a93989f34dc5dd9f84908f8471043eea9ce47765',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',local='D:/xpiratez-data-atlas';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const tree=new Map(git(['ls-tree','-r','-z',candidate]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const cache=new Map(),pending=new Map(),asyncExec=promisify(execFile),requests=[],serverErrors=[],httpErrors=[],consoleErrors=[],messages=[],diagnostics=[];
const result={schema:'XPZ_C_REV54_RESOURCE_REFERENCE_BROWSER_V1',candidate,main,gate:tree.get('tools/check-atlas-completion-browser.mjs'),ok:false,scopeOnly:false,productionPublished:false};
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
try{
 const testPath='tools/check-soldier-resource-reference.mjs',source=await exact(testPath);result.testBlob=hash(source);assert.equal(result.testBlob,'fa7e8bb4fe93dac5baff2ea08e20e74180efc77b');
 result.readerBlob=tree.get('public/branch-soldier-results.js');assert.equal(result.readerBlob,'ffb4b07a4a6c8953d4c14c7bb0e1262f44a94d80');
 const {checkResourceReference}=await import('data:text/javascript;base64,'+source.toString('base64'));
 server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
  let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
  let b,generated=false;if(tree.has(p))b=await exact(p);else if(p==='public/data/soldier-source-catalog.json.gz'){synthetic??=gzipSync(await exact(p.slice(0,-3)),{level:9});b=synthetic;generated=true;}else{httpErrors.push({p,status:404});res.writeHead(404).end('missing');return}
  requests.push({p,query:u.search,blob:hash(b),generated});res.writeHead(200,{'content-type':mime(p),'cache-control':'no-store','content-length':b.length});res.end(b);
 }catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)});
 const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});
 result.browser=browser.version();
 const newPage=browser.newPage.bind(browser);browser.newPage=async(...args)=>{const page=await newPage(...args);page.on('pageerror',error=>{const stack=String(error.stack||error.message);diagnostics.push(stack);console.log('PAGEERROR '+stack);});return page;};
 try{result.test=await checkResourceReference(browser,{base,log:(...a)=>{console.log(...a);messages.push(a.map(String).join(' '));fs.writeFileSync('XPZ-C-0001-rev54-resource-reference-fixed-browser-checkpoint.json',JSON.stringify({candidate,testBlob:result.testBlob,messages},null,2)+'\n');}});
 assert(requests.some(x=>x.p==='public/branch-soldier-results.js'&&x.blob===result.readerBlob&&x.query==='?v=xpz-c-whole-candidate-54-10-resource2'));assert.deepEqual(httpErrors,[]);assert.deepEqual(serverErrors,[]);result.ok=true;
 }finally{await browser.close()}
}catch(e){result.error=String(e.stack??e).slice(0,6000)}finally{if(server?.listening){server.closeAllConnections?.();await new Promise(ok=>server.close(ok))}result.serverErrors=serverErrors;result.httpErrors=httpErrors;result.requests=requests;result.messages=messages;result.diagnostics=diagnostics;result.verifiedAssets=cache.size;result.finishedAt=new Date().toISOString();fs.writeFileSync('XPZ-C-0001-rev54-resource-reference-fixed-browser-result.json',JSON.stringify(result,null,2)+'\n');console.log('RESULT '+JSON.stringify({ok:result.ok,test:result.test,requests:requests.length,assets:cache.size,error:result.error?.slice(0,350),diagnostics,httpErrors,serverErrors}));}
if(!result.ok)process.exitCode=1;
