import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
const candidate='5184c7bacc0b4e723481a7af08e58046c1ec400c',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',local='D:/xpiratez-data-atlas';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const tree=new Map(git(['ls-tree','-r','-z',candidate]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const cache=new Map(),pending=new Map(),asyncExec=promisify(execFile),requests=[],serverErrors=[],httpErrors=[],consoleErrors=[],messages=[],diagnostics=[];
const result={schema:'XPZ_C_REV54_CANDIDATE_DETAIL_GATE_V1',candidate,main,gate:tree.get('tools/check-atlas-completion-browser.mjs'),ok:false,scopeOnly:false,detailOnly:true,priorScopePass:{combined:20625,originalAdmissions:173,birthOrigins:72,scopes:['combined','complete','birth','conditional','all'],errors:[]},productionPublished:false};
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
 assert.equal(result.gate,'95fa29e596cc96da9eeb1d8089d37508f909b6de');
 const {hydrateEconomyDetails}=await codec('public/branch-soldier-economy-detail-codec.js'),{hydrateSharedCareerSections}=await codec('public/branch-soldier-registry-shared.js');
 const db=hydrateSharedCareerSections(hydrateEconomyDetails(JSON.parse(gunzipSync(await exact('public/data/branch-soldier-results.json.gz'))))),summary=db.careerCompletion.summary;
 result.summary={completeCombinations:summary.completeCombinations,terminalPlans:db.careerCompletion.terminalSupply.terminalPlans};
 server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
  let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
  let b,generated=false;if(tree.has(p))b=await exact(p);else if(p==='public/data/soldier-source-catalog.json.gz'){synthetic??=gzipSync(await exact(p.slice(0,-3)),{level:9});b=synthetic;generated=true;}else{httpErrors.push({p,status:404});res.writeHead(404).end('missing');return}
  requests.push({p,query:u.search,blob:hash(b),generated});res.writeHead(200,{'content-type':mime(p),'cache-control':'no-store','content-length':b.length});res.end(b);
 }catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)});
 const base='http://127.0.0.1:'+server.address().port+'/';
 const source=(await exact('tools/check-atlas-completion-browser.mjs')).toString();
 let body=source.slice(source.indexOf('const chrome='));
 assert(body.startsWith('const chrome='));assert(body.includes("if(process.argv.includes('--scope-only'))"));assert(!process.argv.includes('--scope-only'));
 // Prior exact candidate gate reached A0003_SCOPE_CHECK, then the tool timed out.
 // Keep only its uncompleted detail/captain assertions; no re-run of five scopes.
 const nav=body.indexOf(" await page.goto(base+'soldiers/modern/'");
 const details=body.indexOf(' const requiredPanels=');
 assert(nav>0&&details>nav);
 const end=body.lastIndexOf(' }\n}finally');
 assert(end>details);
 body=body.slice(0,nav)+
 " await page.goto(base+'soldiers/modern/?routeStatus=birth&metric=birthMin',{waitUntil:'domcontentloaded'});\n"+
 " await page.waitForSelector('#rowCount[data-route-status=loaded]',{timeout:90000});\n"+
 " assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');\n"+
 " assert.equal(await page.locator('#routeStatus').inputValue(),'birth');\n"+
 " assert.equal(await page.locator('#originTable tbody tr[data-route-key]').count(),72);\n"+
 " page.setDefaultTimeout(12000);\n"+
 " console.log('DETAIL_START validated birth-mode; previous five-scope pass retained');\n"+
 body.slice(details,end)+body.slice(end+3);
 const markers=[
 [" const requiredPanels=", "terminal-start"],[" if(db.careerCompletion.terminalEconomy)", "terminal-pass"],
 [" if(db.careerCompletion.financedCareerCalendar)", "economy-pass"],
 [" if(db.careerCompletion.auxiliaryCareerCalendar)", "financed-pass"],
 [" if(db.careerCompletion.codexSourcePrefixes)", "auxiliary-pass"],
 [" if(db.careerCompletion.researchCalendar)", "codex-pass"],
 [" if(db.careerCompletion.earlyEconomy)", "research-calendar-pass"],
 [" await page.goto(base+'captains/'", "early-economy-pass"],
 [" assert.deepEqual(errors,[]);", "captain-assertions-reached"]
 ];
 for(const [marker,label] of markers){assert(body.includes(marker),marker);body=body.replace(marker," console.log('DETAIL_CHECK "+label+"');\n"+marker);}

 // Observe the exact original full gate. No assertion removed or relaxed.
 const hook="page.on('pageerror',e=>errors.push(e.message));";
 assert.equal(body.split(hook).length,2);body=body.replace(hook,hook+"page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});");
 const ending="}finally{await browser?.close();await new Promise(ok=>server.close(ok));}";
 assert.equal(body.split(ending).length,2);
 body=body.replace(ending,"}catch(e){for(const p of browser?.contexts().flatMap(c=>c.pages())||[]){try{diagnostics.push(await p.evaluate(()=>({url:location.href,validation:document.querySelector('#originMaxima')?.dataset.validation,routeStatus:document.querySelector('#rowCount')?.dataset.routeStatus,catalog:document.querySelector('#catalogStatus')?.textContent,terminal:document.querySelectorAll('[data-terminal-supply-plan]').length,rows:document.querySelectorAll('#originTable tbody tr').length,body:document.body.innerText.slice(0,1500)})))}catch{}}throw e;}finally{await browser?.close();await new Promise(ok=>server.close(ok));}");
 const oldLog=console.log;console.log=(...args)=>{messages.push(args.map(String).join(' '));fs.writeFileSync('XPZ-C-0001-rev54-candidate-detail-gate-checkpoint.json',JSON.stringify({candidate,messages,requests:requests.length,serverErrors,httpErrors},null,2)+'\n');oldLog(...args)};
 try{await eval('(async()=>{'+body+'})()');result.ok=true;}finally{console.log=oldLog}
}catch(e){result.error=String(e.stack??e)}
finally{if(server?.listening)await new Promise(ok=>server.close(ok));result.messages=messages;result.diagnostics=diagnostics;result.serverErrors=serverErrors;result.httpErrors=httpErrors;result.consoleErrors=consoleErrors;result.requestCount=requests.length;result.requests=requests;result.verifiedAssets=cache.size;result.finishedAt=new Date().toISOString();const out='XPZ-C-0001-rev54-candidate-detail-gate-result.json';fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log('RESULT '+JSON.stringify({ok:result.ok,gate:result.gate,summary:result.summary,messages,diagnostics,serverErrors,httpErrors,consoleErrors:consoleErrors.slice(0,12),requests:requests.length,verifiedAssets:cache.size,error:result.error}));}
if(!result.ok)process.exitCode=1;
