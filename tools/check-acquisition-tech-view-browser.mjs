// Real Chrome/Edge QA for the game-style left-to-right acquisition viewer.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {chromium} from 'playwright-core';

const root=path.resolve('public');
const pageHtml=await fsp.readFile(path.join(root,'soldiers/modern/index.html'),'utf8');
const appSource=await fsp.readFile(path.join(root,'soldiers/modern/app.js'),'utf8');
const keys=[pageHtml.match(/src="app\.js\?v=([^"]+)"/)?.[1],
  pageHtml.match(/href="acquisition-tech-view\.css\?v=([^"]+)"/)?.[1],
  appSource.match(/acquisition-tech-view\.js\?v=([^']+)'/)?.[1]];
assert(keys.every(Boolean)&&new Set(keys).size===1,
  'Entry script, tech viewer JS and CSS must share a fresh cache key: '+JSON.stringify(keys));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8',
  '.gz':'application/gzip'};
const server=http.createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://localhost');
    const filename=path.resolve(root,'.'+decodeURIComponent(u.pathname),
      u.pathname.endsWith('/')?'index.html':'');
    if(!filename.startsWith(root+path.sep))throw Error('outside public');
    const bytes=await fsp.readFile(filename);
    res.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream',
      'Cache-Control':'no-store'});res.end(bytes);
  }catch{res.writeHead(404);res.end('missing');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const binary=[process.env.EDGE_PATH,process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome','/usr/bin/google-chrome-stable',
  '/usr/bin/chromium','/usr/bin/chromium-browser',
  '/opt/google/chrome/chrome',chromium.executablePath()]
  .find(x=>x&&fs.existsSync(x));
assert(binary,'Chromium/Edge browser executable missing');
let browser;
try{
  browser=await chromium.launch({headless:true,executablePath:binary,
    args:['--no-sandbox','--disable-dev-shm-usage']});
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  mobile.setDefaultTimeout(25000);
  const errors=[];
  mobile.on('pageerror',e=>errors.push(e.message));
  mobile.on('crash',()=>errors.push('Browser page crashed'));
  await mobile.goto(base+'/soldiers/modern/?profile=manufacture%3ASTR_THEBAN_ASSAULT_CLONE',
    {waitUntil:'domcontentloaded'});
  await mobile.locator('#originMaxima[data-validation="validated"]').waitFor({timeout:70000});
  const graph=mobile.locator('#originDetails .tech-viewer');
  await graph.waitFor();
  const scroll=graph.locator('.tech-viewport');
  assert.equal(await graph.locator('.tech-original').evaluate(el=>el.open),false);
  assert.equal(await graph.locator('.origin-readable-guide').count(),0,
    'Default screen must not reproduce nested card grids');
  assert.equal(await graph.locator('.tech-node[data-tech-stage="0"]').count(),1);
  const birthGoal=await graph.locator('.tech-node[data-tech-stage="0"]').innerText();
  assert(birthGoal.includes('돌격 클론')&&!birthGoal.includes('농부'),
    'The graph goal must name the selected birth source, not its intermediate recruit body');
  assert((await graph.locator('.tech-node[data-tech-stage="1"]').count())>=3);
  assert((await graph.locator('.tech-wires path').count())>=3);
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,
    'A horizontal tech map must never enlarge the document width');
  const select=async(stage,index)=>{
    const node=graph.locator('.tech-node[data-tech-stage="'+stage+'"][data-tech-index="'+index+'"]');
    await node.click();
    return node;
  };
  await select(1,1); // material requirement, not a different research
  assert((await graph.locator('.tech-node[data-tech-stage="2"]').count())>=1);
  await select(2,0); // indexed physical license
  await select(3,0); // OR: independent supply methods
  const choices=graph.locator('.tech-node[data-tech-stage="4"]');
  assert.equal(await choices.count(),3,'Three source-backed license supply routes');
  assert((await choices.nth(0).innerText()).includes('상점에서 구매'));
  assert((await choices.nth(1).innerText()).includes('시작 국가 보상')||
    (await choices.nth(1).innerText()).includes('이벤트'));
  await select(4,0); // store
  assert.equal(await graph.locator('.tech-route-step').count(),5,
    'The route strip must show every chosen stage through the present goal');
  const selected=graph.locator('.tech-selected');
  assert((await selected.innerText()).includes('상위 목표로 돌아가기'));
  assert((await selected.innerText()).includes('원본 상세 조건표 열기'));
  assert((await selected.innerText()).includes('지금 확인하는 조건'));
  assert(await graph.evaluate(el=>{
    const selected=el.querySelector('.tech-selected');
    const viewport=el.querySelector('.tech-viewport');
    return Boolean(selected.compareDocumentPosition(viewport)&Node.DOCUMENT_POSITION_FOLLOWING);
  }),'Full selected-node explanation must be readable above the horizontal canvas');
  assert.equal(await choices.first().locator('small').evaluate(el=>
    getComputedStyle(el).webkitLineClamp),'2',
    'Dense cards show a compact description while the full text remains in selected detail');
  assert((await graph.locator('.tech-node-icon').count())>0,
    'Node types must include immediately recognizable icons');
  await selected.locator('.tech-node-source summary').click();
  assert((await selected.locator('.tech-node-source code').innerText()).includes('BUY:'),
    'Selected node must expose the actual source identifier');
  const store=graph.locator('.tech-node[data-tech-stage="5"]');
  assert((await store.allInnerTexts()).some(t=>t.includes('클레오파트라의 도전을 완료했다')),
    'Store must show its requiresBuy research as a real upstream node');
  assert((await store.allInnerTexts()).some(t=>t.includes('125,000')),
    'Real shop price and missing-stock caveat are still visible');
  assert((await graph.locator('.tech-wire--alternative').count())>0);
  assert((await graph.locator('.tech-wire--required').count())>0);
  const span=await scroll.evaluate(el=>({client:el.clientWidth,total:el.scrollWidth}));
  assert(span.total>span.client*2,'Several prerequisite stages must be pan-scrollable horizontally');
  await select(4,2); // mutually alternative diplomatic speech
  const scripts=graph.locator('.tech-node[data-tech-stage="5"]');
  assert.equal(await scripts.count(),4,'Four independent event scripts must stay separate');
  await select(5,2); // third script, propaganda AND revolutionary headquarters
  const direct=await graph.locator('.tech-node[data-tech-stage="6"]').allInnerTexts();
  assert(direct.some(t=>t.includes('선전물')),'Third script requires propaganda research');
  assert(direct.some(t=>t.includes('혁명 본부')),'Third script also requires the war barracks');
  assert(direct.some(t=>t.includes('23%')),'Script execution odds must not disappear');
  assert(!direct.some(t=>t.includes('아직 펼치지 않은 선행 조건')),
    'Traversal limits are not original game prerequisites');
  const anchors=await graph.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>
    requestAnimationFrame(()=>resolve([...el.querySelectorAll('.tech-column')].map(col=>{
      const active=col.querySelector('.tech-node[aria-pressed="true"]')||
        col.querySelector('.tech-node');
      const r=active.getBoundingClientRect();
      return {stage:col.dataset.techColumn,mid:r.top+r.height/2};
    }))))));
  const heights=anchors.map(x=>x.mid);
  assert(Math.max(...heights)-Math.min(...heights)<3,
    'Chosen nodes in dense branches must align on one horizontal trace: '+JSON.stringify(anchors));
  assert.equal(await graph.locator('.tech-route-step').count(),6);
  await graph.locator('[data-tech-jump="2"]').click();
  assert.equal(await graph.locator('.tech-column').count(),7,
    'Breadcrumb navigation must not discard already traced prerequisites');
  const focus=await graph.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>
    requestAnimationFrame(()=>{
      const vp=el.querySelector('.tech-viewport').getBoundingClientRect();
      const node=el.querySelector('.tech-node[data-tech-stage="2"][aria-pressed="true"]')
        .getBoundingClientRect();
      resolve({left:node.left,right:node.right,viewportLeft:vp.left,viewportRight:vp.right});
    }))));
  assert(focus.right>focus.viewportLeft&&focus.left<focus.viewportRight,
    'Breadcrumb must focus its chosen stage inside the viewport');
  await graph.locator('[data-tech-jump="5"]').click();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,
    'Deep branches and breadcrumb chips must never enlarge the mobile document');
  if(process.env.ATLAS_TECH_SCREENSHOT==='1'){
    await graph.screenshot({path:path.join(os.tmpdir(),'xpiratez-tech-mobile.png')});
  }
  const widths=await graph.evaluate(el=>({
    left:el.querySelector('[data-tech-stage="6"]').getBoundingClientRect().left,
    right:el.querySelector('[data-tech-stage="0"]').getBoundingClientRect().left
  }));
  assert(widths.left<widths.right,'Prerequisites are laid out left-to-right toward the goal');
  const beforeZoom=await graph.locator('.tech-column').first().evaluate(el=>el.getBoundingClientRect().width);
  await graph.locator('[data-tech-action="zoom-in"]').click();
  const afterZoom=await graph.locator('.tech-column').first().evaluate(el=>el.getBoundingClientRect().width);
  assert(afterZoom>beforeZoom,'Zoom-in must visibly enlarge nodes');
  await graph.locator('[data-tech-action="reset"]').click();
  assert.equal(await graph.locator('.tech-column').count(),2,'Reset restores the initial graph');
  await select(1,1);
  assert.equal(await graph.locator('.tech-column').count(),3);
  await graph.locator('[data-tech-action="back"]').click();
  assert.equal(await graph.locator('.tech-column').count(),2,
    'Selected node panel must navigate back to the parent goal');
  await graph.locator('[data-tech-action="source"]').click();
  assert.equal(await graph.locator('.tech-original').evaluate(el=>el.open),true,
    'Selected node can open source evidence directly');
  const proof=graph.locator('.tech-original');
  await proof.locator('.origin-readable-guide').waitFor();
  assert((await proof.locator('.guide-card[data-guide-category="material"]').count())>0,
    'Complete legacy AND/OR evidence remains accessible on request');
  await proof.locator(':scope > summary').click();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await mobile.setViewportSize({width:1280,height:900});
  const desktopSize=await graph.evaluate(el=>({actual:el.getBoundingClientRect().width,
    viewport:el.querySelector('.tech-viewport').clientWidth}));
  assert(desktopSize.actual>=900,'Desktop graph must use the available content width');
  const geometry=await graph.evaluate(el=>{
    const viewport=el.querySelector('.tech-viewport'),canvas=el.querySelector('.tech-canvas'),
      columns=el.querySelector('.tech-columns');
    const nodes=[...el.querySelectorAll('.tech-node')].map(n=>{
      const r=n.getBoundingClientRect();return {stage:n.dataset.techStage,x:r.x,y:r.y,width:r.width};
    });
    return {client:viewport.clientWidth,scrollWidth:viewport.scrollWidth,scrollLeft:viewport.scrollLeft,
      viewportX:viewport.getBoundingClientRect().x,
      canvasX:canvas.getBoundingClientRect().x,canvasWidth:canvas.getBoundingClientRect().width,
      columnsX:columns.getBoundingClientRect().x,columnsWidth:columns.getBoundingClientRect().width,nodes};
  });
  assert.equal(geometry.scrollLeft,0,
    'After zoom/reset and desktop resize, stale SVG width cannot push nodes offscreen');
  assert(geometry.nodes.length>=2&&geometry.nodes.every(n=>
    n.x+n.width>geometry.viewportX&&n.x<geometry.viewportX+geometry.client),
  'All current graph nodes must remain visible after narrowing/widening the viewport');
  assert.equal(geometry.scrollWidth,geometry.client,
    'The reset two-column graph must not retain scroll width from a much larger old graph');
  assert.equal(await graph.locator('.tech-legend').count(),1);
  await mobile.locator('#researchReference > summary').click();
  await mobile.locator('#researchSearch').fill('STR_OGRE_RECRUITMENT');
  const hit=mobile.locator('#researchMatches [data-research-node="STR_OGRE_RECRUITMENT"]');
  await hit.waitFor();
  await hit.click();
  const researchDialog=mobile.locator('#researchDialog');
  assert.equal(await researchDialog.evaluate(el=>el.open),true);
  await researchDialog.locator('[data-trace-research-root]').click();
  const traceDialog=mobile.locator('#acquisitionTraceDialog');
  assert.equal(await traceDialog.evaluate(el=>el.open),true,
    'Research details must launch the common horizontal tech viewer');
  assert.equal(await researchDialog.evaluate(el=>el.open),false,
    'Opening research trace must close the old modal instead of stacking dialogs');
  const chronology=traceDialog.locator('[data-logical-research-status="conditional-replayed"]');
  await chronology.waitFor({timeout:30000});
  assert((await chronology.innerText()).includes('STR_OGRE_RECRUITMENT'));
  assert((await chronology.innerText()).includes('무료 연구 지급'));
  assert.equal(await traceDialog.locator('.tech-node').count(),0,'The research dialog must show a replay, not the dependency graph');
  await traceDialog.locator('#acquisitionTraceClose').click();
  // A soldier required by another route must expose all of its independent
  // birth sources, not just the first eight or a merged prerequisite list.
  await mobile.evaluate(async()=>{
    const data=await (await fetch('/data/soldiers-modern-index.json')).json();
    const catalog=await (await fetch('/data/soldier-source-catalog.json')).json();
    const {mountAcquisitionTechViewer}=await import('/soldiers/modern/acquisition-tech-view.js');
    for(const [fixture,body] of [['bodySourceFixture','STR_SOLDIER_PEASANT'],
      ['eventBodyFixture','STR_SOLDIER_GNOME']]){
      const host=document.createElement('div');host.id=fixture;
      document.querySelector('#originDetails').append(host);
      mountAcquisitionTechViewer(host,{data,catalog,kind:'soldier-body',id:body,
        name:id=>catalog.names[id]||id});
    }
  });
  const body=mobile.locator('#bodySourceFixture .tech-viewer');
  await body.locator('.tech-node[data-tech-stage="1"]').click();
  assert.equal(await body.locator('.tech-node[data-tech-stage="2"]').count(),9,
    'All nine peasant birth sources must be reachable, including direct recruitment');
  const routes=await body.locator('.tech-node[data-tech-stage="2"]').allInnerTexts();
  assert.equal(routes.filter(x=>x.includes('직접 모집')).length,1);
  assert.equal(routes.filter(x=>x.includes('제조·모집')).length,8);
  await body.locator('.tech-node[data-tech-stage="2"][data-tech-index="8"]').click();
  const directGates=await body.locator('.tech-node[data-tech-stage="3"]').allInnerTexts();
  const directResearch=body.locator('.tech-node[data-tech-stage="3"][data-tech-kind="research"]');
  assert.equal(await directResearch.count(),1,
    'Direct peasant recruitment must retain its own research requirement');
  await directResearch.click();
  assert.equal(await body.locator('.tech-selected .tech-node-source code').textContent(),
    'STR_RECRUIT_PEASANTS');
  assert(directGates.some(x=>/5,?000/.test(x)),
    'Direct recruitment must retain its own cost');
  assert(!directGates.some(x=>x.includes('돌격 클론 면허')),
    'Independent origin sources must not inherit requirements from another birth');
  await body.locator('.tech-node[data-tech-stage="2"][data-tech-index="7"]').click();
  const cloneGates=await body.locator('.tech-node[data-tech-stage="3"]').allInnerTexts();
  const cloneItem=body.locator('.tech-node[data-tech-stage="3"][data-tech-kind="and"]').filter({hasText:'돌격 클론 면허'});
  const cloneResearch=body.locator('.tech-node[data-tech-stage="3"][data-tech-kind="research"]');
  assert(cloneGates.some(x=>x.includes('돌격 클론 면허'))||
    await cloneResearch.count()>0&&await cloneItem.count()>0,
    'Theban clone source must retain its distinct license requirement');
  assert(cloneGates.some(x=>/10,?000/.test(x)),
    'Theban clone recruitment cost must not be replaced by direct recruitment cost');
  const eventBody=mobile.locator('#eventBodyFixture .tech-viewer');
  await eventBody.locator('.tech-node[data-tech-stage="1"]').click();
  const eventSource=eventBody.locator('.tech-node[data-tech-stage="2"]').filter({hasText:'이벤트 출생'}).first();
  assert.equal(await eventSource.count(),1,'Gnome starting event birth must be selectable');
  await eventSource.click();
  const birthEvent=eventBody.locator('.tech-node[data-tech-stage="3"]').filter({hasText:'출생 이벤트'}).first();
  assert.equal(await birthEvent.count(),1,'Event source must retain birth-event script alternatives');
  await birthEvent.click();
  assert((await eventBody.locator('.tech-node[data-tech-stage="4"]').count())>0);
  await eventBody.locator('.tech-node[data-tech-stage="4"]').first().click();
  assert((await eventBody.locator('.tech-node[data-tech-stage="5"]').count())>0,
    'Source-specific event birth conditions must open in the same horizontal tech viewer');
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,
    'Deep body-source traces must not expand the mobile document');
  if(process.env.ATLAS_TECH_SCREENSHOT==='1'){
    await graph.screenshot({path:path.join(os.tmpdir(),'xpiratez-tech-desktop.png')});
    console.log('Tech-viewer preview saved in '+os.tmpdir());
  }
  assert.deepEqual(errors,[],'Browser JavaScript errors');
  console.log('PASS horizontal tech map: mobile 390px + desktop 1280px, 3 license methods, 4 scripts, source AND/OR wires, store gates, pan, zoom, reset, lazy original evidence');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
