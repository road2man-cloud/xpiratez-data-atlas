import assert from 'node:assert/strict';
const clone='manufacture:STR_THEBAN_ASSAULT_CLONE',mrshan='event:STR_MRSHAN_FIGHTER_EVENT',body='STR_SOLDIER_CHORT';
export async function checkChortPruningLink(browser,{base,log=console.log}={}){
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],auditRequests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/soldier-route-(pruning|dependency|iterative)-audit\.json/.test(r.url()))auditRequests.push(r.url());});
 const url=p=>new URL(p,base).href;
 try{
  await page.goto(url('soldiers/modern/chort-readiness.html'),{waitUntil:'commit',timeout:90000});await page.waitForFunction(()=>document.documentElement.dataset.chortAudit==='validated',null,{timeout:90000});
  const links=page.locator('[data-chort-pruning-link]');assert.equal(await links.count(),3);
  const mr=page.locator('[data-chort-pruning-link="'+mrshan+'"]');const href=new URL(await mr.getAttribute('href'),page.url());assert.equal(href.searchParams.get('pruningOrigin'),mrshan);assert.equal(href.searchParams.get('pruningTarget'),'chort');assert.equal(href.hash,'#routePruningEvidence');
  await mr.click({timeout:90000});await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  const panel=page.locator('#routePruningEvidence'),scope=panel.locator('[data-pruning-focus]'),groups=panel.locator('[data-pruning-origin]');
  await page.waitForFunction(()=>document.querySelector('#routePruningEvidence')?.dataset.pruningStatus==='validated',null,{timeout:90000});
  await scope.waitFor();assert.equal(await scope.getAttribute('data-origin'),mrshan);assert.equal(await scope.getAttribute('data-target'),'chort');
  const group=groups.filter({has:page.locator('[data-iterative-proof]')});assert.equal(await group.count(),1);assert.equal(await group.getAttribute('data-pruning-origin'),mrshan);assert.equal(await group.evaluate(e=>e.open),true);
  assert.equal(await group.locator('[data-pruning-proof]').count(),16);assert.equal(await group.locator('[data-iterative-proof]').count(),4);assert.equal(await groups.locator(':scope[open]').count(),1);
  await group.locator('[data-iterative-proof] summary').first().click();assert((await group.locator('[data-iterative-proof]').first().innerText()).includes('원래 시술 4 → 2단계'));
  assert.equal(auditRequests.length,3);const mobile=await page.evaluate(()=>({viewport:innerWidth,page:document.documentElement.scrollWidth}));assert(mobile.page<=mobile.viewport+1);
  const first=group.locator('[data-pruning-proof] a[data-pruning-source]').first(),key=await first.getAttribute('data-pruning-source');const dest=new URL(await first.getAttribute('href'),page.url());assert.equal(dest.searchParams.get('careerClass'),'chort');assert.equal(dest.searchParams.get('q'),key);
  await first.click({timeout:90000});await page.waitForURL(u=>u.searchParams.get('q')===key,{timeout:90000});await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
  const row=page.locator('#originTable tbody tr[data-route-key="'+key+'"]');assert.equal(await row.count(),1);assert.equal(await page.locator('#careerClass').inputValue(),'chort');
  assert.equal(await page.locator('#routePruningEvidence').getAttribute('data-pruning-status'),'idle');const before=auditRequests.length;const sourceBtn=row.locator('[data-pruning-entry]');assert.equal(await sourceBtn.count(),1);await sourceBtn.click();
  await page.waitForFunction(()=>document.querySelector('[data-pruning-focus]')?.dataset.candidate!==undefined,null,{timeout:90000});
  assert.equal(await scope.getAttribute('data-candidate'),key.split(':').at(-1));assert.equal(await scope.getAttribute('data-target'),'chort');assert.equal(auditRequests.length-before,3);
  assert(await group.locator('[data-pruning-match="true"]').count()>=1);
  await page.locator('#careerClass').selectOption('ordinary');assert.equal(await row.count(),0);
  await page.locator('#search').fill('');await page.locator('#origin').selectOption(clone);await page.locator('#body').selectOption('');await page.locator('#routeStatus').selectOption('birth');
  const birth=page.locator('#originTable tbody tr[data-career-status="birth"]');assert.equal(await birth.count(),1);assert.equal(await birth.getAttribute('data-origin-id'),clone);
  await birth.locator('[data-pruning-entry]').click();assert.equal(await scope.getAttribute('data-origin'),clone);assert.equal(await scope.getAttribute('data-target'),'origin');assert.equal(await scope.getAttribute('data-matches'),'0');assert.equal(await groups.locator(':scope[open]').count(),0);assert.equal(await panel.locator('[data-pruning-match="true"]').count(),0);assert.equal(auditRequests.length-before,3,'repeated in-page scope uses already validated audit');
  assert.deepEqual(errors,[]);const result={ok:true,originsLinked:3,chort:mrshan,sourceKey:key,single:16,double:4,ordinaryNoProof:true,lazyFetchPerPage:3,mobile,errors};log('CHORT_PRUNING_LINK '+JSON.stringify(result));return result;
 }finally{await page.close();}
}
