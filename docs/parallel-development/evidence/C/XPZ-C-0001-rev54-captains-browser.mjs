// C rev54: captains actual branch chronology and cache rollover (pinned A candidate).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const local='D:/xpiratez-data-atlas',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',c='5ab026ed0e4f45225f62ffe3777a4295a04c8822';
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
const branchId='branch-b7f237281c6a756149db8d25';
const registryPath='public/data/branch-soldier-results.json.gz';
const registryBlob=bt.get(registryPath);
assert.equal(registryBlob,'6db5c8c182ba4bc7533c1b67dab94476470672b2');
const registryBytes=await assets(registryPath);
const {gunzipSync}=await import('node:zlib');
const fixture=(()=>{const r=JSON.parse(gunzipSync(registryBytes));const b=r.branches.find(x=>x.id===branchId);assert(b&&!b.sourceRootConflict&&b.historyCount>0);assert.equal(b.rank,1521);assert.deepEqual(b.captain,['STR_CAPTAIN_DUMBASS']);assert.deepEqual(b.choices,{path:'STR_GALS_ARE_SUPERIOR_PREQ',cause:null,queen:'STR_QUEEN_GOLD',codex:'STR_CODEX_GOLD'});return {id:b.id,rank:b.rank,captain:b.captain,choices:b.choices,historyCount:b.historyCount,sourceMetadataSha256:r.sourceMetadataSha256,registryBranches:r.branches.length};})();
const goals=[...fixture.captain,...['path','cause','codex','queen'].map(k=>fixture.choices[k]).filter(Boolean)];
console.log('FIXTURE '+JSON.stringify(fixture));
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
const result={schema:'XPZ_C_REV54_CAPTAINS_BROWSER_V1',base,c,observedMain:'3fc950addc5760a9beef8e44ac138bcdeb4778a5',planBlob:hash(planBytes),registryBlob,fixture,goals,token,checks:[],cases:[],productionChanged:false,actualGameCertified:false,actualProductionCachePolicyTested:false,latestMainIntegrated:false,fullRouteRepeated:false};
const check=s=>{result.checks.push(s);console.log('PASS '+s)};
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
const scope='#bsBranchDetail details[data-branch-chronology="'+branchId+'"]:not([data-extension])';
const selector=scope+' [data-logical-research-status]';
const needed=['public/branch-soldier-results.js','public/soldiers/modern/logical-research-route.js','public/soldiers/modern/origin-witness.js','public/soldiers/modern/specimen-supply.js','public/soldiers/modern/campaign-proof.js','public/research-v2/forward/forward-core.js'];
async function probe(){
 const page=await context.newPage();page.on('pageerror',e=>{pageErrors.push({phase,message:e.message});console.log('PAGEERROR '+e.message)});
 const start=requests.length;
 try{
  await page.goto(url+'/captains/?branch='+branchId+'#integratedBranches',{waitUntil:'domcontentloaded',timeout:120000});
  const d=page.locator(scope);
  await d.waitFor({timeout:150000});
  if(!await d.evaluate(e=>e.open))await d.locator('summary').click();
  await page.waitForFunction(s=>{const e=document.querySelector(s);return e&&e.dataset.logicalResearchStatus&&e.dataset.logicalResearchStatus!=='loading'},selector,{timeout:150000});
  const detail=await page.evaluate(({s,scope})=>{
   const e=document.querySelector(s),d=document.querySelector(scope),ledger=e.querySelector('[data-canonical-chronology] ol');
   return {branch:d.dataset.branchChronology,open:d.open,status:e.dataset.logicalResearchStatus,external:e.dataset.externalSpecimenStatus??null,acquisition:e.dataset.researchAcquisitionStatus??null,text:e.textContent,ledger:ledger?[...ledger.children].map(x=>({title:x.firstChild.textContent,text:x.textContent})):[],milestones:[...e.querySelectorAll('[data-milestone-status]')].map(x=>({status:x.dataset.milestoneStatus,acquisition:x.dataset.milestoneAcquisition,text:x.textContent})),notice:d.querySelector('p.bs-sub')?.textContent,heading:d.querySelector('summary')?.textContent,title:document.querySelector('#bsBranchDetail h3')?.textContent};
  },{s:selector,scope});
  console.log('OBSERVED '+JSON.stringify({phase,status:detail.status,external:detail.external,actions:detail.ledger.length,milestones:detail.milestones,notice:detail.notice,title:detail.title,text:detail.text.slice(0,600)}));
  assert.equal(detail.branch,branchId);assert.equal(detail.open,true);assert.match(detail.heading,/공통 엔진/);assert.match(detail.notice,/육성 수치의 재인증이 아닙니다/);assert(detail.title.includes('#1521'));
  assert(['conditional-replayed','unresolved'].includes(detail.status));
  assert(detail.ledger.length>0,'no reconstructed ledger');
  // Same URL and source objects as actual UI; same milestone cache key. No broad search rerun.
  const proof=await page.evaluate(async({token,phase,fixture})=>{
   const tag=phase==='old'?'20261201-four-root-5':token;
   const {loadRuntime}=await import('/db-runtime.js');
   const engine=await import('/soldiers/modern/logical-research-route.js?v='+tag);
   const forward=await import('/research-v2/forward/forward-core.js?v='+(phase==='old'?'20261201-coproduct-1':token));
   const [data,catalog]=await Promise.all(['soldiers-modern-index','soldier-source-catalog'].map(x=>loadRuntime(new URL('/data/'+x+'.json',location.href).href)));
   const groups=fixture.captain.map(id=>({label:'선장 연구 이정표',ids:[id]}));
   groups.push({label:'선택 분기의 동시 활성 연구',ids:['path','cause','codex','queen'].map(k=>fixture.choices[k]).filter(Boolean)});
   const a=engine.getLogicalResearchGroups(data,groups,catalog).result,b=engine.getLogicalResearchGroups(data,groups,catalog).result;
   const input=forward.prepareForwardData(data,catalog),session=forward.newForwardSession(input),steps=a.history.map(x=>x.step);
   const accepted=[],rejected=[],checkpoints=[];
   const wView=w=>({month:w.month,active:[...w.researched].filter(x=>!w.disabled.has(x)).sort(),pending:!!w.pendingFree});
   for(const [i,step] of steps.entries()){
    const r=session.append(step);if(!r.ok){rejected.push({index:i+1,step,reason:r.reason});break;}accepted.push(i+1);
    for(const g of a.stages||[])if(g.to===i+1){const w=wView(session.current());checkpoints.push({label:g.label,to:g.to,status:g.status,ids:g.ids,missing:g.ids.filter(x=>!w.active.includes(x)),pending:w.pending,month:w.month})}
   }
   const final=wView(session.current());
   return {kind:a.kind,reason:a.reason??null,scope:a.scope,stages:(a.stages||[]).map(g=>({label:g.label,ids:g.ids,status:g.status,from:g.from,to:g.to,remaining:g.remaining,conflicts:g.conflicts||[]})),steps,historyCacheIdentity:a===b,accepted:accepted.length,rejected,checkpoints,final:{month:final.month,activeCount:final.active.length,activeGoals:groups.flatMap(g=>g.ids).filter(x=>final.active.includes(x)),pending:final.pending},sourceMetadataSha256:data.meta.source.metadataSha256,actualGameCertified:a.actualGameCertified,finalAdmission:a.finalAdmission};
  },{token,phase,fixture});
  console.log('REPLAY '+JSON.stringify({phase,kind:proof.kind,reason:proof.reason,accepted:proof.accepted,stages:proof.stages,final:proof.final,cache:proof.historyCacheIdentity}));
  assert.equal(proof.sourceMetadataSha256,fixture.sourceMetadataSha256);assert.equal(proof.historyCacheIdentity,true);assert.equal(proof.kind,detail.status);
  assert.equal(proof.rejected.length,0);assert.equal(proof.accepted,proof.steps.length);assert.equal(proof.steps.length,detail.ledger.length);
  assert.equal(proof.actualGameCertified,false);assert.equal(proof.finalAdmission,false);
  assert.equal(proof.stages.length,detail.milestones.length);assert.deepEqual(proof.stages.map(x=>x.status),detail.milestones.map(x=>x.status));
  for(const g of proof.stages.filter(g=>g.status==='ready')){
   assert.equal(g.remaining.length,0);assert.equal(g.conflicts.length,0);
   if(g.to>0)assert(proof.checkpoints.some(x=>x.to===g.to&&x.label===g.label&&!x.missing.length&&!x.pending),'invalid ready checkpoint');
  }
  if(proof.kind==='conditional-replayed'){assert.equal(proof.final.pending,false);assert(proof.stages.every(x=>x.status==='ready'));assert(goals.filter(x=>!fixture.captain.includes(x)).every(x=>proof.final.activeGoals.includes(x)));assert.match(detail.text,/게임 미인증/)}
  else {assert(proof.stages.some(x=>x.status!=='ready'));assert.match(detail.text,/미해결 경로/)}
  // Wait for independent career table loader to finish (or honestly report partial).
  await page.waitForFunction(()=>['loaded','partial'].includes(document.querySelector('#bsCount')?.dataset.careerStatus),null,{timeout:150000});
  const career=await page.evaluate(()=>({status:document.querySelector('#bsCount').dataset.careerStatus,scope:document.querySelector('#bsCareerScope').textContent,count:document.querySelector('#bsCount').textContent}));
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>({url:x.name,transferSize:x.transferSize})));
  const all=resources.map(x=>{const u=new URL(x.url);return {p:'public'+u.pathname,query:u.search,transferSize:x.transferSize}});
  const affected=all.filter(x=>planned.has(x.p)&&!x.p.endsWith('.html'));
  for(const p of needed)assert(affected.some(x=>x.p===p),'missing actual resource '+p);
  if(phase==='proposal'){
   assert(affected.every(x=>new URLSearchParams(x.query).get('v')===token),'stale affected URL');
   for(const p of new Set(affected.map(x=>x.p)))assert(requests.slice(start).some(x=>x.p===p&&x.query==='?v='+token&&x.blob===planned.get(p).rollout),'missing exact response '+p);
  }else for(const p of needed)assert(requests.slice(start).some(x=>x.p===p&&x.blob===planned.get(p).before),'missing old exact response '+p);
  assert(requests.slice(start).some(x=>x.p===registryPath&&x.blob===registryBlob),'missing exact registry response');
  const other=all.filter(x=>/\/(?:items|research)\/(?:acquisition-index|data\/manifest)\.json/.test(x.p));assert.equal(other.length,0,'cross-version chronology inputs');
  const cachedUnaffected=all.filter(x=>!planned.has(x.p)&&x.transferSize===0);
  if(phase==='proposal')assert(cachedUnaffected.length>0);
  const detailDigest=digest(detail),proofDigest=digest(proof);
  console.log('DETAIL '+JSON.stringify({phase,actions:detail.ledger.length,detailDigest,proofDigest,affected:affected.length,cached:cachedUnaffected.length,career}));
  return {phase,detailDigest,proofDigest,status:detail.status,external:detail.external,actions:detail.ledger.length,milestones:detail.milestones,notice:detail.notice,title:detail.title,ledgerTitles:detail.ledger.map(x=>x.title),proof,career,affected,cachedUnaffected,otherVersionResources:other};
 }catch(e){console.log('PAGE_FAILURE '+JSON.stringify({phase,error:String(e.message),body:(await page.locator('#integratedBranches').innerText({timeout:1000}).catch(()=>'' )).slice(0,2000),notFound,serverErrors,pageErrors}));throw e}
 finally{await page.close()}
}
try{
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});result.browser=browser.version();context=await browser.newContext();
 const a=await probe();result.cases.push(a);check('actual old captains branch chronology and independent accepted-prefix/stage replay');
 phase='proposal';const b=await probe();result.cases.push(b);assert.equal(a.detailDigest,b.detailDigest);assert.deepEqual(a.proof,b.proof);assert.deepEqual(a.career,b.career);check('hardened actual captains chronology and replay proof equal old');
 check('all loaded affected URLs renewed with exact bytes; unaffected cache reused');
 assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);check('no browser page or server errors');result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1}
finally{result.requests=requests.length;result.verifiedAssets=cache.size;result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;result.relevantRequests=requests.filter(x=>planned.has(x.p)||x.p===registryPath);console.log('RESULT '+JSON.stringify(result));await browser?.close();await new Promise(r=>server.close(r))}
