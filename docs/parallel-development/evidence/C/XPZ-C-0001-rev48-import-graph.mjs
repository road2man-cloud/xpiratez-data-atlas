// XPZ-C-0001 rev48: immutable public module dependency audit and virtual cache rollout plan.
// Reads only Git-pinned bytes (local files usable only if their Git blob SHA1 agrees).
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
const mt=tree(main),bt=tree(base);
const codePath=p=>/\.(?:m?js|cjs|html|tsx?|jsx)$/.test(p);
const refs=new Map(),blobs=new Map(),readStats={localExact:0,localObject:0,isolatedObject:0,missing:[]};
for(const tree of [mt,bt])for(const [p,{sha}] of tree)if(codePath(p)&&!refs.has(sha))refs.set(sha,p);
for(const [h,p] of refs){
 try{const b=fs.readFileSync(local+'/'+p);if(hash(b)===h){blobs.set(h,b);readStats.localExact++;}}catch{}
}
function batch(hashes,localStore){
 if(!hashes.length)return;
 const raw=git([...(localStore?['-C',local]:[]),'cat-file','--batch'],{input:hashes.join('\n')+'\n'});
 let pos=0;
 for(const wanted of hashes){
  const end=raw.indexOf(10,pos);assert(end>=pos);
  const header=raw.toString('utf8',pos,end);pos=end+1;
  if(header.endsWith(' missing'))continue;
  const [h,type,n]=header.split(' ');assert.equal(h,wanted);assert.equal(type,'blob');
  const size=Number(n);assert(Number.isSafeInteger(size)&&size>=0&&pos+size<raw.length);
  const b=raw.subarray(pos,pos+size);pos+=size;assert.equal(raw[pos++],10);assert.equal(hash(b),wanted);
  blobs.set(h,b);readStats[localStore?'localObject':'isolatedObject']++;
 }
 assert.equal(pos,raw.length);
}
for(const useLocal of [true,false]){
 const pending=[...refs.keys()].filter(h=>!blobs.has(h));
 for(let i=0;i<pending.length;i+=24)batch(pending.slice(i,i+24),useLocal);
}
// Exact GitHub blob API fallback for partial clone holes, bounded concurrency.
readStats.remoteApi=0;readStats.remoteFailures=[];
const asyncExec=promisify(execFile);
const absent=[...refs].filter(([h])=>!blobs.has(h));
for(let i=0;i<absent.length;i+=6){
 await Promise.all(absent.slice(i,i+6).map(async([h,p])=>{
  try{
   const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});
   const r=JSON.parse(stdout);assert.equal(r.sha,h);assert.equal(r.encoding,'base64');const b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size);assert.equal(hash(b),h);blobs.set(h,b);readStats.remoteApi++;
  }catch(e){readStats.remoteFailures.push({path:p,sha:h,reason:String(e.message).slice(0,300)});}
 }));
}
readStats.missing=[...refs].filter(([h])=>!blobs.has(h)).map(([sha,path])=>({path,sha}));
console.log('INVENTORY '+JSON.stringify({mainFiles:[...mt.keys()].filter(codePath).length,baseFiles:[...bt.keys()].filter(codePath).length,uniqueCodeBlobs:refs.size,verified:blobs.size,readStats}));
assert.equal(readStats.missing.length,0,'incomplete source inventory');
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
const gm=scan(mt),gb=scan(bt);
function closure(g,roots){
 const included=new Set(roots),parents=new Map();
 let changed=true;
 while(changed){changed=false;for(const e of g.edges)if(included.has(e.to)&&!included.has(e.from)){included.add(e.from);parents.set(e.from,e.to);changed=true}}
 const rewrites=g.edges.filter(e=>included.has(e.to));
 return {roots:[...roots].sort(),affected:[...included].sort(),html:[...included].filter(p=>p.endsWith('.html')).sort(),rewrites,unclassifiedTargetRefs:g.unknown.filter(e=>included.has(e.to)),dynamicExpressions:g.unresolved.filter(e=>included.has(e.path))};
}
const changedModules=[...bt].filter(([p,b])=>codePath(p)&&!p.endsWith('.html')&&b.sha!==mt.get(p)?.sha).map(([p])=>p);
const deletedModules=[...mt.keys()].filter(p=>codePath(p)&&!bt.has(p));
const mainCommon=closure(gm,[origin]),baseCommon=closure(gb,[origin]),baseRollout=closure(gb,new Set([origin,...changedModules]));
const compact=c=>({roots:c.roots,affected:c.affected,html:c.html,rewrites:c.rewrites.length,unclassifiedTargetRefs:c.unclassifiedTargetRefs.map(({from,to,spec,line})=>({from,to,spec,line})),dynamicExpressions:c.dynamicExpressions});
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
const overlay=buildOverlay(baseCommon);
const overlayBlobs=[...overlay].map(([path,b])=>({path,old:bt.get(path).sha,new:hash(b),changed:hash(b)!==bt.get(path).sha})).sort((a,b)=>a.path.localeCompare(b.path));
const graph={schema:'XPZ_C_REV48_IMPORT_GRAPH_V2',main,base,token,readStats,globalDynamicExpressions:gb.unresolved,mainFileCount:[...mt.keys()].filter(codePath).length,baseFileCount:[...bt.keys()].filter(codePath).length,verifiedCodeBlobs:blobs.size,mainEdges:gm.edges.length,baseEdges:gb.edges.length,changedModules,deletedModules,mainCommon:compact(mainCommon),baseCommon:compact(baseCommon),baseRollout:compact(baseRollout),overlayBlobs,sourceInventoryCompleteForExtensions:true,completeRuntimeGraphClaim:false,productionChanged:false};
console.log('GRAPH '+JSON.stringify(graph));
if(process.argv.includes('--browser')){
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
 const target=baseURL+'/research-v2/forward/';
 let browser,context,page;
 const result={schema:'XPZ_C_REV48_FORWARD_UI_ROLLOUT_V1',base,main,token,fullUiSuite:false,actualProductionCachePolicyTested:false,productionChanged:false,actualGameCertified:false,checks:[]};
 const check=label=>{result.checks.push(label);console.log('PASS '+label)};
 const exportRoute=async()=>JSON.parse(await page.locator('#export').inputValue());
 async function open(){
  page=await context.newPage();
  page.on('pageerror',e=>pageErrors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')console.log('BROWSER_CONSOLE '+m.text())});
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:60000});
  try{await page.waitForFunction(()=>document.querySelector('#controls')?.hidden===false&&document.querySelector('#export')?.value?.length>0,undefined,{timeout:60000});}
  catch(e){console.log('UI_LOAD_FAILURE '+JSON.stringify({phase,message:await page.locator('#message').textContent(),pageErrors,serverErrors,notFound}));throw e}
 }
 try{
  browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-gpu']});result.browser=browser.version();context=await browser.newContext();
  await open();
  assert.equal((await exportRoute()).steps.length,0);
  await page.locator('#difficulty').selectOption('1');await page.locator('#set-difficulty').click();
  assert.equal((await exportRoute()).steps.length,1);
  await page.locator('#undo').click();assert.equal((await exportRoute()).steps.length,0);
  check('old actual forward HTML loads, difficulty action and undo work; cache warmed');
  await page.close();phase='proposal';
  await open();
  const blank=await exportRoute();assert.equal(blank.steps.length,0);
  const probe=await page.evaluate(async ({token})=>{
   const {loadRuntime}=await import('/db-runtime.js');
   const core=await import('/research-v2/forward/forward-core.js?v='+token);
   const supply=await import('/soldiers/modern/specimen-supply.js?v=20261201-map-condition-1');
   const [raw,cat]=await Promise.all([loadRuntime('../../data/soldiers-modern-index.json'),loadRuntime('../../data/soldier-source-catalog.json')]);
   const data=core.prepareForwardData(raw,cat),keys=Object.keys(data.itemSupply||{}).sort();
   for(const item of keys){
    for(const route of supply.mapSpecimenRoutes(data,item,1,0)){
     if(route.evidence.month!==0||route.researchPositive.length||route.itemPositive.length)continue;
     const s=core.newForwardSession(data),step={type:'externalInputs',items:{[item]:1},functions:[],funds:0,assumption:true,reason:'source-bound indexed browser regression only',mapLootEvidence:route.evidence};
     const accepted=s.append(step);if(!accepted.ok)continue;
     return {item,step,key:supply.mapSpecimenClaimKey(route.evidence),claims:s.current().mapClaimKeys??null,route:s.exportRoute()};
    }
   }
   return {missing:true};
  },{token});
  assert(!probe.missing,'no immediately eligible indexed map receipt available for UI probe');
  assert.deepEqual(probe.claims,[probe.key]);assert.deepEqual(probe.route,{...blank,steps:[probe.step]});
  result.fixture={item:probe.item,evidence:probe.step.mapLootEvidence,key:probe.key,conditionalOnly:true};
  check('new real forward page uses proposed common world metadata on indexed month-zero receipt');
  const one=probe.route,duplicate={...one,steps:[probe.step,probe.step]};
  await page.locator('#import').fill(JSON.stringify(one));await page.locator('#import-button').click();
  assert.match(await page.locator('#message').textContent(),/경로 전체를 시작부터 시간순 재생/);
  assert.deepEqual(await exportRoute(),one);
  check('actual UI accepts one source-bound receipt through JSON import');
  await page.locator('#import').fill(JSON.stringify(duplicate));await page.locator('#import-button').click();
  const denied=await page.locator('#message').textContent();assert.match(denied,/가져오기 거부/);assert.match(denied,/이미 회수한 지도 표본 증거|duplicate map claim/);
  assert.deepEqual(await exportRoute(),one);result.rejection=denied;
  check('actual UI rejects duplicate receipt atomically and preserves existing exported route');
  await page.locator('#undo').click();assert.deepEqual(await exportRoute(),blank);
  await page.locator('#import').fill(JSON.stringify(one));await page.locator('#import-button').click();assert.deepEqual(await exportRoute(),one);
  check('actual UI undo releases receipt and reimport succeeds');
  const affected=new Set(baseCommon.affected.filter(p=>!p.endsWith('.html')));
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>x.name));
  const affectedResources=resources.flatMap(s=>{const u=new URL(s);const p='public'+u.pathname;return affected.has(p)?[{p,query:u.search}]:[]});
  result.affectedBrowserResources=affectedResources;
  assert(affectedResources.some(x=>x.p===origin&&new URLSearchParams(x.query).get('v')===token));
  assert(affectedResources.some(x=>x.p==='public/research-v2/forward/forward-app.js'));
  assert(affectedResources.every(x=>new URLSearchParams(x.query).get('v')===token),'stale affected URL in actual UI');
  assert(requests.some(x=>x.phase==='proposal'&&x.p===origin&&x.blob===hash(Buffer.from(proposal))&&new URLSearchParams(x.query).get('v')===token));
  assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);
  check('actual HTML-to-engine graph requests only new URLs for loaded affected modules');
  result.ok=true;
 }catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1}
 finally{
  result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;result.verifiedExtraAssets=assetCache.size;result.requests=requests.length;result.newOriginRequests=requests.filter(x=>x.phase==='proposal'&&x.p===origin);
  console.log('UI_RESULT '+JSON.stringify(result));await browser?.close();await new Promise(resolve=>server.close(resolve));
 }
}
