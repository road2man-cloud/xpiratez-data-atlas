import assert from 'node:assert/strict';
const pid='manufacture:STR_THEBAN_ASSAULT_CLONE',training='STR_BASIC_FIREARMS_TRAINING';
export async function checkAcquisitionGraph(browser,{base,log=console.log}={}){
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.method()));
 const url=p=>new URL(p,base).href;
 try{
  await page.goto(url('soldiers/modern/?routeStatus=birth&origin='+encodeURIComponent(pid)),{waitUntil:'commit',timeout:90000});
  await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  const row=page.locator('#originTable tbody tr[data-career-status="birth"]');assert.equal(await row.count(),1);assert.equal(await row.getAttribute('data-origin-id'),pid);
  const entry=row.locator('details').filter({has:page.locator('[data-acquisition-graph-button]')});
  const dialog=page.locator('#routeResearchDialog'),graph=dialog.locator('[data-tech-viewer="'+pid+'"]');
  const open=async()=>{if(!await entry.evaluate(e=>e.open))await entry.locator(':scope > summary').click();await entry.locator('[data-acquisition-graph-button]').click();await graph.waitFor({timeout:90000});};
  await open();assert.equal(await dialog.evaluate(e=>e.open),true);assert.equal(await graph.locator('.tech-original').evaluate(e=>e.open),false);
  const nodes=stage=>graph.locator('.tech-node[data-tech-stage="'+stage+'"]');
  const choose=async(stage,index)=>{await nodes(stage).nth(index).click({timeout:30000});};
  assert.equal(await nodes(0).count(),1);assert((await nodes(0).innerText()).includes('돌격 클론'));assert(await nodes(1).count()>=3);
  await choose(1,1);await choose(2,0);await choose(3,0);assert.equal(await nodes(4).count(),3);
  assert((await nodes(4).nth(0).innerText()).includes('상점에서 구매'));
  await choose(4,0);const store=await nodes(5).allInnerTexts();assert(store.some(t=>t.includes('125,000')));assert(store.some(t=>t.includes('클레오파트라')));
  await graph.locator('.tech-selected .tech-node-source summary').click();assert((await graph.locator('.tech-selected .tech-node-source code').innerText()).includes('BUY:'));
  await choose(4,2);assert.equal(await nodes(5).count(),4);await choose(5,2);
  const third=await nodes(6).allInnerTexts();assert(third.some(t=>t.includes('선전물'))&&third.some(t=>t.includes('혁명 본부'))&&third.some(t=>t.includes('23%')));
  assert(await graph.locator('.tech-wire--alternative').count()>0);assert(await graph.locator('.tech-wire--required').count()>0);
  const desktop=await graph.evaluate(e=>({viewport:innerWidth,width:e.getBoundingClientRect().width,page:document.documentElement.scrollWidth}));assert(desktop.width>=900);
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
  const mobile=await graph.evaluate(e=>({viewport:innerWidth,page:document.documentElement.scrollWidth,width:e.getBoundingClientRect().width,scroll:e.querySelector('.tech-viewport').scrollWidth,client:e.querySelector('.tech-viewport').clientWidth}));assert(mobile.page<=mobile.viewport+1&&mobile.width<=mobile.viewport&&mobile.scroll>mobile.client*2,JSON.stringify(mobile));
  await graph.locator('[data-tech-jump="2"]').click();assert.equal(await graph.locator('.tech-column').count(),7);
  await graph.locator('[data-tech-action="reset"]').click();assert.equal(await graph.locator('.tech-column').count(),2);
  await graph.locator('[data-tech-action="source"]').click();assert.equal(await graph.locator('.tech-original').evaluate(e=>e.open),true);await graph.locator('.origin-readable-guide').waitFor({timeout:30000});assert(await graph.locator('.guide-card[data-guide-category="material"]').count()>0);
  await page.locator('#routeResearchClose').click();assert.equal(await graph.count(),0);await page.setViewportSize({width:1280,height:900});await open();assert.equal(await graph.locator('.tech-column').count(),2);assert.equal(await graph.locator('.tech-original').evaluate(e=>e.open),false);await page.locator('#routeResearchClose').click();
  // Retired training URL must navigate to the actual canonical dialog, not a fixture.
  await page.goto(url('trainings/?training='+training),{waitUntil:'commit',timeout:90000});
  await page.waitForURL(u=>u.pathname.endsWith('/soldiers/modern/')&&u.searchParams.get('trainingDetail')===training,{waitUntil:'commit',timeout:90000});
  await page.waitForSelector('#originMaxima[data-validation="validated"]',{timeout:90000});await dialog.waitFor({timeout:90000});
  const output=dialog.locator('[data-training-chronology-output]');await output.waitFor({timeout:90000});
  await page.waitForFunction(()=>['conditional-replayed','unresolved','no-direct-gates'].includes(document.querySelector('[data-training-chronology-output]')?.dataset.logicalResearchStatus),null,{timeout:90000});
  const status=await output.getAttribute('data-logical-research-status');assert.equal(status,'conditional-replayed',await output.textContent());assert.equal(await output.locator('ol.dialog-list').count(),1);assert((await dialog.locator('#routeResearchTitle').innerText()).includes('기본 총기 훈련'));
  const rule=dialog.locator('details').filter({has:page.getByText('원본 훈련 조건 및 효과',{exact:true})});assert.equal(await rule.count(),1);await rule.locator(':scope > summary').click();assert((await rule.innerText()).length>35);assert.equal(await page.locator('input[type=file],#trainingTable').count(),0);await page.locator('#routeResearchClose').click();
  assert.deepEqual(errors,[]);assert(requests.every(x=>x==='GET'));const result={ok:true,profile:pid,supplyRoutes:3,eventScripts:4,third,desktop,mobile,reopen:true,training,status,errors};log('ACQUISITION_GRAPH '+JSON.stringify(result));return result;
 }finally{await page.close();}
}
