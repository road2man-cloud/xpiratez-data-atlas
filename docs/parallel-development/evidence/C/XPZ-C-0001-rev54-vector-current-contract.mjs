import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {encodeOriginReport,decodeOriginReport} from './origin-report-codec.mjs';
const pid='manufacture:STR_APOSTATE_OF_APOCALYPSE_RECRUITMENT',ids=['47b0a26c7f42deef8418','1df0ba6e7ca74b149511'];
const statKeys=['tu','stamina','health','bravery','reactions','firing','throwing','strength','psiStrength','psiSkill','melee','mana'];
const number=s=>Number(s.replaceAll(',','').trim());
export async function checkCurrentVectorPair(browser,{base,log=console.log}={}){
 const response=await fetch(new URL('data/soldier-origin-candidates.json',base));assert(response.ok);
 const original=decodeOriginReport(await response.json()),rec=original.records.find(r=>r.profileId===pid),cs=ids.map(id=>rec.candidates.find(c=>c.id===id));assert(cs.every(Boolean));
 const archive={...original,records:original.records.map(r=>({...r,candidates:r.profileId===pid?cs:[],rejectedCandidates:[]}))};
 const fixture=encodeOriginReport(archive),keys=ids.map(id=>'origin-archive:'+pid+':'+id);
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];let intercepted=0;
 page.on('pageerror',e=>errors.push(e.message));
 const result={profile:pid,fixture:{profiles:archive.records.length,candidates:cs.map(c=>({id:c.id,actions:c.steps.length,hash:c.resultHash,body:c.finalSoldierType,actionHash:createHash('sha256').update(JSON.stringify(c.steps)).digest('hex')}))},routes:[]};
 try{
 await page.route('**/soldier-origin-candidates.json*',async route=>{const res=await route.fetch();intercepted++;await route.fulfill({response:res,body:fixture,contentType:'application/json'});});
 await page.goto(new URL('soldiers/modern/?'+new URLSearchParams({routeStatus:'all',careerClass:'ordinary',origin:pid,q:keys[0]}),base).href,{waitUntil:'commit',timeout:90000});
 await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
 assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
 const row=key=>page.locator('#originTable tbody tr[data-route-key="'+key+'"]');
 const ready=async key=>{await page.waitForFunction(k=>{const tr=[...document.querySelectorAll('#originTable tbody tr[data-route-key]')].find(x=>x.dataset.routeKey===k);return tr?.querySelectorAll('td.num').length>=13},key,{timeout:90000});};
 const vector=async key=>{
  const r=row(key);assert.equal(await r.count(),1);
  const nums=(await r.locator('td.num').allTextContents()).slice(0,13).map(number);
  assert.equal(nums.length,13);assert(nums.every(Number.isSafeInteger));assert.equal(nums[12],nums.slice(0,12).reduce((s,v)=>s+v,0));
  assert.equal(await r.getAttribute('data-body-id'),'STR_SOLDIER_SLAVE');assert.equal(await r.getAttribute('data-career-status'),'conditional');
  assert((await r.innerText()).includes('종결 미인증'));
  return {stats:Object.fromEntries(statKeys.map((k,i)=>[k,nums[i]])),total:nums[12],body:await r.getAttribute('data-body-id'),material:await r.locator('td').nth(17).textContent()};
 };
 for(const [i,key] of keys.entries()){
  if(i)await page.locator('#search').fill(key);
  await row(key).waitFor({timeout:90000});
  if(await row(key).locator('td.num').count()<13){
   await row(key).getByRole('button',{name:/시간순 재생 및 확인|중단 지점 및 재생된 경로/}).click({timeout:30000});
  }else await row(key).getByRole('button',{name:'이 경로 상세',exact:true}).click({timeout:30000});
  const dialog=page.locator('#routeResearchDialog'),host=dialog.locator('section[data-logical-research-status]');
  await host.waitFor({timeout:90000});
  const status=await host.getAttribute('data-logical-research-status'),actions=await host.locator('ol.dialog-list > li').count();
  assert.equal(status,'conditional-replayed',await host.innerText());assert(actions>=cs[i].steps.length);
  await page.locator('#routeResearchClose').click({timeout:30000});await dialog.waitFor({state:'hidden',timeout:15000});
  await ready(key);await page.locator('#metric').selectOption('cap');const cap=await vector(key);
  await page.locator('#metric').selectOption('current');const current=await vector(key);
  await page.locator('#metric').selectOption('cap');
  assert.equal(cap.material,'재료 재집계 필요');assert.equal(current.material,'재료 재집계 필요');
  await row(key).locator('input[type=checkbox]').check();
  const entry={key,status,actions,cap,current};result.routes.push(entry);log('CURRENT_VECTOR '+JSON.stringify(entry));
 }
 // Filter only selected actual rows before clearing the exact search.
 await page.locator('#selectedOnly').check();await page.locator('#search').fill('');
 await page.waitForFunction(ks=>{const rows=[...document.querySelectorAll('#originTable tbody tr[data-route-key]')];return rows.length===2&&ks.every(k=>rows.some(r=>r.dataset.routeKey===k));},keys,{timeout:30000});
 const both=await Promise.all(keys.map(vector));assert.deepEqual(both,result.routes.map(r=>r.cap));
 assert.notDeepEqual(both[0].stats,both[1].stats,'historical distinct vectors must not be synthesized into one row');
 const dominates=(a,b)=>statKeys.every(k=>a[k]>=b[k]);
 result.liveEqualCapTotal=both[0].total===both[1].total;
 result.liveCapIncomparable=!dominates(both[0].stats,both[1].stats)&&!dominates(both[1].stats,both[0].stats);
 result.selected=await page.locator('#originTable tbody tr.selected').count();assert.equal(result.selected,2);
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 assert.equal(await page.locator('#originTable tbody tr[data-route-key]').count(),2);
 assert.equal(intercepted,1);assert.deepEqual(errors,[]);
 result.intercepted=intercepted;result.ok=true;log('CURRENT_VECTOR_PAIR '+JSON.stringify(result));return result;
 }finally{await page.close();}
}
