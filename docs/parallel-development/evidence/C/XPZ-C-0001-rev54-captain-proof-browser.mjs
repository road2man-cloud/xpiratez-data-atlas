import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
const candidate='9a79925949952e69f786417b49abe43842498062',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',local='D:/xpiratez-data-atlas';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const tree=new Map(git(['ls-tree','-r','-z',candidate]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const cache=new Map(),pending=new Map(),asyncExec=promisify(execFile),requests=[],serverErrors=[],httpErrors=[],consoleErrors=[],messages=[],diagnostics=[];
const result={schema:'XPZ_C_REV54_CAPTAIN_PROOF_BROWSER_V1',candidate,main,gate:tree.get('tools/check-atlas-completion-browser.mjs'),ok:false,scopeOnly:false,productionPublished:false};
async function exact(p){const h=tree.get(p);assert(h,p);if(cache.has(h))return cache.get(h);if(pending.has(h))return pending.get(h);
 const task=(async()=>{let b;try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}for(const l of [true,false]){if(b)break;try{const x=git([...(l?['-C',local]:[]),'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){try{const {stdout}=await asyncExec('git',['cat-file','blob',h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'buffer',env:{...process.env,GIT_NO_LAZY_FETCH:'0'}});if(hash(stdout)===h)b=stdout}catch{}}
 if(!b){const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const j=JSON.parse(stdout);assert.equal(j.sha,h);assert.equal(j.encoding,'base64');b=Buffer.from(j.content,'base64');assert.equal(b.length,j.size)}
 assert.equal(hash(b),h,p);cache.set(h,b);return b;})();pending.set(h,task);try{return await task}finally{pending.delete(h)}
}
const codec=async p=>import('data:text/javascript;base64,'+(await exact(p)).toString('base64'));
const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':'application/octet-stream';
let server,synthetic;
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
const part=process.argv[2]||'full',pid='event:STR_START_COUNTRY_NIGERIA_EVENT',cid='65291e577f5ec6f51904',mid='OC12:251208d1d633d162ab2c2758',wid='ORIGINCAP12:a6f7998cb7d81fe5db4090a1',trueCaptain='STR_CAPTAIN_PUSSY',falseCaptain='STR_CAPTAIN_DUMBASS',closed='STR_CAPTAIN_JACKASS',registryPath='public/data/branch-soldier-results.json.gz';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
result.part=part;let override=null;
try{
 assert(['full','tampered','source-mismatch'].includes(part));
 result.module=tree.get('public/captain-origin-proof.js');assert.equal(result.module,'4e03f77cac3cbe503a1e87f2f1ca1c001d4f23e6');
 result.app=tree.get('public/all-origin-cap-frontier.js');assert.equal(result.app,'89f76246f75f0510fa471dec0ea1704dd13ab102');
 const db=JSON.parse(gunzipSync(await exact(registryPath))),o=db.originCap12,m=o.models[mid],rec=o.records[pid],ev=o.archiveEvidence[cid],cand=m.candidates.find(c=>c.id===cid);
 assert(m&&rec&&cand&&ev);assert.equal(cand.actionEnd,15);assert.equal(cand.scope,'full-route');assert.equal(m.profileId,pid);assert(m.witnessIds.includes(wid));
 assert(ev.branchChoices.some(b=>b.id===trueCaptain&&b.excludes.includes(closed)));assert(!ev.branchChoices.some(b=>b.id===falseCaptain));
 result.witness={pid,cid,mid,wid,scope:cand.scope,actions:cand.actionEnd,sourceModels:rec.modelIds.length,actionSHA256:ev.actionSHA256,archiveSHA256:o.archiveSHA256,sourceEvidenceCount:Object.keys(o.archiveEvidence).length,originalChoices:ev.branchChoices};
 if(part!=='full'){
  const ids=[...new Set([rec.sameBodyProfile,rec.lineageProfile,...Object.values(rec.bodyProfiles)].filter(Boolean))],profiles=Object.fromEntries(ids.map(id=>[id,db.profiles[id]])),wids=new Set([wid]);
  for(const p of Object.values(profiles))for(const id of [...Object.values(p.objectives||{}),...(p.best||[]),...(p.feeTotalFrontier||[])])if(id&&typeof id==='string')wids.add(id);
  const witnesses=Object.fromEntries([...wids].map(id=>[id,db.witnesses[id]]));assert(Object.values(witnesses).every(Boolean));
  const subset={schemaVersion:db.schemaVersion,sourceMetadataSha256:db.sourceMetadataSha256,globalEvidence:{},stats:db.stats,labels:db.labels,profiles,witnesses,originCap12:{schemaVersion:o.schemaVersion,sourceMetadataSha256:o.sourceMetadataSha256,archiveSHA256:o.archiveSHA256,archiveSourceHash:o.archiveSourceHash,baseCommit:o.baseCommit,generatedAt:o.generatedAt,summary:o.summary,records:{[pid]:rec},models:{[mid]:{...m,candidates:[cand],witnessIds:[wid]}},archiveEvidence:{[cid]:structuredClone(ev)}}};
  const changed=subset.originCap12.archiveEvidence[cid].branchChoices.find(x=>x.id===trueCaptain);
  if(part==='tampered'){changed.id=falseCaptain;changed.excludes=changed.excludes.filter(x=>x!==closed);assert.equal(subset.originCap12.archiveEvidence[cid].actionSHA256,ev.actionSHA256);}
  else subset.originCap12.archiveSHA256='0'.repeat(64);
  result.fixture={kind:'single real model/route and linked witness subset, exact production DOM module',witnesses:wids.size,choices:subset.originCap12.archiveEvidence[cid].branchChoices,archiveSHA256:subset.originCap12.archiveSHA256};
  override=gzipSync(Buffer.from(JSON.stringify(subset)));
 }
 server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
  let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
  let b,generated=false,fixture=false;
  if(part!=='full'&&p==='public/captains/proof-fixture.html'){b=Buffer.from('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../branch-soldier-results.css"><details open><summary>Captain proof fixture</summary><section data-all-origin-cap-frontier></section></details><script type="module" src="../all-origin-cap-frontier.js?v=xpz-c-whole-candidate-54-10"></script>');fixture=true;}
  else if(p===registryPath&&override){b=override;fixture=true;}
  else if(tree.has(p))b=await exact(p);
  else if(p==='public/data/soldier-source-catalog.json.gz'){synthetic??=gzipSync(await exact(p.slice(0,-3)),{level:9});b=synthetic;generated=true;}
  else{httpErrors.push({p,status:404});res.writeHead(404).end('missing');return}
  requests.push({p,query:u.search,blob:hash(b),generated,fixture});res.writeHead(200,{'content-type':mime(p),'cache-control':'no-store','content-length':b.length});res.end(b);
 }catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)});
 const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});
 result.browser=browser.version();
 const checkpoint=(name,obj)=>{result[name]=obj;fs.writeFileSync('XPZ-C-0001-rev54-captain-proof-'+part+'-checkpoint.json',JSON.stringify(result,null,2)+'\n');console.log(name+' '+JSON.stringify(obj));};
 try{
  const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});
  await page.goto(base+(part==='full'?'captains/':'captains/proof-fixture.html'),{waitUntil:'commit',timeout:90000});
  if(part==='full')await page.locator('#allOriginCapFrontier > summary').click({timeout:90000});
  const root=page.locator('[data-all-origin-cap-frontier]'),origin=root.locator('[data-oc-origin]'),captain=root.locator('[data-oc-captain]'),mode=root.locator('[data-oc-mode]'),proofMode=root.locator('[data-oc-proof-mode]'),proofStatus=root.locator('[data-oc-proof-status]'),proofButton=root.locator('[data-oc-verify-origin]'),detail=root.locator('[data-oc-detail]'),row=root.locator('[data-oc-row="'+wid+'"]');
  await origin.waitFor({timeout:90000});
  assert(await captain.isDisabled());assert(await proofMode.isDisabled());assert(await proofButton.isDisabled());assert.equal(await detail.locator('[data-oc-branch-choice]').count(),0);
  assert.equal(requests.filter(x=>x.p==='public/data/soldier-origin-candidates.json').length,0,'captain proof must be lazy');
  await origin.selectOption(pid);await mode.selectOption('all');await root.locator('[data-oc-body]').selectOption('STR_SOLDIER_SLAVE');
  const openRow=async()=>{for(let i=0;i<8;i++){if(await row.count()){await row.click();return;}const next=root.locator('[data-oc-next]');if(await next.isDisabled())break;await next.click();}throw Error('selected real witness missing: '+wid);};
  await openRow();
  const proof=detail.locator('details[data-oc-branch-proof][data-oc-proof-candidate="'+cid+'"]');
  assert.equal(await proof.getAttribute('data-oc-branch-proof'),'unverified');
  checkpoint('INITIAL',{origin:pid,disabled:await captain.isDisabled(),unverified:true,count:await root.locator('[data-oc-count]').innerText()});
  await proofButton.click();
  await page.waitForFunction(()=>['linked','rejected'].includes(document.querySelector('[data-oc-proof-status]')?.dataset.status),null,{timeout:90000});
  const status=await proofStatus.evaluate(e=>({...e.dataset,text:e.textContent}));checkpoint('SOURCE_STATUS',status);
  if(part==='source-mismatch'){
   assert.equal(status.status,'rejected');assert(status.text.includes('파일 지문 불일치'));assert(await captain.isDisabled());assert.equal(await detail.locator('[data-oc-branch-choice]').count(),0);assert(await root.locator('[data-oc-row]').count()>0);result.ok=true;
  }else{
   assert.equal(status.status,'linked',status.text);assert.equal(Number(status.linked),part==='full'?75:1,status.text);assert.equal(Number(status.corrected),part==='full'?0:1,status.text);assert.equal(Number(status.rejected),0,status.text);
   assert(!(await captain.isDisabled()));assert.equal(await captain.locator('option[value="'+trueCaptain+'"]').count(),1);
   if(part!=='full')assert.equal(await captain.locator('option[value="'+falseCaptain+'"]').count(),0);
   await captain.selectOption(trueCaptain);await openRow();
   assert.equal(await proof.getAttribute('data-oc-branch-proof'),'source');
   await proof.locator(':scope > summary').click();
   const capture=async()=>({status:await proof.getAttribute('data-oc-branch-proof'),text:await proof.innerText(),choices:await proof.locator('[data-oc-branch-choice]').evaluateAll(es=>es.map(e=>({id:e.dataset.ocBranchChoice,step:Number(e.dataset.ocBranchStep),closed:[...e.querySelectorAll('[data-oc-closed-research]')].map(x=>x.dataset.ocClosedResearch)})))});
   const linked=await capture();assert.deepEqual(linked.choices,ev.branchChoices.map(y=>({id:y.id,step:y.at+1,closed:y.excludes})));
   assert(linked.text.includes('독립 재생 미검증'));assert(linked.text.includes(part==='full'?'저장 요약과 원본 일치':'저장 요약 불일치 · 원본 기록으로 대체'));
   checkpoint('SOURCE_CHOICES',linked);
   await proof.locator('[data-oc-replay-proof="'+cid+'"]').click();
   await page.waitForFunction(()=>document.querySelector('[data-oc-proof-status]')?.dataset.replayed==='1'||['rejected','unresolved'].includes(document.querySelector('details[data-oc-branch-proof]')?.dataset.ocBranchProof),null,{timeout:90000});
   const checked=await capture();assert.equal(checked.status,'matched',checked.text);assert.deepEqual(checked.choices,linked.choices);assert(checked.text.includes('15행동'));
   checkpoint('INDEPENDENT_REPLAY',checked);
   await proofMode.selectOption('replay');assert.equal(await captain.inputValue(),trueCaptain);assert.equal(await root.locator('[data-oc-row]').count(),1);assert.equal(await row.count(),1);assert.equal(await captain.locator('option[value="'+falseCaptain+'"]').count(),0);
   checkpoint('VERIFIED_FILTER',{count:await root.locator('[data-oc-count]').innerText(),witness:wid,options:await captain.locator('option').evaluateAll(xs=>xs.map(x=>x.value))});
   result.ok=true;
  }
  assert(requests.some(x=>x.p==='public/captain-origin-proof.js'&&x.blob===result.module&&x.query==='?v=xpz-c-whole-candidate-54-10'));
  assert(requests.some(x=>x.p==='public/all-origin-cap-frontier.js'&&x.blob===result.app&&x.query==='?v=xpz-c-whole-candidate-54-10'));
  assert(requests.some(x=>x.p==='public/data/soldier-origin-candidates.json'&&x.blob===tree.get('public/data/soldier-origin-candidates.json')));
  assert.deepEqual(errors,[]);assert.deepEqual(serverErrors,[]);assert.deepEqual(httpErrors,[]);assert.deepEqual(consoleErrors,[]);
  result.uiErrors=errors;
 }finally{await browser.close()}
}catch(e){result.ok=false;result.error=String(e.message??e).slice(0,5000)}finally{if(server?.listening){server.closeAllConnections?.();await new Promise(ok=>server.close(ok))}result.serverErrors=serverErrors;result.httpErrors=httpErrors;result.consoleErrors=consoleErrors;result.requests=requests;result.verifiedAssets=cache.size;result.finishedAt=new Date().toISOString();fs.writeFileSync('XPZ-C-0001-rev54-captain-proof-'+part+'-result.json',JSON.stringify(result,null,2)+'\n');console.log('RESULT '+JSON.stringify({ok:result.ok,part,source:result.SOURCE_STATUS,linked:result.SOURCE_CHOICES,independent:result.INDEPENDENT_REPLAY,filter:result.VERIFIED_FILTER,requests:requests.length,assets:cache.size,error:result.error,httpErrors,serverErrors,consoleErrors:consoleErrors.slice(0,6)}));}
if(!result.ok)process.exitCode=1;
