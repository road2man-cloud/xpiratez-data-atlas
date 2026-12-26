// C rev54: actual item UI cache rollover, reusing the saved rev53 plan.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const mode=process.argv[2];assert(['modern','legacy'].includes(mode));
const local='D:/xpiratez-data-atlas',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',c='2821b86f8a3d264788cdba8c5e05df94ba9e7605';
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const opts={maxBuffer:192*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},timeout:60000,stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const tree=ref=>new Map(git(['ls-tree','-r','-z',ref,'public']).toString().split('\0').filter(Boolean).map(x=>{const [a,p]=x.split('\t');return [p,a.split(' ')[2]]}));
const bt=tree(base),cache=new Map(),pending=new Map(),asyncExec=promisify(execFile);
async function exact(p,h){
 assert(h,p);if(cache.has(h))return cache.get(h);if(pending.has(h))return pending.get(h);
 const task=(async()=>{let b;try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}
 for(const l of [true,false]){if(b)break;try{const x=git([...(l?['-C',local]:[]),'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const r=JSON.parse(stdout);assert.equal(r.sha,h);assert.equal(r.encoding,'base64');b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size);}
 assert.equal(hash(b),h,p);cache.set(h,b);return b;})();
 pending.set(h,task);try{return await task}finally{pending.delete(h)}
}
const planFile='XPZ-C-0001-rev53-hardened-import-graph-result.json',planBytes=fs.readFileSync(planFile);
assert.equal(hash(planBytes),'41288e13cbe807b52c52b7ccba39d08b63754f93');const plan=JSON.parse(planBytes);assert.equal(plan.base,base);
const token=plan.token,planned=new Map(plan.blobs.map(x=>[x.path,x]));assert.equal(planned.size,45);assert.equal(plan.rewrites.length,73);
const old=new Map(),effective=new Map();
for(let i=0;i<plan.blobs.length;i+=6)await Promise.all(plan.blobs.slice(i,i+6).map(async x=>{assert.equal(bt.get(x.path),x.before);old.set(x.path,await exact(x.path,x.before));}));
for(const [p,b] of old)effective.set(p,b);
for(const x of plan.patchInputs)await exact(x.path,x.blob);
const bInput=plan.patchInputs.find(x=>x.path.startsWith('docs/'));
const roots=new Set(plan.rootEngineBlobs.map(x=>x.path));
const virtualFs={readFileSync(p){const b=effective.get(p)||(p===bInput.path?cache.get(bInput.blob):null);assert(b,p);return b},writeFileSync(p,b){assert(roots.has(p),p);effective.set(p,Buffer.from(b))}};
const forward='public/research-v2/forward/forward-core.js';assert.equal(hash(effective.get(forward)),'229444f907104e9767b6c16a2f77a59d1f44e639');
for(const name of ['shared','hardened']){
 const x=plan.patchInputs.find(x=>x.path.endsWith('residence-'+name+'-patch.mjs'));
 const src=cache.get(x.blob).toString().replace(/^import .*;\r?$/gm,'');
 vm.runInNewContext(src,{fs:virtualFs,assert,createHash,Buffer,process:{argv:['node',x.path,bInput.path]},console},{filename:x.path,timeout:10000});
}
for(const x of plan.blobs)assert.equal(hash(effective.get(x.path)),x.effective,x.path);
const overlay=new Map(effective);
for(const [p,bytes] of effective){
 const lines=bytes.toString().split('\n');
 const grouped=new Map();
 for(const e of plan.rewrites.filter(e=>e.from===p)){const k=JSON.stringify([e.line,e.old,e.new]);grouped.set(k,(grouped.get(k)||0)+1)}
 for(const [k,n] of grouped){const [line,from,to]=JSON.parse(k);const s=lines[line-1];assert.equal(s.split(from).length-1,n,p+':'+line);lines[line-1]=s.split(from).join(to)}
 overlay.set(p,Buffer.from(lines.join('\n')));
}
for(const x of plan.blobs)assert.equal(hash(overlay.get(x.path)),x.rollout,x.path);
console.log('OVERLAY '+JSON.stringify({files:overlay.size,rewrites:plan.rewrites.length,planBlob:hash(planBytes),allHashesMatch:true}));
const assets=async p=>bt.has(p)?exact(p,bt.get(p)):null;
const modernItems=mode==='modern'?JSON.parse(await assets('public/data/items-v2-index.json')):null;
const legacyItems=mode==='legacy'?JSON.parse(await assets('public/items/acquisition-index.json')):null;
const legacyResearch=mode==='legacy'?JSON.parse(await assets('public/research/acquisition-index.json')):null;
const id='STR_BILLHOOK',gate='STR_JACKSTOWN_SCOUTING';
if(modernItems){assert.equal(modernItems.meta.sourceVersion,'v.o2');const x=modernItems.items.find(x=>x.id===id);assert(!Object.hasOwn(x.fields,'requires'));assert.deepEqual(x.fields.requiresBuy,[gate]);assert.equal(x.fields.costBuy,175)}
if(legacyItems){assert.equal(legacyItems.meta.sourceVersion,'v.o1.1.1');const x=legacyItems.items[id];assert.deepEqual(x.requires,[]);assert.deepEqual(x.requiresBuy,[gate]);assert.equal(x.costBuy,175);assert.equal(legacyResearch.topics.STR_RETICULAN_ELECTROGUN.needItem,true);}
let phase='old',browser,context;
const requests=[],notFound=[],serverErrors=[],pageErrors=[],cacheEvents=[];
const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':p.endsWith('.woff2')?'font/woff2':'application/octet-stream';
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
 let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
 const b=phase==='proposal'&&overlay.has(p)?overlay.get(p):await assets(p);
 if(!b){notFound.push({phase,p});res.writeHead(404).end('not found');return}
 requests.push({phase,p,query:u.search,blob:hash(b)});
 res.writeHead(200,{'content-type':mime(p),'cache-control':p.endsWith('.html')?'no-store':'public, max-age=3600','content-length':b.length});res.end(b);
}catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
const url='http://127.0.0.1:'+server.address().port;
const result={schema:'XPZ_C_REV54_ITEMS_BROWSER_V1',mode,base,c,planBlob:hash(planBytes),token,checks:[],cases:[],productionChanged:false,actualGameCertified:false,actualProductionCachePolicyTested:false,fullRouteRepeated:false};
const check=s=>{result.checks.push(s);console.log('PASS '+s)};
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
const routeSelector=mode==='modern'?'#detail-research [data-logical-research-status]':'#itemTechHost [data-method-research-chronology] [data-logical-research-status]';
async function ready(page,selector=routeSelector){await page.waitForFunction(s=>{const e=document.querySelector(s);return e&&e.dataset.logicalResearchStatus&&e.dataset.logicalResearchStatus!=='loading'},selector,{timeout:90000});return page.evaluate(s=>{const e=document.querySelector(s),ledger=e.querySelector('[data-canonical-chronology] ol');return {status:e.dataset.logicalResearchStatus,external:e.dataset.externalSpecimenStatus??null,acquisition:e.dataset.researchAcquisitionStatus??null,text:e.textContent,ledger:ledger?[...ledger.children].map(x=>x.textContent):[],milestones:[...e.querySelectorAll('[data-milestone-status]')].map(x=>({status:x.dataset.milestoneStatus,text:x.textContent}))}},selector)}
async function probe(){
 const page=await context.newPage();page.on('pageerror',e=>{pageErrors.push({phase,message:e.message});console.log('PAGEERROR '+e.message)});
 const start=requests.length;
 try{
  await page.goto(url+(mode==='modern'?'/items-v2/':'/items/#item='+id),{waitUntil:'domcontentloaded',timeout:90000});
  let d;
  if(mode==='modern'){
   await page.locator('#items tr').first().waitFor({timeout:90000});await page.locator('#search').fill(id);
   await page.locator('#items tr').filter({hasText:id}).locator('button.item-name').click();
   const sel=page.getByLabel('아이템 연구 요구 종류');await sel.waitFor({timeout:90000});assert.equal(await sel.inputValue(),'1');
   const options=await sel.locator('option').allTextContents();assert.deepEqual(options,['일반 연구 요구 (requires)','구매 연구 요구 (requires + requiresBuy)']);
   const buy=await ready(page);assert.equal(buy.status,'conditional-replayed',buy.text.slice(0,800));assert(buy.ledger.some(s=>s.includes(gate)),buy.text.slice(0,800));
   assert.match(buy.text,/게임 미인증/);
   const fields=await page.locator('#detail-fields tr').allTextContents();assert(fields.some(s=>s.includes('requiresBuy')&&s.includes(gate)));assert(!fields.some(s=>/^requires(?!Buy)/.test(s)));
   await sel.selectOption('0');const general=await ready(page);assert.equal(general.status,'no-research-required');assert.equal(general.ledger.length,0);assert.match(general.text,/실제 구매\/사용 가능 여부는 별도/);
   d={id,options,buy,general,fields,meta:await page.locator('#detail-meta').textContent()};
   const extra=await page.evaluate(async({token,mode})=>{const p='/tech-research-chronology.js'+(mode==='proposal'?'?v='+token:'?v=20261202-primary-completion-2');const {itemResearchGateOptions:f}=await import(p);const data=await (await fetch('/data/items-v2-index.json')).json();return ['STR_RETICULAN_ELECTROGUN','STR_BANDAGE'].map(id=>({id,options:f(data.items.find(x=>x.id===id).fields)}))},{token,mode:phase});
   assert.deepEqual(extra[0].options.map(x=>x.ids),[['STR_RETICULAN_ELECTROGUN'],['STR_RETICULAN_ELECTROGUN','STR_CONTACT_RETICULANS']]);assert.equal(extra[1].options[0].sharedPurchase,true);
   d.apiCases=extra;
  }else{
   const launch=page.locator('#detail [data-open-item-tech="'+id+'"]');await launch.waitFor({timeout:90000});await launch.click();
   await page.locator('#itemTechDialog[open] [data-tech-viewer]').waitFor({timeout:90000});
   const buyNode=page.locator('#itemTechHost .tech-node').filter({hasText:'상점 구매 후보'}).first();await buyNode.click();
   const buy=await ready(page);assert.equal(buy.status,'conditional-replayed',buy.text.slice(0,800));assert(buy.ledger.some(x=>x.includes(gate)),buy.text.slice(0,800));assert.match(buy.text,/게임 미인증/);
   const panel=page.locator('#purchaseReadinessHost .purchase-readiness-panel');await panel.locator('summary').click();assert.equal(await panel.getAttribute('data-purchase-status'),'unverified');
   const research=panel.locator('select[data-purchase-state="research"][data-purchase-id="'+gate+'"]');assert.equal(await research.count(),1);
   await research.selectOption('no');assert.equal(await panel.getAttribute('data-purchase-status'),'blocked');
   const blocked=await panel.locator('.purchase-check-result').textContent();assert.match(blocked,/현재 입력에서 막힌 구매 조건/);
   await research.selectOption('yes');assert.equal(await panel.getAttribute('data-purchase-status'),'unverified');
   const unknown=await panel.locator('.purchase-check-result').textContent();
   await panel.locator('.purchase-check-reset').click();assert.equal(await research.inputValue(),'unknown');
   // Source-backed real adapter probe: no costly second full route replay.
   const extra=await page.evaluate(async()=>{
    const a=await import('/items/acquisition-tech-adapter.js?v=20261201-shared-manufacture-stock-1');
    const [idx,rs]=await Promise.all(['/items/acquisition-index.json','/research/acquisition-index.json'].map(u=>fetch(u).then(r=>r.json())));
    const id='STR_RETICULAN_ELECTROGUN',adapter=a.createLegacyItemTechAdapter(idx,rs,id);
    const group=a.legacyAcquisitionResearchGroup({sourceKind:'buy',owner:id},idx,rs);
    const root=adapter.root,rootExpansion=adapter.expand(root),buy=rootExpansion.children.find(n=>n.sourceKind==='buy'),nodes=adapter.expand(buy).children;
    return {ids:group.ids,nodes:nodes.map(n=>({id:n.id,kind:n.kind,description:adapter.describe(n)})),needItem:rs.topics[id].needItem,destroyItem:rs.topics[id].destroyItem};
   });
   assert.deepEqual(extra.ids,['STR_RETICULAN_ELECTROGUN','STR_CONTACT_RETICULANS']);assert(extra.needItem&&extra.destroyItem);
   assert(extra.nodes.some(x=>x.id==='BUY_SPECIMEN_CYCLE:STR_RETICULAN_ELECTROGUN'&&JSON.stringify(x).includes('불가능 확정 아님')));
   d={id,buy,blocked,unknown,specimenAdapter:extra};
  }
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>({url:x.name,transferSize:x.transferSize})));
  const affected=resources.map(x=>{const u=new URL(x.url);return {p:'public'+u.pathname,query:u.search,transferSize:x.transferSize}}).filter(x=>planned.has(x.p)&&!x.p.endsWith('.html'));
  const needed=[mode==='modern'?'public/items-v2/app.js':'public/items/app.js',mode==='modern'?'public/tech-research-chronology.js':'public/soldiers/modern/acquisition-tech-view.js','public/soldiers/modern/logical-research-route.js','public/soldiers/modern/origin-witness.js','public/soldiers/modern/specimen-supply.js','public/soldiers/modern/campaign-proof.js'];
  for(const p of needed)assert(affected.some(x=>x.p===p),'missing actual resource '+p);
  if(phase==='proposal'){
   assert(affected.every(x=>new URLSearchParams(x.query).get('v')===token),'stale affected URL');
   for(const p of needed)assert(requests.slice(start).some(x=>x.p===p&&x.query==='?v='+token&&x.blob===planned.get(p).rollout),'missing exact response '+p);
  }else for(const p of needed)assert(requests.slice(start).some(x=>x.p===p&&x.blob===planned.get(p).before),'missing old exact response '+p);
  const other=resources.filter(x=>mode==='modern'?/\/(?:items|research)\/(?:acquisition-index|data\/manifest)\.json/.test(x.url):/\/data\/(?:soldiers-modern-index|soldier-source-catalog|items-v2-index|research-v2-index)\.json/.test(x.url));
  assert.equal(other.length,0,'cross-version source fetched');
  const report={phase,detailDigest:digest(d),detail:d,affected,otherVersionResources:other};
  console.log('DETAIL '+JSON.stringify({phase,status:d.buy.status,actions:d.buy.ledger.length,affected:affected.length,digest:report.detailDigest}));
  return report;
 }catch(e){console.log('PAGE_FAILURE '+JSON.stringify({phase,error:String(e.message),body:(await page.locator('body').innerText().catch(()=>'' )).slice(0,2000),notFound,serverErrors,pageErrors}));throw e}
 finally{await page.close()}
}
try{
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu']});result.browser=browser.version();context=await browser.newContext();
 const a=await probe();result.cases.push(a);check('old item UI exercised, exact original assets served with 3600s cache');
 phase='proposal';const b=await probe();result.cases.push(b);assert.deepEqual(b.detail,a.detail);check('new item UI exactly equals baseline detail and path, uses only new affected URLs and exact bytes');
 assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);check('no browser page or server errors');result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1}
finally{result.requests=requests.length;result.verifiedAssets=cache.size;result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;result.relevantRequests=requests.filter(x=>planned.has(x.p));console.log('RESULT '+JSON.stringify(result));await browser?.close();await new Promise(r=>server.close(r))}
