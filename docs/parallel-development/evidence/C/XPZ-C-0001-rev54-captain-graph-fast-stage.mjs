import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-captain-graph-fast-',old='8486db83bbb7c22699135b8a76fafc18ab4c03b9',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const entry='public/soldiers/modern/comparison-main.js',career='public/branch-soldier-atlas-career.js',html='public/soldiers/modern/index.html',captain='public/branch-soldier-results.js',captainHtml='public/captains/index.html',gate='tools/check-acquisition-tech-view-browser.mjs',wrapper='tools/check-soldier-modern-browser.mjs',token='xpz-c-whole-candidate-54-10-captain-graph1';
edit(career,s=>{
 s=rep(s,'function showAcquisitionGraph(r){','function showAcquisitionGraph(r,wholeBody=false){');
 s=rep(s," $('researchTitle').textContent=originName(r.origin)+' · 획득 테크뷰어';"," $('researchTitle').textContent=(wholeBody?name(profile?.soldierType):originName(r.origin))+' · '+(wholeBody?'전체 출생처 획득 테크뷰어':'획득 테크뷰어');");
 s=rep(s,"try{activeAcquisitionGraph=mountAcquisitionTechViewer(host,{data:modern,catalog,profile,name,rootLabel:originName(r.origin)});}","try{activeAcquisitionGraph=mountAcquisitionTechViewer(host,{data:modern,catalog,name,...(wholeBody?{kind:'soldier-body',id:profile.soldierType}:{profile,rootLabel:originName(r.origin)})});}");
 s=rep(s,"graph.onclick=()=>showAcquisitionGraph(r);div.append(graph);","graph.onclick=()=>showAcquisitionGraph(r);div.append(graph);\n   const allSources=el('button','출생 병종의 전체 획득 경로');allSources.type='button';allSources.dataset.acquisitionBodyButton=p.soldierType;allSources.onclick=()=>showAcquisitionGraph(r,true);div.append(allSources);");
 return s;
});
edit(entry,s=>rep(s,'branch-soldier-atlas-career.js?v=xpz-c-whole-candidate-54-10-direct-replay1','branch-soldier-atlas-career.js?v='+token));
edit(html,s=>rep(s,'comparison-main.js?v=xpz-c-whole-candidate-54-10-direct-replay1','comparison-main.js?v='+token));
edit(captain,s=>{
 // The captain is a registry reader, not a live replay engine.
 s=rep(s,'<p><a href="\'+esc(link("soldier",b,c.id))+\'">','<p><a href="\'+esc(new URL("./soldiers/modern/?"+new URLSearchParams({group:"routes",routeStatus:"all",careerClass:c.body==="STR_SOLDIER_CHORT"?"chort":"ordinary",branch:b.id,body:c.body})+"#originMaxima",import.meta.url).href)+\'">');
 s=rep(s,'u.searchParams.set("group","routes");u.searchParams.set("branch",b.id);\n   if(body)u.searchParams.set("body",body);','u.searchParams.set("group","routes");u.searchParams.set("branch",b.id);\n   u.searchParams.set("routeStatus","complete");u.searchParams.set("maxView","all");\n   const chosenBody=body||E("bsBranchBody")?.value;if(chosenBody)u.searchParams.set("body",chosenBody);\n   u.searchParams.set("careerClass",chosenBody==="STR_SOLDIER_CHORT"?"chort":chosenBody?"ordinary":"all");');
 s=rep(s,'if(E("bsCareerMetric")?.value==="cap")u.searchParams.set("metric","cap");','u.searchParams.set("metric",E("bsCareerMetric")?.value==="cap"?"cap":"current");');
 s=rep(s,'if(metric==="cap")u.searchParams.set("metric","cap");\n   return \'<a class="bs-career-value"','u.searchParams.set("metric",metric==="cap"?"cap":"current");\n   u.searchParams.set("careerClass",r.body==="STR_SOLDIER_CHORT"?"chort":"ordinary");if(r.key)u.searchParams.set("q",r.key);\n   return \'<a class="bs-career-value"');
 s=rep(s,'E("bsCount").textContent=fmt(filtered.length)+"개 분기 · 완결 재생 근거 "+fmt(filtered.reduce((s,x)=>s+x.records.length,0))+"개 · "+(page+1)+"/"+pages;','const registered=filtered.reduce((s,x)=>s+x.records.length,0);\n   E("bsCount").textContent=fmt(filtered.length)+"개 분기 · 등록 완결 조합 "+fmt(registered)+"개 (현재 재생 별도) · "+(page+1)+"/"+pages;\n   E("bsCount").dataset.registeredComplete=String(registered);E("bsCount").dataset.branchCount=String(filtered.length);');
 s=rep(s,'(careerState.rows.length?"":" · — 완결 조합 없음")','(careerState.rows.length?" · 등록 수치는 현재 재생·실제 달성 인증이 아님":" · — 등록 완결 조합 없음 (육성 불가능 판정 아님)")');
 s=rep(s,'const u=new URL(link("soldier",b,m.combo,"CAP_TARGET",m.route));\n   if(m.source==="ORIGINEXT12"){u.searchParams.delete("route");u.searchParams.set("originExt",m.route);u.hash="originDetails";}\n   else if(["POPEXT12","POPRESEARCH12","POPRESEARCHCHAIN12","POPGROW12","POPCHCAREER12","POPRCAREER12","POPNEWPAIR12","POPNEWCAREER12"].includes(m.source)){u.searchParams.delete("route");u.searchParams.set("profile",m.originProfile);u.searchParams.set("populationRoute",m.route);u.hash="originDetails";}\n   return \'<a href="\'+esc(u.href)+\'" title="\'+esc(evidenceLabel(m.source))+\'">\'+fmt(v)+\'</a>\';','const combo=db.combos.find(c=>c.id===m.combo),body=combo?.body;\n   const u=new URL("./soldiers/modern/",import.meta.url);u.searchParams.set("group","routes");u.searchParams.set("routeStatus","all");u.searchParams.set("careerClass",body==="STR_SOLDIER_CHORT"?"chort":body?"ordinary":"all");u.searchParams.set("branch",b.id);if(body)u.searchParams.set("body",body);if(m.originProfile)u.searchParams.set("origin",m.originProfile);u.hash="originMaxima";\n   return \'<a href="\'+esc(u.href)+\'" title="\'+esc(evidenceLabel(m.source)+" · 해당 범위 탐색; 정확한 원장 재생 미확인")+\'">\'+fmt(v)+\'</a>\';');
 return s;
});
edit(captainHtml,s=>rep(s,'branch-soldier-results.js?v=xpz-c-whole-candidate-54-10-resource2','branch-soldier-results.js?v='+token));
edit(gate,s=>{
 const a=s.indexOf('const appSource='),b=s.indexOf('const mime=',a);assert(a>0&&b>a);
 s=s.slice(0,a)+`const appSource=await fsp.readFile(path.join(root,'soldiers/modern/comparison-main.js'),'utf8');
const careerSource=await fsp.readFile(path.join(root,'branch-soldier-atlas-career.js'),'utf8');
assert(pageHtml.includes('comparison-main.js?v=')&&pageHtml.includes('acquisition-tech-view.css?v=')&&appSource.includes('branch-soldier-atlas-career.js?v=')&&careerSource.includes('acquisition-tech-view.js?v='),'Current graph entry and stylesheet must have explicit cache keys');
`+s.slice(b);
 s=rep(s,"await mobile.goto(base+'/soldiers/modern/?profile=manufacture%3ASTR_THEBAN_ASSAULT_CLONE',","await mobile.goto(base+'/soldiers/modern/?routeStatus=birth&origin=manufacture%3ASTR_THEBAN_ASSAULT_CLONE',");
 s=rep(s,"  const graph=mobile.locator('#originDetails .tech-viewer');\n  await graph.waitFor();",`  await mobile.locator('#rowCount[data-route-status="loaded"]').waitFor({timeout:90000});
  const dialog=mobile.locator('#routeResearchDialog'),birth=mobile.locator('#originTable tbody tr[data-career-status="birth"]');
  const entry=birth.locator('details').filter({has:mobile.locator('[data-acquisition-graph-button]')});
  await entry.locator(':scope > summary').click();await entry.locator('[data-acquisition-graph-button]').click();
  const graph=dialog.locator('.tech-viewer[data-tech-viewer="manufacture:STR_THEBAN_ASSAULT_CLONE"]');
  await graph.waitFor();`);
 const d=s.indexOf("  await mobile.locator('#researchReference > summary').click();"),e=s.indexOf("  await body.locator('.tech-node[data-tech-stage=\"1\"]').click();",d);assert(d>0&&e>d);
 s=s.slice(0,d)+`  if(process.env.ATLAS_TECH_SCREENSHOT==='1')await graph.screenshot({path:path.join(os.tmpdir(),'xpiratez-tech-desktop.png')});
  await mobile.locator('#routeResearchClose').click();
  await mobile.goto(base+'/research-v2/?id=STR_OGRE_RECRUITMENT',{waitUntil:'domcontentloaded'});
  await mobile.locator('#detail:not([hidden])').waitFor({timeout:90000});
  const chronology=mobile.locator('#detail-links [aria-label="공통 시간순 연구경로"] [data-logical-research-status="conditional-replayed"]');
  await chronology.waitFor({timeout:90000});
  assert((await chronology.textContent()).includes('STR_OGRE_RECRUITMENT'));assert((await chronology.textContent()).includes('무료 연구 지급'));assert.equal(await chronology.locator('.tech-node').count(),0);
  // Open actual body source controls in the current birth table, not injected DOM fixtures.
  const openBody=async id=>{
    await mobile.goto(base+'/soldiers/modern/?'+new URLSearchParams({routeStatus:'birth',body:id}),{waitUntil:'domcontentloaded'});
    await mobile.locator('#rowCount[data-route-status="loaded"]').waitFor({timeout:90000});
    const row=mobile.locator('#originTable tbody tr[data-career-status="birth"]').first();
    const details=row.locator('details').filter({has:mobile.locator('[data-acquisition-body-button="'+id+'"]')});
    await details.locator(':scope > summary').click();await details.locator('[data-acquisition-body-button="'+id+'"]').click();
    const g=dialog.locator('.tech-viewer[data-tech-viewer="soldier-body:'+id+'"]');await g.waitFor();return g;
  };
  await mobile.setViewportSize({width:390,height:844});const body=await openBody('STR_SOLDIER_PEASANT');
`+s.slice(e);
 s=rep(s,"  const eventBody=mobile.locator('#eventBodyFixture .tech-viewer');","  await mobile.locator('#routeResearchClose').click();const eventBody=await openBody('STR_SOLDIER_GNOME');");
 s=rep(s,"  if(process.env.ATLAS_TECH_SCREENSHOT==='1'){\n    await graph.screenshot({path:path.join(os.tmpdir(),'xpiratez-tech-desktop.png')});\n    console.log('Tech-viewer preview saved in '+os.tmpdir());\n  }","  if(process.env.ATLAS_TECH_SCREENSHOT==='1')console.log('Tech-viewer previews saved in '+os.tmpdir());");
 return s;
});
edit(wrapper,s=>{
 s=rep(s,'assert.match(await page.locator(\'#bsCount\').innerText(),/완결 조합 0개/);','assert.equal(await page.locator(\'#bsCount\').getAttribute(\'data-registered-complete\'),\'0\');');
 s=rep(s," assert.equal(await page.locator('#bsTable tr[data-branch-id]:not([data-body-id=\"STR_SOLDIER_DAMSEL\"])').count(),0);",` assert.equal(await page.locator('#bsTable tr[data-branch-id]:not([data-body-id="STR_SOLDIER_DAMSEL"])').count(),0);
 const captainLinks=await page.locator('#bsTable a').evaluateAll(xs=>xs.map(a=>a.href).filter(h=>h.includes('/soldiers/modern/')));
 assert(captainLinks.length>=40);for(const href of captainLinks){const u=new URL(href);assert.equal(u.hash,'#originMaxima');assert.equal(u.searchParams.get('routeStatus'),'complete');assert.equal(u.searchParams.get('body'),'STR_SOLDIER_DAMSEL');assert.equal(u.searchParams.get('metric'),'current');}
`);
 return s;
});
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: connect captain registered career links and expose actual all-body acquisition graphs\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_CAPTAIN_GRAPH_FAST_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
