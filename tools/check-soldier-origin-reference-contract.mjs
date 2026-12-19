import assert from 'node:assert/strict';
export async function checkHistoricalOriginReference(browser,{base,log=console.log}={}){
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push({url:r.url(),method:r.method()}));
 try{
  await page.goto(new URL('soldiers/modern/?routeStatus=birth',base).href,{waitUntil:'commit',timeout:90000});
  await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
  const panel=page.locator('#historicalOriginReference'),births=page.locator('#originTable tbody tr[data-career-status="birth"]');
  assert.equal(await births.count(),72);assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  assert.equal(await panel.getAttribute('data-origin-reference-status'),'idle');
  assert.equal(await panel.evaluate(e=>e.open),false);
  assert.equal(requests.filter(r=>new URL(r.url).pathname.endsWith('/origin-depth-reference.js')).length,0);
  await panel.locator(':scope > summary').click();
  await page.waitForFunction(()=>['loaded','rejected'].includes(document.querySelector('#historicalOriginReference')?.dataset.originReferenceStatus),null,{timeout:90000});
  assert.equal(await panel.getAttribute('data-origin-reference-status'),'loaded',await panel.innerText());
  const source=await page.evaluate(async()=>{
   const entries=performance.getEntriesByType('resource').map(x=>x.name),url=n=>entries.find(x=>new URL(x).pathname.endsWith('/'+n));
   const {loadBranchSoldierResults,buildOriginGrowthIndex,registryCoverage}=await import(url('branch-soldier-catalog.js'));
   const {loadRuntime}=await import(url('db-runtime.js'));
   const {loadExplorationRows,statKeys}=await import(url('branch-soldier-atlas-career-core.js'));
   const {mergeAllOriginRows,mergeOriginExtensionRows}=await import(url('branch-soldier-origin-cap.js'));
   const db=await loadBranchSoldierResults(),modern=await loadRuntime('../../data/soldiers-modern-index.json'),loaded=await loadExplorationRows(modern,db);
   const old=buildOriginGrowthIndex(db,modern,statKeys),merged=mergeOriginExtensionRows(db,mergeAllOriginRows(db,old,statKeys),statKeys);
   const coverage=registryCoverage(db,old,modern.profiles.length),profiles=Object.fromEntries(modern.profiles.map(p=>[p.id,p.soldierType])),depths={};
   for(const [pid,r] of merged){const w=db.witnesses[r.longestRoute];depths[pid]={id:r.longestRoute,depth:w.steps.reduce((n,s)=>n+(s.count??1),0),body:w.body,origin:w.originProfile,source:w.source,steps:w.steps.map(s=>({id:s.id,count:s.count??1}))};}
   const rows=[...new Map(loaded.rows.map(r=>[r.key,r])).values()],fixed=rows.filter(r=>r.fixedModelOptimum?.scope==='FIXED_RESEARCH_DETERMINISTIC_PERMANENT_VECTOR_ONLY'&&r.fixedModelOptimum.vector?.length===12&&r.fixedModelOptimum.vector.every((v,i)=>Number.isSafeInteger(v)&&v===r.current[i]));
   return {metadata:db.sourceMetadataSha256,profiles,depths,coverage,total:rows.length,fixed:fixed.map(r=>({key:r.key,origin:r.origin,body:r.body,depth:r.order.length,total:r.current.reduce((a,b)=>a+b,0)})).sort((a,b)=>a.key.localeCompare(b.key)),errors:loaded.errors};
  });
  assert.deepEqual(source.errors,[]);assert.equal(Object.keys(source.profiles).length,72);assert(source.fixed.length>0,'No valid fixed research scope evidence');
  const coverage=panel.locator('[data-origin-reference-coverage="loaded"]');
  assert.equal(await coverage.getAttribute('data-metadata'),source.metadata);assert.equal(Number(await coverage.getAttribute('data-updated-origins')),source.coverage.updatedOrigins);
  const depthTable=panel.locator('#historicalOriginDepthTable');
  const depthRows=await depthTable.locator('tbody tr').evaluateAll(rs=>rs.map(r=>({origin:r.dataset.originId,witness:r.dataset.witnessId||null,depth:r.querySelector('[data-integrated-max-depth]')?.dataset.integratedMaxDepth??null,detail:r.cells[3].textContent})));
  assert.equal(depthRows.length,72);assert.deepEqual(depthRows.map(r=>r.origin).sort(),Object.keys(source.profiles).sort());
  let withDepth=0,maxDepth=0;
  for(const row of depthRows){const d=source.depths[row.origin];if(!d){assert.equal(row.witness,null);assert.equal(row.depth,null);assert(row.detail.includes('미연결'));continue;}
   assert.equal(d.origin,row.origin);assert.equal(d.body,source.profiles[row.origin]);assert.equal(row.witness,d.id);assert.equal(Number(row.depth),d.depth);assert(row.detail.includes(d.id)&&row.detail.includes(d.source));withDepth++;maxDepth=Math.max(maxDepth,d.depth);}
  assert(withDepth>=2);const damsel=depthRows.find(r=>r.origin==='manufacture:STR_DAMSEL_RECRUITMENT');assert(Number(damsel.depth)>=5,'Damsel legacy minimum depth');
  assert.equal(Number(await coverage.getAttribute('data-merged-origins')),withDepth);
  const count=panel.locator('#historicalFixedCount'),toggle=panel.locator('#historicalFixedOptimumOnly'),table=panel.locator('#historicalFixedRouteTable');
  assert.equal(Number(await count.getAttribute('data-matched-count')),source.total);assert.equal(await table.locator('tbody tr').count(),Math.min(50,source.total));
  await toggle.check();assert.equal(Number(await count.getAttribute('data-matched-count')),source.fixed.length);
  const actual=async()=>table.locator('tbody tr').evaluateAll(rs=>rs.map(r=>({key:r.dataset.routeKey,origin:r.dataset.originId,body:r.dataset.bodyId,depth:Number(r.cells[2].textContent),total:Number(r.querySelector('[data-permanent-total]').dataset.permanentTotal),fixed:r.dataset.fixedEvidence,href:r.querySelector('a[data-reference-route]').href})));
  const check=async offset=>{const rows=await actual(),want=source.fixed.slice(offset,offset+50);assert.equal(rows.length,want.length);
   for(let i=0;i<rows.length;i++){const {fixed,href,...r}=rows[i];assert.equal(fixed,'true');assert.deepEqual(r,want[i]);const u=new URL(href);assert.equal(u.searchParams.get('q'),r.key);assert.equal(u.hash,'#originMaxima');}return rows.length;};
  let tested=await check(0);if(source.fixed.length>50){await panel.locator('#historicalFixedNext').click();tested+=await check(50);await panel.locator('#historicalFixedPrev').click();await check(0);}
  await toggle.uncheck();assert.equal(Number(await count.getAttribute('data-matched-count')),source.total);
  await page.setViewportSize({width:390,height:844});
  const mobile=await depthTable.evaluate(t=>({viewport:innerWidth,page:document.documentElement.scrollWidth,shell:t.parentElement.clientWidth,table:t.scrollWidth,sticky:getComputedStyle(t.querySelector('tbody td')).position}));assert(mobile.page<=mobile.viewport+1&&mobile.table>mobile.shell&&mobile.sticky==='sticky',JSON.stringify(mobile));
  assert.equal(await births.count(),72);assert.equal(await page.locator('#routeStatus').inputValue(),'birth');assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  assert.equal(await page.locator('#historicalBodyMaxima').evaluate(e=>e.open),false);assert.equal(await page.locator('#integratedCaps').evaluate(e=>e.open),false);
  const negative=await page.evaluate(async()=>{const url=performance.getEntriesByType('resource').map(x=>x.name).find(x=>new URL(x).pathname.endsWith('/origin-depth-reference.js'));const {mountOriginReference}=await import(url);const panel=document.createElement('details'),host=document.createElement('div');host.dataset.originReferenceContent='';panel.append(host);const ok=await mountOriginReference(panel,{modern:{meta:{mod:{version:'v.o2'},source:{metadataSha256:'one'}}},registry:{sourceMetadataSha256:'two'},catalog:{}});return {ok,status:panel.dataset.originReferenceStatus,text:host.textContent,tables:panel.querySelectorAll('table').length};});
  assert.equal(negative.ok,false);assert.equal(negative.status,'rejected');assert.equal(negative.tables,0);assert(negative.text.includes('지문 불일치'));
  assert.deepEqual(errors,[]);assert(requests.every(r=>r.method==='GET'));
  assert.equal(requests.filter(r=>new URL(r.url).pathname.endsWith('/origin-depth-reference.js')).length,1);
  const result={ok:true,origins:72,withDepth,maxDepth,damsel:Number(damsel.depth),damselWitness:damsel.witness,legacyCoverage:source.coverage,registered:source.total,fixed:source.fixed.length,testedFixed:tested,metadata:source.metadata,mobile,negative,errors};log('ORIGIN_REFERENCE '+JSON.stringify(result));return result;
 }finally{await page.close();}
}
