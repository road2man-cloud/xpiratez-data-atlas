import assert from 'node:assert/strict';
// The pruning evidence is a lazy, independent historical proof surface.
// A rejected proof must not erase the independently validated birth table.
export async function checkSoldierPruning(browser,{base,part='all',log=console.log}={}){
 const cases=['valid','dependency','iterative'];assert(part==='all'||cases.includes(part));
 const result=[];
 for(const id of part==='all'?cases:[part]){
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],auditRequests=[];
  let tampered=0;
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/\/soldier-route-(dependency|iterative)-audit\.json(?:\?|$)/.test(r.url()))auditRequests.push(r.url());});
  try{
   if(id!=='valid')await page.route('**/soldier-route-'+id+'-audit.json*',async route=>{
    const response=await route.fetch();assert(response.ok());const j=await response.json();
    if(id==='dependency'){const items=j.findings[0].removedInputs[0].items;assert(Number.isFinite(items.STR_GOVT_CORPSE));items.STR_GOVT_CORPSE+=1;}
    else{assert(Number.isInteger(j.findings[0].secondTransformIndex));j.findings[0].secondTransformIndex+=1;}
    tampered++;await route.fulfill({response,json:j});
   });
   await page.goto(new URL('soldiers/modern/?routeStatus=birth',base).href,{waitUntil:'commit',timeout:90000});
   await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
   const table=page.locator('#originMaxima'),births=page.locator('#originTable tbody tr[data-career-status="birth"]'),panel=page.locator('#routePruningEvidence'),content=page.locator('#routePruningEvidenceContent');
   assert.equal(await table.getAttribute('data-validation'),'validated');
   assert.equal(await births.count(),72);
   assert.equal(await panel.getAttribute('data-pruning-status'),'idle');
   assert.equal(auditRequests.length,0,'proof requests must be lazy');
   await panel.locator(':scope > summary').click();
   await page.waitForFunction(()=>['validated','rejected'].includes(document.querySelector('#routePruningEvidence')?.dataset.pruningStatus),null,{timeout:90000});
   const status=await panel.getAttribute('data-pruning-status'),message=await content.innerText();
   const record={id,status,tampered};
   if(id==='valid'){
    assert.equal(status,'validated',message);
    const counts=await content.locator('#routePruningScope').evaluate(e=>Object.fromEntries(Object.entries(e.dataset).map(([k,v])=>[k,Number(v)])));
    assert.deepEqual(counts,{single:28,research:25,inputs:28,double:4,triple:0});
    assert.equal(await content.locator('[data-pruning-proof]').count(),28);assert.equal(await content.locator('[data-iterative-proof]').count(),4);
    const normal=content.locator('details[data-pruning-origin="manufacture:STR_POLTERGEIST_EMBODIMENT"][data-pruning-target="origin"]');
    await normal.locator(':scope > summary').click();
    assert.equal(await normal.locator('[data-pruning-proof]').count(),4);assert.equal(await normal.locator('[data-iterative-proof]').count(),0);
    const first=normal.locator('[data-dependency-proof]').first();
    assert.equal(await first.getAttribute('data-research-removed'),'1');assert.equal(await first.getAttribute('data-input-removed'),'1');assert((await first.innerText()).includes('50,000'));
    const chort=content.locator('details[data-pruning-origin="event:STR_MRSHAN_FIGHTER_EVENT"][data-pruning-target="chort"]');
    await chort.locator(':scope > summary').click();assert.equal(await chort.locator('[data-pruning-proof]').count(),16);assert.equal(await chort.locator('[data-iterative-proof]').count(),4);
    await chort.locator('[data-iterative-proof] summary').first().click();assert((await chort.locator('[data-iterative-proof]').first().innerText()).includes('원래 시술 4 → 2단계'));
    const links=await content.locator('a[data-pruning-source]').evaluateAll(xs=>xs.map(x=>({key:x.dataset.pruningSource,href:x.href,target:x.closest('[data-pruning-proof]').dataset.pruningTarget})));
    assert.equal(links.length,28);
    for(const x of links){const u=new URL(x.href);assert.equal(u.searchParams.get('q'),x.key);assert.equal(u.searchParams.get('routeStatus'),'all');assert.equal(u.searchParams.get('careerClass'),x.target==='chort'?'chort':'ordinary');assert(x.key.startsWith('origin-archive:'+u.searchParams.get('origin')+':'));}
    const text=await content.textContent();assert(text.includes('현재 엔진 전체 재생')&&text.includes('미인증'));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    Object.assign(record,{counts,links:links.length,normal:4,chort:16});
   }else{
    assert.equal(tampered,1);assert.equal(status,'rejected',message);assert(message.includes('표시 중단'));
    assert.equal(await content.locator('[data-pruning-proof],[data-iterative-proof],a[data-pruning-source]').count(),0);
    record.message=message;
   }
   assert.equal(await table.getAttribute('data-validation'),'validated');
   assert.equal(await births.count(),72);
   assert.deepEqual(errors,[]);record.births=72;result.push(record);log('CURRENT_PRUNING '+JSON.stringify(record));
  }finally{await page.close();}
 }
 return result;
}
