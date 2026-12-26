import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {encodeOriginReport,decodeOriginReport} from './origin-report-codec.mjs';
const pid='direct:STR_SOLDIER_PEASANT',cid='1a3b122f27b82bd2b4b8';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const resultHash=c=>sha({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices});
const cases=['full','stale-stat','rehash-stat','context','version'];
export async function checkSoldierSourceIntegrity(browser,{base,part='all',log=console.log}={}){
 assert(part==='all'||cases.includes(part));
 const res=await fetch(new URL('data/soldier-origin-candidates.json',base));assert(res.ok);
 const original=decodeOriginReport(await res.json());
 const rec=original.records.find(r=>r.profileId===pid),source=rec?.candidates.find(c=>c.id===cid);assert(source);
 assert.equal(source.resultHash,resultHash(source));
 const selected=part==='all'?cases:[part],results=[];
 for(const id of selected){
  const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];
  let intercepted=0,changed=null;
  page.on('pageerror',e=>errors.push(e.message));
  try{
   if(id!=='full'&&id!=='version'){
    const report={...original,records:original.records.map(r=>({...r,candidates:r.profileId===pid?[structuredClone(source)]:[],rejectedCandidates:[]}))};
    const c=report.records.find(r=>r.profileId===pid).candidates[0];
    const actionHash=sha(c.steps),oldHash=c.resultHash,oldHealth=c.stats.health;
    if(id==='context'){assert.equal(c.campaignContext.kind,'compatible');c.campaignContext.allowedDifficulties=[99];}
    else{c.stats.health+=999;if(id==='rehash-stat'){c.total+=999;c.resultHash=resultHash(c);assert.notEqual(c.resultHash,oldHash);assert.equal(c.resultHash,resultHash(c));}}
    assert.equal(sha(c.steps),actionHash);
    const encoded=encodeOriginReport(report);
    assert.equal(decodeOriginReport(encoded).records.length,original.records.length);
    changed={candidate:cid,actionHash,oldHash,newHash:c.resultHash,healthBefore:oldHealth,healthAfter:c.stats.health,context:c.campaignContext.allowedDifficulties};
    await page.route('**/soldier-origin-candidates.json*',async route=>{const response=await route.fetch();intercepted++;await route.fulfill({response,body:encoded,contentType:'application/json'});});
   }
   if(id==='version')await page.route('**/soldier-source-catalog.json*',async route=>{const response=await route.fetch(),j=await response.json();j.sourceVersion='v.o1.1.1';intercepted++;await route.fulfill({response,json:j});});
   await page.goto(new URL('soldiers/modern/?routeStatus=birth&metric=birthMin',base).href,{waitUntil:'commit',timeout:90000});
   await page.waitForFunction(()=>['validated','rejected','partial','error'].includes(document.querySelector('#originMaxima')?.dataset.validation),null,{timeout:90000});
   const validation=await page.locator('#originMaxima').getAttribute('data-validation'),message=await page.locator('#catalogStatus').textContent();
   if(id==='full'){
    assert.equal(validation,'validated',message);
    await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
    assert.equal(await page.locator('#originTable tbody tr[data-career-status="birth"]').count(),72);
    assert.equal(intercepted,0);
    const counts=await page.locator('#originMaxima').evaluate(e=>({candidates:Number(e.dataset.archiveCandidateCount),projected:Number(e.dataset.archiveStatVerified)}));
    assert(counts.candidates>0);assert.equal(counts.projected,counts.candidates);
    results.push({id,validation,counts,birthRows:72});
   }else{
    assert.equal(intercepted,1);assert.equal(validation,'rejected',message);
    assert.equal(await page.locator('#originTable tbody tr[data-route-key]').count(),0);
    assert.equal(await page.locator('[data-terminal-supply-plan],[data-pruning-proof]').count(),0);
    assert.equal(await page.locator('#routePruningEvidence').getAttribute('data-pruning-status'),'rejected');
    const reason={'stale-stat':'등록 후보 결과 지문 불일치','rehash-stat':'12종 능력치 원장 재구성 불일치','context':'캠페인 난이도 공동 조건의 감사 근거 불일치','version':'획득 원본 버전 또는 지문 불일치'}[id];
    assert(message.includes('표시 중단')&&message.includes(reason),message);
    results.push({id,validation,message,intercepted,changed});
   }
   assert.deepEqual(errors,[]);log('SOURCE_INTEGRITY '+JSON.stringify(results.at(-1)));
  }finally{await page.close();}
 }
 return results;
}
