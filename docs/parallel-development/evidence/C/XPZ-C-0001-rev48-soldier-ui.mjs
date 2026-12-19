// XPZ-C-0001 rev48: targeted soldier comparison UI regression using already verified overlay plan.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import http from 'node:http';
import {createHash} from 'node:crypto';
const main='74be2feef55da3bdafcc2f3f93237ee59eb54bdf';
const base='3969fe3e73635f7ec152d485ff8a6bb2a1f12035';
const local='D:/xpiratez-data-atlas';
const origin='public/soldiers/modern/origin-witness.js';
const token='xpz-c-common-map-guard-1';
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const opts={maxBuffer:192*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},timeout:60000,stdio:['pipe','pipe','pipe']};
const git=(args,extra={})=>execFileSync('git',args,{...opts,...extra});
function tree(ref){const rows=git(['ls-tree','-r','-z',ref,'public']).toString('utf8').split('\0').filter(Boolean);return new Map(rows.map(line=>{const [a,p]=line.split('\t');const [mode,type,sha]=a.split(' ');assert(type==='blob',p);return [p,{mode,sha}]}))}

const bt=tree(base),savedBytes=fs.readFileSync('XPZ-C-0001-rev48-import-graph.json');
assert.equal(hash(savedBytes),'42581774d55cc17c8d76079b1942e8854b6c2673');
const saved=JSON.parse(savedBytes);assert.equal(saved.candidateBase,base);assert.equal(saved.main,main);assert.equal(saved.token,token);
const planned=new Set(saved.common.overlayBlobs.map(x=>x.path));assert.equal(planned.size,42);
const subset=new Map([...bt].filter(([p])=>planned.has(p)));
const codePath=p=>/\.(?:m?js|cjs|html|tsx?|jsx)$/.test(p);
const blobs=new Map(),asyncExec=promisify(execFile);
async function readExact(p,h){
 let b;try{const c=fs.readFileSync(local+'/'+p);if(hash(c)===h)b=c}catch{}
 for(const useLocal of [true,false]){
  if(b)break;
  try{const c=git([...(useLocal?['-C',local]:[]),'cat-file','blob',h]);if(hash(c)===h)b=c}catch{}
 }
 if(!b){const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const r=JSON.parse(stdout);assert.equal(r.sha,h);assert.equal(r.encoding,'base64');b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size)}
 assert.equal(hash(b),h,p);return b;
}
const pins=saved.common.overlayBlobs;
for(let i=0;i<pins.length;i+=6)await Promise.all(pins.slice(i,i+6).map(async x=>{assert.equal(bt.get(x.path)?.sha,x.old);blobs.set(x.old,await readExact(x.path,x.old))}));
const get=(t,p)=>{const h=t.get(p)?.sha;assert(h,p);return blobs.get(h)};
function resolveSpec(p,s){
 if(!s||/^[a-z][a-z0-9+.-]*:|^\/\//i.test(s))return null;
 try{const u=new URL(s,'http://xpz.invalid/'+p.slice('public/'.length));return 'public/'+decodeURIComponent(u.pathname.slice(1));}catch{return null}
}
function scan(t){
 const edges=[],unresolved=[],unknown=[],byFile=new Map();
 for(const [p,{sha}] of t){
  if(!codePath(p))continue;
  const src=blobs.get(sha).toString('utf8'),found=[];
  // Deliberately conservative literal scan, followed by import/HTML/URL context classification.
  const literal=/(['"`])([^'"`\s<>\\]*?\.(?:m?js|cjs)(?:\?[^'"`\s<>\\#]*)?(?:#[^'"`\s<>\\]*)?)\1/g;
  for(const m of src.matchAll(literal)){
   const spec=m[2],target=resolveSpec(p,spec);if(!target||!t.has(target))continue;
   const at=m.index+1,before=src.slice(Math.max(0,m.index-400),m.index),after=src.slice(m.index+m[0].length,m.index+m[0].length+120);
   let kind='other-literal';
   if(/\bfrom\s*$/.test(before))kind='static-from';
   else if(/\bimport\s*$/.test(before))kind='static-side-effect';
   else if(/\bimport\s*\(\s*(?:\/\*[\s\S]*?\*\/\s*)?$/.test(before))kind='dynamic-literal';
   else if(/\bnew\s+URL\s*\(\s*$/.test(before)&&/^\s*,\s*import\.meta\.url/.test(after))kind='module-url';
   else if(/\bimport\s*\(\s*new\s+URL\s*\(\s*$/.test(before)&&/^\s*,\s*root\s*\)\.href/.test(after)&&src.includes("const root=new URL('.',document.currentScript.src);"))kind='dynamic-script-root-url';
   else if(p.endsWith('.html')&&/<script\b[^>]*\bsrc\s*=\s*$/i.test(before))kind='html-script';
   else if(p.endsWith('.html')&&/<link\b[^>]*\bhref\s*=\s*$/i.test(before)&&/\bmodulepreload\b/i.test(before.slice(before.lastIndexOf('<'))+after.slice(0,after.indexOf('>')+1)))kind='html-modulepreload';
   const e={from:p,to:target,spec,kind,start:at,end:at+spec.length,line:src.slice(0,m.index).split('\n').length};
   if(kind==='other-literal')unknown.push(e);else{edges.push(e);found.push(e);}
  }
  for(const m of src.matchAll(/\bimport\s*\(/g)){
   const tail=src.slice(m.index+m[0].length,m.index+m[0].length+220).trimStart();
   const line=src.slice(0,m.index).split('\n').length;
   if(/^['"]/.test(tail)||/^`[^`$]*`/.test(tail))continue;
   if(found.some(e=>e.line===line&&['module-url','dynamic-script-root-url'].includes(e.kind)))continue;
   unresolved.push({path:p,line,expression:tail.split(/\r?\n/)[0].slice(0,160)});
  }
  byFile.set(p,found);
 }
 return {edges,unknown,unresolved,byFile};
}
function closure(g,roots){
 const included=new Set(roots),parents=new Map();
 let changed=true;
 while(changed){changed=false;for(const e of g.edges)if(included.has(e.to)&&!included.has(e.from)){included.add(e.from);parents.set(e.from,e.to);changed=true}}
 const rewrites=g.edges.filter(e=>included.has(e.to));
 return {roots:[...roots].sort(),affected:[...included].sort(),html:[...included].filter(p=>p.endsWith('.html')).sort(),rewrites,unclassifiedTargetRefs:g.unknown.filter(e=>included.has(e.to)),dynamicExpressions:g.unresolved.filter(e=>included.has(e.path))};
}
function replaceOnce(s,from,to){assert.equal(s.split(from).length,2,'unique patch anchor '+from);return s.replace(from,to)}
let proposal=get(bt,origin).toString('utf8');assert.equal(hash(Buffer.from(proposal)),'ec0c405197f3ecdf476c0b046d04297541a4ef43');
proposal=replaceOnce(proposal,'applySpecimenPurchase,checkMapSpecimenAssumption}', 'applySpecimenPurchase,checkMapSpecimenAssumption,mapSpecimenClaimKey}');
proposal=replaceOnce(proposal,"      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);", "      const hasMapClaim=Object.hasOwn(step,'mapLootEvidence');\n      if(hasMapClaim&&Object.hasOwn(step,'facilityEvidence'))throw Error('map/facility evidence mixed');\n      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);");
proposal=replaceOnce(proposal,'      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);', "      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);\n      const claimKey=hasMapClaim?mapSpecimenClaimKey(step.mapLootEvidence):null;\n      if(claimKey!==null&&world.mapClaimKeys?.includes(claimKey))throw Error('duplicate map claim: '+claimKey);");
proposal=replaceOnce(proposal,"      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};","      if(claimKey!==null)world.mapClaimKeys=[...(world.mapClaimKeys||[]),claimKey];\n      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};");
assert.equal(hash(Buffer.from(proposal)),'3236dac8e093d8e27f8e482c24dc6f77b5bb888c');
function versioned(s){
 const i=s.indexOf('#'),fragment=i>=0?s.slice(i):'',url=i>=0?s.slice(0,i):s,q=url.indexOf('?'),path=q<0?url:url.slice(0,q),params=new URLSearchParams(q<0?'':url.slice(q+1));params.set('v',token);return path+'?'+params.toString()+fragment
}
function buildOverlay(c){
 const overlay=new Map([[origin,Buffer.from(proposal)]]),by=new Map();
 for(const e of c.rewrites){if(!by.has(e.from))by.set(e.from,[]);by.get(e.from).push(e)}
 for(const [p,edges] of by){
  assert.notEqual(p,origin,'cycle with origin needs explicit merge');
  let src=get(bt,p).toString('utf8');let last=src.length;
  for(const e of edges.sort((a,b)=>b.start-a.start)){assert(e.end<=last);assert.equal(src.slice(e.start,e.end),e.spec);src=src.slice(0,e.start)+versioned(e.spec)+src.slice(e.end);last=e.start;}
  overlay.set(p,Buffer.from(src));
 }
 // Verify the exact rewritten literals; every incoming edge of an affected dependency is bumped.
 for(const e of c.rewrites){assert(overlay.get(e.from).toString('utf8').includes(versioned(e.spec)));assert(resolveSpec(e.from,versioned(e.spec))===e.to);}
 return overlay
}
const baseCommon=closure(scan(subset),[origin]);assert.equal(baseCommon.affected.length,42);assert.equal(baseCommon.rewrites.length,66);const overlay=buildOverlay(baseCommon);
for(const x of pins)assert.equal(hash(overlay.get(x.path)),x.new,x.path);
console.log('OVERLAY '+JSON.stringify({files:overlay.size,rewrites:baseCommon.rewrites.length,priorReportBlob:hash(savedBytes),allPinnedHashesMatch:true}));
 const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
 const executablePath='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
 assert(fs.existsSync(executablePath));
 const assetCache=new Map(),requests=[],notFound=[],serverErrors=[],pageErrors=[];
 let phase='old';
 async function asset(p){
  const h=bt.get(p)?.sha;if(!h)return null;
  if(blobs.has(h))return blobs.get(h);
  if(assetCache.has(h))return assetCache.get(h);
  let b;
  try{const c=fs.readFileSync(local+'/'+p);if(hash(c)===h)b=c}catch{}
  for(const useLocal of [true,false]){
   if(b)break;
   try{const c=git([...(useLocal?['-C',local]:[]),'cat-file','blob',h]);if(hash(c)===h)b=c}catch{}
  }
  if(!b){
   const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});
   const r=JSON.parse(stdout);assert.equal(r.sha,h);assert.equal(r.encoding,'base64');b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size);
  }
  assert.equal(hash(b),h,p);assetCache.set(h,b);return b
 }
 const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':p.endsWith('.woff2')?'font/woff2':'application/octet-stream';
 const server=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://127.0.0.1');
   if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
   let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';
   assert(!p.split('/').includes('..'));
   const original=await asset(p);
   if(!original){notFound.push({phase,p});res.writeHead(404).end('not found');return}
   const bytes=phase==='proposal'&&overlay.has(p)?overlay.get(p):original;
   requests.push({phase,p,query:u.search,blob:hash(bytes)});
   res.writeHead(200,{'content-type':mime(p),'cache-control':p.endsWith('.html')?'no-store':'public, max-age=3600','content-length':bytes.length});res.end(bytes);
  }catch(e){serverErrors.push(String(e.message));res.writeHead(500).end('source error')}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});

