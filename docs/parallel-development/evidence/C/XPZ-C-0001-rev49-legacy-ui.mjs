// XPZ-C-0001 rev49: actual legacy research and facility UI version isolation.
// Reuse previously validated overlay bytes; no changes to checked out production.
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
const legacyHash='b2f262211bc83e1d78e0cd4431b50736935881cb399eb0d083f147ee22521c14';
const legacyVersion='v.o1.1.1';
const jsonExact=async(p,h)=>{const b=await asset(p);assert.equal(hash(b),h,p);return JSON.parse(b)};
const legacy=await jsonExact('public/research/acquisition-index.json','7f38a2e90ff41ca4fc98816ab38e4a49b3c6e40b');
const facilities=await jsonExact('public/data/facilities-index.json','e5259c56a5f25ae30fcb98f9cd283e23d942e760');
const manifest=await jsonExact('public/items/data/manifest.json','f1dc7886fd9a581ca6a5fd2a349c1f13bfff7c16');
const modern=await jsonExact('public/data/research-v2-index.json','3469de6013a0e8ae963889fbbe83be84de4b6a5e');
assert.equal(legacy.meta.sourceVersion,legacyVersion);
assert.equal(legacy.meta.researchCount,4612);
assert.equal(legacy.meta.sourceMetadataSha256,legacyHash);
for(const m of [facilities.meta,manifest]){assert.equal(m.mod.version,legacyVersion);assert.equal(m.mod.requiredExtendedVersion,'8.6');assert.equal(m.source.metadataSha256,legacyHash)}
assert.equal(facilities.index.length,115);assert.equal(modern.meta.sourceVersion,'v.o2');
assert.notEqual(modern.meta.sourceFiles.find(x=>x.path==='metadata.yml').sha256,legacyHash);
const cases=[
 {kind:'research',id:'STR_RECRUITMENT',expectedGate:legacy.topics.STR_RECRUITMENT.dependencies},
 {kind:'facility',id:'STR_CORRIDOR',expectedGate:legacy.facilities.facilities.STR_CORRIDOR.requires,expectedAvailable:true,expectedUnresolved:true},
 {kind:'facility',id:'STR_LIVING_QUARTERS_DAMAGED',expectedGate:legacy.facilities.facilities.STR_LIVING_QUARTERS_DAMAGED.requires,expectedAvailable:false}
];
assert.deepEqual(cases[0].expectedGate,['STR_JACKSTOWN_SCOUTING','STR_LOOT_DISTRIBUTION']);
assert.deepEqual(cases[1].expectedGate,['STR_BASIC_ELECTRONICS']);
assert.deepEqual(cases[2].expectedGate,['STR_UNAVAILABLE']);
let browser,context;
const result={schema:'XPZ_C_REV49_LEGACY_UI_V1',observedMain,pinnedGraphMain:main,base,token,overlayCount:overlay.size,overlayHashesMatch:true,legacyVersion,legacyHash,legacyResearchCount:4612,legacyFacilityCount:115,modernMetadataHash:modern.meta.sourceFiles.find(x=>x.path==='metadata.yml').sha256,checks:[],cases:[],actualGameCertified:false,productionChanged:false,fullUiSuite:false};
const check=label=>{result.checks.push(label);console.log('PASS '+label)};
async function probe(c){
 const page=await context.newPage();
 const start=requests.length;
 page.on('pageerror',e=>{pageErrors.push(e.message);console.log('PAGEERROR '+e.message)});
 page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE '+m.text().slice(0,250))});
 try{
  const research=c.kind==='research';
  const url=baseURL+(research?'/research/?version=legacy#research=':'/facilities/#facility=')+encodeURIComponent(c.id);
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  assert.equal(new URL(page.url()).pathname,research?'/research/':'/facilities/','unexpected page redirect');
  if(research){
   const launch=page.locator('#detail [data-open-research-tech='+JSON.stringify(c.id)+']');
   await launch.waitFor({timeout:120000});await launch.click();
   await page.locator('#researchTechDialog[open]').waitFor();
  }else{
   await page.locator('#detailDialog[open] #detailBody [data-facility-research-chronology]').waitFor({timeout:120000});
   assert((await page.locator('#detailBody > p.muted').first().textContent()).includes(c.id));
  }
  const selector=research?'#researchTechHost':'#detailBody [data-facility-research-chronology]';
  await page.waitForFunction(s=>{
   const x=document.querySelector(s+' [data-logical-research-status]');
   return x&&x.dataset.logicalResearchStatus&&x.dataset.logicalResearchStatus!=='loading';
  },selector,{timeout:120000});
  const d=await page.evaluate(({selector,research})=>{
   const host=document.querySelector(selector),out=host.querySelector('[data-logical-research-status]');
   const ledger=out.querySelector('[data-canonical-chronology] ol');
   return {title:document.querySelector(research?'#researchTechTitle':'#detailBody h2').textContent,
    context:research?host.querySelector('.tech-adapter-notice')?.textContent:host.querySelector('details > p')?.textContent,
    panelSummary:host.querySelector('details > summary')?.textContent??null,
    status:out.dataset.logicalResearchStatus,external:out.dataset.externalSpecimenStatus??null,acquisition:out.dataset.researchAcquisitionStatus??null,
    actions:ledger?.children.length??0,ledger:ledger?[...ledger.children].map(x=>x.textContent):[],
    milestones:[...out.querySelectorAll('[data-milestone-status]')].map(x=>({status:x.dataset.milestoneStatus,acquisition:x.dataset.milestoneAcquisition??null,text:x.textContent})),
    text:out.textContent};
  },{selector,research});
  assert(d.context?.includes(legacyVersion),JSON.stringify(d).slice(0,500));
  if(c.expectedAvailable===false){
   assert.equal(d.status,'facility-construction-unavailable');assert.equal(d.actions,0);assert.match(d.text,/일반 건설 경로가 원본에서 확인되지 않음/);
  }else if(c.expectedUnresolved){
   assert.equal(d.status,'unresolved');assert.equal(d.actions,47);assert.match(d.text,/시설 제공 경로 미해결: SHOP/);assert.match(d.text,/승인된 접두부/);assert.match(d.text,/실물 표본·재료 확보 미해결/);assert.match(d.context,/실제 완공·기지 기능·자금·재료/);
  }else{
   assert.equal(d.status,'conditional-replayed',c.id+': '+d.text.slice(0,800));
   assert(d.actions>0);assert.match(d.text,/게임 미인증/);
   if(research)assert(d.ledger.some(x=>x.includes(c.id)));
   else{
    assert.equal(d.milestones.length,1);assert.equal(d.milestones[0].status,'ready');
    assert(d.ledger.some(x=>x.includes(c.expectedGate[0])));
    assert.match(d.context,/실제 완공·기지 기능·자금·재료/);
   }
  }
  const values=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>x.name));
  const allResources=values.map(x=>{const u=new URL(x);return {p:'public'+u.pathname,query:u.search}});
  const affected=allResources.filter(x=>planned.has(x.p)&&!x.p.endsWith('.html'));
  const needed=research?['public/items/app.js','public/soldiers/modern/acquisition-tech-view.js','public/soldiers/modern/logical-research-route.js',origin]:['public/facilities/app.js','public/tech-research-chronology.js','public/soldiers/modern/logical-research-route.js',origin];
  for(const x of needed)assert(affected.some(y=>y.p===x),'missing resource '+x);
  if(phase==='proposal')assert(affected.every(x=>new URLSearchParams(x.query).get('v')===token),'stale affected module URL');
  const unexpectedModern=allResources.filter(x=>/\/data\/(?:soldiers-modern-index|soldier-source-catalog|research-v2-index|manufacture-v2-index)\.json(?:\.gz)?$/.test(x.p));
  assert.equal(unexpectedModern.length,0,'legacy page attempted modern rule data loads');
  const digest=createHash('sha256').update(JSON.stringify(d)).digest('hex');
  const summary={id:c.id,kind:c.kind,expectedGate:c.expectedGate,title:d.title,context:d.context,panelSummary:d.panelSummary,status:d.status,external:d.external,acquisition:d.acquisition,actions:d.actions,milestones:d.milestones,first:d.ledger[0]??null,last:d.ledger.at(-1)??null,text:d.text.slice(0,350),digest,affected,unexpectedModern};
  console.log('DETAIL '+JSON.stringify({phase,...summary}));
  if(research){
   await page.locator('#closeResearchTech').click();assert.equal(await page.locator('#researchTechDialog').evaluate(x=>x.open),false);
   assert.equal(await page.locator('#drawer').getAttribute('aria-hidden'),'false');
  }else{await page.locator('#closeDialog').click();assert.equal(await page.locator('#detailDialog').evaluate(x=>x.open),false)}
  return {d,summary};
 }catch(e){
  console.log('PAGE_FAILURE '+JSON.stringify({phase,id:c.id,error:String(e.message),notFound,serverErrors,pageErrors,body:(await page.locator('body').innerText().catch(()=>'' )).slice(0,2000)}));throw e
 }finally{await page.close()}
}
try{
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-gpu']});
 result.browser=browser.version();context=await browser.newContext();
 const old=[{summary:{digest:'7d8a6e6abd0b481adea3c9070f01807c6571dc5c2a28e0e165f9cd1b3eae90b6',status:'conditional-replayed',actions:6,source:'prior actual legacy baseline execution'},d:null}];
 // Reuse successful baseline chronology digest; warm old research assets without repeating its replay.
 const warm=await context.newPage();try{await warm.goto(baseURL+'/research/?version=legacy',{waitUntil:'domcontentloaded',timeout:90000});await warm.locator('#tbody tr').first().waitFor({timeout:90000});await warm.evaluate(async()=>{await import('/soldiers/modern/acquisition-tech-view.js?v=20261201-shared-manufacture-stock-1');await import('/soldiers/modern/logical-research-route.js?v=20261202-primary-completion-2')})}finally{await warm.close()}
 check('prior actual successful legacy research baseline digest reused; old module URLs warmed without replaying it');
 for(const c of cases.slice(1)){old.push(await probe(c));check('old legacy '+c.id+' detail and construction gate rendered');}
 phase='proposal';
 for(let i=0;i<cases.length;i++){
  const c=cases[i],x=await probe(c),prior=old[i];
  if(prior.d)assert.deepEqual(x.d,prior.d,'legacy DOM differs '+c.id);else assert.equal(x.summary.digest,prior.summary.digest,'legacy research differs from prior successful baseline');
  result.cases.push({id:c.id,kind:c.kind,expectedGate:c.expectedGate,baseline:prior.summary,proposal:x.summary,comparison:prior.d?'full-object-deep-equality':'prior-execution-sha256-equality',match:true});
  check('proposed legacy '+c.id+' detail exactly preserved; no v.o2 rules fetched; new URLs verified');
 }
 // Actual legacy facility API on the proposed browser module: accepted source and fail-closed version/hash/gate mismatch.
 const page=await context.newPage();
 try{
  await page.goto(baseURL+'/facilities/',{waitUntil:'domcontentloaded',timeout:90000});
  const negative=await page.evaluate(async ({token,legacyMeta,modernMeta,legacyFacilities})=>{
   const {legacyFacilityResearchGate:gate}=await import('/tech-research-chronology.js?v='+token);
   const source={facilities:legacyFacilities};
   const pass=gate(source,'STR_CORRIDOR',['STR_BASIC_ELECTRONICS'],legacyMeta);
   const blocked=gate(source,'STR_LIVING_QUARTERS_DAMAGED',['STR_UNAVAILABLE'],legacyMeta);
   const reject=(s,id,ids,meta)=>{try{gate(s,id,ids,meta);return {rejected:false}}catch(e){return {rejected:true,reason:e.message}}};
   return {pass,blocked,modernMeta:reject(source,'STR_CORRIDOR',['STR_BASIC_ELECTRONICS'],modernMeta),wrongHash:reject(source,'STR_CORRIDOR',['STR_BASIC_ELECTRONICS'],{...legacyMeta,source:{...legacyMeta.source,metadataSha256:'mismatch'}}),wrongGate:reject(source,'STR_CORRIDOR',['STR_CONTACT_BUILDERS'],legacyMeta)};
  },{token,legacyMeta:facilities.meta,modernMeta:modern.meta,legacyFacilities:legacy.facilities});
  assert.deepEqual(negative.pass,{available:true,startingCount:2});
  assert.deepEqual(negative.blocked,{available:false,startingCount:0});
  for(const k of ['modernMeta','wrongHash','wrongGate'])assert.equal(negative[k].rejected,true,k);
  result.negative=negative;
  check('actual proposed legacy facility gate refuses v.o2 metadata, wrong source hash and wrong construction gate');
 }finally{await page.close()}
 const dynamicPaths=['public/items/app.js','public/facilities/app.js','public/soldiers/modern/acquisition-tech-view.js','public/tech-research-chronology.js','public/soldiers/modern/logical-research-route.js',origin];
 for(const p of dynamicPaths)assert(requests.some(x=>x.phase==='proposal'&&x.p===p&&x.query==='?v='+token&&x.blob===hash(overlay.get(p))),p);
 assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);
 check('actual legacy HTML dynamic module chains fetched exact proposed bytes through warmed cache');
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1}
finally{
 result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;result.requests=requests.length;result.verifiedExtraAssets=assetCache.size;
 result.proposalDynamicRequests=requests.filter(x=>x.phase==='proposal'&&['public/items/app.js','public/facilities/app.js','public/soldiers/modern/acquisition-tech-view.js','public/tech-research-chronology.js','public/soldiers/modern/logical-research-route.js',origin].includes(x.p));
 fs.writeFileSync('XPZ-C-0001-rev49-legacy-ui-result.json',JSON.stringify(result,null,2)+'\n');
 console.log('RESULT '+JSON.stringify(result));await browser?.close();await new Promise(resolve=>server.close(resolve));
}
