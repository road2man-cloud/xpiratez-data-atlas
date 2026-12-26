import assert from 'node:assert/strict';
// UI projection of all origins is compared to a source audit in Node. The
// independent archive check is supplied rather than parsing 211MB in the page.
export async function checkEducationReference(browser,{base,source,log=console.log}={}){
 assert(source?.ok);const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push({url:r.url(),method:r.method()}));
 try{
  await page.goto(new URL('soldiers/modern/?routeStatus=birth&origin=direct%3ASTR_SOLDIER_PEASANT',base).href,{waitUntil:'commit',timeout:90000});
  await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});
  assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated');
  assert.equal(Number(await page.locator('#originMaxima').getAttribute('data-archive-candidate-count')),source.archived);
  const panel=page.locator('#educationReference'),select=panel.locator('#educationOrigin');
  assert.equal(await panel.getAttribute('data-education-reference-status'),'idle');assert.equal(await panel.evaluate(e=>e.open),false);
  assert.equal(requests.filter(r=>new URL(r.url).pathname.endsWith('/education-reference.js')).length,0);
  await panel.locator(':scope > summary').click();
  await page.waitForFunction(()=>['loaded','rejected'].includes(document.querySelector('#educationReference')?.dataset.educationReferenceStatus),null,{timeout:90000});
  assert.equal(await panel.getAttribute('data-education-reference-status'),'loaded',await panel.innerText());
  assert.equal(await select.inputValue(),'direct:STR_SOLDIER_PEASANT');
  const actual=await panel.evaluate(p=>{
   const sel=p.querySelector('#educationOrigin'),result={};
   function lockRows(e){return [...e.querySelectorAll('[data-education-lock]')].map(l=>({id:l.dataset.educationLock,causes:JSON.parse(l.dataset.causes),kind:l.dataset.lockKind}));}
   function future(e){return {body:e.dataset.bodyId,completed:JSON.parse(e.dataset.completed),direct:lockRows(e).filter(x=>x.kind==='direct').map(({kind,...x})=>x),indirect:lockRows(e).filter(x=>x.kind==='chain').map(({kind,...x})=>x)};}
   function routeLink(a){if(!a)return null;return {key:a.dataset.educationRoute,href:a.href,text:a.textContent};}
   for(const option of [...sel.options]){
    sel.value=option.value;sel.dispatchEvent(new Event('change',{bubbles:true}));
    const root=p.querySelector('[data-education-endgame="true"]'),select=root.querySelector('#educationCandidate');
    const choices=[...root.querySelectorAll('[data-education-option]')].map(c=>{
     const id=c.dataset.educationOption,available=c.dataset.available==='true';if(!available)return {id,available};
     const cap={raw:{},direct:{},permanent:{},combined:{}};
     for(const e of c.querySelectorAll('[data-education-stat]'))for(const k of Object.keys(cap))cap[k][e.dataset.educationStat]=Number(e.dataset[k]);
     return {id,available,count:Number(c.dataset.witnessCount),historyConflicts:JSON.parse(c.dataset.historyConflicts),completed:c.dataset.completed==='true',cap,gap:JSON.parse(c.querySelector('[data-education-requirement-gap]')?.dataset.educationRequirementGap||'[]'),requirements:JSON.parse(c.querySelector('[data-education-requirements]').dataset.educationRequirements),locks:lockRows(c),best:routeLink(c.querySelector('[data-education-route]'))};
    });
    const audit=root.querySelector('[data-future-audit]'),born=future(audit),keys=[...select.options].slice(1).map(x=>x.value);
    let representative=null;if(keys.length){select.value=keys[0];select.dispatchEvent(new Event('change',{bubbles:true}));representative={key:audit.dataset.routeKey,...future(audit),link:routeLink(audit.querySelector('[data-education-route]'))};}
    result[option.value]={origin:root.dataset.originId,body:root.dataset.bodyId,count:Number(root.querySelector('[data-education-witnessed]').dataset.educationWitnessed),choices,keys,born,representative};
   }
   sel.value='direct:STR_SOLDIER_PEASANT';sel.dispatchEvent(new Event('change',{bubbles:true}));return result;
  });
  assert.equal(Object.keys(actual).length,72);assert.deepEqual(Object.keys(actual).sort(),Object.keys(source.all).sort());
  let eligible=0,choices=0,statCells=0,witnessLinks=0,futurePaths=0;
  function link(l,key,origin,body){assert(l);assert.equal(l.key,key);const u=new URL(l.href);assert.equal(u.searchParams.get('q'),key);assert.equal(u.searchParams.get('origin'),origin);assert.equal(u.searchParams.get('body'),body);assert.notEqual(body,'STR_SOLDIER_CHORT');assert.equal(u.searchParams.get('careerClass'),'ordinary');assert.equal(u.searchParams.get('routeStatus'),'all');assert.equal(u.hash,'#originMaxima');}
  for(const [id,a] of Object.entries(actual)){
   const e=source.all[id];assert.equal(a.origin,id);assert.equal(a.body,e.body);assert.equal(a.count,e.count);assert.deepEqual(a.keys,e.keys);assert.deepEqual(a.born,e.born);assert.equal(a.choices.length,3);
   for(let i=0;i<3;i++){
    choices++;const {best,...rest}=a.choices[i],{best:want,...expected}=e.choices[i];assert.deepEqual(rest,expected,id+' '+expected.id);
    if(expected.available){eligible++;statCells+=48;}
    if(want){link(best,want.key,id,e.body);assert(best.text.includes(want.total.toLocaleString('ko-KR')));witnessLinks++;}
    else assert.equal(best??null,null);
   }
   if(e.representative){const {link:l,...r}=a.representative;assert.deepEqual(r,e.representative);link(l,r.key,id,r.body);futurePaths++;}
   else assert.equal(a.representative,null);
  }
  assert.equal(eligible,source.available);assert.equal(choices,216);
  const c=panel.locator('[data-education-option="STR_PERSON_OF_CULTURE_TRAINING"]'),m=panel.locator('[data-education-option="STR_MILITARY_DRILL_TRAINING"]'),s=panel.locator('[data-education-option="STR_SIMPLETON_TRAINING"]');
  assert((await c.locator('.education-effects').innerText()).includes('Psi 강도 +3'));
  assert((await m.locator('.education-effects').innerText()).includes('Psi 강도 -10'));
  assert((await s.locator('.education-effects').innerText()).includes('Psi 기술 -7'));assert((await m.innerText()).includes('불가능 판정 아님'));
  await c.locator('details > summary').click();assert((await c.innerText()).includes('여왕의 신부들'));
  await m.locator('details > summary').click();assert((await m.innerText()).includes('돌격 클론'));
  await panel.locator('[data-future-options] > summary').click();assert.equal(await panel.locator('[data-future-audit]').count(),1);
  await select.selectOption('manufacture:STR_JUNGLEFIGHTER_GIRL_RECRUITMENT');assert((await m.locator('[data-inherited-education-block]').innerText()).includes('나이트쉐이드 강화'));
  await page.setViewportSize({width:390,height:844});
  const mobile=await panel.evaluate(p=>({viewport:innerWidth,page:document.documentElement.scrollWidth,panel:p.clientWidth,cards:p.querySelector('.education-options').getBoundingClientRect().width}));
  assert(mobile.page<=mobile.viewport+1&&mobile.cards<=mobile.panel+1,JSON.stringify(mobile));
  assert.equal(await page.locator('#routeStatus').inputValue(),'birth');assert.equal(await page.locator('#origin').inputValue(),'direct:STR_SOLDIER_PEASANT');assert.equal(await page.locator('#originTable tbody tr[data-career-status="birth"]').count(),1);
  const negative=await page.evaluate(async()=>{const url=performance.getEntriesByType('resource').map(x=>x.name).find(x=>new URL(x).pathname.endsWith('/education-reference.js'));const {mountEducationReference}=await import(url),p=document.createElement('details'),host=document.createElement('div');host.dataset.educationReferenceContent='';p.append(host);const ok=mountEducationReference(p,{modern:{meta:{mod:{version:'v.o2'},source:{metadataSha256:'one'}}},registry:{sourceMetadataSha256:'two'},archive:{},catalog:{}});return {ok,status:p.dataset.educationReferenceStatus,cards:p.querySelectorAll('[data-education-option]').length,message:host.textContent};});
  assert.equal(negative.ok,false);assert.equal(negative.status,'rejected');assert.equal(negative.cards,0);assert(negative.message.includes('지문 불일치'));
  assert.deepEqual(errors,[]);assert(requests.every(r=>r.method==='GET'));assert.equal(requests.filter(r=>new URL(r.url).pathname.endsWith('/education-reference.js')).length,1);
  const result={ok:true,origins:72,choices,eligible,statCells,witnessLinks,futurePaths,ordinary:source.ordinary,archived:source.archived,mobile,negative,errors};log('EDUCATION_REFERENCE '+JSON.stringify(result));return result;
 }finally{await page.close();}
}
