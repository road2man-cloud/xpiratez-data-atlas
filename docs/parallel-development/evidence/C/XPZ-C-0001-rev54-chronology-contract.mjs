import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const digest=c=>sha({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices});
const pid='direct:STR_SOLDIER_PEASANT',cid='e48819ec35a600233111',key='origin-archive:'+pid+':'+cid;
export async function checkOriginChronology(browser,{base,decodeReport,encodeReport,part='all',log=console.log}={}){
 assert(['all','genuine','rehash'].includes(part));
 const res=await fetch(new URL('data/soldier-origin-candidates.json',base));assert(res.ok);
 const original=decodeReport(await res.json()),rec=original.records.find(r=>r.profileId===pid),source=rec?.candidates.find(c=>c.id===cid);
 assert(source&&source.startsWithNoResearch&&!source.certifiedMaximum);assert.equal(digest(source),source.resultHash);
 assert.equal(source.steps.length,119);assert.equal(source.finalSoldierType,'STR_SOLDIER_PEASANT');
 const branches=source.branchChoices;
 assert(branches.some(x=>x.excludes.some(e=>e.direction==='oneway'))&&branches.some(x=>x.excludes.some(e=>e.direction==='bidirectional')));
 assert(branches.some(x=>x.excludes.some(e=>e.closureTiming==='new-in-step')));
 const results=[];
 for(const which of part==='all'?['genuine','rehash']:[part]){
  const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];let intercepted=0;
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.method()));
  try{
   const witness=structuredClone(source);let mutation=null;
   if(which==='rehash'){
    const branch=witness.branchChoices.find(x=>x.excludes.some(e=>e.direction==='bidirectional'&&e.firstClosedAt!=null&&e.reopenedAt==null));
    assert(branch);const edge=branch.excludes.find(e=>e.direction==='bidirectional'&&e.firstClosedAt!=null&&e.reopenedAt==null);
    mutation={branch:branch.id,edge:edge.id,before:structuredClone(edge)};
    edge.direction='oneway';edge.reopenedAt=edge.firstClosedAt+1;mutation.after=structuredClone(edge);
    witness.resultHash=digest(witness);assert.notEqual(witness.resultHash,source.resultHash);assert.equal(sha(witness.steps),sha(source.steps));
   }
   const report={...original,records:original.records.map(r=>({...r,candidates:r.profileId===pid?[witness]:[],rejectedCandidates:[]}))};
   const encoded=encodeReport(report);assert.equal(decodeReport(encoded).records.length,original.records.length);
   await page.route('**/soldier-origin-candidates.json*',async route=>{const response=await route.fetch();intercepted++;await route.fulfill({response,body:encoded,contentType:'application/json'});});
   const ready=async()=>{await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');assert.equal(await page.locator('#originMaxima').getAttribute('data-archive-candidate-count'),'1')};
   const dialog=page.locator('#routeResearchDialog'),content=page.locator('#routeResearchContent');
   let birth=null,scoreLink=null;
   if(which==='genuine'){
    await page.goto(new URL('soldiers/modern/?'+new URLSearchParams({routeStatus:'birth',origin:pid}),base).href,{waitUntil:'commit',timeout:90000});await ready();
    const row=page.locator('#originTable tbody tr[data-career-status="birth"]');assert.equal(await row.count(),1);
    await row.getByRole('button',{name:'출생 조건 시간순 경로',exact:true}).click({timeout:30000});
    const output=content.locator('[data-birth-research-chronology] [data-logical-research-status]');
    await output.waitFor({timeout:90000});await page.waitForFunction(()=>['conditional-replayed','unresolved','no-direct-gates'].includes(document.querySelector('#routeResearchContent [data-birth-research-chronology] [data-logical-research-status]')?.dataset.logicalResearchStatus),null,{timeout:90000});
    const status=await output.getAttribute('data-logical-research-status');assert.notEqual(status,'no-direct-gates');
    const timeline=output.locator('ol.dialog-list');assert.equal(await timeline.count(),1);
    const birthActions=await timeline.locator(':scope > li').count();if(status==='conditional-replayed')assert((await output.textContent()).includes('STR_RECRUIT_PEASANTS'));else assert((await output.textContent()).includes('미해결'));
    birth={status,actions:birthActions};await page.locator('#routeResearchClose').click();
    const panel=page.locator('#originScoreReference');await panel.locator(':scope > summary').click();
    await page.waitForFunction(()=>['loaded','rejected'].includes(document.querySelector('#originScoreReference')?.dataset.originScoreStatus),null,{timeout:90000});
    assert.equal(await panel.getAttribute('data-origin-score-status'),'loaded',await panel.innerText());
    const link=panel.locator('a[data-origin-score-route]');assert.equal(await link.getAttribute('data-origin-score-route'),key);
    scoreLink=await link.evaluate(a=>a.href);assert.equal(new URL(scoreLink).searchParams.get('q'),key);
    await link.click({timeout:30000,noWaitAfter:true});await page.waitForURL(u=>u.searchParams.get('q')===key,{waitUntil:'commit',timeout:90000});await ready();
   }else{
    await page.goto(new URL('soldiers/modern/?'+new URLSearchParams({routeStatus:'all',q:key,origin:pid,body:source.finalSoldierType,careerClass:'ordinary'}),base).href,{waitUntil:'commit',timeout:90000});await ready();
   }
   assert.equal(await page.locator('#origin').inputValue(),pid);assert.equal(await page.locator('#careerClass').inputValue(),'ordinary');
   const row=page.locator('#originTable tbody tr[data-route-key="'+key+'"]');
   assert.equal(await row.count(),1);assert.equal(await page.locator('#originTable tbody tr[data-route-key]').count(),1);
   await row.getByRole('button',{name:/이 경로 상세|시간순 재생 및 확인|중단 지점 및 재생된 경로/}).first().click({timeout:30000});
   const live=content.locator('section[data-logical-research-status]');await live.waitFor({timeout:90000});
   const status=await live.getAttribute('data-logical-research-status');assert(['conditional-replayed','unresolved'].includes(status));const timeline=live.locator('ol.dialog-list');assert.equal(await timeline.count(),1);
   const lines=await timeline.locator(':scope > li').allTextContents();
   if(status==='conditional-replayed')assert(lines.length>=source.steps.length);else assert((await live.textContent()).includes('미해결'));
   const liveResult={status,actions:lines.length,timelineHash:sha(lines)};
   const proof=content.locator('details[data-branch-proof-status]');assert.equal(await proof.count(),1);assert.equal(await proof.getAttribute('data-branch-proof-status'),'idle');assert.equal(await proof.locator('[data-branch-research-link]').count(),0);
   await proof.locator(':scope > summary').click();
   await page.waitForFunction(()=>['matched','rejected','unresolved'].includes(document.querySelector('#routeResearchContent details[data-branch-proof-status]')?.dataset.branchProofStatus),null,{timeout:90000});
   const proofStatus=await proof.getAttribute('data-branch-proof-status');let observed=[],links=0,researchDestination=null;
   if(which==='genuine'){
    assert.equal(proofStatus,'matched',await proof.innerText());assert((await proof.innerText()).includes('이 연구 단계에서 새로 폐쇄 확인'));
    observed=await proof.locator('[data-archived-branch]').evaluateAll(nodes=>nodes.map(n=>({id:n.dataset.archivedBranch,at:Number(n.dataset.branchStep)-1,excludes:[...n.querySelectorAll('[data-closed-research]')].map(e=>({id:e.dataset.closedResearch,direction:e.dataset.direction,actuallyClosed:e.dataset.actuallyClosed==='true',closedInStep:e.dataset.closedInStep==='true',closedBeforeStep:e.dataset.closedBeforeStep==='true',firstClosedAt:e.dataset.firstClosedAt===''?null:Number(e.dataset.firstClosedAt)-1,reopenedAt:e.dataset.reopenedAt===''?null:Number(e.dataset.reopenedAt)-1,closureTiming:e.dataset.closureTiming,closedAtEnd:e.dataset.closedAtEnd==='true',attribution:e.dataset.attribution}))})));
    assert.deepEqual(observed,branches);
    const destinations=await proof.locator('[data-branch-research-link]').evaluateAll(xs=>xs.map(a=>({id:a.dataset.branchResearchLink,url:a.href})));links=destinations.length;
    assert.equal(links,branches.length+branches.reduce((n,b)=>n+b.excludes.length,0));
    for(const a of destinations){const u=new URL(a.url);assert(u.pathname.endsWith('/research-v2/'));assert.equal(u.searchParams.get('id'),a.id)}
    const target=proof.locator('a[data-branch-research-link="STR_CAPTAIN_PUSSY"]').first();assert(await target.count());researchDestination=await target.evaluate(a=>a.href);
    // Actual link click; the research page's separate detailed relationship
    // and acquisition contract remains mandatory, not certified by navigation.
    await target.click({timeout:30000,noWaitAfter:true});await page.waitForURL(u=>u.pathname.endsWith('/research-v2/')&&u.searchParams.get('id')==='STR_CAPTAIN_PUSSY',{waitUntil:'commit',timeout:90000});
    await page.waitForSelector('#detail:not([hidden])',{timeout:90000});assert((await page.locator('#detail-meta').textContent()).includes('STR_CAPTAIN_PUSSY'));
   }else{
    assert.equal(proofStatus,'rejected',await proof.innerText());assert.equal(await proof.locator('[data-archived-branch],[data-branch-research-link]').count(),0);
    assert((await proof.innerText()).includes('표시 차단'));assert.equal(await live.getAttribute('data-logical-research-status'),status);assert.equal(sha(await timeline.locator(':scope > li').allTextContents()),liveResult.timelineHash);
   }
   assert.equal(intercepted,which==='genuine'?2:1);assert.deepEqual(errors,[]);assert(requests.every(m=>m==='GET'));
   const result={which,ok:true,key,sourceHash:original.sourceHash,actionHash:sha(source.steps),originalHash:source.resultHash,fixtureHash:witness.resultHash,mutation,birth,scoreLink,live:liveResult,proofStatus,branches:observed.length,edges:observed.reduce((n,x)=>n+x.excludes.length,0),links,researchDestination,intercepted,errors};results.push(result);log('ORIGIN_CHRONOLOGY '+JSON.stringify(result));
  }finally{await page.close()}
 }
 if(part==='all'){assert.equal(results[0].actionHash,results[1].actionHash);assert.deepEqual(results[0].live,results[1].live)}
 return {ok:true,part,profiles:original.records.length,results};
}
