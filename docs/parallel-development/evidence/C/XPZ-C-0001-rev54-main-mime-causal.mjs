// XPZ-C-0001 rev54: isolate current-main module startup with the Pages smoke fixture MIME map.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const repo='road2man-cloud/xpiratez-data-atlas',local='D:/xpiratez-data-atlas',main='3fc950addc5760a9beef8e44ac138bcdeb4778a5',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',c='43fe01b0141498d5d25047488735833c12795ce6',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',fast='279ff24c01ef2186171f51dfbadb65805881e1bc';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=args=>execFileSync('git',args,opts),ae=promisify(execFile);
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208']).toString().trim().split(/\r?\n/).map(l=>l.split(/\s+/).reverse()));
const before=refs();
for(const [k,v] of Object.entries({'main':main,'gh-pages':pages,'worker/c-0001':c,'worker/a-0003-effective-identity':a,'worker/a-0003-forward-fast-20261208':fast}))assert.equal(before['refs/heads/'+k],v,k);
const tree=new Map(git(['ls-tree','-r','-z',main,'public']).toString().split('\0').filter(Boolean).map(l=>{const [h,p]=l.split('\t');return [p,h.split(' ')[2]]}));
const fixture='tools/check-atlas-completion-browser.mjs',mainFixture=git(['show',main+':'+fixture]),aFixture=git(['show',a+':'+fixture]);
function mapping(bytes){const m=bytes.toString().match(/'Content-Type':\((\{[^}]+\})\)\[path.extname\(f\)\]\|\|'application\/octet-stream'/);assert(m,'fixture MIME map missing');return JSON.parse(JSON.stringify(vm.runInNewContext('('+m[1]+')')));}
const badMap=mapping(mainFixture),goodMap={...badMap,'.mjs':'text/javascript; charset=utf-8'};
assert(!badMap['.mjs']);assert.deepEqual(mapping(aFixture),goodMap);
const pagePath='public/soldiers/modern/index.html',entryPath='public/soldiers/modern/comparison-main.js',careerPath='public/branch-soldier-atlas-career.js',logicalPath='public/soldiers/modern/logical-research-route.js',rootPath='public/soldiers/modern/research-root-tree.mjs';
const objects=new Map(),pending=new Map();
async function exact(p){
 const h=tree.get(p);if(!h)return null;if(objects.has(h))return objects.get(h);if(pending.has(h))return pending.get(h);
 const promise=(async()=>{let b;try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}
 for(const args of [['-C',local],[]]){if(b)break;try{const x=git([...args,'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){const {stdout}=await ae('gh',['api','repos/'+repo+'/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const j=JSON.parse(stdout);assert.equal(j.sha,h);b=Buffer.from(j.content,'base64');assert.equal(b.length,j.size)}
 assert.equal(hash(b),h,p);objects.set(h,b);return b;})();
 pending.set(h,promise);try{return await promise}finally{pending.delete(h)}
}
const html=await exact(pagePath),entrySpec=html.toString().match(/<script type="module" src="([^"]+comparison-main\.js[^"]*|comparison-main\.js[^"]*)"/)?.[1];
assert(entrySpec,'actual entry missing');
let phase='bad',server,browser;
const requests=[],serverErrors=[],checks=[],cases=[];
const result={schema:'XPZ_C_REV54_MAIN_MIME_CAUSAL_V1',main,a,c,pages,fast,refsBefore:before,fixture,mainFixtureBlob:hash(mainFixture),aFixtureBlob:hash(aFixture),badMap,goodMap,entrySpec,checks,cases,productionChanged:false,actualGameCertified:false,fullCompletionGateExecuted:false,dataBoundary:'Both phases intercept data JSON/GZIP only; exact document and all JS/MJS/CSS served from main; stop before full career data/replay.',finalAdmission:false};
const check=x=>{checks.push(x);console.log('PASS '+x)};
server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
 let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
 const b=await exact(p);if(!b){requests.push({phase,p,status:404});res.writeHead(404).end('not found');return}
 const mime=(phase==='bad'?badMap:goodMap)[path.extname(p)]||'application/octet-stream';
 requests.push({phase,p,query:u.search,blob:hash(b),mime,status:200});
 res.writeHead(200,{'content-type':mime,'content-length':b.length,'cache-control':'no-store'}).end(b)
}catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('error')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,entryURL=new URL(entrySpec,origin+'/soldiers/modern/').href;
async function probe(mode){
 phase=mode;const context=await browser.newContext(),page=await context.newPage({viewport:{width:1280,height:900}}),consoleMessages=[],pageErrors=[],blocked=[],responses=[];
 page.on('console',m=>{if(m.type()==='error')consoleMessages.push({text:m.text(),url:m.location().url})});
 page.on('pageerror',e=>pageErrors.push(e.message));
 page.on('response',r=>{const u=new URL(r.url());if(u.pathname.endsWith('.mjs')||u.pathname.endsWith('/comparison-main.js'))responses.push({url:u.pathname+u.search,status:r.status(),mime:r.headers()['content-type']??null})});
 // Do not download or replay large career registries; record entry startup at first data access.
 await page.route(/\/data\/[^?#]*\.(?:json|gz)(?:\?|$)/,async route=>{blocked.push(new URL(route.request().url()).pathname);await route.abort('blockedbyclient')});
 const start=requests.length;
 try{
 await page.goto(origin+'/soldiers/modern/',{waitUntil:'domcontentloaded',timeout:120000});
 const module=await page.evaluate(async url=>{try{const m=await import(url);return {ok:true,exports:Object.keys(m)}}catch(e){return {ok:false,message:e.message}}},entryURL);
 if(mode==='good')await page.waitForFunction(()=>document.querySelector('#originMaxima')?.dataset.validation!==undefined,null,{timeout:15000});
 await page.waitForTimeout(500);
 const dom=await page.evaluate(()=>({validation:document.querySelector('#originMaxima')?.dataset.validation??null,status:document.querySelector('#rowCount')?.dataset.routeStatus??null,catalog:document.querySelector('#catalogStatus')?.textContent??null,rows:document.querySelectorAll('#originTable tbody tr[data-route-key]').length}));
 return {mode,module,dom,blocked:[...new Set(blocked)].sort(),consoleMessages,pageErrors,responses,served:requests.slice(start)};
 }finally{await context.close()}
}
try{
 const {chromium}=createRequire(local+'/package.json')('playwright-core');browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});result.browser=browser.version();
 const b=await probe('bad');cases.push(b);
 const exactBadRoot=b.served.filter(x=>x.p===rootPath&&x.status===200);assert(exactBadRoot.length>0,'missing exact root-tree response');
 assert(exactBadRoot.every(x=>x.blob===tree.get(rootPath)&&x.mime==='application/octet-stream'));
 assert.equal(b.module.ok,false);assert(b.consoleMessages.some(x=>/MIME type.*application\/octet-stream|application\/octet-stream.*MIME/i.test(x.text)));assert.equal(b.blocked.length,0);assert.equal(b.dom.validation,null);assert.equal(b.dom.status,null);
 check('exact main original fixture rejects MJS module graph before comparison init/data requests');
 const g=await probe('good');cases.push(g);
 assert.equal(g.module.ok,true,g.module.message);assert(g.module.exports.includes('loadOriginRows'));assert(g.blocked.some(x=>x.includes('soldiers-modern-index')));assert(g.blocked.some(x=>x.includes('soldier-source-catalog')));assert(g.dom.validation==='loading'||g.dom.validation==='error');
 assert(!g.consoleMessages.some(x=>/MIME type|strict MIME/i.test(x.text)));
 const goodRoot=g.served.filter(x=>x.p===rootPath&&x.status===200);assert(goodRoot.length>0);assert(goodRoot.every(x=>x.blob===tree.get(rootPath)&&x.mime==='text/javascript; charset=utf-8'));
 check('changing only fixture MJS MIME enables exact main entry module evaluation and real init data access');
 for(const p of [pagePath,entryPath,careerPath,logicalPath,rootPath]){
 const bad=b.served.filter(x=>x.p===p&&x.status===200),good=g.served.filter(x=>x.p===p&&x.status===200);
 assert(bad.length&&good.length,p);assert([...bad,...good].every(x=>x.blob===tree.get(p)),p)
 }
 const bm=new Map(b.served.filter(x=>x.status===200).map(x=>[x.p+'?'+x.query,x])),gm=new Map(g.served.filter(x=>x.status===200).map(x=>[x.p+'?'+x.query,x]));
 let common=0;for(const [k,x] of bm){if(!gm.has(k))continue;common++;const y=gm.get(k);assert.equal(x.blob,y.blob);assert.equal(y.mime,x.p.endsWith('.mjs')?goodMap['.mjs']:x.mime)}
 result.commonRequests=common;result.coreChain=[pagePath,entryPath,careerPath,logicalPath,rootPath].map(p=>({path:p,blob:tree.get(p)}));assert.deepEqual(serverErrors,[]);
 check('same exact main file bytes and import URLs; sole server variable is MJS MIME, expected data interception is identical');
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.objectsVerified=objects.size;result.serverErrors=serverErrors;result.requestCount=requests.length;console.log('RESULT '+JSON.stringify(result));await browser?.close();await new Promise(r=>server.close(r))}
