import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const body='STR_SOLDIER_CHORT',clone='manufacture:STR_THEBAN_ASSAULT_CLONE',cat='manufacture:STR_THEBAN_ASSAULT_CATGIRL_RECRUITMENT',mrshan='event:STR_MRSHAN_FIGHTER_EVENT';
export async function checkChortAlternatives(browser,{base,log=console.log}={}){
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],auditRequests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/soldier-route-(pruning|dependency|iterative)-audit\.json/.test(r.url()))auditRequests.push(r.url());});
 const url=p=>new URL(p,base).href;
 try{
  const response=await fetch(url('data/soldier-origin-candidates.json'));assert(response.ok);let report=await response.json();
  if(report.format==='xpz-origin-report-gzip-v2'){const raw=gunzipSync(Buffer.from(report.payload,'base64'));assert.equal(raw.length,report.byteLength);assert.equal(createHash('sha256').update(raw).digest('hex'),report.sha256);report=JSON.parse(raw.toString());}
  const records=report.records.map(r=>({...r,candidates:r.candidates.filter(c=>c.finalSoldierType===body)})).filter(r=>r.candidates.length),byOrigin=new Map(records.map(r=>[r.profileId,r]));
  const counts=Object.fromEntries(records.map(r=>[r.profileId,r.candidates.length]));assert.deepEqual(counts,{[clone]:26,[cat]:27,[mrshan]:8});
  const ready=async()=>{await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');};
  await page.goto(url('soldiers/modern/chort-readiness.html'),{waitUntil:'commit',timeout:90000});await page.waitForFunction(()=>document.documentElement.dataset.chortAudit==='validated',null,{timeout:90000});
  const links=page.locator('[data-chort-alternatives-link]');assert.equal(await links.count(),3);
  const hrefs=await links.evaluateAll(xs=>xs.map(a=>({id:a.dataset.chortAlternativesLink,href:a.href})));assert.deepEqual(hrefs.map(x=>x.id).sort(),[clone,cat,mrshan].sort());
  for(const x of hrefs){const u=new URL(x.href);assert.equal(u.searchParams.get('origin'),x.id);assert.equal(u.hash,'#chortArchiveReference');assert.equal(u.searchParams.get('routeStatus'),'birth');}
  await page.locator('[data-chort-alternatives-link="'+clone+'"]').click({timeout:90000});await ready();
  const panel=page.locator('#chortArchiveReference'),detail=panel.locator('[data-chort-archive-detail]'),origin=panel.locator('#chortArchiveOrigin'),candidate=panel.locator('#chortArchiveCandidate');
  await page.waitForFunction(()=>document.querySelector('#chortArchiveReference')?.dataset.chortArchiveStatus==='loaded',null,{timeout:90000});assert.equal(await origin.inputValue(),clone);
  assert.equal(await panel.locator('[data-chort-archive-count]').getAttribute('data-chort-archive-count'),'61');assert.equal(await panel.locator('[data-chort-archive-count]').getAttribute('data-chort-archive-origins'),'3');
  assert.equal(auditRequests.length,0);assert.equal(await panel.locator('[data-education-endgame]').count(),0);
  const expected=await page.evaluate(async records=>{
   const resources=performance.getEntriesByType('resource').map(x=>x.name),url=n=>resources.find(x=>new URL(x).pathname.endsWith('/'+n));
   const {loadRuntime}=await import(url('db-runtime.js')),{DISPLAY_STATS,projectCandidateStats}=await import(url('score-12.js')),{projectCandidateGrowthLimit}=await import(url('score-growth-12.js'));
   const d=await loadRuntime('../../data/soldiers-modern-index.json');
   return Object.fromEntries(records.map(r=>[r.profileId,r.candidates.map(c=>{const current=projectCandidateStats(r,c,d),cap=projectCandidateGrowthLimit(r,c,d);return {key:'origin-archive:'+r.profileId+':'+c.id,hash:c.resultHash,current:current.stats,growth:cap.kind==='conditional-upper-envelope'?cap.stats:null,currentTotal:current.total,growthTotal:cap.kind==='conditional-upper-envelope'?cap.total:null};})]));
  },records);
  let inspected=0;
  for(const [id,rows] of Object.entries(expected)){
   await origin.selectOption(id);const options=await candidate.locator('option').evaluateAll(xs=>xs.map(x=>x.value));assert.deepEqual(options,rows.map(r=>r.key));
   assert.equal(Number(await detail.getAttribute('data-growth-total')),Math.max(...rows.map(r=>r.growthTotal??-Infinity)));
   for(const r of rows){await candidate.selectOption(r.key);const got=await detail.evaluate(e=>({key:e.dataset.routeKey,hash:e.dataset.sourceHash,body:e.dataset.bodyId,currentTotal:Number(e.dataset.currentTotal),growthTotal:e.dataset.growthTotal===''?null:Number(e.dataset.growthTotal),current:Object.fromEntries([...e.querySelectorAll('[data-chort-stat]')].map(x=>[x.dataset.chortStat,Number(x.querySelector('[data-current]').dataset.current)])),growth:Object.fromEntries([...e.querySelectorAll('[data-chort-stat]')].map(x=>[x.dataset.chortStat,x.querySelector('[data-growth]').dataset.growth===''?null:Number(x.querySelector('[data-growth]').dataset.growth)])),href:e.querySelector('[data-chort-archive-route]').href}));
    assert.equal(got.key,r.key);assert.equal(got.hash,r.hash);assert.equal(got.body,body);assert.equal(got.currentTotal,r.currentTotal);assert.equal(got.growthTotal,r.growthTotal);assert.deepEqual(got.current,r.current);if(r.growth)assert.deepEqual(got.growth,r.growth);else assert(Object.values(got.growth).every(v=>v===null));const u=new URL(got.href);assert.equal(u.searchParams.get('q'),r.key);assert.equal(u.searchParams.get('origin'),id);assert.equal(u.searchParams.get('careerClass'),'chort');assert.equal(u.searchParams.get('body'),body);assert.equal(u.searchParams.get('routeStatus'),'all');inspected++;
   }
  }
  assert.equal(inspected,61);const scope=page.locator('[data-pruning-focus]'),proof=page.locator('#routePruningEvidence');
  for(const [id,n] of [[clone,2],[cat,4],[mrshan,16]]){
   await origin.selectOption(id);await detail.locator('[data-chort-archive-pruning-origin]').click();await page.waitForFunction(({id,n})=>{const e=document.querySelector('[data-pruning-focus]');return e?.dataset.origin===id&&e.dataset.target==='chort'&&e.dataset.matches===String(n);},{id,n},{timeout:90000});
   const g=proof.locator('details[data-pruning-origin="'+id+'"][data-pruning-target="chort"]');assert.equal(await g.evaluate(e=>e.open),true);assert.equal(await g.locator('[data-pruning-proof]').count(),n);assert.equal(await g.locator('[data-dependency-proof]').count(),n);assert.equal(await g.locator('[data-iterative-proof]').count(),id===mrshan?4:0);assert.equal(await proof.locator('details[data-pruning-origin][open]').count(),1);
  }
  assert.equal(auditRequests.length,3);const mobile=await page.evaluate(()=>({viewport:innerWidth,page:document.documentElement.scrollWidth}));assert.equal(mobile.viewport,390);assert(mobile.page<=mobile.viewport+1);
  // Switch a different archived alternative, then actually navigate to its unique live-table row.
  await origin.selectOption(cat);const alt=expected[cat].at(-1);await candidate.selectOption(alt.key);await detail.locator('[data-chort-archive-route]').click({timeout:30000,noWaitAfter:true});await page.waitForURL(u=>u.searchParams.get('q')===alt.key,{waitUntil:'commit',timeout:90000});await ready();
  const row=page.locator('#originTable tbody tr[data-route-key="'+alt.key+'"]');assert.equal(await row.count(),1);assert.equal(await page.locator('#originTable tbody tr[data-route-key]').count(),1);assert.equal(await page.locator('#careerClass').inputValue(),'chort');
  await page.locator('#careerClass').selectOption('ordinary');assert.equal(await row.count(),0);
  // Use the same actual archive link to return to an ordinary origin, with no terminal selection inherited.
  await page.goto(url('soldiers/modern/?'+new URLSearchParams({routeStatus:'birth',origin:mrshan})+'#chortArchiveReference'),{waitUntil:'commit',timeout:90000});await ready();await page.waitForFunction(()=>document.querySelector('#chortArchiveReference')?.dataset.chortArchiveStatus==='loaded',null,{timeout:90000});
  assert.equal(await origin.inputValue(),mrshan);await detail.locator('[data-chort-archive-ordinary]').click({timeout:30000,noWaitAfter:true});await page.waitForURL(u=>u.hash==='#originMaxima'&&u.searchParams.get('careerClass')==='ordinary',{waitUntil:'commit',timeout:90000});await ready();
  const birth=page.locator('#originTable tbody tr[data-career-status="birth"]');assert.equal(await birth.count(),1);assert.equal(await birth.getAttribute('data-origin-id'),mrshan);assert.notEqual(await birth.getAttribute('data-body-id'),body);
  await birth.locator('[data-pruning-entry]').click();await page.waitForFunction(()=>document.querySelector('[data-pruning-focus]')?.dataset.target==='origin',null,{timeout:90000});assert.equal(await scope.getAttribute('data-matches'),'0');assert.equal(await proof.locator('[data-iterative-proof]:visible').count(),0);
  assert.deepEqual(errors,[]);const result={ok:true,counts,inspected,stats:inspected*12*2,selectedAlternative:alt.key,ordinaryReturn:mrshan,pruning:{clone:2,catgirl:4,mrshan:16,double:4,ordinary:0},mobile,liveReplayCertified:false,errors};log('CHORT_ALTERNATIVES '+JSON.stringify(result));return result;
 }finally{await page.close();}
}
