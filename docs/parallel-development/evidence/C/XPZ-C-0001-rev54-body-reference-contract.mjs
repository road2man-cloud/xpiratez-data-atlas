import assert from 'node:assert/strict';
// Check the actual published historical table against the full source
// candidate population, independently ranking by the displayed objective.
export async function checkHistoricalBodyMaxima(browser,{base,log=console.log}={}){
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push({url:r.url(),method:r.method()}));
 const result={ok:false,checks:[]};
 try{
  await page.goto(new URL('soldiers/modern/?routeStatus=birth',base).href,{waitUntil:'commit',timeout:90000});
  await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
  assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  const panel=page.locator('#historicalBodyMaxima'),table=panel.locator('#historicalBodyMaximaTable');
  const births=page.locator('#originTable tbody tr[data-career-status="birth"]');
  assert.equal(await births.count(),72);
  assert.equal(await panel.evaluate(e=>e.open),false);assert.equal(await panel.getAttribute('data-body-reference-status'),'idle');
  assert.equal(requests.filter(r=>new URL(r.url).pathname.endsWith('/body-maxima-reference.js')).length,0);
  await panel.locator(':scope > summary').click();
  await page.waitForFunction(()=>['loaded','rejected'].includes(document.querySelector('#historicalBodyMaxima')?.dataset.bodyReferenceStatus),null,{timeout:90000});
  assert.equal(await panel.getAttribute('data-body-reference-status'),'loaded',await panel.innerText());
  assert.equal(await table.locator('thead th').count(),19);
  const source=await page.evaluate(async()=>{
   const urls=performance.getEntriesByType('resource').map(x=>x.name),module=n=>urls.find(x=>new URL(x).pathname.endsWith('/'+n));
   const {loadBranchSoldierResults}=await import(module('branch-soldier-catalog.js'));
   const {loadRuntime}=await import(module('db-runtime.js'));
   const {loadExplorationRows,statKeys}=await import(module('branch-soldier-atlas-career-core.js'));
   const registry=await loadBranchSoldierResults(),modern=await loadRuntime('../../data/soldiers-modern-index.json'),loaded=await loadExplorationRows(modern,registry);
   const rows=[...new Map(loaded.rows.map(r=>[r.key,r])).values()],sum=r=>r.cap.reduce((a,b)=>a+b,0),byBody={};
   for(const b of modern.soldiers){
    const group=rows.filter(r=>r.body===b.id),upper=statKeys.map((_,i)=>group.length?Math.max(...group.map(r=>r.cap[i])):null);
    const ranked={};
    for(const k of ['total','firing','mana']){
     const score=r=>k==='total'?sum(r):r.cap[statKeys.indexOf(k)];
     const best=[...group].sort((a,b)=>score(b)-score(a)||sum(b)-sum(a)||a.key.localeCompare(b.key))[0];
     ranked[k]=best?{key:best.key,hash:best.hash,cap:best.cap,total:sum(best),score:score(best)}:null;
    }
    byBody[b.id]={count:group.length,origins:new Set(group.map(r=>r.origin)).size,upper,ranked};
   }
   return {statKeys,metadata:modern.meta.source.metadataSha256,registryMetadata:registry.sourceMetadataSha256,errors:loaded.errors,totalRows:rows.length,byBody};
  });
  assert.deepEqual(source.errors,[]);assert.equal(source.metadata,source.registryMetadata);assert.equal(Object.keys(source.byBody).length,29);
  assert.equal(await panel.locator('[data-body-reference-summary]').getAttribute('data-source-metadata'),source.metadata);
  assert((await panel.locator('[data-body-reference-summary]').textContent()).includes('현재 엔진 미재생'));
  assert((await panel.locator('[data-body-reference-summary]').textContent()).includes('전역 최고·실제 게임 미인증'));
  const inspect=async objective=>{
   const rows=await table.locator('tbody tr').evaluateAll(rs=>rs.map(r=>({body:r.dataset.bodyId,key:r.dataset.selectedRoute||null,hash:r.dataset.sourceHash||null,count:Number(r.dataset.recordCount),origins:Number(r.dataset.originCount),cells:r.cells.length,total:r.querySelector('[data-route-total]').dataset.routeTotal,values:[...r.querySelectorAll('[data-route-value]')].map(x=>({stat:x.dataset.statKey,value:x.dataset.routeValue,upper:x.querySelector('[data-independent-value]')?.dataset.independentValue||null})),links:[...r.querySelectorAll('a[data-reference-route]')].map(a=>({key:a.dataset.referenceRoute,href:a.href})),text:r.cells[1].textContent})));
   assert.equal(rows.length,29);assert.equal(new Set(rows.map(r=>r.body)).size,29);assert.deepEqual(rows.map(r=>r.body).sort(),Object.keys(source.byBody).sort());
   let calculated=0,independent=0,links=0,previous=Infinity;
   for(const r of rows){
    const e=source.byBody[r.body],b=e.ranked[objective];assert.equal(r.count,e.count);assert.equal(r.origins,e.origins);assert.equal(r.cells,19);assert.equal(r.values.length,12);
    if(!b){assert.equal(r.key,null);assert.equal(r.total,'');assert(r.values.every(v=>v.value===''));assert.equal(r.links.length,0);previous=-Infinity;continue;}
    calculated++;assert.equal(r.key,b.key);assert.equal(r.hash,b.hash);assert.equal(Number(r.total),b.total);
    assert(b.score<=previous,'objective sort');previous=b.score;
    assert(r.text.includes('과거 조건부 등록 기록 · 현재 미재생'));
    for(const v of r.values){const i=source.statKeys.indexOf(v.stat);assert(i>=0);assert.equal(Number(v.value),b.cap[i]);if(e.upper[i]>b.cap[i]){assert.equal(Number(v.upper),e.upper[i]);independent++;}else assert.equal(v.upper,null);}
    assert.equal(Number(r.total),r.values.reduce((n,v)=>n+Number(v.value),0));
    assert(r.links.length>=14);for(const a of r.links){const u=new URL(a.href);assert(u.pathname.endsWith('/soldiers/modern/'));assert.equal(u.searchParams.get('q'),a.key);assert.equal(u.searchParams.get('routeStatus'),'combined');assert.equal(u.hash,'#originMaxima');links++;}
   }
   assert(calculated>=20,'Previously calculated final bodies must remain visible');
   assert.equal(await panel.getAttribute('data-body-reference-objective'),objective);assert.equal(Number(await panel.getAttribute('data-body-reference-calculated')),calculated);
   const record={objective,bodies:rows.length,calculated,independent,links,first:rows[0]?.body,firstRoute:rows[0]?.key};result.checks.push(record);log('HISTORICAL_BODY '+JSON.stringify(record));return rows;
  };
  const totals=await inspect('total');
  await table.locator('[data-body-reference-sort="firing"]').click();
  assert.equal(await table.locator('[data-body-reference-sort="firing"]').textContent(),'사격 ↓');
  const firing=await inspect('firing');assert(firing.some(r=>r.key!==totals.find(t=>t.body===r.body)?.key),'axis must select different witnesses');
  await table.locator('[data-body-reference-sort="mana"]').click();await inspect('mana');
  // A stale source identity must be rejected by the new panel even when a
  // caller attempts to mount it independently; no hidden table or values.
  result.negative=await page.evaluate(async()=>{
   const url=performance.getEntriesByType('resource').map(x=>x.name).find(x=>new URL(x).pathname.endsWith('/body-maxima-reference.js'));
   const {mountHistoricalBodyMaxima}=await import(url),host=document.createElement('details'),content=document.createElement('div');content.dataset.historicalBodyContent='';host.append(content);
   const ok=await mountHistoricalBodyMaxima(host,{modern:{meta:{mod:{version:'v.o2'},source:{metadataSha256:'expected'}}},registry:{sourceMetadataSha256:'different'},catalog:{}});
   return {ok,status:host.dataset.bodyReferenceStatus,message:content.textContent,tables:host.querySelectorAll('table').length};
  });
  assert.equal(result.negative.ok,false);assert.equal(result.negative.status,'rejected');assert.equal(result.negative.tables,0);assert(result.negative.message.includes('지문 불일치'));
  await page.setViewportSize({width:390,height:844});
  const mobile=await table.evaluate(t=>({viewport:innerWidth,page:document.documentElement.scrollWidth,shell:t.parentElement.clientWidth,table:t.scrollWidth,sticky:getComputedStyle(t.querySelector('tbody td')).position}));
  assert(mobile.page<=mobile.viewport+1&&mobile.table>mobile.shell&&mobile.sticky==='sticky',JSON.stringify(mobile));
  assert.equal(await births.count(),72);assert.equal(await page.locator('#originTable thead th').count(),35);
  assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  await panel.locator(':scope > summary').click();assert.equal(await panel.evaluate(e=>e.open),false);
  assert.deepEqual(errors,[]);assert(requests.every(r=>r.method==='GET'));
  assert.equal(requests.filter(r=>new URL(r.url).pathname.endsWith('/body-maxima-reference.js')).length,1);
  result.mobile=mobile;result.sourceRows=source.totalRows;result.sourceMetadata=source.metadata;result.errors=errors;result.ok=true;return result;
 }finally{await page.close();}
}
