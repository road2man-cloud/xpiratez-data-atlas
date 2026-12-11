import assert from 'node:assert/strict';
const arr=x=>Array.isArray(x)?x:typeof x==='string'&&x?[x]:[];
const ids=['STR_CAPTAIN_PUSSY','STR_ANIMATRON_MARAUDER','STR_NEKOMIMI','STR_2_GIRLS_1_PANTIES_GRAY','STR_VIP_015_QUEST_ADVICE','CIVILIAN_YOUNG_UBER','STR_ETHEREAL_LEADER'];
export async function checkResearchV2Relations(browser,{base,log=console.log}={}){
 const res=await fetch(new URL('data/research-v2-index.json',base));assert(res.ok);const data=await res.json();
 assert.equal(data.meta.sourceVersion,'v.o2');assert.equal(data.meta.schema,'xpiratez-v2-mod-research/v1');assert.equal(data.entries.length,4629);
 const rows=new Map(data.entries.map(r=>[r.id,r]));assert.equal(rows.size,data.entries.length);
 const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[],methods=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>methods.push(r.method()));
 const results=[];
 try{
  await page.goto(new URL('research-v2/?id='+ids[0],base).href,{waitUntil:'commit',timeout:90000});
  const root=page.locator('#researchV2Relations');
  for(const id of ids){
   if(id!==ids[0]){await page.locator('#search').fill(id);await page.locator('#rows tr[data-id="'+id+'"] button.item-name').click({timeout:30000});}
   await page.waitForFunction(id=>document.querySelector('#researchV2Relations')?.dataset.researchRelationsStatus==='loaded'&&document.querySelector('#researchV2Relations')?.dataset.researchId===id,id,{timeout:90000});
   const row=rows.get(id),r=row.fields,raw=await root.evaluate(n=>{
    const list=k=>[...n.querySelectorAll('[data-relation="'+k+'"] [data-research-node]')].map(x=>x.dataset.researchNode);
    return {source:Number(n.dataset.researchSourceCount),id:n.dataset.researchId,groups:Object.fromEntries(['requires','dependencies','incomingUnlocks','lookupIncoming','reenabledBy','requiredBy','conditionFor','unlocks','getOneFree','lookup','disabledBy','reenables'].map(k=>[k,list(k)])),free:[...n.querySelectorAll('[data-free-source]')].map(e=>({source:e.dataset.freeSource,guard:e.dataset.freeGuard||null,slots:Number(e.dataset.freeSlots)})),protected:[...n.querySelectorAll('[data-protected-guard]')].map(e=>({guard:e.dataset.protectedGuard,targets:[...e.querySelectorAll('[data-research-role="target"]')].map(x=>x.dataset.researchNode)})),excludes:[...n.querySelectorAll('[data-exclusion]')].map(e=>({id:e.dataset.exclusionTarget,direction:e.dataset.exclusion})),links:[...n.querySelectorAll('[data-research-node]')].map(a=>({id:a.dataset.researchNode,available:a.dataset.sourceAvailable==='true',href:a.tagName==='A'?a.href:null,text:a.textContent}))};
   });
   assert.equal(raw.source,4629);assert.equal(raw.id,id);
   const incoming=k=>data.entries.filter(x=>arr(x.fields[k]).includes(id)).map(x=>x.id);
   const expected={requires:arr(r.requires),dependencies:arr(r.dependencies),incomingUnlocks:incoming('unlocks'),lookupIncoming:incoming('lookup'),reenabledBy:incoming('reenables'),requiredBy:incoming('requires'),conditionFor:incoming('dependencies'),unlocks:arr(r.unlocks),getOneFree:arr(r.getOneFree),lookup:arr(r.lookup),disabledBy:incoming('disables'),reenables:arr(r.reenables)};
   assert.deepEqual(raw.groups,expected,id+' relation directions');
   const free=[];for(const x of data.entries){
    const count=arr(x.fields.getOneFree).filter(t=>t===id).length;if(count)free.push({source:x.id,guard:null,slots:count});
    for(const [guard,targets] of Object.entries(x.fields.getOneFreeProtected||{})){const slots=arr(targets).filter(t=>t===id).length;if(slots)free.push({source:x.id,guard,slots});}
   }
   assert.deepEqual(raw.free,free,id+' free weights and guards');
   assert.deepEqual(raw.protected,Object.entries(r.getOneFreeProtected||{}).map(([guard,targets])=>({guard,targets:arr(targets)})));
   assert.deepEqual(raw.excludes,arr(r.disables).map(t=>({id:t,direction:t===id?'self':!rows.has(t)?'unknown':arr(rows.get(t).fields.disables).includes(id)?'bidirectional':'oneway'})));
   for(const l of raw.links){assert.equal(l.available,rows.has(l.id));if(l.available){const u=new URL(l.href);assert(u.pathname.endsWith('/research-v2/'));assert.equal(u.searchParams.get('id'),l.id);}else{assert.equal(l.href,null);assert(l.text.includes('색인 외'));}}
   assert.equal(await root.locator('.research-extra').evaluate(e=>e.open),false);
   await root.locator('.research-extra > summary').click();assert.equal(await root.locator('.research-extra').evaluate(e=>e.open),true);
   const visible=await root.innerText();for(const label of ['좌측 · 이 연구의 조건','우측 · 이 연구의 영향','무조건 필요','조건 충족','직접 해금','필수로 요구됨','조건으로 사용됨','직접 해금함','무료 지급 후보','무료 지급 출처'])assert(visible.includes(label),id+' '+label);
   if(id==='STR_CAPTAIN_PUSSY'){assert(visible.includes('일방향 배제')&&visible.includes('양방향 배제'));assert.equal(raw.excludes.length,8);assert.deepEqual(raw.groups.dependencies,['STR_CAPTAIN_PERSONALITY_TEST']);assert.deepEqual(raw.groups.unlocks,['STR_CAPTAIN_PERSONALITY_TEST_DONE','STR_NONPROFIT_LAB_PREQ']);}
   if(id==='STR_ANIMATRON_MARAUDER')assert.equal(raw.groups.getOneFree.filter(x=>x==='STR_NEKOMIMI').length,2);
   if(id==='STR_NEKOMIMI')assert(raw.free.some(x=>x.source==='STR_ANIMATRON_MARAUDER'&&x.guard===null&&x.slots===2));
   if(id==='STR_VIP_015_QUEST_ADVICE')assert(raw.free.some(x=>x.source==='STR_2_GIRLS_1_PANTIES_GRAY'&&x.guard==='STR_MISSION_WITCH_QUESTS'&&x.slots===1));
   if(id==='CIVILIAN_YOUNG_UBER'){assert(raw.links.some(x=>x.id==='STR_ALIEN_TERROR'&&!x.available));assert.deepEqual(raw.groups.lookup,['STR_YOUNG_UBER_RECRUITMENT']);}
   if(id==='STR_ETHEREAL_LEADER')assert.deepEqual(raw.groups.unlocks,[],'Never merge engine fallback unlocks into mod-only fields');
   results.push({id,links:raw.links.length,missing:raw.links.filter(x=>!x.available).length,freeSlots:raw.free.reduce((n,x)=>n+x.slots,0),outgoingSlots:raw.groups.getOneFree.length,protected:raw.protected.length,excludes:raw.excludes});
  }
  await page.setViewportSize({width:390,height:844});
  const mobile=await root.evaluate(e=>({viewport:innerWidth,page:document.documentElement.scrollWidth,columns:e.querySelector('.research-relation-columns').getBoundingClientRect().width,panel:e.clientWidth,grid:getComputedStyle(e.querySelector('.research-relation-columns')).gridTemplateColumns}));
  assert(mobile.page<=mobile.viewport+1&&mobile.columns<=mobile.panel+1&&mobile.grid.split(' ').length===1,JSON.stringify(mobile));
  const target=root.locator('[data-relation="dependencies"] a[data-research-node="STR_ETHEREAL_NOVICE"]').first();assert.equal(await target.count(),1);
  await target.click({timeout:30000,noWaitAfter:true});await page.waitForURL(u=>u.searchParams.get('id')==='STR_ETHEREAL_NOVICE',{waitUntil:'commit',timeout:90000});await page.waitForFunction(()=>document.querySelector('#researchV2Relations')?.dataset.researchId==='STR_ETHEREAL_NOVICE'&&document.querySelector('#researchV2Relations')?.dataset.researchRelationsStatus==='loaded',null,{timeout:90000});
  assert((await page.locator('#detail-meta').innerText()).includes('STR_ETHEREAL_NOVICE'));
  const negative=await page.evaluate(async()=>{const url=performance.getEntriesByType('resource').map(x=>x.name).find(x=>new URL(x).pathname.endsWith('/research-v2-relations.js'));const {mountResearchV2Relations}=await import(url);const host=document.createElement('section');const ok=mountResearchV2Relations(host,{id:'A',entries:[{id:'A',fields:{}}],meta:{sourceVersion:'v.o1.1.1',schema:'xpiratez-v2-mod-research/v1',count:1}});return {ok,status:host.dataset.researchRelationsStatus,links:host.querySelectorAll('a').length};});
  assert.deepEqual(negative,{ok:false,status:'rejected',links:0});assert.deepEqual(errors,[]);assert(methods.every(x=>x==='GET'));
  const out={ok:true,sourceCount:data.entries.length,cases:results,links:results.reduce((n,x)=>n+x.links,0),mobile,negative,navigation:'STR_ETHEREAL_NOVICE',errors};log('RESEARCH_V2_RELATIONS '+JSON.stringify(out));return out;
 }finally{await page.close();}
}