const baseURL='http://127.0.0.1:'+server.address().port;
const direct='public/data/soldier-career-normalized-v1-direct.js',directBytes=await asset(direct);
assert.equal(hash(directBytes),'6d30b4a4bbacb5c06d3b6226ce26136eb4ccb89c');
const directRows=JSON.parse(directBytes.toString('utf8').split('export const directCareerRows = ')[1].trim().replace(/;$/,''));
const key=Object.keys(directRows).find(k=>k.startsWith('alternating:ALT4:'));assert(key);
const route=directRows[key];assert.equal(route.actions.length,2110);
const receiptCount=route.actions.filter(s=>s.type==='externalInputs'&&Object.hasOwn(s,'mapLootEvidence')).length;assert.equal(receiptCount,19);
let browser,context,page;const result={schema:'XPZ_C_REV48_SOLDIER_UI_V1',main,base,token,overlayCount:overlay.size,overlayHashesMatch:true,routeKey:key,routeSourceHash:route.hash,expectedActions:route.actions.length,expectedMapReceipts:receiptCount,checks:[],actualGameCertified:false,productionChanged:false,fullUiSuite:false};
const check=label=>{result.checks.push(label);console.log('PASS '+label)};
async function open(params){
 const p=await context.newPage();page=p;
 p.on('pageerror',e=>{pageErrors.push(e.message);console.log('PAGEERROR '+e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE '+m.text().slice(0,250))});
 p.on('requestfailed',req=>console.log('FAILED '+req.url()+' '+req.failure()?.errorText));
 await p.goto(baseURL+'/soldiers/modern/?'+new URLSearchParams(params),{waitUntil:'domcontentloaded',timeout:90000});
 try{await p.waitForFunction(()=>['validated','partial','rejected','error'].includes(document.querySelector('#originMaxima')?.dataset.validation)&&document.querySelector('#originTable thead th'),undefined,{timeout:120000});}
 catch(e){console.log('SOLDIER_LOAD_FAILURE '+JSON.stringify({phase,validation:await p.locator('#originMaxima').getAttribute('data-validation'),status:await p.locator('#catalogStatus').textContent(),requests:requests.length,notFound,serverErrors,pageErrors}));throw e}
 return p;
}
async function births(p){
 await p.waitForFunction(()=>document.querySelectorAll('#originTable tbody tr[data-origin-id]').length===72,undefined,{timeout:90000});
 return p.evaluate(()=>{
  const table=document.querySelector('#originTable');
  return {validation:document.querySelector('#originMaxima').dataset.validation,headers:[...table.querySelectorAll('thead th')].map(x=>x.textContent.trim()),rows:[...table.querySelectorAll('tbody tr[data-origin-id]')].map(r=>({origin:r.dataset.originId,body:r.dataset.bodyId,stats:[...r.querySelectorAll('td.num')].map(x=>x.textContent.trim())})).sort((a,b)=>a.origin.localeCompare(b.origin,'en'))};
 });
}
try{
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-gpu']});result.browser=browser.version();context=await browser.newContext();
 const q={routeStatus:'birth',metric:'birthMin',pageSize:'100'};
 await open(q);const baseline=await births(page);assert.equal(baseline.validation,'validated');assert.equal(baseline.rows.length,72);assert.equal(new Set(baseline.rows.map(r=>r.origin)).size,72);
 assert(baseline.headers.some(h=>/Mana/i.test(h)));assert(baseline.rows.every(r=>r.stats.length>=13));
 result.baseline={count:baseline.rows.length,headers:baseline.headers,first:baseline.rows[0],digest:createHash('sha256').update(JSON.stringify(baseline)).digest('hex')};
 check('actual old soldier screen validates source and renders 72 independent birth rows');
 await page.close();phase='proposal';
 await open(q);const after=await births(page);assert.deepEqual(after,baseline);
 result.proposalBirthDigest=createHash('sha256').update(JSON.stringify(after)).digest('hex');
 check('actual proposed soldier screen preserves all 72 birth rows and displayed numeric columns');
 // Exact saved route link, avoid automatically replaying an unrelated page of routes.
 await page.close();await open({q:key,routeStatus:'all',metric:'cap'});
 const exact=page.locator('#originTable tbody tr[data-route-key='+JSON.stringify(key)+']');
 await exact.waitFor({state:'attached',timeout:120000});
 await page.waitForFunction(k=>{const r=[...document.querySelectorAll('#originTable tbody tr')].find(x=>x.dataset.routeKey===k);return !!r?.querySelector('button')},key,{timeout:90000});
 const detail=exact.getByRole('button',{name:/이 경로 상세|시간순 재생 및 확인|시간순 육성 경로|복구된 시간순 경로|중단 지점 및 재생된 경로|원본 이력/}).first();
 await detail.click({timeout:60000});
 await page.waitForFunction(()=>document.querySelector('#routeResearchDialog[open] #routeResearchContent [data-logical-research-status]')!==null,undefined,{timeout:120000});
 const d=await page.evaluate(()=>{
  const host=document.querySelector('#routeResearchContent [data-logical-research-status]'),ledger=host.querySelector('[data-canonical-chronology] ol');
  return {kind:host.dataset.logicalResearchStatus,external:host.dataset.externalSpecimenStatus,acquisition:host.dataset.researchAcquisitionStatus,actions:ledger?.children.length??0,first:ledger?.firstElementChild?.textContent?.slice(0,220),last:ledger?.lastElementChild?.textContent?.slice(0,220),mapRows:[...ledger?.children||[]].map((li,i)=>({index:i+1,text:li.textContent})).filter(x=>/색인 임무 조건:|색인 임무 장비 회수:|색인 임무 생포:/.test(x.text)).map(x=>({index:x.index,text:x.text.slice(0,650)})),warning:host.querySelector('.warning')?.textContent?.slice(0,220),title:document.querySelector('#routeResearchTitle').textContent};
 });
 result.detail=d;console.log('DETAIL '+JSON.stringify(d));
 assert.equal(d.kind,'conditional-replayed');assert.equal(d.actions,2110);assert.equal(d.mapRows.length,19);
 assert.equal(d.external,'assumed');assert.equal(d.acquisition,'specimen-unresolved');assert(d.warning);
 check('actual ALT4 detail displays all 2110 chronological actions and 19 indexed map receipt notes, without game certification');
 await page.locator('#routeResearchContent [data-canonical-chronology] > summary').click();assert.equal(await page.locator('#routeResearchContent [data-canonical-chronology]').evaluate(x=>x.open),true);
 await page.locator('#routeResearchClose').click();assert.equal(await page.locator('#routeResearchDialog').evaluate(x=>x.open),false);
 check('chronological ledger opens and closes through actual user controls');
 const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>x.name));
 const affectedResources=resources.flatMap(s=>{const u=new URL(s);const p='public'+u.pathname;return planned.has(p)&&!p.endsWith('.html')?[{p,query:u.search}]:[]});
 result.affectedBrowserResources=affectedResources;
 assert(affectedResources.some(x=>x.p===origin));assert(affectedResources.some(x=>x.p==='public/soldiers/modern/comparison-main.js'));assert(affectedResources.every(x=>new URLSearchParams(x.query).get('v')===token),'stale affected module URL');
 assert(requests.some(x=>x.phase==='proposal'&&x.p===origin&&x.blob===hash(overlay.get(origin))));
 assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);
 check('actual soldier HTML loads only new URLs for observed affected modules');
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1}
finally{result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;result.requests=requests.length;result.verifiedExtraAssets=assetCache.size;result.newOriginRequests=requests.filter(x=>x.phase==='proposal'&&x.p===origin);console.log('RESULT '+JSON.stringify(result));await browser?.close();await new Promise(resolve=>server.close(resolve));}
