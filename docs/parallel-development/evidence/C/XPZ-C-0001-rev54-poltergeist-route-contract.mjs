import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const pid='manufacture:STR_POLTERGEIST_EMBODIMENT',key=c=>'origin-archive:'+pid+':'+c.id;
export async function checkPoltergeistRoute(browser,{base,log=console.log}={}){
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.method()));
 try{
  const response=await fetch(new URL('data/soldier-origin-candidates.json',base));assert(response.ok);let report=await response.json();
  if(report.format==='xpz-origin-report-gzip-v2'){const bytes=gunzipSync(Buffer.from(report.payload,'base64'));assert.equal(bytes.length,report.byteLength);assert.equal(createHash('sha256').update(bytes).digest('hex'),report.sha256);report=JSON.parse(bytes.toString());}
  const rec=report.records.find(r=>r.profileId===pid);assert.equal(rec.candidates.length,89);
  const rejected=rec.rejectedCandidates.find(c=>c.id==='304ec34d86e0d69ff116');assert.equal(rejected.total,453);assert.equal(rejected.campaignContext.kind,'inconsistent');assert(rejected.campaignContext.conflicts.some(x=>x.lowerSource.source==='STR_BLESSINGS'&&x.upperSource.source==='STR_ENJOYING_THE_DREAM'));
  for(const c of rec.candidates){assert.equal(c.resultHash,createHash('sha256').update(JSON.stringify({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices})).digest('hex'));assert.deepEqual(c.campaignContext.allowedDifficulties,[1]);assert(!c.steps.some(s=>s.event==='STR_ENJOYING_THE_DREAM'));}
  const ready=async()=>{await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');};
  await page.goto(new URL('soldiers/modern/?'+new URLSearchParams({routeStatus:'birth',origin:pid}),base).href,{waitUntil:'commit',timeout:90000});await ready();
  const row=page.locator('#originTable tbody tr[data-career-status="birth"]');assert.equal(await row.count(),1);assert.equal(await row.getAttribute('data-origin-id'),pid);
  const panel=page.locator('#originScoreReference'),detail=panel.locator('[data-origin-score-detail]'),tie=panel.locator('[data-archive-route-tie]'),picker=panel.locator('#originScoreCandidate');
  await panel.locator(':scope > summary').click();await page.waitForFunction(()=>['loaded','rejected'].includes(document.querySelector('#originScoreReference')?.dataset.originScoreStatus),null,{timeout:90000});assert.equal(await panel.getAttribute('data-origin-score-status'),'loaded',await panel.innerText());
  assert.deepEqual(await picker.locator('option').evaluateAll(xs=>xs.map(x=>x.value)),rec.candidates.map(key));assert.equal(await picker.locator('option[value="'+key(rejected)+'"]').count(),0);
  const selected=await detail.getAttribute('data-route-key'),chosen=rec.candidates.find(c=>key(c)===selected);assert(chosen);
  const expected=await page.evaluate(async rec=>{
   const resources=performance.getEntriesByType('resource').map(x=>x.name),url=n=>resources.find(x=>new URL(x).pathname.endsWith('/'+n));
   const {loadRuntime}=await import(url('db-runtime.js')),{DISPLAY_STATS,projectCandidateStats}=await import(url('score-12.js')),{projectCandidateGrowthLimit}=await import(url('score-growth-12.js'));
   const d=await loadRuntime('../../data/soldiers-modern-index.json');return {keys:DISPLAY_STATS,rows:rec.candidates.map(c=>{const v=projectCandidateStats(rec,c,d),g=projectCandidateGrowthLimit(rec,c,d);return {id:c.id,body:c.finalSoldierType,depth:c.transforms.length,current:v.stats,currentTotal:v.total,growth:g.kind==='conditional-upper-envelope'?g.stats:null,growthTotal:g.kind==='conditional-upper-envelope'?g.total:null};})};
  },rec);
  const g=expected.rows.find(r=>r.id===chosen.id);assert.equal(g.growthTotal,Math.max(...expected.rows.map(r=>r.growthTotal||0)));assert.equal(g.depth,3);assert.equal(g.growthTotal,Number(await detail.getAttribute('data-growth-total')));
  const peers=expected.rows.filter(r=>r.growthTotal===g.growthTotal&&r.body===g.body&&expected.keys.every(k=>r.growth?.[k]===g.growth[k]));
  assert(peers.length>=2);assert(peers.some(r=>r.depth>g.depth));assert.equal(await tie.getAttribute('data-exact-peers'),String(peers.length));await tie.locator(':scope > summary').click();
  assert((await tie.innerText()).includes('성장에 필요한 시간')&&(await tie.innerText()).includes('연구·재료'));
  const compare=await tie.locator('[data-archive-peer]').evaluateAll(xs=>xs.map(x=>({id:x.dataset.archivePeer,current:Number(x.dataset.provisionalTotal),growth:Number(x.dataset.growthTotal),depth:Number(x.dataset.depth)})));
  assert.deepEqual(compare,peers.filter(r=>r.id!==g.id).map(r=>({id:key(r),current:r.currentTotal,growth:r.growthTotal,depth:r.depth})));
  const audit=detail.locator('[data-archive-campaign]');const verifyCampaign=async c=>{
   assert.equal(await audit.getAttribute('data-allowed-difficulties'),'1');assert.equal(await audit.getAttribute('data-source-hash'),c.resultHash);assert.equal(await audit.getAttribute('data-free-assumptions'),String(c.steps.filter(s=>s.type==='freeResearch'&&s.assumeOutcome===true).length));assert.equal(await audit.getAttribute('data-context-kind'),'compatible');
   if(!await audit.evaluate(e=>e.open))await audit.locator(':scope > summary').click();
   const entries=await audit.locator('[data-campaign-step]').evaluateAll(xs=>xs.map(x=>({at:Number(x.dataset.campaignStep)-1,source:x.dataset.source,script:x.dataset.script,minDifficulty:Number(x.dataset.minDifficulty),maxDifficulty:Number(x.dataset.maxDifficulty)})));
   assert.deepEqual(entries,c.campaignContext.evidence.map(x=>({at:x.at,source:x.source,script:x.script||'',minDifficulty:x.minDifficulty,maxDifficulty:x.maxDifficulty})));assert(entries.some(x=>x.source==='STR_BLESSINGS'&&x.minDifficulty===1));assert(!entries.some(x=>x.source==='STR_ENJOYING_THE_DREAM'));assert((await audit.innerText()).includes('무료 지급 추첨 결과를 가정'));
  };
  await verifyCampaign(chosen);
  const longer=peers.find(r=>r.depth>g.depth);await tie.locator('[data-archive-peer="'+key(longer)+'"]').click();assert.equal(await detail.getAttribute('data-route-key'),key(longer));await verifyCampaign(rec.candidates.find(c=>c.id===longer.id));
  await panel.locator('[data-origin-score-pick="growth"]').click();assert.equal(await detail.getAttribute('data-route-key'),selected);
  const vector=await detail.locator('tr[data-stat-key]').evaluateAll(xs=>Object.fromEntries(xs.map(x=>[x.dataset.statKey,Number(x.querySelector('[data-score-field="growth"]').dataset.value)])));assert.deepEqual(vector,g.growth);
  const provisionalBest=expected.rows.reduce((a,b)=>a.currentTotal>=b.currentTotal?a:b);
  assert.equal(Number(await panel.locator('[data-origin-score-metric="provisional"]').getAttribute('data-total')),provisionalBest.currentTotal);assert(provisionalBest.currentTotal>rec.candidates.find(c=>c.id===rec.bestCandidateId).total);assert(provisionalBest.current.mana>0);
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.setViewportSize({width:1440,height:950});
  const routeLink=detail.locator('[data-origin-score-route]');await routeLink.click({timeout:30000,noWaitAfter:true});await page.waitForURL(u=>u.searchParams.get('q')===selected,{waitUntil:'commit',timeout:90000});await ready();
  const actual=page.locator('#originTable tbody tr[data-route-key="'+selected+'"]');assert.equal(await actual.count(),1);assert.equal(await page.locator('#careerClass').inputValue(),'ordinary');
  await actual.getByRole('button',{name:/이 경로 상세|시간순 재생 및 확인|중단 지점 및 재생된 경로/}).first().click({timeout:30000});
  const live=page.locator('#routeResearchContent section[data-logical-research-status]');await live.waitFor({timeout:90000});const liveStatus=await live.getAttribute('data-logical-research-status'),actions=await live.locator('ol.dialog-list > li').count();assert(['conditional-replayed','unresolved'].includes(liveStatus));assert(actions>0);if(liveStatus==='unresolved')assert((await live.textContent()).includes('미해결'));else assert((await live.textContent()).includes('미인증'));
  const message=(await live.locator(':scope > p').allTextContents()).filter(s=>s.startsWith('미해결:')||s.startsWith('선행 연구 보충 재생 실패:')).slice(0,4);await page.locator('#routeResearchClose').click();
  assert.deepEqual(errors,[]);assert(requests.every(m=>m==='GET'));
  const result={ok:true,profile:pid,archive:89,rejected:rec.rejectedCandidates.length,excludedCounterexample:rejected.id,selected:chosen.id,depth:g.depth,growth:g.growthTotal,current:g.currentTotal,provisionalMax:provisionalBest.currentTotal,mana:provisionalBest.current.mana,peers:peers.map(r=>({id:r.id,depth:r.depth,current:r.currentTotal})),longer:longer.id,allowedDifficulties:[1],live:{status:liveStatus,actions,message},errors};log('POLTERGEIST_ROUTE '+JSON.stringify(result));return result;
 }finally{await page.close();}
}
