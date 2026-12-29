// XPZ-C-0001 rev49: actual research and manufacture detail dynamic imports under the verified common guard overlay.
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
const observedMain='94bc606d83c0628e7adfbaeedac50f0d6a894e5a';
const selected=[
 {kind:'research',id:'STR_RECRUITMENT',indexBlob:'3469de6013a0e8ae963889fbbe83be84de4b6a5e',count:4629},
 {kind:'manufacture',id:'STR_BANDIT_BOY_ROBBERY',indexBlob:'9e7aa0d7bb6c6b5a456ddbaaec972c4be3939984',count:2175}
];
let browser,context,page;
const result={schema:'XPZ_C_REV49_TECH_DYNAMIC_UI_V1',observedMain,pinnedGraphMain:main,base,token,overlayCount:overlay.size,overlayHashesMatch:true,checks:[],cases:[],actualGameCertified:false,productionChanged:false,fullUiSuite:false};
const check=label=>{result.checks.push(label);console.log('PASS '+label)};
for(const c of selected){
 const b=await asset('public/data/'+c.kind+'-v2-index.json');assert.equal(hash(b),c.indexBlob);
 const db=JSON.parse(b);assert.equal(db.entries.length,c.count);
 const row=db.entries.find(x=>x.id===c.id);assert(row);c.row=row;
}
assert.deepEqual(selected[0].row.fields.dependencies,['STR_JACKSTOWN_SCOUTING','STR_LOOT_DISTRIBUTION']);
assert.deepEqual(selected[1].row.fields.requires,['STR_BANDIT_BOY']);
assert.deepEqual(selected[1].row.fields.requiredItems,{STR_BANDIT_BOY:1});
const open=async(c)=>{
 const p=await context.newPage();page=p;
 p.on('pageerror',e=>{pageErrors.push(e.message);console.log('PAGEERROR '+e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE '+m.text().slice(0,220))});
 await p.goto(baseURL+'/'+c.kind+'-v2/?q='+encodeURIComponent(c.id),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForFunction(()=>document.getElementById('status')?.dataset.state==='validated',undefined,{timeout:90000});
 const row=p.locator('#rows tr[data-id='+JSON.stringify(c.id)+']');
 await row.locator('button.item-name').click({timeout:30000});
 assert(await p.locator('#detail').isVisible());
 assert((await p.locator('#detail-meta').innerText()).startsWith(c.id+' ·'));
 const host=p.locator('#detail-links [aria-label="공통 시간순 연구경로"]');
 try{await p.waitForFunction(()=>{const el=document.querySelector('#detail-links [data-logical-research-status]');return el&&el.dataset.logicalResearchStatus!=='loading'},undefined,{timeout:120000})}
 catch(e){console.log('DETAIL_FAILURE '+JSON.stringify({phase,kind:c.kind,status:await p.locator('#status').textContent(),host:(await host.textContent()).slice(0,800),notFound,serverErrors,pageErrors}));throw e}
 const d=await p.evaluate(()=>{
  const root=document.querySelector('#detail-links [aria-label="공통 시간순 연구경로"]');
  const output=root.querySelector('[data-logical-research-status]');
  const ledger=output.querySelector('[data-canonical-chronology] ol');
  return {name:document.querySelector('#detail-name').textContent,meta:document.querySelector('#detail-meta').textContent,
   fields:Object.fromEntries([...document.querySelectorAll('#detail-fields tr')].map(r=>[r.querySelector('th').textContent,r.querySelector('td pre').textContent])),
   panelSummary:root.querySelector(':scope > details > summary')?.textContent,
   panelNote:root.querySelector(':scope > details > p')?.textContent,
   status:output.dataset.logicalResearchStatus,external:output.dataset.externalSpecimenStatus??null,acquisition:output.dataset.researchAcquisitionStatus??null,
   actions:ledger?.children.length??0,ledger:ledger?[...ledger.children].map(x=>x.textContent):[],
   milestones:[...output.querySelectorAll('[data-milestone-status]')].map(x=>({status:x.dataset.milestoneStatus,acquisition:x.dataset.milestoneAcquisition,text:x.textContent})),
   paragraphs:[...output.querySelectorAll(':scope > p')].map(x=>x.textContent),
   wholeText:output.textContent};
 });
 assert.equal(d.status,'conditional-replayed',c.kind+': '+d.wholeText.slice(0,500));assert(d.actions>0);assert.match(d.panelNote,/조건부/);
 assert(d.wholeText.includes('게임 미인증')||d.wholeText.includes('실제 게임 미인증'));
 if(c.kind==='manufacture'){
  assert.match(d.panelSummary,/재료 동시 확보/);
  assert.match(d.panelNote,/제조 실행·소비·시설·자금은 별도/);
  assert.equal(d.milestones.length,1);assert.equal(d.milestones[0].status,'ready');
  assert.match(d.milestones[0].text,/동시 보유 확인|동시 보유 조건 충족/);
  assert.match(d.wholeText,/제조 1회분 · 연구 및 명시 재료 동시 보유 조건부 재생 성공/);
 }else{
  assert.match(d.panelSummary,/시간순 연구 트리/);
  assert(d.ledger.some(t=>t.includes(c.id)));
 }
 const values=await p.evaluate(()=>performance.getEntriesByType('resource').map(x=>x.name));
 const resources=values.flatMap(s=>{const u=new URL(s);const p='public'+u.pathname;return planned.has(p)&&!p.endsWith('.html')?[{p,query:u.search}]:[]});
 const names=new Set(resources.map(x=>x.p));
 for(const required of ['public/tech-v2.js','public/tech-research-chronology.js','public/soldiers/modern/logical-research-route.js',origin])assert(names.has(required),'missing actual module resource '+required);
 if(phase==='proposal')assert(resources.every(x=>new URLSearchParams(x.query).get('v')===token),'stale affected module URL');
 const digest=createHash('sha256').update(JSON.stringify(d)).digest('hex');
 const summary={kind:c.kind,id:c.id,name:d.name,fields:c.row.fields,status:d.status,external:d.external,acquisition:d.acquisition,actions:d.actions,milestones:d.milestones,paragraphs:d.paragraphs.map(x=>x.slice(0,400)),digest,resources};
 console.log('DETAIL '+JSON.stringify({phase,...summary}));
 await p.locator('#close').click();assert.equal(await p.locator('#detail').isVisible(),false);
 await p.close();return {d,summary};
};
try{
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-gpu']});
 result.browser=browser.version();context=await browser.newContext();
 // Warm both actual entrypoints in the same browser context before the source swap.
 const baseline=[];
 for(const c of selected){const x=await open(c);baseline.push(x);check('old actual '+c.kind+' detail opens and replays selected source gates');}
 phase='proposal';
 for(let i=0;i<selected.length;i++){
  const c=selected[i],after=await open(c),before=baseline[i];
  assert.deepEqual(after.d,before.d,c.kind+' detail changed after guard proposal');
  assert.equal(after.summary.digest,before.summary.digest);
  result.cases.push({kind:c.kind,id:c.id,indexBlob:c.indexBlob,entryCount:c.count,baseline:before.summary,proposal:after.summary,deepEqual:true});
  check('proposed actual '+c.kind+' detail preserves full chronological text, source fields and gate status; new module URLs verified');
 }
 assert.equal(result.cases.length,2);assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);
 for(const p of ['public/tech-v2.js','public/tech-research-chronology.js','public/soldiers/modern/logical-research-route.js',origin]){
  assert(requests.some(x=>x.phase==='proposal'&&x.p===p&&x.query==='?v='+token&&x.blob===hash(overlay.get(p))),p);
 }
 check('actual classic-script dynamic import chain fetched exact proposed bytes through warmed cache');
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1;}
finally{
 result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;result.requests=requests.length;result.verifiedExtraAssets=assetCache.size;
 result.proposalDynamicRequests=requests.filter(x=>x.phase==='proposal'&&['public/tech-v2.js','public/tech-research-chronology.js','public/soldiers/modern/logical-research-route.js',origin].includes(x.p));
 console.log('RESULT '+JSON.stringify(result));await browser?.close();await new Promise(resolve=>server.close(resolve));
}
