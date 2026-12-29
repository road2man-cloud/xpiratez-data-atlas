import assert from 'node:assert/strict';
// Original admissions are historical membership, not live replay certification.
// Keep the comparison in one table and forbid numeric projections on pending,
// unresolved or unavailable rows, even if their archived witness has stats.
export async function checkSoldierScope(browser,{base,log=console.log}={}){
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];
 const result={scopes:{},bodyFilters:{},placeholderRows:0,numericRows:0};
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.method()));
 const ready=async()=>{await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');};
 const scope=page.locator('#routeStatus'),metric=page.locator('#metric'),body=page.locator('#body'),career=page.locator('#careerClass');
 const snapshot=async()=>page.evaluate(()=>{
  const status=document.querySelector('#rowCount'),table=document.querySelector('#originTable');
  return {matched:Number(status.dataset.matchedCount),complete:Number(status.dataset.completeCount),admitted:Number(status.dataset.originalAdmissionCount),
   size:Number(document.querySelector('#pageSize').value),rows:[...table.querySelectorAll('tbody tr[data-route-key]')].map(r=>({key:r.dataset.routeKey,original:r.dataset.originalCareerStatus,status:r.dataset.careerStatus||null,chronology:r.dataset.chronologyStatus||r.querySelector('[data-chronology-status]')?.dataset.chronologyStatus||null,body:r.dataset.bodyId||null,origin:r.dataset.originId||null,completion:r.dataset.completionId||null,cells:[...r.cells].length,span:r.cells[0]?.colSpan,values:[...r.querySelectorAll('td.num')].slice(0,13).map(x=>x.textContent.trim()),statusText:r.querySelector('td:nth-child(4)')?.textContent||r.textContent,material:r.cells[17]?.textContent||null})),columns:table.querySelectorAll('thead th').length};
 });
 const source=async()=>page.evaluate(async()=>{
  const entries=performance.getEntriesByType('resource').map(x=>x.name),module=n=>entries.find(x=>new URL(x).pathname.endsWith('/'+n));
  const registryURL=module('branch-soldier-catalog.js'),runtimeURL=module('db-runtime.js');
  if(!registryURL||!runtimeURL)throw Error('Original source loaders were not reached');
  const {loadBranchSoldierResults}=await import(registryURL),{loadRuntime}=await import(runtimeURL);
  const registry=await loadBranchSoldierResults(),modern=await loadRuntime('../../data/soldiers-modern-index.json'),c=registry.careerCompletion,s=c.summary;
  return {metadata:registry.sourceMetadataSha256,modernMetadata:modern.meta.source.metadataSha256,admissions:s.completeCombinations,admissionRows:c.rows.length,byBody:s.finalCareer?.byFinalBody||{},bodies:modern.soldiers.map(x=>x.id),origins:modern.profiles.map(x=>x.id)};
 });
 let expected;
 const verify=async(label,{originalComplete=false,noncomplete=false,birth=false,allowBirth=false,expectedCount=null}={})=>{
  const s=await snapshot();
  assert(Number.isSafeInteger(s.matched)&&s.matched>=0,label);
  assert.equal(s.rows.length,Math.min(s.matched,s.size),label+' page size');
  assert.equal(s.admitted,expected.admissions,label+' source membership');
  assert.equal(new Set(s.rows.map(r=>r.key)).size,s.rows.length,label+' unique routes');
  assert.equal(s.columns,35);
  if(expectedCount!==null)assert.equal(s.matched,expectedCount,label+' matched count');
  if(noncomplete)assert.equal(s.complete,0,label+' current complete count');
  let placeholders=0,numeric=0;
  for(const r of s.rows){
   if(originalComplete)assert.equal(r.original,'complete',r.key);
   if(noncomplete)assert.notEqual(r.status,'complete',r.key);
   if(birth){assert.equal(r.status,'birth');assert.equal(r.original,'birth');assert(expected.origins.includes(r.origin));}
   else if(!allowBirth)assert.notEqual(r.status,'birth',r.key);
   if(!r.status){
    assert(['pending','running','unresolved','unavailable','replayed','repaired'].includes(r.chronology),JSON.stringify(r));
    assert.equal(r.cells,1,r.key);assert.equal(r.span,s.columns,r.key);assert.equal(r.values.length,0,r.key);assert.equal(r.completion,null,r.key);
    placeholders++;continue;
   }
   assert.equal(r.cells,s.columns,r.key);assert.equal(r.values.length,13,r.key);
   if(r.values.every(x=>x==='—')){assert(!birth,r.key);continue;}
   assert(r.values.every(x=>/^-?[\d,]+$/.test(x)),JSON.stringify(r));
   const nums=r.values.map(x=>Number(x.replaceAll(',','')));
   assert(nums.every(Number.isSafeInteger),r.key);assert.equal(nums[12],nums.slice(0,12).reduce((a,b)=>a+b,0),r.key);
   if(r.status!=='birth'){
    assert.equal(r.status,'conditional',r.key);assert(['replayed','repaired'].includes(r.chronology),r.key);
    assert.equal(r.completion,null,r.key);assert(r.statusText.includes('종결 미인증'),r.key);assert.equal(r.material,'재료 재집계 필요',r.key);
   }
   numeric++;
  }
  result.placeholderRows+=placeholders;result.numericRows+=numeric;
  const out={matched:s.matched,admitted:s.admitted,complete:s.complete,shown:s.rows.length,placeholders,numeric};
  result.scopes[label]=out;log('CURRENT_SCOPE '+JSON.stringify({label,...out}));return s;
 };
 try{
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
  assert.equal(await page.locator('a.card[href="./soldiers/"]').count(),1);
  assert.equal(await page.locator('a[href="./trainings/"]').count(),0);
  await page.locator('a.card[href="./soldiers/"]').click({timeout:30000});
  await page.waitForURL(u=>u.pathname.endsWith('/soldiers/modern/'),{timeout:90000});
  await ready();expected=await source();
  assert.equal(expected.metadata,expected.modernMetadata);assert.equal(expected.admissions,expected.admissionRows);
  assert.equal(expected.origins.length,72);assert.equal(expected.bodies.length,29);assert.equal(new Set(expected.bodies).size,29);
  assert.equal(Object.values(expected.byBody).reduce((a,b)=>a+b,0),expected.admissions);
  assert.equal(await scope.inputValue(),'combined');assert.equal(await metric.inputValue(),'cap');assert.equal(await career.inputValue(),'all');
  const catalog=await page.locator('#catalogStatus').innerText();
  assert(catalog.includes('완결 조합 '+expected.admissions.toLocaleString('ko-KR')+'개')&&catalog.includes('현재 재생 통과 건수 아님'));
  const combined=await verify('combined');assert(combined.matched>0);assert(combined.rows.every(r=>!['birth','missing'].includes(r.original)));
  assert.equal(await page.locator('#originTable').count(),1);assert.equal(await page.locator('#careerTable,input[type=file],#transformationPlanner,#legacyMaximaArchive,#maximaTable').count(),0);
  assert.equal(await page.locator('#integratedCaps').evaluate(e=>e.open),false);
  const bodyOptions=await body.locator('option').evaluateAll(xs=>xs.map(x=>x.value).filter(Boolean).sort());
  assert.deepEqual(bodyOptions,[...expected.bodies].sort());result.bodyOptions=bodyOptions.length;
  await scope.selectOption('complete');await verify('complete',{originalComplete:true,expectedCount:expected.admissions});
  const chort='STR_SOLDIER_CHORT',chortCount=expected.byBody[chort]||0;
  await career.selectOption('ordinary');await verify('complete-ordinary',{originalComplete:true,expectedCount:expected.admissions-chortCount});
  await career.selectOption('chort');await verify('complete-chort',{originalComplete:true,expectedCount:chortCount});
  await career.selectOption('all');
  // A real final-body selection must constrain source admissions, including
  // unverified placeholders; never treat absence of a numeric row as zero.
  const top=Object.entries(expected.byBody).filter(([id,n])=>id!==chort&&n>0).sort((a,b)=>b[1]-a[1])[0];
  for(const [id,n] of [top||[expected.bodies.find(id=>id!==chort),0],[chort,chortCount]]){
   await body.selectOption(id);const s=await verify('body:'+id,{originalComplete:true,expectedCount:n});
   assert(s.rows.every(r=>r.body===null||r.body===id));result.bodyFilters[id]={expected:n,actual:s.matched};
  }
  await body.selectOption('');await career.selectOption('all');
  await page.locator('#maxView').selectOption('material');assert((await page.locator('#rowCount').innerText()).includes('현재 재생 한정품 소비 미재집계: 지배 판정 보류'));
  await verify('material',{originalComplete:true,expectedCount:expected.admissions});
  await page.locator('#maxView').selectOption('all');
  await scope.selectOption('birth');assert.equal(await metric.inputValue(),'birthMin');const births=await verify('birth',{birth:true,noncomplete:true,expectedCount:expected.origins.length});assert.deepEqual(births.rows.map(r=>r.origin).sort(),[...expected.origins].sort());
  await scope.selectOption('conditional');assert.equal(await metric.inputValue(),'cap');assert((await verify('conditional',{noncomplete:true})).matched>0);
  await scope.selectOption('all');const all=await verify('all',{noncomplete:true,allowBirth:true});assert(all.matched>0);
  await page.locator('#routeReset').click();assert.equal(await scope.inputValue(),'combined');assert.equal(await career.inputValue(),'all');assert.equal(await body.inputValue(),'');assert.equal(await metric.inputValue(),'cap');assert((await verify('reset')).matched>0);
  assert(result.placeholderRows>0,'Must actually observe unverified placeholder rows');
  assert.deepEqual(errors,[]);assert(requests.every(x=>x==='GET'));
  result.source=expected;result.errors=errors;result.ok=true;log('CURRENT_SCOPE_RESULT '+JSON.stringify({admissions:expected.admissions,bodies:result.bodyOptions,scopes:result.scopes,placeholders:result.placeholderRows,numeric:result.numericRows}));return result;
 }finally{await page.close();}
}
