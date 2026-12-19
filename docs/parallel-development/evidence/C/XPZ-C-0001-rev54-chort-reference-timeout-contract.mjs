import assert from 'node:assert/strict';
// Lightweight snapshot UI, independently checked against the canonical source
// rules and signed archived origin paths. Archived caps are not current replay.
export async function checkChortReference(browser,{base,log=console.log}={}){
 const errors=[],requests=[],page=await browser.newPage({viewport:{width:390,height:844}});
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push({url:r.url(),method:r.method()}));
 try{
  const target=new URL('soldiers/modern/chort-readiness.html',base).href;
  await page.goto(target,{waitUntil:'commit',timeout:90000});
  await page.waitForFunction(()=>['validated','failed'].includes(document.documentElement.dataset.chortAudit),null,{timeout:90000});
  assert.equal(await page.locator('html').getAttribute('data-chort-audit'),'validated',await page.locator('#summary').innerText());
  const source=await page.evaluate(async()=>{
   const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path+' HTTP '+r.status);return r.json()};
   const [modern,snapshot,packed]=await Promise.all([get('../../data/soldiers-modern-index.json'),get('../../data/soldier-chort-readiness.json'),get('../../data/soldier-origin-candidates.json')]);
   const {sharedTerminalSourceAudit,sharedTerminalCandidates}=await import('./shared-terminal-targets.js');
   const {projectCandidateGrowthLimit}=await import('./score-growth-12.js?v=xpz-c-whole-candidate-54-10');
   const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),check=(ok,label)=>{if(!ok)throw Error(label)};
   const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
   let report=packed;
   if(packed.format==='xpz-origin-report-gzip-v2'){
    const zipped=Uint8Array.from(atob(packed.payload),s=>s.charCodeAt(0));
    const bytes=await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    check(bytes.byteLength===packed.byteLength&&await hash(bytes)===packed.sha256,'Origin archive byte hash mismatch');report=JSON.parse(new TextDecoder().decode(bytes));
   }
   check(report.sourceVersion==='v.o2'&&modern.meta.mod.version==='v.o2'&&snapshot.sourceHash===report.sourceHash&&equal(snapshot.sourceRules,modern.meta.source.rules)&&equal(report.sourceHashes,modern.meta.source.rules),'Source identity mismatch');
   const audit=sharedTerminalSourceAudit(modern),rule=audit.rule,t=snapshot.transformation;
   check(snapshot.transformationId===audit.transformId&&snapshot.finalSoldierType===audit.bodyId&&audit.bodyId==='STR_SOLDIER_CHORT','Terminal identity mismatch');
   check(t.psiThreshold===audit.threshold&&t.minRank===rule.minRank&&t.resetPreviousTraining===(rule.reset===true)&&equal(t.requiredResearch.map(x=>x.id),rule.requires||[])&&equal(t.baseFunctions,rule.requiresBaseFunc||[])&&equal(t.requiredItems.map(x=>[x.id,x.quantity]),Object.entries(rule.requiredItems||{}))&&equal(t.forbiddenTraining.map(x=>x.id),rule.forbiddenPreviousTransformations||[])&&t.transformationCost===(rule.cost??null)&&t.transformationTimeRaw===(rule.time??null),'Terminal rule mismatch');
   check(audit.origins.length===snapshot.sources.length&&audit.types.length===16,'Eligibility population mismatch');
   const records=new Map(report.records.map(r=>[r.profileId,r])),profiles=new Map(modern.profiles.map(p=>[p.id,p])),snaps=new Map(snapshot.sources.map(s=>[s.id,s])),rows=[],proofs=[];
   for(const o of audit.origins){
    const p=profiles.get(o.id),s=snaps.get(o.id),r=records.get(o.id);check(!!(p&&s&&r),'Missing origin '+o.id);
    check(s.startBody===o.soldierType&&s.psiMin===o.psiMin&&s.psiMax===o.psiMax&&s.initialPsiStatus===o.initialPsiStatus&&s.startingRank===(p.rank??0)&&s.acquisitionCost===(p.cost??null)&&s.acquisitionTimeRaw===(p.time??null)&&s.salary===(p.salary??null)&&equal(s.acquisitionResearch.map(x=>x.id),p.requires||[])&&equal(s.acquisitionRequiredItems.map(x=>[x.id,x.quantity]),Object.entries(p.acquisitionRequiredItems||{}))&&equal(s.acquisitionBaseFunctions,p.requiresBaseFunc||[]),'Origin source mismatch '+o.id);
    const candidates=sharedTerminalCandidates(r,c=>c.campaignContext?.kind==='compatible');
    let best=null;
    for(const c of candidates){
     const digest=await hash(new TextEncoder().encode(JSON.stringify({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices})));
     check(digest===c.resultHash,'Candidate digest '+c.id);
     const projected=projectCandidateGrowthLimit(r,c,modern);
     check(projected.kind==='conditional-upper-envelope'&&projected.finalSoldierType==='STR_SOLDIER_CHORT','Candidate growth '+c.id);
     if(!best||projected.total>best.total)best={id:c.id,total:projected.total};
    }
    check(s.replayedChortCandidates===candidates.length&&s.bestCandidateId===(best?.id??null)&&s.bestConditionalGrowth===(best?.total??null),'Archived witness mismatch '+o.id);
    rows.push({id:o.id,body:o.soldierType,min:o.psiMin,max:o.psiMax,status:o.initialPsiStatus,count:candidates.length});
    if(best)proofs.push({origin:o.id,count:candidates.length,total:best.total,key:'origin-archive:'+o.id+':'+best.id});
   }
   const archived=report.records.flatMap(r=>sharedTerminalCandidates(r,c=>c.campaignContext?.kind==='compatible'));
   check(archived.length===proofs.reduce((n,p)=>n+p.count,0),'Archive Chort witness outside eligibility list');
   return {sourceHash:report.sourceHash,metadata:modern.meta.source.metadataSha256,profiles:modern.profiles.length,types:audit.types.map(t=>t.id).sort(),rows,proofs,archived:archived.length,threshold:t.psiThreshold,minRank:t.minRank};
  });
  assert.equal(source.profiles,72);assert.equal(source.types.length,16);assert.equal(source.rows.length,42);assert.equal(source.proofs.length,3);assert.equal(source.archived,61);
  assert.deepEqual(await page.locator('#summary .metric strong').allTextContents(),['16종','42개','17개','25개']);
  assert.deepEqual((await page.locator('#permittedBodies [data-permitted-body]').evaluateAll(xs=>xs.map(x=>x.dataset.permittedBody))).sort(),source.types);
  const gate=await page.locator('#transformGate').innerText();assert(gate.includes('Psi 강도 40 이상')&&gate.includes('계급 1 이상')&&gate.includes('REDM')&&gate.includes('태양 무술 의식')&&gate.includes('이전 훈련 이력·보너스 초기화'));
  const read=()=>page.locator('#sources tr[data-profile]').evaluateAll(rs=>rs.map(r=>({id:r.dataset.profile,body:r.dataset.startBody,min:Number(r.dataset.psiMin),max:Number(r.dataset.psiMax),status:r.dataset.psiStatus,count:Number(r.dataset.witnessCount),href:r.querySelector('a[data-ordinary-origin]').href})));
  const actual=await read();assert.equal(actual.length,42);
  const byId=new Map(source.rows.map(r=>[r.id,r]));
  for(const {href,...r} of actual){assert.deepEqual(r,byId.get(r.id));const u=new URL(href);assert.equal(u.searchParams.get('origin'),r.id);assert.equal(u.searchParams.get('careerClass'),'ordinary');assert.equal(u.searchParams.get('routeStatus'),'combined');}
  const links=await page.locator('#witnessOrigins li').evaluateAll(rs=>rs.map(r=>({origin:r.dataset.witnessOrigin,count:Number(r.dataset.witnessCount),total:Number(r.dataset.bestGrowth),key:r.querySelector('a').dataset.chortWitness,href:r.querySelector('a').href})));
  assert.equal(links.length,3);assert((await page.locator('#witnessSummary').innerText()).includes('61건'));
  for(const {href,...p} of links){assert.deepEqual(p,source.proofs.find(x=>x.origin===p.origin));const u=new URL(href);assert.equal(u.searchParams.get('q'),p.key);assert.equal(u.searchParams.get('origin'),p.origin);assert.equal(u.searchParams.get('body'),'STR_SOLDIER_CHORT');assert.equal(u.searchParams.get('careerClass'),'chort');assert.equal(u.searchParams.get('routeStatus'),'all');assert.equal(u.hash,'#originMaxima');}
  const farmer=await page.locator('#comparison [data-profile="direct:STR_SOLDIER_PEASANT"]').innerText(),clone=await page.locator('#comparison [data-profile="manufacture:STR_THEBAN_ASSAULT_CLONE"]').innerText();
  assert(farmer.includes('5,000')&&farmer.includes('20~70')&&farmer.includes('완결 경로 미발견'));assert(clone.includes('10,000')&&clone.includes('50')&&clone.includes('2,131'));
  assert.equal(source.proofs.find(x=>x.origin==='manufacture:STR_THEBAN_ASSAULT_CLONE').total,2131);
  for(const [filter,option,count] of [['#psiFilter','meets',17],['#psiFilter','depends',25],['#psiFilter','all',42],['#proofFilter','found',3],['#proofFilter','unfound',39],['#proofFilter','all',42]]){
   await page.locator(filter).selectOption(option);assert.equal((await read()).length,count);
  }
  await page.locator('#filter').fill('direct:STR_SOLDIER_PEASANT');assert.equal((await read()).length,1);await page.locator('#filter').fill('');assert.equal((await read()).length,42);
  const mobile=await page.evaluate(()=>({viewport:innerWidth,page:document.documentElement.scrollWidth,table:document.querySelector('#sources').closest('table').scrollWidth,shell:document.querySelector('.table-wrap').clientWidth}));
  assert(mobile.page<=mobile.viewport+1&&mobile.table>mobile.shell,JSON.stringify(mobile));
  log('CHORT_SOURCE '+JSON.stringify({origins:source.rows.length,bodies:source.types.length,proofs:source.proofs,archive:source.archived,mobile}));
  // Reject a coherent-looking count mutation with unchanged declared summary.
  const negative=await browser.newPage({viewport:{width:390,height:844}});
  let tampered=0;
  try{
   await negative.route('**/soldier-chort-readiness.json*',async route=>{const res=await route.fetch(),d=await res.json();d.sources.find(s=>s.replayedChortCandidates>0).replayedChortCandidates++;tampered++;await route.fulfill({response:res,json:d});});
   await negative.goto(target,{waitUntil:'commit',timeout:90000});
   await negative.waitForFunction(()=>document.documentElement.dataset.chortAudit==='failed',null,{timeout:30000});
   assert.equal(await negative.locator('#sources tr[data-profile],#witnessOrigins a,#permittedBodies [data-permitted-body]').count(),0);
   assert((await negative.locator('#summary').innerText()).includes('검증 실패'));
  }finally{await negative.close();}
  assert.equal(tampered,1);
  const proof=links.find(p=>p.origin==='manufacture:STR_THEBAN_ASSAULT_CLONE');
  await page.locator('#witnessOrigins li[data-witness-origin="manufacture:STR_THEBAN_ASSAULT_CLONE"] a').click();
  await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  assert.equal(await page.locator('#careerClass').inputValue(),'chort');assert.equal(await page.locator('#body').inputValue(),'STR_SOLDIER_CHORT');assert.equal(await page.locator('#origin').inputValue(),proof.origin);
  const row=page.locator('#originTable tbody tr[data-route-key="'+proof.key+'"]');assert.equal(await row.count(),1);assert.equal(await page.locator('#originTable tbody tr[data-route-key]').count(),1);
  const navigation={key:proof.key,origin:proof.origin,body:'STR_SOLDIER_CHORT',url:page.url(),status:await row.getAttribute('data-career-status')||await row.getAttribute('data-chronology-status')};
  await page.locator('#careerClass').selectOption('ordinary');assert.equal(await row.count(),0,'Chort candidate must be excluded from ordinary scope');
  const returnLink=page.locator('[data-chort-readiness-link]');assert.equal(await returnLink.count(),1);assert.equal(await returnLink.evaluate(a=>a.href),target);
  await returnLink.click({timeout:90000});await page.waitForURL(target,{timeout:90000});await page.waitForFunction(()=>document.documentElement.dataset.chortAudit==='validated',null,{timeout:90000});
  navigation.returned=true;
  assert.deepEqual(errors,[]);assert(requests.every(r=>r.method==='GET'));
  const result={ok:true,origins:42,bodies:16,birthProfiles:72,initialPsi:[17,25],archive:source.archived,proofs:source.proofs,sourceHash:source.sourceHash,metadata:source.metadata,mobile,negative:{tampered,rejected:true},navigation,errors};log('CHORT_REFERENCE '+JSON.stringify(result));return result;
 }finally{await page.close();}
}
