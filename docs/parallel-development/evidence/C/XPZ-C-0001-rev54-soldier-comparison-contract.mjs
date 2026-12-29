import assert from 'node:assert/strict';
// Current comparison-table contract. The legacy full gate must remain
// mandatory until every retained semantic contract has a current equivalent.
const keys=['tu','stamina','health','bravery','reactions','firing','throwing','strength','psiStrength','psiSkill','melee','mana'];
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'—';
const parse=s=>Number(s.replaceAll(',',''));
const origins='#originTable tbody tr[data-career-status="birth"]';
const ready=async(page)=>{await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');};
async function verifyMobile(page){
  const mobile=[];
  for(const width of [620,390]){
   await page.setViewportSize({width,height:844});
   const shell=page.locator('#originTableScroll');await page.locator('#scrollStatsRight').scrollIntoViewIfNeeded();await shell.evaluate(e=>e.scrollTo({left:0,behavior:'instant'}));await page.waitForFunction(()=>document.querySelector('#originTableScroll').scrollLeft<=2);
   const measure=()=>page.evaluate(()=>{const t=document.querySelector('#originTable'),s=document.querySelector('#originTableScroll'),o=t.querySelector('td.sticky-origin'),h=t.querySelector('th.sticky-origin');return {viewport:innerWidth,pageWidth:document.documentElement.scrollWidth,table:t.getBoundingClientRect().width,panel:s.clientWidth,sticky:getComputedStyle(o).position,display:getComputedStyle(o).display,headerDisplay:getComputedStyle(h).display,nameWidth:o.getBoundingClientRect().width,left:o.getBoundingClientRect().left,scroll:s.scrollLeft};});
   const before=await measure();assert(before.pageWidth<=width+1&&before.table>before.panel&&before.sticky==='sticky'&&before.display==='table-cell'&&before.headerDisplay==='table-cell'&&before.nameWidth>=100&&before.nameWidth<=135,JSON.stringify(before));await page.locator('#scrollStatsRight').click();await page.waitForFunction(start=>document.querySelector('#originTableScroll').scrollLeft>=start+200,before.scroll,{timeout:8000});const after=await measure();assert(after.scroll-before.scroll>=200&&Math.abs(after.left-before.left)<=2&&after.display==='table-cell'&&after.headerDisplay==='table-cell',JSON.stringify({before,after}));mobile.push({width,before,after});
  }
  return mobile;
}
export async function checkSoldierComparison(browser,{base,part='all',log=console.log}={}){
 assert(['all','birth','mobile','training','route'].includes(part));const result={checks:[],part,uiErrors:[],cases:{}};
 const check=(label,details)=>{result.checks.push(label);log('CURRENT_COMPARISON '+JSON.stringify({label,details}));};
 const newPage=async viewport=>{const p=await browser.newPage({viewport});p.on('pageerror',e=>result.uiErrors.push(e.message));return p};
 if(part==='all'||part==='birth'){
 const page=await newPage({width:620,height:844});
 try{
  await page.goto(new URL('soldiers/modern/?routeStatus=birth',base).href,{waitUntil:'commit',timeout:90000});await ready(page);
  const source=await page.evaluate(async()=>{const u=performance.getEntriesByType('resource').map(x=>x.name).find(x=>new URL(x).pathname.endsWith('/db-runtime.js'));if(!u)throw Error('runtime module not loaded by page');const {loadRuntime}=await import(u);const modern=await loadRuntime('../../data/soldiers-modern-index.json');return modern.profiles.map(p=>({id:p.id,body:p.soldierType,stats:p.effectiveStats}));});
  const rows=page.locator(origins),read=()=>rows.evaluateAll(rs=>rs.map(r=>({id:r.dataset.originId,body:r.dataset.bodyId,values:[...r.querySelectorAll('td.num')].slice(0,13).map(c=>c.textContent.trim())})));
  const verify=async metric=>{const records=await read(),map=new Map(source.map(p=>[p.id,p]));assert.equal(records.length,72);assert.equal(records.length,source.length);assert.equal(new Set(records.map(r=>r.id)).size,source.length);for(const row of records){const p=map.get(row.id);assert(p);assert.equal(row.body,p.body);const v=keys.map(k=>p.stats?.[metric]?.[k]);assert.deepEqual(row.values,[...v.map(fmt),fmt(v.every(Number.isFinite)?v.reduce((a,b)=>a+b,0):null)],row.id+' '+metric)}return records};
  assert.equal(await page.locator('#metric').inputValue(),'birthMin');await page.locator('#pageSize').selectOption('200');const min=await verify('min');await page.locator('#metric').selectOption('birthMax');const max=await verify('max');
  assert.equal(await page.locator('#originTable thead th').count(),35);
  assert.equal(await page.locator('#originTable th').filter({has:page.getByRole('button',{name:/^Mana/})}).count(),1);
  check('72 origins, source min/max and all twelve stat vectors plus totals',{verifiedCells:min.length*13*2});
  const profile=source.find(x=>x.id==='direct:STR_SOLDIER_PEASANT');assert(profile);
  await page.locator('#origin').selectOption(profile.id);assert.equal(await rows.count(),1);assert.equal(await rows.first().getAttribute('data-origin-id'),profile.id);
  await page.locator('#body').selectOption(profile.body);assert.equal(await rows.count(),1);
  await page.locator('#origin').selectOption('');const same=await read();assert.equal(same.length,source.filter(x=>x.body===profile.body).length);assert(same.every(x=>x.body===profile.body));
  await page.locator('#body').selectOption('');
  await page.locator('#pageSize').selectOption('50');const first=(await read()).map(x=>x.id);assert.equal(first.length,50);await page.locator('#next').click();const second=(await read()).map(x=>x.id);assert.equal(first.length+second.length,72);assert.equal(new Set([...first,...second]).size,72);await page.locator('#prev').click();
  await page.locator('#originTable thead th').filter({has:page.getByRole('button',{name:/^사격/})}).locator('button').click();const sorted=(await read()).map(x=>parse(x.values[5]));assert(sorted.every(Number.isFinite)&&sorted.every((n,i)=>!i||sorted[i-1]>=n));
  const target=rows.first(),chosen=await target.getAttribute('data-origin-id');await target.locator('td.sticky-select input').check();await page.locator('#selectedOnly').check();assert.equal(await rows.count(),1);assert.equal(await rows.first().getAttribute('data-origin-id'),chosen);await page.locator('#clearSelection').click();assert.equal(await rows.count(),50);
  check('origin/body filtering, paging, descending stat sorting, selection',{paging:[first.length,second.length],selected:chosen});
  const mobile=await verifyMobile(page);
  assert.equal(await page.locator('input[type=file],#catalogGrouping,#legacyMaximaArchive,#transformationPlanner,#maximaTable').count(),0);
  result.cases.birth={origins:72,verifiedCells:1872,mobile,bodyFilter:same.length,maxTotal:Math.max(...max.map(r=>parse(r.values[12])))};
  check('620px/390px actual sticky header and origin, horizontal scroll confined to table, read-only UI',mobile);
 }finally{await page.close()}
 }
 if(part==='mobile'){
 const page=await newPage({width:620,height:844});
 try{
  await page.goto(new URL('soldiers/modern/?routeStatus=birth&metric=birthMin',base).href,{waitUntil:'commit',timeout:90000});await ready(page);
  assert.equal(await page.locator(origins).count(),72);
  const mobile=await verifyMobile(page);result.cases.mobile=mobile;
  check('620px and 390px scroll button delta and sticky origin/header',mobile);
 }finally{await page.close()}
 }
 if(part==='all'||part==='training'){
 const page=await newPage({width:1280,height:900});
 try{
  const training='STR_BASIC_FIREARMS_TRAINING',origin='direct:STR_SOLDIER_PEASANT';
  await page.goto(new URL('trainings/?training='+encodeURIComponent(training)+'&origin='+encodeURIComponent(origin),base).href,{waitUntil:'commit',timeout:90000});
  await page.waitForURL(u=>u.pathname.endsWith('/soldiers/modern/'),{timeout:90000});
  await page.waitForSelector('#routeResearchDialog[open]',{timeout:90000});
  assert.equal(new URL(page.url()).searchParams.get('trainingDetail'),training);
  assert.equal(await page.locator('#origin').inputValue(),origin);
  assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  const dialog=page.locator('#routeResearchDialog'),output=dialog.locator('[data-training-chronology-output]');
  await page.waitForFunction(()=>['conditional-replayed','unresolved','no-direct-gates'].includes(document.querySelector('#routeResearchDialog [data-training-chronology-output]')?.dataset.logicalResearchStatus),null,{timeout:90000});
  const status=await output.getAttribute('data-logical-research-status');
  assert(['conditional-replayed','unresolved'].includes(status),'Basic firearms has actual direct requirements, not an empty gate');
  assert.equal(await output.locator('ol.dialog-list').count(),1);assert.equal(await output.locator('[data-canonical-chronology]').count(),1);
  const title=await dialog.locator('#routeResearchTitle').innerText();assert(title.includes('기본 총기 훈련'),title);
  const rendered=await dialog.locator('#routeResearchContent').textContent();assert(rendered.includes('게임 시작 → 훈련 직전 연구·재료 동시 확보')&&rendered.includes('실제 시술·소비'));
  if(status==='unresolved')assert(rendered.includes('미해결'));
  const chronology=await output.locator('ol.dialog-list > li').count();
  await dialog.getByText('원본 훈련 조건 및 효과',{exact:true}).click();
  assert.equal(await dialog.locator('details').filter({has:page.getByText('원본 훈련 조건 및 효과',{exact:true})}).count(),1);
  check('training redirect, chronological evidence and rule panel before close',{training,origin,title,status,chronology});
  await page.locator('#routeResearchClose').click({timeout:15000});await dialog.waitFor({state:'hidden',timeout:5000});
  assert.equal(await page.locator('#trainingTable,input[type=file]').count(),0);
  result.cases.training={training,origin,url:page.url(),title,status,chronology};
  check('actual training deep link survives both redirects and opens joint chronological rule evidence',result.cases.training);
 }finally{await page.close()}
 }
 if(part==='all'||part==='route'){
 const page=await newPage({width:1440,height:950});
 try{
  const id='origin-archive:direct:STR_SOLDIER_PEASANT:1a3b122f27b82bd2b4b8';
  await page.goto(new URL('soldiers/modern/?routeStatus=all&q='+encodeURIComponent(id)+'&origin=direct%3ASTR_SOLDIER_PEASANT',base).href,{waitUntil:'commit',timeout:90000});await ready(page);
  const row=page.locator('#originTable tbody tr[data-route-key="'+id+'"]');await row.waitFor({timeout:30000});assert.equal(await row.count(),1);
  const action=row.getByRole('button',{name:/시간순|이 경로 상세|원본 이력|기존 출생 원장/}).first();
  await action.click();const host=page.locator('#routeResearchContent [data-logical-research-status]');
  await host.waitFor({timeout:90000});const status=await host.getAttribute('data-logical-research-status');
  assert.equal(status,'conditional-replayed');assert.equal(await host.locator('ol.dialog-list > li').count(),17);
  const text=await host.textContent();assert(text.includes('게임 미인증'));
  const state=await row.getAttribute('data-career-status');assert.notEqual(state,'complete');
  result.cases.route={id,status,actions:17,careerStatus:state};check('exact previously verified farmer route is reachable in current chronological dialog',result.cases.route);
  await page.locator('#routeResearchClose').click();
 }finally{await page.close()}
 }
 assert.deepEqual(result.uiErrors,[]);result.ok=true;log('CURRENT_COMPARISON_RESULT '+JSON.stringify(result));return result;
}
