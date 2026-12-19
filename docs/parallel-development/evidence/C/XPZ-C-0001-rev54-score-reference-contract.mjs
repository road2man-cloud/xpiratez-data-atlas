import assert from 'node:assert/strict';
export async function checkOriginScoreReference(browser,{base,source,log=console.log}={}){
 assert(source?.ok);const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push({url:r.url(),method:r.method()}));
 try{
  await page.goto(new URL('soldiers/modern/?routeStatus=birth&origin=direct%3ASTR_SOLDIER_PEASANT',base).href,{waitUntil:'commit',timeout:90000});
  await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
  assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  const panel=page.locator('#originScoreReference'),select=panel.locator('#originScoreOrigin');
  assert.equal(await panel.getAttribute('data-origin-score-status'),'idle');assert.equal(await panel.evaluate(e=>e.open),false);
  assert.equal(requests.filter(r=>new URL(r.url).pathname.endsWith('/origin-score-reference.js')).length,0);
  await panel.locator(':scope > summary').click();await page.waitForFunction(()=>['loaded','rejected'].includes(document.querySelector('#originScoreReference')?.dataset.originScoreStatus),null,{timeout:90000});
  assert.equal(await panel.getAttribute('data-origin-score-status'),'loaded',await panel.innerText());assert.equal(await select.inputValue(),'direct:STR_SOLDIER_PEASANT');
  const actual=await panel.evaluate(p=>{
   const sel=p.querySelector('#originScoreOrigin'),out={};
   const number=v=>v===''?null:Number(v);
   const read=()=>{
    const d=p.querySelector('[data-origin-score-detail]'),a=d.querySelector('a[data-origin-score-route]'),cells={};
    for(const r of d.querySelectorAll('tr[data-stat-key]'))for(const c of r.querySelectorAll('[data-score-field]'))(cells[c.dataset.scoreField]??={})[r.dataset.statKey]=number(c.dataset.value);
    return {key:d.dataset.routeKey,body:d.dataset.bodyId,hash:d.dataset.sourceHash,currentTotal:number(d.dataset.provisionalTotal),growthTotal:number(d.dataset.growthTotal),cells,link:a?.href??null,stamina:!!d.querySelector('[data-growth-stamina-basis]')};
   };
   for(const option of [...sel.options]){
    sel.value=option.value;sel.dispatchEvent(new Event('change',{bubbles:true}));
    const root=p.querySelector('[data-origin-score-origin]'),summary={},keys={};
    for(const m of root.querySelectorAll('[data-origin-score-metric]')){summary[m.dataset.originScoreMetric]=number(m.dataset.total);keys[m.dataset.originScoreMetric]=m.dataset.routeKey;}
    const candidates=[...root.querySelector('#originScoreCandidate').options].map(x=>x.value).filter(Boolean);
    const growth=read();root.querySelector('[data-origin-score-pick="provisional"]').click();const provisional=read();
    out[option.value]={body:root.dataset.originScoreBody,count:Number(root.dataset.originScoreCount),summary,keys,candidates,growth,provisional};
   }
   sel.value='direct:STR_SOLDIER_PEASANT';sel.dispatchEvent(new Event('change',{bubbles:true}));return out;
  });
  assert.deepEqual(Object.keys(actual).sort(),Object.keys(source.all).sort());let cells=0,paths=0,distinctBest=0;
  function inspect(d,expected,e,origin){
   assert.deepEqual(d.cells.birthMin,e.min);assert.deepEqual(d.cells.birthMax,e.max);
   const fields={currentRaw:expected?.current.raw,currentBonus:expected?.current.bonus,current:expected?.current.stats,growthRaw:expected?.growth?.raw,growthBonus:expected?.growth?.bonus,growth:expected?.growth?.stats,bodyCap:expected?.bodyCap};
   for(const [field,values] of Object.entries(fields)){
    assert.equal(Object.keys(d.cells[field]).length,12);
    if(values)assert.deepEqual(d.cells[field],values,origin+' '+field);
    else assert(Object.values(d.cells[field]).every(v=>v===null),origin+' '+field);
    cells+=12;
   }
   cells+=24;
   assert.equal(d.key,expected?.key||'');assert.equal(d.body,expected?.body||e.body);assert.equal(d.hash,expected?.hash||'');assert.equal(d.currentTotal,expected?.current.total??null);assert.equal(d.growthTotal,expected?.growth?.total??null);assert.equal(d.stamina,!!expected?.growth);
   if(expected){
    const u=new URL(d.link);assert.equal(u.searchParams.get('q'),expected.key);assert.equal(u.searchParams.get('origin'),origin);assert.equal(u.searchParams.get('body'),expected.body);assert.notEqual(expected.body,'STR_SOLDIER_CHORT');assert.equal(u.searchParams.get('careerClass'),'ordinary');assert.equal(u.searchParams.get('routeStatus'),'all');assert.equal(u.hash,'#originMaxima');paths++;
    assert.equal(Object.values(d.cells.current).reduce((a,b)=>a+b,0),d.currentTotal);
    if(expected.growth)assert.equal(Object.values(d.cells.growth).reduce((a,b)=>a+b,0),d.growthTotal);
   }else assert.equal(d.link,null);
  }
  for(const [id,a] of Object.entries(actual)){
   const e=source.all[id];assert.equal(a.body,e.body);assert.equal(a.count,e.count);assert.deepEqual(a.summary,e.summary);assert.deepEqual(a.candidates,e.keys);
   assert.equal(a.keys.provisional,e.provisional?.key||'');assert.equal(a.keys.growth,e.grown?.key||'');assert.equal(a.keys.certified,'');
   inspect(a.growth,e.grown||e.provisional,e,id);inspect(a.provisional,e.provisional,e,id);
   if(e.grown&&e.provisional&&e.grown.key!==e.provisional.key)distinctBest++;
  }
  const f=source.all['direct:STR_SOLDIER_PEASANT'],g=f.summary.growth,v=f.summary.provisional,b=f.summary.birthMin;assert(g>=v&&v>b);
  assert((await panel.innerText()).includes('전역 최적성: 미증명'));assert((await panel.locator('[data-growth-stamina-basis]').innerText()).includes('원시 성장캡'));
  await panel.locator('[data-origin-score-pick="provisional"]').click();assert.equal(await panel.locator('[data-origin-score-detail]').getAttribute('data-route-key'),f.provisional.key);
  await panel.locator('[data-origin-score-pick="growth"]').click();assert.equal(await panel.locator('[data-origin-score-detail]').getAttribute('data-route-key'),f.grown.key);
  // Actual birth table uses a different metric switch and remains source-bound.
  const row=page.locator('#originTable tbody tr[data-career-status="birth"]');
  const birth=async()=>{assert.equal(await row.count(),1);const n=(await row.locator('td.num').allTextContents()).slice(0,13).map(x=>Number(x.replaceAll(',','').trim()));assert.equal(n.length,13);assert.equal(n[12],n.slice(0,12).reduce((s,x)=>s+x,0));return n[12]};
  assert.equal(await birth(),b);await page.locator('#metric').selectOption('birthMax');assert.equal(await birth(),f.summary.birthMax);await page.locator('#metric').selectOption('birthMin');
  await select.selectOption('manufacture:STR_CATGIRL_WARRIOR_RECRUITMENT');await panel.locator('[data-origin-score-pick="provisional"]').click();
  assert.equal(await panel.locator('tr[data-stat-key="mana"] td[data-score-field="current"]').textContent(),'40');
  await page.setViewportSize({width:390,height:844});
  const mobile=await panel.evaluate(p=>{const t=p.querySelector('#originScoreTable');return {viewport:innerWidth,page:document.documentElement.scrollWidth,shell:t.parentElement.clientWidth,table:t.scrollWidth,sticky:getComputedStyle(t.querySelector('tbody th')).position}});
  assert(mobile.page<=mobile.viewport+1&&mobile.table>mobile.shell&&mobile.sticky==='sticky',JSON.stringify(mobile));assert.equal(await birth(),b);
  const negative=await page.evaluate(async()=>{const url=performance.getEntriesByType('resource').map(x=>x.name).find(x=>new URL(x).pathname.endsWith('/origin-score-reference.js'));const {mountOriginScoreReference}=await import(url),p=document.createElement('details'),h=document.createElement('div');h.dataset.originScoreContent='';p.append(h);const ok=mountOriginScoreReference(p,{modern:{meta:{mod:{version:'v.o2'},source:{metadataSha256:'one'}}},registry:{sourceMetadataSha256:'two'},archive:{},catalog:{}});return {ok,status:p.dataset.originScoreStatus,tables:p.querySelectorAll('table').length,message:h.textContent}});
  assert.equal(negative.ok,false);assert.equal(negative.status,'rejected');assert.equal(negative.tables,0);assert(negative.message.includes('지문 불일치'));
  assert.deepEqual(errors,[]);assert(requests.every(r=>r.method==='GET'));assert.equal(requests.filter(r=>new URL(r.url).pathname.endsWith('/origin-score-reference.js')).length,1);
  const result={ok:true,origins:Object.keys(actual).length,archived:source.archived,ordinary:source.ordinary,growthCount:source.growthCount,cells,paths,distinctBest,farmer:{grown:g,provisional:v,birth:b,birthMax:f.summary.birthMax},catgirl:source.all['manufacture:STR_CATGIRL_WARRIOR_RECRUITMENT'].summary,poltergeist:source.all['manufacture:STR_POLTERGEIST_EMBODIMENT'].summary,mobile,negative,errors};log('ORIGIN_SCORE_REFERENCE '+JSON.stringify(result));return result;
 }finally{await page.close()}
}
