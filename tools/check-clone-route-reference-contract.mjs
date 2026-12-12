import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const pid='manufacture:STR_THEBAN_ASSAULT_CLONE',chort='STR_SOLDIER_CHORT',key=c=>'origin-archive:'+pid+':'+c.id;
export async function checkCloneRouteReference(browser,{base,log=console.log}={}){
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.method()));
 try{
  const response=await fetch(new URL('data/soldier-origin-candidates.json',base));assert(response.ok);let report=await response.json();
  if(report.format==='xpz-origin-report-gzip-v2'){const raw=gunzipSync(Buffer.from(report.payload,'base64'));assert.equal(raw.length,report.byteLength);assert.equal(createHash('sha256').update(raw).digest('hex'),report.sha256);report=JSON.parse(raw.toString());}
  const rec=report.records.find(r=>r.profileId===pid);assert(rec);const normal=rec.candidates.filter(c=>c.finalSoldierType!==chort),excluded=rec.candidates.filter(c=>c.finalSoldierType===chort);
  assert.equal(rec.candidates.length,116);assert.equal(normal.length,90);assert.equal(excluded.length,26);
  for(const c of rec.candidates){assert.equal(c.resultHash,createHash('sha256').update(JSON.stringify({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices})).digest('hex'));assert.deepEqual(c.steps.filter(s=>s.type==='transform').map(s=>s.transform),c.transforms);}
  const max=Math.max(...normal.map(c=>c.transforms.length)),longest=normal.filter(c=>c.transforms.length===max);assert.equal(max,7);assert(longest.some(c=>c.transforms.includes('STR_DREAMLINK_TRAINING')));
  await page.goto(new URL('soldiers/modern/?routeStatus=birth',base).href,{waitUntil:'commit',timeout:90000});
  const ready=async()=>{await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');};await ready();
  const births=page.locator('#originTable tbody tr[data-career-status="birth"]');assert.equal(await births.count(),72);
  await page.locator('#origin').selectOption(pid);assert.equal(await births.count(),1);assert.equal(await births.getAttribute('data-origin-id'),pid);
  await page.locator('#origin').selectOption('');await page.locator('#search').fill(pid);assert.equal(await births.count(),1);assert.equal(await births.getAttribute('data-origin-id'),pid);await page.locator('#origin').selectOption(pid);await page.locator('#search').fill('');
  const panel=page.locator('#originScoreReference');assert.equal(await panel.evaluate(e=>e.open),false);await panel.locator(':scope > summary').click();await page.waitForFunction(()=>['loaded','rejected'].includes(document.querySelector('#originScoreReference')?.dataset.originScoreStatus),null,{timeout:90000});
  assert.equal(await panel.getAttribute('data-origin-score-status'),'loaded',await panel.innerText());await panel.locator('#originScoreOrigin').selectOption(pid);
  const expected=await page.evaluate(async rec=>{
   const entries=performance.getEntriesByType('resource').map(x=>x.name),url=n=>entries.find(x=>new URL(x).pathname.endsWith('/'+n));
   const {loadRuntime}=await import(url('db-runtime.js')),{DISPLAY_STATS,projectCandidateStats}=await import(url('score-12.js')),{projectCandidateGrowthLimit}=await import(url('score-growth-12.js'));
   const d=await loadRuntime('../../data/soldiers-modern-index.json'),profile=d.profiles.find(p=>p.id===rec.profileId);
   return {keys:DISPLAY_STATS,profile:profile.effectiveStats,rows:rec.candidates.map(c=>{const current=projectCandidateStats(rec,c,d),g=projectCandidateGrowthLimit(rec,c,d);return {id:c.id,body:c.finalSoldierType,depth:c.transforms.length,hash:c.resultHash,current:current.stats,currentTotal:current.total,cap:g.kind==='conditional-upper-envelope'?g.stats:null,capTotal:g.kind==='conditional-upper-envelope'?g.total:null};})};
  },rec);
  const ordinary=expected.rows.filter(r=>r.body!==chort),co=expected.rows.filter(r=>r.body===chort),maxGrowth=Math.max(...ordinary.filter(r=>r.cap).map(r=>r.capTotal)),maxCurrent=Math.max(...ordinary.map(r=>r.currentTotal)),chortMax=Math.max(...co.filter(r=>r.cap).map(r=>r.capTotal));
  const summary=panel.locator('[data-origin-score-origin]'),coverage=panel.locator('[data-archived-route-coverage]');
  assert.equal(await summary.getAttribute('data-origin-score-count'),String(normal.length));
  assert.equal(await coverage.getAttribute('data-archive-count'),'116');assert.equal(await coverage.getAttribute('data-chort-excluded'),'26');assert.equal(await coverage.getAttribute('data-chort-cap'),String(chortMax));assert.equal(await coverage.getAttribute('data-longest-depth'),'7');
  assert((await coverage.innerText()).includes('전역 최대')&&(await coverage.innerText()).includes('미인증'));
  const options=await panel.locator('#originScoreCandidate option').evaluateAll(xs=>xs.map(x=>x.value));assert.deepEqual(options,normal.map(key));
  const readBirth=async()=>{const nums=(await births.locator('td.num').allTextContents()).slice(0,13).map(x=>Number(x.replaceAll(',','').trim()));assert.equal(nums.length,13);assert.equal(nums[12],nums.slice(0,12).reduce((a,b)=>a+b,0));return nums[12]};
  assert.equal(await readBirth(),Object.values(expected.profile.min).reduce((a,b)=>a+b,0));
  const detail=panel.locator('[data-origin-score-detail]');assert.equal(Number(await panel.locator('[data-origin-score-metric="growth"]').getAttribute('data-total')),maxGrowth);assert.equal(Number(await panel.locator('[data-origin-score-metric="provisional"]').getAttribute('data-total')),maxCurrent);assert.notEqual(maxGrowth,chortMax);
  const selected=()=>detail.getAttribute('data-route-key');const grownKey=await selected(),grown=ordinary.find(r=>grownKey===key(r));assert(grown);assert.equal(grown.capTotal,maxGrowth);
  const tie=panel.locator('[data-archive-route-tie]');await tie.locator(':scope > summary').click();const eq=ordinary.filter(r=>r.capTotal===maxGrowth&&r.body===grown.body&&expected.keys.every(k=>r.cap?.[k]===grown.cap[k])),other=ordinary.filter(r=>r.capTotal===maxGrowth&&!eq.includes(r));assert.equal(eq.length,2);assert.equal(other.length,0);assert.equal(grown.depth,2);
  assert.equal(await tie.getAttribute('data-exact-peers'),String(eq.length));assert.equal(await tie.getAttribute('data-different-vector'),String(other.length));assert.equal(await tie.getAttribute('data-metric'),'growth');
  const peer=eq.find(r=>r.id!==grown.id),peerButton=tie.locator('[data-archive-peer="'+key(peer)+'"]');assert.equal(await peerButton.count(),1);await peerButton.click();assert.equal(await selected(),key(peer));assert.equal(await detail.getAttribute('data-source-hash'),peer.hash);
  const got=await detail.locator('tr[data-stat-key]').evaluateAll(xs=>Object.fromEntries(xs.map(x=>[x.dataset.statKey,Number(x.querySelector('[data-score-field="growth"]').dataset.value)])));assert.deepEqual(got,peer.cap);
  await panel.locator('[data-origin-score-pick="provisional"]').click();assert.equal(await tie.getAttribute('data-metric'),'provisional');const provisionalKey=await selected(),provisional=ordinary.find(r=>key(r)===provisionalKey);assert(provisional);assert.equal(provisional.currentTotal,maxCurrent);
  await coverage.locator('[data-pick-longest]').click();const longKey=await selected(),chosen=longest.find(c=>key(c)===longKey);assert(chosen);assert.equal(await detail.getAttribute('data-source-hash'),chosen.resultHash);assert((await detail.innerText()).includes('꿈연결 훈련'));
  const mobile=await panel.evaluate(e=>({viewport:innerWidth,page:document.documentElement.scrollWidth}));await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.setViewportSize({width:1440,height:950});
  const link=detail.locator('a[data-origin-score-route]');assert.equal(new URL(await link.getAttribute('href'),page.url()).searchParams.get('q'),longKey);await link.click({noWaitAfter:true,timeout:30000});await page.waitForURL(u=>u.searchParams.get('q')===longKey,{waitUntil:'commit',timeout:90000});await ready();const row=page.locator('#originTable tbody tr[data-route-key="'+longKey+'"]');assert.equal(await row.count(),1);assert.equal(await row.getAttribute('data-body-id'),chosen.finalSoldierType);assert.equal(await page.locator('#careerClass').inputValue(),'ordinary');
  const order=await row.locator('button[title^="STR_"]').evaluateAll(xs=>xs.map(x=>x.title));assert.deepEqual(order,chosen.transforms);
  assert.deepEqual(errors,[]);assert(requests.every(x=>x==='GET'));const result={ok:true,profile:pid,archives:116,ordinary:90,chort:26,chortMax,maxGrowth,maxCurrent,longest:max,longestKey:longKey,longestSteps:chosen.transforms,peers:eq.map(r=>({id:r.id,depth:r.depth})),differentVector:other.length,defaultKey:grownKey,actualNavigation:true,liveReplayCertified:false,mobile,errors};log('CLONE_ROUTE_REFERENCE '+JSON.stringify(result));return result;
 }finally{await page.close();}
}
