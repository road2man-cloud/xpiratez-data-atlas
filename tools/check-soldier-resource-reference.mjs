import assert from 'node:assert/strict';
const n=s=>Number(s.replaceAll(',','').replaceAll('$','').trim());
export async function checkResourceReference(browser,{base,log=console.log}={}){
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 const result={};
 try{
  await page.goto(new URL('soldiers/modern/?routeStatus=birth&metric=birthMin',base).href,{waitUntil:'commit',timeout:90000});
  await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
  assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  const panel=page.locator('#integratedCaps'),root=panel.locator('[data-branch-soldier-results="soldier"]');
  assert.equal(await panel.evaluate(x=>x.open),false);
  assert.equal(await root.getAttribute('data-resource-reader-status'),'idle');
  assert.equal(requests.filter(u=>new URL(u).pathname.endsWith('/branch-soldier-results.js')).length,0);
  assert.equal(await root.locator('#bsMinDepth').count(),0);
  assert((await panel.locator('[data-resource-reference-note]').textContent()).includes('현재 시간순 재생'));
  await panel.locator(':scope > summary').click();
  await page.waitForFunction(()=>['loaded','rejected'].includes(document.querySelector('#integratedCaps [data-branch-soldier-results]')?.dataset.resourceReaderStatus),null,{timeout:90000});
  assert.equal(await root.getAttribute('data-resource-reader-status'),'loaded',await root.textContent());
  assert.equal(requests.filter(u=>new URL(u).pathname.endsWith('/branch-soldier-results.js')).length,1);
  assert.equal(await root.locator('#bsBody').inputValue(),'D_W');
  await root.locator('#bsMinDepth').selectOption('5');
  await root.locator('#bsRouteOrder').selectOption('long');
  assert.notEqual(await root.locator('#bsRoute').inputValue(),'maxima');
  const depthText=await root.locator('#bsRouteCount').innerText();assert(depthText.includes('5회 이상'),depthText);
  result.depth=depthText;log('RESOURCE_DEPTH '+JSON.stringify({text:depthText}));
  await root.locator('#bsMinDepth').selectOption('0');
  await root.locator('#bsTargetPanel > summary').click();
  await root.locator('#bsMaxFees').fill('25000');
  await root.locator('#bsItem1').selectOption('STR_MUTANT_FISH');
  await root.locator('#bsItemLimit1').fill('5');
  await root.locator('#bsItem2').selectOption('STR_LEEK');
  await root.locator('#bsItemLimit2').fill('5');
  await root.locator('#bsApplyTargets').click();
  const selectedAfterApply=await root.locator('#bsRoute').inputValue(),unbound=root.locator('#bsWitness [data-extension-unbound]');
  assert.equal(await unbound.count(),1,'actual global witness with historical extension must render without inventing a branch');
  assert((await unbound.textContent()).includes('분기 미연결'));
  assert.equal(await unbound.locator('[data-branch-chronology-output]').count(),0);
  assert.equal(await root.locator('#bsWitness .bs-resource-summary').count(),1);
  result.unbound={chosen:selectedAfterApply,extension:await unbound.getAttribute('data-extension-unbound'),text:(await unbound.textContent()).slice(0,800)};
  log('RESOURCE_UNBOUND '+JSON.stringify(result.unbound));
  await root.locator('#bsRouteOrder').selectOption('fees');
  const chosen=await root.locator('#bsRoute').inputValue();assert(chosen&&chosen!=='maxima');
  const modelRows=await root.locator('#bsMatchedResources tbody tr').evaluateAll(xs=>xs.map(r=>[...r.cells].map(c=>c.textContent)));
  assert(modelRows.length>0);for(const r of modelRows){assert(r[3]==='—'||n(r[3])<=25000,JSON.stringify(r));}
  const budgetRows=await root.locator('#bsBudgetCheckpoints tbody tr').evaluateAll(xs=>xs.map(r=>[...r.cells].map(c=>c.textContent)));
  assert.equal(budgetRows.length,10);
  for(const r of budgetRows)if(r[2]!=='—')assert(n(r[2])<=n(r[0]),JSON.stringify(r));
  const summary=root.locator('.bs-resource-summary');assert.equal(await summary.count(),1);
  const text=await summary.textContent();assert(text.includes('직접 지출')&&text.includes('재료 획득·재사용·반환'));
  result.filtered={chosen,modelRows,budgetRows,summary:text.slice(0,2000),status:await root.locator('#bsTargetStatus').textContent()};log('RESOURCE_FILTER '+JSON.stringify(result.filtered));
  await root.locator('#bsParetoAxes').selectOption('health');
  await root.locator('#bsParetoMode').selectOption('fees');
  const pareto=await root.locator('#bsParetoStatus').textContent(),count=await root.locator('#bsRouteCount').textContent();
  assert(pareto.includes('비지배')&&pareto.includes('비교 불가 보존')&&pareto.includes('보기 필터'));
  assert(count.includes('비지배 필터 표시'));assert.notEqual(await root.locator('#bsRoute').inputValue(),'maxima');
  result.pareto={pareto,count};log('RESOURCE_PARETO '+JSON.stringify(result.pareto));
  await root.locator('#bsParetoMode').selectOption('requirements');
  const requirements=await root.locator('#bsParetoStatus').textContent();assert(requirements.includes('비교 불가 보존'));
  result.requirements=requirements;log('RESOURCE_REQUIREMENTS '+JSON.stringify({requirements}));
  await root.locator('#bsClearTargets').click();
  assert.equal(await root.locator('#bsParetoMode').inputValue(),'off');
  assert.equal(await root.locator('#bsMaxFees').inputValue(),'');assert.equal(await root.locator('#bsItem1').inputValue(),'');assert.equal(await root.locator('#bsItem2').inputValue(),'');
  if((await root.locator('#bsStatFeeCoverage').textContent()).includes('신규')){
   await root.locator('#bsStatFeeOnly').check();assert.notEqual(await root.locator('#bsRoute').inputValue(),'maxima');assert((await root.locator('#bsRoute option:checked').innerText()).includes('5단계 비용 전선'));
   result.statFee=true;await root.locator('#bsClearTargets').click();assert.equal(await root.locator('#bsStatFeeOnly').isChecked(),false);
  }
  // The old registry resource panel must not change the current table's source or route state.
  assert.equal(await page.locator('#routeStatus').inputValue(),'birth');assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');assert.equal(await page.locator('#originTable tbody tr[data-career-status="birth"]').count(),72);
  assert.equal(await page.locator('input[type=file]').count(),0);
  assert.deepEqual(errors,[]);result.ok=true;log('RESOURCE_REFERENCE '+JSON.stringify({ok:true,requirements,statFee:result.statFee}));return result;
 }finally{await page.close();}
}
