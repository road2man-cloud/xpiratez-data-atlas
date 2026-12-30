// C rev54: modern planner UI and exact forward production stock deltas.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
const local='D:/xpiratez-data-atlas',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',c='25eae10c26e7ba23a098f9c948fa07ab2c50f8ea';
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
const manufacture=JSON.parse(await assets('public/data/manufacture-v2-index.json'));
const rootId='STR_GNOME_MINING_SUIT_DISASSEMBLY',childId='STR_GNOME_ARMORED_EXTRACTION',intermediate='STR_GNOME_MINING_SUIT';
const root=manufacture.entries.find(x=>x.id===rootId),child=manufacture.entries.find(x=>x.id===childId);
assert.equal(manufacture.meta.sourceVersion,'v.o2');
assert.deepEqual(child.fields.requiredItems,{STR_GNOME_ARMORED:1});
assert.deepEqual(child.fields.producedItems,{STR_GNOME:1,STR_GNOME_MINING_SUIT:1});
assert.deepEqual(root.fields.requiredItems,{STR_GNOME_MINING_SUIT:1});
assert.deepEqual(root.fields.producedItems,{STR_PBA_CORPSE:2,STR_SECURITY_CORPSE:5,STR_ALIEN_ALLOYS:5,STR_ELERIUM_115:5,STR_ELECTRONIC_PIECES:10});
assert.equal(child.fields.cost,0);assert.equal(root.fields.cost,5000);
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
const result={schema:'XPZ_C_REV54_PLANNER_BROWSER_V1',base,c,planBlob:hash(planBytes),token,sourceRecipes:[child,root],checks:[],cases:[],productionChanged:false,actualGameCertified:false,actualProductionCachePolicyTested:false,fullRouteRepeated:false};
const check=s=>{result.checks.push(s);console.log('PASS '+s)};
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
const selector='#research [data-logical-research-status]';
const needed=['public/manufacture-v2/planner/planner-ui.mjs','public/tech-research-chronology.js','public/soldiers/modern/logical-research-route.js','public/soldiers/modern/origin-witness.js','public/soldiers/modern/specimen-supply.js','public/soldiers/modern/campaign-proof.js','public/research-v2/forward/forward-core.js'];
async function probe(){
 const page=await context.newPage();page.on('pageerror',e=>{pageErrors.push({phase,message:e.message});console.log('PAGEERROR '+e.message)});
 const start=requests.length;
 try{
  await page.goto(url+'/manufacture-v2/planner/?id='+rootId,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(id=>document.querySelector('#plan-id')?.textContent.includes(id),rootId,{timeout:90000});
  await page.waitForFunction(s=>{const e=document.querySelector(s);return e&&e.dataset.logicalResearchStatus&&e.dataset.logicalResearchStatus!=='loading'},selector,{timeout:120000});
  const detail=await page.evaluate(s=>{
   const e=document.querySelector(s),ledger=e.querySelector('[data-canonical-chronology] ol');
   return {status:e.dataset.logicalResearchStatus,external:e.dataset.externalSpecimenStatus??null,acquisition:e.dataset.researchAcquisitionStatus??null,text:e.textContent,ledger:ledger?[...ledger.children].map(x=>({title:x.firstChild.textContent,text:x.textContent})):[],milestones:[...e.querySelectorAll('[data-milestone-status]')].map(x=>({status:x.dataset.milestoneStatus,acquisition:x.dataset.milestoneAcquisition,text:x.textContent})),notice:e.closest('details')?.querySelector('p')?.textContent,tree:document.querySelector('#tree').textContent,summary:document.querySelector('#summary').textContent,planId:document.querySelector('#plan-id').textContent};
  },selector);
  console.log('OBSERVED '+JSON.stringify({phase,status:detail.status,external:detail.external,actions:detail.ledger.length,milestones:detail.milestones,tree:detail.tree.slice(0,800),notice:detail.notice,text:detail.text.slice(0,500)}));
  // Read the same planner/core and cached runtime objects used by the actual UI.
  // The same groups and input objects hit getLogicalResearchGroups' result cache;
  // only the short accepted ledger is then replayed to inspect actual world deltas.
  const proof=await page.evaluate(async({token,phase,rootId,childId})=>{
   const old=phase==='old',tag=old?'20261202-primary-completion-2':token;
   const {createManufacturingPlanner}=await import('/manufacture-v2/planner/planner-core.mjs?v=20261201-production-replay-1');
   const {loadRuntime}=await import('/db-runtime.js');
   const [m,r,i]=await Promise.all(['manufacture-v2-index','research-v2-index','items-v2-index'].map(x=>fetch('/data/'+x+'.json').then(r=>r.json())));
   const p=createManufacturingPlanner({manufacture:m,research:r,items:i});
   const plan=p.plan(rootId,{batches:Number(document.querySelector('#batches').value),maxDepth:Number(document.querySelector('#max-depth').value),assumeImplicit:document.querySelector('#assume-implicit').checked,choices:{},inventory:{}});
   const engine=await import('/soldiers/modern/logical-research-route.js?v='+tag);
   const forward=await import('/research-v2/forward/forward-core.js?v='+(old?'20261201-coproduct-1':token));
   const [data,catalog]=await Promise.all(['soldiers-modern-index','soldier-source-catalog'].map(x=>loadRuntime(new URL('/data/'+x+'.json',location.href).href)));
   const groups=plan.research.productionStages.map((g,i)=>({label:(i+1)+'단계 · '+g.label+' ×'+g.batches+' ['+g.recipeId+']',ids:g.ids,production:g.production}));
   const {result:routed}=engine.getLogicalResearchGroups(data,groups,catalog);
   const input=forward.prepareForwardData(data,catalog);
   const session=forward.newForwardSession(input),changes=[],rejected=[];
   const steps=routed.history.map(x=>x.step);
   const interesting=[...new Set(groups.flatMap(g=>[...Object.keys(g.production.requiredItems||{}),...Object.keys(g.production.outputs||{})]))].sort();
   const view=w=>({funds:w.funds,items:Object.fromEntries(interesting.map(k=>[k,w.items?.[k]||0]))});
   for(const [i,step] of steps.entries()){
    const before=view(session.current()),a=session.append(step);
    if(!a.ok){rejected.push({index:i,step,reason:a.reason});break;}
    if(step.type==='manufacture')changes.push({index:i+1,step,before,after:view(session.current())});
   }
   const negative=groups.map(g=>{const tampered={...g,production:{...g.production,outputs:{...g.production.outputs,[Object.keys(g.production.outputs)[0]]:g.production.outputs[Object.keys(g.production.outputs)[0]]+1}}};return {id:g.production.recipeId,verdict:engine.fixedProductionMilestoneGate(input,tampered)}});
   return {stages:plan.research.productionStages,totals:plan.totals,consolidated:plan.consolidated,extraOutputs:plan.extraOutputs,groups,routed:{kind:routed.kind,reason:routed.reason,stages:routed.stages,steps,activeResearch:routed.activeResearch},changes,rejected,final:view(session.current()),pending:!!session.current().pendingFree,negative};
  },{token,phase,rootId,childId});
  const stages=proof.stages;
  assert.deepEqual(stages.map(g=>g.recipeId),[childId,rootId]);assert.deepEqual(stages.map(g=>g.batches),[1,1]);
  assert.equal(proof.totals.batches,2);assert.equal(proof.totals.declaredCost,5000);
  assert.equal(detail.status,proof.routed.kind);
  console.log('REPLAY '+JSON.stringify({phase,kind:proof.routed.kind,reason:proof.routed.reason,stages:proof.routed.stages.map(g=>({id:g.production?.recipeId,status:g.status,replayed:g.productionReplayed,missing:g.missingItems})),changes:proof.changes.map(g=>({index:g.index,recipe:g.step.recipe,count:g.step.count})),final:proof.final}));
  assert.equal(proof.routed.kind,'conditional-replayed',proof.routed.reason??detail.text.slice(0,800));
  assert.equal(detail.milestones.length,2);assert(detail.milestones.every(x=>x.status==='ready'));
  assert.match(detail.text,/선택 제조 단계 2\/2개 재생/);assert.match(detail.text,/전체 선택 단계 조건부 재생 성공/);
  assert.match(detail.text,/실제 생산 미인증/);assert.match(detail.notice,/초기 캠페인 기준/);assert.match(detail.notice,/입력 재고·세이브를 가져오지 않습니다/);
  assert.equal(proof.routed.steps.length,detail.ledger.length);
  assert(proof.routed.stages.every(x=>x.productionReplayed&&x.status==='ready'));
  assert.equal(proof.rejected.length,0);assert.equal(proof.pending,false);
  const selected=proof.changes.filter(x=>[childId,rootId].includes(x.step.recipe));
  // One selected manufacture at the end of each stage. Validate exact raw-backed deltas;
  // other supply manufacturing, if any, is separately retained in proof.
  for(const [i,g] of proof.routed.stages.entries()){
   const change=selected.find(x=>x.index===g.to&&x.step.recipe===g.production.recipeId);
   assert(change,'missing selected manufacture at stage end '+g.production.recipeId);
   assert.equal(change.step.count,g.production.batches);
   for(const k of Object.keys(change.before.items)){
    const want=((g.production.outputs[k]||0)-(g.production.requiredItems[k]||0))*g.production.batches;
    assert.equal(change.after.items[k]-change.before.items[k],want,k+' '+g.production.recipeId);
   }
   assert.equal(change.before.funds-change.after.funds,g.production.cost*g.production.batches);
  }
  assert(proof.negative.every(x=>x.verdict?.ok===false&&x.verdict.reason.includes('고정 산출 원본')));
  const terminal=proof.routed.stages.at(-1);assert.equal(terminal.to,proof.routed.steps.length);
  const stock=proof.consolidated.find(x=>x.id===intermediate);assert.equal(stock.produced,1);assert.equal(stock.surplusUsed,1);assert.equal(stock.remainingProduced,0);
  for(const [k,n] of Object.entries(root.fields.producedItems))assert(proof.final.items[k]>=n,k);
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>({url:x.name,transferSize:x.transferSize})));
  const all=resources.map(x=>{const u=new URL(x.url);return {p:'public'+u.pathname,query:u.search,transferSize:x.transferSize}});
  const affected=all.filter(x=>planned.has(x.p)&&!x.p.endsWith('.html'));
  for(const p of needed)assert(affected.some(x=>x.p===p),'missing actual resource '+p);
  if(phase==='proposal'){
   assert(affected.every(x=>new URLSearchParams(x.query).get('v')===token),'stale affected URL');
   for(const p of new Set(affected.map(x=>x.p)))assert(requests.slice(start).some(x=>x.p===p&&x.query==='?v='+token&&x.blob===planned.get(p).rollout),'missing exact response '+p);
  }else for(const p of needed)assert(requests.slice(start).some(x=>x.p===p&&x.blob===planned.get(p).before),'missing old exact response '+p);
  const other=all.filter(x=>/\/(?:items|research)\/(?:acquisition-index|data\/manifest)\.json/.test(x.p));assert.equal(other.length,0);
  const cachedUnaffected=all.filter(x=>!planned.has(x.p)&&x.transferSize===0);
  if(phase==='proposal')assert(cachedUnaffected.length>0);
  const detailDigest=digest(detail),proofDigest=digest(proof);
  console.log('DETAIL '+JSON.stringify({phase,actions:detail.ledger.length,detailDigest,proofDigest,affected:affected.length,cached:cachedUnaffected.length}));
  // Store full accepted action sequence and exact stock deltas, but avoid duplicate long rendered text.
  return {phase,detailDigest,proofDigest,status:detail.status,external:detail.external,actions:detail.ledger.length,milestones:detail.milestones,notice:detail.notice,tree:detail.tree,summary:detail.summary,proof,affected,cachedUnaffected,otherVersionResources:other};
 }catch(e){console.log('PAGE_FAILURE '+JSON.stringify({phase,error:String(e.message),body:(await page.locator('#research').innerText().catch(()=>'' )).slice(0,3000),notFound,serverErrors,pageErrors}));throw e}
 finally{await page.close()}
}
try{
 browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu']});result.browser=browser.version();context=await browser.newContext();
 const a=await probe();result.cases.push(a);check('old actual planner UI: two selected production stages and exact stock/funds deltas');
 phase='proposal';const b=await probe();result.cases.push(b);assert.equal(a.detailDigest,b.detailDigest);assert.deepEqual(a.proof,b.proof);check('hardened actual planner UI and exact replay proof equal old');
 check('all loaded affected URLs renewed with exact bytes; unaffected cache reused');
 assert.equal(pageErrors.length,0);assert.equal(serverErrors.length,0);check('no browser page or server errors');result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e);process.exitCode=1}
finally{result.requests=requests.length;result.verifiedAssets=cache.size;result.notFound=notFound;result.pageErrors=pageErrors;result.serverErrors=serverErrors;result.relevantRequests=requests.filter(x=>planned.has(x.p));console.log('RESULT '+JSON.stringify(result));await browser?.close();await new Promise(r=>server.close(r))}
